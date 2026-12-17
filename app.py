"""ContractFlow Simulator: plataforma simulada de RR. HH. para entrenamiento RPA.

Sin base de datos: los trabajadores se cargan desde data/employees.json al iniciar.
Filtros, búsqueda, orden y paginación se resuelven en memoria. Los Excel se generan
al vuelo con OpenPyXL. La autenticación es SOLO demostrativa.
"""
from __future__ import annotations

import hmac
import io
import json
import math
import os
import unicodedata
from datetime import date, datetime, timedelta
from functools import wraps
from pathlib import Path
from urllib.parse import urlencode
from zoneinfo import ZoneInfo

from flask import (Flask, abort, flash, redirect, render_template, request,
                   send_file, session, url_for)
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "data" / "employees.json"

app = Flask(__name__)
# Clave fija de respaldo solo para desarrollo local. En Render se define SECRET_KEY.
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "dev-only-insecure-key-change-me")
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"

# Credenciales de DEMOSTRACIÓN (no son secretos ni seguridad real).
DEMO_USER = os.environ.get("DEMO_USER", "admin@demo.cl")
DEMO_PASSWORD = os.environ.get("DEMO_PASSWORD", "123456")
TIMEZONE = ZoneInfo(os.environ.get("APP_TIMEZONE", "America/Santiago"))

PER_PAGE_OPTIONS = (10, 25, 50, 100)

# ---------------------------------------------------------------------------
# Datos
# ---------------------------------------------------------------------------

def load_data() -> dict:
    with DATA_FILE.open(encoding="utf-8") as f:
        return json.load(f)


DATA = load_data()
EMPLOYEES: list[dict] = DATA["trabajadores"]
COMPANY: dict = DATA["empresa"]
AREAS = sorted({e["area"] for e in EMPLOYEES})
CONTRACT_TYPES = sorted({e["contrato"]["tipo"] for e in EMPLOYEES})
WORK_STATES = sorted({e["estado_laboral"] for e in EMPLOYEES})
CONTRACT_STATES = ["Vigente", "Por vencer", "Vence hoy", "Vencido", "Finiquitado"]

EXPIRY_BUCKETS = {
    "vencido": "Vencidos",
    "hoy": "Vencen hoy",
    "prox_10": "Próximos 10 días (1 a 10)",
    "15_30": "Entre 15 y 30 días",
    "prox_30": "Próximos 30 días (0 a 30)",
    "mas_30": "Más de 30 días",
    "indefinido": "Sin fecha de término",
}


def today() -> date:
    """Fecha actual en la zona horaria de Chile (o la de APP_TIMEZONE)."""
    return datetime.now(TIMEZONE).date()


