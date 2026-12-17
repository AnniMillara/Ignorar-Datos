"""Ejemplo de bot RPA con Playwright contra ContractFlow Simulator.

Uso:
    pip install -r requirements-dev.txt
    python -m playwright install chromium
    python rpa_ejemplo.py                                   # contra http://localhost:5000
    $env:BASE_URL="https://<usuario>.github.io/<repo>"; python rpa_ejemplo.py   (versión GitHub Pages)
    set BASE_URL=https://tu-app.onrender.com && python rpa_ejemplo.py   (Windows CMD)
    $env:BASE_URL="https://tu-app.onrender.com"; python rpa_ejemplo.py  (PowerShell)

Variables opcionales: RPA_USER, RPA_PASSWORD, HEADLESS=0 (para ver el navegador).
"""
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE_URL = os.environ.get("BASE_URL", "http://localhost:5000").rstrip("/")
USER = os.environ.get("RPA_USER", "admin@demo.cl")
PASSWORD = os.environ.get("RPA_PASSWORD", "123456")
HEADLESS = os.environ.get("HEADLESS", "1") != "0"
DOWNLOAD_DIR = Path("downloads")


def run() -> Path:
    DOWNLOAD_DIR.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=HEADLESS)
        context = browser.new_context(accept_downloads=True, locale="es-CL")
        page = context.new_page()
        page.set_default_timeout(60_000)  # Render (plan gratuito) puede tardar en "despertar"

        # 1. Iniciar sesión (la raíz lleva al login tanto en Flask como en GitHub Pages)
        page.goto(f"{BASE_URL}/")
        page.get_by_test_id("login-email").fill(USER)
        page.get_by_test_id("login-password").fill(PASSWORD)
        page.get_by_test_id("login-submit").click()
        expect(page.get_by_test_id("dashboard-kpis")).to_be_visible()
        print("Sesión iniciada. Vencidos:", page.get_by_test_id("kpi-vencidos").get_attribute("data-value"))

        # 2. Navegar a Contratos por el menú lateral
        page.get_by_test_id("nav-contracts").click()
        expect(page.get_by_test_id("contracts-table")).to_be_visible()

        # 3. Aplicar filtros combinados
        page.get_by_test_id("filter-tipo").select_option("Plazo fijo")
        page.get_by_test_id("filter-vencimiento").select_option("prox_30")
        page.get_by_test_id("btn-apply-filters").click()
        page.wait_for_url(lambda url: "vencimiento=prox_30" in url)
        expect(page.get_by_test_id("filter-vencimiento")).to_have_value("prox_30")
        total = page.get_by_test_id("contracts-results-count").get_attribute("data-count")
        print(f"Contratos a plazo fijo que vencen en 30 días: {total}")

        # 4. Leer la tabla (todas las páginas)
        while True:
            for row in page.get_by_test_id("contract-row").all():
                print("  ", row.get_attribute("data-rut"), "|",
                      row.locator("[data-col=nombre] div").first.inner_text(), "|",
                      row.get_attribute("data-status"), "|", row.get_attribute("data-days"), "días")
            pagination = page.get_by_test_id("contracts-pagination")
            current = int(pagination.get_attribute("data-page"))
            nxt = page.get_by_test_id("contracts-pagination-next")
            if nxt.get_attribute("aria-disabled") == "true":
                break
            nxt.click()
            expect(pagination).to_have_attribute("data-page", str(current + 1))  # esperar la nueva página

        # 5. Descargar Excel con los filtros activos
        with page.expect_download() as info:
            page.get_by_test_id("btn-export-excel").click()
        download = info.value
        target = DOWNLOAD_DIR / download.suggested_filename
        download.save_as(target)
        print("Excel descargado en:", target.resolve())

        page.get_by_test_id("nav-logout").click()
        browser.close()
        return target


if __name__ == "__main__":
    run()
