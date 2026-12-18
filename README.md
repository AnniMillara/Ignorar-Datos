# Nexo RR. HH. — Plataforma demostrativa de recursos humanos y remuneraciones

Aplicación web 100 % frontend (HTML, CSS, JavaScript y JSON) que simula una plataforma chilena de gestión de personas: empresas, usuarios, trabajadores, contratos y anexos, liquidaciones de sueldo y reportes, con exportación a Excel en todos los módulos.

> **Todos los datos son ficticios.** El inicio de sesión es solo demostrativo: las contraseñas se guardan en texto plano dentro del navegador y **no** es un mecanismo de seguridad apto para producción. Los cálculos de remuneraciones son referenciales y no constituyen un cálculo legal.

## Acceso de demostración

| Perfil | Usuario | Contraseña | Empresa |
|---|---|---|---|
| Administrador | `admin@demo.cl` (o `admin`) | `123456` | Todas |
| Recursos Humanos | `areyes` | `demo1234` | Comercial Andes |
| Remuneraciones | `lpino` | `demo1234` | Comercial Andes |
| Supervisor | `rcampos` | `demo1234` | Constructora Cordillera Sur |
| Recursos Humanos | `mlagos` | `demo1234` | Servicios Logísticos Pacífico |
| Consulta | `dortiz` | `demo1234` | Tecnologías Austral |
| Remuneraciones | `prubio` | `demo1234` | Tecnologías Austral |
| Recursos Humanos (inactivo) | `jtoro` | `demo1234` | Agrícola Valle Verde |

## Publicar en GitHub Pages

1. Sube el repositorio a GitHub (la carpeta `docs/` contiene todo el sitio).
2. En el repositorio: **Settings → Pages**.
3. En *Build and deployment* elige **Source: Deploy from a branch**, rama **`main`** y carpeta **`/docs`**. Guarda.
4. En uno o dos minutos GitHub mostrará la URL (`https://<usuario>.github.io/<repositorio>/`).

No necesita servidor, base de datos, Render ni compilación. El archivo `docs/.nojekyll` evita que GitHub procese el sitio con Jekyll.

**Probar en tu computador:** el sitio lee los JSON con `fetch`, así que no funciona abriendo `index.html` con doble clic (`file://`). Sírvelo con cualquier servidor estático, por ejemplo:

```bash
cd docs
python -m http.server 8000
# abrir http://localhost:8000
```

## Dónde se guardan los datos

- Los datos iniciales están en `docs/data/*.json`.
- Al entrar por primera vez se copian al **localStorage** del navegador. Desde ahí, cada alta, edición o cambio de estado se guarda al instante y se mantiene aunque recargues o cierres el navegador.
- **localStorage es propio de cada navegador y equipo**: lo que registres en un computador no lo ven otras personas ni otros navegadores. Para mover los datos usa *Configuración → Exportar respaldo JSON* e *Importar JSON*.
- *Configuración → Restaurar datos iniciales* vuelve al estado de los JSON.
- Las fechas del set inicial se desplazan automáticamente según el día actual, para que siempre existan contratos vigentes, por vencer y vencidos.
- La sesión dura mientras la pestaña esté abierta (sessionStorage).

## Módulos