def strip_accents(text: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", text) if unicodedata.category(c) != "Mn").lower()


def rut_digits(rut: str) -> str:
    return rut.replace(".", "").replace("-", "").lower()


def rut_number(rut: str) -> int:
    return int(rut.replace(".", "").split("-")[0])


def rut_is_valid(rut: str) -> bool:
    body, _, check = rut.replace(".", "").upper().partition("-")
    if not body.isdigit() or not check:
        return False
    total, factor = 0, 2
    for digit in reversed(body):
        total += int(digit) * factor
        factor = 2 if factor == 7 else factor + 1
    expected = 11 - total % 11
    expected = "0" if expected == 11 else "K" if expected == 10 else str(expected)
    return expected == check


def contract_status(days_left: int | None, override: str | None) -> str:
    if override:
        return override
    if days_left is None:
        return "Vigente"
    if days_left < 0:
        return "Vencido"
    if days_left == 0:
        return "Vence hoy"
    if days_left <= 30:
        return "Por vencer"
    return "Vigente"


def semaphore(days_left: int | None, status: str) -> str:
    """rojo: vencido o <= 10 días; naranja: 11 a 30; verde: > 30 o indefinido."""
    if status == "Finiquitado":
        return "gris"
    if days_left is None or days_left > 30:
        return "verde"
    if days_left > 10:
        return "naranja"
    return "rojo"


def build_rows(ref: date | None = None) -> list[dict]:
    """Convierte los offsets del JSON en fechas reales respecto de hoy.

    Se recalcula en cada petición para que las fechas avancen con el calendario
    aunque el proceso lleve días levantado.
    """
    ref = ref or today()
    rows = []
    for e in EMPLOYEES:
        c = e["contrato"]
        start = ref + timedelta(days=c["inicio_offset_dias"])
        end_offset = c["termino_offset_dias"]
        end = ref + timedelta(days=end_offset) if end_offset is not None else None
        days_left = (end - ref).days if end else None
        status = contract_status(days_left, c.get("estado_override"))
        rows.append({
            "id": c["id"],
            "employee_id": e["id"],
            "rut": e["rut"],
            "nombre_completo": f'{e["nombres"]} {e["apellido_paterno"]} {e["apellido_materno"]}',
            "nombres": e["nombres"],
            "apellidos": f'{e["apellido_paterno"]} {e["apellido_materno"]}',
            "email": e["email"],
            "cargo": e["cargo"],
            "area": e["area"],
            "sede": e["sede"],
            "estado_laboral": e["estado_laboral"],
            "tipo": c["tipo"],
            "jornada": c["jornada"],
            "fecha_inicio": start,
            "fecha_termino": end,
            "dias": days_left,
            "estado": status,
            "semaforo": semaphore(days_left, status),
            "sueldo_base": e["sueldo_base"],
            "no_imponibles": e["no_imponibles"],
            "afp": e["afp"],
            "salud": e["salud"],
            "anexos": [
                {**a, "fecha": ref + timedelta(days=a["fecha_offset_dias"])} for a in c["anexos"]
            ],
        })
    return rows


def in_bucket(row: dict, bucket: str) -> bool:
    d = row["dias"]
    if bucket == "indefinido":
        return d is None
    if d is None:
        return False
    return {
        "vencido": d < 0,
        "hoy": d == 0,
        "prox_10": 1 <= d <= 10,
        "15_30": 15 <= d <= 30,
        "prox_30": 0 <= d <= 30,
        "mas_30": d > 30,
    }.get(bucket, True)


def parse_iso(value: str | None) -> date | None:
    try:
        return date.fromisoformat(value) if value else None
    except ValueError:
        return None


def filter_rows(rows: list[dict], args) -> list[dict]:
    q = strip_accents(args.get("q", "").strip())
    q_rut = rut_digits(q)
    area = args.get("area", "")
    tipo = args.get("tipo", "")
    estado = args.get("estado", "")
    estado_laboral = args.get("estado_laboral", "")
    bucket = args.get("vencimiento", "")
    desde = parse_iso(args.get("desde"))
    hasta = parse_iso(args.get("hasta"))

    out = []
    for r in rows:
        if q:
            haystack = strip_accents(" ".join([r["nombre_completo"], r["cargo"], r["area"], r["id"], r["email"]]))
            if q not in haystack and not (q_rut and q_rut in rut_digits(r["rut"])):
                continue
        if area and r["area"] != area:
            continue
        if tipo and r["tipo"] != tipo:
            continue
        if estado and r["estado"] != estado:
            continue
        if estado_laboral and r["estado_laboral"] != estado_laboral:
            continue
        if bucket and not in_bucket(r, bucket):
            continue
        if desde and (r["fecha_termino"] is None or r["fecha_termino"] < desde):
            continue
        if hasta and (r["fecha_termino"] is None or r["fecha_termino"] > hasta):
            continue
        out.append(r)
    return out


SORT_KEYS = {
    "rut": lambda r: rut_number(r["rut"]),
    "nombre": lambda r: strip_accents(r["apellidos"] + " " + r["nombres"]),
    "cargo": lambda r: strip_accents(r["cargo"]),
    "area": lambda r: r["area"],
    "tipo": lambda r: r["tipo"],
    "inicio": lambda r: r["fecha_inicio"],
    "termino": lambda r: r["fecha_termino"] or date.max,
    "dias": lambda r: r["dias"] if r["dias"] is not None else math.inf,
    "estado": lambda r: r["estado"],
}


def sort_rows(rows: list[dict], sort: str, direction: str) -> list[dict]:
    key = SORT_KEYS.get(sort, SORT_KEYS["termino"])
    return sorted(rows, key=key, reverse=(direction == "desc"))


def paginate(rows: list[dict], args) -> dict:
    try:
        per_page = int(args.get("per_page", 10))
    except ValueError:
        per_page = 10
    if per_page not in PER_PAGE_OPTIONS:
        per_page = 10
    total = len(rows)
    pages = max(1, math.ceil(total / per_page))
    try:
        page = int(args.get("page", 1))
    except ValueError:
        page = 1
    page = min(max(page, 1), pages)
    start = (page - 1) * per_page
    return {
        "rows": rows[start:start + per_page],
        "page": page,
        "pages": pages,
        "per_page": per_page,
        "total": total,
        "first": start + 1 if total else 0,
        "last": min(start + per_page, total),
    }


# ---------------------------------------------------------------------------
# Remuneraciones (cálculo simplificado y REFERENCIAL, solo para simulación)
# ---------------------------------------------------------------------------
IMM_REFERENCIAL = 539_000  # Ingreso mínimo mensual referencial usado en la simulación
AFP_COMISION = {"Capital": 1.44, "Cuprum": 1.44, "Habitat": 1.27, "Modelo": 0.58,
                "PlanVital": 1.16, "Provida": 1.45, "Uno": 0.46}


def payroll_line(r: dict) -> dict:
    base = r["sueldo_base"]
    if r["jornada"].startswith("Parcial"):
        base = round(base * 30 / 42)
    grat = min(round(base * 0.25), round(4.75 * IMM_REFERENCIAL / 12))
    imponible = base + grat
    afp = round(imponible * (10 + AFP_COMISION.get(r["afp"], 1.0)) / 100)
    salud = round(imponible * 0.07)
    cesantia = round(imponible * 0.006) if r["tipo"] == "Indefinido" else 0
    descuentos = afp + salud + cesantia
    return {
        **r,
        "base_mes": base,
        "gratificacion": grat,
        "imponible": imponible,
        "desc_afp": afp,
        "desc_salud": salud,
        "desc_cesantia": cesantia,
        "total_descuentos": descuentos,
        "liquido": imponible - descuentos + r["no_imponibles"],
    }


def payroll_periods(n: int = 6) -> list[str]:
    t = today().replace(day=1)
    out = []
    for _ in range(n):
        out.append(t.strftime("%Y-%m"))
        t = (t - timedelta(days=1)).replace(day=1)
    return out


MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
          "agosto", "septiembre", "octubre", "noviembre", "diciembre"]


