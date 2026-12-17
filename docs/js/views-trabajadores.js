/* Nexo RR. HH. · módulo de Trabajadores / Colaboradores. */
(function () {
  "use strict";
  var HR = window.HR, U = HR.u, UI = HR.ui, I = UI.icon, esc = U.esc, Q = HR.q, S = HR.session, db = HR.db, CAT = HR.CAT;
  var V = HR.views, A = HR.actions;
  function nav() { return HR.nav; }

  HR.workerExportCols = function () {
    function c(label, get, o) { return Object.assign({ label: label, get: get }, o || {}); }
    return [
      c("RUT", function (t) { return t.rut; }, { width: 14 }), c("Nombres", function (t) { return t.nombres; }, { width: 22 }),
      c("Apellido paterno", function (t) { return t.apellido_paterno; }, { width: 16 }), c("Apellido materno", function (t) { return t.apellido_materno; }, { width: 16 }),
      c("Fecha de nacimiento", function (t) { return t.fecha_nacimiento; }, { type: "date", width: 16 }), c("Nacionalidad", function (t) { return t.nacionalidad; }),
      c("Estado civil", function (t) { return t.estado_civil; }), c("Dirección", function (t) { return t.direccion; }, { width: 28 }), c("Comuna", function (t) { return t.comuna; }),
      c("Región", function (t) { return t.region; }, { width: 28 }), c("Teléfono", function (t) { return t.telefono; }, { width: 16 }), c("Correo personal", function (t) { return t.email_personal; }, { width: 30 }),
      c("RUT empresa", function (t) { var e = Q.empresa(t.empresa_id); return e ? e.rut : ""; }, { width: 14 }), c("Empresa", function (t) { return Q.empresaNombre(t.empresa_id); }, { width: 34 }),
      c("Cargo", function (t) { return t.cargo; }, { width: 28 }), c("Área", function (t) { return t.area; }, { width: 20 }), c("Departamento", function (t) { return t.departamento; }, { width: 22 }),
      c("Centro de costo", function (t) { return t.centro_costo; }), c("Jefatura directa", function (t) { var j = Q.jefatura(t); return j ? Q.nombre(j) : ""; }, { width: 30 }),
      c("Fecha de ingreso", function (t) { return t.fecha_ingreso; }, { type: "date", width: 16 }), c("Tipo de jornada", function (t) { return t.tipo_jornada; }),
      c("Horas semanales", function (t) { return t.horas_semanales; }, { type: "int" }), c("Modalidad", function (t) { return t.modalidad; }), c("Estado laboral", function (t) { return t.estado_laboral; }, { width: 16 }),
      c("AFP", function (t) { return t.afp; }), c("Sistema de salud", function (t) { return t.salud; }), c("Plan de salud (UF)", function (t) { return t.plan_salud_uf; }, { type: "number" }),
      c("Sueldo base", function (t) { return t.sueldo_base; }, { type: "money", width: 14 }), c("Tipo de remuneración", function (t) { return t.tipo_remuneracion; }),
      c("Banco", function (t) { return t.banco; }, { width: 24 }), c("Tipo de cuenta", function (t) { return t.tipo_cuenta; }), c("N.º de cuenta", function (t) { return t.numero_cuenta; }, { width: 16 }),
      c("Contrato vigente", function (t) { var k = Q.contratoActual(t.id); return k ? k.id : ""; }), c("Tipo de contrato", function (t) { var k = Q.contratoActual(t.id); return k ? k.tipo : ""; })
    ];
  };

  // =====================================================================
  // Listado
  // =====================================================================
  V.trabajadores = function () {
    var rows = Q.scoped(db.all("trabajadores")), all = !S.companyId(), canEdit = HR.can("trabajadores", "editar");
    var filters = [];
    if (all) filters.push({ name: "empresa", label: "Empresa", wide: true, all: "Todas", options: S.companies().map(function (e) { return [e.id, e.nombre_fantasia]; }), test: function (t, v) { return t.empresa_id === v; } });
    filters.push({ name: "area", label: "Área", all: "Todas", options: Q.distinct(rows, "area"), test: function (t, v) { return t.area === v; } });
    filters.push({ name: "cargo", label: "Cargo", wide: true, options: Q.distinct(rows, "cargo"), test: function (t, v) { return t.cargo === v; } });
    filters.push({ name: "estado", label: "Estado laboral", options: CAT.estadosLaborales, test: function (t, v) { return t.estado_laboral === v; } });
    filters.push({ name: "situacion", label: "Situación", all: "Todas", options: [["activos", "Activos"], ["inactivos", "Inactivos"]], test: function (t, v) { return v === "activos" ? Q.activo(t) : !Q.activo(t); } });
    var cols = [
      { key: "nombre", label: "Trabajador", sort: function (t) { return t.apellido_paterno + " " + t.apellido_materno + " " + t.nombres; }, render: function (t) { return UI.person(t, { href: "#/trabajadores/" + t.id, sub: '<span class="mono">' + esc(t.rut) + "</span>" }); } }
    ];
    if (all) cols.push({ key: "empresa", label: "Empresa", sort: function (t) { return Q.empresaCorta(t.empresa_id); }, render: function (t) { return esc(Q.empresaCorta(t.empresa_id)); } });
    cols = cols.concat([
      { key: "cargo", label: "Cargo", sort: true, render: function (t) { return esc(t.cargo) + '<div class="muted" style="font-size:12px">' + esc(t.area) + " · " + esc(t.departamento) + "</div>"; } },
      { key: "fecha_ingreso", label: "Ingreso", sort: true, cls: "nowrap", render: function (t) { return U.date(t.fecha_ingreso); } },
      { key: "contrato", label: "Contrato", sort: function (t) { var k = Q.contratoActual(t.id); return k ? k.tipo : "zz"; }, render: function (t) { var k = Q.contratoActual(t.id); return k ? esc(k.tipo) : '<span class="muted">Sin contrato vigente</span>'; } },
      { key: "estado", label: "Estado", sort: function (t) { return t.estado_laboral; }, render: function (t) { return UI.statusBadge(t.estado_laboral); } },
      { key: "acciones", label: "", cls: "actions", render: function (t) {
        return UI.btn("Ver ficha", { href: "#/trabajadores/" + t.id, sm: true, kind: "ghost", icon: "eye", testid: "btn-ver-trabajador" }) + (canEdit ? UI.btn("Editar", { href: "#/trabajadores/" + t.id + "/editar", sm: true, kind: "ghost", icon: "edit", testid: "btn-editar-trabajador" }) : "");
      } }
    ]);
    var co = S.company();
    var html = UI.pageHead({
      crumbs: '<a href="#/inicio">Inicio</a> / Trabajadores', title: "Trabajadores",
      sub: co ? "Dotación de " + esc(co.razon_social) : "Personas que trabajan o han trabajado en las empresas registradas.",
      actions: canEdit ? UI.btn("Agregar trabajador", { href: "#/trabajadores/nuevo", kind: "primary", icon: "user-plus", id: "btn-agregar-trabajador" }) : ""
    }) + UI.list({
      id: "trabajadores", rowName: "trabajador", rows: rows, params: nav().route.params, unit: ["trabajador", "trabajadores"],
      search: { placeholder: "Buscar por RUT o nombre", fn: function (t) { return Q.nombre(t) + " " + t.rut; }, rut: function (t) { return t.rut; } },
      filters: filters, defaultSort: "nombre", columns: cols,
      rowAttrs: function (t) { return 'data-rut="' + esc(t.rut) + '" data-estado="' + esc(t.estado_laboral) + '"'; },
      exportName: "trabajadores", exportSheet: "Trabajadores", exportCols: HR.workerExportCols()
    });
    return { html: html, title: "Trabajadores" };
  };

  // =====================================================================
  // Ficha individual
  // =====================================================================
  V.trabajador = function (id) {
    var t = Q.trabajador(id);
    if (!t || !S.inScope(t.empresa_id)) return V.notFound();
    var tab = nav().route.params.get("tab") || "personal", canEdit = HR.can("trabajadores", "editar");
    var e = Q.empresa(t.empresa_id), contratos = Q.contratosDe(id), actual = Q.contratoActual(id), liqs = Q.liquidacionesDe(id), docs = Q.documentosDe(id);
    var actions = (canEdit ? UI.btn("Editar ficha", { href: "#/trabajadores/" + id + "/editar", icon: "edit", id: "btn-editar-ficha" }) +
        UI.btn("Cambiar estado", { icon: "refresh", id: "btn-cambiar-estado-trabajador", attrs: ' data-action="worker-state" data-id="' + id + '"' }) +
        UI.btn("Asignar empresa", { icon: "building", id: "btn-asignar-empresa", attrs: ' data-action="worker-company" data-id="' + id + '"' }) : "") +
      (HR.can("contratos", "editar") && e && e.estado === "Activa" ? UI.btn("Nuevo contrato", { href: nav().build("/contratos/nuevo", { trabajador: id }), kind: "primary", icon: "file-plus", id: "btn-nuevo-contrato-trabajador" }) : "");

    var head = UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / <a href="#/trabajadores">Trabajadores</a> / ' + esc(Q.nombreCorto(t)), title: "Ficha del trabajador", actions: actions }) +
      '<section class="card" data-testid="ficha-trabajador" data-id="' + id + '" data-rut="' + esc(t.rut) + '"><div class="cover"></div><div class="profile-head with-cover">' + UI.avatar(Q.nombre(t), "xl", t.id) +
        '<div style="min-width:0"><h2 data-testid="trabajador-nombre">' + esc(Q.nombre(t)) + '</h2><div style="color:var(--text-2);font-weight:500">' + esc(t.cargo) + " · " + (e ? '<a href="#/empresas/' + e.id + '" data-testid="trabajador-empresa">' + esc(e.razon_social) + "</a>" : "Sin empresa") + "</div>" +
        '<div class="profile-meta"><span class="mono" data-testid="trabajador-rut">' + esc(t.rut) + "</span><span>" + I("calendar", "ico-xs") + "Ingreso " + U.date(t.fecha_ingreso) + " · " + U.seniority(t.fecha_ingreso) + "</span><span>" + I("phone", "ico-xs") + esc(t.telefono) + "</span></div></div>" +
        '<div class="spacer"></div>' + UI.statusBadge(t.estado_laboral, "trabajador-estado") + "</div>" +
      UI.tabs([["personal", "Datos personales", "user"], ["laboral", "Información laboral", "briefcase"], ["contratos", "Contratos", "contract", contratos.length],
        ["remuneraciones", "Remuneraciones", "wallet", liqs.length], ["historial", "Historial", "history"], ["documentos", "Documentación", "folder", docs.length]], tab,
        function (k) { return nav().build("/trabajadores/" + id, { tab: k }); }) + "</section>";

    var notice = "";
    if (!actual && t.estado_laboral !== "Inactivo") {
      notice = '<div class="alert tone-violet" style="margin-top:20px" data-testid="aviso-sin-contrato">' + I("info", "ico-sm") + '<div style="flex:1">Este trabajador aún no tiene un contrato vigente.</div>' +
        (HR.can("contratos", "editar") && e && e.estado === "Activa" ? UI.btn("Crear contrato", { href: nav().build("/contratos/nuevo", { trabajador: id }), sm: true, kind: "primary", icon: "file-plus", id: "btn-crear-contrato-aviso" }) : "") + "</div>";
    }
    var body;
    if (tab === "personal") {
      body = UI.card("Información personal", UI.dl([["RUT", '<span class="mono">' + esc(t.rut) + "</span>", "dato-rut"], ["Nombres", esc(t.nombres), "dato-nombres"], ["Apellido paterno", esc(t.apellido_paterno)], ["Apellido materno", esc(t.apellido_materno)],
        ["Fecha de nacimiento", U.date(t.fecha_nacimiento) + (t.fecha_nacimiento ? ' <span class="muted">(' + U.age(t.fecha_nacimiento) + " años)</span>" : "")], ["Nacionalidad", esc(t.nacionalidad)], ["Estado civil", esc(t.estado_civil)],
        ["Dirección", esc(t.direccion)], ["Comuna", esc(t.comuna)], ["Región", esc(t.region)], ["Teléfono", esc(t.telefono)], ["Correo electrónico personal", esc(t.email_personal)]]), { testid: "panel-datos-personales" });
    } else if (tab === "laboral") {
      var jefe = Q.jefatura(t), equipo = Q.equipo(id);
      body = '<div class="grid g-2">' +
        UI.card("Información laboral", UI.dl([["Empresa", e ? '<a href="#/empresas/' + e.id + '">' + esc(e.razon_social) + "</a>" : "—"], ["Cargo", esc(t.cargo), "dato-cargo"], ["Área", esc(t.area)], ["Departamento", esc(t.departamento)],
          ["Centro de costo", esc(t.centro_costo)], ["Jefatura directa", jefe ? '<a href="#/trabajadores/' + jefe.id + '">' + esc(Q.nombre(jefe)) + "</a>" : "—"], ["Fecha de ingreso", U.date(t.fecha_ingreso)], ["Antigüedad", U.seniority(t.fecha_ingreso)],
          ["Tipo de jornada", esc(t.tipo_jornada)], ["Horas semanales", esc(t.horas_semanales)], ["Modalidad de trabajo", esc(t.modalidad)], ["Estado laboral", UI.badge(t.estado_laboral)]]), { testid: "panel-info-laboral" }) +
        '<div class="stack">' +
        UI.card("Información previsional", UI.dl([["AFP", esc(t.afp)], ["Sistema de salud", esc(t.salud)], ["Plan de salud", t.salud === "Isapre" && t.plan_salud_uf ? esc(String(t.plan_salud_uf).replace(".", ",")) + " UF mensuales" : "No aplica"]]), { testid: "panel-previsional" }) +
        UI.card("Información remuneracional", UI.dl([["Sueldo base", U.clp(t.sueldo_base)], ["Tipo de remuneración", esc(t.tipo_remuneracion)], ["Banco", esc(t.banco)], ["Tipo de cuenta", esc(t.tipo_cuenta)], ["N.º de cuenta", '<span class="mono">' + esc(t.numero_cuenta) + "</span>"]]), { testid: "panel-remuneracional" }) +
        (equipo.length ? UI.card("Equipo a cargo (" + equipo.length + ")", '<div class="stack" style="gap:10px">' + equipo.map(function (x) { return UI.person(x, { href: "#/trabajadores/" + x.id, size: "sm", sub: esc(x.cargo) }); }).join("") + "</div>") : "") +
        "</div></div>";
    } else if (tab === "contratos") {
      var crow = contratos.map(function (c) {
        return '<tr data-testid="fila-contrato-trabajador" data-id="' + c.id + '"><td><a class="mono" href="#/contratos/' + c.id + '">' + c.id + "</a></td><td>" + esc(Q.empresaCorta(c.empresa_id)) + "</td><td>" + esc(c.tipo) + "</td><td>" + esc(c.cargo) +
          "</td><td>" + U.date(c.fecha_inicio) + "</td><td>" + (c.fecha_termino ? U.date(c.fecha_termino) : "Indefinido") + '</td><td class="num">' + U.clp(c.sueldo) + '</td><td class="num">' + Q.anexosDe(c.id).length + "</td><td>" + UI.statusBadge(Q.estadoContrato(c)) + "</td></tr>";
      });
      body = UI.card("Historial contractual", UI.simpleTable(["N.º", "Empresa", "Tipo", "Cargo", "Inicio", "Término", ["Sueldo", "num"], ["Anexos", "num"], "Estado"], crow, { testid: "tabla-contratos-trabajador", empty: "El trabajador no tiene contratos registrados." }),
        { raw: true, sub: "Contratos actuales y anteriores", actions: HR.can("contratos", "editar") && e && e.estado === "Activa" ? UI.btn("Nuevo contrato", { href: nav().build("/contratos/nuevo", { trabajador: id }), sm: true, kind: "primary", icon: "file-plus" }) : "" });
    } else if (tab === "remuneraciones") {
      var lrow = liqs.map(function (l) {
        var r = HR.calc(l);
        return '<tr data-testid="fila-liquidacion-trabajador"><td><a class="mono" href="#/remuneraciones/' + l.id + '">' + l.id + "</a></td><td>" + U.period(l.periodo) + "</td><td>" + esc(Q.empresaCorta(l.empresa_id)) + '</td><td class="num">' + U.clp(r.total_haberes) + '</td><td class="num">' + U.clp(r.total_descuentos) +
          '</td><td class="num"><strong>' + U.clp(r.liquido) + "</strong></td><td>" + UI.statusBadge(l.estado) + "</td></tr>";
      });
      body = UI.card("Liquidaciones de sueldo", UI.simpleTable(["N.º", "Periodo", "Empresa", ["Haberes", "num"], ["Descuentos", "num"], ["Líquido", "num"], "Estado"], lrow, { testid: "tabla-liquidaciones-trabajador", empty: "Sin liquidaciones registradas." }),
        { raw: true, actions: HR.can("remuneraciones", "editar") && actual ? UI.btn("Registrar liquidación", { href: nav().build("/remuneraciones/nueva", { trabajador: id }), sm: true, kind: "primary", icon: "wallet" }) : "" });
    } else if (tab === "historial") {
      body = UI.card("Historial del trabajador", timeline(t), { testid: "panel-historial" });
    } else {
      var drow = docs.map(function (d) {
        return '<tr data-testid="fila-documento" data-id="' + d.id + '"><td><div class="row">' + I("clip", "ico-sm") + "<strong>" + esc(d.nombre) + "</strong></div></td><td>" + esc(d.tipo) + "</td><td>" + U.date(d.fecha) + "</td><td>" + UI.statusBadge(d.estado) + '</td><td class="muted">' + esc(d.observacion || "") + '</td><td class="actions">' +
          (canEdit ? '<button type="button" class="btn btn-ghost btn-sm" data-action="doc-toggle" data-id="' + d.id + '" data-testid="btn-estado-documento">' + (d.estado === "Recibido" ? "Marcar pendiente" : "Marcar recibido") + "</button>" : "") + "</td></tr>";
      });
      var gen = [];
      contratos.forEach(function (c) { gen.push('<tr><td><a href="#/contratos/' + c.id + '">Contrato de trabajo ' + c.id + "</a></td><td>Contractual</td><td>" + U.date(c.fecha_inicio) + "</td><td>" + UI.badge(Q.estadoContrato(c)) + "</td></tr>");
        Q.anexosDe(c.id).forEach(function (a) { gen.push('<tr><td><a href="#/contratos/' + c.id + '">Anexo ' + a.id + " · " + esc(a.tipo) + "</a></td><td>Contractual</td><td>" + U.date(a.fecha_emision) + "</td><td>" + UI.badge(a.estado) + "</td></tr>"); }); });
      liqs.forEach(function (l) { gen.push('<tr><td><a href="#/remuneraciones/' + l.id + '">Liquidación ' + U.period(l.periodo) + "</a></td><td>Remuneraciones</td><td>" + U.date(l.fecha_pago || U.lastDayOfMonth(l.periodo)) + "</td><td>" + UI.badge(l.estado) + "</td></tr>"); });
      body = UI.card("Documentos del trabajador", UI.simpleTable(["Documento", "Tipo", "Fecha", "Estado", "Observación", ""], drow, { testid: "tabla-documentos", empty: "No hay documentos registrados." }),
          { raw: true, sub: "Antecedentes entregados por el trabajador (solo se registra la información, no el archivo)", actions: canEdit ? UI.btn("Registrar documento", { sm: true, kind: "primary", icon: "plus", id: "btn-registrar-documento", attrs: ' data-action="doc-add" data-id="' + id + '"' }) : "" }) +
        '<div style="margin-top:20px">' + UI.card("Documentos generados en la plataforma", UI.simpleTable(["Documento", "Tipo", "Fecha", "Estado"], gen, { testid: "tabla-documentos-generados", empty: "Aún no hay documentos generados." }), { raw: true }) + "</div>";
    }
    return { html: head + notice + '<div style="margin-top:20px">' + body + "</div>", title: Q.nombreCorto(t) };
  };

  function timeline(t) {
    var ev = [];
    if (t.fecha_ingreso) ev.push([t.fecha_ingreso, "user-plus", "tone-ok", "Ingreso a " + Q.empresaCorta(t.empresa_id), t.cargo]);
    Q.contratosDe(t.id).forEach(function (c) {
      ev.push([c.fecha_inicio, "contract", "tone-info", "Inicio de contrato " + c.id, c.tipo + " · " + c.cargo + " · " + Q.empresaCorta(c.empresa_id)]);
      if (c.finalizado) ev.push([c.fecha_finalizacion, "stop", "tone-neutral", "Término de contrato " + c.id, c.causal_termino || "Contrato finalizado"]);
      Q.anexosDe(c.id).forEach(function (a) { ev.push([a.fecha_emision, "clip", "tone-violet", "Anexo " + a.id + ": " + a.tipo, a.descripcion + " (" + a.estado + ")"]); });
    });
    Q.liquidacionesDe(t.id).forEach(function (l) { if (l.estado === "Pagada") ev.push([l.fecha_pago || U.lastDayOfMonth(l.periodo), "wallet", "tone-ok", "Pago de remuneraciones " + U.period(l.periodo), "Líquido " + U.clp(HR.calc(l).liquido)]); });
    Q.audit(function (a) { return a.trabajador_id === t.id || (a.entidad === "trabajador" && a.entidad_id === t.id); }).forEach(function (a) { ev.push([a.fecha.slice(0, 10), "history", "tone-warn", a.accion, a.detalle + " · por " + a.usuario, a.fecha]); });
    ev.sort(function (a, b) { var x = a[5] || a[0], y = b[5] || b[0]; return x < y ? 1 : x > y ? -1 : 0; });
    if (!ev.length) return UI.empty("Sin eventos registrados.", "history");
    return '<ul class="timeline" data-testid="historial-trabajador">' + ev.map(function (x) {
      return '<li data-testid="evento-historial"><span class="tl-ico ' + x[2] + '">' + I(x[1], "ico-sm") + '</span><div class="tl-body"><div class="t">' + esc(x[3]) + '</div><div class="s">' + U.date(x[0]) + " · " + esc(x[4]) + "</div></div></li>";
    }).join("") + "</ul>";
  }

  // ---- acciones de la ficha
  A["worker-state"] = function (el) {
    var t = Q.trabajador(el.getAttribute("data-id")), vig = Q.contratosDe(t.id).filter(function (c) { return !c.finalizado; });
    UI.modal({ title: "Cambiar estado laboral", icon: "refresh", confirmText: "Guardar estado", wide: true,
      body: "<p style=\"margin-top:0\">" + esc(Q.nombre(t)) + " · estado actual: " + UI.badge(t.estado_laboral) + '</p><div class="form-grid" style="margin-top:0">' +
        UI.fieldHtml({ name: "nuevo_estado", label: "Nuevo estado", type: "select", options: CAT.estadosLaborales, value: t.estado_laboral, empty: false, required: true }) +
        UI.fieldHtml({ name: "fecha_estado", label: "Fecha efectiva", type: "date", value: U.today(), required: true }) +
        UI.fieldHtml({ name: "obs_estado", label: "Observación", type: "textarea", span: "all" }) + "</div>" +
        (vig.length ? '<div id="bloque-finalizar" hidden style="margin-top:14px"><div class="alert tone-warn">' + I("alert", "ico-sm") + "<div>Tiene " + U.plural(vig.length, "contrato vigente", "contratos vigentes") + ". Al pasar a <strong>Inactivo</strong> se finalizarán con la fecha efectiva.</div></div>" +
          '<div class="form-grid">' + UI.fieldHtml({ name: "causal_estado", label: "Causal de término", type: "select", options: CAT.causales, value: CAT.causales[1], empty: false, span: "all" }) + "</div></div>" : ""),
      onOpen: function (m) { var s = m.querySelector("#campo-nuevo_estado"), b = m.querySelector("#bloque-finalizar"); function upd() { if (b) b.hidden = s.value !== "Inactivo"; } s.addEventListener("change", upd); upd(); },
      onConfirm: function (m) {
        var v = { estado: m.querySelector("#campo-nuevo_estado").value, fecha: m.querySelector("#campo-fecha_estado").value, obs: m.querySelector("#campo-obs_estado").value.trim(), causal: m.querySelector("#campo-causal_estado") ? m.querySelector("#campo-causal_estado").value : null };
        if (!U.isIso(v.fecha)) { UI.toast("Indica una fecha válida.", "error"); return false; }
        return v;
      }
    }).then(function (v) {
      if (!v || v.estado === t.estado_laboral) return;
      var antes = t.estado_laboral;
      db.update("trabajadores", t.id, { estado_laboral: v.estado });
      if (v.estado === "Inactivo") vig.forEach(function (c) {
        db.update("contratos", c.id, { finalizado: true, fecha_finalizacion: v.fecha, causal_termino: v.causal });
        HR.log({ entidad: "contrato", entidad_id: c.id, trabajador_id: t.id, empresa_id: c.empresa_id, accion: "Contrato finalizado", detalle: c.id + " · " + v.causal });
      });
      HR.log({ entidad: "trabajador", entidad_id: t.id, trabajador_id: t.id, empresa_id: t.empresa_id, accion: "Cambio de estado laboral", detalle: antes + " → " + v.estado + " desde el " + U.date(v.fecha) + (v.obs ? " · " + v.obs : "") });
      UI.toast("Estado laboral actualizado a " + v.estado + "."); nav().refresh();
    });
  };
  A["worker-company"] = function (el) {
    var t = Q.trabajador(el.getAttribute("data-id")), vig = Q.contratoActual(t.id);
    if (vig) {
      UI.modal({ title: "No es posible reasignar la empresa", icon: "alert", tone: "warn", hideCancel: true, confirmText: "Entendido",
        body: "<p>" + esc(Q.nombre(t)) + " tiene el contrato vigente <strong>" + vig.id + "</strong> con " + esc(Q.empresaNombre(vig.empresa_id)) + ".</p><p>Finaliza ese contrato (o cambia el estado del trabajador a Inactivo) antes de asignarlo a otra empresa.</p>" });
      return;
    }
    var opts = S.companies().filter(function (e) { return e.estado === "Activa" && e.id !== t.empresa_id; }).map(function (e) { return [e.id, e.razon_social + " (" + e.rut + ")"]; });
    UI.modal({ title: "Asignar empresa", icon: "building", confirmText: "Asignar empresa",
      body: "<p style=\"margin-top:0\">Empresa actual: <strong>" + esc(Q.empresaNombre(t.empresa_id)) + "</strong></p>" + UI.fieldHtml({ name: "empresa_destino", label: "Nueva empresa", type: "select", options: opts, required: true }) +
        '<p class="help" style="margin-top:10px">La jefatura directa se reinicia. Después podrás crear su contrato en la nueva empresa.</p>',
      onConfirm: function (m) { var v = m.querySelector("#campo-empresa_destino").value; if (!v) { UI.toast("Selecciona una empresa.", "error"); return false; } return v; }
    }).then(function (dest) {
      if (!dest) return;
      var antes = t.empresa_id;
      db.update("trabajadores", t.id, { empresa_id: dest, jefatura_id: null, estado_laboral: t.estado_laboral === "Inactivo" ? "En incorporación" : t.estado_laboral });
      HR.log({ entidad: "trabajador", entidad_id: t.id, trabajador_id: t.id, empresa_id: dest, accion: "Empresa asignada", detalle: Q.empresaCorta(antes) + " → " + Q.empresaCorta(dest) });
      UI.toast("Trabajador asignado a " + Q.empresaNombre(dest) + ".");
      if (!S.inScope(dest)) S.setCompany(dest);
      nav().go("#/trabajadores/" + t.id + "?tab=laboral");
    });
  };
  A["doc-add"] = function (el) {
    var t = Q.trabajador(el.getAttribute("data-id"));
    UI.modal({ title: "Registrar documento", icon: "folder", confirmText: "Registrar", wide: true,
      body: '<div class="form-grid" style="margin-top:0">' + UI.fieldHtml({ name: "doc_nombre", label: "Nombre del documento", required: true, span: "all", placeholder: "Ej.: Certificado de afiliación a Isapre" }) +
        UI.fieldHtml({ name: "doc_tipo", label: "Tipo", type: "select", options: CAT.tiposDocumento, required: true, empty: false }) + UI.fieldHtml({ name: "doc_fecha", label: "Fecha", type: "date", value: U.today(), required: true }) +
        UI.fieldHtml({ name: "doc_estado", label: "Estado", type: "select", options: CAT.estadosDocumento, empty: false }) + UI.fieldHtml({ name: "doc_obs", label: "Observación", span: "all" }) + "</div>",
      onConfirm: function (m) {
        var v = { nombre: m.querySelector("#campo-doc_nombre").value.trim(), tipo: m.querySelector("#campo-doc_tipo").value, fecha: m.querySelector("#campo-doc_fecha").value, estado: m.querySelector("#campo-doc_estado").value, observacion: m.querySelector("#campo-doc_obs").value.trim() };
        if (!v.nombre || !U.isIso(v.fecha)) { UI.toast("Completa el nombre y la fecha.", "error"); return false; }
        return v;
      }
    }).then(function (v) {
      if (!v) return;
      v.trabajador_id = t.id; var d = db.insert("documentos", v);
      HR.log({ entidad: "documento", entidad_id: d.id, trabajador_id: t.id, empresa_id: t.empresa_id, accion: "Documento registrado", detalle: d.nombre + " (" + d.estado + ")" });
      UI.toast("Documento registrado."); nav().refresh();
    });
  };
  A["doc-toggle"] = function (el) {
    var d = db.get("documentos", el.getAttribute("data-id")), t = Q.trabajador(d.trabajador_id), nuevo = d.estado === "Recibido" ? "Pendiente" : "Recibido";
    db.update("documentos", d.id, { estado: nuevo });
    HR.log({ entidad: "documento", entidad_id: d.id, trabajador_id: d.trabajador_id, empresa_id: t && t.empresa_id, accion: "Documento " + nuevo.toLowerCase(), detalle: d.nombre });
    UI.toast("Documento marcado como " + nuevo.toLowerCase() + "."); nav().refresh();
  };

  // =====================================================================
  // Formulario (agregar / editar)
  // =====================================================================
  V.trabajadorForm = function (id) {
    var t = id ? Q.trabajador(id) : null;
    if (id && (!t || !S.inScope(t.empresa_id))) return V.notFound();
    var empresas = S.companies().filter(function (e) { return e.estado === "Activa" || (t && e.id === t.empresa_id); });
    var empresaInicial = t ? t.empresa_id : nav().route.params.get("empresa") || S.companyId() || "";
    if (!t && empresaInicial && !empresas.some(function (e) { return e.id === empresaInicial; })) empresaInicial = "";
    var values = t ? U.clone(t) : { empresa_id: empresaInicial, nacionalidad: "Chilena", tipo_jornada: "Completa", horas_semanales: 42, modalidad: "Presencial", estado_laboral: "En incorporación", fecha_ingreso: U.today(), salud: "Fonasa", tipo_remuneracion: "Fija", region: (Q.empresa(empresaInicial) || {}).region || "" };
    function jefOpts(eid) { return db.all("trabajadores").filter(function (x) { return x.empresa_id === eid && Q.activo(x) && (!t || x.id !== t.id); }).map(function (x) { return [x.id, Q.nombre(x) + " · " + x.cargo]; }); }
    var all = db.all("trabajadores");
    var sections = [
      { title: "Información personal", icon: "user", fields: [
        { name: "rut", label: "RUT", type: "rut", required: true, placeholder: "12.345.678-5", readonly: !!t, help: t ? "El RUT no se puede modificar." : "" },
        { name: "nombres", label: "Nombres", required: true }, { name: "apellido_paterno", label: "Apellido paterno", required: true }, { name: "apellido_materno", label: "Apellido materno", required: true },
        { name: "fecha_nacimiento", label: "Fecha de nacimiento", type: "date", required: true }, { name: "nacionalidad", label: "Nacionalidad", type: "select", options: CAT.nacionalidades, required: true },
        { name: "estado_civil", label: "Estado civil", type: "select", options: CAT.estadosCiviles, required: true }, { name: "direccion", label: "Dirección", required: true, span: 2 },
        { name: "comuna", label: "Comuna", required: true }, { name: "region", label: "Región", type: "select", options: CAT.regiones, required: true },
        { name: "telefono", label: "Teléfono", type: "tel", placeholder: "+56 9 1234 5678" }, { name: "email_personal", label: "Correo electrónico personal", type: "email" }
      ] },
      { title: "Información laboral", icon: "briefcase", fields: [
        { name: "empresa_id", label: "Empresa", type: "select", required: true, options: empresas.map(function (e) { return [e.id, e.razon_social]; }), readonly: !!t, help: t ? "Para cambiarla usa «Asignar empresa» en la ficha." : "" },
        { name: "cargo", label: "Cargo", required: true, attrs: ' list="lista-cargos"' }, { name: "area", label: "Área", required: true, attrs: ' list="lista-areas"' },
        { name: "departamento", label: "Departamento", required: true, attrs: ' list="lista-departamentos"' }, { name: "centro_costo", label: "Centro de costo", attrs: ' list="lista-cc"', placeholder: "CC-100" },
        { name: "jefatura_id", label: "Jefatura directa", type: "select", options: jefOpts(values.empresa_id), empty: "Sin jefatura" },
        { name: "fecha_ingreso", label: "Fecha de ingreso", type: "date", required: true }, { name: "tipo_jornada", label: "Tipo de jornada", type: "select", options: CAT.jornadas, required: true },
        { name: "horas_semanales", label: "Horas semanales", type: "number", required: true, min: 1, max: 45 }, { name: "modalidad", label: "Modalidad de trabajo", type: "select", options: CAT.modalidades, required: true },
        { name: "estado_laboral", label: "Estado laboral", type: "select", options: CAT.estadosLaborales, required: true, empty: false, help: t ? "" : "Pasa a «Activo» automáticamente al crear su contrato." }
      ] },
      { title: "Información previsional", icon: "shield", fields: [
        { name: "afp", label: "AFP", type: "select", options: CAT.afps, required: true }, { name: "salud", label: "Sistema de salud", type: "select", options: CAT.salud, required: true, empty: false },
        { name: "plan_salud_uf", label: "Plan de salud (UF mensuales)", type: "number", min: 0, step: 0.01, help: "Solo para Isapre.", hidden: values.salud !== "Isapre" }
      ] },
      { title: "Información remuneracional", icon: "wallet", desc: "Los datos bancarios son ficticios.", fields: [
        { name: "sueldo_base", label: "Sueldo base ($)", type: "money", required: true, min: 1 }, { name: "tipo_remuneracion", label: "Tipo de remuneración", type: "select", options: CAT.tiposRemuneracion, required: true, empty: false },
        { name: "banco", label: "Banco", type: "select", options: CAT.bancos, required: true }, { name: "tipo_cuenta", label: "Tipo de cuenta", type: "select", options: CAT.tiposCuenta, required: true },
        { name: "numero_cuenta", label: "N.º de cuenta", required: true, placeholder: "00-1234567" }
      ] }
    ];
    function datalist(id, key) { return '<datalist id="' + id + '">' + Q.distinct(all, key).map(function (v) { return '<option value="' + esc(v) + '">'; }).join("") + "</datalist>"; }
    var html = UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / <a href="#/trabajadores">Trabajadores</a> / ' + (t ? esc(Q.nombreCorto(t)) + " / Editar ficha" : "Agregar trabajador"),
      title: t ? "Editar ficha" : "Incorporar trabajador", sub: t ? esc(Q.nombre(t)) : "Completa la ficha personal, laboral, previsional y remuneracional." }) +
      (!empresas.length ? '<div class="alert tone-warn">' + I("alert", "ico-sm") + "<span>No hay empresas activas disponibles. Registra o activa una empresa primero.</span></div>" :
        UI.form({ id: "form-trabajador", sections: sections, values: values, submitLabel: t ? "Guardar cambios" : "Incorporar trabajador", cancelHref: t ? "#/trabajadores/" + id : "#/trabajadores" })) +
      datalist("lista-cargos", "cargo") + datalist("lista-areas", "area") + datalist("lista-departamentos", "departamento") + datalist("lista-cc", "centro_costo");
    return {
      html: html, title: t ? "Editar ficha" : "Agregar trabajador",
      after: function (root) {
        var form = root.querySelector("#form-trabajador"); if (!form) return;
        var salud = form.querySelector("#campo-salud"), plan = form.querySelector('[data-field="plan_salud_uf"]');
        salud.addEventListener("change", function () { plan.hidden = salud.value !== "Isapre"; sections[2].fields[2].hidden = plan.hidden; });
        var emp = form.querySelector("#campo-empresa_id");
        if (!t) emp.addEventListener("change", function () {
          form.querySelector("#campo-jefatura_id").innerHTML = UI.options(jefOpts(emp.value), "", "Sin jefatura");
          var e = Q.empresa(emp.value); if (e && !form.querySelector("#campo-region").value) form.querySelector("#campo-region").value = e.region;
        });
        form.addEventListener("submit", function (ev) {
          ev.preventDefault();
          var v = UI.readForm(form), err = UI.validate(sections, v);
          if (!t && !err.rut && all.some(function (x) { return U.rutClean(x.rut) === U.rutClean(v.rut); })) err.rut = "Ya existe un trabajador con este RUT. Búscalo y usa «Asignar empresa» si cambia de empleador.";
          if (v.salud === "Isapre" && !v.plan_salud_uf) err.plan_salud_uf = "Indica el valor del plan en UF.";
          if (v.fecha_nacimiento && U.age(v.fecha_nacimiento) < 15) err.fecha_nacimiento = "El trabajador debe tener al menos 15 años.";
          UI.showErrors(form, err);
          if (Object.keys(err).length) return UI.toast("Revisa los campos marcados.", "error");
          if (v.salud !== "Isapre") v.plan_salud_uf = null;
          v.jefatura_id = v.jefatura_id || null;
          if (t) {
            var cambios = ["cargo", "area", "departamento", "sueldo_base", "estado_laboral", "tipo_jornada", "horas_semanales", "afp", "salud", "banco"].filter(function (k) { return v[k] !== undefined && String(v[k]) !== String(t[k]); });
            db.update("trabajadores", id, v);
            HR.log({ entidad: "trabajador", entidad_id: id, trabajador_id: id, empresa_id: t.empresa_id, accion: "Ficha actualizada", detalle: cambios.length ? "Campos modificados: " + cambios.join(", ") : "Datos de la ficha actualizados" });
            UI.toast("Ficha actualizada."); nav().go("#/trabajadores/" + id);
          } else {
            var n = db.insert("trabajadores", v);
            HR.log({ entidad: "trabajador", entidad_id: n.id, trabajador_id: n.id, empresa_id: n.empresa_id, accion: "Trabajador incorporado", detalle: Q.nombre(n) + " · " + n.cargo + " · " + Q.empresaCorta(n.empresa_id) });
            UI.toast("Trabajador incorporado. Ahora puedes crear su contrato.");
            if (!S.inScope(n.empresa_id)) S.setCompany(n.empresa_id);
            nav().go("#/trabajadores/" + n.id);
          }
        });
      }
    };
  };
})();
