/* Nexo RR. HH. · módulo de Reportes. Todos los valores se calculan a partir de los datos registrados. */
(function () {
  "use strict";
  var HR = window.HR, U = HR.u, UI = HR.ui, I = UI.icon, esc = U.esc, Q = HR.q, S = HR.session, db = HR.db, CAT = HR.CAT;
  var V = HR.views, A = HR.actions;
  function nav() { return HR.nav; }
  var ST = { "Vigente": "var(--st-good)", "Por vencer": "var(--st-warning)", "Vencido": "var(--st-critical)", "Finalizado": "var(--st-neutral)",
    "Pendiente": "var(--st-warning)", "Generada": "var(--st-info, #2563eb)", "Pagada": "var(--st-good)",
    "Activo": "var(--st-good)", "Inactivo": "var(--st-neutral)", "En incorporación": "var(--st-info, #2563eb)", "Vacaciones": "var(--st-warning)", "Licencia médica": "var(--st-critical)" };

  function col(label, get, type, o) { return Object.assign({ label: label, get: get, type: type || "text" }, o || {}); }
  function fmtCell(c, r) {
    var v = c.get(r);
    if (c.html) return c.html(r);
    if (v == null || v === "") return '<span class="muted">—</span>';
    if (c.type === "money") return U.clp(v);
    if (c.type === "int") return U.int(v);
    if (c.type === "date") return U.date(v);
    if (c.type === "pct") return v + " %";
    return esc(v);
  }
  function count(list, fn) { var m = {}; list.forEach(function (x) { var k = fn(x); m[k] = (m[k] || 0) + 1; }); return m; }
  function avg(list, fn) { return list.length ? Math.round(list.reduce(function (s, x) { return s + (+fn(x) || 0); }, 0) / list.length) : 0; }
  function empresaFilter() { return S.companyId() ? null : { name: "empresa", label: "Empresa", wide: true, all: "Todas", options: S.companies().map(function (e) { return [e.id, e.nombre_fantasia]; }) }; }
  function eidFrom(p) { return S.companyId() || p.get("empresa") || null; }
  function trabajadores(p) { var e = eidFrom(p); return Q.scoped(db.all("trabajadores")).filter(function (t) { return !e || t.empresa_id === e; }); }
  function contratos(p) { var e = eidFrom(p); return Q.scoped(db.all("contratos")).filter(function (c) { return !e || c.empresa_id === e; }); }
  function liquidaciones(p) { var e = eidFrom(p); return Q.scoped(db.all("liquidaciones")).filter(function (l) { return !e || l.empresa_id === e; }); }
  var rutT = function (x) { var t = Q.trabajador(x.trabajador_id); return t ? t.rut : ""; };
  var workerLink = function (t) { return '<a href="#/trabajadores/' + t.id + '">' + esc(Q.nombre(t)) + "</a>"; };
  var contractLink = function (c) { return '<a class="mono" href="#/contratos/' + c.id + '">' + c.id + "</a>"; };

  var REPORTS = [
    { id: "dotacion-empresa", title: "Dotación por empresa", icon: "building", desc: "Trabajadores por empresa y su situación laboral.",
      filters: [{ name: "estado_empresa", label: "Estado de la empresa", options: ["Activa", "Inactiva"] }],
      build: function (p) {
        var rows = S.companies().filter(function (e) { return !p.get("estado_empresa") || e.estado === p.get("estado_empresa"); }).map(function (e) {
          var ts = Q.trabajadoresDe(e.id), cs = Q.contratosEmpresa(e.id).filter(function (c) { return !c.finalizado; });
          return { id: e.id, e: e, total: ts.length, activos: ts.filter(Q.activo).length, inactivos: ts.filter(function (t) { return !Q.activo(t); }).length,
            incorporacion: ts.filter(function (t) { return t.estado_laboral === "En incorporación"; }).length, ausentes: ts.filter(function (t) { return t.estado_laboral === "Vacaciones" || t.estado_laboral === "Licencia médica"; }).length,
            contratos: cs.length, usuarios: Q.usuariosDe(e.id).length, sueldo: avg(ts.filter(Q.activo), function (t) { return t.sueldo_base; }) };
        });
        return {
          chart: UI.barChart("rep-dotacion-empresa", rows.map(function (r) { return [r.e.nombre_fantasia, r.activos, nav().build("/trabajadores", { empresa: r.id, situacion: "activos" })]; }).sort(function (a, b) { return b[1] - a[1]; }), { labelW: 130, unit: "activos", valueHead: "Activos", labelHead: "Empresa" }),
          chartTitle: "Trabajadores activos por empresa",
          cols: [col("Empresa", function (r) { return r.e.razon_social; }, "text", { html: function (r) { return '<a href="#/empresas/' + r.id + '">' + esc(r.e.razon_social) + "</a>"; }, width: 36 }), col("RUT empresa", function (r) { return r.e.rut; }), col("Estado", function (r) { return r.e.estado; }),
            col("Total trabajadores", function (r) { return r.total; }, "int"), col("Activos", function (r) { return r.activos; }, "int"), col("Inactivos", function (r) { return r.inactivos; }, "int"),
            col("En incorporación", function (r) { return r.incorporacion; }, "int"), col("Vacaciones / licencia", function (r) { return r.ausentes; }, "int"), col("Contratos no finalizados", function (r) { return r.contratos; }, "int"),
            col("Usuarios", function (r) { return r.usuarios; }, "int"), col("Sueldo base promedio (activos)", function (r) { return r.sueldo; }, "money")],
          rows: rows, totals: true
        };
      } },
    { id: "estado-trabajadores", title: "Trabajadores activos e inactivos", icon: "users", desc: "Listado de trabajadores según su estado laboral.",
      filters: [empresaFilter, { name: "situacion", label: "Situación", all: "Todas", options: [["activos", "Activos"], ["inactivos", "Inactivos"]] }, { name: "estado", label: "Estado laboral", options: CAT.estadosLaborales }],
      build: function (p) {
        var base = trabajadores(p), sit = p.get("situacion"), est = p.get("estado");
        var rows = base.filter(function (t) { return (!sit || (sit === "activos") === Q.activo(t)) && (!est || t.estado_laboral === est); }).sort(function (a, b) { return (a.apellido_paterno + a.nombres).localeCompare(b.apellido_paterno + b.nombres, "es"); });
        var m = count(rows, function (t) { return t.estado_laboral; });
        return {
          chart: UI.segChart("rep-estado-trabajadores", CAT.estadosLaborales.map(function (s) { return [s, m[s] || 0, ST[s]]; }), { title: "Trabajadores por estado laboral" }), chartTitle: "Distribución por estado laboral",
          cols: [col("Trabajador", function (t) { return Q.nombre(t); }, "text", { html: workerLink, width: 30 }), col("RUT", function (t) { return t.rut; }), col("Empresa", function (t) { return Q.empresaCorta(t.empresa_id); }, "text", { width: 22 }),
            col("Cargo", function (t) { return t.cargo; }, "text", { width: 26 }), col("Área", function (t) { return t.area; }), col("Fecha de ingreso", function (t) { return t.fecha_ingreso; }, "date"), col("Estado laboral", function (t) { return t.estado_laboral; }, "text", { html: function (t) { return UI.badge(t.estado_laboral); } })],
          rows: rows
        };
      } },
    { id: "trabajadores-area", title: "Trabajadores por área", icon: "layers", desc: "Dotación y sueldo promedio de cada área.",
      filters: [empresaFilter, { name: "situacion", label: "Situación", all: "Todas", options: [["activos", "Activos"], ["inactivos", "Inactivos"]] }],
      build: function (p) {
        var sit = p.get("situacion"), base = trabajadores(p).filter(function (t) { return !sit || (sit === "activos") === Q.activo(t); }), g = {};
        base.forEach(function (t) { (g[t.area] = g[t.area] || []).push(t); });
        var rows = Object.keys(g).map(function (a) { var l = g[a]; return { id: a, area: a, total: l.length, activos: l.filter(Q.activo).length, inactivos: l.filter(function (t) { return !Q.activo(t); }).length, cargos: Q.distinct(l, "cargo").length, sueldo: avg(l, function (t) { return t.sueldo_base; }) }; })
          .sort(function (a, b) { return b.total - a.total; });
        return {
          chart: UI.barChart("rep-area", rows.map(function (r) { return [r.area, r.total, nav().build("/trabajadores", { area: r.area, empresa: eidFrom(p) && !S.companyId() ? eidFrom(p) : null })]; }), { labelW: 150, unit: "trabajadores", valueHead: "Trabajadores", labelHead: "Área" }), chartTitle: "Trabajadores por área",
          cols: [col("Área", function (r) { return r.area; }, "text", { width: 24 }), col("Total", function (r) { return r.total; }, "int"), col("Activos", function (r) { return r.activos; }, "int"), col("Inactivos", function (r) { return r.inactivos; }, "int"),
            col("Cargos distintos", function (r) { return r.cargos; }, "int"), col("Sueldo base promedio", function (r) { return r.sueldo; }, "money")],
          rows: rows, totals: true
        };
      } },
    { id: "trabajadores-cargo", title: "Trabajadores por cargo", icon: "briefcase", desc: "Cantidad de personas y sueldo promedio por cargo.",
      filters: [empresaFilter, { name: "area", label: "Área", all: "Todas", options: function (p) { return Q.distinct(trabajadores(p), "area"); } }],
      build: function (p) {
        var base = trabajadores(p).filter(function (t) { return Q.activo(t) && (!p.get("area") || t.area === p.get("area")); }), g = {};
        base.forEach(function (t) { (g[t.cargo] = g[t.cargo] || []).push(t); });
        var rows = Object.keys(g).map(function (c) { var l = g[c]; return { id: c, cargo: c, area: Q.distinct(l, "area").join(", "), total: l.length, min: Math.min.apply(null, l.map(function (t) { return t.sueldo_base; })), max: Math.max.apply(null, l.map(function (t) { return t.sueldo_base; })), sueldo: avg(l, function (t) { return t.sueldo_base; }) }; })
          .sort(function (a, b) { return b.total - a.total || a.cargo.localeCompare(b.cargo, "es"); });
        return {
          chart: UI.barChart("rep-cargo", rows.slice(0, 12).map(function (r) { return [r.cargo, r.total, nav().build("/trabajadores", { cargo: r.cargo })]; }), { labelW: 190, unit: "trabajadores", valueHead: "Trabajadores activos", labelHead: "Cargo" }),
          chartTitle: "Cargos con más trabajadores activos" + (rows.length > 12 ? " (12 principales)" : ""),
          cols: [col("Cargo", function (r) { return r.cargo; }, "text", { width: 30 }), col("Área", function (r) { return r.area; }, "text", { width: 22 }), col("Trabajadores activos", function (r) { return r.total; }, "int"),
            col("Sueldo mínimo", function (r) { return r.min; }, "money"), col("Sueldo máximo", function (r) { return r.max; }, "money"), col("Sueldo promedio", function (r) { return r.sueldo; }, "money")],
          rows: rows
        };
      } },
    { id: "tipos-contrato", title: "Tipos de contrato", icon: "contract", desc: "Distribución de los contratos por modalidad contractual.",
      filters: [empresaFilter, { name: "incluir", label: "Contratos", all: "Solo no finalizados", options: [["todos", "Incluir finalizados"]] }],
      build: function (p) {
        var base = contratos(p).filter(function (c) { return p.get("incluir") === "todos" || !c.finalizado; });
        var rows = CAT.tiposContrato.map(function (tp) {
          var l = base.filter(function (c) { return c.tipo === tp; }), e = count(l, Q.estadoContrato);
          return { id: tp, tipo: tp, total: l.length, vig: e["Vigente"] || 0, pv: e["Por vencer"] || 0, ven: e["Vencido"] || 0, fin: e["Finalizado"] || 0, sueldo: avg(l, function (c) { return c.sueldo; }) };
        }).sort(function (a, b) { return b.total - a.total; });
        return {
          chart: UI.barChart("rep-tipos-contrato", rows.map(function (r) { return [r.tipo, r.total, nav().build("/contratos", { tipo: r.tipo })]; }), { labelW: 120, unit: "contratos", valueHead: "Contratos", labelHead: "Tipo" }), chartTitle: "Contratos por tipo",
          cols: [col("Tipo de contrato", function (r) { return r.tipo; }), col("Total", function (r) { return r.total; }, "int"), col("Vigentes", function (r) { return r.vig; }, "int"), col("Por vencer", function (r) { return r.pv; }, "int"),
            col("Vencidos", function (r) { return r.ven; }, "int"), col("Finalizados", function (r) { return r.fin; }, "int"), col("Sueldo pactado promedio", function (r) { return r.sueldo; }, "money")],
          rows: rows, totals: true
        };
      } },
    { id: "contratos-estado", title: "Contratos por estado", icon: "check-c", desc: "Contratos vigentes, por vencer, vencidos y finalizados.",
      filters: [empresaFilter, { name: "tipo", label: "Tipo de contrato", options: CAT.tiposContrato }, { name: "estado", label: "Estado", options: CAT.estadosContrato }],
      build: function (p) {
        var base = contratos(p).filter(function (c) { return !p.get("tipo") || c.tipo === p.get("tipo"); });
        var m = count(base, Q.estadoContrato);
        var rows = base.filter(function (c) { return !p.get("estado") || Q.estadoContrato(c) === p.get("estado"); }).sort(function (a, b) { return CAT.estadosContrato.indexOf(Q.estadoContrato(a)) - CAT.estadosContrato.indexOf(Q.estadoContrato(b)) || (a.fecha_termino || "9").localeCompare(b.fecha_termino || "9"); });
        return {
          chart: UI.segChart("rep-contratos-estado", CAT.estadosContrato.map(function (s) { return [s, m[s] || 0, ST[s]]; }), { title: "Contratos por estado" }), chartTitle: "Distribución por estado",
          cols: contractCols(), rows: rows
        };
      } },
    { id: "contratos-termino", title: "Contratos por fecha de término", icon: "calendar", desc: "Contratos a plazo que terminan en el rango seleccionado.",
      filters: [empresaFilter, { name: "rango", label: "Rango", all: "Próximos 90 días", options: [["vencidos", "Vencidos sin finalizar"], ["30", "Próximos 30 días"], ["60", "Próximos 60 días"], ["180", "Próximos 180 días"], ["365", "Próximos 12 meses"]] }],
      build: function (p) {
        var r = p.get("rango") || "90";
        var rows = contratos(p).filter(function (c) {
          if (c.finalizado || !c.fecha_termino) return false;
          var d = Q.diasTermino(c); return r === "vencidos" ? d < 0 : d >= 0 && d <= +r;
        }).sort(function (a, b) { return a.fecha_termino.localeCompare(b.fecha_termino); });
        var m = {}; rows.forEach(function (c) { var k = c.fecha_termino.slice(0, 7); m[k] = (m[k] || 0) + 1; });
        return {
          chart: UI.barChart("rep-contratos-termino", Object.keys(m).sort().map(function (k) { return [U.period(k), m[k]]; }), { labelW: 130, unit: "contratos", valueHead: "Contratos", labelHead: "Mes de término" }), chartTitle: "Contratos según mes de término",
          cols: contractCols(true), rows: rows
        };
      } },
    { id: "remuneraciones-periodo", title: "Remuneraciones por periodo", icon: "wallet", desc: "Totales de haberes, descuentos y líquido por mes.",
      filters: [empresaFilter, { name: "estado", label: "Estado de liquidación", options: CAT.estadosLiquidacion }],
      build: function (p) {
        var base = liquidaciones(p).filter(function (l) { return !p.get("estado") || l.estado === p.get("estado"); }), g = {};
        base.forEach(function (l) { (g[l.periodo] = g[l.periodo] || []).push(l); });
        var rows = Object.keys(g).sort().map(function (per) {
          var l = g[per], s = { id: per, periodo: per, n: l.length, imp: 0, hab: 0, desc: 0, liq: 0 };
          l.forEach(function (x) { var r = HR.calc(x); s.imp += r.total_imponible; s.hab += r.total_haberes; s.desc += r.total_descuentos; s.liq += r.liquido; });
          s.prom = Math.round(s.liq / l.length); return s;
        });
        return {
          chart: rows.length ? UI.lineChart("rep-remuneraciones-periodo", rows.map(function (r) { return [U.periodShort(r.periodo), r.liq, r.periodo]; }), { fmt: U.clp, valueHead: "Total líquido", tipLabel: function (x) { return U.period(x[2]); } }) : UI.empty("Sin liquidaciones para los filtros seleccionados.", "chart"),
          chartTitle: "Total líquido por periodo",
          cols: [col("Periodo", function (r) { return r.periodo; }, "text", { html: function (r) { return '<a href="' + nav().build("/remuneraciones", { periodo: r.periodo }) + '">' + U.period(r.periodo) + "</a>"; } }), col("Liquidaciones", function (r) { return r.n; }, "int"),
            col("Total imponible", function (r) { return r.imp; }, "money"), col("Total haberes", function (r) { return r.hab; }, "money"), col("Total descuentos", function (r) { return r.desc; }, "money"), col("Total líquido", function (r) { return r.liq; }, "money"), col("Líquido promedio", function (r) { return r.prom; }, "money")],
          rows: rows.reverse(), totals: true
        };
      } },
    { id: "liquidaciones-estado", title: "Liquidaciones por estado", icon: "check", desc: "Seguimiento de liquidaciones pendientes, generadas y pagadas.",
      filters: [empresaFilter, { name: "periodo", label: "Periodo", all: "Todos", options: function (p) { var s = {}; liquidaciones(p).forEach(function (l) { s[l.periodo] = 1; }); return Object.keys(s).sort().reverse().map(function (x) { return [x, U.period(x)]; }); } }, { name: "estado", label: "Estado", options: CAT.estadosLiquidacion }],
      build: function (p) {
        var base = liquidaciones(p).filter(function (l) { return !p.get("periodo") || l.periodo === p.get("periodo"); }), m = count(base, function (l) { return l.estado; });
        var rows = base.filter(function (l) { return !p.get("estado") || l.estado === p.get("estado"); }).sort(function (a, b) { return b.periodo.localeCompare(a.periodo) || Q.nombreId(a.trabajador_id).localeCompare(Q.nombreId(b.trabajador_id), "es"); });
        return {
          chart: UI.segChart("rep-liquidaciones-estado", CAT.estadosLiquidacion.map(function (s) { return [s, m[s] || 0, ST[s]]; }), { title: "Liquidaciones por estado" }), chartTitle: "Distribución por estado",
          cols: [col("N.º", function (l) { return l.id; }, "text", { html: function (l) { return '<a class="mono" href="#/remuneraciones/' + l.id + '">' + l.id + "</a>"; } }), col("Periodo", function (l) { return l.periodo; }), col("Trabajador", function (l) { return Q.nombreId(l.trabajador_id); }, "text", { width: 30 }),
            col("RUT", rutT), col("Empresa", function (l) { return Q.empresaCorta(l.empresa_id); }, "text", { width: 22 }), col("Líquido", function (l) { return HR.calc(l).liquido; }, "money"),
            col("Estado", function (l) { return l.estado; }, "text", { html: function (l) { return UI.badge(l.estado); } }), col("Fecha de pago", function (l) { return l.fecha_pago; }, "date")],
          rows: rows
        };
      } }
  ];
  function contractCols(withDays) {
    var c = [col("N.º", function (k) { return k.id; }, "text", { html: contractLink }), col("Trabajador", function (k) { return Q.nombreId(k.trabajador_id); }, "text", { width: 30 }), col("RUT", rutT),
      col("Empresa", function (k) { return Q.empresaCorta(k.empresa_id); }, "text", { width: 22 }), col("Tipo", function (k) { return k.tipo; }), col("Cargo", function (k) { return k.cargo; }, "text", { width: 26 }),
      col("Inicio", function (k) { return k.fecha_inicio; }, "date"), col("Término", function (k) { return k.fecha_termino; }, "date")];
    if (withDays) c.push(col("Días para el término", function (k) { return Q.diasTermino(k); }, "int"));
    c.push(col("Estado", function (k) { return Q.estadoContrato(k); }, "text", { html: function (k) { return UI.badge(Q.estadoContrato(k)); } }));
    return c;
  }

  V.reportes = function () {
    var html = UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / Reportes', title: "Reportes", sub: "Informes de gestión calculados con los datos registrados. Cada uno tiene filtros y se puede exportar a Excel." }) +
      '<div class="co-grid" data-testid="lista-reportes">' + REPORTS.map(function (r) {
        return '<a class="co-card" href="#/reportes/' + r.id + '" id="reporte-' + r.id + '" data-testid="reporte-' + r.id + '" style="text-decoration:none;color:inherit"><div class="row" style="gap:12px"><span class="kpi-ico">' + I(r.icon) + '</span><strong style="font-size:15px">' + esc(r.title) + "</strong></div>" +
          '<div class="muted" style="font-size:13px">' + esc(r.desc) + '</div><div class="row" style="gap:6px;color:var(--brand-700);font-weight:600;font-size:13px">Ver reporte ' + I("arrow-right", "ico-xs") + "</div></a>";
      }).join("") + "</div>";
    return { html: html, title: "Reportes" };
  };

  V.reporte = function (tipo) {
    var r = REPORTS.filter(function (x) { return x.id === tipo; })[0];
    if (!r) return V.notFound();
    var p = nav().route.params;
    var filters = r.filters.map(function (f) { return typeof f === "function" ? f() : f; }).filter(Boolean);
    var out = r.build(p);
    HR._report = { def: r, out: out, filters: filters, params: p };
    var fhtml = filters.map(function (f) {
      var opts = typeof f.options === "function" ? f.options(p) : f.options;
      return '<div class="field' + (f.wide ? " w-lg" : "") + '"><label for="filtro-' + f.name + '">' + esc(f.label) + '</label><select class="select js-auto" id="filtro-' + f.name + '" name="' + f.name + '" data-testid="filtro-' + f.name + '">' + UI.options(opts, p.get(f.name), f.all || "Todos") + "</select></div>";
    }).join("");
    function cls(c) { var k = []; if (/money|int/.test(c.type)) k.push("num"); if (/money|int|date/.test(c.type) || /^(RUT|N\.º|Periodo)/.test(c.label)) k.push("nowrap"); return k.length ? ' class="' + k.join(" ") + '"' : ""; }
    var head = out.cols.map(function (c) { return '<th scope="col"' + cls(c) + ">" + esc(c.label) + "</th>"; }).join("");
    var body = out.rows.map(function (row) { return '<tr data-testid="fila-reporte" data-id="' + esc(row.id) + '">' + out.cols.map(function (c) { return "<td" + cls(c) + ">" + fmtCell(c, row) + "</td>"; }).join("") + "</tr>"; }).join("");
    var foot = "";
    if (out.totals && out.rows.length) {
      foot = "<tfoot><tr>" + out.cols.map(function (c, i) {
        if (i === 0) return "<th>Total</th>";
        if (c.type === "int" || (c.type === "money" && !/promedio|mínimo|máximo/i.test(c.label))) return '<th class="num">' + (c.type === "money" ? U.clp : U.int)(out.rows.reduce(function (s, x) { return s + (+c.get(x) || 0); }, 0)) + "</th>";
        return "<th></th>";
      }).join("") + "</tr></tfoot>";
    }
    var html = UI.pageHead({ crumbs: '<a href="#/inicio">Inicio</a> / <a href="#/reportes">Reportes</a> / ' + esc(r.title), title: r.title, sub: esc(r.desc) + (S.company() ? " · " + esc(S.company().razon_social) : ""),
        actions: UI.btn("Imprimir", { icon: "printer", id: "btn-imprimir", attrs: ' onclick="window.print()"' }) }) + UI.scopeNotice() +
      '<section class="card" data-testid="reporte" data-reporte="' + r.id + '"><form class="toolbar" data-list-form="reporte" data-testid="filtros-reporte">' + fhtml +
        '<div class="toolbar-actions">' + UI.btn("Aplicar filtros", { type: "submit", icon: "search", id: "btn-buscar" }) +
        UI.btn("Exportar a Excel", { kind: "excel", icon: "sheet", id: "btn-exportar-excel", attrs: ' data-action="report-export"' }) + "</div></form>" +
        '<div class="result-bar"><span id="total-resultados" data-testid="total-resultados" data-total="' + out.rows.length + '">' + U.plural(out.rows.length, "registro", "registros") + "</span>" +
        (filters.some(function (f) { return p.get(f.name); }) ? '<a class="link-btn" id="btn-limpiar-filtros" data-testid="btn-limpiar-filtros" href="#/reportes/' + r.id + '">Limpiar filtros</a>' : "") + "</div>" +
        '<div class="card-body" style="border-top:1px solid var(--border)"><h3 style="margin:0 0 14px;font-size:14px">' + esc(out.chartTitle) + "</h3>" + out.chart + "</div>" +
        (out.rows.length ? '<div class="table-wrap"><table class="table" id="tabla-reporte" data-testid="tabla-reporte"><thead><tr>' + head + "</tr></thead><tbody>" + body + "</tbody>" + foot + "</table></div>"
          : '<div data-testid="sin-resultados">' + UI.empty("No hay registros para los filtros seleccionados.", "search") + "</div>") +
      "</section>";
    return { html: html, title: r.title };
  };

  A["report-export"] = function () {
    var R = HR._report; if (!R) return;
    var applied = R.filters.filter(function (f) { return R.params.get(f.name); }).map(function (f) { return f.label + ": " + R.params.get(f.name); });
    var cols = R.out.cols.map(function (c) { return { label: c.label, get: c.get, type: c.type === "pct" ? "number" : c.type, width: c.width }; });
    UI.exportExcel("reporte_" + R.def.id.replace(/-/g, "_"), R.def.title, cols, R.out.rows, [["Filtros", applied.length ? applied.join(" · ") : "Ninguno"]]);
  };
})();