def period_label(p: str) -> str:
    y, m = p.split("-")
    return f"{MONTHS[int(m) - 1].capitalize()} {y}"


def payroll_rows(args) -> list[dict]:
    rows = [r for r in build_rows() if r["estado"] not in ("Vencido", "Finiquitado")]
    rows = filter_rows(rows, {"q": args.get("q", ""), "area": args.get("area", "")})
    return [payroll_line(r) for r in sort_rows(rows, "nombre", "asc")]


# ---------------------------------------------------------------------------
# Plantillas: filtros y utilidades
# ---------------------------------------------------------------------------

@app.template_filter("fecha")
def fmt_date(value: date | None) -> str:
    return value.strftime("%d-%m-%Y") if value else "—"


@app.template_filter("clp")
def fmt_clp(value: int | float | None) -> str:
    return "$" + f"{round(value or 0):,}".replace(",", ".")


@app.template_global()
def url_with(**changes) -> str:
    """URL actual conservando los parámetros de la consulta y aplicando cambios."""
    params = {k: v for k, v in request.args.items() if v != ""}
    for k, v in changes.items():
        if v is None or v == "":
            params.pop(k, None)
        else:
            params[k] = v
    return request.path + ("?" + urlencode(params) if params else "")


@app.context_processor
def inject_globals():
    return {
        "today": today(),
        "company": COMPANY,
        "current_user": session.get("user"),
        "areas": AREAS,
        "total_employees": len(EMPLOYEES),
    }


# ---------------------------------------------------------------------------
# Autenticación de demostración
# ---------------------------------------------------------------------------

