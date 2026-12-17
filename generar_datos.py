"""Genera trabajadores ficticios y los escribe DIRECTO en la página (docs/index.html).

También actualiza data/employees.json para que la versión Flask use los mismos datos.

Ejemplos:
    python generar_datos.py 200                 # genera 200 trabajadores nuevos
    python generar_datos.py 500 --semilla 7     # otra combinación reproducible
    python generar_datos.py --desde-json        # copia data/employees.json (editado a mano) a la página

Solo usa la biblioteca estándar de Python. Todos los datos son inventados: los RUT tienen dígito
verificador válido pero se generan al azar.
"""
from __future__ import annotations

import argparse
import json
import random
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
JSON_DEFAULT = ROOT / "data" / "employees.json"
PAGE_DEFAULT = ROOT / "docs" / "index.html"
START_MARK = "/* DATOS:INICIO"
END_MARK = "/* DATOS:FIN */"

NOMBRES_F = ["Camila", "Valentina", "Fernanda", "Javiera", "Catalina", "Constanza", "Daniela", "Francisca",
             "Antonia", "Josefa", "Martina", "Paula", "Carolina", "Macarena", "Isidora", "Bárbara", "Natalia",
             "Sofía", "Florencia", "Trinidad", "Agustina", "Emilia", "Ignacia", "Belén", "Rocío", "Andrea",
             "Claudia", "Pía", "Magdalena", "Renata", "Amanda", "Colomba"]
NOMBRES_M = ["Matías", "Benjamín", "Diego", "Sebastián", "Nicolás", "Joaquín", "Cristóbal", "Felipe", "Vicente",
             "Tomás", "Rodrigo", "Ignacio", "Gonzalo", "Álvaro", "Pablo", "Maximiliano", "Cristian", "Héctor",
             "Agustín", "Martín", "Andrés", "Esteban", "Alonso", "Eduardo", "Patricio", "Hernán", "Mauricio",
             "Javier", "Bastián", "Francisco", "Gabriel", "Lucas"]
APELLIDOS = ["González", "Muñoz", "Rojas", "Díaz", "Pérez", "Soto", "Contreras", "Silva", "Martínez", "Sepúlveda",
             "Morales", "Rodríguez", "López", "Fuentes", "Hernández", "Torres", "Araya", "Flores", "Espinoza",
             "Valenzuela", "Castillo", "Tapia", "Reyes", "Gutiérrez", "Castro", "Pizarro", "Álvarez", "Vásquez",
             "Sánchez", "Fernández", "Ramírez", "Carrasco", "Gómez", "Cortés", "Herrera", "Núñez", "Jara", "Vergara",
             "Rivera", "Figueroa", "Riquelme", "García", "Miranda", "Bravo", "Vera", "Molina", "Vega", "Campos",
             "Sandoval", "Orellana", "Cárdenas", "Olivares", "Alarcón", "Gallardo", "Ortiz", "Garrido", "Salazar",
             "Guzmán", "Henríquez", "Saavedra", "Navarro", "Aguilera", "Parra", "Romero", "Aravena", "Vidal",
             "Moya", "Paredes", "Cáceres", "Poblete", "Bustos", "Escobar", "Inostroza", "Cifuentes", "Toledo"]
CARGOS = {
    "Operaciones": [("Supervisor de Operaciones", 1450000), ("Operario de Bodega", 620000),
                    ("Analista de Logística", 980000), ("Jefe de Turno", 1250000), ("Conductor de Grúa Horquilla", 750000)],
    "Finanzas": [("Contador General", 1650000), ("Analista Contable", 1050000), ("Asistente de Tesorería", 780000),
                 ("Analista de Cobranza", 900000)],
    "Personas": [("Analista de Remuneraciones", 1100000), ("Generalista de RR. HH.", 1150000),
                 ("Jefe de Personas", 2300000), ("Analista de Reclutamiento", 1000000)],
    "Tecnología": [("Desarrollador Full-Stack", 1900000), ("Analista QA", 1300000), ("Soporte TI", 850000),
                   ("Ingeniero de Datos", 2100000)],
    "Comercial": [("Ejecutivo Comercial", 950000), ("Key Account Manager", 1700000), ("Asistente Comercial", 700000),
                  ("Jefe de Ventas", 2000000)],
    "Administración": [("Asistente Administrativo", 690000), ("Recepcionista", 600000),
                       ("Encargado de Compras", 1000000)],
}
SEDES = ["Santiago Centro", "Providencia", "Quilicura", "Valparaíso", "Concepción", "Antofagasta"]
AFPS = ["Capital", "Cuprum", "Habitat", "Modelo", "PlanVital", "Provida", "Uno"]
ANEXOS = [
    ("Prórroga de plazo", "Se prorroga la vigencia del contrato a plazo fijo."),
    ("Aumento de remuneración", "Se actualiza el sueldo base según evaluación de desempeño."),
    ("Cambio de jornada", "Se ajusta la jornada ordinaria a 42 horas semanales."),
    ("Teletrabajo", "Se pacta modalidad híbrida de trabajo a distancia."),
    ("Cambio de cargo", "Se modifica el cargo y las funciones del trabajador."),
]
# Tramos de vencimiento (días respecto de hoy) y su peso en la muestra.
# Se evita 11-14 días para que los filtros "1 a 10" y "15 a 30" queden bien separados.
TRAMOS = [
    ("vencido", 0.14, lambda r: r.randint(-90, -1)),
    ("hoy", 0.06, lambda r: 0),
    ("prox_10", 0.17, lambda r: r.randint(1, 10)),
    ("15_30", 0.17, lambda r: r.randint(15, 30)),
    ("mas_30", 0.20, lambda r: r.randint(31, 400)),
    ("indefinido", 0.26, lambda r: None),
]


