"""Pruebas funcionales con el cliente de pruebas de Flask (sin servidor ni navegador)."""
import io
import re
import sys
from datetime import date, timedelta
from pathlib import Path

import pytest
from openpyxl import load_workbook

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import app as appmod  # noqa: E402


@pytest.fixture()
def client():
    appmod.app.config["TESTING"] = True
    return appmod.app.test_client()


@pytest.fixture()
def auth(client):
    r = client.post("/login", data={"email": "admin@demo.cl", "password": "123456"})
    assert r.status_code == 302
    return client


def count_rows(html: str, testid: str = "contract-row") -> int:
    return len(re.findall(rf'data-testid="{testid}"', html))


# ---------- Datos ----------

def test_data_loaded_with_valid_ruts():
    assert len(appmod.EMPLOYEES) >= 30
    ruts = [e["rut"] for e in appmod.EMPLOYEES]
    assert len(set(ruts)) == len(ruts)
    assert all(appmod.rut_is_valid(r) for r in ruts)
    assert not appmod.rut_is_valid("12.345.678-9")  # DV incorrecto


def test_dates_are_relative_to_today():
    ref = date(2030, 1, 15)
    rows = appmod.build_rows(ref)
    for row, emp in zip(rows, appmod.EMPLOYEES):
        off = emp["contrato"]["termino_offset_dias"]
        if off is None:
            assert row["fecha_termino"] is None and row["dias"] is None
        else:
            assert row["fecha_termino"] == ref + timedelta(days=off)
            assert row["dias"] == off


def test_all_expiry_buckets_present():
    rows = appmod.build_rows()
    for bucket in ("vencido", "hoy", "prox_10", "15_30", "mas_30", "indefinido"):
        assert any(appmod.in_bucket(r, bucket) for r in rows), bucket


def test_status_and_semaphore_rules():
    assert appmod.contract_status(-1, None) == "Vencido"
    assert appmod.contract_status(0, None) == "Vence hoy"
    assert appmod.contract_status(10, None) == "Por vencer"
    assert appmod.contract_status(31, None) == "Vigente"
    assert appmod.contract_status(None, None) == "Vigente"
    assert appmod.contract_status(-40, "Finiquitado") == "Finiquitado"
    assert appmod.semaphore(10, "Por vencer") == "rojo"
    assert appmod.semaphore(11, "Por vencer") == "naranja"
    assert appmod.semaphore(30, "Por vencer") == "naranja"
    assert appmod.semaphore(31, "Vigente") == "verde"
    assert appmod.semaphore(None, "Vigente") == "verde"


# ---------- Autenticación y navegación ----------

def test_protected_pages_redirect_to_login(client):
    for path in ("/dashboard", "/colaboradores", "/contratos", "/remuneraciones", "/reportes", "/contratos/exportar"):
        r = client.get(path)
        assert r.status_code == 302 and "/login" in r.headers["Location"], path


def test_login_rejects_bad_credentials(client):
    r = client.post("/login", data={"email": "admin@demo.cl", "password": "mala"})
    assert r.status_code == 401
    assert 'data-testid="login-error"' in r.get_data(as_text=True)


def test_login_redirects_to_next(client):
    r = client.post("/login?next=/contratos?area=Finanzas", data={"email": "ADMIN@demo.cl ", "password": "123456"})
    assert r.status_code == 302 and r.headers["Location"].endswith("/contratos?area=Finanzas")
    assert client.get("/dashboard").status_code == 200


def test_open_redirect_blocked(client):
    r = client.post("/login?next=//evil.example", data={"email": "admin@demo.cl", "password": "123456"})
    assert r.headers["Location"].endswith("/dashboard")


def test_navigation_pages_render(auth):
    for path, testid in [("/dashboard", "dashboard-kpis"), ("/colaboradores", "employees-table"),
                         ("/contratos", "contracts-table"), ("/remuneraciones", "payroll-table"),
                         ("/reportes", "reports-list"), ("/contratos/CTR-0001", "contract-detail")]:
        r = auth.get(path)
        html = r.get_data(as_text=True)
        assert r.status_code == 200, path
        assert f'data-testid="{testid}"' in html, path
        for nav in ("nav-dashboard", "nav-employees", "nav-contracts", "nav-payroll", "nav-reports", "nav-logout"):
            assert f'data-testid="{nav}"' in html


def test_logout(auth):
    auth.get("/logout")
    assert auth.get("/dashboard").status_code == 302


def test_404(auth):
    assert auth.get("/contratos/NO-EXISTE").status_code == 404


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200 and r.json["status"] == "ok"


# ---------- Filtros, orden y paginación ----------