def login_required(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        if not session.get("user"):
            return redirect(url_for("login", next=request.full_path.rstrip("?")))
        return view(*args, **kwargs)
    return wrapper


def safe_next(target: str | None) -> str:
    if target and target.startswith("/") and not target.startswith("//"):
        return target
    return url_for("dashboard")


@app.route("/login", methods=["GET", "POST"])
def login():
    if session.get("user"):
        return redirect(url_for("dashboard"))
    error = None
    email = ""
    if request.method == "POST":
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")
        ok_user = hmac.compare_digest(email.encode(), DEMO_USER.lower().encode())
        ok_pass = hmac.compare_digest(password.encode(), DEMO_PASSWORD.encode())
        if ok_user and ok_pass:
            session.clear()
            session["user"] = {"email": email, "nombre": "Administrador Demo"}
            flash("Sesión iniciada correctamente.", "success")
            return redirect(safe_next(request.args.get("next")))
        error = "Usuario o contraseña incorrectos."
    return render_template("login.html", error=error, email=email), (401 if error else 200)


@app.route("/logout")
def logout():
    session.clear()
    flash("Sesión cerrada.", "info")
    return redirect(url_for("login"))


# ---------------------------------------------------------------------------
# Vistas
# ---------------------------------------------------------------------------

@app.route("/")
def index():
    return redirect(url_for("dashboard" if session.get("user") else "login"))


@app.route("/health")
def health():
    return {"status": "ok", "trabajadores": len(EMPLOYEES), "fecha": today().isoformat()}


@app.route("/dashboard")
@login_required
def dashboard():
    rows = build_rows()
    active = [r for r in rows if r["estado"] != "Finiquitado"]
    counts = {k: sum(1 for r in active if in_bucket(r, k)) for k in EXPIRY_BUCKETS}
    counts["11_14"] = sum(1 for r in active if r["dias"] is not None and 11 <= r["dias"] <= 14)
    upcoming = sort_rows([r for r in active if r["dias"] is not None and r["dias"] <= 30], "dias", "asc")
    by_area = {a: sum(1 for r in active if r["area"] == a) for a in AREAS}
    by_type = {t: sum(1 for r in active if r["tipo"] == t) for t in CONTRACT_TYPES}
    payroll = [payroll_line(r) for r in active if r["estado"] != "Vencido"]
    return render_template(
        "dashboard.html",
        total=len(EMPLOYEES),
        active=len([r for r in active if r["estado"] != "Vencido"]),
        counts=counts,
        upcoming=upcoming[:8],
        by_area=by_area,
        by_type=by_type,
        payroll_total=sum(p["liquido"] for p in payroll),
    )


@app.route("/colaboradores")
@login_required
def employees():
    rows = filter_rows(build_rows(), request.args)
    rows = sort_rows(rows, request.args.get("sort", "nombre"), request.args.get("dir", "asc"))
    return render_template(
        "employees.html",
        pagination=paginate(rows, request.args),
        work_states=WORK_STATES,
        args=request.args,
        sort=request.args.get("sort", "nombre"),
        direction=request.args.get("dir", "asc"),
        per_page_options=PER_PAGE_OPTIONS,
    )


@app.route("/contratos")
@login_required
def contracts():
    rows = filter_rows(build_rows(), request.args)
    rows = sort_rows(rows, request.args.get("sort", "termino"), request.args.get("dir", "asc"))
    export_params = {k: v for k, v in request.args.items() if v and k not in ("page", "per_page")}
    return render_template(
        "contracts.html",
        pagination=paginate(rows, request.args),
        contract_types=CONTRACT_TYPES,
        contract_states=CONTRACT_STATES,
        buckets=EXPIRY_BUCKETS,
        args=request.args,
        sort=request.args.get("sort", "termino"),
        direction=request.args.get("dir", "asc"),
        per_page_options=PER_PAGE_OPTIONS,
        export_url=url_for("export_contracts", **export_params),
        active_filters=sum(1 for k in ("q", "area", "tipo", "estado", "vencimiento", "desde", "hasta") if request.args.get(k)),
    )


@app.route("/contratos/<contract_id>")
@login_required
def contract_detail(contract_id: str):
    row = next((r for r in build_rows() if r["id"] == contract_id), None)
    if row is None:
        abort(404)
    return render_template("contract_detail.html", c=row, pay=payroll_line(row))


@app.route("/remuneraciones")
@login_required
def payroll():
    periods = payroll_periods()
    period = request.args.get("periodo") if request.args.get("periodo") in periods else periods[0]
    rows = payroll_rows(request.args)
    totals = {k: sum(r[k] for r in rows) for k in
              ("base_mes", "gratificacion", "imponible", "total_descuentos", "no_imponibles", "liquido")}
    export_params = {k: v for k, v in request.args.items() if v}
    export_params["periodo"] = period
    return render_template(
        "payroll.html",
        rows=rows,
        totals=totals,
        periods=periods,
        period=period,
        period_label=period_label,
        args=request.args,
        export_url=url_for("export_payroll", **export_params),
    )


@app.route("/reportes")
@login_required
def reports():
    rows = build_rows()
    summary = []
    for a in AREAS:
        ar = [r for r in rows if r["area"] == a]
        summary.append({
            "area": a,
            "dotacion": len(ar),
            "indefinidos": sum(1 for r in ar if r["tipo"] == "Indefinido"),
            "por_vencer": sum(1 for r in ar if r["dias"] is not None and 0 <= r["dias"] <= 30 and r["estado"] != "Finiquitado"),
            "vencidos": sum(1 for r in ar if r["estado"] == "Vencido"),
        })
    return render_template("reports.html", summary=summary, period=payroll_periods()[0])


@app.errorhandler(404)
def not_found(_):
    return render_template("error.html", code=404, message="La página solicitada no existe."), 404


# ---------------------------------------------------------------------------
# Exportación Excel
# ---------------------------------------------------------------------------
HEADER_FILL = PatternFill("solid", fgColor="047857")
HEADER_FONT = Font(bold=True, color="FFFFFF")
THIN = Side(style="thin", color="D1D5DB")
STATUS_FILL = {"rojo": "FEE2E2", "naranja": "FFEDD5", "verde": "D1FAE5", "gris": "F3F4F6"}


def build_workbook(title: str, subtitle: str, headers: list[str], rows: list[list], widths: list[int],
                   formats: dict[int, str] | None = None, fills: list[str | None] | None = None) -> io.BytesIO:
    wb = Workbook()
    ws = wb.active
    ws.title = title[:31]
    ws["A1"] = title
    ws["A1"].font = Font(bold=True, size=14, color="065F46")
    ws["A2"] = subtitle
    ws["A2"].font = Font(italic=True, color="6B7280")
    header_row = 4
    for col, h in enumerate(headers, start=1):
        cell = ws.cell(row=header_row, column=col, value=h)
        cell.fill, cell.font = HEADER_FILL, HEADER_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = Border(top=THIN, bottom=THIN, left=THIN, right=THIN)
    for i, values in enumerate(rows):
        excel_row = header_row + 1 + i
        for col, v in enumerate(values, start=1):
            cell = ws.cell(row=excel_row, column=col, value=v)
            cell.border = Border(bottom=THIN)
            if formats and col in formats:
                cell.number_format = formats[col]
            if fills and fills[i] and col == len(values):
                cell.fill = PatternFill("solid", fgColor=STATUS_FILL[fills[i]])
    for col, w in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(col)].width = w
    ws.freeze_panes = ws.cell(row=header_row + 1, column=1)
    last = header_row + max(len(rows), 1)
    ws.auto_filter.ref = f"A{header_row}:{get_column_letter(len(headers))}{last}"
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf


