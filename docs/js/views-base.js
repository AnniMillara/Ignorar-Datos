/* Nexo RR. HH. · vistas generales: login, selección de empresa, inicio, perfil, búsqueda y configuración. */
(function () {
  "use strict";
  var HR = window.HR, U = HR.u, UI = HR.ui, I = UI.icon, esc = U.esc, Q = HR.q, S = HR.session, db = HR.db;
  var V = (HR.views = HR.views || {}), A = (HR.actions = HR.actions || {});

  // =====================================================================
  // Login
  // =====================================================================
  V.login = function () {
    var html = '<div class="auth">' +
      '<section class="auth-art" aria-hidden="true">' +
        '<div class="row" style="gap:12px"><span class="brand-logo">' + I("layers") + '</span><div><div class="brand-name" style="font-size:18px">Nexo RR. HH.</div><div style="color:#9cc7b8;font-size:12.5px">Personas y remuneraciones</div></div></div>' +
        "<div><h2>La gestión de personas de tu empresa, en un solo lugar.</h2>" +
          "<p>Administra razones sociales, fichas de trabajadores, contratos, anexos y liquidaciones con información siempre conectada.</p>" +
          '<ul class="feature-list">' +
            '<li><span class="fi">' + I("id", "ico-sm") + "</span>Fichas completas: datos personales, laborales y previsionales</li>" +
            '<li><span class="fi">' + I("contract", "ico-sm") + "</span>Contratos, anexos e historial contractual</li>" +
            '<li><span class="fi">' + I("wallet", "ico-sm") + "</span>Liquidaciones de sueldo por periodo</li>" +
            '<li><span class="fi">' + I("sheet", "ico-sm") + "</span>Reportes y exportación a Excel en cada módulo</li></ul></div>" +
        '<div style="font-size:12px;color:#8fb8a9">Entorno de simulación · Toda la información es ficticia</div>' +
      "</section>" +
      '<section class="auth-panel"><div class="auth-card"><div class="card">' +
        '<h1 style="font-size:22px">Iniciar sesión</h1><p class="muted" style="margin:4px 0 22px">Ingresa con tu usuario de la plataforma.</p>' +
        '<div id="login-error" data-testid="login-error" role="alert" hidden class="alert tone-bad" style="margin-bottom:16px">' + I("alert", "ico-sm") + "<span></span></div>" +
        '<form id="form-login" data-testid="form-login" novalidate class="stack" style="gap:16px">' +
          '<div class="field"><label for="login-usuario">Usuario o correo electrónico</label><input class="input" id="login-usuario" name="usuario" autocomplete="username" data-testid="login-usuario" placeholder="nombre@empresa.cl" autofocus></div>' +
          '<div class="field"><label for="login-clave">Contraseña</label><input class="input" id="login-clave" name="clave" type="password" autocomplete="current-password" data-testid="login-clave" placeholder="••••••"></div>' +
          UI.btn("Ingresar", { type: "submit", kind: "primary", id: "btn-ingresar", attrs: ' style="width:100%;height:42px"' }) +
        "</form>" +
        '<div class="demo-note" data-testid="credenciales-demo">' + I("info", "ico-sm") + '<div><strong style="color:var(--text)">Acceso de demostración</strong><br>' +
          "Administrador: <code>admin@demo.cl</code> · <code>123456</code><br>" +
          '<span style="font-size:12px">Otros perfiles (contraseña <code>demo1234</code>): <code>areyes</code> RR. HH., <code>lpino</code> Remuneraciones, <code>dortiz</code> Consulta.</span></div></div>' +
      "</div></div></section></div>";
    return {
      html: html, title: "Iniciar sesión",
      after: function (root) {
        root.querySelector("#form-login").addEventListener("submit", function (e) {
          e.preventDefault();
          var res = S.login(this.usuario.value, this.clave.value);
          var box = root.querySelector("#login-error");
          if (res.error) { box.hidden = false; box.querySelector("span").textContent = res.error; this.clave.value = ""; this.clave.focus(); return; }
          var volver = HR.nav.route.params.get("volver");
          UI.toast("Bienvenido/a, " + res.user.nombre.split(" ")[0] + ".");
          // Se entra viendo todas las empresas a las que el usuario tiene acceso; el filtro por empresa es opcional
          HR.nav.go(volver ? "#" + volver : "#/inicio");
        });
      }
    };
  };

  // =====================================================================
  // Selección de empresa
  // =====================================================================
  V.selector = function () {
    var u = S.user(), list = S.companies();
    var cards = list.map(function (e) {
      var t = Q.trabajadoresDe(e.id), act = t.filter(Q.activo).length;
      var vig = Q.contratosEmpresa(e.id).filter(function (c) { return !c.finalizado; }).length;
      return '<button type="button" class="co-card" data-action="choose-company" data-id="' + e.id + '" id="seleccionar-empresa-' + e.id + '" data-testid="seleccionar-empresa-' + e.id + '">' +
        '<div class="row">' + UI.coMark(e, "lg") + '<div style="min-width:0"><div style="font-weight:650;font-size:15px">' + esc(e.razon_social) + '</div><div class="muted" style="font-size:12.5px">' + esc(e.rut) + " · " + esc(e.comuna) + "</div></div></div>" +
        '<div class="muted" style="font-size:12.5px;min-height:36px">' + esc(e.giro) + "</div>" +
        '<div class="row"><div class="stats"><div><strong>' + act + "</strong>trabajadores activos</div><div><strong>" + vig + "</strong>contratos vigentes</div></div><div class=\"spacer\"></div>" + UI.badge(e.estado) + "</div></button>";
    }).join("");
    if (S.canSeeAll()) {
      cards = '<button type="button" class="co-card" data-action="choose-company" data-id="todas" id="seleccionar-empresa-todas" data-testid="seleccionar-empresa-todas" style="background:var(--brand-50);border-color:var(--brand-200)">' +
        '<div class="row">' + UI.coMark(null, "lg") + '<div><div style="font-weight:650;font-size:15px">Todas las empresas</div><div class="muted" style="font-size:12.5px">Vista consolidada del holding</div></div></div>' +
        '<div class="muted" style="font-size:12.5px;min-height:36px">Revisa indicadores y registros de todas las razones sociales a la vez.</div>' +
        '<div class="stats"><div><strong>' + db.all("empresas").length + "</strong>empresas</div><div><strong>" + db.all("trabajadores").filter(Q.activo).length + "</strong>trabajadores activos</div></div></button>" + cards;
    }
    var html = '<div style="min-height:100vh;background:var(--bg)"><header class="topbar" style="position:static"><div class="row"><span class="brand-logo" style="width:32px;height:32px">' + I("layers", "ico-sm") + '</span><strong>Nexo RR. HH.</strong></div><div class="spacer"></div>' +
      '<span class="muted" style="font-size:13px">' + esc(u.nombre) + " · " + esc(u.rol) + "</span>" + UI.btn("Cerrar sesión", { href: "#/logout", icon: "logout", sm: true, id: "btn-cerrar-sesion" }) + "</header>" +
      '<div class="content" style="max-width:1180px;margin:0 auto">' +
      UI.pageHead({ title: "¿Qué empresa quieres administrar?", sub: "Selecciona una razón social para comenzar. Podrás cambiarla en cualquier momento desde la barra superior." }) +
      '<div class="co-grid" data-testid="lista-empresas-seleccion">' + cards + "</div></div></div>";
    return { html: html, title: "Seleccionar empresa" };
  };
  A["choose-company"] = function (el) {
    S.setCompany(el.getAttribute("data-id"));
    var volver = HR.nav.route.params.get("volver");
    HR.nav.go(volver ? "#" + volver : "#/inicio");
  };

  // =====================================================================
  // Inicio (dashboard)
  // =====================================================================
  V.dashboard = function () {
    var u = S.user(), co = S.company(), cid = S.companyId();
    var empresas = db.all("empresas"), trab = Q.scoped(db.all("trabajadores")), contratos = Q.scoped(db.all("contratos"));
    var usuarios = cid ? db.all("usuarios").filter(function (x) { return x.empresa_id === cid; }) : db.all("usuarios");
    var liqs = Q.scoped(db.all("liquidaciones"));
    var activos = trab.filter(Q.activo), inactivos = trab.length - activos.length;
    var est = { "Vigente": 0, "Por vencer": 0, "Vencido": 0, "Finalizado": 0 };
    contratos.forEach(function (c) { est[Q.estadoContrato(c)]++; });
    var hour = +U.now().slice(11, 13), saludo = hour < 12 ? "Buenos días" : hour < 20 ? "Buenas tardes" : "Buenas noches";
    var link = HR.nav.build;

    function kpi(id, label, value, foot, icon, tone, href) {
      return '<a class="kpi" href="' + href + '" data-testid="kpi-' + id + '" data-valor="' + value + '"><span class="kpi-ico ' + (tone || "") + '">' + I(icon) + '</span><div><div class="kpi-label">' + label + '</div><div class="kpi-value">' + U.int(value) + '</div><div class="kpi-foot">' + foot + "</div></div></a>";
    }
    var actions = [];
    if (HR.can("trabajadores", "editar")) actions.push(UI.btn("Agregar trabajador", { href: "#/trabajadores/nuevo", icon: "user-plus", kind: "on-dark", id: "accion-agregar-trabajador" }));
    if (HR.can("contratos", "editar")) actions.push(UI.btn("Nuevo contrato", { href: "#/contratos/nuevo", icon: "file-plus", kind: "on-dark", id: "accion-nuevo-contrato" }));
    if (HR.can("remuneraciones", "editar")) actions.push(UI.btn("Registrar liquidación", { href: "#/remuneraciones/nueva", icon: "wallet", kind: "on-dark", id: "accion-nueva-liquidacion" }));

    var html = '<div class="welcome" data-testid="bienvenida"><div><h1>' + saludo + ", " + esc(u.nombre.split(" ")[0]) + "</h1><p>" + U.cap(U.dateLong(U.today())) + " · " +
      esc(co ? co.razon_social : "Vista consolidada de " + empresas.length + " empresas") + '</p></div><div class="actions">' + actions.join("") + "</div></div>";

    html += '<div class="kpis" data-testid="indicadores">' +
      kpi("empresas", "Empresas", empresas.length, empresas.filter(function (e) { return e.estado === "Activa"; }).length + " activas", "building", "", "#/empresas") +
      kpi("usuarios", "Usuarios", usuarios.length, usuarios.filter(function (x) { return x.estado === "Activo"; }).length + " con acceso activo", "shield", "tone-info", HR.can("usuarios") ? "#/usuarios" : "#/inicio") +
      kpi("trabajadores", "Total trabajadores", trab.length, "Registrados en la plataforma", "users", "", "#/trabajadores") +
      kpi("activos", "Trabajadores activos", activos.length, U.pct(activos.length, trab.length) + " de la dotación", "check-c", "tone-ok", link("/trabajadores", { situacion: "activos" })) +
      kpi("inactivos", "Trabajadores inactivos", inactivos, "Desvinculados", "user", "tone-neutral", link("/trabajadores", { estado: "Inactivo" })) +
      kpi("contratos-vigentes", "Contratos vigentes", est["Vigente"], "Sin término próximo", "contract", "tone-ok", link("/contratos", { estado: "Vigente" })) +
      kpi("contratos-por-vencer", "Contratos por vencer", est["Por vencer"], "Terminan en 30 días o menos", "clock", "tone-warn", link("/contratos", { estado: "Por vencer" })) +
      kpi("contratos-vencidos", "Contratos vencidos", est["Vencido"], "Plazo cumplido sin finalizar", "alert", "tone-bad", link("/contratos", { estado: "Vencido" })) +
      kpi("liquidaciones", "Liquidaciones registradas", liqs.length, liqs.filter(function (l) { return l.estado === "Pendiente"; }).length + " pendientes", "wallet", "tone-violet", HR.can("remuneraciones") ? "#/remuneraciones" : "#/inicio") +
      "</div>";

    // Evolución de dotación: últimos 12 meses
    var per = U.currentPeriod(), evo = [];
    for (var i = 11; i >= 0; i--) { var p = U.addMonths(per, -i); evo.push([U.periodShort(p), Q.dotacionAl(p, cid), p]); }
    var accesibles = S.companies();
    var porEmpresa = accesibles.map(function (e) { return [e.nombre_fantasia, Q.trabajadoresDe(e.id).filter(Q.activo).length, link("/trabajadores", { empresa: e.id, situacion: "activos" })]; })
      .sort(function (a, b) { return b[1] - a[1]; });
    var areas = {}; activos.forEach(function (t) { areas[t.area] = (areas[t.area] || 0) + 1; });
    var porArea = Object.keys(areas).map(function (a) { return [a, areas[a], link("/trabajadores", { area: a })]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8);
    var tipos = {}; contratos.filter(function (c) { return !c.finalizado; }).forEach(function (c) { tipos[c.tipo] = (tipos[c.tipo] || 0) + 1; });
    var porTipo = HR.CAT.tiposContrato.map(function (t) { return [t, tipos[t] || 0, link("/contratos", { tipo: t })]; }).sort(function (a, b) { return b[1] - a[1]; });
    var estados = [["Vigente", est["Vigente"], "var(--st-good)"], ["Por vencer", est["Por vencer"], "var(--st-warning)"], ["Vencido", est["Vencido"], "var(--st-critical)"], ["Finalizado", est["Finalizado"], "var(--st-neutral)"]];

    html += '<div class="grid g-2-1" style="margin-top:20px">' +
      UI.card("Evolución de la dotación", UI.lineChart("evolucion-dotacion", evo, { title: "Trabajadores con contrato vigente por mes", valueHead: "Trabajadores", unit: "trabajadores", tipLabel: function (p) { return U.period(p[2]); } }),
        { sub: "Trabajadores con contrato vigente al cierre de cada mes", testid: "panel-evolucion" }) +
      UI.card("Estado de contratos", UI.segChart("estado-contratos", estados, { title: "Contratos por estado" }) +
        '<div style="margin-top:16px">' + UI.btn("Ver contratos", { href: "#/contratos", sm: true, kind: "ghost", icon: "chev-r" }) + "</div>", { sub: U.plural(contratos.length, "contrato registrado", "contratos registrados"), testid: "panel-estado-contratos" }) +
      "</div>";
    html += '<div class="grid g-3" style="margin-top:20px">' +
      UI.card("Trabajadores por empresa", UI.barChart("por-empresa", porEmpresa, { labelW: 120, unit: "activos", valueHead: "Activos", labelHead: "Empresa" }), { sub: "Dotación activa", testid: "panel-por-empresa" }) +
      UI.card("Distribución por área", UI.barChart("por-area", porArea, { labelW: 150, unit: "activos", valueHead: "Activos", labelHead: "Área" }), { sub: co ? esc(co.nombre_fantasia) : "Todas las empresas", testid: "panel-por-area" }) +
      UI.card("Tipos de contrato", UI.barChart("tipos-contrato", porTipo, { labelW: 110, unit: "contratos", valueHead: "Contratos", labelHead: "Tipo" }), { sub: "Contratos no finalizados", testid: "panel-tipos-contrato" }) +
      "</div>";

    // Paneles inferiores: próximos términos, cumpleaños, actividad
    var proximos = contratos.filter(function (c) { var s = Q.estadoContrato(c); return s === "Por vencer" || s === "Vencido"; })
      .sort(function (a, b) { return a.fecha_termino < b.fecha_termino ? -1 : 1; }).slice(0, 5);
    var mes = U.today().slice(5, 7);
    var cumple = activos.filter(function (t) { return t.fecha_nacimiento && t.fecha_nacimiento.slice(5, 7) === mes; })
      .sort(function (a, b) { return a.fecha_nacimiento.slice(8) < b.fecha_nacimiento.slice(8) ? -1 : 1; }).slice(0, 5);
    var actividad = db.state.auditoria.filter(function (a) { return !cid || !a.empresa_id || a.empresa_id === cid; }).slice(-6).reverse();
    var ingresos = activos.slice().sort(function (a, b) { return (a.fecha_ingreso || "") < (b.fecha_ingreso || "") ? 1 : -1; }).slice(0, 5);

    html += '<div class="grid g-3" style="margin-top:20px">' +
      UI.card("Próximos términos de contrato", proximos.length ? '<ul class="timeline">' + proximos.map(function (c) {
        var t = Q.trabajador(c.trabajador_id), d = Q.diasTermino(c);
        return '<li><span class="tl-ico ' + (d < 0 ? "tone-bad" : "tone-warn") + '">' + I("contract", "ico-sm") + '</span><div class="tl-body"><a class="t" href="#/contratos/' + c.id + '">' + esc(Q.nombre(t)) + '</a><div class="s">' + esc(c.tipo) + " · " +
          (d < 0 ? "terminó el " + U.date(c.fecha_termino) : d === 0 ? "termina hoy" : "termina el " + U.date(c.fecha_termino) + " (en " + U.plural(d, "día", "días") + ")") + "</div></div></li>";
      }).join("") + "</ul>" : UI.empty("No hay contratos por terminar.", "check-c"), { testid: "panel-proximos-terminos" }) +
      UI.card("Cumpleaños del mes", cumple.length ? '<ul class="timeline">' + cumple.map(function (t) {
        return '<li><span class="tl-ico tone-violet">' + I("cake", "ico-sm") + '</span><div class="tl-body"><a class="t" href="#/trabajadores/' + t.id + '">' + esc(Q.nombre(t)) + '</a><div class="s">' + U.date(t.fecha_nacimiento).slice(0, 5) + " · " + esc(t.cargo) + "</div></div></li>";
      }).join("") + "</ul>" : UI.empty("Nadie está de cumpleaños este mes.", "cake"), { testid: "panel-cumpleanos" }) +
      (actividad.length ? UI.card("Actividad reciente", '<ul class="timeline">' + actividad.map(function (a) {
        return '<li><span class="tl-ico tone-info">' + I("history", "ico-sm") + '</span><div class="tl-body"><div class="t">' + esc(a.accion) + '</div><div class="s">' + esc(a.detalle) + " · " + esc(a.usuario) + " · " + esc(a.fecha) + "</div></div></li>";
      }).join("") + "</ul>", { testid: "panel-actividad" })
        : UI.card("Ingresos recientes", '<ul class="timeline">' + ingresos.map(function (t) {
          return '<li><span class="tl-ico tone-ok">' + I("user-plus", "ico-sm") + '</span><div class="tl-body"><a class="t" href="#/trabajadores/' + t.id + '">' + esc(Q.nombre(t)) + '</a><div class="s">' + esc(t.cargo) + " · " + U.date(t.fecha_ingreso) + "</div></div></li>";
        }).join("") + "</ul>", { testid: "panel-actividad" })) +
      "</div>";
    return { html: html, title: "Inicio" };
  };

  // =====================================================================
  // Perfil del usuario
  // =====================================================================
  var MODULOS = [["inicio", "Inicio"], ["empresas", "Empresas"], ["usuarios", "Usuarios"], ["trabajadores", "Trabajadores"], ["contratos", "Contratos y anexos"], ["remuneraciones", "Remuneraciones"], ["reportes", "Reportes"], ["configuracion", "Configuración"]];
  V.perfil = function () {
    var u = S.user();
    var perms = MODULOS.map(function (m) {
      var lvl = HR.can(m[0], "editar") ? ["Ver y editar", "ok"] : HR.can(m[0], "ver") ? ["Solo lectura", "info"] : ["Sin acceso", "neutral"];
      return "<tr><td>" + m[1] + "</td><td>" + UI.badge(lvl[0], lvl[1]) + "</td></tr>";
    });
    var html = UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / Mi perfil', title: "Mi perfil" }) +
      '<section class="card" data-testid="perfil-usuario"><div class="cover"></div><div class="profile-head with-cover">' + UI.avatar(u.nombre, "xl", u.id) +
        '<div><h2 data-testid="perfil-nombre">' + esc(u.nombre) + '</h2><div class="profile-meta"><span>' + I("shield", "ico-xs") + esc(u.rol) + "</span><span>" + I("mail", "ico-xs") + esc(u.email) + "</span><span>" + I("building", "ico-xs") +
        esc(u.empresa_id ? Q.empresaNombre(u.empresa_id) : "Todas las empresas") + "</span></div></div></div></section>" +
      '<div class="grid g-2" style="margin-top:20px">' +
        UI.card("Datos de la cuenta", UI.dl([["Nombre de usuario", esc(u.username)], ["RUT", esc(u.rut)], ["Rol", esc(u.rol)], ["Empresa asociada", esc(u.empresa_id ? Q.empresaNombre(u.empresa_id) : "Todas las empresas")],
          ["Fecha de creación", U.date(u.fecha_creacion)], ["Último acceso", esc(u.ultimo_acceso || "—")], ["Estado", UI.badge(u.estado)]]) +
          '<p class="help" style="margin:16px 0 0">' + esc(HR.ROLE_DESC[u.rol] || "") + "</p>") +
        UI.card("Permisos de tu rol", UI.simpleTable(["Módulo", "Acceso"], perms, { testid: "tabla-permisos" }), { raw: true }) +
      "</div>" +
      '<form class="card" id="form-clave" data-testid="form-clave" style="margin-top:20px" novalidate><div class="form-section"><h3>' + I("key", "ico-sm") + "Cambiar contraseña de demostración</h3><p>Solo se guarda en este navegador. No uses contraseñas reales.</p>" +
        '<div class="form-grid">' + UI.fieldHtml({ name: "actual", label: "Contraseña actual", type: "password", required: true }) + UI.fieldHtml({ name: "nueva", label: "Nueva contraseña", type: "password", required: true, help: "Mínimo 6 caracteres." }) +
        UI.fieldHtml({ name: "repetir", label: "Repetir nueva contraseña", type: "password", required: true }) + "</div></div>" +
        '<div class="form-actions">' + UI.btn("Actualizar contraseña", { type: "submit", kind: "primary", id: "btn-guardar-clave" }) + "</div></form>";
    return {
      html: html, title: "Mi perfil",
      after: function (root) {
        root.querySelector("#form-clave").addEventListener("submit", function (e) {
          e.preventDefault();
          var v = UI.readForm(this), err = {};
          if (v.actual !== u.password) err.actual = "La contraseña actual no coincide.";
          if (!v.nueva || v.nueva.length < 6) err.nueva = "Debe tener al menos 6 caracteres.";
          if (v.nueva !== v.repetir) err.repetir = "Las contraseñas no coinciden.";
          UI.showErrors(this, err);
          if (Object.keys(err).length) return;
          db.update("usuarios", u.id, { password: v.nueva });
          HR.log({ entidad: "usuario", entidad_id: u.id, empresa_id: u.empresa_id, accion: "Cambio de contraseña", detalle: u.nombre + " actualizó su contraseña de demostración" });
          this.reset(); UI.toast("Contraseña actualizada.");
        });
      }
    };
  };

  // =====================================================================
  // Búsqueda global
  // =====================================================================
  V.buscar = function () {
    var q = (HR.nav.route.params.get("q") || "").trim(), n = U.norm(q), r = U.rutClean(q);
    function hit(text, rut) { return (n && U.norm(text).indexOf(n) >= 0) || (r.length >= 3 && rut && U.rutClean(rut).indexOf(r) >= 0); }
    // La búsqueda global recorre todo lo que el usuario tiene permiso de ver (no se limita a la empresa elegida arriba)
    var trab = n || r.length >= 3 ? Q.accesible(db.all("trabajadores")).filter(function (t) { return hit(t.id + " " + Q.nombre(t) + " " + t.cargo + " " + t.email_personal, t.rut); }) : [];
    var emp = S.companies().filter(function (e) { return hit(e.razon_social + " " + e.nombre_fantasia, e.rut); });
    var con = Q.accesible(db.all("contratos")).filter(function (c) { var t = Q.trabajador(c.trabajador_id); return hit(c.id + " " + Q.nombre(t) + " " + Q.empresaCorta(c.empresa_id), t && t.rut); });
    var usu = HR.can("usuarios") ? db.all("usuarios").filter(function (x) { return hit(x.nombre + " " + x.username + " " + x.email, x.rut); }) : [];
    function group(title, icon, items, render) {
      return UI.card(title + " (" + items.length + ")", items.length ? '<div class="stack" style="gap:12px">' + items.map(render).join("") + "</div>" : '<span class="muted">Sin coincidencias.</span>', { testid: "resultados-" + U.norm(title) });
    }
    var detalle = trab.length <= 3;
    function workerCard(t) {
      var k = Q.contratoActual(t.id), cs = Q.contratosDe(t.id), nAnx = cs.reduce(function (s, c) { return s + Q.anexosDe(c.id).length; }, 0), vac = Q.vacaciones(t), aus = Q.ausenciaEn(t.id), ul = Q.ultimaLiquidacion(t.id);
      function tab(key, label) { return '<a href="' + HR.nav.build("/trabajadores/" + t.id, { tab: key }) + '" data-testid="ir-' + key + '">' + label + "</a>"; }
      var info = [
        ["Empresa", '<a href="#/empresas/' + t.empresa_id + '">' + esc(Q.empresaNombre(t.empresa_id)) + "</a>"], ["Cargo", esc(t.cargo) + " · " + esc(t.area)],
        ["Contrato vigente", k ? '<a class="mono" href="#/contratos/' + k.id + '">' + k.id + "</a> · " + esc(k.tipo) + " · " + UI.badge(Q.estadoContrato(k)) + (k.fecha_termino ? " · término " + U.date(k.fecha_termino) : "") : '<span class="muted">Sin contrato vigente</span>'],
        ["Contratos y anexos", cs.length + " contrato" + (cs.length === 1 ? "" : "s") + " · " + nAnx + " anexo" + (nAnx === 1 ? "" : "s")],
        HR.can("remuneraciones") ? ["Remuneraciones", Q.liquidacionesDe(t.id).length + " liquidaciones" + (ul ? " · última " + U.period(ul.periodo) + " (" + U.clp(HR.calc(ul).liquido) + ")" : "")] : null,
        ["Vacaciones", String(vac.saldo).replace(".", ",") + " días de saldo" + (aus ? " · <strong>hoy: " + esc(aus.tipo) + "</strong>" : "")]
      ];
      var tabla = "";
      if (detalle && cs.length) tabla = '<div style="margin-top:10px">' + UI.simpleTable(["Contrato", "Empresa", "Tipo", "Inicio", "Término", "Estado"], cs.map(function (c) {
        return '<tr data-testid="fila-contrato-busqueda" data-id="' + c.id + '"><td><a class="mono" href="#/contratos/' + c.id + '">' + c.id + "</a></td><td>" + esc(Q.empresaCorta(c.empresa_id)) + "</td><td>" + esc(c.tipo) + "</td><td>" + U.date(c.fecha_inicio) + "</td><td>" + (c.fecha_termino ? U.date(c.fecha_termino) : "Indefinido") + "</td><td>" + UI.badge(Q.estadoContrato(c)) + "</td></tr>";
      })) + "</div>";
      return '<div class="search-worker" data-testid="resultado-trabajador" data-id="' + t.id + '" data-rut="' + esc(t.rut) + '"><div class="row">' + UI.person(t, { href: "#/trabajadores/" + t.id, sub: '<span class="mono">' + esc(t.rut) + "</span>" }) +
        '<span class="spacer"></span>' + UI.badge(t.estado_laboral) + "</div>" + UI.dlRows(info) +
        '<div class="row-wrap search-links">' + tab("personal", "Ficha") + tab("contratos", "Contratos y anexos") + (HR.can("remuneraciones") ? tab("remuneraciones", "Remuneraciones") : "") + tab("vacaciones", "Vacaciones y permisos") + tab("documentos", "Antecedentes") +
        '<a href="' + HR.nav.build("/contratos", { trabajador: t.id, vista: "consolidada" }) + '">Listado general de contratos</a></div>' + tabla + "</div>";
    }
    var html = UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / Búsqueda', title: "Resultados para «" + q + "»", sub: "Búsqueda en trabajadores, empresas, contratos" + (HR.can("usuarios") ? " y usuarios" : "") + " de " + (S.canSeeAll() ? "todas las empresas" : esc(Q.empresaNombre(S.user().empresa_id))) }) +
      '<div data-testid="resultados-trabajadores-panel" style="margin-bottom:20px">' + group("Trabajadores", "users", trab, workerCard) + "</div>" +
      '<div class="grid g-2">' +
      group("Contratos", "contract", con, function (c) { var t = Q.trabajador(c.trabajador_id); return '<div class="row" data-testid="resultado-contrato" data-id="' + c.id + '"><a href="#/contratos/' + c.id + '" class="mono">' + c.id + "</a><span>" + esc(Q.nombre(t)) + '</span><span class="muted">' + esc(Q.empresaCorta(c.empresa_id)) + '</span><span class="spacer"></span>' + UI.badge(Q.estadoContrato(c)) + "</div>"; }) +
      group("Empresas", "building", emp, function (e) { return '<div class="row">' + UI.coMark(e) + '<a href="#/empresas/' + e.id + '">' + esc(e.razon_social) + '</a><span class="muted">' + esc(e.rut) + "</span></div>"; }) +
      (HR.can("usuarios") ? group("Usuarios", "shield", usu, function (x) { return '<div class="row">' + UI.avatar(x.nombre, "sm", x.id) + '<a href="#/usuarios/' + x.id + '">' + esc(x.nombre) + '</a><span class="muted">' + esc(x.rol) + "</span></div>"; }) : "") +
      "</div>";
    return { html: html, title: "Búsqueda" };
  };

  // =====================================================================
  // Configuración
  // =====================================================================
  V.configuracion = function () {
    var st = db.state, admin = HR.can("configuracion", "editar"), p = st.parametros;
    var counts = db.COLLECTIONS.map(function (c) { return "<tr><td>" + U.cap(c) + '</td><td class="num" data-testid="conteo-' + c + '">' + st[c].length + "</td></tr>"; });
    counts.push("<tr><td>Registros de auditoría</td><td class=\"num\">" + st.auditoria.length + "</td></tr>");
    var canGen = HR.can("trabajadores", "editar");
    var empresasAct = S.companies().filter(function (e) { return e.estado === "Activa"; });
    var html = UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / Configuración', title: "Configuración", sub: "Datos de demostración, respaldos y parámetros de cálculo." }) +
      '<div class="alert tone-info" style="margin-bottom:20px" data-testid="aviso-almacenamiento">' + I("info", "ico-sm") + "<div>Los cambios se guardan en el <strong>almacenamiento local (localStorage) de este navegador</strong>. " +
        "No se comparten con otros usuarios ni equipos: para llevar los datos a otro navegador, exporta un respaldo JSON e impórtalo allí.</div></div>" +
      '<div class="grid g-2">' +
        UI.card("Datos de demostración", '<div class="card-body">' + UI.dlRows([["Origen", esc(st.origen || "—")], ["Cargados el", esc(st.creado || "—")], ["Tamaño aproximado", U.int(Math.round(db.storageSize() / 1024)) + " KB"]]) + "</div>" +
          UI.simpleTable(["Colección", ["Registros", "num"]], counts, { testid: "tabla-colecciones" }) +
          '<div class="card-foot row-wrap">' + UI.btn("Exportar respaldo JSON", { icon: "download", id: "btn-exportar-json", attrs: ' data-action="export-json"' }) +
          (admin ? '<label class="btn btn-secondary" for="input-importar-json" data-testid="btn-importar-json">' + I("upload", "ico-sm") + '<span>Importar JSON</span></label><input type="file" id="input-importar-json" data-testid="input-importar-json" accept="application/json,.json" class="sr-only">' +
            UI.btn("Restaurar datos iniciales", { kind: "danger", icon: "refresh", id: "btn-restaurar-datos", attrs: ' data-action="reset-data"' }) : "") + "</div>", { raw: true, testid: "panel-datos" }) +
        '<div class="stack">' +
        (canGen ? '<form class="card" id="form-generar" data-testid="form-generar" novalidate><div class="form-section"><h3>' + I("sparkle", "ico-sm") + "Generar trabajadores de prueba</h3><p>Crea trabajadores ficticios (con RUT válido y contrato) en una empresa, para ampliar el set de pruebas.</p>" +
          '<div class="form-grid">' + UI.fieldHtml({ name: "empresa_gen", label: "Empresa", type: "select", required: true, options: empresasAct.map(function (e) { return [e.id, e.razon_social]; }), value: S.companyId() || "" }) +
          UI.fieldHtml({ name: "cantidad_gen", label: "Cantidad", type: "number", required: true, min: 1, max: 500, value: 10 }) + "</div></div>" +
          '<div class="form-actions">' + UI.btn("Generar trabajadores", { type: "submit", kind: "primary", icon: "sparkle", id: "btn-generar" }) + "</div></form>" : "") +
        '<form class="card" id="form-parametros" data-testid="form-parametros" novalidate><div class="form-section"><h3>' + I("money", "ico-sm") + "Parámetros de cálculo (referenciales)</h3><p>Se usan en el cálculo demostrativo de liquidaciones. No son valores oficiales.</p>" +
          '<div class="form-grid">' +
          UI.fieldHtml({ name: "uf", label: "UF ($)", type: "number", required: true, min: 1, value: p.uf, readonly: !admin }) +
          UI.fieldHtml({ name: "utm", label: "UTM ($)", type: "number", required: true, min: 1, value: p.utm, readonly: !admin }) +
          UI.fieldHtml({ name: "imm", label: "Ingreso mínimo mensual ($)", type: "number", required: true, min: 1, value: p.imm, readonly: !admin }) +
          UI.fieldHtml({ name: "tope_gratificacion_imm", label: "Tope gratificación (IMM al año)", type: "number", required: true, min: 0, step: 0.01, value: p.tope_gratificacion_imm, readonly: !admin }) +
          "</div></div>" + (admin ? '<div class="form-actions">' + UI.btn("Guardar parámetros", { type: "submit", kind: "primary", id: "btn-guardar-parametros" }) + "</div>" : "") + "</form>" +
        "</div></div>";
    return {
      html: html, title: "Configuración",
      after: function (root) {
        var imp = root.querySelector("#input-importar-json");
        if (imp) imp.addEventListener("change", function () {
          var file = imp.files[0]; if (!file) return;
          file.text().then(function (txt) {
            var data;
            try { data = JSON.parse(txt); } catch (e) { throw new Error("El archivo no es un JSON válido."); }
            var err = db.validate(data); if (err) throw new Error(err);
            return UI.confirm({ title: "¿Importar este respaldo?", tone: "danger", confirmText: "Importar y reemplazar",
              body: "<p>Se reemplazarán <strong>todos</strong> los datos actuales de este navegador por los del archivo <strong>" + esc(file.name) + "</strong> (" + data.trabajadores.length + " trabajadores, " + data.contratos.length + " contratos).</p>" })
              .then(function (ok) { if (ok) { db.replace(data); UI.toast("Respaldo importado correctamente."); HR.nav.refresh(); } });
          }).catch(function (e) { UI.toast(e.message, "error"); }).then(function () { imp.value = ""; });
        });
        var gen = root.querySelector("#form-generar");
        if (gen) gen.addEventListener("submit", function (e) {
          e.preventDefault();
          var v = UI.readForm(gen), err = {};
          if (!v.empresa_gen) err.empresa_gen = "Selecciona una empresa.";
          if (!v.cantidad_gen || v.cantidad_gen < 1 || v.cantidad_gen > 500) err.cantidad_gen = "Ingresa entre 1 y 500.";
          UI.showErrors(gen, err); if (Object.keys(err).length) return;
          var list = HR.generarTrabajadores(v.cantidad_gen, v.empresa_gen);
          UI.toast(list.length + " trabajadores generados en " + Q.empresaCorta(v.empresa_gen) + ".");
          HR.nav.refresh();
        });
        var par = root.querySelector("#form-parametros");
        par.addEventListener("submit", function (e) {
          e.preventDefault(); if (!admin) return;
          var v = UI.readForm(par), err = {};
          ["uf", "utm", "imm", "tope_gratificacion_imm"].forEach(function (k) { if (v[k] == null || isNaN(v[k]) || v[k] <= 0) err[k] = "Ingresa un valor mayor a cero."; });
          UI.showErrors(par, err); if (Object.keys(err).length) return;
          Object.assign(db.state.parametros, v); db.save();
          HR.log({ entidad: "configuracion", entidad_id: "parametros", accion: "Parámetros actualizados", detalle: "UF " + U.clp(v.uf) + " · UTM " + U.clp(v.utm) + " · IMM " + U.clp(v.imm) });
          UI.toast("Parámetros guardados.");
        });
      }
    };
  };
  A["export-json"] = function () {
    UI.downloadText(db.exportJson(), "nexo-rrhh-respaldo_" + U.stamp() + ".json");
    UI.toast("Respaldo JSON descargado.");
  };
  A["reset-data"] = function () {
    UI.confirm({ title: "¿Restaurar los datos iniciales?", tone: "danger", confirmText: "Restaurar datos",
      body: "<p>Se eliminarán todos los registros creados o modificados en este navegador y se volverán a cargar los datos de demostración originales.</p><p>Te recomendamos exportar un respaldo JSON antes de continuar.</p>" })
      .then(function (ok) {
        if (!ok) return;
        db.reset().then(function () { UI.toast("Datos iniciales restaurados."); HR.nav.go("#/inicio"); }).catch(function (e) { UI.toast(e.message, "error"); });
      });
  };

  // =====================================================================
  // Páginas de error
  // =====================================================================
  V.notFound = function () {
    return { title: "Página no encontrada", html: UI.pageHead({ title: "Página no encontrada" }) + '<section class="card" data-testid="pagina-no-encontrada">' + UI.empty("El registro o la página que buscas no existe, o no pertenece a la empresa seleccionada.", "search") + '<div style="text-align:center;padding-bottom:30px">' + UI.btn("Volver al inicio", { href: "#/inicio", kind: "primary" }) + "</div></section>" };
  };
  V.forbidden = function () {
    return { title: "Acceso restringido", html: UI.pageHead({ title: "Acceso restringido" }) + '<section class="card" data-testid="sin-acceso">' + UI.empty("Tu rol (" + S.user().rol + ") no tiene acceso a esta sección.", "lock") + '<div style="text-align:center;padding-bottom:30px">' + UI.btn("Volver al inicio", { href: "#/inicio", kind: "primary" }) + "</div></section>" };
  };
})();
