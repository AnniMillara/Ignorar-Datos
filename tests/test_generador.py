"""Pruebas del generador de datos y de la sincronización JSON ↔ página."""
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import generar_datos as gen  # noqa: E402
from app import rut_is_valid  # noqa: E402


def page_data(html: str) -> dict:
    m = re.search(r"window\.DATOS = (\{.*?\});\n/\* DATOS:FIN \*/", html, re.S)
    assert m, "no se encontró el bloque de datos en la página"
    return json.loads(m.group(1))


def check_dataset(data: dict, n: int):
    t = data["trabajadores"]
    assert len(t) == n
    for key in ("id", "rut", "email"):
        values = [x[key] for x in t]
        assert len(set(values)) == n, key
    assert len({x["contrato"]["id"] for x in t}) == n
    assert all(rut_is_valid(x["rut"]) for x in t)
    for x in t:
        c = x["contrato"]
        assert c["inicio_offset_dias"] <= 0, x["id"]  # ningún contrato empieza en el futuro
        assert c["termino_offset_dias"] is None or c["termino_offset_dias"] > c["inicio_offset_dias"]
        assert all(a["fecha_offset_dias"] <= 0 for a in c["anexos"])
        assert (c["tipo"] == "Indefinido") == (c["termino_offset_dias"] is None)


def test_generate_and_write_to_page(tmp_path):
    page = tmp_path / "index.html"
    shutil.copy(ROOT / "docs" / "index.html", page)
    out_json = tmp_path / "employees.json"
    gen.main(["250", "--semilla", "9", "--json", str(out_json), "--pagina", str(page)])
    data = json.loads(out_json.read_text(encoding="utf-8"))
    check_dataset(data, 250)
    offsets = [x["contrato"]["termino_offset_dias"] for x in data["trabajadores"]]
    assert any(o is not None and o < 0 for o in offsets)          # vencidos
    assert 0 in offsets                                           # vencen hoy
    assert any(o is not None and 1 <= o <= 10 for o in offsets)   # 1-10 días
    assert any(o is not None and 15 <= o <= 30 for o in offsets)  # 15-30 días
    assert any(o is not None and o > 30 for o in offsets)         # > 30 días
    assert None in offsets                                        # indefinidos
    assert not any(o is not None and 11 <= o <= 14 for o in offsets)
    html = page.read_text(encoding="utf-8")
    assert page_data(html) == data
    assert html.count('{"id": "EMP-') == 250  # un trabajador por línea, editable a mano
    # Se puede volver a ejecutar sobre la misma página (los marcadores se conservan)
    gen.main(["5", "--json", str(out_json), "--pagina", str(page)])
    assert len(page_data(page.read_text(encoding="utf-8"))["trabajadores"]) == 5


def test_same_seed_same_data():
    assert gen.generar(40, 1) == gen.generar(40, 1)
    assert gen.generar(40, 1) != gen.generar(40, 2)


def test_small_counts_still_valid():
    for n in (1, 6, 7):
        check_dataset(gen.generar(n, 3), n)


def test_repo_page_in_sync_with_json():
    """La página publicada y el JSON de Flask deben tener los mismos datos."""
    html = (ROOT / "docs" / "index.html").read_text(encoding="utf-8")
    data = json.loads((ROOT / "data" / "employees.json").read_text(encoding="utf-8"))
    assert page_data(html) == data
    check_dataset(data, len(data["trabajadores"]))