| Módulo | Ruta | Qué hace |
|---|---|---|
| Inicio | `#/inicio` | Indicadores y gráficos calculados con los datos: empresas, usuarios, trabajadores activos e inactivos, contratos vigentes, por vencer y vencidos, liquidaciones, evolución de la dotación, próximos términos, cumpleaños y actividad. |
| Empresas | `#/empresas` | Alta, edición, activación o desactivación, búsqueda por RUT o razón social y filtros. La ficha muestra antecedentes, dotación, usuarios y contratos. |
| Usuarios | `#/usuarios` | Alta y edición, cambio de rol, asignación de empresa, activar o desactivar. Roles: Administrador, Recursos Humanos, Remuneraciones, Supervisor y Consulta. |
| Trabajadores | `#/trabajadores` | **Ficha única**: resumen (contrato vigente, última liquidación, saldo de vacaciones, antecedentes) y pestañas de datos personales, información laboral, contratos y anexos (actuales e históricos, de cualquier empresa), remuneraciones, vacaciones y permisos, historial y antecedentes. Botón *Exportar ficha completa* (Excel con una hoja por tema). Cambio de estado laboral y traspaso de empresa. |
| Contratos | `#/contratos` | **Listado general de todas las empresas** en una sola pantalla, con filtros por empresa, trabajador, RUT, tipo, estado y fecha de vencimiento (próximos 30/60/90 días, este mes o rango de fechas). *Vista consolidada*: un registro por contrato con los datos del trabajador, la empresa, los anexos, las vacaciones y la última liquidación; se puede descargar como JSON. El estado se calcula: Vigente, Por vencer (≤ 30 días), Vencido o Finalizado. |
| Anexos | `#/anexos` | Prórrogas, cambios de sueldo, jornada o cargo. Al quedar firmados, el cambio se aplica al contrato y a la ficha. |
| Remuneraciones | `#/remuneraciones` | Liquidaciones por trabajador y periodo con haberes, descuentos y líquido; generación masiva del periodo; estados Pendiente → Generada → Pagada. Cada liquidación se asocia sola al contrato y la empresa vigentes **en ese periodo**. |
| Reportes | `#/reportes` | Nueve informes con filtros, gráfico, tabla y Excel: dotación por empresa, activos e inactivos, por área, por cargo, tipos de contrato, contratos por estado y por fecha de término, remuneraciones por periodo y liquidaciones por estado. |
| Configuración | `#/configuracion` | Respaldo e importación JSON, restaurar datos, generador de trabajadores ficticios y parámetros de cálculo (UF, UTM, IMM). |

### Cómo se relacionan los módulos

Las reglas que mantienen los datos coherentes entre módulos:

- **Trabajador:** se incorpora en una empresa activa y queda *En incorporación*.
- **Contrato:** solo se crea para un trabajador existente. Al crearlo, el trabajador pasa a *Activo* y su ficha toma el cargo, el sueldo y la jornada del contrato.
- **Contratos simultáneos:** un trabajador no puede tener dos contratos vigentes a la vez.
- **Ficha ↔ contrato:** si cambias cargo, área, sueldo o jornada en la ficha de alguien con contrato vigente, se registra un anexo firmado y el contrato se actualiza. Si editas el contrato vigente (o firmas un anexo), la ficha se actualiza.
- **Cambio de empresa (traspaso):** finaliza el contrato vigente con causal y fecha, mueve al trabajador a la nueva empresa y ofrece crear el nuevo contrato. Los contratos y liquidaciones anteriores conservan su empresa original.
- **Vacaciones y permisos:** se registran en la ficha (vacaciones, permisos con o sin goce, licencias). El saldo es referencial: 1,25 días hábiles por mes trabajado menos las vacaciones aprobadas; no descuenta feriados.
- **Término de contrato:** al finalizarlo se puede dejar al trabajador *Inactivo*.
- **Liquidación:** se asocia al contrato vigente en el periodo liquidado, con una sola liquidación por trabajador y periodo.
- **Alcance por empresa:** al entrar se ven **todas las empresas**. Elegir una empresa en la barra superior es opcional; mientras haya una elegida, los listados y reportes muestran un aviso con el botón *Ver todas las empresas*. La ficha de un trabajador y la búsqueda global no dependen de esa elección. Los usuarios que no son administradores solo ven su empresa.
- **Permisos:** los perfiles sin acceso a Remuneraciones (Supervisor) no reciben datos de liquidaciones en fichas, búsqueda, vista consolidada, JSON ni Excel.
- **Historial:** cada acción queda registrada en la auditoría y aparece en el historial del trabajador y del contrato.

## Exportación a Excel

Cada listado y reporte tiene un botón **Exportar a Excel**, implementado con SheetJS incluido en `docs/vendor/`. El archivo:

- Exporta lo que está filtrado en pantalla.
- Trae una fila de encabezados y fechas como fechas reales de Excel.
- Muestra los montos con formato `$`.
- Incluye una hoja *Información* con los filtros aplicados, el usuario y la empresa.

## Preparada para automatización externa

La plataforma **no** incluye automatizaciones. Para que un robot externo (por ejemplo, con Playwright) pueda operarla como un usuario normal, ofrece:

- **Rutas estables por hash:** por ejemplo `#/trabajadores?empresa=EMP-001&estado=Activo&pagina=2`. Los filtros, la búsqueda (`q`), el orden (`orden`, `dir`) y la paginación (`pagina`, `por_pagina`) van en la URL.
- **Atributos `id` y `data-testid` estables:**

| Elemento | Atributos |
|---|---|
| Login | `login-usuario`, `login-clave`, `btn-ingresar`, `login-error` |
| Selector de empresa | `selector-empresa`, `empresa-opcion-<ID>` |
| Menú | `menu-inicio`, `menu-empresas`, `menu-trabajadores`, … `btn-cerrar-sesion` |
| Listados | `buscar`, `filtro-<campo>`, `btn-buscar`, `btn-exportar-excel`, `tabla-<listado>`, `fila-<entidad>` (con `data-id`, `data-rut`, `data-estado`), `ordenar-<columna>`, `total-resultados` (`data-total`), `paginacion` (`data-pagina`, `data-paginas`), `pagina-anterior`, `pagina-siguiente`, `filas-por-pagina` |
| Formularios | `campo-<nombre>` (también como `id`), `btn-guardar`, `btn-cancelar`, mensajes de error en `.error-msg` |
| Fichas | `tab-<pestaña>`, `trabajador-estado`, `contrato-estado`, `liquidacion-estado` (con `data-estado`), `liquido-a-pagar` |
| Diálogos y avisos | `modal`, `modal-confirmar`, `modal-cancelar`, `aviso` |
| Configuración | `btn-exportar-json`, `input-importar-json`, `btn-restaurar-datos` |
| Contratos consolidados | `vista-consolidada`, `datos-contratos` (JSON con todos los registros filtrados, `data-total`), `btn-exportar-json-consolidado`, filas con `data-trabajador-id`, `data-rut`, `data-empresa-id`, `data-termino` |
| Ficha del trabajador | `resumen-ficha`, `panel-contrato-actual`, `tabla-anexos-trabajador`, `tabla-ausencias`, `vacaciones-saldo`, `btn-registrar-ausencia`, `btn-exportar-ficha` |
| Búsqueda global | `resultado-trabajador` (`data-id`, `data-rut`), `fila-contrato-busqueda`, `ir-<pestaña>` |
| Alcance | `aviso-alcance`, `btn-ver-todas-empresas` |

- **Consulta consolidada para un robot:** `#/contratos?vista=consolidada&por_pagina=todos` entrega en una sola pantalla todos los contratos con sus datos asociados, también como JSON incrustado (`datos-contratos`). Se puede acotar con `empresa`, `trabajador`, `rut`, `tipo`, `estado`, `vence` (30, 60, 90, mes), `vence_desde` y `vence_hasta`.
- **Accesibilidad:** cada campo tiene su `<label for>` y los encabezados de tabla usan `<th scope="col">`.

## Estructura

```
docs/
├── index.html            página única
├── css/app.css           diseño propio (sin frameworks)
├── data/*.json           datos iniciales: 5 empresas, 8 usuarios, 50 trabajadores, 50 contratos, 15 anexos, 30 liquidaciones, 32 ausencias, 150 documentos
├── js/core.js            datos, sesión, permisos, catálogos, consultas y cálculo de liquidaciones
├── js/ui.js              componentes: listados, formularios, modales, gráficos, Excel
├── js/app.js             rutas, menú, barra superior y arranque
├── js/views-*.js         pantallas de cada módulo
└── vendor/xlsx.full.min.js   SheetJS 0.20.3
```

La carpeta `version-anterior/` contiene el trabajo previo (Flask y la primera versión estática). No se usa en el sitio publicado.