def test_contracts_pagination(auth):
    total = len(appmod.EMPLOYEES)
    html = auth.get("/contratos").get_data(as_text=True)
    assert count_rows(html) == 10
    assert f'data-total="{total}"' in html
    last = -(-total // 10)
    html = auth.get(f"/contratos?page={last}").get_data(as_text=True)
    assert count_rows(html) == total - 10 * (last - 1)
    html = auth.get("/contratos?per_page=50").get_data(as_text=True)
    assert count_rows(html) == total
    html = auth.get("/contratos?page=999").get_data(as_text=True)  # se ajusta a la última
    assert f'data-page="{last}"' in html


def test_contracts_combined_filters(auth):
    rows = appmod.build_rows()
    expected = [r for r in rows if r["tipo"] == "Plazo fijo" and r["dias"] is not None and 1 <= r["dias"] <= 10]
    html = auth.get("/contratos?tipo=Plazo+fijo&vencimiento=prox_10&per_page=100").get_data(as_text=True)
    assert count_rows(html) == len(expected) > 0
    for r in expected:
        assert f'data-contract-id="{r["id"]}"' in html


def test_contracts_search_by_rut_and_name(auth):
    emp = appmod.EMPLOYEES[3]
    digits = emp["rut"].replace(".", "").split("-")[0]
    html = auth.get(f"/contratos?q={digits}").get_data(as_text=True)
    assert count_rows(html) == 1 and emp["contrato"]["id"] in html
    surname = emp["apellido_paterno"]
    plain = appmod.strip_accents(surname)  # búsqueda sin tildes
    html = auth.get(f"/contratos?q={plain}&per_page=100").get_data(as_text=True)
    assert emp["contrato"]["id"] in html


def test_contracts_date_range_filter(auth):
    t = appmod.today()
    html = auth.get(f"/contratos?desde={t.isoformat()}&hasta={(t + timedelta(days=10)).isoformat()}&per_page=100").get_data(as_text=True)
    expected = [r for r in appmod.build_rows() if r["dias"] is not None and 0 <= r["dias"] <= 10]
    assert count_rows(html) == len(expected)


def test_contracts_sorting(auth):
    html = auth.get("/contratos?sort=dias&dir=asc&per_page=100").get_data(as_text=True)
    days = [int(d) for d in re.findall(r'data-days="(-?\d+)"', html)]
    assert days == sorted(days)
    html = auth.get("/contratos?sort=rut&dir=desc&per_page=100").get_data(as_text=True)
    ruts = [appmod.rut_number(r) for r in re.findall(r'data-testid="contract-row" data-contract-id="[^"]+" data-rut="([^"]+)"', html)]
    assert ruts == sorted(ruts, reverse=True)


def test_empty_result(auth):
    html = auth.get("/contratos?q=zzzzzz").get_data(as_text=True)
    assert 'data-testid="contracts-empty"' in html


def test_employees_filters(auth):
    html = auth.get("/colaboradores?area=Finanzas&per_page=100").get_data(as_text=True)
    expected = sum(1 for e in appmod.EMPLOYEES if e["area"] == "Finanzas")
    assert count_rows(html, "employee-row") == expected


# ---------- Exportación Excel ----------

def read_xlsx(resp):
    assert resp.status_code == 200
    assert resp.mimetype == "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    assert "attachment" in resp.headers["Content-Disposition"] and ".xlsx" in resp.headers["Content-Disposition"]
    return load_workbook(io.BytesIO(resp.data)).active


def test_export_contracts_respects_filters(auth):
    ws = read_xlsx(auth.get("/contratos/exportar?area=Operaciones&sort=nombre"))
    headers = [c.value for c in ws[4]]
    for h in ("RUT", "Nombre completo", "Cargo", "Área", "Tipo de contrato", "Fecha de inicio", "Fecha de término", "Estado"):
        assert h in headers
    data = list(ws.iter_rows(min_row=5, values_only=True))
    expected = sum(1 for e in appmod.EMPLOYEES if e["area"] == "Operaciones")
    assert len(data) == expected
    assert all(row[3] == "Operaciones" for row in data)


def test_export_contracts_all_and_dates(auth):
    ws = read_xlsx(auth.get("/contratos/exportar"))
    data = list(ws.iter_rows(min_row=5, values_only=True))
    assert len(data) == len(appmod.EMPLOYEES)
    assert all(appmod.rut_is_valid(row[0]) for row in data)
    assert all(row[5] is not None and hasattr(row[5], "year") for row in data)  # fecha real de Excel


def test_export_link_carries_filters(auth):
    html = auth.get("/contratos?area=Finanzas&tipo=Indefinido&page=2").get_data(as_text=True)
    m = re.search(r'href="([^"]+)"[^>]*data-testid="btn-export-excel"', html)
    assert m and "area=Finanzas" in m.group(1) and "tipo=Indefinido" in m.group(1) and "page=" not in m.group(1)


def test_export_payroll(auth):
    ws = read_xlsx(auth.get("/remuneraciones/exportar"))
    data = list(ws.iter_rows(min_row=5, values_only=True))
    assert data and all(isinstance(row[-1], int) and row[-1] > 0 for row in data)


# ---------- Configuración de despliegue ----------

ROOT = Path(__file__).resolve().parents[1]


def test_deploy_files():
    req = (ROOT / "requirements.txt").read_text(encoding="utf-8")
    for pkg in ("Flask", "openpyxl", "gunicorn"):
        assert pkg in req
    procfile = (ROOT / "Procfile").read_text(encoding="utf-8")
    assert procfile.startswith("web: gunicorn app:app") and "0.0.0.0:$PORT" in procfile
    assert ".venv/" in (ROOT / ".gitignore").read_text(encoding="utf-8")
    assert 'os.environ.get("PORT", 5000)' in (ROOT / "app.py").read_text(encoding="utf-8")
