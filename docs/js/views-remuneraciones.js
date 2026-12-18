/* Nexo RR. HH. · módulo de Remuneraciones (liquidaciones de sueldo). Cálculos DEMOSTRATIVOS. */
(function () {
  "use strict";
  var HR = window.HR, U = HR.u, UI = HR.ui, I = UI.icon, esc = U.esc, Q = HR.q, S = HR.session, db = HR.db, CAT = HR.CAT;
  var V = HR.views, A = HR.actions;
  function nav() { return HR.nav; }
  var AVISO = "Cálculo referencial con fines demostrativos. No constituye un cálculo legal ni reemplaza la normativa vigente.";

  HR.payrollExportCols = function () {
    function c(label, get, o) { return Object.assign({ label: label, get: get }, o || {}); }
    function m(label, key) { return c(label, function (l) { return HR.calc(l)[key]; }, { type: "money", width: 14 }); }
    return [
      c("N.º liquidación", function (l) { return l.id; }), c("Periodo", function (l) { return l.periodo; }, { width: 10 }),
      c("Trabajador", function (l) { return Q.nombreId(l.trabajador_id); }, { width: 30 }), c("RUT trabajador", function (l) { var t = Q.trabajador(l.trabajador_id); return t ? t.rut : ""; }, { width: 14 }),
      c("Empresa", function (l) { return Q.empresaNombre(l.empresa_id); }, { width: 34 }), c("RUT empresa", function (l) { var e = Q.empresa(l.empresa_id); return e ? e.rut : ""; }, { width: 14 }),
      c("N.º contrato", function (l) { return l.contrato_id; }), m("Sueldo base", "sueldo_base"), c("Horas extra (cantidad)", function (l) { return l.horas_extra; }, { type: "number" }),
      m("Horas extra ($)", "horas_extra_monto"), m("Bonos", "bonos"), m("Gratificación", "gratificacion"), m("Total imponible", "total_imponible"), m("Otros haberes", "otros_haberes"), m("Total haberes", "total_haberes"),
      m("AFP", "afp"), m("Salud", "salud"), m("Seguro de cesantía", "cesantia"), m("Impuesto único", "impuesto"), m("Otros descuentos", "otros_descuentos"), m("Total descuentos", "total_descuentos"),
      m("Líquido a pagar", "liquido"), c("Estado", function (l) { return l.estado; }), c("Fecha de pago", function (l) { return l.fecha_pago; }, { type: "date", width: 14 })
    ];
  };

  function periodos() {
    var s = {}; Q.scoped(db.all("liquidaciones")).forEach(function (l) { s[l.periodo] = 1; });
    s[U.currentPeriod()] = 1;
    return Object.keys(s).sort().reverse();
  }

  // =====================================================================
  // Listado
  // =====================================================================
  V.remuneraciones = function () {
    var rows = Q.scoped(db.all("liquidaciones")), all = !S.companyId(), canEdit = HR.can("remuneraciones", "editar"), p = nav().route.params;
    var filters = [];
    if (all) filters.push({ name: "empresa", label: "Empresa", wide: true, all: "Todas", options: S.companies().map(function (e) { return [e.id, e.nombre_fantasia]; }), test: function (l, v) { return l.empresa_id === v; } });
    filters.push({ name: "trabajador", type: "hidden", label: "Trabajador", chip: function (v) { return Q.nombreId(v); }, test: function (l, v) { return l.trabajador_id === v; } });
    filters.push({ name: "periodo", label: "Periodo", all: "Todos", options: periodos().map(function (x) { return [x, U.period(x)]; }), test: function (l, v) { return l.periodo === v; } });
    filters.push({ name: "estado", label: "Estado", options: CAT.estadosLiquidacion, test: function (l, v) { return l.estado === v; } });
    var cols = [
      { key: "id", label: "N.º", sort: true, cls: "nowrap", render: function (l) { return '<a class="mono" href="#/remuneraciones/' + l.id + '" data-testid="link-liquidacion">' + l.id + "</a>"; } },
      { key: "trabajador", label: "Trabajador", sort: function (l) { var t = Q.trabajador(l.trabajador_id); return t ? t.apellido_paterno + t.nombres : ""; }, render: function (l) { var t = Q.trabajador(l.trabajador_id); return t ? UI.person(t, { href: "#/trabajadores/" + t.id + "?tab=remuneraciones", size: "sm" }) : "—"; } }
    ];
    if (all) cols.push({ key: "empresa", label: "Empresa", sort: function (l) { return Q.empresaCorta(l.empresa_id); }, render: function (l) { return esc(Q.empresaCorta(l.empresa_id)); } });
    cols = cols.concat([
      { key: "periodo", label: "Periodo", sort: true, cls: "nowrap", render: function (l) { return U.period(l.periodo); } },
      { key: "haberes", label: "Total haberes", cls: "num", sort: function (l) { return HR.calc(l).total_haberes; }, render: function (l) { return U.clp(HR.calc(l).total_haberes); } },
      { key: "descuentos", label: "Total descuentos", cls: "num", sort: function (l) { return HR.calc(l).total_descuentos; }, render: function (l) { return U.clp(HR.calc(l).total_descuentos); } },
      { key: "liquido", label: "Líquido", cls: "num", sort: function (l) { return HR.calc(l).liquido; }, render: function (l) { return "<strong>" + U.clp(HR.calc(l).liquido) + "</strong>"; } },
      { key: "estado", label: "Estado", sort: function (l) { return CAT.estadosLiquidacion.indexOf(l.estado); }, render: function (l) { return UI.statusBadge(l.estado); } },
      { key: "acciones", label: "", cls: "actions", render: function (l) { return UI.btn("Ver liquidación", { href: "#/remuneraciones/" + l.id, sm: true, kind: "ghost", icon: "eye", testid: "btn-ver-liquidacion" }); } }
    ]);
    // Resumen del conjunto filtrado
    var filtered = rows.filter(function (l) { return filters.every(function (f) { var v = p.get(f.name); return !v || f.test(l, v); }); });
    var tot = { h: 0, d: 0, l: 0 }, cnt = { Pendiente: 0, Generada: 0, Pagada: 0 };
    filtered.forEach(function (l) { var r = HR.calc(l); tot.h += r.total_haberes; tot.d += r.total_descuentos; tot.l += r.liquido; cnt[l.estado] = (cnt[l.estado] || 0) + 1; });
    function kpi(id, label, value, foot, icon, tone) { return '<div class="kpi" data-testid="kpi-' + id + '"><span class="kpi-ico ' + (tone || "") + '">' + I(icon) + '</span><div><div class="kpi-label">' + label + '</div><div class="kpi-value">' + value + '</div><div class="kpi-foot">' + foot + "</div></div></div>"; }
    var resumen = '<div class="kpis" style="margin-bottom:20px">' +
      kpi("total-haberes", "Total haberes", U.clp(tot.h), U.plural(filtered.length, "liquidación", "liquidaciones"), "money") +
      kpi("total-descuentos", "Total descuentos", U.clp(tot.d), "Previsión, salud e impuesto", "arrow-down", "tone-neutral") +
      kpi("total-liquido", "Total líquido", U.clp(tot.l), "Monto a pagar", "wallet") +
      kpi("estados-liquidacion", "Estado", cnt.Pagada + " pagadas", cnt.Generada + " generadas · " + cnt.Pendiente + " pendientes", "check-c", "tone-info") + "</div>";
    var html = UI.pageHead({
      crumbs: '<a href="#/inicio">Inicio</a> / Remuneraciones', title: "Remuneraciones", sub: "Liquidaciones de sueldo por trabajador y periodo.",
      actions: canEdit ? UI.btn("Generar liquidaciones del periodo", { icon: "layers", id: "btn-generar-periodo", attrs: ' data-action="payroll-bulk"' }) + UI.btn("Nueva liquidación", { href: "#/remuneraciones/nueva", kind: "primary", icon: "plus", id: "btn-nueva-liquidacion" }) : ""
    }) + '<div class="alert tone-neutral" style="margin-bottom:16px">' + I("info", "ico-sm") + "<span>" + AVISO + "</span></div>" + resumen + UI.list({
      id: "liquidaciones", rowName: "liquidacion", rows: rows, params: p, unit: ["liquidación", "liquidaciones"],
      search: { placeholder: "Buscar por trabajador, RUT o N.º", fn: function (l) { return l.id + " " + Q.nombreId(l.trabajador_id); }, rut: function (l) { var t = Q.trabajador(l.trabajador_id); return t ? t.rut : ""; } },
      filters: filters, defaultSort: "periodo", defaultDir: "desc", columns: cols,
      rowAttrs: function (l) { return 'data-estado="' + esc(l.estado) + '" data-periodo="' + l.periodo + '"'; },
      exportName: "liquidaciones", exportSheet: "Liquidaciones", exportCols: HR.payrollExportCols()
    });
    return { html: html, title: "Remuneraciones" };
  };

  // Trabajadores con contrato vigente durante el periodo (y su contrato)
  function elegibles(per, eid) {
    var ini = per + "-01", fin = U.lastDayOfMonth(per), out = [];
    db.all("contratos").forEach(function (c) {
      if (eid && c.empresa_id !== eid) return;
      if (!S.inScope(c.empresa_id)) return;
      if (c.fecha_inicio > fin) return;
      var hasta = c.finalizado ? c.fecha_finalizacion : c.fecha_termino;
      if (hasta && hasta < ini) return;
      out.push(c);
    });
    return out;
  }

  A["payroll-bulk"] = function () {
    var cos = S.companies().filter(function (e) { return e.estado === "Activa" && S.inScope(e.id); });
    UI.modal({ title: "Generar liquidaciones del periodo", icon: "layers", confirmText: "Generar", wide: true,
      body: "<p style=\"margin-top:0\">Se creará una liquidación <strong>Pendiente</strong> por cada trabajador con contrato vigente en el periodo que aún no tenga una. El sueldo base se toma del contrato.</p>" +
        '<div class="form-grid" style="margin-top:0">' + UI.fieldHtml({ name: "gen_periodo", label: "Periodo", type: "month", value: U.currentPeriod(), required: true }) +
        UI.fieldHtml({ name: "gen_empresa", label: "Empresa", type: "select", options: cos.map(function (e) { return [e.id, e.razon_social]; }), value: S.companyId() || "", empty: S.companyId() ? false : "Todas las empresas", readonly: !!S.companyId() }) + "</div>" +
        '<p class="help" id="gen-preview" data-testid="generar-vista-previa" style="margin-top:12px"></p>',
      onOpen: function (m) {
        function prev() {
          var per = m.querySelector("#campo-gen_periodo").value, eid = (m.querySelector('[name="gen_empresa"]:not([disabled])') || {}).value || null;
          if (!/^\d{4}-\d{2}$/.test(per)) { m.querySelector("#gen-preview").textContent = ""; return; }
          var el = elegibles(per, eid), ya = el.filter(function (c) { return existe(c.trabajador_id, per); }).length;
          m.querySelector("#gen-preview").textContent = U.plural(el.length, "trabajador elegible", "trabajadores elegibles") + " · " + ya + " ya tienen liquidación · se crearán " + (el.length - ya) + ".";
        }
        m.querySelector("#campo-gen_periodo").addEventListener("input", prev); m.querySelector("#campo-gen_empresa").addEventListener("change", prev); prev();
      },
      onConfirm: function (m) {
        var per = m.querySelector("#campo-gen_periodo").value;
        if (!/^\d{4}-\d{2}$/.test(per)) { UI.toast("Indica un periodo válido.", "error"); return false; }
        return { per: per, eid: (m.querySelector('[name="gen_empresa"]:not([disabled])') || {}).value || null };
      }
    }).then(function (v) {
      if (!v) return;
      var n = 0;
      elegibles(v.per, v.eid).forEach(function (c) {
        if (existe(c.trabajador_id, v.per)) return;
        db.insert("liquidaciones", { trabajador_id: c.trabajador_id, empresa_id: c.empresa_id, contrato_id: c.id, periodo: v.per, sueldo_base: c.sueldo, horas_extra: 0, bonos: 0, otros_haberes: 0, otros_descuentos: 0, estado: "Pendiente", fecha_pago: null });
        n++;
      });
      HR.log({ entidad: "liquidacion", entidad_id: "", empresa_id: v.eid, accion: "Liquidaciones generadas", detalle: U.plural(n, "liquidación", "liquidaciones") + " para " + U.period(v.per) + (v.eid ? " · " + Q.empresaCorta(v.eid) : "") });
      UI.toast(n ? "Se generaron " + U.plural(n, "liquidación", "liquidaciones") + " para " + U.period(v.per) + "." : "No había liquidaciones nuevas que generar para ese periodo.");
      nav().go(nav().build("/remuneraciones", { periodo: v.per }));
    });
  };
  function existe(tid, per, exceptId) { return db.all("liquidaciones").some(function (l) { return l.trabajador_id === tid && l.periodo === per && l.id !== exceptId; }); }

  // =====================================================================
  // Liquidación (vista tipo documento)
  // =====================================================================
  function payslip(l, r) {
    var t = Q.trabajador(l.trabajador_id) || {}, e = Q.empresa(l.empresa_id) || {}, c = db.get("contratos", l.contrato_id) || {};
    function line(label, val, testid, cls) { return '<div class="pay-line' + (cls ? " " + cls : "") + '"' + (testid ? ' data-testid="' + testid + '"' : "") + "><span>" + esc(label) + "</span><span>" + U.clp(val) + "</span></div>"; }
    return '<section class="card payslip" data-testid="liquidacion" data-id="' + (l.id || "") + '">' +
      '<div class="payslip-head"><div><div class="row" style="gap:10px">' + UI.coMark(e) + '<div><strong data-testid="liquidacion-empresa">' + esc(e.razon_social || "—") + '</strong><div class="muted mono" style="font-size:12px">RUT ' + esc(e.rut || "") + "</div></div></div>" +
        '<div style="margin-top:14px">' + UI.dlRows([["Trabajador", '<span data-testid="liquidacion-trabajador">' + esc(Q.nombre(t)) + "</span>"], ["RUT", '<span class="mono" data-testid="liquidacion-rut">' + esc(t.rut || "") + "</span>"], ["Cargo", esc(c.cargo || t.cargo || "")], ["Contrato", esc((c.id || "—") + " · " + (c.tipo || ""))]]) + "</div></div>" +
        '<div style="text-align:right"><div class="muted" style="font-size:12px;text-transform:uppercase;letter-spacing:.06em">Liquidación de sueldo</div><div style="font-size:20px;font-weight:700" data-testid="liquidacion-periodo">' + U.period(l.periodo) + "</div>" +
        '<div style="margin-top:6px">' + UI.statusBadge(l.estado || "Pendiente", "liquidacion-estado") + "</div>" + (l.fecha_pago ? '<div class="muted" style="font-size:12px;margin-top:6px">Pagada el ' + U.date(l.fecha_pago) + "</div>" : "") +
        '<div class="muted" style="font-size:12px;margin-top:6px">AFP ' + esc(t.afp || "") + " (" + String(r.afp_tasa).replace(".", ",") + " %) · " + esc(t.salud || "") + "</div></div></div>" +
      '<div class="payslip-cols"><div><h3 style="margin:0 0 8px">Haberes</h3>' +
        line("Sueldo base", r.sueldo_base, "haber-sueldo-base") + line("Horas extra (" + (l.horas_extra || 0) + " h)", r.horas_extra_monto, "haber-horas-extra") + line("Bonos", r.bonos, "haber-bonos") +
        line("Gratificación legal", r.gratificacion, "haber-gratificacion") + line("Total imponible", r.total_imponible, "total-imponible", "total") + line("Otros haberes no imponibles", r.otros_haberes, "haber-otros") +
        line("Total haberes", r.total_haberes, "total-haberes", "total") + "</div>" +
      "<div><h3 style=\"margin:0 0 8px\">Descuentos</h3>" +
        line("Cotización AFP", r.afp, "descuento-afp") + line("Salud (" + (t.salud || "") + ")", r.salud, "descuento-salud") + line("Seguro de cesantía", r.cesantia, "descuento-cesantia") +
        line("Impuesto único", r.impuesto, "descuento-impuesto") + line("Otros descuentos", r.otros_descuentos, "descuento-otros") + line("Total descuentos", r.total_descuentos, "total-descuentos", "total") + "</div></div>" +
      '<div class="pay-result"><span>Líquido a pagar</span><strong data-testid="liquido-a-pagar">' + U.clp(r.liquido) + "</strong></div></section>" +
      '<p class="help" style="margin-top:10px">' + AVISO + "</p>";
  }

  V.liquidacion = function (id) {
    var l = db.get("liquidaciones", id);
    if (!l || !S.inScope(l.empresa_id)) return V.notFound();
    var canEdit = HR.can("remuneraciones", "editar"), r = HR.calc(l);
    var actions = UI.btn("Imprimir", { icon: "printer", id: "btn-imprimir", attrs: ' onclick="window.print()"' }) + UI.btn("Exportar a Excel", { kind: "excel", icon: "sheet", id: "btn-exportar-excel", attrs: ' data-action="payslip-export" data-id="' + id + '"' }) +
      (canEdit && l.estado !== "Pagada" ? UI.btn("Editar", { href: "#/remuneraciones/" + id + "/editar", icon: "edit", id: "btn-editar-liquidacion" }) : "") +
      (canEdit && l.estado === "Pendiente" ? UI.btn("Marcar como generada", { kind: "primary", icon: "check", id: "btn-marcar-generada", attrs: ' data-action="payslip-state" data-estado="Generada" data-id="' + id + '"' }) : "") +
      (canEdit && l.estado === "Generada" ? UI.btn("Marcar como pagada", { kind: "primary", icon: "wallet", id: "btn-marcar-pagada", attrs: ' data-action="payslip-state" data-estado="Pagada" data-id="' + id + '"' }) : "");
    return { html: UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / <a href="#/remuneraciones">Remuneraciones</a> / ' + id, title: "Liquidación " + id, sub: esc(Q.nombreId(l.trabajador_id)) + " · " + U.period(l.periodo), actions: actions }) + payslip(l, r), title: "Liquidación " + id };
  };

  A["payslip-state"] = function (el) {
    var l = db.get("liquidaciones", el.getAttribute("data-id")), estado = el.getAttribute("data-estado");
    var body = estado === "Pagada" ? "<p style=\"margin-top:0\">Registra la fecha en que se pagó la liquidación de " + esc(Q.nombreId(l.trabajador_id)) + ".</p>" + UI.fieldHtml({ name: "fecha_pago", label: "Fecha de pago", type: "date", value: U.today(), required: true })
      : "<p>La liquidación de " + esc(Q.nombreId(l.trabajador_id)) + " para " + U.period(l.periodo) + " quedará como <strong>Generada</strong> (lista para pago).</p>";
    UI.modal({ title: "Marcar como " + estado.toLowerCase(), icon: estado === "Pagada" ? "wallet" : "check", confirmText: "Confirmar", body: body,
      onConfirm: function (m) { var f = m.querySelector("#campo-fecha_pago"); if (f && !U.isIso(f.value)) { UI.toast("Indica una fecha válida.", "error"); return false; } return { fecha: f ? f.value : null }; }
    }).then(function (v) {
      if (!v) return;
      var patch = { estado: estado }; if (estado === "Pagada") patch.fecha_pago = v.fecha;
      db.update("liquidaciones", l.id, patch);
      HR.log({ entidad: "liquidacion", entidad_id: l.id, trabajador_id: l.trabajador_id, empresa_id: l.empresa_id, accion: "Liquidación " + estado.toLowerCase(), detalle: l.id + " · " + U.period(l.periodo) });
      UI.toast("Liquidación marcada como " + estado.toLowerCase() + "."); nav().refresh();
    });
  };
  A["payslip-export"] = function (el) {
    var l = db.get("liquidaciones", el.getAttribute("data-id"));
    UI.exportExcel("liquidacion_" + l.id, "Liquidación", HR.payrollExportCols(), [l], [["Liquidación", l.id], ["Nota", AVISO]]);
  };

  // =====================================================================
  // Formulario
  // =====================================================================
  V.liquidacionForm = function (id) {
    var l = id ? db.get("liquidaciones", id) : null, p = nav().route.params;
    if (id && (!l || !S.inScope(l.empresa_id))) return V.notFound();
    if (l && l.estado === "Pagada") return { html: UI.pageHead({ title: "Liquidación pagada" }) + '<div class="alert tone-warn">' + I("alert", "ico-sm") + '<span>Una liquidación pagada no se puede modificar. <a href="#/remuneraciones/' + id + '">Volver</a></span></div>', title: "Liquidación pagada" };
    // Trabajadores con algún contrato en las empresas visibles (la liquidación toma el contrato vigente en el periodo elegido)
    var ids = {}; Q.scoped(db.all("contratos")).forEach(function (c) { ids[c.trabajador_id] = 1; });
    var conContrato = db.all("trabajadores").filter(function (t) { return ids[t.id]; }).sort(function (a, b) { return (a.apellido_paterno + a.nombres).localeCompare(b.apellido_paterno + b.nombres, "es"); });
    var pre = l ? l.trabajador_id : p.get("trabajador"), per0 = p.get("periodo") || U.currentPeriod();
    var k0 = pre && ids[pre] ? Q.contratoEnPeriodo(pre, per0) : null;
    var values = l ? U.clone(l) : { trabajador_id: pre && ids[pre] ? pre : "", periodo: per0, sueldo_base: k0 ? k0.sueldo : null, horas_extra: 0, bonos: 0, otros_haberes: 0, otros_descuentos: 0, estado: "Pendiente" };
    var sections = [
      { title: "Trabajador y periodo", icon: "user", fields: [
        { name: "trabajador_id", label: "Trabajador", type: "select", required: true, span: 2, readonly: !!l,
          options: (l ? [Q.trabajador(l.trabajador_id)] : conContrato).map(function (t) { return [t.id, Q.nombre(t) + " · " + t.rut + " · " + Q.empresaCorta(t.empresa_id)]; }) },
        { name: "periodo", label: "Periodo", type: "month", required: true, readonly: !!l }
      ] },
      { title: "Haberes", icon: "money", fields: [
        { name: "sueldo_base", label: "Sueldo base ($)", type: "money", required: true, min: 1 }, { name: "horas_extra", label: "Horas extra (cantidad)", type: "number", min: 0, step: 0.5 },
        { name: "bonos", label: "Bonos imponibles ($)", type: "money", min: 0 }, { name: "otros_haberes", label: "Otros haberes no imponibles ($)", type: "money", min: 0, help: "Colación, movilización…" }
      ] },
      { title: "Descuentos adicionales", icon: "arrow-down", desc: "AFP, salud, cesantía e impuesto se calculan automáticamente.", fields: [
        { name: "otros_descuentos", label: "Otros descuentos ($)", type: "money", min: 0, help: "Anticipos, préstamos…" },
        { name: "estado", label: "Estado", type: "select", options: ["Pendiente", "Generada"], empty: false, required: true }
      ] }
    ];
    var html = UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / <a href="#/remuneraciones">Remuneraciones</a> / ' + (l ? id + " / Editar" : "Nueva liquidación"), title: l ? "Editar liquidación " + id : "Nueva liquidación", sub: "La vista previa se actualiza mientras completas los datos." }) +
      (!conContrato.length && !l ? '<div class="alert tone-warn">' + I("alert", "ico-sm") + "<span>No hay trabajadores con contratos en las empresas visibles.</span></div>" :
        '<div class="grid g-2-1" style="align-items:start">' + UI.form({ id: "form-liquidacion", sections: sections, values: values, submitLabel: l ? "Guardar cambios" : "Registrar liquidación", cancelHref: l ? "#/remuneraciones/" + id : "#/remuneraciones" }) +
        '<div id="vista-previa" data-testid="vista-previa-liquidacion" style="position:sticky;top:84px"></div></div>');
    return {
      html: html, title: l ? "Editar liquidación" : "Nueva liquidación",
      after: function (root) {
        var form = root.querySelector("#form-liquidacion"); if (!form) return;
        var selT = form.querySelector("#campo-trabajador_id"), prev = root.querySelector("#vista-previa");
        function contratoDe(v) { return l ? db.get("contratos", l.contrato_id) : Q.contratoEnPeriodo(v.trabajador_id, v.periodo); }
        function draft() {
          var v = UI.readForm(form), k = contratoDe(v);
          return Object.assign({}, l || {}, v, { contrato_id: k ? k.id : null, empresa_id: k ? k.empresa_id : l && l.empresa_id });
        }
        function render() {
          var d = draft();
          if (!d.trabajador_id) { prev.innerHTML = UI.card("Vista previa", UI.empty("Selecciona un trabajador para ver el cálculo.", "wallet")); return; }
          if (!d.contrato_id) { prev.innerHTML = UI.card("Vista previa", '<div class="alert tone-warn" data-testid="sin-contrato-periodo">' + I("alert", "ico-sm") + "<span>El trabajador no tenía un contrato vigente en " + esc(U.period(d.periodo)) + ".</span></div>"); return; }
          var r = HR.calc(d), kc = db.get("contratos", d.contrato_id);
          prev.innerHTML = UI.card("Vista previa", '<div class="alert tone-info" style="margin-bottom:12px" data-testid="relacion-liquidacion">' + I("contract", "ico-sm") + "<span>Contrato <strong>" + kc.id + "</strong> (" + esc(kc.tipo) + ") · " + esc(Q.empresaNombre(kc.empresa_id)) + " · " + esc(U.period(d.periodo)) + "</span></div>" + UI.dlRows([["Total imponible", U.clp(r.total_imponible)], ["Gratificación", U.clp(r.gratificacion)], ["Total haberes", "<strong>" + U.clp(r.total_haberes) + "</strong>"],
            ["AFP (" + String(r.afp_tasa).replace(".", ",") + " %)", U.clp(r.afp)], ["Salud", U.clp(r.salud)], ["Cesantía", U.clp(r.cesantia)], ["Impuesto único", U.clp(r.impuesto)], ["Total descuentos", "<strong>" + U.clp(r.total_descuentos) + "</strong>"]]) +
            '<div class="pay-result" style="margin:16px -20px -20px"><span>Líquido</span><strong data-testid="vista-previa-liquido">' + U.clp(r.liquido) + "</strong></div>", { sub: AVISO });
        }
        function syncSueldo() { var k = contratoDe(UI.readForm(form)); if (k) form.querySelector("#campo-sueldo_base").value = k.sueldo; render(); }
        if (!l) { selT.addEventListener("change", syncSueldo); form.querySelector("#campo-periodo").addEventListener("change", syncSueldo); }
        form.addEventListener("input", render); form.addEventListener("change", render); render();
        form.addEventListener("submit", function (ev) {
          ev.preventDefault();
          var v = UI.readForm(form), err = UI.validate(sections, v);
          if (l) { v.trabajador_id = l.trabajador_id; v.periodo = l.periodo; }
          if (!/^\d{4}-\d{2}$/.test(v.periodo || "")) err.periodo = "Indica un periodo válido.";
          else if (v.trabajador_id && existe(v.trabajador_id, v.periodo, l && l.id)) err.periodo = "Este trabajador ya tiene una liquidación para " + U.period(v.periodo) + ".";
          else if (v.trabajador_id && !l && !Q.contratoEnPeriodo(v.trabajador_id, v.periodo)) err.periodo = "El trabajador no tenía un contrato vigente en " + U.period(v.periodo) + ".";
          ["horas_extra", "bonos", "otros_haberes", "otros_descuentos"].forEach(function (k) { if (v[k] == null) v[k] = 0; });
          UI.showErrors(form, err);
          if (Object.keys(err).length) return UI.toast("Revisa los campos marcados.", "error");
          if (l) {
            db.update("liquidaciones", id, v);
            HR.log({ entidad: "liquidacion", entidad_id: id, trabajador_id: l.trabajador_id, empresa_id: l.empresa_id, accion: "Liquidación modificada", detalle: id + " · " + U.period(l.periodo) });
            UI.toast("Liquidación actualizada."); nav().go("#/remuneraciones/" + id);
          } else {
            var k = Q.contratoEnPeriodo(v.trabajador_id, v.periodo); // relación automática: trabajador + contrato + empresa del periodo
            v.contrato_id = k.id; v.empresa_id = k.empresa_id; v.fecha_pago = null;
            var n = db.insert("liquidaciones", v);
            HR.log({ entidad: "liquidacion", entidad_id: n.id, trabajador_id: n.trabajador_id, empresa_id: n.empresa_id, accion: "Liquidación registrada", detalle: n.id + " · " + U.period(n.periodo) });
            UI.toast("Liquidación " + n.id + " registrada."); nav().go("#/remuneraciones/" + n.id);
          }
        });
      }
    };
  };
})();
