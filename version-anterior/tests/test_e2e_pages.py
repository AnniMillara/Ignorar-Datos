"""E2E de la versión estática (docs/) tal como la serviría GitHub Pages.

Levanta un servidor de archivos estáticos sobre docs/ y la recorre con Playwright.
Necesita internet (Tailwind y ExcelJS se cargan por CDN). Se omite si Playwright no está instalado.
"""
import functools
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
sys.path.insert(0, str(ROOT))

sync_api = pytest.importorskip("playwright.sync_api")
from openpyxl import load_workbook  # noqa: E402

import app as appmod  # noqa: E402  (misma lógica de negocio, para comparar resultados)


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@pytest.fixture(scope="module")
def base_url():
    handler = functools.partial(QuietHandler, directory=str(DOCS))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    # Simula la URL de un repositorio en GitHub Pages: https://usuario.github.io/repo/
    yield f"http://127.0.0.1:{server.server_address[1]}"
    server.shutdown()


@pytest.fixture(scope="module")
def browser():
    with sync_api.sync_playwright() as p:
        try:
            b = p.chromium.launch()
        except Exception as exc:
            pytest.skip(f"Chromium no disponible: {exc}")
        yield b
        b.close()


def login(page, base_url):
    page.goto(base_url + "/")
    page.get_by_test_id("login-email").fill("admin@demo.cl")
    page.get_by_test_id("login-password").fill("123456")
    page.get_by_test_id("login-submit").click()
    sync_api.expect(page.get_by_test_id("dashboard-kpis")).to_be_visible()


def test_rpa_bot_against_static_site(base_url, tmp_path, monkeypatch):
    import rpa_ejemplo
    monkeypatch.setattr(rpa_ejemplo, "BASE_URL", base_url)
    monkeypatch.setattr(rpa_ejemplo, "DOWNLOAD_DIR", tmp_path / "downloads")
    file = rpa_ejemplo.run()
    ws = load_workbook(file).active
    assert [c.value for c in ws[4]][:9] == ["RUT", "Nombre completo", "Cargo", "Área", "Tipo de contrato",
                                            "Fecha de inicio", "Fecha de término", "Días para vencer", "Estado"]
    data = list(ws.iter_rows(min_row=5, values_only=True))
    expected = [r for r in appmod.build_rows() if r["tipo"] == "Plazo fijo" and r["dias"] is not None and 0 <= r["dias"] <= 30]
    assert len(data) == len(expected) > 0
    assert sorted(row[0] for row in data) == sorted(r["rut"] for r in expected)
    by_rut = {r["rut"]: r for r in expected}
    for row in data:  # las fechas del Excel coinciden con las de Flask
        assert row[6].date() == by_rut[row[0]]["fecha_termino"]


def test_static_matches_flask_counts(base_url, browser):
    page = browser.new_page()
    expect = sync_api.expect
    page.goto(base_url + "/#/contratos?area=Finanzas")  # sin sesión -> login con next
    expect(page.get_by_test_id("login-form")).to_be_visible()
    page.get_by_test_id("login-password").fill("mala")
    page.get_by_test_id("login-email").fill("admin@demo.cl")
    page.get_by_test_id("login-submit").click()
    expect(page.get_by_test_id("login-error")).to_be_visible()
    page.get_by_test_id("login-password").fill("123456")
    page.get_by_test_id("login-submit").click()
    expect(page.get_by_test_id("filter-area")).to_have_value("Finanzas")

    rows = appmod.build_rows()
    for bucket in ("vencido", "hoy", "prox_10", "15_30", "mas_30", "indefinido"):
        page.goto(f"{base_url}/#/contratos?vencimiento={bucket}&per_page=100")
        n = sum(1 for r in rows if appmod.in_bucket(r, bucket))
        expect(page.get_by_test_id("contracts-results-count")).to_have_attribute("data-count", str(n))
        expect(page.get_by_test_id("contract-row")).to_have_count(n)

    page.goto(base_url + "/#/contratos")
    expect(page.get_by_test_id("contract-row")).to_have_count(min(10, len(rows)))
    page.get_by_test_id("contracts-sort-rut").click()
    page.get_by_test_id("contracts-sort-rut").click()
    expect(page.get_by_test_id("contracts-sort-rut")).to_have_attribute("data-sort-dir", "desc")
    expected_first = max(rows, key=lambda r: appmod.rut_number(r["rut"]))["rut"]
    expect(page.get_by_test_id("contract-row").first).to_have_attribute("data-rut", expected_first)
    page.get_by_test_id("contracts-per-page").select_option("25")
    expect(page.get_by_test_id("contracts-pagination")).to_have_attribute("data-page", "1")
    expect(page.get_by_test_id("contract-row")).to_have_count(min(25, len(rows)))

    page.get_by_test_id("contracts-search").fill(appmod.EMPLOYEES[0]["rut"])
    page.get_by_test_id("contracts-search").press("Enter")
    expect(page.get_by_test_id("contract-row")).to_have_count(1)
    page.get_by_test_id("btn-view-contract").click()
    expect(page.get_by_test_id("detail-rut")).to_have_text(appmod.EMPLOYEES[0]["rut"])

    for nav, marker in [("nav-employees", "employees-table"), ("nav-payroll", "payroll-table"),
                        ("nav-reports", "reports-list"), ("nav-dashboard", "dashboard-kpis")]:
        page.get_by_test_id(nav).click()
        expect(page.get_by_test_id(marker)).to_be_visible()
    vencidos = sum(1 for r in rows if r["estado"] == "Vencido")
    expect(page.get_by_test_id("kpi-vencidos")).to_have_attribute("data-value", str(vencidos))

    page.get_by_test_id("nav-logout").click()
    expect(page.get_by_test_id("login-form")).to_be_visible()
    page.goto(base_url + "/#/dashboard")
    expect(page.get_by_test_id("login-form")).to_be_visible()  # sesión cerrada
    page.close()


def test_static_payroll_and_reports_export(base_url, browser, tmp_path):
    ctx = browser.new_context(accept_downloads=True)
    page = ctx.new_page()
    login(page, base_url)
    page.get_by_test_id("nav-payroll").click()
    with page.expect_download() as info:
        page.get_by_test_id("payroll-btn-export").click()
    path = tmp_path / info.value.suggested_filename
    info.value.save_as(path)
    data = list(load_workbook(path).active.iter_rows(min_row=5, values_only=True))
    assert len(data) == len(appmod.payroll_rows({}))

    page.get_by_test_id("nav-reports").click()
    with page.expect_download() as info:
        page.get_by_test_id("btn-report-contracts-expired").click()
    path = tmp_path / info.value.suggested_filename
    info.value.save_as(path)
    data = list(load_workbook(path).active.iter_rows(min_row=5, values_only=True))
    assert len(data) == sum(1 for r in appmod.build_rows() if r["dias"] is not None and r["dias"] < 0)
    ctx.close()


def test_opens_with_double_click(browser):
    """Como los datos están dentro de la página, también funciona abriendo el archivo (file://)."""
    page = browser.new_page()
    page.goto((DOCS / "index.html").as_uri())
    page.get_by_test_id("login-email").fill("admin@demo.cl")
    page.get_by_test_id("login-password").fill("123456")
    page.get_by_test_id("login-submit").click()
    sync_api.expect(page.get_by_test_id("kpi-total")).to_have_attribute("data-value", str(len(appmod.EMPLOYEES)))
    page.close()
