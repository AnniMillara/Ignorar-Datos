# ContractFlow Simulator

Plataforma **simulada** de Recursos Humanos y Remuneraciones (Chile) para entrenar y probar bots RPA:
iniciar sesión, navegar, filtrar contratos, consultar fichas y descargar Excel.

Hay **dos versiones con la misma interfaz y los mismos `data-testid`**:

| | Versión estática (`docs/`) | Versión Flask (raíz) |
|---|---|---|
| Dónde se publica | **GitHub Pages**: gratis, sin servidor | Render u otro hosting con Python |
| Datos | Escritos **directo en `docs/index.html`** | `data/employees.json` |
| Excel | Se genera en el navegador (ExcelJS) | Se genera en el servidor (OpenPyXL) |
| Login | Solo de apariencia (sessionStorage) | Sesión firmada en el servidor |
| URL de ejemplo | `…github.io/repo/#/contratos?area=Finanzas` | `…/contratos?area=Finanzas` |

- **Sin base de datos** en ninguna de las dos. Filtros, búsqueda, orden y paginación se hacen en memoria.
- `generar_datos.py` crea la cantidad de trabajadores que quieras y los escribe en ambas versiones.
- Las fechas de los contratos se guardan como *días relativos a hoy*, por lo que siempre hay contratos
  vencidos, que vencen hoy, en 1–10 días, en 15–30 días, a más de 30 días e indefinidos.
- Todos los elementos útiles para automatizar tienen `id` y `data-testid` estables.

> ⚠️ Todos los datos son ficticios. Los RUT tienen dígito verificador válido, pero se generaron al azar.
> El login es **solo demostrativo**: no es un mecanismo de seguridad apto para producción.

**Credenciales de demostración:** `admin@demo.cl` / `123456`

---

## Estructura

```
├── docs/                  # ← Versión estática para GitHub Pages
│   ├── index.html         #   página única CON LOS DATOS ESCRITOS DENTRO (bloque DATOS)
│   └── assets/            #   app.js (lógica y vistas), styles.css, favicon
├── generar_datos.py       # Genera N trabajadores y los escribe en docs/index.html y data/employees.json
├── app.py                 # Aplicación Flask (rutas, filtros, exportación)
├── data/employees.json    # Datos ficticios versionados (no se modifican en ejecución)
├── templates/             # Vistas Jinja (base, login, dashboard, colaboradores, contratos, …)
├── static/                # CSS, JS e imágenes
├── tests/                 # Pruebas pytest (Flask) + E2E Playwright
├── rpa_ejemplo.py         # Bot de ejemplo con Playwright
├── requirements.txt       # Dependencias de producción
├── requirements-dev.txt   # + pytest y Playwright
├── Procfile               # Comando de inicio (Heroku/Railway y referencia para Render)
└── render.yaml            # Blueprint opcional para Render
```

## Publicar en GitHub Pages (sin Render)

1. Sube el proyecto a GitHub (ver la sección *2. Crear el repositorio* y *3. Subir los archivos* más abajo).
   En el plan gratuito de GitHub, Pages solo funciona con repositorios **públicos**. Los datos son ficticios,
   así que no hay problema en que se vean.
2. En el repositorio: **Settings → Pages**.
3. En *Build and deployment*: **Source = Deploy from a branch**, **Branch = `main`** y carpeta **`/docs`**. Pulsa **Save**.
4. Espera 1–2 minutos y recarga la página de Settings → Pages: aparecerá *Your site is live at*
   `https://<usuario>.github.io/<repositorio>/`. Esa es la URL pública.
5. Cada `git push` (o cada edición hecha en la web de GitHub) vuelve a publicar el sitio en uno o dos minutos.
   El avance se ve en la pestaña **Actions**.

También funciona sin publicar nada: abre `docs/index.html` con doble clic. Como los datos están dentro de la página, no necesita servidor.
Sí necesita internet, porque Tailwind y ExcelJS se cargan por CDN.

