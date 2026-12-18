/* Nexo RR. HH. · componentes de interfaz: iconos, tablas con filtros, formularios, modales, avisos, gráficos y Excel. */
(function () {
  "use strict";
  var HR = window.HR, U = HR.u, esc = U.esc;
  var UI = (HR.ui = {});

  // =====================================================================
  // Iconos (trazo 1.8, estilo uniforme)
  // =====================================================================
  var P = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
    building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
    "user-plus": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
    contract: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/>',
    "file-plus": '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M12 12v6M9 15h6"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    sheet: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 12h8M8 16h8M11 12v8"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    "chev-l": '<path d="m15 18-6-6 6-6"/>', "chev-r": '<path d="m9 18 6-6-6-6"/>', "chev-d": '<path d="m6 9 6 6 6-6"/>',
    "arrow-up": '<path d="m5 12 7-7 7 7M12 19V5"/>', "arrow-down": '<path d="M12 5v14M19 12l-7 7-7-7"/>', "arrow-l": '<path d="m12 19-7-7 7-7M19 12H5"/>',
    sort: '<path d="m7 15 5 5 5-5M7 9l5-5 5 5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    "check-c": '<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    power: '<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M8 16H3v5"/>',
    json: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M10 12a1 1 0 0 0-1 1v1a1 1 0 0 1-1 1 1 1 0 0 1 1 1v1a1 1 0 0 0 1 1M14 18a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1 1 1 0 0 1-1-1v-1a1 1 0 0 0-1-1"/>',
    clip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    folder: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2z"/>',
    trend: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
    cake: '<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20M7 8v3M12 8v3M17 8v3M7 4h.01M12 4h.01M17 4h.01"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    id: '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2"/><path d="M14 10h4M14 14h4M5.5 16.5a3 3 0 0 1 5 0"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
    db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
    printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    swap: '<path d="m16 3 4 4-4 4M20 7H4M8 21l-4-4 4-4M4 17h16"/>',
    money: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
    stop: '<circle cx="12" cy="12" r="10"/><path d="M9 9h6v6H9z"/>',
    sparkle: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3z"/>'
  };
  UI.icon = function (name, cls) {
    return '<svg class="ico' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || "") + "</svg>";
  };
  var I = UI.icon;

  // =====================================================================
  // Piezas pequeñas
  // =====================================================================
  var TONES = {
    "Aprobada": "ok", "Solicitada": "warn", "Rechazada": "bad", "Anulada": "neutral",
    "Vigente": "ok", "Activo": "ok", "Activa": "ok", "Pagada": "ok", "Firmado": "ok", "Recibido": "ok",
    "Por vencer": "warn", "Vacaciones": "info", "Licencia médica": "warn", "Pendiente": "warn", "Pendiente de firma": "warn", "Generada": "info",
    "En incorporación": "violet", "Vencido": "bad", "Anulado": "neutral", "Finalizado": "neutral", "Inactivo": "neutral", "Inactiva": "neutral"
  };
  UI.badge = function (text, tone, extra) {
    return '<span class="badge tone-' + (tone || TONES[text] || "neutral") + '"' + (extra || "") + ">" + esc(text) + "</span>";
  };
  UI.statusBadge = function (text, testid) { return UI.badge(text, null, ' data-testid="' + (testid || "estado") + '" data-estado="' + esc(text) + '"'); };
  UI.avatar = function (name, size, key) {
    return '<span class="avatar ' + (size || "") + '" style="background:' + U.colorFor(key || name) + '" aria-hidden="true">' + esc(U.initials(name)) + "</span>";
  };
  UI.coMark = function (e, size) {
    var name = e ? (e.nombre_fantasia || e.razon_social) : "Todas";
    var color = e ? U.colorFor(e.id + "co") : "#047857";
    return '<span class="co-mark ' + (size || "") + '" style="background:' + color + '" aria-hidden="true">' + esc(e ? U.initials(name) : "★") + "</span>";
  };
  UI.person = function (t, opts) {
    opts = opts || {};
    var name = HR.q.nombre(t);
    var title = opts.href ? '<a class="t" href="' + opts.href + '">' + esc(name) + "</a>" : '<span class="t">' + esc(name) + "</span>";
    return '<div class="person">' + UI.avatar(name, opts.size || "", t.id) + '<div style="min-width:0">' + title + '<span class="s">' + (opts.sub != null ? opts.sub : esc(t.rut)) + "</span></div></div>";
  };
  UI.pageHead = function (o) {
    return '<div class="page-head"><div>' + (o.crumbs ? '<div class="crumbs">' + o.crumbs + "</div>" : "") +
      '<h1 class="page-title" data-testid="titulo-pagina">' + esc(o.title) + "</h1>" + (o.sub ? '<div class="page-sub">' + o.sub + "</div>" : "") +
      '</div><div class="page-actions">' + (o.actions || "") + "</div></div>";
  };
  UI.btn = function (label, o) {
    o = o || {};
    var cls = "btn btn-" + (o.kind || "secondary") + (o.sm ? " btn-sm" : "");
    var attrs = (o.id ? ' id="' + o.id + '"' : "") + (o.testid ? ' data-testid="' + o.testid + '"' : o.id ? ' data-testid="' + o.id + '"' : "") + (o.attrs || "");
    var inner = (o.icon ? I(o.icon, "ico-sm") : "") + "<span>" + esc(label) + "</span>";
    return o.href ? '<a class="' + cls + '" href="' + o.href + '"' + attrs + ">" + inner + "</a>" : '<button type="' + (o.type || "button") + '" class="' + cls + '"' + attrs + ">" + inner + "</button>";
  };
  UI.empty = function (text, icon) { return '<div class="empty">' + I(icon || "folder", "ico-lg") + "<div>" + esc(text) + "</div></div>"; };
  UI.dl = function (items) {
    return '<dl class="dl">' + items.filter(Boolean).map(function (i) {
      return "<div><dt>" + esc(i[0]) + "</dt><dd" + (i[2] ? ' data-testid="' + i[2] + '"' : "") + ">" + (i[1] == null || i[1] === "" ? "—" : i[1]) + "</dd></div>";
    }).join("") + "</dl>";
  };
  UI.dlRows = function (items) {
    return '<dl class="dl-rows">' + items.filter(Boolean).map(function (i) { return "<div><dt>" + esc(i[0]) + "</dt><dd>" + (i[1] == null || i[1] === "" ? "—" : i[1]) + "</dd></div>"; }).join("") + "</dl>";
  };
  UI.card = function (title, body, o) {
    o = o || {};
    return '<section class="card' + (o.cls ? " " + o.cls : "") + '"' + (o.testid ? ' data-testid="' + o.testid + '"' : "") + ">" +
      (title ? '<div class="card-head"><div><h2>' + esc(title) + "</h2>" + (o.sub ? '<div class="sub">' + o.sub + "</div>" : "") + '</div><div class="spacer"></div>' + (o.actions || "") + "</div>" : "") +
      (o.raw ? body : '<div class="card-body">' + body + "</div>") + "</section>";
  };
  UI.tabs = function (tabs, active, hrefFn) {
    return '<nav class="tabs" role="tablist" data-testid="pestanas">' + tabs.map(function (t) {
      var on = t[0] === active;
      return '<a class="tab' + (on ? " on" : "") + '" role="tab" aria-selected="' + on + '" href="' + hrefFn(t[0]) + '" id="tab-' + t[0] + '" data-testid="tab-' + t[0] + '">' +
        (t[2] ? I(t[2], "ico-sm") : "") + esc(t[1]) + (t[3] != null ? '<span class="count">' + t[3] + "</span>" : "") + "</a>";
    }).join("") + "</nav>";
  };
  UI.simpleTable = function (headers, rows, o) {
    o = o || {};
    if (!rows.length) return UI.empty(o.empty || "Sin registros.", o.emptyIcon);
    return '<div class="table-wrap"><table class="table"' + (o.testid ? ' data-testid="' + o.testid + '" id="' + o.testid + '"' : "") + "><thead><tr>" +
      headers.map(function (h) { var c = Array.isArray(h) ? h : [h]; return '<th scope="col"' + (c[1] ? ' class="' + c[1] + '"' : "") + ">" + esc(c[0]) + "</th>"; }).join("") +
      "</tr></thead><tbody>" + rows.join("") + "</tbody></table></div>";
  };
  UI.options = function (list, selected, empty) {
    var sel = selected == null ? "" : String(selected);
    return (empty != null ? '<option value="">' + esc(empty) + "</option>" : "") + list.map(function (o) {
      var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o;
      return '<option value="' + esc(v) + '"' + (String(v) === sel ? " selected" : "") + ">" + esc(l) + "</option>";
    }).join("");
  };

  // =====================================================================
  // Avisos y modales
  // =====================================================================
  UI.toast = function (msg, type) {
    var box = document.getElementById("toasts");
    if (!box) { box = document.createElement("div"); box.id = "toasts"; box.className = "toasts"; box.setAttribute("aria-live", "polite"); document.body.appendChild(box); }
    var t = document.createElement("div");
    t.className = "toast" + (type === "error" ? " error" : "");
    t.setAttribute("role", "status"); t.setAttribute("data-testid", "aviso");
    t.innerHTML = I(type === "error" ? "alert" : "check-c") + "<span>" + esc(msg) + "</span>";
    box.appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; t.style.transition = "opacity .3s"; }, 3800);
    setTimeout(function () { t.remove(); }, 4200);
  };

  // UI.modal({title, body, confirmText, tone, icon, wide, onConfirm(el) -> false para mantener abierto})
  UI.modal = function (o) {
    return new Promise(function (resolve) {
      var back = document.createElement("div");
      back.className = "modal-back";
      var tone = o.tone || "primary";
      var iconTone = tone === "danger" ? "tone-bad" : tone === "warn" ? "tone-warn" : "tone-ok";
      back.innerHTML = '<div class="modal' + (o.wide ? " wide" : "") + '" role="dialog" aria-modal="true" aria-labelledby="modal-titulo" data-testid="modal">' +
        '<div class="modal-head">' + (o.icon ? '<span class="kpi-ico ' + iconTone + '">' + I(o.icon) + "</span>" : "") +
        '<div><h2 id="modal-titulo">' + esc(o.title) + "</h2></div></div>" +
        '<div class="modal-body">' + (o.body || "") + "</div>" +
        '<div class="modal-foot">' + (o.hideCancel ? "" : '<button type="button" class="btn btn-secondary" id="modal-cancelar" data-testid="modal-cancelar">' + esc(o.cancelText || "Cancelar") + "</button>") +
        '<button type="button" class="btn ' + (tone === "danger" ? "btn-danger-solid" : "btn-primary") + '" id="modal-confirmar" data-testid="modal-confirmar">' + esc(o.confirmText || "Confirmar") + "</button></div></div>";
      document.body.appendChild(back);
      var prev = document.activeElement;
      function close(val) { back.remove(); document.removeEventListener("keydown", onKey); if (prev && prev.focus) prev.focus(); resolve(val); }
      function onKey(e) { if (e.key === "Escape") close(null); }
      document.addEventListener("keydown", onKey);
      back.addEventListener("mousedown", function (e) { if (e.target === back) close(null); });
      var cancel = back.querySelector("#modal-cancelar");
      if (cancel) cancel.addEventListener("click", function () { close(null); });
      back.querySelector("#modal-confirmar").addEventListener("click", function () {
        var r = o.onConfirm ? o.onConfirm(back) : true;
        if (r === false) return;
        close(r === undefined ? true : r);
      });
      if (o.onOpen) o.onOpen(back);
      var first = back.querySelector("input, select, textarea") || back.querySelector("#modal-confirmar");
      if (first) first.focus();
    });
  };
  UI.confirm = function (o) { return UI.modal(Object.assign({ icon: o.tone === "danger" ? "alert" : "info" }, o)).then(function (v) { return !!v; }); };

  // =====================================================================
  // Formularios
  // =====================================================================
  function fieldHtml(f, values) {
    var v = values && values[f.name] != null ? values[f.name] : f.value != null ? f.value : "";
    var id = "campo-" + f.name;
    var common = ' id="' + id + '" name="' + f.name + '" data-testid="' + id + '"' + (f.required ? " required" : "") + (f.readonly ? " readonly" : "") +
      (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : "") + (f.attrs || "") + ' aria-describedby="' + id + '-msg"';
    var input;
    if (f.type === "select") {
      input = '<select class="select"' + common + (f.readonly ? " disabled" : "") + ">" + UI.options(f.options || [], v, f.empty === false ? null : (f.empty || "Seleccionar…")) + "</select>" +
        (f.readonly ? '<input type="hidden" name="' + f.name + '" value="' + esc(v) + '">' : "");
    } else if (f.type === "textarea") {
      input = '<textarea class="textarea"' + common + ">" + esc(v) + "</textarea>";
    } else {
      var type = f.type === "rut" ? "text" : f.type === "money" ? "number" : f.type || "text";
      var extra = (f.min != null ? ' min="' + f.min + '"' : "") + (f.max != null ? ' max="' + f.max + '"' : "") + (f.step != null ? ' step="' + f.step + '"' : f.type === "money" ? ' step="1000"' : "");
      if (f.type === "rut") extra += ' data-rut="1" inputmode="text" autocomplete="off" maxlength="12"';
      input = '<input class="input" type="' + type + '"' + common + extra + ' value="' + esc(v) + '">';
    }
    return '<div class="field' + (f.span ? " span-" + f.span : "") + '" data-field="' + f.name + '"' + (f.hidden ? ' hidden' : "") + '><label for="' + id + '">' + esc(f.label) + (f.required ? '<span class="req" aria-hidden="true">*</span>' : "") + "</label>" +
      input + '<span class="help" id="' + id + '-msg">' + esc(f.help || "") + "</span></div>";
  }
  UI.fieldHtml = fieldHtml;
  UI.form = function (o) {
    return '<form class="card" id="' + o.id + '" data-testid="' + o.id + '" novalidate>' + o.sections.map(function (s) {
      return '<div class="form-section"><h3>' + (s.icon ? I(s.icon, "ico-sm") : "") + esc(s.title) + "</h3>" + (s.desc ? "<p>" + esc(s.desc) + "</p>" : "") +
        '<div class="form-grid">' + s.fields.map(function (f) { return fieldHtml(f, o.values); }).join("") + "</div></div>";
    }).join("") + '<div class="form-actions">' + (o.cancelHref ? UI.btn("Cancelar", { href: o.cancelHref, id: "btn-cancelar" }) : "") +
      UI.btn(o.submitLabel || "Guardar", { type: "submit", kind: "primary", icon: "check", id: "btn-guardar" }) + "</div></form>";
  };
  UI.readForm = function (form) {
    var out = {};
    Array.prototype.forEach.call(form.querySelectorAll("[name]"), function (el) {
      if (el.disabled && el.tagName === "SELECT") return;
      var v = el.value.trim();
      if (el.type === "number") v = v === "" ? null : Number(v);
      if (el.getAttribute("data-rut")) v = v ? U.rutFormat(v) : "";
      out[el.name] = v;
    });
    return out;
  };
  UI.showErrors = function (form, errors) {
    Array.prototype.forEach.call(form.querySelectorAll(".field"), function (f) {
      var name = f.getAttribute("data-field"), el = f.querySelector(".input,.select,.textarea"), msg = f.querySelector(".help");
      if (!el || !msg) return;
      if (!msg.hasAttribute("data-help")) msg.setAttribute("data-help", msg.textContent);
      if (errors[name]) { el.classList.add("invalid"); el.setAttribute("aria-invalid", "true"); msg.className = "error-msg"; msg.textContent = errors[name]; }
      else { el.classList.remove("invalid"); el.removeAttribute("aria-invalid"); msg.className = "help"; msg.textContent = msg.getAttribute("data-help"); }
    });
    var firstBad = form.querySelector(".invalid");
    if (firstBad) firstBad.focus();
  };
  // Validación básica según la definición de campos
  UI.validate = function (sections, values) {
    var errors = {};
    sections.forEach(function (s) {
      s.fields.forEach(function (f) {
        var v = values[f.name];
        if (f.hidden) return;
        if (f.required && (v === "" || v == null)) { errors[f.name] = "Este campo es obligatorio."; return; }
        if (v === "" || v == null) return;
        if (f.type === "rut" && !U.rutValid(v)) errors[f.name] = "RUT inválido. Revisa el dígito verificador.";
        if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) errors[f.name] = "Correo electrónico inválido.";
        if ((f.type === "number" || f.type === "money") && (isNaN(v) || (f.min != null && v < f.min))) errors[f.name] = "Ingresa un número válido" + (f.min != null ? " (mínimo " + f.min + ")." : ".");
        if (f.type === "date" && !U.isIso(v)) errors[f.name] = "Fecha inválida.";
      });
    });
    return errors;
  };

  // =====================================================================
  // Listados con búsqueda, filtros, orden, paginación y exportación
  // =====================================================================
  UI._lists = {};
  var PER_PAGE = [10, 25, 50, 100];
  function cmp(a, b) {
    if (a == null && b == null) return 0; if (a == null) return 1; if (b == null) return -1;
    if (typeof a === "string") return a.localeCompare(b, "es", { numeric: true });
    return a < b ? -1 : a > b ? 1 : 0;
  }
  UI.list = function (cfg) {
    var p = cfg.params, nav = HR.nav;
    var q = (p.get("q") || "").trim(), nq = U.norm(q), rutQ = U.rutClean(q);
    var rows = cfg.rows.filter(function (r) {
      if (q) {
        var hay = U.norm(cfg.search.fn(r));
        var rutHay = cfg.search.rut ? U.rutClean(cfg.search.rut(r)) : "";
        if (hay.indexOf(nq) < 0 && !(rutQ.length >= 3 && rutHay.indexOf(rutQ) >= 0)) return false;
      }
      for (var i = 0; i < (cfg.filters || []).length; i++) {
        var f = cfg.filters[i], v = p.get(f.name);
        if (v && !f.test(r, v)) return false;
      }
      return true;
    });
    var sortKey = p.get("orden") || cfg.defaultSort, dir = p.get("dir") || cfg.defaultDir || "asc";
    var col = cfg.columns.filter(function (c) { return c.key === sortKey && c.sort; })[0];
    if (col) {
      var fn = typeof col.sort === "function" ? col.sort : function (r) { return r[col.key]; };
      rows.sort(function (a, b) { return (dir === "desc" ? -1 : 1) * cmp(fn(a), fn(b)); });
    }
    var ppRaw = p.get("por_pagina") || String(cfg.perPage || 10), showAll = ppRaw === "todos";
    var perPage = showAll ? Math.max(rows.length, 1) : parseInt(ppRaw, 10);
    if (!showAll && PER_PAGE.indexOf(perPage) < 0) perPage = 10;
    var total = rows.length, pages = Math.max(1, Math.ceil(total / perPage));
    var page = Math.min(Math.max(parseInt(p.get("pagina"), 10) || 1, 1), pages);
    var start = (page - 1) * perPage, slice = rows.slice(start, start + perPage);
    UI._lists[cfg.id] = { rows: rows, cfg: cfg };

    var id = cfg.id;
    var filtersHtml = (cfg.filters || []).map(function (f) {
      var v = p.get(f.name) || "";
      if (f.type === "hidden") return v ? '<input type="hidden" name="' + f.name + '" value="' + esc(v) + '" data-testid="filtro-' + f.name + '">' : "";
      var lbl = '<label for="filtro-' + f.name + '">' + esc(f.label) + "</label>";
      if (f.type === "text") return '<div class="field"><' + lbl.slice(1) + '<input class="input" type="text" id="filtro-' + f.name + '" name="' + f.name + '" value="' + esc(v) + '" placeholder="' + esc(f.placeholder || "") + '" data-testid="filtro-' + f.name + '" autocomplete="off"></div>';
      if (f.type === "date") return '<div class="field"><' + lbl.slice(1) + '<input class="input js-auto" type="date" id="filtro-' + f.name + '" name="' + f.name + '" value="' + esc(v) + '" data-testid="filtro-' + f.name + '"></div>';
      return '<div class="field' + (f.wide ? " w-lg" : "") + '">' + lbl + '<select class="select js-auto" id="filtro-' + f.name + '" name="' + f.name + '" data-testid="filtro-' + f.name + '">' +
        UI.options(f.options, v, f.all || "Todos") + "</select></div>";
    }).join("");
    var active = (cfg.filters || []).filter(function (f) { return p.get(f.name); });
    var chips = active.map(function (f) {
      var label;
      if (f.chip) label = f.chip(p.get(f.name));
      else if (f.type === "date") label = U.date(p.get(f.name));
      else if (f.options) { label = (f.options.filter(function (o) { return String(Array.isArray(o) ? o[0] : o) === p.get(f.name); })[0]); label = Array.isArray(label) ? label[1] : label; }
      label = label || p.get(f.name);
      var ch = {}; ch[f.name] = null; ch.pagina = null;
      return '<span class="filter-chip" data-testid="filtro-activo">' + esc(f.label) + ": " + esc(label) + '<a href="' + nav.hrefWith(ch) + '" aria-label="Quitar filtro ' + esc(f.label) + '">' + I("x", "ico-xs") + "</a></span>";
    }).join("");
    if (q) chips = '<span class="filter-chip" data-testid="filtro-activo">Búsqueda: «' + esc(q) + '»<a href="' + nav.hrefWith({ q: null, pagina: null }) + '" aria-label="Quitar búsqueda">' + I("x", "ico-xs") + "</a></span>" + chips;

    var head = cfg.columns.map(function (c) {
      if (!c.sort) return '<th scope="col"' + (c.cls ? ' class="' + c.cls + '"' : "") + ">" + esc(c.label) + "</th>";
      var on = sortKey === c.key, next = on && dir === "asc" ? "desc" : "asc";
      return '<th scope="col"' + (c.cls ? ' class="' + c.cls + '"' : "") + ' aria-sort="' + (on ? (dir === "asc" ? "ascending" : "descending") : "none") + '"><a class="th-sort' + (on ? " on" : "") +
        '" href="' + nav.hrefWith({ orden: c.key, dir: next, pagina: null }) + '" id="ordenar-' + c.key + '" data-testid="ordenar-' + c.key + '" data-dir="' + (on ? dir : "") + '">' + esc(c.label) +
        I(on ? (dir === "asc" ? "arrow-up" : "arrow-down") : "sort", "ico-xs") + "</a></th>";
    }).join("");
    var body = slice.map(function (r) {
      return '<tr data-testid="fila-' + cfg.rowName + '" data-id="' + esc(r.id) + '"' + (cfg.rowAttrs ? " " + cfg.rowAttrs(r) : "") + ">" +
        cfg.columns.map(function (c) { return "<td" + (c.cls ? ' class="' + c.cls + '"' : "") + ' data-col="' + c.key + '">' + c.render(r) + "</td>"; }).join("") + "</tr>";
    }).join("");

    var pagesHtml = "";
    for (var n = 1; n <= pages; n++) {
      if (n === 1 || n === pages || Math.abs(n - page) <= 1) pagesHtml += '<a class="pg' + (n === page ? " on" : "") + '" href="' + nav.hrefWith({ pagina: n }) + '" id="pagina-' + n + '" data-testid="pagina-' + n + '"' + (n === page ? ' aria-current="page"' : "") + ">" + n + "</a>";
      else if (Math.abs(n - page) === 2) pagesHtml += '<span class="pg off">…</span>';
    }
    var prev = page > 1 ? '<a class="pg" href="' + nav.hrefWith({ pagina: page - 1 }) + '" id="pagina-anterior" data-testid="pagina-anterior" aria-label="Página anterior">' + I("chev-l", "ico-sm") + "</a>"
      : '<span class="pg off" id="pagina-anterior" data-testid="pagina-anterior" aria-disabled="true">' + I("chev-l", "ico-sm") + "</span>";
    var next = page < pages ? '<a class="pg" href="' + nav.hrefWith({ pagina: page + 1 }) + '" id="pagina-siguiente" data-testid="pagina-siguiente" aria-label="Página siguiente">' + I("chev-r", "ico-sm") + "</a>"
      : '<span class="pg off" id="pagina-siguiente" data-testid="pagina-siguiente" aria-disabled="true">' + I("chev-r", "ico-sm") + "</span>";

    var json = cfg.dataJson ? '<script type="application/json" id="datos-' + id + '" data-testid="datos-' + id + '" data-total="' + total + '">' + JSON.stringify(rows.map(cfg.dataJson)).replace(/</g, "\\u003c") + "</script>" : "";
    return UI.scopeNotice() + '<section class="card" data-testid="listado-' + id + '">' + json +
      '<form class="toolbar" data-list-form="' + id + '" role="search" data-testid="filtros-' + id + '">' +
        '<input type="hidden" name="orden" value="' + esc(p.get("orden") || "") + '"><input type="hidden" name="dir" value="' + esc(p.get("dir") || "") + '"><input type="hidden" name="por_pagina" value="' + esc(p.get("por_pagina") || "") + '">' +
        '<div class="field search"><label for="buscar" class="sr-only">Buscar</label>' + I("search", "ico-sm") +
          '<input class="input" type="search" id="buscar" name="q" value="' + esc(q) + '" placeholder="' + esc(cfg.search.placeholder) + '" data-testid="buscar" autocomplete="off"></div>' +
        filtersHtml +
        '<div class="toolbar-actions">' + UI.btn("Buscar", { type: "submit", icon: "search", id: "btn-buscar" }) +
          UI.btn("Exportar a Excel", { kind: "excel", icon: "sheet", id: "btn-exportar-excel", attrs: ' data-export-list="' + id + '"' }) + "</div>" +
      "</form>" +
      '<div class="result-bar"><span id="total-resultados" data-testid="total-resultados" data-total="' + total + '">' + U.plural(total, cfg.unit[0], cfg.unit[1]) + "</span>" +
        (chips ? '<span class="muted">·</span>' + chips + '<a href="' + nav.hrefWith(clearAll(cfg)) + '" class="link-btn" data-testid="btn-limpiar-filtros" id="btn-limpiar-filtros">Limpiar filtros</a>' : "") + "</div>" +
      (total ? '<div class="table-wrap"><table class="table" id="tabla-' + id + '" data-testid="tabla-' + id + '"><thead><tr>' + head + "</tr></thead><tbody>" + body + "</tbody></table></div>"
        : '<div data-testid="sin-resultados">' + UI.empty(cfg.empty || "No hay registros que coincidan con la búsqueda.", "search") + "</div>") +
      '<div class="pager" id="paginacion" data-testid="paginacion" data-pagina="' + page + '" data-paginas="' + pages + '" data-total="' + total + '">' +
        '<div class="row"><span data-testid="paginacion-info">Mostrando ' + (total ? start + 1 : 0) + "–" + Math.min(start + perPage, total) + " de " + total + "</span>" +
        '<label class="row" style="gap:6px"><span>Filas</span><select class="select sm js-per-page" id="filas-por-pagina" data-testid="filas-por-pagina" aria-label="Filas por página">' + UI.options(PER_PAGE.concat([["todos", "Todas"]]), showAll ? "todos" : perPage) + "</select></label></div>" +
        '<nav aria-label="Paginación">' + prev + pagesHtml + next + "</nav></div></section>";
  };
  // Aviso visible cuando la empresa elegida en la barra superior acota lo que se muestra
  UI.scopeNotice = function () {
    var S = HR.session, co = S.company();
    if (!co) return "";
    if (!S.canSeeAll()) return '<div class="scope-note" data-testid="aviso-alcance" data-empresa="' + co.id + '">' + I("building", "ico-sm") + "<span>Información de <strong>" + esc(co.razon_social) + "</strong> (la empresa asociada a tu usuario).</span></div>";
    return '<div class="scope-note warn" data-testid="aviso-alcance" data-empresa="' + co.id + '">' + I("info", "ico-sm") + "<span>Mostrando solo <strong>" + esc(co.razon_social) + "</strong>, según la empresa elegida en la barra superior.</span>" +
      '<button type="button" class="btn btn-sm btn-secondary" data-action="set-company" data-id="todas" data-keep="1" id="btn-ver-todas-empresas" data-testid="btn-ver-todas-empresas">' + I("layers", "ico-sm") + "<span>Ver todas las empresas</span></button></div>";
  };
  function clearAll(cfg) {
    var ch = { q: null, pagina: null };
    (cfg.filters || []).forEach(function (f) { ch[f.name] = null; });
    return ch;
  }

  // =====================================================================
  // Excel (SheetJS)
  // =====================================================================
  // cols: [{label, get(row), type: 'text'|'date'|'money'|'int'|'number', width}]
  UI.exportExcel = function (fileBase, sheetName, cols, rows, info) {
    return UI.exportWorkbook(fileBase, [{ name: sheetName, cols: cols, rows: rows }], info, sheetName);
  };
  // Libro con varias hojas: sheets [{name, cols, rows}]
  UI.exportWorkbook = function (fileBase, sheets, info, title) {
    if (!window.XLSX) { UI.toast("No se pudo cargar la librería de Excel (SheetJS).", "error"); return; }
    var X = window.XLSX, wb = X.utils.book_new(), total = 0;
    sheets.forEach(function (s) { X.utils.book_append_sheet(wb, buildSheet(X, s.cols, s.rows), s.name.slice(0, 31)); total += s.rows.length; });
    var u = HR.session.user(), co = HR.session.company();
    var meta = [["Plataforma", "Nexo RR. HH. (simulación, datos ficticios)"], ["Reporte", title || sheets[0].name], ["Generado", U.now()],
      ["Usuario", u ? u.nombre + " (" + u.rol + ")" : ""], ["Empresa", co ? co.razon_social : "Todas las empresas"], ["Registros", sheets.length > 1 ? sheets.map(function (s) { return s.name + ": " + s.rows.length; }).join(" · ") : total]];
    (info || []).forEach(function (i) { meta.push(i); });
    var wsInfo = X.utils.aoa_to_sheet(meta);
    wsInfo["!cols"] = [{ wch: 16 }, { wch: 70 }];
    X.utils.book_append_sheet(wb, wsInfo, "Información");
    var file = fileBase + "_" + U.stamp() + ".xlsx";
    X.writeFile(wb, file, { compression: true });
    UI.toast("Archivo «" + file + "» descargado.");
    return file;
  };
  function buildSheet(X, cols, rows) {
    var aoa = [cols.map(function (c) { return c.label; })];
    rows.forEach(function (r) {
      aoa.push(cols.map(function (c) {
        var v = c.get(r);
        if (v == null || v === "") return null;
        if (c.type === "date") return U.isIso(v) ? U.toDays(v) + 25569 : v; // número de serie de Excel
        return v;
      }));
    });
    var ws = X.utils.aoa_to_sheet(aoa);
    cols.forEach(function (c, ci) {
      if (!c.type || c.type === "text") return;
      var fmt = c.type === "date" ? "dd-mm-yyyy" : c.type === "money" ? '"$"#,##0' : c.type === "int" ? "#,##0" : "0.0";
      for (var ri = 1; ri < aoa.length; ri++) {
        var ref = X.utils.encode_cell({ r: ri, c: ci });
        if (ws[ref] && typeof ws[ref].v === "number") ws[ref].z = fmt;
      }
    });
    ws["!cols"] = cols.map(function (c) { return { wch: c.width || Math.max(12, c.label.length + 2) }; });
    ws["!autofilter"] = { ref: X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(rows.length, 1), c: cols.length - 1 } }) };
    return ws;
  }
  // Columnas de exportación a partir de una lista de campos [clave, etiqueta, tipo]
  UI.colsFromFields = function (fields) {
    return fields.map(function (f) { return { label: f[1], type: f[2] || "text", width: Math.max(12, f[1].length + 2), get: function (r) { return r[f[0]]; } }; });
  };
  UI.exportList = function (id) {
    var l = UI._lists[id]; if (!l) return;
    var cfg = l.cfg, info = [];
    var p = cfg.params, applied = [];
    if (p.get("q")) applied.push("Búsqueda: " + p.get("q"));
    (cfg.filters || []).forEach(function (f) { if (p.get(f.name)) applied.push(f.label + ": " + p.get(f.name)); });
    info.push(["Filtros", applied.length ? applied.join(" · ") : "Ninguno"]);
    UI.exportExcel(cfg.exportName, cfg.exportSheet, cfg.exportCols, l.rows, info);
  };

  // =====================================================================
  // Gráficos SVG (una serie en verde; estados con etiqueta y color de estado)
  // =====================================================================
  function chartTable(id, headers, rows) {
    return '<details class="chart-table"><summary class="link-btn" data-testid="ver-tabla-' + id + '">Ver tabla</summary>' +
      UI.simpleTable(headers, rows.map(function (r) { return "<tr>" + r.map(function (c, i) { return "<td" + (i ? ' class="num"' : "") + ">" + c + "</td>"; }).join("") + "</tr>"; }), { testid: "tabla-grafico-" + id }) + "</details>";
  }
  // Barras horizontales: items [[etiqueta, valor, href?]]
  UI.barChart = function (id, items, o) {
    o = o || {};
    if (!items.length) return UI.empty("Sin datos para mostrar.", "chart");
    var fmt = o.fmt || U.int, max = Math.max.apply(null, items.map(function (i) { return i[1]; }).concat([1]));
    var labelW = o.labelW || 150;
    var rows = items.map(function (it) {
      var pct = it[1] > 0 ? Math.max(1.5, (it[1] / max) * 100) : 0;
      return '<div class="hbar' + (it[2] ? " link" : "") + '" data-tip="' + esc("<strong>" + esc(it[0]) + "</strong>" + fmt(it[1]) + (o.unit ? " " + o.unit : "")) + '"' + (it[2] ? ' data-href="' + it[2] + '"' : "") + ">" +
        '<span class="hbar-lbl" title="' + esc(it[0]) + '">' + esc(it[0]) + '</span><span class="hbar-track"><span class="hbar-bar" style="width:' + pct.toFixed(2) + '%"></span></span><span class="hbar-val">' + fmt(it[1]) + "</span></div>";
    }).join("");
    return '<div class="chart" data-testid="grafico-' + id + '"><div class="hbars" role="img" aria-label="' + esc(o.title || "Gráfico de barras") + '" style="--lbl-w:' + labelW + 'px">' + rows + '</div><div class="tooltip" role="tooltip"></div></div>' +
      chartTable(id, [o.labelHead || "Categoría", [o.valueHead || "Cantidad", "num"]], items.map(function (i) { return [esc(i[0]), fmt(i[1])]; }));
  };
  // Línea: points [[etiqueta, valor]]
  UI.lineChart = function (id, points, o) {
    o = o || {};
    var w = 560, h = 210, pl = 36, pr = 14, pt = 14, pb = 28, fmt = o.fmt || U.int;
    var vals = points.map(function (p) { return p[1]; });
    var max = Math.max.apply(null, vals.concat([1])), min = Math.min.apply(null, vals.concat([0]));
    var top = Math.ceil(max * 1.15) || 1, bottom = Math.max(0, Math.floor(min * 0.8));
    if (top - bottom < 4) top = bottom + 4;
    var x = function (i) { return pl + (points.length === 1 ? (w - pl - pr) / 2 : (i * (w - pl - pr)) / (points.length - 1)); };
    var y = function (v) { return pt + (h - pt - pb) * (1 - (v - bottom) / (top - bottom)); };
    var svg = '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc(o.title || "Gráfico de línea") + '">';
    for (var g = 0; g <= 4; g++) {
      var gv = bottom + ((top - bottom) * g) / 4, gy = y(gv);
      svg += '<line x1="' + pl + '" x2="' + (w - pr) + '" y1="' + gy + '" y2="' + gy + '" stroke="var(--grid)" stroke-width="1"/>';
      svg += '<text class="tick" x="' + (pl - 8) + '" y="' + (gy + 4) + '" text-anchor="end">' + fmt(Math.round(gv)) + "</text>";
    }
    var d = points.map(function (p, i) { return (i ? "L" : "M") + x(i).toFixed(1) + "," + y(p[1]).toFixed(1); }).join("");
    svg += '<path d="' + d + 'L' + x(points.length - 1) + "," + y(bottom) + "L" + x(0) + "," + y(bottom) + 'Z" fill="var(--chart-1)" opacity=".08"/>';
    svg += '<path d="' + d + '" fill="none" stroke="var(--chart-1)" stroke-width="2" stroke-linejoin="round"/>';
    svg += '<line class="guide" x1="0" x2="0" y1="' + pt + '" y2="' + (h - pb) + '" stroke="var(--axis)" stroke-width="1" visibility="hidden"/>';
    svg += '<circle class="marker" r="5" fill="var(--chart-1)" stroke="#fff" stroke-width="2" visibility="hidden"/>';
    var band = (w - pl - pr) / Math.max(points.length - 1, 1);
    points.forEach(function (p, i) {
      if (i % (points.length > 8 ? 2 : 1) === 0 || i === points.length - 1) svg += '<text class="tick" x="' + x(i) + '" y="' + (h - 8) + '" text-anchor="middle">' + esc(p[0]) + "</text>";
      svg += '<rect class="hit" x="' + (x(i) - band / 2) + '" y="0" width="' + band + '" height="' + h + '" data-cx="' + x(i) + '" data-cy="' + y(p[1]) + '" data-tip="' + esc("<strong>" + esc(o.tipLabel ? o.tipLabel(p) : p[0]) + "</strong>" + fmt(p[1]) + (o.unit ? " " + o.unit : "")) + '"/>';
    });
    var lp = points[points.length - 1];
    svg += '<text class="val" x="' + (x(points.length - 1) - 4) + '" y="' + (y(lp[1]) - 10) + '" text-anchor="end">' + fmt(lp[1]) + "</text>";
    svg += "</svg>";
    return '<div class="chart line" data-testid="grafico-' + id + '">' + svg + '<div class="tooltip" role="tooltip"></div></div>' +
      chartTable(id, [o.labelHead || "Periodo", [o.valueHead || "Valor", "num"]], points.map(function (p) { return [esc(o.tipLabel ? o.tipLabel(p) : p[0]), fmt(p[1])]; }));
  };
  // Barra segmentada de estados: items [[estado, valor, colorVar]]
  UI.segChart = function (id, items, o) {
    o = o || {};
    var total = items.reduce(function (s, i) { return s + i[1]; }, 0);
    if (!total) return UI.empty("Sin datos para mostrar.", "chart");
    var seg = items.filter(function (i) { return i[1] > 0; }).map(function (i) {
      return '<span style="width:' + ((i[1] / total) * 100).toFixed(2) + "%;background:" + i[2] + '" data-tip="' + esc("<strong>" + esc(i[0]) + "</strong>" + U.int(i[1]) + " · " + U.pct(i[1], total)) + '"></span>';
    }).join("");
    var legend = items.map(function (i) {
      return '<span><i style="background:' + i[2] + '"></i>' + esc(i[0]) + ' <strong data-testid="leyenda-' + id + "-" + U.norm(i[0]).replace(/\s+/g, "-") + '">' + U.int(i[1]) + "</strong> <span class=\"muted\">(" + U.pct(i[1], total) + ")</span></span>";
    }).join("");
    return '<div class="chart" data-testid="grafico-' + id + '"><div class="seg-bar" role="img" aria-label="' + esc(o.title || "Distribución") + '">' + seg + '</div><div class="tooltip" role="tooltip"></div><div class="legend">' + legend + "</div></div>" +
      chartTable(id, [o.labelHead || "Estado", ["Cantidad", "num"], ["%", "num"]], items.map(function (i) { return [esc(i[0]), U.int(i[1]), U.pct(i[1], total)]; }));
  };

  // Interacción de gráficos (tooltip, guía de la línea y clic en barras)
  document.addEventListener("mouseover", function (e) {
    var t = e.target.closest && e.target.closest("[data-tip]");
    if (!t) return;
    var chart = t.closest(".chart"); if (!chart) return;
    var tip = chart.querySelector(".tooltip"), box = chart.getBoundingClientRect(), r = t.getBoundingClientRect();
    tip.innerHTML = t.getAttribute("data-tip");
    var svg = chart.querySelector("svg");
    if (chart.classList.contains("line") && svg) {
      var scale = box.width / svg.viewBox.baseVal.width, cx = +t.getAttribute("data-cx"), cy = +t.getAttribute("data-cy");
      var guide = svg.querySelector(".guide"), marker = svg.querySelector(".marker");
      guide.setAttribute("x1", cx); guide.setAttribute("x2", cx); guide.setAttribute("visibility", "visible");
      marker.setAttribute("cx", cx); marker.setAttribute("cy", cy); marker.setAttribute("visibility", "visible");
      tip.style.left = cx * scale + "px"; tip.style.top = cy * scale + "px";
    } else {
      tip.style.left = r.left - box.left + Math.min(r.width, 260) / 2 + "px"; tip.style.top = r.top - box.top + (t.tagName === "rect" ? r.height / 2 : 0) + "px";
      Array.prototype.forEach.call(chart.querySelectorAll(".bar.hl"), function (b) { b.classList.remove("hl"); });
      if (t.nextElementSibling && t.nextElementSibling.classList.contains("bar")) t.nextElementSibling.classList.add("hl");
    }
    tip.classList.add("on");
  });
  document.addEventListener("mouseout", function (e) {
    var t = e.target.closest && e.target.closest("[data-tip]");
    if (!t || (e.relatedTarget && t.contains(e.relatedTarget))) return;
    var chart = t.closest(".chart"); if (!chart) return;
    chart.querySelector(".tooltip").classList.remove("on");
    Array.prototype.forEach.call(chart.querySelectorAll(".bar.hl"), function (b) { b.classList.remove("hl"); });
    var svg = chart.querySelector("svg");
    if (svg && svg.querySelector(".guide")) { svg.querySelector(".guide").setAttribute("visibility", "hidden"); svg.querySelector(".marker").setAttribute("visibility", "hidden"); }
  });
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-href]");
    if (t && t.closest(".chart")) location.hash = t.getAttribute("data-href");
  });

  // =====================================================================
  // Descarga de archivos de texto (JSON)
  // =====================================================================
  UI.downloadText = function (text, name, mime) {
    var blob = new Blob([text], { type: mime || "application/json" }), url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = name; a.style.display = "none"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
  };
})();
