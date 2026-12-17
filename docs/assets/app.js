// ContractFlow · versión estática para GitHub Pages.
// Todo ocurre en el navegador: datos (window.DATOS, escritos en index.html), filtros, orden,
// paginación y generación del Excel (ExcelJS). Rutas con hash: #/contratos?area=Finanzas
(function () {
  "use strict";

  // ------------------------------------------------------------------ configuración
  var DATA = window.DATOS || { empresa: {}, trabajadores: [] };
  var DEMO_USER = "admin@demo.cl";   // credenciales SOLO demostrativas (visibles a propósito)
  var DEMO_PASS = "123456";
  var TZ = "America/Santiago";
  var PER_PAGE = [10, 25, 50, 100];
  var DAY = 86400000;
  var SESSION_KEY = "contractflow_user";
  var app = document.getElementById("app");
  var pendingFlash = null;

  // ------------------------------------------------------------------ utilidades
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function stripAccents(s) { return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function rutDigits(r) { return String(r).replace(/[.\-]/g, "").toLowerCase(); }
  function rutNumber(r) { return parseInt(String(r).replace(/\./g, "").split("-")[0], 10); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function chileParts(date) {
    var parts = {};
    new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
      .formatToParts(date).forEach(function (p) { parts[p.type] = p.value; });
    return parts;
  }
  // Fechas como "días desde 1970-01-01" (UTC): sin problemas de horario de verano.
  function todayDays() { var p = chileParts(new Date()); return Date.UTC(+p.year, +p.month - 1, +p.day) / DAY; }
  function iso(days) { return new Date(days * DAY).toISOString().slice(0, 10); }
  function fecha(days) { if (days == null) return "—"; var s = iso(days).split("-"); return s[2] + "-" + s[1] + "-" + s[0]; }
  function parseIso(s) {
    if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    var p = s.split("-"), t = Date.UTC(+p[0], +p[1] - 1, +p[2]);
    return isNaN(t) ? null : t / DAY;
  }
  function clp(n) { return "$" + String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }
  function uniqSorted(list) { return Array.from(new Set(list)).sort(); }
  function cmp(a, b) { return a < b ? -1 : a > b ? 1 : 0; }

  // ------------------------------------------------------------------ iconos
  var ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    contract: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h8"/><path d="M8 17h5"/><path d="M8 9h2"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54Z"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    "chevron-left": '<path d="m15 18-6-6 6-6"/>',
    "chevron-right": '<path d="m9 18 6-6-6-6"/>',
    sort: '<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>',
    "arrow-up": '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    "arrow-down": '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    check: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m22 4-10 10.01-3-3"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    menu: '<path d="M4 12h16"/><path d="M4 6h16"/><path d="M4 18h16"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    "arrow-left": '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    paperclip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    building: '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>',
    logo: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="m9 15 2 2 4-4"/>'
  };
  function icon(name, cls) {
    return '<svg class="' + (cls || "icon") + '" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + "</svg>";
  }

  // ------------------------------------------------------------------ modelo
  var EMPLOYEES = DATA.trabajadores || [];
  var COMPANY = DATA.empresa || {};
  var AREAS = uniqSorted(EMPLOYEES.map(function (e) { return e.area; }));
  var CONTRACT_TYPES = uniqSorted(EMPLOYEES.map(function (e) { return e.contrato.tipo; }));
  var WORK_STATES = uniqSorted(EMPLOYEES.map(function (e) { return e.estado_laboral; }));
  var CONTRACT_STATES = ["Vigente", "Por vencer", "Vence hoy", "Vencido", "Finiquitado"];
  var BUCKETS = [
    ["vencido", "Vencidos"], ["hoy", "Vencen hoy"], ["prox_10", "Próximos 10 días (1 a 10)"],
    ["15_30", "Entre 15 y 30 días"], ["prox_30", "Próximos 30 días (0 a 30)"], ["mas_30", "Más de 30 días"],
    ["indefinido", "Sin fecha de término"]
  ];
  var IMM_REFERENCIAL = 539000;
  var AFP_COMISION = { Capital: 1.44, Cuprum: 1.44, Habitat: 1.27, Modelo: 0.58, PlanVital: 1.16, Provida: 1.45, Uno: 0.46 };
  var MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  function contractStatus(d, override) {
    if (override) return override;
    if (d == null) return "Vigente";
    if (d < 0) return "Vencido";
    if (d === 0) return "Vence hoy";
    if (d <= 30) return "Por vencer";
    return "Vigente";
  }
  function semaphore(d, status) {
    if (status === "Finiquitado") return "gris";
    if (d == null || d > 30) return "verde";
    if (d > 10) return "naranja";
    return "rojo";
  }
  function buildRows() {
    var ref = todayDays();
    return EMPLOYEES.map(function (e) {
      var c = e.contrato;
      var end = c.termino_offset_dias == null ? null : ref + c.termino_offset_dias;
      var dias = end == null ? null : end - ref;
      var estado = contractStatus(dias, c.estado_override);
      return {
        id: c.id, employee_id: e.id, rut: e.rut,
        nombre_completo: e.nombres + " " + e.apellido_paterno + " " + e.apellido_materno,
        nombres: e.nombres, apellidos: e.apellido_paterno + " " + e.apellido_materno,
        email: e.email, cargo: e.cargo, area: e.area, sede: e.sede, estado_laboral: e.estado_laboral,
        tipo: c.tipo, jornada: c.jornada, fecha_inicio: ref + c.inicio_offset_dias, fecha_termino: end,
        dias: dias, estado: estado, semaforo: semaphore(dias, estado),
        sueldo_base: e.sueldo_base, no_imponibles: e.no_imponibles, afp: e.afp, salud: e.salud,
        anexos: (c.anexos || []).map(function (a) { return Object.assign({}, a, { fecha: ref + a.fecha_offset_dias }); })
      };
    });
  }
  function inBucket(r, b) {
    var d = r.dias;
    if (b === "indefinido") return d == null;
    if (d == null) return false;
    switch (b) {
      case "vencido": return d < 0;
      case "hoy": return d === 0;
      case "prox_10": return d >= 1 && d <= 10;
      case "15_30": return d >= 15 && d <= 30;
      case "prox_30": return d >= 0 && d <= 30;
      case "mas_30": return d > 30;
      default: return true;
    }
  }
  function filterRows(rows, p) {
    var q = stripAccents((p.get("q") || "").trim()), qRut = rutDigits(q);
    var area = p.get("area") || "", tipo = p.get("tipo") || "", estado = p.get("estado") || "";
    var estadoLab = p.get("estado_laboral") || "", bucket = p.get("vencimiento") || "";
    var desde = parseIso(p.get("desde")), hasta = parseIso(p.get("hasta"));
    return rows.filter(function (r) {
      if (q) {
        var hay = stripAccents([r.nombre_completo, r.cargo, r.area, r.id, r.email].join(" "));
        if (hay.indexOf(q) < 0 && !(qRut && rutDigits(r.rut).indexOf(qRut) >= 0)) return false;
      }
      if (area && r.area !== area) return false;
      if (tipo && r.tipo !== tipo) return false;
      if (estado && r.estado !== estado) return false;
      if (estadoLab && r.estado_laboral !== estadoLab) return false;
      if (bucket && !inBucket(r, bucket)) return false;
      if (desde != null && (r.fecha_termino == null || r.fecha_termino < desde)) return false;
      if (hasta != null && (r.fecha_termino == null || r.fecha_termino > hasta)) return false;
      return true;
    });
  }
  var SORT_KEYS = {
    rut: function (r) { return rutNumber(r.rut); },
    nombre: function (r) { return stripAccents(r.apellidos + " " + r.nombres); },
    cargo: function (r) { return stripAccents(r.cargo); },
    area: function (r) { return r.area; },
    tipo: function (r) { return r.tipo; },
    inicio: function (r) { return r.fecha_inicio; },
    termino: function (r) { return r.fecha_termino == null ? Infinity : r.fecha_termino; },
    dias: function (r) { return r.dias == null ? Infinity : r.dias; },
    estado: function (r) { return r.estado; }
  };
  function sortRows(rows, sort, dir) {
    var key = SORT_KEYS[sort] || SORT_KEYS.termino, sign = dir === "desc" ? -1 : 1;
    return rows.slice().sort(function (a, b) { return sign * cmp(key(a), key(b)); });
  }
  function paginate(rows, p) {
    var perPage = parseInt(p.get("per_page"), 10);
    if (PER_PAGE.indexOf(perPage) < 0) perPage = 10;
    var total = rows.length, pages = Math.max(1, Math.ceil(total / perPage));
    var page = parseInt(p.get("page"), 10);
    if (isNaN(page)) page = 1;
    page = Math.min(Math.max(page, 1), pages);
    var start = (page - 1) * perPage;
    return { rows: rows.slice(start, start + perPage), page: page, pages: pages, per_page: perPage, total: total,
             first: total ? start + 1 : 0, last: Math.min(start + perPage, total) };
  }
  function payrollLine(r) {
    var base = r.jornada.indexOf("Parcial") === 0 ? Math.round(r.sueldo_base * 30 / 42) : r.sueldo_base;
    var grat = Math.min(Math.round(base * 0.25), Math.round(4.75 * IMM_REFERENCIAL / 12));
    var imponible = base + grat;
    var afp = Math.round(imponible * (10 + (AFP_COMISION[r.afp] || 1)) / 100);
    var salud = Math.round(imponible * 0.07);
    var ces = r.tipo === "Indefinido" ? Math.round(imponible * 0.006) : 0;
    var desc = afp + salud + ces;
    return Object.assign({}, r, { base_mes: base, gratificacion: grat, imponible: imponible, desc_afp: afp,
      desc_salud: salud, desc_cesantia: ces, total_descuentos: desc, liquido: imponible - desc + r.no_imponibles });
  }
  function payrollPeriods() {
    var p = chileParts(new Date()), y = +p.year, m = +p.month, out = [];
    for (var i = 0; i < 6; i++) { out.push(y + "-" + pad(m)); m -= 1; if (m === 0) { m = 12; y -= 1; } }
    return out;
  }
  function periodLabel(per) { var s = per.split("-"); var n = MONTHS[+s[1] - 1]; return n.charAt(0).toUpperCase() + n.slice(1) + " " + s[0]; }
  function payrollRows(p) {
    var rows = buildRows().filter(function (r) { return r.estado !== "Vencido" && r.estado !== "Finiquitado"; });
    var sub = new URLSearchParams();
    if (p.get("q")) sub.set("q", p.get("q"));
    if (p.get("area")) sub.set("area", p.get("area"));
    return sortRows(filterRows(rows, sub), "nombre", "asc").map(payrollLine);
  }

  // ------------------------------------------------------------------ rutas y sesión
  var route = { path: "/", params: new URLSearchParams() };
  function parseHash() {
    var h = location.hash.replace(/^#/, "") || "/";
    var i = h.indexOf("?");
    return { path: i < 0 ? h : h.slice(0, i), params: new URLSearchParams(i < 0 ? "" : h.slice(i + 1)) };
  }
  function buildHash(path, params) {
    var clean = new URLSearchParams();
    params.forEach(function (v, k) { if (v !== "" && v != null) clean.set(k, v); });
    var qs = clean.toString();
    return "#" + path + (qs ? "?" + qs : "");
  }
  function hrefWith(changes) {
    var p = new URLSearchParams(route.params.toString());
    Object.keys(changes).forEach(function (k) {
      if (changes[k] == null || changes[k] === "") p.delete(k); else p.set(k, changes[k]);
    });
    return buildHash(route.path, p);
  }
  function link(path, obj) {
    var p = new URLSearchParams();
    Object.keys(obj || {}).forEach(function (k) { p.set(k, obj[k]); });
    return buildHash(path, p);
  }
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
  function redirect(hash) { if (location.hash === hash) render(); else location.replace(hash); }
  function currentUser() { try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch (e) { return null; } }

  // ------------------------------------------------------------------ componentes
  function statusBadge(r) {
    return '<span class="badge badge-' + r.semaforo + '" data-testid="contract-status" data-status="' + esc(r.estado) + '"><span class="dot"></span>' + esc(r.estado) + "</span>";
  }
  function daysLabel(r) {
    if (r.dias == null) return '<span class="text-muted">Indefinido</span>';
    if (r.dias < 0) return '<span class="days days-rojo">Vencido hace ' + plural(-r.dias, "día", "días") + "</span>";
    if (r.dias === 0) return '<span class="days days-rojo">Vence hoy</span>';
    return '<span class="days days-' + r.semaforo + '">' + plural(r.dias, "día", "días") + "</span>";
  }
  function sortHeader(field, label, sort, dir, prefix) {
    var active = sort === field, next = active && dir === "asc" ? "desc" : "asc";
    var aria = active ? (dir === "asc" ? "ascending" : "descending") : "none";
    var ic = active ? icon(dir === "asc" ? "arrow-up" : "arrow-down", "icon-xs") : icon("sort", "icon-xs opacity-40");
    var tid = prefix + "-sort-" + field;
    return '<th scope="col" aria-sort="' + aria + '"><a href="' + esc(hrefWith({ sort: field, dir: next, page: null })) + '" class="th-sort ' + (active ? "is-active" : "") +
      '" id="' + tid + '" data-testid="' + tid + '" data-sort-field="' + field + '" data-sort-dir="' + (active ? dir : "") + '">' + esc(label) + " " + ic + "</a></th>";
  }
  function options(list, selected, emptyLabel) {
    return (emptyLabel != null ? '<option value="">' + esc(emptyLabel) + "</option>" : "") + list.map(function (o) {
      var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o;
      return '<option value="' + esc(v) + '"' + (String(v) === String(selected || "") ? " selected" : "") + ">" + esc(l) + "</option>";
    }).join("");
  }
  function paginationBar(p, prefix) {
    var tid = function (s) { return 'id="' + prefix + "-pagination-" + s + '" data-testid="' + prefix + "-pagination-" + s + '"'; };
    var html = '<div class="pagination" id="' + prefix + '-pagination" data-testid="' + prefix + '-pagination" data-page="' + p.page + '" data-pages="' + p.pages + '" data-total="' + p.total + '">' +
      '<div class="flex items-center gap-3 text-sm text-muted"><span ' + tid("info") + ">Mostrando <strong>" + p.first + "</strong>–<strong>" + p.last + "</strong> de <strong>" + p.total + "</strong></span>" +
      '<label class="flex items-center gap-2"><span class="hidden sm:inline">Filas</span><select class="input input-sm js-per-page" id="' + prefix + '-per-page" data-testid="' + prefix + '-per-page" aria-label="Filas por página">' +
      options(PER_PAGE, p.per_page) + "</select></label></div><nav class=\"flex items-center gap-1\" aria-label=\"Paginación\">";
    html += p.page > 1
      ? '<a class="page-btn" href="' + esc(hrefWith({ page: p.page - 1 })) + '" ' + tid("prev") + ' aria-label="Página anterior">' + icon("chevron-left", "icon-sm") + "</a>"
      : '<span class="page-btn is-disabled" ' + tid("prev") + ' aria-disabled="true">' + icon("chevron-left", "icon-sm") + "</span>";
    for (var n = 1; n <= p.pages; n++) {
      if (n === 1 || n === p.pages || Math.abs(n - p.page) <= 1) {
        html += '<a class="page-btn ' + (n === p.page ? "is-current" : "") + '" href="' + esc(hrefWith({ page: n })) + '" ' + tid("page-" + n) + (n === p.page ? ' aria-current="page"' : "") + ">" + n + "</a>";
      } else if (Math.abs(n - p.page) === 2) { html += '<span class="page-gap">…</span>'; }
    }
    html += p.page < p.pages
      ? '<a class="page-btn" href="' + esc(hrefWith({ page: p.page + 1 })) + '" ' + tid("next") + ' aria-label="Página siguiente">' + icon("chevron-right", "icon-sm") + "</a>"
      : '<span class="page-btn is-disabled" ' + tid("next") + ' aria-disabled="true">' + icon("chevron-right", "icon-sm") + "</span>";
    return html + "</nav></div>";
  }
  function flashHtml() {
    if (!pendingFlash) return "";
    var f = pendingFlash; pendingFlash = null;
    return '<div class="flash flash-' + f.type + '" role="status" data-testid="flash-message">' + icon(f.type === "success" ? "check" : "info", "icon-sm") +
      "<span>" + esc(f.text) + '</span><button type="button" class="ml-auto js-dismiss" aria-label="Cerrar">' + icon("x", "icon-sm") + "</button></div>";
  }

  var NAV = [
    ["/dashboard", "Dashboard", "dashboard", "nav-dashboard"],
    ["/colaboradores", "Colaboradores", "users", "nav-employees"],
    ["/contratos", "Contratos y anexos", "contract", "nav-contracts"],
    ["/remuneraciones", "Remuneraciones", "wallet", "nav-payroll"],
    ["/reportes", "Reportes", "chart", "nav-reports"]
  ];
  function shell(active, breadcrumb, heading, content) {
    var user = currentUser() || {};
    var nav = NAV.map(function (n) {
      var on = active === n[0];
      return '<a href="#' + n[0] + '" class="nav-link ' + (on ? "is-active" : "") + '" id="' + n[3] + '" data-testid="' + n[3] + '"' + (on ? ' aria-current="page"' : "") + ">" + icon(n[2]) + "<span>" + n[1] + "</span></a>";
    }).join("");
    var t = todayDays();
    return '<div class="shell">' +
      '<aside class="sidebar" id="sidebar" data-testid="sidebar">' +
        '<div class="sidebar-brand"><span class="brand-mark">' + icon("logo") + '</span><div><div class="brand-name">ContractFlow</div><div class="brand-sub">RR. HH. y Remuneraciones</div></div></div>' +
        '<div class="sidebar-company" title="' + esc(COMPANY.razon_social) + '">' + icon("building", "icon-sm") + '<div class="min-w-0"><div class="truncate font-medium text-gray-800">' + esc(COMPANY.razon_social) + '</div><div class="text-xs text-muted">RUT ' + esc(COMPANY.rut) + "</div></div></div>" +
        '<nav class="sidebar-nav" id="sidebar-nav" data-testid="sidebar-nav" aria-label="Menú principal"><div class="nav-label">Gestión</div>' + nav + "</nav>" +
        '<div class="sidebar-footer"><a href="#/logout" class="nav-link" id="nav-logout" data-testid="nav-logout">' + icon("logout") + '<span>Cerrar sesión</span></a><p class="demo-note">Entorno de simulación · datos ficticios</p></div>' +
      "</aside>" +
      '<div class="sidebar-backdrop" id="sidebar-backdrop" data-testid="sidebar-backdrop"></div>' +
      '<div class="main"><header class="topbar">' +
        '<button type="button" class="icon-btn lg:hidden" id="btn-toggle-sidebar" data-testid="btn-toggle-sidebar" aria-label="Abrir menú" aria-controls="sidebar">' + icon("menu") + "</button>" +
        '<div class="min-w-0"><div class="breadcrumb">' + breadcrumb + '</div><h1 class="page-title" data-testid="page-title">' + esc(heading) + "</h1></div>" +
        '<div class="ml-auto flex items-center gap-3"><span class="today-chip" data-testid="today-date" data-date="' + iso(t) + '">' + icon("calendar", "icon-sm") + "Hoy " + fecha(t) + "</span>" +
        '<div class="user-chip" data-testid="current-user"><span class="avatar">AD</span><span class="hidden md:block leading-tight"><span class="block text-sm font-medium text-gray-800">' + esc(user.nombre) + '</span><span class="block text-xs text-muted">' + esc(user.email) + "</span></span></div></div>" +
      '</header><main class="content" id="main-content">' + flashHtml() + content + "</main></div></div>";
  }

  // ------------------------------------------------------------------ vistas
  function viewLogin(error, email) {
    document.body.className = "login-body";
    return '<div class="login-wrap">' +
      '<section class="login-hero" aria-hidden="true"><div class="flex items-center gap-3"><span class="brand-mark brand-mark-light">' + icon("logo") + '</span><span class="text-lg font-semibold tracking-tight">ContractFlow</span></div>' +
        '<div class="max-w-md"><h2 class="text-3xl font-semibold leading-tight">Contratos, dotación y remuneraciones en un solo lugar.</h2>' +
        '<p class="mt-4 text-emerald-50/80">Controla vencimientos, anexos y nóminas de tu empresa con alertas claras y reportes listos para Excel.</p>' +
        '<ul class="hero-stats"><li><strong>' + EMPLOYEES.length + "</strong><span>colaboradores</span></li><li><strong>" + AREAS.length + "</strong><span>áreas</span></li><li><strong>.xlsx</strong><span>exportación</span></li></ul></div>" +
        '<p class="text-xs text-emerald-50/70">Entorno de simulación para entrenamiento RPA. Todos los datos son ficticios.</p></section>' +
      '<section class="login-panel"><form class="login-card" id="login-form" data-testid="login-form" novalidate>' +
        '<div class="lg:hidden flex items-center gap-2 mb-6"><span class="brand-mark">' + icon("logo") + '</span><span class="font-semibold text-gray-900">ContractFlow</span></div>' +
        '<h1 class="text-2xl font-semibold text-gray-900">Iniciar sesión</h1><p class="mt-1 text-sm text-muted">Ingresa con tu cuenta corporativa.</p>' +
        (pendingFlash ? '<div class="flash flash-' + pendingFlash.type + ' mt-5" role="status" data-testid="flash-message">' + esc(pendingFlash.text) + "</div>" : "") +
        (error ? '<div class="flash flash-error mt-5" role="alert" id="login-error" data-testid="login-error">' + icon("alert", "icon-sm") + "<span>" + esc(error) + "</span></div>" : "") +
        '<label class="field mt-6" for="email"><span class="field-label">Correo electrónico</span><span class="input-icon">' + icon("mail", "icon-sm") +
          '<input class="input" type="email" id="email" name="email" value="' + esc(email) + '" autocomplete="username" placeholder="nombre@empresa.cl" required data-testid="login-email"></span></label>' +
        '<label class="field mt-4" for="password"><span class="field-label">Contraseña</span><span class="input-icon">' + icon("lock", "icon-sm") +
          '<input class="input" type="password" id="password" name="password" autocomplete="current-password" placeholder="••••••" required data-testid="login-password"></span></label>' +
        '<button type="submit" class="btn btn-primary w-full mt-6" id="login-submit" data-testid="login-submit">Ingresar</button>' +
        '<div class="demo-box mt-6" data-testid="login-demo-credentials">' + icon("info", "icon-sm") + '<div><div class="font-medium text-gray-800">Credenciales de demostración</div>' +
          "<div>Usuario: <code>admin@demo.cl</code> · Contraseña: <code>123456</code></div>" +
          '<div class="mt-1 text-xs">Acceso solo demostrativo; no representa un mecanismo de seguridad real.</div></div></div>' +
      "</form></section></div>";
  }

  function kpi(href, cls, tid, value, iconName, iconCls, label, foot, small) {
    return '<a href="' + href + '" class="kpi ' + cls + '" data-testid="' + tid + '" data-value="' + value + '"><span class="kpi-icon ' + iconCls + '">' + icon(iconName) + "</span>" +
      '<span class="kpi-label">' + label + '</span><span class="kpi-value' + (small ? " kpi-value-sm" : "") + '">' + (small ? clp(value) : value) + '</span><span class="kpi-foot">' + foot + "</span></a>";
  }
  function bars(items, colorFn, hrefFn, tidFn) {
    var max = Math.max.apply(null, items.map(function (i) { return i[1]; }).concat([1]));
    return '<ul class="bars">' + items.map(function (i) {
      return '<li><a href="' + hrefFn(i) + '" class="bar-row"' + (tidFn ? ' data-testid="' + tidFn(i) + '"' : "") + '><span class="bar-label">' + esc(i[0]) +
        '</span><span class="bar-track"><span class="bar-fill bar-' + colorFn(i) + '" style="width:' + (i[1] / max * 100).toFixed(1) + '%"></span></span><span class="bar-value">' + i[1] + "</span></a></li>";
    }).join("") + "</ul>";
  }

  function viewDashboard() {
    var rows = buildRows();
    var active = rows.filter(function (r) { return r.estado !== "Finiquitado"; });
    var count = function (b) { return active.filter(function (r) { return inBucket(r, b); }).length; };
    var c = {}; BUCKETS.forEach(function (b) { c[b[0]] = count(b[0]); });
    var vigentes = active.filter(function (r) { return r.estado !== "Vencido"; });
    var payTotal = vigentes.map(payrollLine).reduce(function (s, p) { return s + p.liquido; }, 0);
    var upcoming = sortRows(active.filter(function (r) { return r.dias != null && r.dias <= 30; }), "dias", "asc").slice(0, 8);
    var t = todayDays();

    var html = '<section class="kpi-grid" data-testid="dashboard-kpis">' +
      kpi("#/colaboradores", "", "kpi-total", EMPLOYEES.length, "users", "bg-emerald-50 text-emerald-700", "Colaboradores", vigentes.length + " con contrato vigente") +
      kpi(link("/contratos", { vencimiento: "vencido" }), "kpi-rojo", "kpi-vencidos", c.vencido, "alert", "bg-red-50 text-red-600", "Contratos vencidos", "Requieren finiquito o renovación") +
      kpi(link("/contratos", { vencimiento: "hoy" }), "kpi-rojo", "kpi-hoy", c.hoy, "clock", "bg-red-50 text-red-600", "Vencen hoy", fecha(t)) +
      kpi(link("/contratos", { vencimiento: "prox_10" }), "kpi-rojo", "kpi-prox-10", c.prox_10, "calendar", "bg-red-50 text-red-600", "Próximos 10 días", "Alerta crítica") +
      kpi(link("/contratos", { vencimiento: "15_30" }), "kpi-naranja", "kpi-15-30", c["15_30"], "calendar", "bg-orange-50 text-orange-600", "Entre 15 y 30 días", "Planificar renovación") +
      kpi("#/remuneraciones", "", "kpi-payroll", payTotal, "wallet", "bg-emerald-50 text-emerald-700", "Líquido del mes", "Simulación de nómina", true) +
      "</section>";

    html += '<div class="grid gap-6 xl:grid-cols-3 mt-6"><section class="card xl:col-span-2" data-testid="upcoming-expirations"><div class="card-head"><div><h2 class="card-title">Vencimientos próximos</h2>' +
      '<p class="card-sub">Contratos vencidos o que vencen en los próximos 30 días</p></div><a href="' + link("/contratos", { vencimiento: "prox_30" }) + '" class="btn btn-ghost btn-sm" data-testid="btn-view-all-expirations">Ver todos ' + icon("chevron-right", "icon-sm") + "</a></div>" +
      '<div class="table-wrap"><table class="table" data-testid="upcoming-table"><thead><tr><th>Colaborador</th><th>Contrato</th><th>Término</th><th>Plazo</th><th>Estado</th></tr></thead><tbody>' +
      (upcoming.length ? upcoming.map(function (r) {
        return '<tr data-testid="upcoming-row" data-contract-id="' + esc(r.id) + '"><td><a class="link-strong" href="#/contratos/' + encodeURIComponent(r.id) + '">' + esc(r.nombre_completo) +
          '</a><div class="text-xs text-muted">' + esc(r.rut) + " · " + esc(r.cargo) + "</div></td><td>" + esc(r.tipo) + '</td><td class="whitespace-nowrap">' + fecha(r.fecha_termino) +
          '</td><td class="whitespace-nowrap">' + daysLabel(r) + "</td><td>" + statusBadge(r) + "</td></tr>";
      }).join("") : '<tr><td colspan="5" class="empty">Sin vencimientos en los próximos 30 días.</td></tr>') + "</tbody></table></div></section>";

    var expiry = [["Vencidos", c.vencido, "rojo", "vencido"], ["Vencen hoy", c.hoy, "rojo", "hoy"], ["1 a 10 días", c.prox_10, "rojo", "prox_10"],
                  ["15 a 30 días", c["15_30"], "naranja", "15_30"], ["Más de 30 días", c.mas_30, "verde", "mas_30"], ["Indefinidos", c.indefinido, "verde", "indefinido"]];
    var byArea = AREAS.map(function (a) { return [a, active.filter(function (r) { return r.area === a; }).length]; });
    var chips = CONTRACT_TYPES.map(function (t) { return '<span class="chip">' + esc(t) + " <strong>" + active.filter(function (r) { return r.tipo === t; }).length + "</strong></span>"; }).join("");

    html += '<div class="flex flex-col gap-6"><section class="card" data-testid="expiry-distribution"><div class="card-head"><div><h2 class="card-title">Semáforo de vencimientos</h2><p class="card-sub">Contratos activos por plazo restante</p></div></div>' +
      bars(expiry, function (i) { return i[2]; }, function (i) { return link("/contratos", { vencimiento: i[3] }); }, function (i) { return "bar-" + i[3]; }) + "</section>" +
      '<section class="card" data-testid="area-distribution"><div class="card-head"><div><h2 class="card-title">Dotación por área</h2><p class="card-sub">Contratos activos</p></div></div>' +
      bars(byArea, function () { return "emerald"; }, function (i) { return link("/contratos", { area: i[0] }); }) + '<div class="type-chips">' + chips + "</div></section></div></div>";
    return shell("/dashboard", "Inicio / Dashboard", "Resumen general", html);
  }

  function viewContracts() {
    var p = route.params, sort = p.get("sort") || "termino", dir = p.get("dir") || "asc";
    var rows = sortRows(filterRows(buildRows(), p), sort, dir), pg = paginate(rows, p);
    var activeFilters = ["q", "area", "tipo", "estado", "vencimiento", "desde", "hasta"].filter(function (k) { return p.get(k); }).length;
    var sel = function (id, name, tid, label, list, empty) {
      return '<label class="field" for="' + id + '"><span class="field-label">' + label + '</span><select class="input" id="' + id + '" name="' + name + '" data-testid="' + tid + '">' + options(list, p.get(name), empty) + "</select></label>";
    };
    var html = '<form class="card filter-card" id="contracts-filters" data-testid="contracts-filters" role="search" data-path="/contratos">' +
      '<input type="hidden" name="sort" value="' + esc(sort) + '"><input type="hidden" name="dir" value="' + esc(dir) + '"><input type="hidden" name="per_page" value="' + pg.per_page + '">' +
      '<div class="filter-top"><label class="input-icon grow" for="contracts-search">' + icon("search", "icon-sm") +
        '<input class="input" type="search" id="contracts-search" name="q" value="' + esc(p.get("q")) + '" placeholder="Buscar por RUT, nombre, cargo o N.º de contrato" data-testid="contracts-search" autocomplete="off"></label>' +
        '<div class="flex flex-wrap gap-2"><button type="submit" class="btn btn-primary" id="btn-apply-filters" data-testid="btn-apply-filters">' + icon("filter", "icon-sm") + "Aplicar filtros</button>" +
        '<a href="#/contratos" class="btn btn-secondary" id="btn-clear-filters" data-testid="btn-clear-filters">' + icon("x", "icon-sm") + "Limpiar</a>" +
        '<button type="button" class="btn btn-excel" id="btn-export-excel" data-testid="btn-export-excel" data-export="contracts">' + icon("download", "icon-sm") + "Exportar a Excel (.xlsx)</button></div></div>" +
      '<div class="filter-grid">' +
        sel("filter-area", "area", "filter-area", "Área", AREAS, "Todas") +
        sel("filter-tipo", "tipo", "filter-tipo", "Tipo de contrato", CONTRACT_TYPES, "Todos") +
        sel("filter-estado", "estado", "filter-estado", "Estado", CONTRACT_STATES, "Todos") +
        sel("filter-vencimiento", "vencimiento", "filter-vencimiento", "Vencimiento", BUCKETS, "Cualquiera") +
        '<label class="field" for="filter-desde"><span class="field-label">Término desde</span><input class="input" type="date" id="filter-desde" name="desde" value="' + esc(p.get("desde")) + '" data-testid="filter-fecha-desde"></label>' +
        '<label class="field" for="filter-hasta"><span class="field-label">Término hasta</span><input class="input" type="date" id="filter-hasta" name="hasta" value="' + esc(p.get("hasta")) + '" data-testid="filter-fecha-hasta"></label>' +
      "</div></form>";

    var body = pg.rows.map(function (r) {
      var ax = r.anexos.length ? " · " + icon("paperclip", "icon-xs inline") + " " + plural(r.anexos.length, "anexo", "anexos") : "";
      return '<tr id="contract-row-' + esc(r.id) + '" data-testid="contract-row" data-contract-id="' + esc(r.id) + '" data-rut="' + esc(r.rut) + '" data-status="' + esc(r.estado) + '" data-days="' + (r.dias == null ? "" : r.dias) + '" class="row-' + r.semaforo + '">' +
        '<td class="whitespace-nowrap font-mono text-[13px]" data-col="rut">' + esc(r.rut) + "</td>" +
        '<td data-col="nombre"><div class="font-medium text-gray-900">' + esc(r.nombre_completo) + '</div><div class="text-xs text-muted">' + esc(r.id) + ax + "</div></td>" +
        '<td data-col="cargo">' + esc(r.cargo) + '</td><td data-col="area">' + esc(r.area) + '</td><td class="whitespace-nowrap" data-col="tipo">' + esc(r.tipo) + "</td>" +
        '<td class="whitespace-nowrap" data-col="inicio">' + fecha(r.fecha_inicio) + '</td><td class="whitespace-nowrap" data-col="termino">' + fecha(r.fecha_termino) + "</td>" +
        '<td class="whitespace-nowrap" data-col="dias">' + daysLabel(r) + '</td><td data-col="estado">' + statusBadge(r) + "</td>" +
        '<td class="text-right"><a href="#/contratos/' + encodeURIComponent(r.id) + '" class="btn btn-ghost btn-sm" data-testid="btn-view-contract" data-contract-id="' + esc(r.id) + '">' + icon("eye", "icon-sm") + "Ver</a></td></tr>";
    }).join("") || '<tr data-testid="contracts-empty"><td colspan="10" class="empty">No se encontraron contratos con los filtros aplicados.</td></tr>';

    html += '<section class="card mt-6 overflow-hidden" data-testid="contracts-results"><div class="card-head"><div><h2 class="card-title">Listado de contratos</h2><p class="card-sub">' +
      '<span id="contracts-results-count" data-testid="contracts-results-count" data-count="' + pg.total + '">' + plural(pg.total, "contrato encontrado", "contratos encontrados") + "</span>" +
      (activeFilters ? ' · <span data-testid="contracts-active-filters" data-count="' + activeFilters + '">' + plural(activeFilters, "filtro activo", "filtros activos") + "</span>" : "") + "</p></div>" +
      '<div class="legend"><span><span class="dot dot-rojo"></span>≤ 10 días / vencido</span><span><span class="dot dot-naranja"></span>11–30 días</span><span><span class="dot dot-verde"></span>&gt; 30 días</span></div></div>' +
      '<div class="table-wrap"><table class="table" id="contracts-table" data-testid="contracts-table"><thead><tr>' +
      [["rut", "RUT"], ["nombre", "Nombre completo"], ["cargo", "Cargo"], ["area", "Área"], ["tipo", "Tipo"], ["inicio", "Inicio"], ["termino", "Término"], ["dias", "Plazo"], ["estado", "Estado"]]
        .map(function (h) { return sortHeader(h[0], h[1], sort, dir, "contracts"); }).join("") +
      '<th class="text-right">Acciones</th></tr></thead><tbody>' + body + "</tbody></table></div>" + paginationBar(pg, "contracts") + "</section>";
    return shell("/contratos", "Gestión / Contratos y anexos", "Contratos y anexos", html);
  }

  function viewContractDetail(id) {
    var c = buildRows().filter(function (r) { return r.id === id; })[0];
    if (!c) return viewNotFound();
    var pay = payrollLine(c);
    var anexos = c.anexos.slice().sort(function (a, b) { return a.fecha - b.fecha; });
    var dd = function (label, value, tid) { return "<div><dt>" + label + "</dt><dd" + (tid ? ' data-testid="' + tid + '"' : "") + ">" + value + "</dd></div>"; };
    var html = '<div class="flex flex-wrap items-center gap-3 mb-6"><a href="#/contratos" class="btn btn-secondary btn-sm" data-testid="btn-back-contracts">' + icon("arrow-left", "icon-sm") + "Volver al listado</a>" + statusBadge(c) + '<span class="text-sm">' + daysLabel(c) + "</span></div>" +
      '<div class="grid gap-6 lg:grid-cols-3" data-testid="contract-detail" data-contract-id="' + esc(c.id) + '" data-rut="' + esc(c.rut) + '">' +
      '<section class="card lg:col-span-2"><div class="card-head"><div><h2 class="card-title">Datos del contrato</h2><p class="card-sub">' + esc(c.tipo) + " · " + esc(c.jornada) + '</p></div></div><dl class="detail-grid">' +
        dd("N.º de contrato", esc(c.id), "detail-id") + dd("Tipo de contrato", esc(c.tipo), "detail-tipo") + dd("Fecha de inicio", fecha(c.fecha_inicio), "detail-inicio") +
        dd("Fecha de término", c.fecha_termino == null ? "Indefinido" : fecha(c.fecha_termino), "detail-termino") + dd("Jornada", esc(c.jornada)) + dd("Estado", esc(c.estado), "detail-estado") +
        dd("Sueldo base", clp(c.sueldo_base)) + dd("Líquido estimado", clp(pay.liquido)) + "</dl></section>" +
      '<section class="card"><div class="card-head"><div><h2 class="card-title">Colaborador</h2></div></div><div class="flex items-center gap-3 px-5"><span class="avatar">' + esc(c.nombres.charAt(0) + c.apellidos.charAt(0)) + "</span>" +
        '<div><div class="font-semibold text-gray-900" data-testid="detail-nombre">' + esc(c.nombre_completo) + '</div><div class="text-sm text-muted font-mono" data-testid="detail-rut">' + esc(c.rut) + "</div></div></div>" +
        '<dl class="detail-list">' + dd("Cargo", esc(c.cargo)) + dd("Área", esc(c.area)) + dd("Sede", esc(c.sede)) + '<div><dt>Correo</dt><dd class="break-all">' + esc(c.email) + "</dd></div>" +
        dd("Estado laboral", esc(c.estado_laboral)) + dd("Previsión", "AFP " + esc(c.afp) + " · " + esc(c.salud)) + "</dl></section></div>" +
      '<section class="card mt-6 overflow-hidden" data-testid="annexes"><div class="card-head"><div><h2 class="card-title">Anexos de contrato</h2><p class="card-sub">' + plural(anexos.length, "anexo registrado", "anexos registrados") + "</p></div></div>" +
      '<div class="table-wrap"><table class="table" data-testid="annexes-table"><thead><tr><th>N.º anexo</th><th>Tipo</th><th>Fecha</th><th>Descripción</th></tr></thead><tbody>' +
      (anexos.map(function (a) {
        return '<tr data-testid="annex-row" data-annex-id="' + esc(a.id) + '"><td class="font-mono text-[13px]">' + esc(a.id) + '</td><td><span class="chip">' + icon("paperclip", "icon-xs") + esc(a.tipo) +
          '</span></td><td class="whitespace-nowrap">' + fecha(a.fecha) + "</td><td>" + esc(a.descripcion) + "</td></tr>";
      }).join("") || '<tr><td colspan="4" class="empty">Este contrato no tiene anexos.</td></tr>') + "</tbody></table></div></section>";
    return shell("/contratos", '<a href="#/contratos" class="hover:text-emerald-700">Contratos y anexos</a> / ' + esc(c.id), "Contrato " + c.id, html);
  }

  function viewEmployees() {
    var p = route.params, sort = p.get("sort") || "nombre", dir = p.get("dir") || "asc";
    var pg = paginate(sortRows(filterRows(buildRows(), p), sort, dir), p);
    var badge = { "Activo": "verde", "Vacaciones": "azul", "Licencia médica": "naranja" };
    var html = '<form class="card filter-card" id="employees-filters" data-testid="employees-filters" role="search" data-path="/colaboradores">' +
      '<input type="hidden" name="sort" value="' + esc(sort) + '"><input type="hidden" name="dir" value="' + esc(dir) + '"><input type="hidden" name="per_page" value="' + pg.per_page + '">' +
      '<div class="filter-top"><label class="input-icon grow" for="employees-search">' + icon("search", "icon-sm") +
        '<input class="input" type="search" id="employees-search" name="q" value="' + esc(p.get("q")) + '" placeholder="Buscar por RUT, nombre, cargo o correo" data-testid="employees-search" autocomplete="off"></label>' +
        '<select class="input" id="employees-filter-area" name="area" data-testid="employees-filter-area" aria-label="Área">' + options(AREAS, p.get("area"), "Todas las áreas") + "</select>" +
        '<select class="input" id="employees-filter-estado" name="estado_laboral" data-testid="employees-filter-estado" aria-label="Estado laboral">' + options(WORK_STATES, p.get("estado_laboral"), "Todos los estados") + "</select>" +
        '<div class="flex gap-2"><button type="submit" class="btn btn-primary" id="employees-btn-search" data-testid="employees-btn-search">' + icon("search", "icon-sm") + "Buscar</button>" +
        '<a href="#/colaboradores" class="btn btn-secondary" id="employees-btn-clear" data-testid="employees-btn-clear">Limpiar</a></div></div></form>';
    var body = pg.rows.map(function (r) {
      return '<tr data-testid="employee-row" data-employee-id="' + esc(r.employee_id) + '" data-rut="' + esc(r.rut) + '"><td class="whitespace-nowrap font-mono text-[13px]">' + esc(r.rut) + "</td>" +
        '<td><div class="flex items-center gap-3"><span class="avatar avatar-sm">' + esc(r.nombres.charAt(0) + r.apellidos.charAt(0)) + '</span><div><div class="font-medium text-gray-900">' + esc(r.nombre_completo) +
        '</div><div class="text-xs text-muted">' + esc(r.email) + "</div></div></div></td><td>" + esc(r.cargo) + "</td><td>" + esc(r.area) + '</td><td class="whitespace-nowrap">' + esc(r.sede) + "</td>" +
        '<td><span class="badge badge-' + (badge[r.estado_laboral] || "gris") + '"><span class="dot"></span>' + esc(r.estado_laboral) + "</span></td>" +
        '<td class="text-right"><a href="#/contratos/' + encodeURIComponent(r.id) + '" class="btn btn-ghost btn-sm" data-testid="btn-employee-contract" data-contract-id="' + esc(r.id) + '">' + icon("contract", "icon-sm") + esc(r.id) + "</a></td></tr>";
    }).join("") || '<tr data-testid="employees-empty"><td colspan="7" class="empty">No se encontraron colaboradores.</td></tr>';
    html += '<section class="card mt-6 overflow-hidden" data-testid="employees-results"><div class="card-head"><div><h2 class="card-title">Nómina de colaboradores</h2>' +
      '<p class="card-sub" id="employees-results-count" data-testid="employees-results-count" data-count="' + pg.total + '">' + plural(pg.total, "resultado", "resultados") + "</p></div></div>" +
      '<div class="table-wrap"><table class="table" id="employees-table" data-testid="employees-table"><thead><tr>' +
      sortHeader("rut", "RUT", sort, dir, "employees") + sortHeader("nombre", "Colaborador", sort, dir, "employees") + sortHeader("cargo", "Cargo", sort, dir, "employees") + sortHeader("area", "Área", sort, dir, "employees") +
      '<th>Sede</th><th>Estado laboral</th><th class="text-right">Contrato</th></tr></thead><tbody>' + body + "</tbody></table></div>" + paginationBar(pg, "employees") + "</section>";
    return shell("/colaboradores", "Gestión / Colaboradores", "Colaboradores", html);
  }

  function selectedPeriod(p) { var periods = payrollPeriods(); return periods.indexOf(p.get("periodo")) >= 0 ? p.get("periodo") : periods[0]; }

  function viewPayroll() {
    var p = route.params, periods = payrollPeriods(), period = selectedPeriod(p), rows = payrollRows(p);
    var sum = function (k) { return rows.reduce(function (s, r) { return s + r[k]; }, 0); };
    var tot = { base_mes: sum("base_mes"), gratificacion: sum("gratificacion"), imponible: sum("imponible"), total_descuentos: sum("total_descuentos"), no_imponibles: sum("no_imponibles"), liquido: sum("liquido") };
    var html = '<form class="card filter-card" id="payroll-filters" data-testid="payroll-filters" role="search" data-path="/remuneraciones"><div class="filter-top">' +
      '<select class="input" id="payroll-period" name="periodo" data-testid="payroll-period" aria-label="Período">' + options(periods.map(function (x) { return [x, periodLabel(x)]; }), period) + "</select>" +
      '<label class="input-icon grow" for="payroll-search">' + icon("search", "icon-sm") + '<input class="input" type="search" id="payroll-search" name="q" value="' + esc(p.get("q")) + '" placeholder="Buscar por RUT o nombre" data-testid="payroll-search" autocomplete="off"></label>' +
      '<select class="input" id="payroll-filter-area" name="area" data-testid="payroll-filter-area" aria-label="Área">' + options(AREAS, p.get("area"), "Todas las áreas") + "</select>" +
      '<div class="flex flex-wrap gap-2"><button type="submit" class="btn btn-primary" id="payroll-btn-search" data-testid="payroll-btn-search">Consultar</button>' +
      '<button type="button" class="btn btn-excel" id="payroll-btn-export" data-testid="payroll-btn-export" data-export="payroll">' + icon("download", "icon-sm") + "Exportar a Excel (.xlsx)</button></div></div></form>";
    html += '<section class="kpi-grid kpi-grid-4 mt-6" data-testid="payroll-totals">' +
      '<div class="kpi"><span class="kpi-label">Trabajadores en nómina</span><span class="kpi-value" data-testid="payroll-count">' + rows.length + '</span><span class="kpi-foot">' + periodLabel(period) + "</span></div>" +
      '<div class="kpi"><span class="kpi-label">Total imponible</span><span class="kpi-value kpi-value-sm">' + clp(tot.imponible) + '</span><span class="kpi-foot">Base + gratificación</span></div>' +
      '<div class="kpi"><span class="kpi-label">Total descuentos</span><span class="kpi-value kpi-value-sm">' + clp(tot.total_descuentos) + '</span><span class="kpi-foot">AFP, salud y cesantía</span></div>' +
      '<div class="kpi"><span class="kpi-label">Líquido a pagar</span><span class="kpi-value kpi-value-sm text-emerald-700" data-testid="payroll-total-liquido">' + clp(tot.liquido) + '</span><span class="kpi-foot">Incluye no imponibles</span></div></section>';
    var body = rows.map(function (r) {
      return '<tr data-testid="payroll-row" data-rut="' + esc(r.rut) + '" data-liquido="' + r.liquido + '"><td class="whitespace-nowrap font-mono text-[13px]">' + esc(r.rut) + "</td>" +
        '<td><div class="font-medium text-gray-900">' + esc(r.nombre_completo) + '</div><div class="text-xs text-muted">' + esc(r.cargo) + " · " + esc(r.area) + "</div></td>" +
        '<td class="num">' + clp(r.base_mes) + '</td><td class="num">' + clp(r.gratificacion) + '</td><td class="num">' + clp(r.imponible) + "</td>" +
        '<td class="num text-red-700">−' + clp(r.desc_afp) + '</td><td class="num text-red-700">−' + clp(r.desc_salud) + '</td><td class="num text-red-700">' + (r.desc_cesantia ? "−" + clp(r.desc_cesantia) : "—") + "</td>" +
        '<td class="num">' + clp(r.no_imponibles) + '</td><td class="num font-semibold text-gray-900">' + clp(r.liquido) + "</td></tr>";
    }).join("") || '<tr><td colspan="10" class="empty">Sin trabajadores para los filtros seleccionados.</td></tr>';
    html += '<section class="card mt-6 overflow-hidden" data-testid="payroll-results"><div class="card-head"><div><h2 class="card-title">Libro de remuneraciones · ' + periodLabel(period) + "</h2>" +
      '<p class="card-sub">Cálculo simplificado y referencial para simulación (no incluye impuesto único ni topes imponibles).</p></div></div>' +
      '<div class="table-wrap"><table class="table table-num" id="payroll-table" data-testid="payroll-table"><thead><tr><th>RUT</th><th>Colaborador</th><th class="num">Sueldo base</th><th class="num">Gratificación</th><th class="num">Imponible</th>' +
      '<th class="num">AFP</th><th class="num">Salud</th><th class="num">Cesantía</th><th class="num">No imponibles</th><th class="num">Líquido</th></tr></thead><tbody>' + body + "</tbody>" +
      (rows.length ? '<tfoot><tr><td colspan="2">Totales</td><td class="num">' + clp(tot.base_mes) + '</td><td class="num">' + clp(tot.gratificacion) + '</td><td class="num">' + clp(tot.imponible) +
        '</td><td colspan="3" class="num text-red-700">−' + clp(tot.total_descuentos) + '</td><td class="num">' + clp(tot.no_imponibles) + '</td><td class="num">' + clp(tot.liquido) + "</td></tr></tfoot>" : "") +
      "</table></div></section>";
    return shell("/remuneraciones", "Gestión / Remuneraciones", "Remuneraciones", html);
  }

  function viewReports() {
    var rows = buildRows();
    var reports = [
      ["report-contracts-all", "Contratos completos", "Todos los contratos con RUT, cargo, área, fechas y estado.", "contracts", "", "contract"],
      ["report-contracts-30", "Vencimientos próximos 30 días", "Contratos que vencen hoy o dentro de los próximos 30 días.", "contracts", "vencimiento=prox_30&sort=dias", "clock"],
      ["report-contracts-expired", "Contratos vencidos", "Contratos cuya fecha de término ya pasó.", "contracts", "vencimiento=vencido", "alert"],
      ["report-contracts-fixed", "Contratos a plazo fijo", "Contratos a plazo fijo ordenados por fecha de término.", "contracts", "tipo=Plazo+fijo", "calendar"],
      ["report-payroll", "Libro de remuneraciones", "Nómina del período actual con haberes, descuentos y líquido.", "payroll", "periodo=" + payrollPeriods()[0], "wallet"]
    ];
    var html = '<section class="report-grid" data-testid="reports-list">' + reports.map(function (r) {
      return '<article class="card report-card" data-testid="' + r[0] + '"><span class="kpi-icon bg-emerald-50 text-emerald-700">' + icon(r[5]) + '</span><div class="grow"><h2 class="card-title">' + r[1] +
        '</h2><p class="card-sub mt-1">' + r[2] + '</p></div><button type="button" class="btn btn-excel btn-sm self-start" id="btn-' + r[0] + '" data-testid="btn-' + r[0] + '" data-export="' + r[3] + '" data-params="' + esc(r[4]) + '">' +
        icon("download", "icon-sm") + "Descargar .xlsx</button></article>";
    }).join("") + "</section>";
    var summary = AREAS.map(function (a) {
      var ar = rows.filter(function (r) { return r.area === a; });
      return { area: a, dotacion: ar.length,
        indefinidos: ar.filter(function (r) { return r.tipo === "Indefinido"; }).length,
        por_vencer: ar.filter(function (r) { return r.dias != null && r.dias >= 0 && r.dias <= 30 && r.estado !== "Finiquitado"; }).length,
        vencidos: ar.filter(function (r) { return r.estado === "Vencido"; }).length };
    });
    var total = function (k) { return summary.reduce(function (s, x) { return s + x[k]; }, 0); };
    html += '<section class="card mt-6 overflow-hidden" data-testid="headcount-summary"><div class="card-head"><div><h2 class="card-title">Resumen de dotación por área</h2><p class="card-sub">Estado de contratos al ' + fecha(todayDays()) + "</p></div></div>" +
      '<div class="table-wrap"><table class="table table-num" data-testid="headcount-table"><thead><tr><th>Área</th><th class="num">Dotación</th><th class="num">Indefinidos</th><th class="num">Por vencer (≤ 30 días)</th><th class="num">Vencidos</th><th></th></tr></thead><tbody>' +
      summary.map(function (s) {
        return '<tr data-testid="headcount-row" data-area="' + esc(s.area) + '"><td class="font-medium text-gray-900">' + esc(s.area) + '</td><td class="num">' + s.dotacion + '</td><td class="num">' + s.indefinidos + "</td>" +
          '<td class="num">' + (s.por_vencer ? '<span class="days days-naranja">' + s.por_vencer + "</span>" : "0") + '</td><td class="num">' + (s.vencidos ? '<span class="days days-rojo">' + s.vencidos + "</span>" : "0") + "</td>" +
          '<td class="text-right"><a class="btn btn-ghost btn-sm" href="' + link("/contratos", { area: s.area }) + '">Ver contratos ' + icon("chevron-right", "icon-sm") + "</a></td></tr>";
      }).join("") + '</tbody><tfoot><tr><td>Total</td><td class="num">' + total("dotacion") + '</td><td class="num">' + total("indefinidos") + '</td><td class="num">' + total("por_vencer") + '</td><td class="num">' + total("vencidos") + "</td><td></td></tr></tfoot></table></div></section>";
    return shell("/reportes", "Gestión / Reportes", "Reportes", html);
  }

  function viewNotFound() {
    var html = '<section class="card p-10 text-center" data-testid="error-page" data-code="404"><span class="kpi-icon bg-red-50 text-red-600 mx-auto">' + icon("alert") + "</span>" +
      '<h2 class="mt-4 text-lg font-semibold text-gray-900">La página solicitada no existe.</h2><a href="#/dashboard" class="btn btn-primary mt-6 inline-flex">Volver al inicio</a></section>';
    return shell("", "Inicio", "Error 404", html);
  }

  // ------------------------------------------------------------------ Excel (ExcelJS en el navegador)
  function stamp() { var p = chileParts(new Date()); return p.year + p.month + p.day + "_" + p.hour + p.minute + p.second; }
  function toDate(days) { return days == null ? null : new Date(days * DAY); }
  var FILLS = { rojo: "FFFEE2E2", naranja: "FFFFEDD5", verde: "FFD1FAE5", gris: "FFF3F4F6" };

  function buildWorkbook(o) {
    var wb = new window.ExcelJS.Workbook();
    var ws = wb.addWorksheet(o.title.slice(0, 31));
    ws.getCell("A1").value = o.title; ws.getCell("A1").font = { bold: true, size: 14, color: { argb: "FF065F46" } };
    ws.getCell("A2").value = o.subtitle; ws.getCell("A2").font = { italic: true, color: { argb: "FF6B7280" } };
    var hr = 4, thin = { style: "thin", color: { argb: "FFD1D5DB" } };
    o.headers.forEach(function (h, i) {
      var c = ws.getRow(hr).getCell(i + 1);
      c.value = h; c.font = { bold: true, color: { argb: "FFFFFFFF" } };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF047857" } };
      c.alignment = { horizontal: "center", vertical: "middle" };
      c.border = { top: thin, bottom: thin, left: thin, right: thin };
    });
    o.rows.forEach(function (vals, i) {
      var row = ws.getRow(hr + 1 + i);
      vals.forEach(function (v, j) {
        var c = row.getCell(j + 1);
        c.value = v; c.border = { bottom: thin };
        if (o.formats && o.formats[j + 1]) c.numFmt = o.formats[j + 1];
        if (o.fills && o.fills[i] && j === vals.length - 1) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: FILLS[o.fills[i]] } };
      });
    });
    o.widths.forEach(function (w, i) { ws.getColumn(i + 1).width = w; });
    ws.views = [{ state: "frozen", ySplit: hr }];
    ws.autoFilter = { from: { row: hr, column: 1 }, to: { row: hr + Math.max(o.rows.length, 1), column: o.headers.length } };
    return wb.xlsx.writeBuffer();
  }
  function saveFile(buffer, name) {
    var blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    var url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = name; a.style.display = "none";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
  }
  function exportContracts(p) {
    var rows = sortRows(filterRows(buildRows(), p), p.get("sort") || "termino", p.get("dir") || "asc");
    var applied = [];
    p.forEach(function (v, k) { if (v && ["page", "per_page", "sort", "dir"].indexOf(k) < 0) applied.push(k + "=" + v); });
    var now = chileParts(new Date());
    return buildWorkbook({
      title: "Contratos",
      subtitle: "Generado el " + now.day + "-" + now.month + "-" + now.year + " " + now.hour + ":" + now.minute + " · " + rows.length + " registros · Filtros: " + (applied.length ? applied.join(", ") : "ninguno"),
      headers: ["RUT", "Nombre completo", "Cargo", "Área", "Tipo de contrato", "Fecha de inicio", "Fecha de término", "Días para vencer", "Estado"],
      rows: rows.map(function (r) { return [r.rut, r.nombre_completo, r.cargo, r.area, r.tipo, toDate(r.fecha_inicio), toDate(r.fecha_termino), r.dias, r.estado]; }),
      widths: [14, 36, 30, 16, 18, 15, 16, 16, 14],
      formats: { 6: "dd-mm-yyyy", 7: "dd-mm-yyyy" },
      fills: rows.map(function (r) { return r.semaforo; })
    }).then(function (buf) { saveFile(buf, "contratos_" + stamp() + ".xlsx"); });
  }
  function exportPayroll(p) {
    var period = selectedPeriod(p), rows = payrollRows(p), money = '"$"#,##0', formats = {};
    for (var c = 5; c <= 13; c++) formats[c] = money;
    return buildWorkbook({
      title: "Remuneraciones",
      subtitle: "Período " + periodLabel(period) + " · " + rows.length + " trabajadores · Valores ficticios de simulación",
      headers: ["RUT", "Nombre completo", "Área", "Cargo", "Sueldo base", "Gratificación", "Total imponible", "AFP", "Salud", "Seguro cesantía", "Total descuentos", "No imponibles", "Líquido a pagar"],
      rows: rows.map(function (r) { return [r.rut, r.nombre_completo, r.area, r.cargo, r.base_mes, r.gratificacion, r.imponible, r.desc_afp, r.desc_salud, r.desc_cesantia, r.total_descuentos, r.no_imponibles, r.liquido]; }),
      widths: [14, 36, 16, 30, 15, 15, 15, 15, 15, 15, 15, 15, 15],
      formats: formats
    }).then(function (buf) { saveFile(buf, "remuneraciones_" + period + "_" + stamp() + ".xlsx"); });
  }
  function onExport(btn) {
    if (!window.ExcelJS) { alert("No se pudo cargar la librería de Excel (ExcelJS). Revisa tu conexión a internet."); return; }
    var p = btn.hasAttribute("data-params") ? new URLSearchParams(btn.getAttribute("data-params")) : new URLSearchParams(route.params.toString());
    if (btn.getAttribute("data-export") === "payroll" && !p.get("periodo")) {
      var sel = document.getElementById("payroll-period");
      if (sel) p.set("periodo", sel.value);
    }
    var original = btn.innerHTML;
    btn.disabled = true; btn.setAttribute("aria-busy", "true"); btn.innerHTML = icon("clock", "icon-sm") + "Generando…";
    var job = btn.getAttribute("data-export") === "payroll" ? exportPayroll(p) : exportContracts(p);
    job.catch(function (e) { console.error(e); alert("No se pudo generar el Excel."); })
       .then(function () { btn.disabled = false; btn.removeAttribute("aria-busy"); btn.innerHTML = original; });
  }

  // ------------------------------------------------------------------ eventos
  function bind() {
    var sidebar = document.getElementById("sidebar"), backdrop = document.getElementById("sidebar-backdrop"), toggle = document.getElementById("btn-toggle-sidebar");
    function setSidebar(open) {
      if (!sidebar) return;
      sidebar.classList.toggle("is-open", open);
      if (backdrop) backdrop.classList.toggle("is-open", open);
      if (toggle) toggle.setAttribute("aria-expanded", String(open));
    }
    if (toggle) toggle.addEventListener("click", function () { setSidebar(!sidebar.classList.contains("is-open")); });
    if (backdrop) backdrop.addEventListener("click", function () { setSidebar(false); });

    app.querySelectorAll(".js-dismiss").forEach(function (b) { b.addEventListener("click", function () { b.closest(".flash").remove(); }); });
    app.querySelectorAll(".js-per-page").forEach(function (s) {
      s.addEventListener("change", function () { go(hrefWith({ per_page: s.value, page: null })); });
    });
    app.querySelectorAll("form[role='search']").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var params = new URLSearchParams();
        new FormData(form).forEach(function (v, k) { if (v !== "") params.set(k, v); });
        go(buildHash(form.getAttribute("data-path"), params));
      });
    });
    app.querySelectorAll("[data-export]").forEach(function (b) { b.addEventListener("click", function () { onExport(b); }); });

    var login = document.getElementById("login-form");
    if (login) {
      login.addEventListener("submit", function (e) {
        e.preventDefault();
        var email = login.email.value.trim().toLowerCase(), pass = login.password.value;
        if (email === DEMO_USER && pass === DEMO_PASS) {
          sessionStorage.setItem(SESSION_KEY, JSON.stringify({ email: email, nombre: "Administrador Demo" }));
          pendingFlash = { type: "success", text: "Sesión iniciada correctamente." };
          var next = route.params.get("next");
          go(next && next.charAt(0) === "/" ? "#" + next : "#/dashboard");
        } else {
          app.innerHTML = viewLogin("Usuario o contraseña incorrectos.", email);
          bind();
          document.getElementById("password").focus();
        }
      });
    }
  }
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var s = document.getElementById("sidebar"), b = document.getElementById("sidebar-backdrop");
    if (s) s.classList.remove("is-open");
    if (b) b.classList.remove("is-open");
  });

  // ------------------------------------------------------------------ enrutador
  var TITLES = { "/login": "Iniciar sesión", "/dashboard": "Dashboard", "/colaboradores": "Colaboradores", "/contratos": "Contratos y anexos", "/remuneraciones": "Remuneraciones", "/reportes": "Reportes" };
  function render() {
    route = parseHash();
    var path = route.path, user = currentUser();
    if (path === "/logout") {
      sessionStorage.removeItem(SESSION_KEY);
      pendingFlash = { type: "info", text: "Sesión cerrada." };
      return redirect("#/login");
    }
    if (path === "/" || path === "") return redirect(user ? "#/dashboard" : "#/login");
    if (path === "/login") {
      if (user) return redirect("#/dashboard");
      app.innerHTML = viewLogin(null, "");
      pendingFlash = null;
    } else {
      if (!user) {
        var back = path + (route.params.toString() ? "?" + route.params.toString() : "");
        return redirect("#/login?next=" + encodeURIComponent(back));
      }
      document.body.className = "app-body";
      var detail = path.match(/^\/contratos\/([^/]+)$/);
      var views = { "/dashboard": viewDashboard, "/colaboradores": viewEmployees, "/contratos": viewContracts, "/remuneraciones": viewPayroll, "/reportes": viewReports };
      app.innerHTML = detail ? viewContractDetail(decodeURIComponent(detail[1])) : (views[path] || viewNotFound)();
    }
    document.body.setAttribute("data-page", path.replace(/^\//, "").split("/")[0] || "inicio");
    document.title = (TITLES[path] || (path.indexOf("/contratos/") === 0 ? "Contrato" : "ContractFlow")) + " · ContractFlow RR. HH.";
    bind();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", render);
  render();
})();