Rutas de la versión estática (todas tras `#`): `#/login`, `#/dashboard`, `#/colaboradores`, `#/contratos`,
`#/contratos/CTR-0001`, `#/remuneraciones`, `#/reportes`, `#/logout`. Los filtros usan los mismos parámetros que Flask
(por ejemplo `#/contratos?tipo=Plazo%20fijo&vencimiento=prox_30&sort=dias`).

## Agregar o generar trabajadores

**Generar automáticamente** (RUT válidos, nombres únicos y todos los tramos de vencimiento cubiertos):

```powershell
python generar_datos.py 200              # 200 trabajadores nuevos
python generar_datos.py 500 --semilla 7  # otra combinación (misma semilla = mismos datos)
```

El script reemplaza el bloque `DATOS` dentro de `docs/index.html` y también `data/employees.json`.
Después haz `git add . ; git commit -m "Más trabajadores" ; git push` y GitHub Pages se actualiza solo.

**Editar a mano**: dentro de `docs/index.html`, entre `/* DATOS:INICIO` y `/* DATOS:FIN */`, hay un trabajador por línea.
Puedes copiar una línea, pegarla debajo (con coma al final de la anterior) y cambiar los valores. Se puede hacer desde la web de
GitHub con el lápiz ✏️, sin instalar nada. Reglas:

- `id`, `rut`, `email` y `contrato.id` no deben repetirse.
- `inicio_offset_dias` y `termino_offset_dias` son días respecto de hoy (`-30` = hace 30 días, `12` = en 12 días).
  `termino_offset_dias: null` significa indefinido.
- `estado_override`: `null` o `"Finiquitado"`.
- Áreas, cargos y tipos de contrato nuevos aparecen solos en los filtros.

Si editas a mano `data/employees.json` (versión Flask), copia esos cambios a la página con `python generar_datos.py --desde-json`.

## Módulos y rutas

| Módulo | Ruta | Notas |
|---|---|---|
| Login | `/login` | `?next=` vuelve a la página solicitada |
| Dashboard | `/dashboard` | KPIs de vencimiento, semáforo, dotación |
| Colaboradores | `/colaboradores` | búsqueda, área, estado laboral, orden, paginación |
| Contratos y anexos | `/contratos` | búsqueda + 6 filtros combinables, orden, paginación |
| Ficha de contrato | `/contratos/<id>` | datos del contrato, trabajador y anexos |
| Exportar contratos | `/contratos/exportar` | acepta los mismos parámetros que `/contratos` |
| Remuneraciones | `/remuneraciones` | liquidación simplificada y referencial |
| Exportar nómina | `/remuneraciones/exportar` | |
| Reportes | `/reportes` | descargas prediseñadas y resumen por área |
| Salud | `/health` | JSON sin autenticación (para Render) |

Parámetros de `/contratos` (todos opcionales y combinables):
`q`, `area`, `tipo`, `estado`, `vencimiento` (`vencido`, `hoy`, `prox_10`, `15_30`, `prox_30`, `mas_30`, `indefinido`),
`desde`, `hasta` (fecha de término, formato `AAAA-MM-DD`), `sort` (`rut`, `nombre`, `cargo`, `area`, `tipo`, `inicio`, `termino`, `dias`, `estado`), `dir` (`asc`/`desc`), `page`, `per_page` (10, 25, 50, 100).

---

## 1. Ejecutar localmente

Requisitos: Python 3.10 o superior.

```powershell
# Windows (PowerShell)
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

```bash
# macOS / Linux
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

Abre <http://localhost:5000>. Para recarga automática al editar: `FLASK_DEBUG=1` (o `$env:FLASK_DEBUG="1"` en PowerShell).

> Gunicorn no funciona en Windows; en local se usa `python app.py`. En Linux/macOS puedes probar el modo producción con
> `gunicorn app:app --bind 0.0.0.0:5000`.

### Pruebas

```powershell
pip install -r requirements-dev.txt
python -m playwright install chromium
python -m pytest -q
```