def dv(body: int) -> str:
    total, factor = 0, 2
    for d in reversed(str(body)):
        total += int(d) * factor
        factor = 2 if factor == 7 else factor + 1
    r = 11 - total % 11
    return "0" if r == 11 else "K" if r == 10 else str(r)


def fmt_rut(body: int) -> str:
    return f"{body:,}".replace(",", ".") + "-" + dv(body)


def sin_tildes(texto: str) -> str:
    for a, b in zip("áéíóúñüÁÉÍÓÚÑ", "aeiounuAEIOUN"):
        texto = texto.replace(a, b)
    return texto


def repartir(n: int, rng: random.Random) -> list[int | None]:
    """Reparte n contratos entre los tramos según sus pesos (al menos 1 por tramo si n >= 6)."""
    cuotas = [n * peso for _, peso, _ in TRAMOS]
    cantidades = [int(c) for c in cuotas]
    for i in sorted(range(len(TRAMOS)), key=lambda i: cuotas[i] - cantidades[i], reverse=True)[: n - sum(cantidades)]:
        cantidades[i] += 1
    if n >= len(TRAMOS):
        for i, c in enumerate(cantidades):
            if c == 0:
                mayor = max(range(len(cantidades)), key=lambda j: cantidades[j])
                cantidades[mayor] -= 1
                cantidades[i] = 1
    offsets = [gen(rng) for (_, _, gen), c in zip(TRAMOS, cantidades) for _ in range(c)]
    rng.shuffle(offsets)
    return offsets


def generar(n: int, semilla: int) -> dict:
    rng = random.Random(semilla)
    offsets = repartir(n, rng)
    areas = list(CARGOS)
    usados_nombre, usados_email, cuerpos = set(), set(), set()
    trabajadores = []
    finiquitados = 0
    for i, termino in enumerate(offsets, start=1):
        while True:
            mujer = rng.random() < 0.5
            pool = NOMBRES_F if mujer else NOMBRES_M
            nombres = " ".join(rng.sample(pool, 2))
            ap, am = rng.sample(APELLIDOS, 2)
            if (nombres, ap, am) not in usados_nombre:
                usados_nombre.add((nombres, ap, am))
                break
        while True:
            body = rng.randint(10_500_000, 24_900_000)
            if body not in cuerpos:
                cuerpos.add(body)
                break
        area = areas[(i - 1) % len(areas)] if rng.random() < 0.6 else rng.choice(areas)
        cargo, base = rng.choice(CARGOS[area])
        if mujer and cargo.startswith("Jefe "):
            cargo = "Jefa " + cargo[5:]
        base = int(round(base * rng.uniform(0.95, 1.1), -3))

        if termino is None:
            tipo, inicio = "Indefinido", -rng.randint(200, 2500)
        else:
            tipo = "Por obra o faena" if rng.random() < 0.18 else "Plazo fijo"
            # El inicio siempre queda en el pasado (al menos 15 días atrás).
            inicio = min(termino - rng.choice([90, 120, 180, 270, 365]), -rng.randint(15, 120))
        override = None
        if termino is not None and termino < -20 and (finiquitados == 0 or rng.random() < 0.2):
            override, finiquitados = "Finiquitado", finiquitados + 1
        estado_laboral = "Desvinculado" if override else rng.choices(["Activo", "Vacaciones", "Licencia médica"], [8, 1, 1])[0]

        anexos = []
        limite = min(-1, (termino if termino is not None else 0) - 1)
        for k in range(rng.choice([0, 0, 1, 1, 2])):
            t, desc = rng.choice(ANEXOS)
            fecha = rng.randint(inicio + 10, limite) if inicio + 10 < limite else inicio + 5
            anexos.append({"id": f"ANX-{i:03d}-{k + 1}", "tipo": t, "fecha_offset_dias": fecha, "descripcion": desc})

        usuario = sin_tildes(f"{nombres.split()[0]}.{ap}").lower()
        email, extra = usuario, 2
        while email in usados_email:
            email, extra = f"{usuario}{extra}", extra + 1
        usados_email.add(email)

        trabajadores.append({
            "id": f"EMP-{i:03d}",
            "rut": fmt_rut(body),
            "nombres": nombres,
            "apellido_paterno": ap,
            "apellido_materno": am,
            "email": f"{email}@contractflow.example",
            "cargo": cargo,
            "area": area,
            "sede": rng.choice(SEDES),
            "estado_laboral": estado_laboral,
            "sueldo_base": base,
            "no_imponibles": rng.choice([60000, 80000, 100000]),
            "afp": rng.choice(AFPS),
            "salud": rng.choice(["Fonasa", "Fonasa", "Isapre"]),
            "contrato": {
                "id": f"CTR-{i:04d}",
                "tipo": tipo,
                "jornada": "Parcial (30 h)" if rng.random() < 0.1 else "Completa (42 h)",
                "inicio_offset_dias": inicio,
                "termino_offset_dias": termino,
                "estado_override": override,
                "anexos": anexos,
            },
        })
    return {
        "_nota": ("Datos 100 % ficticios para entrenamiento RPA. Los RUT tienen dígito verificador válido pero se "
                  "generaron al azar. Las fechas son días relativos a hoy (offset): la aplicación las convierte en "
                  "fechas reales al mostrarlas. termino_offset_dias = null significa contrato indefinido."),
        "empresa": {"razon_social": "Comercial Andes Demo SpA", "rut": fmt_rut(76_543_210)},
        "trabajadores": trabajadores,
    }


