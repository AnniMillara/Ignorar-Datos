/* Nexo RR. HH. · enrutador, estructura de la aplicación y arranque. */
(function () {
  "use strict";
  var HR = window.HR, U = HR.u, UI = HR.ui, I = UI.icon, esc = U.esc, Q = HR.q, S = HR.session;
  var app = document.getElementById("app");
  HR.views = HR.views || {};
  HR.actions = HR.actions || {};

  // =====================================================================
  // Navegación (rutas con #, los filtros viajan en la URL)
  // =====================================================================
  var nav = (HR.nav = { route: { path: "/", params: new URLSearchParams(), segs: [] } });
  nav.parse = function () {
    var h = location.hash.replace(/^#/, "") || "/", i = h.indexOf("?");
    var path = i < 0 ? h : h.slice(0, i);
    return { path: path, params: new URLSearchParams(i < 0 ? "" : h.slice(i + 1)), segs: path.split("/").filter(Boolean).map(decodeURIComponent) };
  };
  nav.build = function (path, params) {
    var qs = params ? (params instanceof URLSearchParams ? params : U.params(params)).toString() : "";
    return "#" + path + (qs ? "?" + qs : "");
  };
  nav.hrefWith = function (changes) {
    var p = new URLSearchParams(nav.route.params.toString());
    Object.keys(changes).forEach(function (k) { if (changes[k] == null || changes[k] === "") p.delete(k); else p.set(k, changes[k]); });
    return nav.build(nav.route.path, p);
  };
  nav.go = function (hash) { if (location.hash === hash) render(); else location.hash = hash; };
  nav.replace = function (hash) { if (location.hash === hash) render(); else location.replace(hash); };
  nav.refresh = function () { render(); };

  // =====================================================================
  // Rutas: [patrón, vista, módulo, nivel]
  // =====================================================================
  var ROUTES = [
    [/^\/inicio$/, "dashboard", "inicio"],
    [/^\/empresas$/, "empresas", "empresas"],
    [/^\/empresas\/nueva$/, "empresaForm", "empresas", "editar"],
    [/^\/empresas\/([^/]+)\/editar$/, "empresaForm", "empresas", "editar"],
    [/^\/empresas\/([^/]+)$/, "empresa", "empresas"],
    [/^\/usuarios$/, "usuarios", "usuarios"],
    [/^\/usuarios\/nuevo$/, "usuarioForm", "usuarios", "editar"],
    [/^\/usuarios\/([^/]+)\/editar$/, "usuarioForm", "usuarios", "editar"],
    [/^\/usuarios\/([^/]+)$/, "usuario", "usuarios"],
    [/^\/trabajadores$/, "trabajadores", "trabajadores"],
    [/^\/trabajadores\/nuevo$/, "trabajadorForm", "trabajadores", "editar"],
    [/^\/trabajadores\/([^/]+)\/editar$/, "trabajadorForm", "trabajadores", "editar"],
    [/^\/trabajadores\/([^/]+)$/, "trabajador", "trabajadores"],
    [/^\/contratos$/, "contratos", "contratos"],
    [/^\/contratos\/nuevo$/, "contratoForm", "contratos", "editar"],
    [/^\/contratos\/([^/]+)\/editar$/, "contratoForm", "contratos", "editar"],
    [/^\/contratos\/([^/]+)$/, "contrato", "contratos"],
    [/^\/anexos$/, "anexos", "contratos"],
    [/^\/anexos\/nuevo$/, "anexoForm", "contratos", "editar"],
    [/^\/remuneraciones$/, "remuneraciones", "remuneraciones"],
    [/^\/remuneraciones\/nueva$/, "liquidacionForm", "remuneraciones", "editar"],
    [/^\/remuneraciones\/([^/]+)\/editar$/, "liquidacionForm", "remuneraciones", "editar"],
    [/^\/remuneraciones\/([^/]+)$/, "liquidacion", "remuneraciones"],
    [/^\/reportes$/, "reportes", "reportes"],
    [/^\/reportes\/([^/]+)$/, "reporte", "reportes"],
    [/^\/configuracion$/, "configuracion", "configuracion"],
    [/^\/perfil$/, "perfil", null],
    [/^\/buscar$/, "buscar", null]
  ];

  var NAV = [
    ["inicio", "/inicio", "Inicio", "home", "menu-inicio"],
    ["empresas", "/empresas", "Empresas", "building", "menu-empresas"],
    ["usuarios", "/usuarios", "Usuarios", "shield", "menu-usuarios"],
    ["trabajadores", "/trabajadores", "Trabajadores", "users", "menu-trabajadores"],
    ["contratos", "/contratos", "Contratos y anexos", "contract", "menu-contratos"],
    ["remuneraciones", "/remuneraciones", "Remuneraciones", "wallet", "menu-remuneraciones"],
    ["reportes", "/reportes", "Reportes", "chart", "menu-reportes"],
    ["configuracion", "/configuracion", "Configuración", "settings", "menu-configuracion"]
  ];

  // =====================================================================
  // Notificaciones (calculadas desde los datos)
  // =====================================================================
  HR.notifications = function () {
    var out = [], contratos = Q.scoped(HR.db.all("contratos")), trab = Q.scoped(HR.db.all("trabajadores"));
    var porVencer = contratos.filter(function (c) { return Q.estadoContrato(c) === "Por vencer"; }).length;
    var vencidos = contratos.filter(function (c) { return Q.estadoContrato(c) === "Vencido"; }).length;
    var incorp = trab.filter(function (t) { return t.estado_laboral === "En incorporación" && !Q.contratoActual(t.id); }).length;
    var pend = Q.scoped(HR.db.all("liquidaciones")).filter(function (l) { return l.estado === "Pendiente"; }).length;
    var anexosPend = HR.db.all("anexos").filter(function (a) { var c = HR.db.get("contratos", a.contrato_id); return a.estado === "Pendiente de firma" && c && S.inScope(c.empresa_id); }).length;
    if (porVencer) out.push(["clock", "tone-warn", porVencer + " contratos terminan en los próximos 30 días", "Revisa renovaciones o finiquitos", nav.build("/contratos", { estado: "Por vencer" })]);
    if (vencidos) out.push(["alert", "tone-bad", vencidos + " contratos con plazo cumplido sin finalizar", "Registra el término o una prórroga", nav.build("/contratos", { estado: "Vencido" })]);
    if (incorp) out.push(["user-plus", "tone-violet", incorp + " trabajadores en incorporación sin contrato", "Crea su contrato de trabajo", nav.build("/trabajadores", { estado: "En incorporación" })]);
    if (pend) out.push(["wallet", "tone-info", pend + " liquidaciones pendientes", "Genera o paga las liquidaciones", nav.build("/remuneraciones", { estado: "Pendiente" })]);
    if (anexosPend) out.push(["clip", "tone-warn", anexosPend + " anexos pendientes de firma", "Gestiona la firma con el trabajador", nav.build("/anexos", { estado: "Pendiente de firma" })]);
    return out;
  };

  // =====================================================================
  // Estructura (barra lateral + barra superior)
  // =====================================================================
  function shell(active, content) {
    var u = S.user(), co = S.company(), companies = S.companies(), notes = HR.notifications();
    function group(from, to) {
      return NAV.slice(from, to).filter(function (n) { return HR.can(n[0], "ver"); }).map(function (n) {
        var on = active === n[0];
        return '<a class="side-link' + (on ? " active" : "") + '" href="#' + n[1] + '" id="' + n[4] + '" data-testid="' + n[4] + '"' + (on ? ' aria-current="page"' : "") + ">" + I(n[3]) + "<span>" + n[2] + "</span></a>";
      }).join("");
    }
    var main = group(0, 1), gestion = group(1, 3), personas = group(3, 6), resto = group(6);
    var coItems = (S.canSeeAll() ? ['<button type="button" class="dd-item' + (!co ? " sel" : "") + '" data-action="set-company" data-id="todas" data-testid="empresa-opcion-todas">' + UI.coMark(null) + '<span><span class="t">Todas las empresas</span><span class="s">Vista consolidada</span></span></button>'] : [])
      .concat(companies.map(function (e) {
        return '<button type="button" class="dd-item' + (co && co.id === e.id ? " sel" : "") + '" data-action="set-company" data-id="' + e.id + '" data-testid="empresa-opcion-' + e.id + '">' + UI.coMark(e) +
          '<span><span class="t">' + esc(e.nombre_fantasia) + '</span><span class="s">' + esc(e.rut) + (e.estado === "Inactiva" ? " · Inactiva" : "") + "</span></span></button>";
      })).join("");
    var noteItems = notes.length ? notes.map(function (n) {
      return '<a class="notif" href="' + n[4] + '" data-testid="notificacion"><span class="notif-ico ' + n[1] + '">' + I(n[0], "ico-sm") + '</span><span><span class="t" style="font-weight:600;display:block">' + esc(n[2]) + '</span><span class="muted" style="font-size:12px">' + esc(n[3]) + "</span></span></a>";
    }).join("") : '<div class="empty" style="padding:22px">' + I("check-c", "ico-lg") + "<div>Sin notificaciones pendientes</div></div>";

    return '<div class="layout">' +
      '<aside class="sidebar" id="barra-lateral" data-testid="barra-lateral" aria-label="Navegación principal">' +
        '<div class="brand"><span class="brand-logo">' + I("layers") + '</span><div><div class="brand-name">Nexo RR. HH.</div><div class="brand-sub">Personas y remuneraciones</div></div></div>' +
        '<nav class="side-nav" id="menu-principal" data-testid="menu-principal">' + main +
          (gestion ? '<div class="side-label">Organización</div>' + gestion : "") +
          (personas ? '<div class="side-label">Personas</div>' + personas : "") +
          (resto ? '<div class="side-label">Análisis y sistema</div>' + resto : "") + "</nav>" +
        '<div class="side-foot"><div><strong>Entorno de demostración</strong></div><div>Datos ficticios guardados en este navegador.</div>' +
          '<a href="#/logout" class="side-link" style="margin:10px -12px 0" id="menu-cerrar-sesion" data-testid="menu-cerrar-sesion">' + I("logout") + "<span>Cerrar sesión</span></a></div>" +
      "</aside>" +
      '<div class="backdrop" id="fondo-menu" data-testid="fondo-menu"></div>' +
      '<div class="main">' +
        '<header class="topbar">' +
          '<button type="button" class="icon-btn only-mobile" id="btn-menu" data-testid="btn-menu" aria-label="Abrir menú" aria-controls="barra-lateral">' + I("menu") + "</button>" +
          '<div class="company-switch"><button type="button" class="company-btn" data-dd="dd-empresa" id="selector-empresa" data-testid="selector-empresa" aria-haspopup="menu" aria-expanded="false">' +
            UI.coMark(co) + '<span class="txt"><span class="name" data-testid="empresa-activa">' + esc(co ? co.nombre_fantasia : "Todas las empresas") + '</span><span class="sub">' + esc(co ? co.rut : companies.length + " razones sociales") + "</span></span>" + I("chev-d", "ico-sm") + "</button>" +
            '<div class="dropdown left" id="dd-empresa" role="menu" data-testid="menu-empresas-selector"><div class="dd-head">Cambiar de empresa</div>' + coItems +
            '<div class="dd-sep"></div><a class="dd-item" href="#/seleccionar-empresa" data-testid="btn-ir-seleccion-empresa">' + I("swap", "ico-sm") + "<span>Resumen de empresas</span></a></div></div>" +
          '<form class="top-search" role="search" id="buscador-global" data-testid="buscador-global"><label for="buscar-global" class="sr-only">Buscar en la plataforma</label>' + I("search", "ico-sm") +
            '<input type="search" id="buscar-global" name="q" placeholder="Buscar trabajador, RUT, empresa o contrato…" data-testid="buscar-global" autocomplete="off" value="' + esc(nav.route.path === "/buscar" ? nav.route.params.get("q") || "" : "") + '"></form>' +
          '<div class="spacer"></div>' +
          '<div class="company-switch"><button type="button" class="icon-btn" data-dd="dd-notif" id="btn-notificaciones" data-testid="btn-notificaciones" aria-label="Notificaciones (' + notes.length + ')" aria-haspopup="menu">' + I("bell") +
            (notes.length ? '<span class="dot-count" data-testid="contador-notificaciones">' + notes.length + "</span>" : "") + "</button>" +
            '<div class="dropdown" id="dd-notif" style="width:360px" data-testid="panel-notificaciones"><div class="dd-head">Notificaciones</div>' + noteItems + "</div></div>" +
          '<div class="company-switch"><button type="button" class="user-btn" data-dd="dd-user" id="menu-usuario" data-testid="menu-usuario" aria-haspopup="menu">' + UI.avatar(u.nombre, "sm", u.id) +
            '<span class="txt"><span class="name">' + esc(u.nombre.split(" ").slice(0, 2).join(" ")) + '</span><span class="role">' + esc(u.rol) + "</span></span>" + I("chev-d", "ico-sm") + "</button>" +
            '<div class="dropdown" id="dd-user" role="menu"><div class="dd-head">' + esc(u.email) + "</div>" +
              '<a class="dd-item" href="#/perfil" data-testid="menu-perfil" id="menu-perfil">' + I("user", "ico-sm") + "<span>Mi perfil</span></a>" +
              (HR.can("configuracion", "ver") ? '<a class="dd-item" href="#/configuracion" data-testid="menu-usuario-configuracion">' + I("settings", "ico-sm") + "<span>Configuración</span></a>" : "") +
              '<div class="dd-sep"></div><a class="dd-item" href="#/logout" data-testid="btn-cerrar-sesion" id="btn-cerrar-sesion">' + I("logout", "ico-sm") + "<span>Cerrar sesión</span></a></div></div>" +
        "</header>" +
        '<main class="content" id="contenido" data-testid="contenido">' + content + "</main></div></div>";
  }
  HR.shell = shell;

  // =====================================================================
  // Render
  // =====================================================================
  var after = null;
  function render() {
    var r = (nav.route = nav.parse());
    var user = S.user();
    document.querySelectorAll(".modal-back").forEach(function (m) { m.remove(); });

    if (r.path === "/logout") { S.logout(); UI.toast("Sesión cerrada correctamente."); return nav.replace("#/login"); }
    if (r.path === "/login") {
      if (user) return nav.replace(S.hasCompany() ? "#/inicio" : "#/seleccionar-empresa");
      return paint(HR.views.login(), "login", "Iniciar sesión");
    }
    if (!user) {
      var back = r.path !== "/" ? r.path + (r.params.toString() ? "?" + r.params.toString() : "") : "";
      return nav.replace(back ? "#/login?volver=" + encodeURIComponent(back) : "#/login");
    }
    // Usuarios asociados a una sola empresa entran directo a ella
    if (!S.hasCompany() && !S.canSeeAll()) { var only = S.companies()[0]; if (only) S.setCompany(only.id); }
    if (r.path === "/seleccionar-empresa") return paint(HR.views.selector(), "selector", "Seleccionar empresa");
    if (!S.hasCompany()) return nav.replace("#/seleccionar-empresa" + (r.path !== "/" ? "?volver=" + encodeURIComponent(r.path + (r.params.toString() ? "?" + r.params.toString() : "")) : ""));
    if (r.path === "/" || r.path === "") return nav.replace("#/inicio");

    var match = null, m;
    for (var i = 0; i < ROUTES.length; i++) { m = r.path.match(ROUTES[i][0]); if (m) { match = ROUTES[i]; break; } }
    var html, module = match ? match[2] : null, title;
    var out;
    if (!match) out = HR.views.notFound();
    else if (module && !HR.can(module, match[3] || "ver")) out = HR.views.forbidden();
    else out = HR.views[match[1]].apply(null, m.slice(1).map(decodeURIComponent));
    if (typeof out === "string") out = { html: out };
    html = out.html; title = out.title; after = out.after || null;
    paint(shell(module, html), (match ? match[1] : "404"), title);
  }
  function paint(html, pageId, title) {
    var cb = after; after = null;
    if (typeof html === "object") { cb = html.after; title = html.title || title; html = html.html; }
    app.innerHTML = html;
    document.body.setAttribute("data-pagina", pageId);
    document.title = (title ? title + " · " : "") + "Nexo RR. HH.";
    window.scrollTo(0, 0);
    if (cb) cb(app);
    var focusEl = app.querySelector("[autofocus]"); if (focusEl) focusEl.focus();
  }
  window.addEventListener("hashchange", render);

  // =====================================================================
  // Eventos globales
  // =====================================================================
  function closeDropdowns(except) {
    document.querySelectorAll(".dropdown.open").forEach(function (d) { if (d !== except) { d.classList.remove("open"); var b = document.querySelector('[data-dd="' + d.id + '"]'); if (b) b.setAttribute("aria-expanded", "false"); } });
  }
  document.addEventListener("click", function (e) {
    var dd = e.target.closest("[data-dd]");
    if (dd) {
      var menu = document.getElementById(dd.getAttribute("data-dd"));
      closeDropdowns(menu);
      var open = menu.classList.toggle("open");
      dd.setAttribute("aria-expanded", String(open));
      return;
    }
    if (!e.target.closest(".dropdown")) closeDropdowns();
    else if (e.target.closest("a.dd-item, a.notif")) closeDropdowns();

    if (e.target.closest("#btn-menu")) { document.getElementById("barra-lateral").classList.add("open"); document.getElementById("fondo-menu").classList.add("open"); return; }
    if (e.target.closest("#fondo-menu")) { document.getElementById("barra-lateral").classList.remove("open"); document.getElementById("fondo-menu").classList.remove("open"); return; }

    var exp = e.target.closest("[data-export-list]");
    if (exp) { e.preventDefault(); UI.exportList(exp.getAttribute("data-export-list")); return; }
    var act = e.target.closest("[data-action]");
    if (act && HR.actions[act.getAttribute("data-action")]) { e.preventDefault(); closeDropdowns(); HR.actions[act.getAttribute("data-action")](act); }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeDropdowns(); var sb = document.getElementById("barra-lateral"); if (sb) sb.classList.remove("open"); var fb = document.getElementById("fondo-menu"); if (fb) fb.classList.remove("open"); }
  });
  document.addEventListener("submit", function (e) {
    var f = e.target;
    if (f.matches("[data-list-form]")) {
      e.preventDefault();
      var p = new URLSearchParams();
      new FormData(f).forEach(function (v, k) { if (String(v).trim() !== "") p.set(k, String(v).trim()); });
      nav.go(nav.build(nav.route.path, p));
    } else if (f.id === "buscador-global") {
      e.preventDefault();
      var q = f.q.value.trim();
      if (q) nav.go(nav.build("/buscar", { q: q }));
    }
  });
  document.addEventListener("change", function (e) {
    var el = e.target;
    if (el.matches(".js-auto") && el.form) el.form.requestSubmit();
    if (el.matches(".js-per-page")) nav.go(nav.hrefWith({ por_pagina: el.value, pagina: null }));
  });

  HR.actions["set-company"] = function (el) {
    var id = el.getAttribute("data-id");
    S.setCompany(id);
    var co = S.company();
    UI.toast(co ? "Ahora administras " + co.razon_social + "." : "Vista consolidada de todas las empresas.");
    var r = nav.route;
    // "Ver todas las empresas" desde un listado conserva los filtros y la búsqueda actuales
    if (el.getAttribute("data-keep")) return nav.go(nav.hrefWith({ pagina: null, empresa: null }));
    // Al cambiar de empresa se vuelve al listado del módulo actual
    var base = "/" + (r.segs[0] || "inicio");
    if (["empresas", "usuarios", "trabajadores", "contratos", "anexos", "remuneraciones", "reportes", "configuracion", "perfil"].indexOf(r.segs[0]) < 0) base = "/inicio";
    nav.go(r.segs.length > 1 && r.segs[0] !== "reportes" ? "#" + base : nav.build(r.path, new URLSearchParams()));
  };

  // =====================================================================
  // Arranque
  // =====================================================================
  app.innerHTML = '<div class="empty" style="padding-top:30vh">' + I("refresh", "ico-lg") + "<div>Cargando Nexo RR. HH.…</div></div>";
  HR.db.init().then(render).catch(function (err) {
    app.innerHTML = '<div class="auth-panel" style="min-height:100vh"><div class="card" style="max-width:560px;padding:28px" data-testid="error-carga">' +
      '<h1 style="font-size:20px">No se pudieron cargar los datos iniciales</h1>' +
      '<p class="muted">' + esc(err.message) + "</p>" +
      "<p>Los archivos JSON de la carpeta <code>data/</code> se leen con <code>fetch</code>, por lo que la plataforma debe abrirse desde un servidor web " +
      "(GitHub Pages o, en local, <code>python -m http.server</code> / la extensión Live Server). Abrir <code>index.html</code> con doble clic no lo permite.</p>" +
      '<p>También puedes importar un respaldo JSON exportado desde la plataforma:</p><input type="file" accept="application/json,.json" id="importar-inicial" data-testid="importar-inicial"></div></div>';
    document.getElementById("importar-inicial").addEventListener("change", function (e) {
      var file = e.target.files[0]; if (!file) return;
      file.text().then(function (txt) { HR.db.replace(JSON.parse(txt)); render(); }).catch(function (er) { alert("No se pudo importar: " + er.message); });
    });
  });
})();