- `tests/test_app.py`: login, navegación, carga de datos, RUT, cálculo de fechas, filtros, orden, paginación,
  exportación Excel y archivos de despliegue (versión Flask).
- `tests/test_generador.py`: el generador (RUT válidos, sin duplicados, tramos de vencimiento) y que la página y el JSON tengan los mismos datos.
- `tests/test_e2e_playwright.py`: recorre la versión Flask con Chromium.
- `tests/test_e2e_pages.py`: recorre la versión estática servida como en GitHub Pages, compara los resultados con Flask,
  descarga los Excel y prueba la apertura con doble clic (`file://`).

Las pruebas E2E se omiten si Playwright no está instalado.

## 2. Crear el repositorio en GitHub

1. Entra a <https://github.com/new>.
2. Nombre: por ejemplo `contractflow-simulator`. Puede ser público o privado (Render funciona con ambos).
3. **No** marques "Add a README" ni ".gitignore" (ya vienen en el proyecto).
4. Pulsa **Create repository** y copia la URL (`https://github.com/<usuario>/contractflow-simulator.git`).

## 3. Subir los archivos

Necesitas Git instalado (<https://git-scm.com/download/win>). Desde la carpeta del proyecto:

```bash
git init                      # omitir si la carpeta ya es un repositorio
git add .
git commit -m "ContractFlow Simulator inicial"
git branch -M main
git remote add origin https://github.com/<usuario>/contractflow-simulator.git
git push -u origin main
```

El `.gitignore` excluye `.venv/`, `.env`, cachés y los Excel descargados. Alternativa sin consola: GitHub Desktop
o "Add file → Upload files" en la web de GitHub (sube también las carpetas `data/` y `docs/`, incluido el archivo `docs/.nojekyll`).

> Si solo usarás la versión estática, aquí ya terminaste: sigue con **Publicar en GitHub Pages** (arriba).
> Los pasos 4 a 6 son solo para la versión Flask en Render.

## 4. Conectar GitHub con Render

1. Crea una cuenta en <https://render.com> (puedes entrar con GitHub).
2. **New + → Web Service** → *Connect a repository* → autoriza a Render a ver el repositorio.
3. Configura:

| Campo | Valor |
|---|---|
| Language / Runtime | Python 3 |
| Branch | `main` |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `gunicorn app:app --bind 0.0.0.0:$PORT --workers 2 --timeout 60` |
| Instance Type | Free (suficiente para pruebas) |

4. En **Environment** agrega:
   - `SECRET_KEY` → un valor aleatorio largo (firma la cookie de sesión).
   - `PYTHON_VERSION` → `3.12.8` (opcional; fija la versión de Python).
   - Opcionales: `APP_TIMEZONE` (por defecto `America/Santiago`), `DEMO_USER`, `DEMO_PASSWORD`.
5. En **Advanced → Health Check Path** escribe `/health`.

> Render no lee el `Procfile`; por eso el comando de inicio se escribe en el formulario. Como alternativa,
> **New + → Blueprint** usa `render.yaml` y completa todo automáticamente (incluida una `SECRET_KEY` aleatoria).

## 5. Desplegar

Pulsa **Create Web Service**. Render instala dependencias y arranca Gunicorn; sigue el progreso en **Logs**.
El despliegue terminó bien cuando aparece `Your service is live` y el estado es *Live*.

## 6. Obtener la URL pública

La URL aparece arriba en la página del servicio, con forma `https://contractflow-simulator-xxxx.onrender.com`.
Compruébala:

- `https://<tu-url>/health` → `{"status": "ok", ...}`
- `https://<tu-url>/login` → pantalla de acceso.

En el plan gratuito el servicio se suspende tras ~15 minutos sin tráfico; la primera petición posterior puede
tardar alrededor de un minuto. Configura timeouts amplios en el bot (el ejemplo usa 60 s).

## 7. Conectar el RPA

Usa la URL pública como base. Con el bot de ejemplo:

```powershell
pip install -r requirements-dev.txt
python -m playwright install chromium
$env:BASE_URL = "https://<tu-url>.onrender.com"
$env:HEADLESS = "0"        # para ver el navegador
python rpa_ejemplo.py
```

El mismo script sirve para las dos versiones; solo cambia `BASE_URL`
(`https://<usuario>.github.io/<repositorio>` para GitHub Pages). En la versión estática, después de cada clic que
cambia de página espera un elemento o atributo (por ejemplo `data-page` de la paginación) en lugar de una carga completa:
la navegación ocurre dentro de la misma página.

El bot inicia sesión, abre Contratos desde el menú, filtra *Plazo fijo + Próximos 30 días*, recorre todas las
páginas de la tabla y descarga el Excel a `downloads/`.

Selectores principales (`page.get_by_test_id(...)`):

| Zona | data-testid |
|---|---|
| Login | `login-email`, `login-password`, `login-submit`, `login-error` |
| Menú | `nav-dashboard`, `nav-employees`, `nav-contracts`, `nav-payroll`, `nav-reports`, `nav-logout`, `btn-toggle-sidebar` (móvil) |
| Filtros contratos | `contracts-search`, `filter-area`, `filter-tipo`, `filter-estado`, `filter-vencimiento`, `filter-fecha-desde`, `filter-fecha-hasta` |
| Botones | `btn-apply-filters`, `btn-clear-filters`, `btn-export-excel`, `btn-view-contract` |
| Tabla | `contracts-table`, `contract-row` (atributos `data-contract-id`, `data-rut`, `data-status`, `data-days`), celdas `[data-col=...]`, `contracts-empty`, `contracts-results-count` (`data-count`) |
| Orden | `contracts-sort-<campo>` (atributo `data-sort-dir`) |
| Paginación | `contracts-pagination` (`data-page`, `data-pages`, `data-total`), `contracts-pagination-prev`, `contracts-pagination-next` (`aria-disabled`), `contracts-pagination-page-<n>`, `contracts-per-page` |
| Colaboradores | `employees-search`, `employees-filter-area`, `employees-filter-estado`, `employees-btn-search`, `employees-table`, `employee-row` |
| Remuneraciones | `payroll-period`, `payroll-search`, `payroll-filter-area`, `payroll-btn-search`, `payroll-btn-export`, `payroll-table`, `payroll-row` |
| Reportes | `btn-report-contracts-all`, `btn-report-contracts-30`, `btn-report-contracts-expired`, `btn-report-contracts-fixed`, `btn-report-payroll` |

Como los filtros viajan en la URL, el bot también puede ir directo a una consulta, por ejemplo
`/contratos?area=Finanzas&vencimiento=vencido`, o descargar `/contratos/exportar?tipo=Plazo%20fijo` con la sesión iniciada.

## 8. Actualizar la aplicación

```bash
git add .
git commit -m "Describe el cambio"
git push
```

Con *Auto-Deploy* activo (valor por defecto), Render vuelve a desplegar en cada `push` a `main`. Si lo desactivaste:
**Manual Deploy → Deploy latest commit**. Para cambiar los datos de prueba, edita `data/employees.json`
(los campos `*_offset_dias` son días respecto de hoy; `null` en `termino_offset_dias` significa indefinido) y haz push.

---

## Notas

- Sin estado en servidor: nada se escribe en disco, por lo que el sistema de archivos efímero de Render no afecta.
- Las remuneraciones son un cálculo simplificado con tasas referenciales (sin impuesto único ni topes imponibles),
  pensado solo para tener cifras realistas en pantalla y en Excel.
- La interfaz usa Tailwind por CDN; los estilos estructurales están en `static/css/styles.css`, así que la app sigue
  siendo navegable aunque el CDN no cargue.
- `docs/assets/styles.css` es una copia de `static/css/styles.css`. Si cambias el diseño de una versión, copia el archivo a la otra.
- En la versión estática las credenciales y los datos se ven en el código fuente de la página. Es intencional en esta
  simulación; no uses ese esquema con datos o accesos reales.