def bloque_pagina(datos: dict) -> str:
    """Bloque JS legible: un trabajador por línea, para poder editarlo a mano en GitHub."""
    dump = lambda v: json.dumps(v, ensure_ascii=False).replace("</", "<\\/")  # noqa: E731
    lineas = ",\n".join("    " + dump(t) for t in datos["trabajadores"])
    return (
        f"{START_MARK} · generado por generar_datos.py · se puede editar a mano (un trabajador por línea) */\n"
        "window.DATOS = {\n"
        f'  "_nota": {dump(datos.get("_nota", ""))},\n'
        f'  "empresa": {dump(datos["empresa"])},\n'
        '  "trabajadores": [\n'
        f"{lineas}\n"
        "  ]\n"
        "};\n"
        f"{END_MARK}"
    )


def escribir_en_pagina(datos: dict, pagina: Path) -> None:
    html = pagina.read_text(encoding="utf-8")
    patron = re.compile(re.escape(START_MARK) + r".*?" + re.escape(END_MARK), re.S)
    if not patron.search(html):
        sys.exit(f"No encontré los marcadores {START_MARK} ... {END_MARK} en {pagina}")
    html = patron.sub(lambda _: bloque_pagina(datos), html, count=1)
    pagina.write_text(html, encoding="utf-8", newline="\n")


def main(argv: list[str] | None = None) -> None:
    p = argparse.ArgumentParser(description="Genera trabajadores ficticios y los escribe en la página.")
    p.add_argument("cantidad", nargs="?", type=int, help="cantidad de trabajadores a generar (ej. 200)")
    p.add_argument("--semilla", type=int, default=2026, help="semilla aleatoria (misma semilla = mismos datos)")
    p.add_argument("--desde-json", action="store_true", help="no generar: copiar el JSON actual a la página")
    p.add_argument("--json", type=Path, default=JSON_DEFAULT, help=argparse.SUPPRESS)
    p.add_argument("--pagina", type=Path, default=PAGE_DEFAULT, help=argparse.SUPPRESS)
    a = p.parse_args(argv)

    if a.desde_json:
        datos = json.loads(a.json.read_text(encoding="utf-8"))
    else:
        if not a.cantidad or a.cantidad < 1 or a.cantidad > 20000:
            p.error("indica una cantidad entre 1 y 20000, por ejemplo: python generar_datos.py 200")
        datos = generar(a.cantidad, a.semilla)
        a.json.parent.mkdir(parents=True, exist_ok=True)
        a.json.write_text(json.dumps(datos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
        print(f"JSON actualizado: {a.json}")
    escribir_en_pagina(datos, a.pagina)
    print(f"Página actualizada: {a.pagina} ({len(datos['trabajadores'])} trabajadores)")


if __name__ == "__main__":
    main()
