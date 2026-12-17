/* Nexo RR. HH. · módulos de Empresas y Usuarios. */
(function () {
  "use strict";
  var HR = window.HR, U = HR.u, UI = HR.ui, I = UI.icon, esc = U.esc, Q = HR.q, S = HR.session, db = HR.db, CAT = HR.CAT;
  var V = HR.views, A = HR.actions;
  function nav() { return HR.nav; }

  // =====================================================================
  // EMPRESAS
  // =====================================================================
  V.empresas = function () {
    var rows = S.companies();
    var canEdit = HR.can("empresas", "editar");
    var html = UI.pageHead({
      crumbs: '<a href="#/inicio">Inicio</a> / Empresas', title: "Empresas",
      sub: "Razones sociales que forman parte de la organización.",
      actions: canEdit ? UI.btn("Nueva empresa", { href: "#/empresas/nueva", kind: "primary", icon: "plus", id: "btn-nueva-empresa" }) : ""
    }) + UI.list({
      id: "empresas", rowName: "empresa", rows: rows, params: nav().route.params, unit: ["empresa", "empresas"],
      search: { placeholder: "Buscar por RUT, razón social o nombre de fantasía", fn: function (e) { return e.razon_social + " " + e.nombre_fantasia + " " + e.rut; }, rut: function (e) { return e.rut; } },
      filters: [
        { name: "estado", label: "Estado", options: ["Activa", "Inactiva"], test: function (e, v) { return e.estado === v; } },
        { name: "region", label: "Región", wide: true, all: "Todas", options: Q.distinct(rows, "region"), test: function (e, v) { return e.region === v; } },
        { name: "tipo", label: "Tipo de empresa", options: CAT.tiposEmpresa, test: function (e, v) { return e.tipo_empresa === v; } }
      ],
      defaultSort: "razon_social",
      columns: [
        { key: "razon_social", label: "Empresa", sort: function (e) { return e.razon_social; }, render: function (e) {
          return '<div class="person">' + UI.coMark(e) + '<div><a class="t" href="#/empresas/' + e.id + '" data-testid="link-empresa">' + esc(e.razon_social) + '</a><span class="s">' + esc(e.nombre_fantasia) + " · " + esc(e.tipo_empresa) + "</span></div></div>";
        } },
        { key: "rut", label: "RUT", sort: function (e) { return U.rutNum(e.rut); }, cls: "nowrap", render: function (e) { return '<span class="mono">' + esc(e.rut) + "</span>"; } },
        { key: "giro", label: "Giro", render: function (e) { return '<span class="muted">' + esc(e.giro) + "</span>"; } },
        { key: "comuna", label: "Ubicación", sort: function (e) { return e.comuna; }, render: function (e) { return esc(e.comuna) + '<div class="muted" style="font-size:12px">' + esc(e.region) + "</div>"; } },
        { key: "dotacion", label: "Trabajadores", cls: "num", sort: function (e) { return Q.trabajadoresDe(e.id).filter(Q.activo).length; }, render: function (e) { return U.int(Q.trabajadoresDe(e.id).filter(Q.activo).length); } },
        { key: "estado", label: "Estado", sort: true, render: function (e) { return UI.statusBadge(e.estado); } },
        { key: "acciones", label: "", cls: "actions", render: function (e) {
          return UI.btn("Ver ficha", { href: "#/empresas/" + e.id, sm: true, kind: "ghost", icon: "eye", testid: "btn-ver-empresa" }) +
            (canEdit ? UI.btn("Editar", { href: "#/empresas/" + e.id + "/editar", sm: true, kind: "ghost", icon: "edit", testid: "btn-editar-empresa" }) : "");
        } }
      ],
      exportName: "empresas", exportSheet: "Empresas",
      exportCols: [
        { label: "RUT empresa", get: function (e) { return e.rut; }, width: 14 }, { label: "Razón social", get: function (e) { return e.razon_social; }, width: 36 },
        { label: "Nombre de fantasía", get: function (e) { return e.nombre_fantasia; }, width: 20 }, { label: "Giro", get: function (e) { return e.giro; }, width: 44 },
        { label: "Tipo de empresa", get: function (e) { return e.tipo_empresa; } }, { label: "Dirección", get: function (e) { return e.direccion; }, width: 34 },
        { label: "Comuna", get: function (e) { return e.comuna; } }, { label: "Región", get: function (e) { return e.region; }, width: 30 },
        { label: "Correo electrónico", get: function (e) { return e.email; }, width: 28 }, { label: "Teléfono", get: function (e) { return e.telefono; }, width: 16 },
        { label: "Representante legal", get: function (e) { return e.representante_nombre; }, width: 28 }, { label: "RUT representante", get: function (e) { return e.representante_rut; }, width: 16 },
        { label: "Fecha de registro", get: function (e) { return e.fecha_registro; }, type: "date", width: 16 }, { label: "Estado", get: function (e) { return e.estado; } },
        { label: "Trabajadores activos", get: function (e) { return Q.trabajadoresDe(e.id).filter(Q.activo).length; }, type: "int" },
        { label: "Usuarios asociados", get: function (e) { return Q.usuariosDe(e.id).length; }, type: "int" }
      ]
    });
    return { html: html, title: "Empresas" };
  };

  V.empresa = function (id) {
    var e = Q.empresa(id);
    if (!e || !S.companies().some(function (x) { return x.id === id; })) return V.notFound();
    var tab = nav().route.params.get("tab") || "antecedentes", canEdit = HR.can("empresas", "editar");
    var trab = Q.trabajadoresDe(id), act = trab.filter(Q.activo), usuarios = Q.usuariosDe(id), contratos = Q.contratosEmpresa(id);
    var vig = contratos.filter(function (c) { return !c.finalizado; });
    var actions = (canEdit ? UI.btn("Editar antecedentes", { href: "#/empresas/" + id + "/editar", icon: "edit", id: "btn-editar-empresa" }) +
      UI.btn(e.estado === "Activa" ? "Desactivar" : "Activar", { kind: e.estado === "Activa" ? "danger" : "secondary", icon: "power", id: "btn-cambiar-estado-empresa", attrs: ' data-action="toggle-company" data-id="' + id + '"' }) : "") +
      (S.companyId() !== id ? UI.btn("Administrar esta empresa", { kind: "primary", icon: "swap", id: "btn-administrar-empresa", attrs: ' data-action="set-company" data-id="' + id + '"' }) : "");
    var head = UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / <a href="#/empresas">Empresas</a> / ' + esc(e.nombre_fantasia), title: "Ficha de empresa", actions: actions }) +
      '<section class="card" data-testid="ficha-empresa" data-id="' + id + '"><div class="profile-head">' + UI.coMark(e, "xl") +
        '<div style="min-width:0"><h2 data-testid="empresa-razon-social">' + esc(e.razon_social) + '</h2><div class="profile-meta"><span class="mono" data-testid="empresa-rut">' + esc(e.rut) + "</span><span>" + I("briefcase", "ico-xs") + esc(e.giro) + "</span><span>" + I("pin", "ico-xs") + esc(e.comuna + ", " + e.region) + "</span></div></div>" +
        '<div class="spacer"></div>' + UI.statusBadge(e.estado, "empresa-estado") + "</div>" +
      UI.tabs([["antecedentes", "Antecedentes", "info"], ["dotacion", "Dotación", "users", act.length], ["usuarios", "Usuarios", "shield", usuarios.length], ["contratos", "Contratos", "contract", contratos.length]], tab,
        function (t) { return nav().build("/empresas/" + id, { tab: t }); }) + "</section>";

    var body = "";
    if (tab === "antecedentes") {
      body = '<div class="kpis" style="margin-bottom:20px">' +
        kpiMini("Trabajadores activos", act.length, "users") + kpiMini("Trabajadores inactivos", trab.length - act.length, "user") +
        kpiMini("Contratos vigentes", vig.length, "contract") + kpiMini("Usuarios asociados", usuarios.length, "shield") + "</div>" +
        '<div class="grid g-2">' +
        UI.card("Identificación", UI.dl([["RUT de empresa", '<span class="mono">' + esc(e.rut) + "</span>"], ["Razón social", esc(e.razon_social)], ["Nombre de fantasía", esc(e.nombre_fantasia)], ["Giro comercial", esc(e.giro)], ["Tipo de empresa", esc(e.tipo_empresa)]])) +
        UI.card("Información de contacto", UI.dl([["Dirección", esc(e.direccion)], ["Comuna", esc(e.comuna)], ["Región", esc(e.region)], ["Correo electrónico", '<a href="mailto:' + esc(e.email) + '">' + esc(e.email) + "</a>"], ["Teléfono", esc(e.telefono)]])) +
        UI.card("Representación legal", UI.dl([["Representante legal", esc(e.representante_nombre)], ["RUT del representante", '<span class="mono">' + esc(e.representante_rut) + "</span>"]])) +
        UI.card("Administración", UI.dl([["Fecha de registro", U.date(e.fecha_registro)], ["Estado", UI.badge(e.estado)], ["Antigüedad en la plataforma", U.seniority(e.fecha_registro)]])) +
        "</div>" + historyCard(Q.audit(function (a) { return a.entidad === "empresa" && a.entidad_id === id; }));
    } else if (tab === "dotacion") {
      var rows = trab.slice().sort(function (a, b) { return Q.activo(b) - Q.activo(a) || a.apellido_paterno.localeCompare(b.apellido_paterno, "es"); }).map(function (t) {
        return '<tr data-testid="fila-dotacion" data-id="' + t.id + '"><td>' + UI.person(t, { href: "#/trabajadores/" + t.id }) + "</td><td>" + esc(t.cargo) + "</td><td>" + esc(t.area) + "</td><td>" + U.date(t.fecha_ingreso) + "</td><td>" + UI.statusBadge(t.estado_laboral) + "</td></tr>";
      });
      body = UI.card("Dotación de " + e.nombre_fantasia, UI.simpleTable(["Trabajador", "Cargo", "Área", "Ingreso", "Estado"], rows, { testid: "tabla-dotacion", empty: "La empresa aún no tiene trabajadores." }),
        { raw: true, sub: U.plural(act.length, "trabajador activo", "trabajadores activos") + " de " + trab.length, actions: (HR.can("trabajadores", "editar") && e.estado === "Activa" ? UI.btn("Agregar trabajador", { href: nav().build("/trabajadores/nuevo", { empresa: id }), sm: true, kind: "primary", icon: "user-plus", id: "btn-agregar-trabajador-empresa" }) : "") +
          UI.btn("Exportar", { sm: true, kind: "excel", icon: "sheet", id: "btn-exportar-dotacion", attrs: ' data-action="export-company-staff" data-id="' + id + '"' }) });
    } else if (tab === "usuarios") {
      var urows = usuarios.map(function (u) {
        return '<tr data-testid="fila-usuario-empresa"><td><div class="person">' + UI.avatar(u.nombre, "sm", u.id) + "<div>" + (HR.can("usuarios") ? '<a class="t" href="#/usuarios/' + u.id + '">' + esc(u.nombre) + "</a>" : '<span class="t">' + esc(u.nombre) + "</span>") + '<span class="s">' + esc(u.email) + "</span></div></div></td><td>" + esc(u.rol) + "</td><td>" + U.date(u.fecha_creacion) + "</td><td>" + UI.statusBadge(u.estado) + "</td></tr>";
      });
      body = UI.card("Usuarios con acceso a esta empresa", UI.simpleTable(["Usuario", "Rol", "Creación", "Estado"], urows, { testid: "tabla-usuarios-empresa", empty: "No hay usuarios asociados. Los administradores generales también tienen acceso." }),
        { raw: true, actions: HR.can("usuarios", "editar") ? UI.btn("Crear usuario", { href: nav().build("/usuarios/nuevo", { empresa: id }), sm: true, kind: "primary", icon: "plus" }) : "" });
    } else {
      var crow = contratos.slice().sort(function (a, b) { return a.fecha_inicio < b.fecha_inicio ? 1 : -1; }).map(function (c) {
        var t = Q.trabajador(c.trabajador_id);
        return '<tr data-testid="fila-contrato-empresa"><td><a class="mono" href="#/contratos/' + c.id + '">' + c.id + "</a></td><td>" + (t ? UI.person(t, { href: "#/trabajadores/" + t.id, size: "sm" }) : "—") + "</td><td>" + esc(c.tipo) + "</td><td>" + U.date(c.fecha_inicio) + "</td><td>" + (c.fecha_termino ? U.date(c.fecha_termino) : "Indefinido") + "</td><td>" + UI.statusBadge(Q.estadoContrato(c)) + "</td></tr>";
      });
      body = UI.card("Contratos de la empresa", UI.simpleTable(["N.º", "Trabajador", "Tipo", "Inicio", "Término", "Estado"], crow, { testid: "tabla-contratos-empresa", empty: "Sin contratos registrados." }),
        { raw: true, actions: HR.can("contratos", "editar") && e.estado === "Activa" ? UI.btn("Nuevo contrato", { href: nav().build("/contratos/nuevo", { empresa: id }), sm: true, kind: "primary", icon: "file-plus" }) : "" });
    }
    return { html: head + '<div style="margin-top:20px">' + body + "</div>", title: e.nombre_fantasia };
  };
  function kpiMini(label, value, icon) {
    return '<div class="kpi"><span class="kpi-ico">' + I(icon) + '</span><div><div class="kpi-label">' + label + '</div><div class="kpi-value">' + U.int(value) + "</div></div></div>";
  }
  function historyCard(items, title) {
    if (!items.length) return "";
    return '<div style="margin-top:20px">' + UI.card(title || "Historial de cambios", '<ul class="timeline">' + items.slice(0, 15).map(function (a) {
      return '<li><span class="tl-ico tone-info">' + I("history", "ico-sm") + '</span><div class="tl-body"><div class="t">' + esc(a.accion) + '</div><div class="s">' + esc(a.detalle) + " · " + esc(a.usuario) + " · " + esc(a.fecha) + "</div></div></li>";
    }).join("") + "</ul>", { testid: "historial-cambios" }) + "</div>";
  }
  HR.historyCard = historyCard;

  A["export-company-staff"] = function (el) {
    var id = el.getAttribute("data-id"), e = Q.empresa(id);
    UI.exportExcel("dotacion_" + U.norm(e.nombre_fantasia).replace(/\s+/g, "-"), "Dotación", HR.workerExportCols(), Q.trabajadoresDe(id), [["Empresa", e.razon_social]]);
  };
  A["toggle-company"] = function (el) {
    var e = Q.empresa(el.getAttribute("data-id")), activar = e.estado !== "Activa";
    var act = Q.trabajadoresDe(e.id).filter(Q.activo).length;
    UI.confirm({
      title: (activar ? "¿Activar " : "¿Desactivar ") + e.razon_social + "?", tone: activar ? "primary" : "danger", confirmText: activar ? "Activar empresa" : "Desactivar empresa",
      body: activar ? "<p>La empresa volverá a estar disponible para asignar trabajadores y crear contratos.</p>"
        : "<p>La empresa quedará inactiva: sus registros se conservan, pero no se podrán asignar nuevos trabajadores ni crear contratos.</p>" + (act ? '<div class="alert tone-warn">' + I("alert", "ico-sm") + "<span>Tiene " + U.plural(act, "trabajador activo", "trabajadores activos") + ".</span></div>" : "")
    }).then(function (ok) {
      if (!ok) return;
      db.update("empresas", e.id, { estado: activar ? "Activa" : "Inactiva" });
      HR.log({ entidad: "empresa", entidad_id: e.id, empresa_id: e.id, accion: activar ? "Empresa activada" : "Empresa desactivada", detalle: e.razon_social });
      UI.toast("Empresa " + (activar ? "activada." : "desactivada."));
      nav().refresh();
    });
  };

  var EMPRESA_SECTIONS = function (isNew) {
    return [
      { title: "Identificación", icon: "id", desc: "Datos tributarios de la razón social.", fields: [
        { name: "rut", label: "RUT de empresa", type: "rut", required: true, placeholder: "76.123.456-7", readonly: !isNew, help: isNew ? "Con dígito verificador." : "El RUT no se puede modificar." },
        { name: "razon_social", label: "Razón social", required: true, span: 2 },
        { name: "nombre_fantasia", label: "Nombre de fantasía", required: true },
        { name: "giro", label: "Giro comercial", required: true, span: 2 },
        { name: "tipo_empresa", label: "Tipo de empresa", type: "select", required: true, options: CAT.tiposEmpresa }
      ] },
      { title: "Información de contacto", icon: "pin", fields: [
        { name: "direccion", label: "Dirección", required: true, span: 2 }, { name: "comuna", label: "Comuna", required: true },
        { name: "region", label: "Región", type: "select", required: true, options: CAT.regiones },
        { name: "email", label: "Correo electrónico", type: "email", required: true }, { name: "telefono", label: "Teléfono", type: "tel", placeholder: "+56 2 2345 6789" }
      ] },
      { title: "Representación legal", icon: "user", fields: [
        { name: "representante_nombre", label: "Nombre del representante legal", required: true, span: 2 },
        { name: "representante_rut", label: "RUT del representante legal", type: "rut", required: true }
      ] },
      { title: "Administración", icon: "settings", fields: [
        { name: "fecha_registro", label: "Fecha de registro", type: "date", required: true },
        { name: "estado", label: "Estado", type: "select", required: true, options: ["Activa", "Inactiva"], empty: false }
      ] }
    ];
  };
  V.empresaForm = function (id) {
    var e = id ? Q.empresa(id) : null;
    if (id && !e) return V.notFound();
    var values = e ? U.clone(e) : { fecha_registro: U.today(), estado: "Activa" };
    var sections = EMPRESA_SECTIONS(!e);
    var html = UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / <a href="#/empresas">Empresas</a> / ' + (e ? esc(e.nombre_fantasia) + " / Editar" : "Nueva empresa"), title: e ? "Editar antecedentes" : "Registrar empresa", sub: e ? esc(e.razon_social) : "Completa los antecedentes de la nueva razón social." }) +
      UI.form({ id: "form-empresa", sections: sections, values: values, submitLabel: e ? "Guardar cambios" : "Registrar empresa", cancelHref: e ? "#/empresas/" + id : "#/empresas" });
    return {
      html: html, title: e ? "Editar empresa" : "Nueva empresa",
      after: function (root) {
        var form = root.querySelector("#form-empresa");
        form.addEventListener("submit", function (ev) {
          ev.preventDefault();
          var v = UI.readForm(form), err = UI.validate(sections, v);
          if (!err.rut && db.all("empresas").some(function (x) { return x.id !== id && U.rutClean(x.rut) === U.rutClean(v.rut); })) err.rut = "Ya existe una empresa con este RUT.";
          UI.showErrors(form, err);
          if (Object.keys(err).length) return UI.toast("Revisa los campos marcados.", "error");
          if (e) {
            db.update("empresas", id, v);
            HR.log({ entidad: "empresa", entidad_id: id, empresa_id: id, accion: "Antecedentes actualizados", detalle: v.razon_social });
            UI.toast("Antecedentes de la empresa actualizados."); nav().go("#/empresas/" + id);
          } else {
            var n = db.insert("empresas", v);
            HR.log({ entidad: "empresa", entidad_id: n.id, empresa_id: n.id, accion: "Empresa registrada", detalle: n.razon_social + " (" + n.rut + ")" });
            UI.toast("Empresa «" + n.razon_social + "» registrada."); nav().go("#/empresas/" + n.id);
          }
        });
      }
    };
  };

  // =====================================================================
  // USUARIOS
  // =====================================================================
  V.usuarios = function () {
    var rows = db.all("usuarios"), canEdit = HR.can("usuarios", "editar");
    var empOpts = [["__todas", "Todas las empresas (administrador)"]].concat(db.all("empresas").map(function (e) { return [e.id, e.nombre_fantasia]; }));
    var html = UI.pageHead({
      crumbs: '<a href="#/inicio">Inicio</a> / Usuarios', title: "Usuarios", sub: "Personas con acceso a la plataforma. No confundir con los trabajadores de las empresas.",
      actions: canEdit ? UI.btn("Nuevo usuario", { href: "#/usuarios/nuevo", kind: "primary", icon: "plus", id: "btn-nuevo-usuario" }) : ""
    }) + UI.list({
      id: "usuarios", rowName: "usuario", rows: rows, params: nav().route.params, unit: ["usuario", "usuarios"],
      search: { placeholder: "Buscar por nombre, RUT, correo o usuario", fn: function (u) { return u.nombre + " " + u.email + " " + u.username + " " + u.rut; }, rut: function (u) { return u.rut; } },
      filters: [
        { name: "rol", label: "Rol", options: HR.ROLES, test: function (u, v) { return u.rol === v; } },
        { name: "empresa", label: "Empresa", wide: true, all: "Todas", options: empOpts, test: function (u, v) { return v === "__todas" ? !u.empresa_id : u.empresa_id === v; } },
        { name: "estado", label: "Estado", options: ["Activo", "Inactivo"], test: function (u, v) { return u.estado === v; } }
      ],
      defaultSort: "nombre",
      columns: [
        { key: "nombre", label: "Usuario", sort: true, render: function (u) { return '<div class="person">' + UI.avatar(u.nombre, "", u.id) + '<div><a class="t" href="#/usuarios/' + u.id + '" data-testid="link-usuario">' + esc(u.nombre) + '</a><span class="s">' + esc(u.email) + "</span></div></div>"; } },
        { key: "username", label: "Nombre de usuario", sort: true, render: function (u) { return '<span class="mono">' + esc(u.username) + "</span>"; } },
        { key: "rut", label: "RUT", sort: function (u) { return U.rutNum(u.rut); }, cls: "nowrap", render: function (u) { return '<span class="mono">' + esc(u.rut) + "</span>"; } },
        { key: "rol", label: "Rol", sort: true, render: function (u) { return UI.badge(u.rol, u.rol === "Administrador" ? "violet" : "info", ' data-testid="rol"'); } },
        { key: "empresa", label: "Empresa", sort: function (u) { return u.empresa_id ? Q.empresaCorta(u.empresa_id) : "0"; }, render: function (u) { return u.empresa_id ? esc(Q.empresaCorta(u.empresa_id)) : '<span class="muted">Todas</span>'; } },
        { key: "fecha_creacion", label: "Creación", sort: true, cls: "nowrap", render: function (u) { return U.date(u.fecha_creacion); } },
        { key: "estado", label: "Estado", sort: true, render: function (u) { return UI.statusBadge(u.estado); } },
        { key: "acciones", label: "", cls: "actions", render: function (u) {
          return UI.btn("Ver", { href: "#/usuarios/" + u.id, sm: true, kind: "ghost", icon: "eye", testid: "btn-ver-usuario" }) + (canEdit ? UI.btn("Editar", { href: "#/usuarios/" + u.id + "/editar", sm: true, kind: "ghost", icon: "edit", testid: "btn-editar-usuario" }) : "");
        } }
      ],
      exportName: "usuarios", exportSheet: "Usuarios",
      exportCols: [
        { label: "Nombre completo", get: function (u) { return u.nombre; }, width: 30 }, { label: "RUT", get: function (u) { return u.rut; }, width: 14 },
        { label: "Correo electrónico", get: function (u) { return u.email; }, width: 30 }, { label: "Nombre de usuario", get: function (u) { return u.username; }, width: 18 },
        { label: "Rol", get: function (u) { return u.rol; }, width: 18 }, { label: "Empresa asociada", get: function (u) { return u.empresa_id ? Q.empresaNombre(u.empresa_id) : "Todas las empresas"; }, width: 34 },
        { label: "Fecha de creación", get: function (u) { return u.fecha_creacion; }, type: "date", width: 16 }, { label: "Estado de la cuenta", get: function (u) { return u.estado; }, width: 16 },
        { label: "Último acceso", get: function (u) { return u.ultimo_acceso || ""; }, width: 18 }
      ]
    });
    return { html: html, title: "Usuarios" };
  };

  V.usuario = function (id) {
    var u = db.get("usuarios", id); if (!u) return V.notFound();
    var canEdit = HR.can("usuarios", "editar"), me = S.user();
    var actions = canEdit ? UI.btn("Editar", { href: "#/usuarios/" + id + "/editar", icon: "edit", id: "btn-editar-usuario" }) +
      UI.btn("Cambiar rol", { icon: "shield", id: "btn-cambiar-rol", attrs: ' data-action="user-role" data-id="' + id + '"' }) +
      UI.btn("Asignar empresa", { icon: "building", id: "btn-asignar-empresa-usuario", attrs: ' data-action="user-company" data-id="' + id + '"' }) +
      (u.id !== me.id ? UI.btn(u.estado === "Activo" ? "Desactivar cuenta" : "Activar cuenta", { kind: u.estado === "Activo" ? "danger" : "primary", icon: "power", id: "btn-cambiar-estado-usuario", attrs: ' data-action="user-toggle" data-id="' + id + '"' }) : "") : "";
    var html = UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / <a href="#/usuarios">Usuarios</a> / ' + esc(u.nombre), title: "Perfil de usuario", actions: actions }) +
      '<section class="card" data-testid="ficha-usuario" data-id="' + id + '"><div class="cover"></div><div class="profile-head with-cover">' + UI.avatar(u.nombre, "xl", u.id) +
      '<div><h2 data-testid="usuario-nombre">' + esc(u.nombre) + '</h2><div class="profile-meta"><span>' + I("mail", "ico-xs") + esc(u.email) + '</span><span class="mono">@' + esc(u.username) + "</span></div></div>" +
      '<div class="spacer"></div>' + UI.badge(u.rol, u.rol === "Administrador" ? "violet" : "info", ' data-testid="usuario-rol"') + UI.statusBadge(u.estado, "usuario-estado") + "</div></section>" +
      '<div class="grid g-2" style="margin-top:20px">' +
      UI.card("Datos de la cuenta", UI.dl([["Nombre completo", esc(u.nombre)], ["RUT", '<span class="mono">' + esc(u.rut) + "</span>"], ["Correo electrónico", esc(u.email)], ["Nombre de usuario", esc(u.username)],
        ["Contraseña de demostración", '<span id="clave-demo" data-clave="' + esc(u.password) + '">••••••</span> <button type="button" class="link-btn" data-action="reveal-pass" data-testid="btn-mostrar-clave">Mostrar</button>'],
        ["Rol", esc(u.rol)], ["Empresa asociada", u.empresa_id ? '<a href="#/empresas/' + u.empresa_id + '">' + esc(Q.empresaNombre(u.empresa_id)) + "</a>" : "Todas las empresas"],
        ["Fecha de creación", U.date(u.fecha_creacion)], ["Último acceso", esc(u.ultimo_acceso || "Sin registro")], ["Estado de la cuenta", UI.badge(u.estado)]])) +
      UI.card("Alcance del rol", '<p style="margin-top:0">' + esc(HR.ROLE_DESC[u.rol]) + "</p>" + UI.dlRows(HR.ROLES.map(function (r) { return [r, r === u.rol ? UI.badge("Rol asignado", "ok") : '<span class="muted">—</span>']; }))) +
      "</div>" + HR.historyCard(Q.audit(function (a) { return a.entidad === "usuario" && a.entidad_id === id; }));
    return { html: html, title: u.nombre };
  };
  A["reveal-pass"] = function (el) {
    var s = document.getElementById("clave-demo"), shown = el.textContent === "Ocultar";
    s.textContent = shown ? "••••••" : s.getAttribute("data-clave"); el.textContent = shown ? "Mostrar" : "Ocultar";
  };
  A["user-toggle"] = function (el) {
    var u = db.get("usuarios", el.getAttribute("data-id")), act = u.estado !== "Activo";
    UI.confirm({ title: (act ? "¿Activar" : "¿Desactivar") + " la cuenta de " + u.nombre + "?", tone: act ? "primary" : "danger", confirmText: act ? "Activar cuenta" : "Desactivar cuenta",
      body: act ? "<p>El usuario podrá volver a iniciar sesión.</p>" : "<p>El usuario no podrá iniciar sesión hasta que su cuenta se vuelva a activar.</p>" })
      .then(function (ok) {
        if (!ok) return;
        db.update("usuarios", u.id, { estado: act ? "Activo" : "Inactivo" });
        HR.log({ entidad: "usuario", entidad_id: u.id, empresa_id: u.empresa_id, accion: act ? "Cuenta activada" : "Cuenta desactivada", detalle: u.nombre });
        UI.toast("Cuenta " + (act ? "activada." : "desactivada.")); nav().refresh();
      });
  };
  A["user-role"] = function (el) {
    var u = db.get("usuarios", el.getAttribute("data-id"));
    UI.modal({ title: "Cambiar rol de " + u.nombre, icon: "shield", confirmText: "Guardar rol",
      body: UI.fieldHtml({ name: "nuevo_rol", label: "Nuevo rol", type: "select", options: HR.ROLES, value: u.rol, empty: false }) + '<p class="help" id="rol-desc" style="margin-top:10px">' + esc(HR.ROLE_DESC[u.rol]) + "</p>",
      onOpen: function (m) { var s = m.querySelector("#campo-nuevo_rol"); s.addEventListener("change", function () { m.querySelector("#rol-desc").textContent = HR.ROLE_DESC[s.value]; }); },
      onConfirm: function (m) {
        var rol = m.querySelector("#campo-nuevo_rol").value;
        if (rol !== "Administrador" && !u.empresa_id) { UI.toast("Asigna primero una empresa: solo los administradores pueden acceder a todas.", "error"); return false; }
        if (u.id === S.user().id && rol !== "Administrador") { UI.toast("No puedes quitarte tu propio rol de administrador.", "error"); return false; }
        return rol;
      }
    }).then(function (rol) {
      if (!rol || rol === u.rol) return;
      var antes = u.rol; db.update("usuarios", u.id, { rol: rol });
      HR.log({ entidad: "usuario", entidad_id: u.id, empresa_id: u.empresa_id, accion: "Cambio de rol", detalle: antes + " → " + rol });
      UI.toast("Rol actualizado a " + rol + "."); nav().refresh();
    });
  };
  A["user-company"] = function (el) {
    var u = db.get("usuarios", el.getAttribute("data-id"));
    var opts = (u.rol === "Administrador" ? [["", "Todas las empresas"]] : []).concat(db.all("empresas").filter(function (e) { return e.estado === "Activa" || e.id === u.empresa_id; }).map(function (e) { return [e.id, e.razon_social]; }));
    UI.modal({ title: "Asignar empresa a " + u.nombre, icon: "building", confirmText: "Asignar",
      body: UI.fieldHtml({ name: "nueva_empresa", label: "Empresa", type: "select", options: opts, value: u.empresa_id || "", empty: false }) + (u.rol !== "Administrador" ? '<p class="help" style="margin-top:10px">Solo el rol Administrador puede tener acceso a todas las empresas.</p>' : ""),
      onConfirm: function (m) { return { v: m.querySelector("#campo-nueva_empresa").value }; }
    }).then(function (r) {
      if (!r) return;
      var nueva = r.v || null; if (nueva === u.empresa_id) return;
      db.update("usuarios", u.id, { empresa_id: nueva });
      HR.log({ entidad: "usuario", entidad_id: u.id, empresa_id: nueva, accion: "Empresa asignada", detalle: nueva ? Q.empresaNombre(nueva) : "Todas las empresas" });
      UI.toast("Empresa asignada."); nav().refresh();
    });
  };

  V.usuarioForm = function (id) {
    var u = id ? db.get("usuarios", id) : null;
    if (id && !u) return V.notFound();
    var empOpts = db.all("empresas").filter(function (e) { return e.estado === "Activa" || (u && e.id === u.empresa_id); }).map(function (e) { return [e.id, e.razon_social]; });
    var values = u ? Object.assign(U.clone(u), { password: "", empresa_id: u.empresa_id || "" }) : { rol: "Consulta", estado: "Activo", empresa_id: nav().route.params.get("empresa") || S.companyId() || "" };
    var sections = [
      { title: "Datos personales", icon: "user", fields: [
        { name: "nombre", label: "Nombre completo", required: true, span: 2 }, { name: "rut", label: "RUT", type: "rut", required: true, placeholder: "12.345.678-5" },
        { name: "email", label: "Correo electrónico", type: "email", required: true }
      ] },
      { title: "Acceso a la plataforma", icon: "key", desc: "Credenciales de demostración: no uses contraseñas reales.", fields: [
        { name: "username", label: "Nombre de usuario", required: true, help: "Sin espacios. Se usa para iniciar sesión." },
        { name: "password", label: u ? "Nueva contraseña de demostración" : "Contraseña de demostración", type: "password", required: !u, help: u ? "Déjala en blanco para mantener la actual." : "Mínimo 6 caracteres." },
        { name: "rol", label: "Rol", type: "select", required: true, options: HR.ROLES, empty: false },
        { name: "empresa_id", label: "Empresa asociada", type: "select", options: empOpts, empty: "Todas las empresas (solo administradores)" },
        { name: "estado", label: "Estado de la cuenta", type: "select", required: true, options: ["Activo", "Inactivo"], empty: false }
      ] }
    ];
    var html = UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / <a href="#/usuarios">Usuarios</a> / ' + (u ? esc(u.nombre) + " / Editar" : "Nuevo usuario"), title: u ? "Editar usuario" : "Crear usuario" }) +
      UI.form({ id: "form-usuario", sections: sections, values: values, submitLabel: u ? "Guardar cambios" : "Crear usuario", cancelHref: u ? "#/usuarios/" + id : "#/usuarios" });
    return {
      html: html, title: u ? "Editar usuario" : "Nuevo usuario",
      after: function (root) {
        var form = root.querySelector("#form-usuario");
        form.addEventListener("submit", function (ev) {
          ev.preventDefault();
          var v = UI.readForm(form), err = UI.validate(sections, v), others = db.all("usuarios").filter(function (x) { return x.id !== id; });
          v.username = (v.username || "").toLowerCase();
          if (v.username && /\s/.test(v.username)) err.username = "El nombre de usuario no puede tener espacios.";
          if (!err.rut && others.some(function (x) { return U.rutClean(x.rut) === U.rutClean(v.rut); })) err.rut = "Ya existe un usuario con este RUT.";
          if (!err.email && others.some(function (x) { return U.norm(x.email) === U.norm(v.email); })) err.email = "Este correo ya está en uso.";
          if (!err.username && others.some(function (x) { return x.username === v.username; })) err.username = "Este nombre de usuario ya existe.";
          if (v.password && v.password.length < 6) err.password = "Debe tener al menos 6 caracteres.";
          if (v.rol !== "Administrador" && !v.empresa_id) err.empresa_id = "Asigna una empresa: solo los administradores acceden a todas.";
          if (u && u.id === S.user().id && (v.rol !== "Administrador" || v.estado !== "Activo")) err.rol = "No puedes quitarte el rol de administrador ni desactivar tu propia cuenta.";
          UI.showErrors(form, err);
          if (Object.keys(err).length) return UI.toast("Revisa los campos marcados.", "error");
          v.empresa_id = v.empresa_id || null;
          if (u) {
            if (!v.password) delete v.password;
            var cambios = [];
            if (u.rol !== v.rol) cambios.push("rol " + u.rol + " → " + v.rol);
            if ((u.empresa_id || null) !== v.empresa_id) cambios.push("empresa → " + (v.empresa_id ? Q.empresaCorta(v.empresa_id) : "Todas"));
            if (u.estado !== v.estado) cambios.push("estado " + v.estado);
            db.update("usuarios", id, v);
            HR.log({ entidad: "usuario", entidad_id: id, empresa_id: v.empresa_id, accion: "Usuario actualizado", detalle: v.nombre + (cambios.length ? " (" + cambios.join(", ") + ")" : "") });
            UI.toast("Usuario actualizado."); nav().go("#/usuarios/" + id);
          } else {
            v.fecha_creacion = U.today();
            var n = db.insert("usuarios", v);
            HR.log({ entidad: "usuario", entidad_id: n.id, empresa_id: n.empresa_id, accion: "Usuario creado", detalle: n.nombre + " · " + n.rol + " · " + (n.empresa_id ? Q.empresaCorta(n.empresa_id) : "Todas las empresas") });
            UI.toast("Usuario «" + n.username + "» creado."); nav().go("#/usuarios/" + n.id);
          }
        });
      }
    };
  };
})();
