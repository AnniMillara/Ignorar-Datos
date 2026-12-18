/* Nexo RR. HH. · módulo de Contratos y anexos. */
(function () {
  "use strict";
  var HR = window.HR, U = HR.u, UI = HR.ui, I = UI.icon, esc = U.esc, Q = HR.q, S = HR.session, db = HR.db, CAT = HR.CAT;
  var V = HR.views, A = HR.actions;
  function nav() { return HR.nav; }

  function terminoTxt(c) {
    if (!c.fecha_termino) return '<span class="muted">Indefinido</span>';
    var d = Q.diasTermino(c), est = Q.estadoContrato(c), extra = "";
    if (est === "Por vencer") extra = '<div class="muted" style="font-size:12px">en ' + U.plural(d, "día", "días") + "</div>";
    if (est === "Vencido") extra = '<div style="font-size:12px;color:var(--bad)">hace ' + U.plural(-d, "día", "días") + "</div>";
    return U.date(c.fecha_termino) + extra;
  }

  // Columnas de Excel = registro consolidado completo (misma estructura que la vista consolidada y el JSON)
  HR.contractExportCols = function (reg) {
    reg = reg || Q.registroContrato;
    return HR.camposContrato().map(function (f) {
      return { label: f[1], type: f[2] || "text", width: Math.max(12, Math.min(f[1].length + 2, 34)), get: function (c) { return reg(c)[f[0]]; } };
    }).concat([{ label: "Observaciones", get: function (c) { return c.observaciones; }, width: 30 }]);
  };

  // =====================================================================
  // Listado de contratos
  // =====================================================================
  // Listado general: todos los contratos de todas las empresas en una sola pantalla.
  // El filtro por empresa es opcional; la empresa elegida arriba solo acota si el usuario la selecciona.
  V.contratos = function () {
    var p = nav().route.params, vista = p.get("vista") === "consolidada" ? "consolidada" : "resumen";
    var rows = Q.scoped(db.all("contratos")), all = !S.companyId(), canEdit = HR.can("contratos", "editar");
    var cache = {};
    function reg(c) { return cache[c.id] || (cache[c.id] = Q.registroContrato(c)); }
    function rutDe(c) { var t = Q.trabajador(c.trabajador_id); return t ? t.rut : ""; }
    var filters = [];
    if (all) filters.push({ name: "empresa", label: "Empresa", wide: true, all: "Todas", options: S.companies().map(function (e) { return [e.id, e.nombre_fantasia]; }), test: function (c, v) { return c.empresa_id === v; } });
    filters.push({ name: "trabajador", type: "hidden", label: "Trabajador", chip: function (v) { return Q.nombreId(v); }, test: function (c, v) { return c.trabajador_id === v; } });
    filters.push({ name: "rut", type: "text", label: "RUT trabajador", placeholder: "12.345.678-5", chip: function (v) { return v; },
      test: function (c, v) { var q = U.rutClean(v); return !!q && U.rutClean(rutDe(c)).indexOf(q) >= 0; } });
    filters.push({ name: "tipo", label: "Tipo de contrato", options: CAT.tiposContrato, test: function (c, v) { return c.tipo === v; } });
    filters.push({ name: "estado", label: "Estado", options: CAT.estadosContrato, test: function (c, v) { return Q.estadoContrato(c) === v; } });
    filters.push({ name: "vence", label: "Término", all: "Cualquier fecha", options: [["30", "Próximos 30 días"], ["60", "Próximos 60 días"], ["90", "Próximos 90 días"], ["mes", "Este mes"]],
      test: function (c, v) { if (c.finalizado || !c.fecha_termino) return false; var d = Q.diasTermino(c); if (v === "mes") return c.fecha_termino.slice(0, 7) === U.currentPeriod(); return d >= 0 && d <= +v; } });
    filters.push({ name: "vence_desde", type: "date", label: "Vence desde", test: function (c, v) { return !!c.fecha_termino && c.fecha_termino >= v; } });
    filters.push({ name: "vence_hasta", type: "date", label: "Vence hasta", test: function (c, v) { return !!c.fecha_termino && c.fecha_termino <= v; } });
    var cols = [
      { key: "id", label: "N.º", sort: true, cls: "nowrap", render: function (c) { return '<a class="mono" href="#/contratos/' + c.id + '" data-testid="link-contrato">' + c.id + "</a>"; } },
      { key: "trabajador", label: "Trabajador", sort: function (c) { var t = Q.trabajador(c.trabajador_id); return t ? t.apellido_paterno + " " + t.nombres : ""; }, render: function (c) { var t = Q.trabajador(c.trabajador_id); return t ? UI.person(t, { href: "#/trabajadores/" + t.id, size: "sm" }) : "—"; } }
    ];
    if (all) cols.push({ key: "empresa", label: "Empresa", sort: function (c) { return Q.empresaCorta(c.empresa_id); }, render: function (c) { return esc(Q.empresaCorta(c.empresa_id)); } });
    cols = cols.concat([
      { key: "tipo", label: "Tipo", sort: true, render: function (c) { return esc(c.tipo); } },
      { key: "cargo", label: "Cargo", sort: true, render: function (c) { return esc(c.cargo) + '<div class="muted" style="font-size:12px">' + esc(c.area) + "</div>"; } },
      { key: "fecha_inicio", label: "Inicio", sort: true, cls: "nowrap", render: function (c) { return U.date(c.fecha_inicio); } },
      { key: "fecha_termino", label: "Término", sort: function (c) { return c.fecha_termino || "9999"; }, cls: "nowrap", render: terminoTxt },
      { key: "sueldo", label: "Sueldo pactado", sort: true, cls: "num", render: function (c) { return U.clp(c.sueldo); } },
      { key: "estado", label: "Estado", sort: function (c) { return CAT.estadosContrato.indexOf(Q.estadoContrato(c)); }, render: function (c) { return UI.statusBadge(Q.estadoContrato(c)); } },
      { key: "acciones", label: "", cls: "actions", render: function (c) {
        return UI.btn("Ver", { href: "#/contratos/" + c.id, sm: true, kind: "ghost", icon: "eye", testid: "btn-ver-contrato" }) + (canEdit && !c.finalizado ? UI.btn("Editar", { href: "#/contratos/" + c.id + "/editar", sm: true, kind: "ghost", icon: "edit", testid: "btn-editar-contrato" }) : "");
      } }
    ]);
    if (vista === "consolidada") {
      function f(key, label, type, o) {
        return Object.assign({ key: key, label: label, sort: function (c) { return reg(c)[key]; }, cls: type === "money" || type === "int" ? "num" : "",
          render: function (c) { var v = reg(c)[key]; if (v == null || v === "") return '<span class="muted">—</span>'; return type === "money" ? U.clp(v) : type === "date" ? U.date(v) : esc(v); } }, o || {});
      }
      cols = [
        f("contrato_id", "N.º", "", { render: function (c) { return '<a class="mono" href="#/contratos/' + c.id + '" data-testid="link-contrato">' + c.id + "</a>"; } }),
        f("estado_contrato", "Estado", "", { render: function (c) { return UI.statusBadge(reg(c).estado_contrato); } }),
        f("nombre_trabajador", "Trabajador", "", { render: function (c) { return '<a href="#/trabajadores/' + c.trabajador_id + '">' + esc(reg(c).nombre_trabajador) + "</a>"; } }),
        f("rut_trabajador", "RUT trabajador"), f("estado_laboral", "Estado laboral"),
        f("razon_social", "Empresa", "", { render: function (c) { return '<a href="#/empresas/' + c.empresa_id + '">' + esc(reg(c).razon_social) + "</a>"; } }),
        f("rut_empresa", "RUT empresa"), f("tipo_contrato", "Tipo"), f("cargo_contrato", "Cargo"), f("area_contrato", "Área"),
        f("fecha_inicio", "Inicio", "date"), f("fecha_termino", "Término", "date"), f("dias_para_termino", "Días al término", "int"),
        f("jornada", "Jornada"), f("horas_semanales", "Horas", "int"), f("sueldo_pactado", "Sueldo pactado", "money"),
        f("anexos_total", "Anexos", "int"), f("ultima_liquidacion_periodo", "Último periodo"), f("ultima_liquidacion_liquido", "Último líquido", "money"),
        f("es_contrato_actual", "Actual")
      ];
      if (!HR.can("remuneraciones")) cols = cols.filter(function (x) { return !/^ultima_liquidacion/.test(x.key); });
    }
    var toggle = '<div class="seg-toggle" role="tablist" data-testid="vista-contratos">' +
      '<a href="' + nav().hrefWith({ vista: null, por_pagina: null, pagina: null }) + '" class="' + (vista === "resumen" ? "on" : "") + '" id="vista-resumen" data-testid="vista-resumen" aria-selected="' + (vista === "resumen") + '">' + I("menu", "ico-sm") + "Vista resumida</a>" +
      '<a href="' + nav().hrefWith({ vista: "consolidada", por_pagina: null, pagina: null }) + '" class="' + (vista === "consolidada" ? "on" : "") + '" id="vista-consolidada" data-testid="vista-consolidada" aria-selected="' + (vista === "consolidada") + '">' + I("layers", "ico-sm") + "Vista consolidada</a></div>";
    var html = UI.pageHead({
      crumbs: '<a href="#/inicio">Inicio</a> / Contratos', title: "Contratos",
      sub: "Listado general de los contratos de todas las empresas. El estado se calcula según las fechas: «Por vencer» indica término dentro de los próximos 30 días.",
      actions: toggle + UI.btn("Ver anexos", { href: "#/anexos", icon: "clip", id: "btn-ver-anexos" }) + (canEdit ? UI.btn("Nuevo contrato", { href: "#/contratos/nuevo", kind: "primary", icon: "file-plus", id: "btn-nuevo-contrato" }) : "")
    }) + UI.list({
      id: "contratos", rowName: "contrato", rows: rows, params: p, unit: ["contrato", "contratos"],
      search: { placeholder: "Buscar por trabajador, RUT, N.º de contrato o cargo", fn: function (c) { return c.id + " " + Q.nombreId(c.trabajador_id) + " " + c.cargo + " " + Q.empresaCorta(c.empresa_id); }, rut: rutDe },
      filters: filters, defaultSort: "fecha_inicio", defaultDir: "desc", columns: cols, perPage: vista === "consolidada" ? "todos" : 10,
      rowAttrs: function (c) {
        var t = Q.trabajador(c.trabajador_id) || {}, e = Q.empresa(c.empresa_id) || {};
        return 'data-estado="' + esc(Q.estadoContrato(c)) + '" data-tipo="' + esc(c.tipo) + '" data-trabajador-id="' + esc(c.trabajador_id) + '" data-rut="' + esc(t.rut || "") +
          '" data-empresa-id="' + esc(c.empresa_id) + '" data-rut-empresa="' + esc(e.rut || "") + '" data-inicio="' + esc(c.fecha_inicio) + '" data-termino="' + esc(c.fecha_termino || "") + '"';
      },
      dataJson: reg,
      exportName: vista === "consolidada" ? "contratos_consolidado" : "contratos", exportSheet: "Contratos", exportCols: HR.contractExportCols(reg)
    }).replace('<span id="total-resultados"', '<span class="row" style="gap:8px">' + UI.btn("Descargar JSON consolidado", { sm: true, kind: "ghost", icon: "json", id: "btn-exportar-json-consolidado", attrs: ' data-action="export-contracts-json"' }) + '</span><span id="total-resultados"');
    if (vista === "consolidada") html = html.replace('class="table" id="tabla-contratos"', 'class="table dense" id="tabla-contratos"');
    return { html: html, title: "Contratos" };
  };

  A["export-contracts-json"] = function () {
    var l = UI._lists.contratos; if (!l) return;
    var out = { plataforma: "Nexo RR. HH. (datos ficticios)", generado: U.now(), empresa: S.company() ? S.company().razon_social : "Todas las empresas", total: l.rows.length, campos: HR.camposContrato().map(function (f) { return { clave: f[0], etiqueta: f[1] }; }), contratos: l.rows.map(Q.registroContrato) };
    var name = "contratos_consolidado_" + U.stamp() + ".json";
    UI.downloadText(JSON.stringify(out, null, 2), name);
    UI.toast("Archivo «" + name + "» descargado.");
  };

  // =====================================================================
  // Detalle de contrato
  // =====================================================================
  V.contrato = function (id) {
    var c = db.get("contratos", id);
    if (!c || !S.inScope(c.empresa_id)) return V.notFound();
    var t = Q.trabajador(c.trabajador_id), e = Q.empresa(c.empresa_id), est = Q.estadoContrato(c), canEdit = HR.can("contratos", "editar"), anexos = Q.anexosDe(id);
    var actions = UI.btn("Imprimir", { icon: "printer", id: "btn-imprimir", attrs: ' onclick="window.print()"' }) + (canEdit && !c.finalizado ?
      UI.btn("Editar", { href: "#/contratos/" + id + "/editar", icon: "edit", id: "btn-editar-contrato" }) +
      UI.btn("Finalizar contrato", { kind: "danger", icon: "stop", id: "btn-finalizar-contrato", attrs: ' data-action="contract-end" data-id="' + id + '"' }) +
      UI.btn("Registrar anexo", { href: nav().build("/anexos/nuevo", { contrato: id }), kind: "primary", icon: "clip", id: "btn-registrar-anexo" }) : "");
    var alert = "";
    if (est === "Por vencer") alert = '<div class="alert tone-warn" data-testid="alerta-contrato">' + I("clock", "ico-sm") + "<span>Este contrato termina en " + U.plural(Q.diasTermino(c), "día", "días") + ". Registra una prórroga (anexo), renuévalo con un nuevo contrato o finalízalo.</span></div>";
    if (est === "Vencido") alert = '<div class="alert tone-bad" data-testid="alerta-contrato">' + I("alert", "ico-sm") + "<span>La fecha de término (" + U.date(c.fecha_termino) + ") ya pasó y el contrato no ha sido finalizado ni prorrogado.</span></div>";

    var html = UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / <a href="#/contratos">Contratos</a> / ' + id, title: "Contrato " + id, sub: esc(c.tipo) + " · " + esc(Q.nombre(t)), actions: actions }) + alert +
      '<div class="grid g-2-1" style="margin-top:' + (alert ? "16" : "0") + 'px">' +
        '<div class="stack">' +
          UI.card("Condiciones del contrato", UI.dl([["N.º de contrato", '<span class="mono">' + id + "</span>", "contrato-numero"], ["Estado", UI.statusBadge(est, "contrato-estado")], ["Tipo de contrato", esc(c.tipo), "contrato-tipo"],
            ["Cargo", esc(c.cargo), "contrato-cargo"], ["Área", esc(c.area)], ["Fecha de inicio", U.date(c.fecha_inicio), "contrato-inicio"], ["Fecha de término", c.fecha_termino ? U.date(c.fecha_termino) : "Sin fecha (indefinido)", "contrato-termino"],
            ["Jornada", esc(c.jornada)], ["Horas semanales", esc(c.horas_semanales), "contrato-horas"], ["Sueldo pactado", U.clp(c.sueldo), "contrato-sueldo"],
            c.finalizado ? ["Fecha de finalización", U.date(c.fecha_finalizacion), "contrato-fecha-finalizacion"] : null, c.finalizado ? ["Causal de término", esc(c.causal_termino), "contrato-causal"] : null,
            ["Observaciones", esc(c.observaciones)]]), { testid: "detalle-contrato" }) +
          UI.card("Anexos del contrato", UI.simpleTable(["N.º", "Fecha de emisión", "Tipo de modificación", "Descripción", "Estado", ""], anexos.map(function (a) { return anexoRow(a, canEdit && !c.finalizado, false); }),
            { testid: "tabla-anexos-contrato", empty: "Este contrato no tiene anexos." }), { raw: true, actions: canEdit && !c.finalizado ? UI.btn("Registrar anexo", { href: nav().build("/anexos/nuevo", { contrato: id }), sm: true, icon: "plus" }) : "" }) +
        "</div>" +
        '<div class="stack">' +
          UI.card("Trabajador", (t ? UI.person(t, { href: "#/trabajadores/" + t.id }) : "—") + '<div style="margin-top:14px">' + UI.dlRows([["RUT", '<span class="mono" data-testid="contrato-rut-trabajador">' + esc(t ? t.rut : "") + "</span>"], ["Estado laboral", t ? UI.badge(t.estado_laboral) : "—"], ["AFP / Salud", t ? esc(t.afp + " · " + t.salud) : "—"]]) + "</div>") +
          UI.card("Empleador", '<div class="person">' + UI.coMark(e) + '<div><a class="t" href="#/empresas/' + (e && e.id) + '">' + esc(e ? e.razon_social : "—") + '</a><span class="s mono" data-testid="contrato-rut-empresa">' + esc(e ? e.rut : "") + "</span></div></div>" +
            '<div style="margin-top:14px">' + UI.dlRows([["Representante legal", esc(e ? e.representante_nombre : "")], ["Domicilio", esc(e ? e.direccion + ", " + e.comuna : "")]]) + "</div>") +
          UI.card("Historial del contrato", contractTimeline(c)) +
        "</div></div>";
    return { html: html, title: "Contrato " + id };
  };

  function contractTimeline(c) {
    var ev = [[c.fecha_inicio, "contract", "tone-info", "Inicio de contrato", c.tipo + " · " + U.clp(c.sueldo)]];
    Q.anexosDe(c.id).forEach(function (a) { ev.push([a.fecha_emision, "clip", "tone-violet", "Anexo " + a.id + " · " + a.tipo, a.estado]); });
    if (c.finalizado) ev.push([c.fecha_finalizacion, "stop", "tone-neutral", "Contrato finalizado", c.causal_termino || ""]);
    Q.audit(function (a) { return a.entidad === "contrato" && a.entidad_id === c.id; }).forEach(function (a) { ev.push([a.fecha.slice(0, 10), "history", "tone-warn", a.accion, a.detalle + " · por " + a.usuario]); });
    ev.sort(function (a, b) { return a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0; });
    return '<ul class="timeline" data-testid="historial-contrato">' + ev.map(function (x) {
      return '<li><span class="tl-ico ' + x[2] + '">' + I(x[1], "ico-sm") + '</span><div class="tl-body"><div class="t">' + esc(x[3]) + '</div><div class="s">' + U.date(x[0]) + (x[4] ? " · " + esc(x[4]) : "") + "</div></div></li>";
    }).join("") + "</ul>";
  }

  function cambiosTxt(a) {
    var k = a.cambios || {}, out = [];
    if (k.nueva_fecha_termino) out.push("Nuevo término: " + U.date(k.nueva_fecha_termino));
    if (k.nuevo_sueldo) out.push("Nuevo sueldo: " + U.clp(k.nuevo_sueldo));
    if (k.nuevas_horas) out.push("Nuevas horas: " + k.nuevas_horas + (k.nueva_jornada ? " (" + k.nueva_jornada + ")" : ""));
    if (k.nuevo_cargo) out.push("Nuevo cargo: " + k.nuevo_cargo);
    return out.join(" · ");
  }
  function anexoRow(a, canEdit, withContract) {
    var cambios = cambiosTxt(a);
    return '<tr data-testid="fila-anexo" data-id="' + a.id + '" data-estado="' + esc(a.estado) + '"><td class="mono">' + a.id + "</td>" +
      (withContract ? '<td><a class="mono" href="#/contratos/' + a.contrato_id + '">' + a.contrato_id + "</a></td><td>" + esc(Q.nombreId(a.trabajador_id)) + "</td>" : "") +
      '<td class="nowrap">' + U.date(a.fecha_emision) + "</td><td>" + esc(a.tipo) + "</td><td>" + esc(a.descripcion) + (cambios ? '<div class="muted" style="font-size:12px">' + esc(cambios) + "</div>" : "") + "</td><td>" + UI.statusBadge(a.estado) + '</td><td class="actions">' +
      (canEdit && a.estado === "Pendiente de firma" ? '<button type="button" class="btn btn-ghost btn-sm" data-action="annex-sign" data-id="' + a.id + '" data-testid="btn-firmar-anexo">' + I("check", "ico-sm") + "<span>Marcar firmado</span></button>" +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="annex-void" data-id="' + a.id + '" data-testid="btn-anular-anexo">Anular</button>' : "") + "</td></tr>";
  }

  // Aplica al contrato (y a la ficha del trabajador) los cambios de un anexo firmado
  function aplicarAnexo(a) {
    var c = db.get("contratos", a.contrato_id), k = a.cambios || {}, pc = {};
    if (!c) return;
    if (k.nueva_fecha_termino) pc.fecha_termino = k.nueva_fecha_termino;
    if (k.nuevo_sueldo) pc.sueldo = k.nuevo_sueldo;
    if (k.nuevas_horas) pc.horas_semanales = k.nuevas_horas;
    if (k.nueva_jornada) pc.jornada = k.nueva_jornada;
    if (k.nuevo_cargo) pc.cargo = k.nuevo_cargo;
    if (k.nueva_area) pc.area = k.nueva_area;
    if (Object.keys(pc).length) db.update("contratos", c.id, pc);
    HR.sincronizarFicha(db.get("contratos", c.id));
    if (a.tipo === "Teletrabajo") db.update("trabajadores", c.trabajador_id, { modalidad: "Remota" });
  }
  HR.aplicarAnexo = aplicarAnexo;

  A["annex-sign"] = function (el) {
    var a = db.get("anexos", el.getAttribute("data-id"));
    UI.confirm({ title: "Marcar anexo como firmado", confirmText: "Marcar firmado", body: "<p>Al marcar el anexo <strong>" + a.id + "</strong> como firmado se aplicarán sus cambios al contrato " + a.contrato_id + ".</p>" + (cambiosTxt(a) ? '<p class="muted">' + esc(cambiosTxt(a)) + "</p>" : "") })
      .then(function (ok) {
        if (!ok) return;
        db.update("anexos", a.id, { estado: "Firmado" }); aplicarAnexo(a);
        HR.log({ entidad: "contrato", entidad_id: a.contrato_id, trabajador_id: a.trabajador_id, empresa_id: (db.get("contratos", a.contrato_id) || {}).empresa_id, accion: "Anexo firmado", detalle: a.id + " · " + a.tipo });
        UI.toast("Anexo firmado y cambios aplicados al contrato."); nav().refresh();
      });
  };
  A["annex-void"] = function (el) {
    var a = db.get("anexos", el.getAttribute("data-id"));
    UI.confirm({ title: "Anular anexo", tone: "danger", confirmText: "Anular anexo", body: "<p>El anexo <strong>" + a.id + "</strong> quedará anulado y sus cambios no se aplicarán.</p>" }).then(function (ok) {
      if (!ok) return;
      db.update("anexos", a.id, { estado: "Anulado" });
      HR.log({ entidad: "contrato", entidad_id: a.contrato_id, trabajador_id: a.trabajador_id, accion: "Anexo anulado", detalle: a.id + " · " + a.tipo });
      UI.toast("Anexo anulado."); nav().refresh();
    });
  };

  A["contract-end"] = function (el) {
    var c = db.get("contratos", el.getAttribute("data-id")), t = Q.trabajador(c.trabajador_id);
    var otros = Q.contratosDe(t.id).filter(function (x) { return !x.finalizado && x.id !== c.id; }).length;
    var def = c.fecha_termino && c.fecha_termino <= U.today() ? c.fecha_termino : U.today();
    var causalDef = c.tipo === "Indefinido" ? CAT.causales[1] : CAT.causales[2];
    UI.modal({ title: "Finalizar contrato " + c.id, icon: "stop", tone: "danger", confirmText: "Finalizar contrato", wide: true,
      body: "<p style=\"margin-top:0\">" + esc(Q.nombre(t)) + " · " + esc(c.tipo) + " desde el " + U.date(c.fecha_inicio) + '.</p><div class="form-grid" style="margin-top:0">' +
        UI.fieldHtml({ name: "fecha_fin", label: "Fecha de término efectiva", type: "date", value: def, required: true }) +
        UI.fieldHtml({ name: "causal_fin", label: "Causal de término", type: "select", options: CAT.causales, value: causalDef, empty: false, required: true, span: "all" }) + "</div>" +
        (otros ? "" : '<label class="check" style="margin-top:14px"><input type="checkbox" id="campo-inactivar" data-testid="campo-inactivar" checked> Cambiar el estado laboral del trabajador a «Inactivo»</label>'),
      onConfirm: function (m) {
        var f = m.querySelector("#campo-fecha_fin").value;
        if (!U.isIso(f)) { UI.toast("Indica una fecha válida.", "error"); return false; }
        if (f < c.fecha_inicio) { UI.toast("La fecha de término no puede ser anterior al inicio del contrato.", "error"); return false; }
        var chk = m.querySelector("#campo-inactivar");
        return { fecha: f, causal: m.querySelector("#campo-causal_fin").value, inactivar: chk ? chk.checked : false };
      }
    }).then(function (v) {
      if (!v) return;
      db.update("contratos", c.id, { finalizado: true, fecha_finalizacion: v.fecha, causal_termino: v.causal });
      HR.log({ entidad: "contrato", entidad_id: c.id, trabajador_id: t.id, empresa_id: c.empresa_id, accion: "Contrato finalizado", detalle: c.id + " · " + v.causal });
      if (v.inactivar) {
        db.update("trabajadores", t.id, { estado_laboral: "Inactivo" });
        HR.log({ entidad: "trabajador", entidad_id: t.id, trabajador_id: t.id, empresa_id: t.empresa_id, accion: "Cambio de estado laboral", detalle: "→ Inactivo por término del contrato " + c.id });
      }
      UI.toast("Contrato finalizado."); nav().refresh();
    });
  };

  // =====================================================================
  // Formulario de contrato
  // =====================================================================
  V.contratoForm = function (id) {
    var c = id ? db.get("contratos", id) : null, p = nav().route.params;
    if (id && (!c || !S.inScope(c.empresa_id))) return V.notFound();
    if (c && c.finalizado) return { html: UI.pageHead({ title: "Contrato finalizado" }) + '<div class="alert tone-warn">' + I("alert", "ico-sm") + '<span>El contrato ' + id + ' está finalizado y no se puede editar. <a href="#/contratos/' + id + '">Volver al contrato</a></span></div>', title: "Contrato finalizado" };
    var activas = {}; db.all("empresas").forEach(function (e) { if (e.estado === "Activa") activas[e.id] = 1; });
    var candidatos = Q.scoped(db.all("trabajadores")).filter(function (t) { return activas[t.empresa_id] && t.estado_laboral !== "Inactivo"; })
      .sort(function (a, b) { return (a.apellido_paterno + a.nombres).localeCompare(b.apellido_paterno + b.nombres, "es"); });
    var pre = c ? Q.trabajador(c.trabajador_id) : Q.trabajador(p.get("trabajador"));
    if (!c && pre && !candidatos.some(function (t) { return t.id === pre.id; })) pre = null;
    var values = c ? U.clone(c) : pre ? fromWorker(pre) : { tipo: "Indefinido", fecha_inicio: U.today(), jornada: "Completa", horas_semanales: 42 };
    function fromWorker(t) { return { trabajador_id: t.id, tipo: "Indefinido", cargo: t.cargo, area: t.area, fecha_inicio: t.fecha_ingreso > U.today() ? t.fecha_ingreso : U.today(), jornada: t.tipo_jornada, horas_semanales: t.horas_semanales, sueldo: t.sueldo_base }; }
    var sections = [
      { title: "Partes del contrato", icon: "users", desc: "Selecciona un trabajador existente. La empresa empleadora se asigna automáticamente según su ficha.", fields: [
        { name: "trabajador_id", label: "Trabajador", type: "select", required: true, span: 2, readonly: !!c,
          options: (c ? [Q.trabajador(c.trabajador_id)] : candidatos).map(function (t) { var k = Q.contratoActual(t.id); return [t.id, Q.nombre(t) + " · " + t.rut + (k && !c ? " (tiene contrato " + k.id + ")" : "")]; }) },
        { name: "rut_trabajador", label: "RUT trabajador", readonly: true }, { name: "empresa_nombre", label: "Empresa empleadora", readonly: true, span: 2 }, { name: "rut_empresa", label: "RUT empresa", readonly: true }
      ] },
      { title: "Condiciones", icon: "contract", fields: [
        { name: "tipo", label: "Tipo de contrato", type: "select", options: CAT.tiposContrato, required: true, empty: false },
        { name: "cargo", label: "Cargo", required: true }, { name: "area", label: "Área", required: true },
        { name: "fecha_inicio", label: "Fecha de inicio", type: "date", required: true },
        { name: "fecha_termino", label: "Fecha de término", type: "date", help: "Obligatoria salvo en contratos indefinidos." },
        { name: "jornada", label: "Jornada", type: "select", options: CAT.jornadas, required: true },
        { name: "horas_semanales", label: "Horas semanales", type: "number", min: 1, max: 45, required: true },
        { name: "sueldo", label: "Sueldo pactado ($)", type: "money", min: 1, required: true },
        { name: "observaciones", label: "Observaciones", type: "textarea", span: "all" }
      ] }
    ];
    var html = UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / <a href="#/contratos">Contratos</a> / ' + (c ? id + " / Editar" : "Nuevo contrato"), title: c ? "Editar contrato " + id : "Nuevo contrato",
        sub: c ? esc(Q.nombreId(c.trabajador_id)) : "Registra el contrato de un trabajador ya incorporado." }) +
      (!candidatos.length && !c ? '<div class="alert tone-warn">' + I("alert", "ico-sm") + '<span>No hay trabajadores disponibles en empresas activas. <a href="#/trabajadores/nuevo">Incorpora un trabajador</a> primero.</span></div>' :
        UI.form({ id: "form-contrato", sections: sections, values: values, submitLabel: c ? "Guardar cambios" : "Crear contrato", cancelHref: c ? "#/contratos/" + id : pre ? "#/trabajadores/" + pre.id + "?tab=contratos" : "#/contratos" }));
    return {
      html: html, title: c ? "Editar contrato" : "Nuevo contrato",
      after: function (root) {
        var form = root.querySelector("#form-contrato"); if (!form) return;
        var selT = form.querySelector("#campo-trabajador_id"), tipo = form.querySelector("#campo-tipo"), term = form.querySelector("#campo-fecha_termino");
        function syncParty(fill) {
          var t = Q.trabajador(selT.value), e = t ? Q.empresa(t.empresa_id) : null;
          form.querySelector("#campo-rut_trabajador").value = t ? t.rut : "";
          form.querySelector("#campo-empresa_nombre").value = e ? e.razon_social : "";
          form.querySelector("#campo-rut_empresa").value = e ? e.rut : "";
          if (fill && t) { var v = fromWorker(t); ["cargo", "area", "fecha_inicio", "jornada", "horas_semanales", "sueldo"].forEach(function (k) { form.querySelector("#campo-" + k).value = v[k] == null ? "" : v[k]; }); }
        }
        function syncTipo() {
          var ind = tipo.value === "Indefinido";
          term.disabled = ind; if (ind) term.value = "";
          term.closest(".field").querySelector("label").innerHTML = "Fecha de término" + (ind ? "" : '<span class="req" aria-hidden="true">*</span>');
          if (tipo.value === "Part-time" && +form.querySelector("#campo-horas_semanales").value > 30) { form.querySelector("#campo-horas_semanales").value = 30; form.querySelector("#campo-jornada").value = "Parcial"; }
        }
        selT.addEventListener("change", function () { syncParty(true); });
        tipo.addEventListener("change", syncTipo);
        syncParty(false); syncTipo();
        form.addEventListener("submit", function (ev) {
          ev.preventDefault();
          var v = UI.readForm(form); delete v.rut_trabajador; delete v.empresa_nombre; delete v.rut_empresa;
          if (c) v.trabajador_id = c.trabajador_id;
          var err = UI.validate(sections, v), t = Q.trabajador(v.trabajador_id);
          if (v.tipo === "Indefinido") v.fecha_termino = null;
          else if (!v.fecha_termino) err.fecha_termino = "Indica la fecha de término para un contrato " + v.tipo.toLowerCase() + ".";
          else if (v.fecha_inicio && v.fecha_termino <= v.fecha_inicio) err.fecha_termino = "Debe ser posterior a la fecha de inicio.";
          if (v.tipo === "Part-time" && v.horas_semanales > 30) err.horas_semanales = "Un contrato part-time no puede superar las 30 horas semanales.";
          if (!c && t) {
            var k = Q.contratoActual(t.id);
            if (k) err.trabajador_id = "Ya tiene el contrato vigente " + k.id + ". Finalízalo o registra un anexo antes de crear otro.";
          }
          UI.showErrors(form, err);
          if (Object.keys(err).length) return UI.toast("Revisa los campos marcados.", "error");
          if (c) {
            db.update("contratos", id, v);
            HR.sincronizarFicha(db.get("contratos", id)); // la ficha refleja siempre el contrato vigente
            HR.log({ entidad: "contrato", entidad_id: id, trabajador_id: c.trabajador_id, empresa_id: c.empresa_id, accion: "Contrato modificado", detalle: id + " · " + v.tipo + " · " + U.clp(v.sueldo) });
            UI.toast("Contrato actualizado."); nav().go("#/contratos/" + id);
          } else {
            v.empresa_id = t.empresa_id; v.finalizado = false; v.fecha_finalizacion = null; v.causal_termino = null;
            var n = db.insert("contratos", v);
            HR.sincronizarFicha(n);
            if (t.estado_laboral === "En incorporación" && v.fecha_inicio <= U.today()) db.update("trabajadores", t.id, { estado_laboral: "Activo" });
            HR.log({ entidad: "contrato", entidad_id: n.id, trabajador_id: t.id, empresa_id: n.empresa_id, accion: "Contrato creado", detalle: n.id + " · " + n.tipo + " · " + Q.empresaCorta(n.empresa_id) });
            UI.toast("Contrato " + n.id + " creado."); nav().go("#/contratos/" + n.id);
          }
        });
      }
    };
  };

  // =====================================================================
  // Anexos
  // =====================================================================
  V.anexos = function () {
    var cids = {}; Q.scoped(db.all("contratos")).forEach(function (c) { cids[c.id] = c; });
    var rows = db.all("anexos").filter(function (a) { return cids[a.contrato_id]; }), all = !S.companyId(), canEdit = HR.can("contratos", "editar");
    var filters = [];
    if (all) filters.push({ name: "empresa", label: "Empresa", wide: true, all: "Todas", options: S.companies().map(function (e) { return [e.id, e.nombre_fantasia]; }), test: function (a, v) { return cids[a.contrato_id].empresa_id === v; } });
    filters.push({ name: "tipo", label: "Tipo de modificación", wide: true, options: CAT.tiposAnexo, test: function (a, v) { return a.tipo === v; } });
    filters.push({ name: "estado", label: "Estado", options: CAT.estadosAnexo, test: function (a, v) { return a.estado === v; } });
    var html = UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / <a href="#/contratos">Contratos</a> / Anexos', title: "Anexos de contrato", sub: "Modificaciones a contratos vigentes. Al firmarse, los cambios se aplican al contrato.",
      actions: canEdit ? UI.btn("Registrar anexo", { href: "#/anexos/nuevo", kind: "primary", icon: "clip", id: "btn-nuevo-anexo" }) : "" }) +
      UI.list({
        id: "anexos", rowName: "anexo", rows: rows, params: nav().route.params, unit: ["anexo", "anexos"],
        search: { placeholder: "Buscar por trabajador, RUT o N.º de contrato", fn: function (a) { return a.id + " " + a.contrato_id + " " + Q.nombreId(a.trabajador_id); }, rut: function (a) { var t = Q.trabajador(a.trabajador_id); return t ? t.rut : ""; } },
        filters: filters, defaultSort: "fecha_emision", defaultDir: "desc",
        columns: [
          { key: "id", label: "N.º anexo", sort: true, cls: "mono nowrap", render: function (a) { return a.id; } },
          { key: "contrato", label: "Contrato", sort: function (a) { return a.contrato_id; }, render: function (a) { return '<a class="mono" href="#/contratos/' + a.contrato_id + '">' + a.contrato_id + "</a>"; } },
          { key: "trabajador", label: "Trabajador", sort: function (a) { return Q.nombreId(a.trabajador_id); }, render: function (a) { var t = Q.trabajador(a.trabajador_id); return t ? UI.person(t, { href: "#/trabajadores/" + t.id, size: "sm" }) : "—"; } },
          { key: "fecha_emision", label: "Emisión", sort: true, cls: "nowrap", render: function (a) { return U.date(a.fecha_emision); } },
          { key: "tipo", label: "Tipo de modificación", sort: true, render: function (a) { return esc(a.tipo) + (cambiosTxt(a) ? '<div class="muted" style="font-size:12px">' + esc(cambiosTxt(a)) + "</div>" : ""); } },
          { key: "estado", label: "Estado", sort: true, render: function (a) { return UI.statusBadge(a.estado); } },
          { key: "acciones", label: "", cls: "actions", render: function (a) {
            return UI.btn("Ver contrato", { href: "#/contratos/" + a.contrato_id, sm: true, kind: "ghost", icon: "eye" }) +
              (canEdit && a.estado === "Pendiente de firma" && !cids[a.contrato_id].finalizado ? '<button type="button" class="btn btn-ghost btn-sm" data-action="annex-sign" data-id="' + a.id + '" data-testid="btn-firmar-anexo">' + I("check", "ico-sm") + "<span>Marcar firmado</span></button>" : "");
          } }
        ],
        exportName: "anexos", exportSheet: "Anexos",
        exportCols: [
          { label: "N.º anexo", get: function (a) { return a.id; } }, { label: "N.º contrato", get: function (a) { return a.contrato_id; } },
          { label: "Trabajador", get: function (a) { return Q.nombreId(a.trabajador_id); }, width: 30 }, { label: "RUT trabajador", get: function (a) { var t = Q.trabajador(a.trabajador_id); return t ? t.rut : ""; }, width: 14 },
          { label: "Empresa", get: function (a) { return Q.empresaNombre(cids[a.contrato_id].empresa_id); }, width: 34 },
          { label: "Fecha de emisión", get: function (a) { return a.fecha_emision; }, type: "date", width: 14 }, { label: "Tipo de modificación", get: function (a) { return a.tipo; }, width: 24 },
          { label: "Descripción", get: function (a) { return a.descripcion; }, width: 50 }, { label: "Cambios", get: cambiosTxt, width: 40 }, { label: "Estado", get: function (a) { return a.estado; }, width: 16 }
        ]
      });
    return { html: html, title: "Anexos" };
  };

  V.anexoForm = function () {
    var p = nav().route.params;
    var contratos = Q.scoped(db.all("contratos")).filter(function (c) { return !c.finalizado; }).sort(function (a, b) { return Q.nombreId(a.trabajador_id).localeCompare(Q.nombreId(b.trabajador_id), "es"); });
    var pre = p.get("contrato"); if (pre && !contratos.some(function (c) { return c.id === pre; })) pre = "";
    var sections = [
      { title: "Contrato", icon: "contract", fields: [
        { name: "contrato_id", label: "Contrato a modificar", type: "select", required: true, span: "all", options: contratos.map(function (c) { return [c.id, c.id + " · " + Q.nombreId(c.trabajador_id) + " · " + c.tipo + " · " + Q.empresaCorta(c.empresa_id)]; }) }
      ] },
      { title: "Modificación", icon: "clip", fields: [
        { name: "tipo", label: "Tipo de modificación", type: "select", options: CAT.tiposAnexo, required: true, empty: false },
        { name: "fecha_emision", label: "Fecha de emisión", type: "date", required: true },
        { name: "estado", label: "Estado", type: "select", options: ["Pendiente de firma", "Firmado"], required: true, empty: false, help: "Si está firmado, los cambios se aplican de inmediato." },
        { name: "nueva_fecha_termino", label: "Nueva fecha de término", type: "date" },
        { name: "nuevo_sueldo", label: "Nuevo sueldo ($)", type: "money", min: 1 },
        { name: "nueva_jornada", label: "Nueva jornada", type: "select", options: CAT.jornadas },
        { name: "nuevas_horas", label: "Nuevas horas semanales", type: "number", min: 1, max: 45 },
        { name: "nuevo_cargo", label: "Nuevo cargo" },
        { name: "descripcion", label: "Descripción", type: "textarea", required: true, span: "all" }
      ] }
    ];
    var CAMPOS = { "Prórroga de plazo": ["nueva_fecha_termino"], "Cambio de remuneración": ["nuevo_sueldo"], "Cambio de jornada": ["nueva_jornada", "nuevas_horas"], "Cambio de cargo": ["nuevo_cargo", "nuevo_sueldo"], "Teletrabajo": [], "Otro": [] };
    var html = UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / <a href="#/contratos">Contratos</a> / <a href="#/anexos">Anexos</a> / Registrar', title: "Registrar anexo de contrato", sub: "Documenta una modificación a un contrato vigente." }) +
      '<div id="resumen-contrato"></div>' +
      (!contratos.length ? '<div class="alert tone-warn">' + I("alert", "ico-sm") + "<span>No hay contratos vigentes a los que agregar un anexo.</span></div>" :
        UI.form({ id: "form-anexo", sections: sections, values: { contrato_id: pre, fecha_emision: U.today(), tipo: "Prórroga de plazo", estado: "Pendiente de firma" }, submitLabel: "Registrar anexo", cancelHref: pre ? "#/contratos/" + pre : "#/anexos" }));
    return {
      html: html, title: "Registrar anexo",
      after: function (root) {
        var form = root.querySelector("#form-anexo"); if (!form) return;
        var selC = form.querySelector("#campo-contrato_id"), tipo = form.querySelector("#campo-tipo"), res = root.querySelector("#resumen-contrato");
        function sync() {
          var show = CAMPOS[tipo.value] || [];
          ["nueva_fecha_termino", "nuevo_sueldo", "nueva_jornada", "nuevas_horas", "nuevo_cargo"].forEach(function (n) {
            var on = show.indexOf(n) >= 0; form.querySelector('[data-field="' + n + '"]').hidden = !on;
            sections[1].fields.forEach(function (f) { if (f.name === n) f.hidden = !on; });
          });
          var c = db.get("contratos", selC.value);
          res.innerHTML = c ? '<div class="alert tone-info" style="margin-bottom:16px" data-testid="resumen-contrato">' + I("info", "ico-sm") + "<span>Condiciones actuales de " + c.id + ": " + esc(c.tipo) + " · " + esc(c.cargo) + " · " + U.clp(c.sueldo) + " · " + c.horas_semanales + " h · término " + (c.fecha_termino ? U.date(c.fecha_termino) : "indefinido") + "</span></div>" : "";
        }
        selC.addEventListener("change", sync); tipo.addEventListener("change", sync); sync();
        form.addEventListener("submit", function (ev) {
          ev.preventDefault();
          var v = UI.readForm(form), err = UI.validate(sections, v), c = db.get("contratos", v.contrato_id), show = CAMPOS[v.tipo] || [];
          show.forEach(function (n) { if ((v[n] === "" || v[n] == null) && !(v.tipo === "Cambio de cargo" && n === "nuevo_sueldo")) err[n] = "Indica el nuevo valor."; });
          if (c && v.tipo === "Prórroga de plazo") {
            if (c.tipo === "Indefinido") err.tipo = "Un contrato indefinido no tiene plazo que prorrogar.";
            else if (v.nueva_fecha_termino && c.fecha_termino && v.nueva_fecha_termino <= c.fecha_termino) err.nueva_fecha_termino = "Debe ser posterior al término actual (" + U.date(c.fecha_termino) + ").";
          }
          UI.showErrors(form, err);
          if (Object.keys(err).length) return UI.toast("Revisa los campos marcados.", "error");
          var cambios = {}; show.forEach(function (n) { if (v[n] !== "" && v[n] != null) cambios[n] = v[n]; });
          var a = db.insert("anexos", { contrato_id: c.id, trabajador_id: c.trabajador_id, fecha_emision: v.fecha_emision, tipo: v.tipo, descripcion: v.descripcion, estado: v.estado, cambios: cambios });
          if (a.estado === "Firmado") aplicarAnexo(a);
          HR.log({ entidad: "contrato", entidad_id: c.id, trabajador_id: c.trabajador_id, empresa_id: c.empresa_id, accion: "Anexo registrado", detalle: a.id + " · " + a.tipo + " (" + a.estado + ")" });
          UI.toast("Anexo " + a.id + " registrado" + (a.estado === "Firmado" ? " y aplicado al contrato." : "."));
          nav().go("#/contratos/" + c.id);
        });
      }
    };
  };
})();
