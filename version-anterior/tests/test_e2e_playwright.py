"""Prueba E2E con Playwright: levanta la app en un hilo y ejecuta el bot de ejemplo.

Se omite automáticamente si Playwright o Chromium no están instalados.
"""
import sys
import threading
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

sync_api = pytest.importorskip("playwright.sync_api")
from openpyxl import load_workbook  # noqa: E402
from werkzeug.serving import make_server  # noqa: E402

import app as appmod  # noqa: E402


@pytest.fixture(scope="module")
def base_url():
    server = make_server("127.0.0.1", 0, appmod.app, threaded=True)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    yield f"http://127.0.0.1:{server.server_port}"
    server.shutdown()


@pytest.fixture(scope="module")
def browser():
    with sync_api.sync_playwright() as p:
        try:
            b = p.chromium.launch()
        except Exception as exc:  # navegador no instalado
            pytest.skip(f"Chromium no disponible: {exc}")
        yield b
        b.close()


def test_rpa_bot_flow(base_url, tmp_path, monkeypatch):
    import rpa_ejemplo
    monkeypatch.chdir(tmp_path)
    monkeypatch.setattr(rpa_ejemplo, "BASE_URL", base_url)
    monkeypatch.setattr(rpa_ejemplo, "DOWNLOAD_DIR", tmp_path / "downloads")
    file = rpa_ejemplo.run()
    assert file.exists() and file.suffix == ".xlsx"
    ws = load_workbook(file).active
    data = list(ws.iter_rows(min_row=5, values_only=True))
    expected = [r for r in appmod.build_rows() if r["tipo"] == "Plazo fijo" and r["dias"] is not None and 0 <= r["dias"] <= 30]
    assert len(data) == len(expected) > 0
    assert all(row[4] == "Plazo fijo" for row in data)


def test_login_error_sorting_and_pagination(base_url, browser):
    page = browser.new_page()
    expect = sync_api.expect
    page.goto(base_url + "/contratos")  # sin sesión -> login
    page.get_by_test_id("login-email").fill("admin@demo.cl")
    page.get_by_test_id("login-password").fill("incorrecta")
    page.get_by_test_id("login-submit").click()
    expect(page.get_by_test_id("login-error")).to_be_visible()
    page.get_by_test_id("login-password").fill("123456")
    page.get_by_test_id("login-submit").click()
    expect(page.get_by_test_id("contracts-table")).to_be_visible()  # respeta ?next

    expect(page.get_by_test_id("contract-row")).to_have_count(10)
    page.get_by_test_id("contracts-pagination-page-2").click()
    expect(page.get_by_test_id("contracts-pagination")).to_have_attribute("data-page", "2")
    page.get_by_test_id("contracts-per-page").select_option("25")
    expect(page.get_by_test_id("contract-row")).to_have_count(25)
    expect(page.get_by_test_id("contracts-pagination")).to_have_attribute("data-page", "1")

    page.get_by_test_id("contracts-sort-dias").click()
    page.get_by_test_id("contracts-sort-dias").click()  # descendente
    expect(page.get_by_test_id("contracts-sort-dias")).to_have_attribute("data-sort-dir", "desc")

    page.get_by_test_id("contracts-search").fill(appmod.EMPLOYEES[0]["rut"])
    page.get_by_test_id("contracts-search").press("Enter")
    expect(page.get_by_test_id("contract-row")).to_have_count(1)
    page.get_by_test_id("btn-view-contract").click()
    expect(page.get_by_test_id("detail-rut")).to_have_text(appmod.EMPLOYEES[0]["rut"])

    for nav, marker in [("nav-employees", "employees-table"), ("nav-payroll", "payroll-table"),
                        ("nav-reports", "reports-list"), ("nav-dashboard", "dashboard-kpis")]:
        page.get_by_test_id(nav).click()
        expect(page.get_by_test_id(marker)).to_be_visible()
    page.close()


def test_mobile_sidebar(base_url, browser):
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    page = ctx.new_page()
    page.goto(base_url + "/login")
    page.get_by_test_id("login-email").fill("admin@demo.cl")
    page.get_by_test_id("login-password").fill("123456")
    page.get_by_test_id("login-submit").click()
    expect = sync_api.expect
    expect(page.get_by_test_id("nav-contracts")).not_to_be_in_viewport()
    page.get_by_test_id("btn-toggle-sidebar").click()
    expect(page.get_by_test_id("nav-contracts")).to_be_in_viewport()
    page.get_by_test_id("nav-contracts").click()
    expect(page.get_by_test_id("contracts-table")).to_be_attached()
    ctx.close()