def xlsx_response(buf: io.BytesIO, prefix: str):
    stamp = datetime.now(TIMEZONE).strftime("%Y%m%d_%H%M%S")
    return send_file(
        buf,
        mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        as_attachment=True,
        download_name=f"{prefix}_{stamp}.xlsx",
    )


@app.route("/contratos/exportar")
@login_required
def export_contracts():
    rows = filter_rows(build_rows(), request.args)
    rows = sort_rows(rows, request.args.get("sort", "termino"), request.args.get("dir", "asc"))
    headers = ["RUT", "Nombre completo", "Cargo", "Área", "Tipo de contrato",
               "Fecha de inicio", "Fecha de término", "Días para vencer", "Estado"]
    data = [[r["rut"], r["nombre_completo"], r["cargo"], r["area"], r["tipo"], r["fecha_inicio"],
             r["fecha_termino"], r["dias"], r["estado"]] for r in rows]
    applied = [f"{k}={v}" for k, v in request.args.items() if v and k not in ("page", "per_page", "sort", "dir")]
    subtitle = (f"Generado el {datetime.now(TIMEZONE):%d-%m-%Y %H:%M} · {len(rows)} registros · "
                f"Filtros: {', '.join(applied) if applied else 'ninguno'}")
    buf = build_workbook("Contratos", subtitle, headers, data, [14, 36, 30, 16, 18, 15, 16, 16, 14],
                         formats={6: "DD-MM-YYYY", 7: "DD-MM-YYYY"},
                         fills=[r["semaforo"] for r in rows])
    return xlsx_response(buf, "contratos")


@app.route("/remuneraciones/exportar")
@login_required
def export_payroll():
    periods = payroll_periods()
    period = request.args.get("periodo") if request.args.get("periodo") in periods else periods[0]
    rows = payroll_rows(request.args)
    headers = ["RUT", "Nombre completo", "Área", "Cargo", "Sueldo base", "Gratificación", "Total imponible",
               "AFP", "Salud", "Seguro cesantía", "Total descuentos", "No imponibles", "Líquido a pagar"]
    data = [[r["rut"], r["nombre_completo"], r["area"], r["cargo"], r["base_mes"], r["gratificacion"],
             r["imponible"], r["desc_afp"], r["desc_salud"], r["desc_cesantia"], r["total_descuentos"],
             r["no_imponibles"], r["liquido"]] for r in rows]
    money = '"$"#,##0'
    buf = build_workbook(
        "Remuneraciones",
        f"Período {period_label(period)} · {len(rows)} trabajadores · Valores ficticios de simulación",
        headers, data, [14, 36, 16, 30] + [15] * 9, formats={c: money for c in range(5, 14)})
    return xlsx_response(buf, f"remuneraciones_{period}")


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "0") == "1"
    app.run(host="0.0.0.0", port=port, debug=debug)
