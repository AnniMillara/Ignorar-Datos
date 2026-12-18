/* Nexo RR. HH. · núcleo: utilidades, datos (JSON + localStorage), sesión, permisos, relaciones y cálculos. */
(function () {
  "use strict";
  var HR = (window.HR = window.HR || {});

  // =====================================================================
  // Utilidades
  // =====================================================================
  var U = (HR.u = {});
  var DAY = 86400000;
  var TZ = "America/Santiago";
  var MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  U.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  U.norm = function (s) { return String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); };
  U.cap = function (s) { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); };
  U.pad = function (n, w) { return String(n).padStart(w || 2, "0"); };
  U.clone = function (o) { return JSON.parse(JSON.stringify(o)); };

  // ---- RUT
  U.rutClean = function (r) { return String(r || "").replace(/[^0-9kK]/g, "").toUpperCase(); };
  U.rutDv = function (body) {
    var s = 0, m = 2, str = String(body);
    for (var i = str.length - 1; i >= 0; i--) { s += +str[i] * m; m = m === 7 ? 2 : m + 1; }
    var r = 11 - (s % 11);
    return r === 11 ? "0" : r === 10 ? "K" : String(r);
  };
  U.rutValid = function (r) {
    var c = U.rutClean(r);
    if (c.length < 8 || c.length > 9) return false;
    var body = c.slice(0, -1), dv = c.slice(-1);
    return /^\d+$/.test(body) && U.rutDv(body) === dv;
  };
  U.rutFormat = function (r) {
    var c = U.rutClean(r);
    if (c.length < 2) return c;
    var body = c.slice(0, -1).replace(/^0+/, ""), dv = c.slice(-1);
    return body.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "-" + dv;
  };
  U.rutNum = function (r) { return parseInt(U.rutClean(r).slice(0, -1), 10) || 0; };

  // ---- fechas (ISO AAAA-MM-DD, siempre en hora de Chile)
  function parts(date) {
    var p = {};
    new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
      .formatToParts(date).forEach(function (x) { p[x.type] = x.value; });
    return p;
  }
  U.today = function () { var p = parts(new Date()); return p.year + "-" + p.month + "-" + p.day; };
  U.now = function () { var p = parts(new Date()); return p.year + "-" + p.month + "-" + p.day + " " + p.hour + ":" + p.minute; };
  U.stamp = function () { var p = parts(new Date()); return p.year + p.month + p.day + "_" + p.hour + p.minute; };
  U.toDays = function (iso) { if (!iso) return null; var a = iso.split("-"); return Date.UTC(+a[0], +a[1] - 1, +a[2]) / DAY; };
  U.fromDays = function (d) { return new Date(d * DAY).toISOString().slice(0, 10); };
  U.addDays = function (iso, n) { return iso ? U.fromDays(U.toDays(iso) + n) : iso; };
  U.diffDays = function (a, b) { return U.toDays(a) - U.toDays(b); }; // a - b
  U.isIso = function (s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !isNaN(U.toDays(s)); };
  U.date = function (iso) { if (!iso) return "—"; var a = iso.slice(0, 10).split("-"); return a[2] + "-" + a[1] + "-" + a[0]; };
  U.dateLong = function (iso) { if (!iso) return "—"; var a = iso.split("-"); return +a[2] + " de " + MONTHS[+a[1] - 1] + " de " + a[0]; };
  U.currentPeriod = function () { return U.today().slice(0, 7); };
  U.addMonths = function (per, n) {
    var y = +per.slice(0, 4), m = +per.slice(5, 7) - 1 + n;
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    return y + "-" + U.pad(m + 1);
  };
  U.monthDiff = function (a, b) { return (+a.slice(0, 4) - +b.slice(0, 4)) * 12 + (+a.slice(5, 7) - +b.slice(5, 7)); };
  U.period = function (per) { if (!per) return "—"; return U.cap(MONTHS[+per.slice(5, 7) - 1]) + " " + per.slice(0, 4); };
  U.periodShort = function (per) { return U.cap(MONTHS[+per.slice(5, 7) - 1].slice(0, 3)) + " " + per.slice(2, 4); };
  U.lastDayOfMonth = function (per) { var y = +per.slice(0, 4), m = +per.slice(5, 7); return U.fromDays(Date.UTC(y, m, 0) / DAY); };
  U.age = function (iso) {
    if (!iso) return null; var t = U.today();
    var a = +t.slice(0, 4) - +iso.slice(0, 4);
    if (t.slice(5) < iso.slice(5)) a--;
    return a;
  };
  U.seniority = function (iso) {
    if (!iso) return "—";
    var days = U.diffDays(U.today(), iso);
    if (days < 0) return "Ingresa el " + U.date(iso);
    var y = Math.floor(days / 365.25), m = Math.floor((days - y * 365.25) / 30.44);
    if (y === 0 && m === 0) return "Menos de un mes";
    return (y ? y + (y === 1 ? " año" : " años") : "") + (y && m ? " y " : "") + (m ? m + (m === 1 ? " mes" : " meses") : "");
  };

  // ---- números
  U.clp = function (n) { var v = Math.round(+n || 0); return (v < 0 ? "-$" : "$") + String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); };
  U.int = function (n) { return String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); };
  U.pct = function (a, b) { return b ? Math.round((a / b) * 100) + " %" : "0 %"; };
  U.plural = function (n, one, many) { return U.int(n) + " " + (n === 1 ? one : many); };

  // ---- identidad visual de personas y empresas
  var AV_COLORS = ["#0f766e", "#047857", "#1d4ed8", "#7c3aed", "#b45309", "#be185d", "#0e7490", "#4d7c0f", "#9a3412", "#374151"];
  U.initials = function (name) {
    var w = String(name || "?").replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ ]/g, " ").trim().split(/\s+/);
    return ((w[0] || "?")[0] + (w.length > 1 ? w[w.length > 2 ? 2 : 1][0] : "")).toUpperCase();
  };
  U.colorFor = function (key) {
    var h = 0, s = String(key || "");
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return AV_COLORS[h % AV_COLORS.length];
  };

  // ---- parámetros de URL
  U.params = function (obj) {
    var p = new URLSearchParams();
    Object.keys(obj || {}).forEach(function (k) { var v = obj[k]; if (v !== "" && v != null) p.set(k, v); });
    return p;
  };

  // =====================================================================
  // Base de datos en el navegador (JSON iniciales + localStorage)
  // =====================================================================
  var DB_KEY = "nexo_rrhh_datos_v1";
  var COLLECTIONS = ["empresas", "usuarios", "trabajadores", "contratos", "anexos", "liquidaciones", "ausencias", "documentos"];
  var OPTIONAL = ["ausencias"]; // colecciones agregadas después: se crean vacías en datos o respaldos antiguos
  var PREFIX = { empresas: ["EMP-", 3], usuarios: ["USR-", 3], trabajadores: ["TRB-", 4], contratos: ["CTR-", 4], anexos: ["ANX-", 4], liquidaciones: ["LIQ-", 4], ausencias: ["AUS-", 4], documentos: ["DOC-", 4], auditoria: ["AUD-", 5] };
  var DATE_FIELDS = {
    empresas: ["fecha_registro"], usuarios: ["fecha_creacion"], trabajadores: ["fecha_ingreso"],
    contratos: ["fecha_inicio", "fecha_termino", "fecha_finalizacion"], anexos: ["fecha_emision"],
    liquidaciones: ["fecha_pago"], ausencias: ["fecha_inicio", "fecha_fin", "fecha_solicitud"], documentos: ["fecha"]
  };
  function migrate(obj) {
    if (obj && typeof obj === "object") OPTIONAL.forEach(function (c) { if (!Array.isArray(obj[c])) obj[c] = []; });
    return obj;
  }
  var db = (HR.db = { state: null, COLLECTIONS: COLLECTIONS });

  function fetchJson(name) {
    return fetch("data/" + name + ".json", { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("No se pudo leer data/" + name + ".json (" + r.status + ")");
      return r.json();
    });
  }

  // Desplaza las fechas de los datos iniciales para que meta.fecha_base coincida con hoy.
  function shiftSeed(raw) {
    var meta = raw.meta, today = U.today();
    var days = U.diffDays(today, meta.fecha_base), months = U.monthDiff(today.slice(0, 7), meta.fecha_base.slice(0, 7));
    COLLECTIONS.forEach(function (c) {
      (raw[c] || []).forEach(function (row) {
        (DATE_FIELDS[c] || []).forEach(function (f) { if (row[f]) row[f] = U.addDays(row[f], days); });
        if (c === "anexos" && row.cambios && row.cambios.nueva_fecha_termino) row.cambios.nueva_fecha_termino = U.addDays(row.cambios.nueva_fecha_termino, days);
        if (c === "liquidaciones") {
          row.periodo = U.addMonths(row.periodo, months);
          if (row.fecha_pago) row.fecha_pago = U.lastDayOfMonth(row.periodo).slice(0, 8) + "28";
        }
      });
    });
    return raw;
  }

  db.loadSeed = function () {
    var names = ["meta"].concat(COLLECTIONS);
    return Promise.all(names.map(fetchJson)).then(function (list) {
      var raw = {};
      names.forEach(function (n, i) { raw[n] = list[i]; });
      shiftSeed(raw);
      var state = { version: 1, origen: "Datos iniciales", creado: U.now(), parametros: raw.meta.parametros, auditoria: [] };
      COLLECTIONS.forEach(function (c) { state[c] = raw[c]; });
      return state;
    });
  };
  db.validate = function (obj) {
    if (!obj || typeof obj !== "object") return "El archivo no contiene un objeto JSON.";
    for (var i = 0; i < COLLECTIONS.length; i++) {
      if (!Array.isArray(obj[COLLECTIONS[i]])) return "Falta la colección «" + COLLECTIONS[i] + "» o no es una lista.";
    }
    if (!obj.parametros || typeof obj.parametros !== "object") return "Faltan los parámetros («parametros»).";
    return null;
  };
  db.init = function () {
    try {
      var saved = migrate(JSON.parse(localStorage.getItem(DB_KEY)));
      if (saved && !db.validate(saved)) { db.state = saved; if (!saved.auditoria) saved.auditoria = []; return Promise.resolve(saved); }
    } catch (e) { /* datos corruptos: se vuelven a cargar los iniciales */ }
    return db.loadSeed().then(function (s) { db.state = s; db.save(); return s; });
  };
  db.save = function () {
    try { localStorage.setItem(DB_KEY, JSON.stringify(db.state)); }
    catch (e) { HR.ui && HR.ui.toast("No se pudo guardar en el navegador (almacenamiento lleno o bloqueado).", "error"); }
  };
  db.reset = function () { return db.loadSeed().then(function (s) { db.state = s; db.save(); return s; }); };
  db.replace = function (obj) {
    migrate(obj);
    var err = db.validate(obj);
    if (err) throw new Error(err);
    obj.auditoria = Array.isArray(obj.auditoria) ? obj.auditoria : [];
    obj.origen = "Importado el " + U.now();
    db.state = obj; db.save();
  };
  db.exportJson = function () {
    var out = U.clone(db.state);
    out.exportado = U.now();
    return JSON.stringify(out, null, 2);
  };
  db.all = function (c) { return db.state[c] || []; };
  db.get = function (c, id) { var l = db.all(c); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; };
  db.nextId = function (c) {
    var pre = PREFIX[c][0], w = PREFIX[c][1], max = 0;
    (db.state[c] || []).forEach(function (r) { var n = parseInt(String(r.id).replace(pre, ""), 10); if (n > max) max = n; });
    return pre + U.pad(max + 1, w);
  };
  db.insert = function (c, obj) { obj.id = obj.id || db.nextId(c); db.state[c].push(obj); db.save(); return obj; };
  db.update = function (c, id, patch) { var r = db.get(c, id); if (!r) return null; Object.assign(r, patch); db.save(); return r; };
  db.storageSize = function () { try { return (localStorage.getItem(DB_KEY) || "").length; } catch (e) { return 0; } };

  // Registro de auditoría (alimenta el historial de cada ficha)
  HR.log = function (entry) {
    var u = HR.session.user();
    var row = Object.assign({ id: db.nextId("auditoria"), fecha: U.now(), usuario: u ? u.nombre : "Sistema" }, entry);
    db.state.auditoria.push(row);
    db.save();
    return row;
  };

  // =====================================================================
  // Sesión (sessionStorage: dura mientras la pestaña esté abierta)
  // =====================================================================
  var S_KEY = "nexo_rrhh_sesion";
  var session = (HR.session = {});
  function readS() { try { return JSON.parse(sessionStorage.getItem(S_KEY)) || null; } catch (e) { return null; } }
  function writeS(s) { if (s) sessionStorage.setItem(S_KEY, JSON.stringify(s)); else sessionStorage.removeItem(S_KEY); }
  session.user = function () { var s = readS(); return s ? db.get("usuarios", s.usuario_id) : null; };
  session.login = function (identifier, password) {
    var id = U.norm(identifier);
    var u = db.all("usuarios").filter(function (x) { return U.norm(x.email) === id || U.norm(x.username) === id; })[0];
    if (!u || u.password !== password) return { error: "Usuario o contraseña incorrectos." };
    if (u.estado !== "Activo") return { error: "La cuenta está desactivada. Contacta a un administrador." };
    // Por defecto se ven todas las empresas a las que el usuario tiene acceso (el filtro por empresa es opcional)
    writeS({ usuario_id: u.id, empresa: u.empresa_id || "todas" });
    u.ultimo_acceso = U.now(); db.save();
    return { user: u };
  };
  session.logout = function () { writeS(null); };
  session.companies = function () {
    var u = session.user(); if (!u) return [];
    if (!u.empresa_id) return db.all("empresas").slice();
    var e = db.get("empresas", u.empresa_id); return e ? [e] : [];
  };
  session.canSeeAll = function () { var u = session.user(); return !!(u && !u.empresa_id); };
  session.hasCompany = function () { var s = readS(); return !!(s && s.empresa); };
  session.setCompany = function (id) { var s = readS(); if (!s) return; s.empresa = id; writeS(s); };
  // null => todas las empresas
  session.companyId = function () { var s = readS(); if (!s || !s.empresa || s.empresa === "todas") return null; return s.empresa; };
  session.company = function () { var id = session.companyId(); return id ? db.get("empresas", id) : null; };
  // Permiso de acceso a los registros de una empresa (no depende de la empresa elegida en la barra superior).
  // La empresa elegida arriba solo acota los listados (Q.scoped); las fichas siempre se pueden abrir si hay permiso.
  session.canAccess = function (empresaId) { var u = session.user(); return !!u && (!u.empresa_id || u.empresa_id === empresaId); };
  session.inScope = session.canAccess;

  // =====================================================================
  // Roles y permisos
  // =====================================================================
  HR.ROLES = ["Administrador", "Recursos Humanos", "Remuneraciones", "Supervisor", "Consulta"];
  var PERMS = {
    "Administrador":    { inicio: 2, empresas: 2, usuarios: 2, trabajadores: 2, contratos: 2, remuneraciones: 2, reportes: 2, configuracion: 2 },
    "Recursos Humanos": { inicio: 1, empresas: 1, usuarios: 0, trabajadores: 2, contratos: 2, remuneraciones: 1, reportes: 1, configuracion: 1 },
    "Remuneraciones":   { inicio: 1, empresas: 1, usuarios: 0, trabajadores: 1, contratos: 1, remuneraciones: 2, reportes: 1, configuracion: 1 },
    "Supervisor":       { inicio: 1, empresas: 1, usuarios: 0, trabajadores: 1, contratos: 1, remuneraciones: 0, reportes: 1, configuracion: 1 },
    "Consulta":         { inicio: 1, empresas: 1, usuarios: 0, trabajadores: 1, contratos: 1, remuneraciones: 1, reportes: 1, configuracion: 1 }
  };
  HR.ROLE_DESC = {
    "Administrador": "Acceso total a todas las empresas, usuarios y configuración.",
    "Recursos Humanos": "Gestiona trabajadores, contratos y anexos de su empresa.",
    "Remuneraciones": "Gestiona liquidaciones y consulta fichas y contratos.",
    "Supervisor": "Consulta la dotación y los contratos de su empresa.",
    "Consulta": "Acceso de solo lectura a la información de su empresa."
  };
  // nivel: "ver" (1) o "editar" (2)
  HR.can = function (modulo, nivel) {
    var u = session.user(); if (!u) return false;
    var p = (PERMS[u.rol] || {})[modulo] || 0;
    return p >= (nivel === "editar" ? 2 : 1);
  };

  // =====================================================================
  // Catálogos
  // =====================================================================
  HR.CAT = {
    tiposEmpresa: ["SpA", "S.A.", "Ltda.", "EIRL", "Sociedad colectiva"],
    regiones: ["Arica y Parinacota", "Tarapacá", "Antofagasta", "Atacama", "Coquimbo", "Valparaíso", "Metropolitana de Santiago",
      "Libertador General Bernardo O'Higgins", "Maule", "Ñuble", "Biobío", "La Araucanía", "Los Ríos", "Los Lagos",
      "Aysén del General Carlos Ibáñez del Campo", "Magallanes y de la Antártica Chilena"],
    nacionalidades: ["Chilena", "Argentina", "Boliviana", "Colombiana", "Ecuatoriana", "Haitiana", "Peruana", "Venezolana", "Otra"],
    estadosCiviles: ["Soltero/a", "Casado/a", "Conviviente civil", "Divorciado/a", "Viudo/a"],
    jornadas: ["Completa", "Parcial", "Turnos", "Art. 22 (sin límite de jornada)"],
    modalidades: ["Presencial", "Híbrida", "Remota"],
    estadosLaborales: ["Activo", "Vacaciones", "Licencia médica", "En incorporación", "Inactivo"],
    afps: ["Capital", "Cuprum", "Habitat", "Modelo", "PlanVital", "Provida", "Uno"],
    salud: ["Fonasa", "Isapre"],
    tiposRemuneracion: ["Fija", "Variable", "Mixta"],
    bancos: ["Banco Andino Demo", "Banco Litoral Demo", "Banco Austral Demo", "Banco Metropolitano Demo"],
    tiposCuenta: ["Cuenta corriente", "Cuenta vista", "Cuenta de ahorro"],
    tiposContrato: ["Plazo fijo", "Indefinido", "Obra o faena", "Part-time", "Temporada"],
    estadosContrato: ["Vigente", "Por vencer", "Vencido", "Finalizado"],
    causales: ["Art. 159 N.º 1 · Mutuo acuerdo de las partes", "Art. 159 N.º 2 · Renuncia voluntaria", "Art. 159 N.º 4 · Vencimiento del plazo",
      "Art. 159 N.º 5 · Conclusión del trabajo o servicio", "Art. 161 · Necesidades de la empresa", "Art. 160 · Causales disciplinarias"],
    tiposAnexo: ["Prórroga de plazo", "Cambio de remuneración", "Cambio de jornada", "Cambio de cargo", "Teletrabajo", "Otro"],
    estadosAnexo: ["Firmado", "Pendiente de firma", "Anulado"],
    estadosLiquidacion: ["Pendiente", "Generada", "Pagada"],
    tiposDocumento: ["Identificación", "Previsión", "Salud", "Antecedentes", "Contractual", "Capacitación", "Otro"],
    estadosDocumento: ["Recibido", "Pendiente"],
    tiposAusencia: ["Vacaciones", "Permiso con goce de sueldo", "Permiso sin goce de sueldo", "Licencia médica"],
    estadosAusencia: ["Solicitada", "Aprobada", "Rechazada", "Anulada"]
  };

  // =====================================================================
  // Consultas y relaciones
  // =====================================================================
  var Q = (HR.q = {});
  Q.empresa = function (id) { return db.get("empresas", id); };
  Q.empresaNombre = function (id) { var e = Q.empresa(id); return e ? e.razon_social : "—"; };
  Q.empresaCorta = function (id) { var e = Q.empresa(id); return e ? (e.nombre_fantasia || e.razon_social) : "—"; };
  Q.trabajador = function (id) { return db.get("trabajadores", id); };
  Q.nombre = function (t) { return t ? t.nombres + " " + t.apellido_paterno + " " + t.apellido_materno : "—"; };
  Q.nombreCorto = function (t) { return t ? t.nombres.split(" ")[0] + " " + t.apellido_paterno : "—"; };
  Q.nombreId = function (id) { return Q.nombre(Q.trabajador(id)); };
  Q.contratosDe = function (tid) {
    return db.all("contratos").filter(function (c) { return c.trabajador_id === tid; })
      .sort(function (a, b) { return a.fecha_inicio < b.fecha_inicio ? 1 : -1; });
  };
  Q.contratoActual = function (tid) { return Q.contratosDe(tid).filter(function (c) { return !c.finalizado; })[0] || null; };
  Q.anexosDe = function (cid) { return db.all("anexos").filter(function (a) { return a.contrato_id === cid; }).sort(function (a, b) { return a.fecha_emision < b.fecha_emision ? 1 : -1; }); };
  Q.liquidacionesDe = function (tid) { return db.all("liquidaciones").filter(function (l) { return l.trabajador_id === tid; }).sort(function (a, b) { return a.periodo < b.periodo ? 1 : -1; }); };
  Q.documentosDe = function (tid) { return db.all("documentos").filter(function (d) { return d.trabajador_id === tid; }); };
  Q.trabajadoresDe = function (eid) { return db.all("trabajadores").filter(function (t) { return t.empresa_id === eid; }); };
  Q.usuariosDe = function (eid) { return db.all("usuarios").filter(function (u) { return u.empresa_id === eid; }); };
  Q.contratosEmpresa = function (eid) { return db.all("contratos").filter(function (c) { return c.empresa_id === eid; }); };
  Q.activo = function (t) { return t.estado_laboral !== "Inactivo"; };
  Q.diasTermino = function (c) { return c.fecha_termino ? U.diffDays(c.fecha_termino, U.today()) : null; };
  // Estado calculado según fechas y condición del contrato
  Q.estadoContrato = function (c) {
    if (c.finalizado) return "Finalizado";
    if (!c.fecha_termino) return "Vigente";
    var d = Q.diasTermino(c);
    if (d < 0) return "Vencido";
    if (d <= 30) return "Por vencer";
    return "Vigente";
  };
  Q.scoped = function (list, key) {
    var c = session.companyId();
    return c ? list.filter(function (r) { return r[key || "empresa_id"] === c; }) : list.slice();
  };
  Q.jefatura = function (t) { return t && t.jefatura_id ? Q.trabajador(t.jefatura_id) : null; };
  Q.equipo = function (tid) { return db.all("trabajadores").filter(function (t) { return t.jefatura_id === tid && Q.activo(t); }); };
  Q.distinct = function (list, key) {
    var s = {}; list.forEach(function (r) { if (r[key]) s[r[key]] = 1; });
    return Object.keys(s).sort(function (a, b) { return a.localeCompare(b, "es"); });
  };
  Q.audit = function (filter) { return db.state.auditoria.filter(filter).slice().reverse(); };

  // Dotación (trabajadores con contrato vigente) al cierre de un periodo AAAA-MM
  Q.dotacionAl = function (per, eid) {
    var fin = U.lastDayOfMonth(per), hoy = U.today(), corte = fin < hoy ? fin : hoy, ids = {};
    db.all("contratos").forEach(function (c) {
      if (eid && c.empresa_id !== eid) return;
      if (c.fecha_inicio > corte) return;
      var hasta = c.finalizado ? c.fecha_finalizacion : c.fecha_termino;
      if (hasta && hasta < corte) return;
      ids[c.trabajador_id] = 1;
    });
    return Object.keys(ids).length;
  };

  // Registros a los que el usuario tiene acceso, sin importar la empresa elegida arriba (búsqueda global)
  Q.accesible = function (list, key) { return list.filter(function (r) { return session.canAccess(r[key || "empresa_id"]); }); };

  // ---- Vacaciones y permisos ---------------------------------------------
  Q.ausenciasDe = function (tid) { return db.all("ausencias").filter(function (a) { return a.trabajador_id === tid; }).sort(function (a, b) { return a.fecha_inicio < b.fecha_inicio ? 1 : -1; }); };
  // Días hábiles (lunes a viernes) entre dos fechas, ambas incluidas. No descuenta feriados (referencial).
  Q.diasHabiles = function (desde, hasta) {
    if (!U.isIso(desde) || !U.isIso(hasta) || hasta < desde) return 0;
    var n = 0, a = U.toDays(desde), b = U.toDays(hasta);
    for (var d = a; d <= b; d++) { var w = new Date(d * 86400000).getUTCDay(); if (w !== 0 && w !== 6) n++; }
    return n;
  };
  // Saldo referencial: 15 días hábiles por año (1,25 por mes completo) desde la fecha de ingreso
  Q.vacaciones = function (t) {
    var meses = 0;
    if (t && t.fecha_ingreso && t.fecha_ingreso <= U.today()) {
      meses = U.monthDiff(U.today().slice(0, 7), t.fecha_ingreso.slice(0, 7));
      if (+U.today().slice(8, 10) < +t.fecha_ingreso.slice(8, 10)) meses--;
      meses = Math.max(0, meses);
    }
    var ganados = Math.round(meses * 1.25 * 100) / 100, tomados = 0, solicitados = 0;
    Q.ausenciasDe(t ? t.id : "").forEach(function (a) {
      if (a.tipo !== "Vacaciones" || (t.fecha_ingreso && a.fecha_inicio < t.fecha_ingreso)) return;
      if (a.estado === "Aprobada") tomados += +a.dias || 0;
      if (a.estado === "Solicitada") solicitados += +a.dias || 0;
    });
    return { meses: meses, ganados: ganados, tomados: tomados, solicitados: solicitados, saldo: Math.round((ganados - tomados) * 100) / 100 };
  };
  // Ausencia aprobada que cubre una fecha (por defecto hoy)
  Q.ausenciaEn = function (tid, fecha) {
    fecha = fecha || U.today();
    return Q.ausenciasDe(tid).filter(function (a) { return a.estado === "Aprobada" && a.fecha_inicio <= fecha && a.fecha_fin >= fecha; })[0] || null;
  };

  // ---- Relaciones contrato / periodo -------------------------------------
  // Contrato que tenía el trabajador durante un periodo AAAA-MM (el más reciente si hay varios)
  Q.contratoEnPeriodo = function (tid, per) {
    if (!/^\d{4}-\d{2}$/.test(per || "")) return null;
    var ini = per + "-01", fin = U.lastDayOfMonth(per);
    return Q.contratosDe(tid).filter(function (c) {
      var hasta = c.finalizado ? c.fecha_finalizacion : c.fecha_termino;
      return c.fecha_inicio <= fin && (!hasta || hasta >= ini);
    }).sort(function (a, b) { return a.fecha_inicio < b.fecha_inicio ? 1 : -1; })[0] || null;
  };
  Q.ultimaLiquidacion = function (tid) { return Q.liquidacionesDe(tid)[0] || null; };

  // Mantiene la ficha alineada con su contrato vigente (cargo, área, sueldo, jornada y horas)
  HR.sincronizarFicha = function (contrato) {
    if (!contrato || contrato.finalizado) return;
    var actual = Q.contratoActual(contrato.trabajador_id);
    if (!actual || actual.id !== contrato.id) return;
    db.update("trabajadores", contrato.trabajador_id, { cargo: contrato.cargo, area: contrato.area, sueldo_base: contrato.sueldo, tipo_jornada: contrato.jornada, horas_semanales: contrato.horas_semanales });
  };

  // ---- Vista consolidada ---------------------------------------------------
  // Un registro plano por contrato con todos sus datos asociados (trabajador, empresa, anexos y liquidaciones).
  // Es la misma estructura que usan la vista consolidada, el Excel y el JSON consolidado.
  HR.CAMPOS_CONTRATO = [
    ["contrato_id", "N.º contrato"], ["estado_contrato", "Estado del contrato"], ["es_contrato_actual", "Contrato actual del trabajador"],
    ["tipo_contrato", "Tipo de contrato"], ["fecha_inicio", "Fecha de inicio", "date"], ["fecha_termino", "Fecha de término", "date"],
    ["dias_para_termino", "Días para el término", "int"], ["fecha_finalizacion", "Fecha de finalización", "date"], ["causal_termino", "Causal de término"],
    ["cargo_contrato", "Cargo (contrato)"], ["area_contrato", "Área (contrato)"], ["jornada", "Jornada"], ["horas_semanales", "Horas semanales", "int"],
    ["sueldo_pactado", "Sueldo pactado", "money"], ["anexos_total", "Anexos", "int"], ["anexos_pendientes", "Anexos pendientes de firma", "int"], ["ultimo_anexo", "Último anexo"],
    ["trabajador_id", "ID trabajador"], ["rut_trabajador", "RUT trabajador"], ["nombre_trabajador", "Nombre del trabajador"],
    ["estado_laboral", "Estado laboral"], ["cargo_actual", "Cargo actual (ficha)"], ["area_actual", "Área actual (ficha)"], ["departamento", "Departamento"],
    ["centro_costo", "Centro de costo"], ["jefatura", "Jefatura directa"], ["fecha_ingreso", "Fecha de ingreso", "date"], ["email_personal", "Correo personal"],
    ["telefono", "Teléfono"], ["afp", "AFP"], ["salud", "Salud"], ["sueldo_base_actual", "Sueldo base actual (ficha)", "money"], ["saldo_vacaciones", "Saldo de vacaciones (días)", "number"],
    ["empresa_id", "ID empresa"], ["rut_empresa", "RUT empresa"], ["razon_social", "Razón social"], ["nombre_fantasia", "Nombre de fantasía"], ["estado_empresa", "Estado de la empresa"],
    ["empresa_actual_trabajador", "Empresa actual del trabajador"],
    ["liquidaciones_total", "Liquidaciones del contrato", "int"], ["ultima_liquidacion_periodo", "Último periodo liquidado"],
    ["ultima_liquidacion_liquido", "Último líquido", "money"], ["ultima_liquidacion_estado", "Estado última liquidación"]
  ];
  Q.registroContrato = function (c) {
    var t = Q.trabajador(c.trabajador_id) || {}, e = Q.empresa(c.empresa_id) || {}, jefe = Q.jefatura(t), est = Q.estadoContrato(c);
    var anexos = Q.anexosDe(c.id), liqs = db.all("liquidaciones").filter(function (l) { return l.contrato_id === c.id; }).sort(function (a, b) { return a.periodo < b.periodo ? 1 : -1; });
    var actual = Q.contratoActual(t.id), ul = liqs[0];
    var r = {
      contrato_id: c.id, estado_contrato: est, es_contrato_actual: !!(actual && actual.id === c.id) ? "Sí" : "No",
      tipo_contrato: c.tipo, fecha_inicio: c.fecha_inicio, fecha_termino: c.fecha_termino || null, dias_para_termino: c.finalizado ? null : Q.diasTermino(c),
      fecha_finalizacion: c.fecha_finalizacion || null, causal_termino: c.causal_termino || null,
      cargo_contrato: c.cargo, area_contrato: c.area, jornada: c.jornada, horas_semanales: c.horas_semanales, sueldo_pactado: c.sueldo,
      anexos_total: anexos.length, anexos_pendientes: anexos.filter(function (a) { return a.estado === "Pendiente de firma"; }).length,
      ultimo_anexo: anexos[0] ? anexos[0].id + " · " + anexos[0].tipo + " (" + anexos[0].estado + ")" : null,
      trabajador_id: t.id || c.trabajador_id, rut_trabajador: t.rut || null, nombre_trabajador: t.id ? Q.nombre(t) : null,
      estado_laboral: t.estado_laboral || null, cargo_actual: t.cargo || null, area_actual: t.area || null, departamento: t.departamento || null,
      centro_costo: t.centro_costo || null, jefatura: jefe ? Q.nombre(jefe) : null, fecha_ingreso: t.fecha_ingreso || null, email_personal: t.email_personal || null,
      telefono: t.telefono || null, afp: t.afp || null, salud: t.salud || null, sueldo_base_actual: t.sueldo_base || null, saldo_vacaciones: t.id ? Q.vacaciones(t).saldo : null,
      empresa_id: c.empresa_id, rut_empresa: e.rut || null, razon_social: e.razon_social || null, nombre_fantasia: e.nombre_fantasia || null, estado_empresa: e.estado || null,
      empresa_actual_trabajador: t.empresa_id ? Q.empresaNombre(t.empresa_id) : null,
      liquidaciones_total: liqs.length, ultima_liquidacion_periodo: ul ? ul.periodo : null, ultima_liquidacion_liquido: ul ? HR.calc(ul).liquido : null, ultima_liquidacion_estado: ul ? ul.estado : null
    };
    if (!HR.can("remuneraciones")) LIQ_KEYS.forEach(function (k) { delete r[k]; });
    return r;
  };
  // Los datos de liquidaciones solo se entregan a perfiles con acceso a Remuneraciones
  var LIQ_KEYS = ["liquidaciones_total", "ultima_liquidacion_periodo", "ultima_liquidacion_liquido", "ultima_liquidacion_estado"];
  HR.camposContrato = function () {
    return HR.can("remuneraciones") ? HR.CAMPOS_CONTRATO : HR.CAMPOS_CONTRATO.filter(function (f) { return LIQ_KEYS.indexOf(f[0]) < 0; });
  };
  // Ficha completa de un trabajador con todas sus relaciones
  Q.fichaCompleta = function (t) {
    return {
      trabajador: t, empresa: Q.empresa(t.empresa_id), jefatura: Q.jefatura(t),
      contrato_actual: Q.contratoActual(t.id), contratos: Q.contratosDe(t.id).map(Q.registroContrato),
      anexos: Q.contratosDe(t.id).reduce(function (a, c) { return a.concat(Q.anexosDe(c.id)); }, []),
      liquidaciones: Q.liquidacionesDe(t.id).map(function (l) { return Object.assign({}, l, HR.calc(l)); }),
      vacaciones: Q.vacaciones(t), ausencias: Q.ausenciasDe(t.id), documentos: Q.documentosDe(t.id),
      historial: Q.audit(function (a) { return a.trabajador_id === t.id; })
    };
  };

  // =====================================================================
  // Cálculo DEMOSTRATIVO de liquidaciones (no es un cálculo legal ni oficial)
  // =====================================================================
  var TRAMOS = [[13.5, 0, 0], [30, 0.04, 0.54], [50, 0.08, 1.74], [70, 0.135, 4.49], [90, 0.23, 11.14], [120, 0.304, 17.8], [310, 0.35, 23.32], [Infinity, 0.4, 38.82]];
  HR.calc = function (l) {
    var p = db.state.parametros, t = Q.trabajador(l.trabajador_id) || {}, c = db.get("contratos", l.contrato_id) || Q.contratoActual(l.trabajador_id) || {};
    var horas = +c.horas_semanales || +t.horas_semanales || 42;
    var base = +l.sueldo_base || 0;
    var valorHora = base / 30 * 7 / horas;
    var horasExtra = Math.round(valorHora * 1.5 * (+l.horas_extra || 0));
    var bonos = +l.bonos || 0;
    var gratTope = Math.round(p.tope_gratificacion_imm * p.imm / 12);
    var grat = Math.min(Math.round((base + horasExtra + bonos) * 0.25), gratTope);
    var imponible = base + horasExtra + bonos + grat;
    var otrosHaberes = +l.otros_haberes || 0;
    var totalHaberes = imponible + otrosHaberes;
    var comision = (p.comisiones_afp || {})[t.afp] || 1;
    var afp = Math.round(imponible * (10 + comision) / 100);
    var salud = Math.round(imponible * 0.07);
    if (t.salud === "Isapre" && t.plan_salud_uf) salud = Math.max(salud, Math.round(t.plan_salud_uf * p.uf));
    var cesantia = c.tipo === "Indefinido" ? Math.round(imponible * 0.006) : 0;
    var tributable = Math.max(0, imponible - afp - Math.round(imponible * 0.07) - cesantia);
    var enUtm = tributable / p.utm, impuesto = 0;
    for (var i = 0; i < TRAMOS.length; i++) { if (enUtm <= TRAMOS[i][0]) { impuesto = Math.max(0, Math.round((enUtm * TRAMOS[i][1] - TRAMOS[i][2]) * p.utm)); break; } }
    var otrosDesc = +l.otros_descuentos || 0;
    var totalDesc = afp + salud + cesantia + impuesto + otrosDesc;
    return {
      sueldo_base: base, horas_extra_monto: horasExtra, bonos: bonos, gratificacion: grat, otros_haberes: otrosHaberes,
      total_imponible: imponible, total_haberes: totalHaberes, afp: afp, afp_tasa: 10 + comision, salud: salud,
      cesantia: cesantia, impuesto: impuesto, otros_descuentos: otrosDesc, total_descuentos: totalDesc,
      liquido: totalHaberes - totalDesc, tributable: tributable
    };
  };

  // =====================================================================
  // Generador de trabajadores de prueba (Configuración > Datos de demostración)
  // =====================================================================
  var G = {
    nf: ["Camila", "Valentina", "Fernanda", "Javiera", "Catalina", "Constanza", "Daniela", "Francisca", "Antonia", "Josefa", "Martina", "Paula", "Carolina", "Macarena", "Isidora", "Natalia", "Sofía", "Florencia", "Trinidad", "Andrea"],
    nm: ["Matías", "Benjamín", "Diego", "Sebastián", "Nicolás", "Joaquín", "Cristóbal", "Felipe", "Vicente", "Tomás", "Rodrigo", "Ignacio", "Gonzalo", "Álvaro", "Pablo", "Maximiliano", "Cristian", "Héctor", "Agustín", "Martín"],
    ap: ["González", "Muñoz", "Rojas", "Díaz", "Pérez", "Soto", "Contreras", "Silva", "Martínez", "Sepúlveda", "Morales", "López", "Fuentes", "Hernández", "Torres", "Araya", "Flores", "Espinoza", "Valenzuela", "Castillo", "Tapia", "Reyes", "Gutiérrez", "Castro", "Pizarro", "Álvarez", "Vásquez", "Carrasco", "Cortés", "Herrera", "Núñez", "Jara", "Vergara", "Rivera", "Figueroa"],
    calles: ["Los Aromos", "Av. Grecia", "Los Carrera", "San Martín", "Av. Libertad", "Calle Freire", "Los Alerces", "Manuel Rodríguez"]
  };
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function newRut() {
    var used = {}; db.all("trabajadores").concat(db.all("usuarios")).forEach(function (x) { used[U.rutClean(x.rut)] = 1; });
    for (;;) { var b = rnd(10500000, 24900000), r = String(b) + U.rutDv(b); if (!used[r]) return U.rutFormat(r); }
  }
  HR.generarTrabajadores = function (n, empresaId) {
    var e = Q.empresa(empresaId); if (!e) throw new Error("Empresa no encontrada");
    var equipo = Q.trabajadoresDe(empresaId);
    var areas = Q.distinct(equipo, "area"); if (!areas.length) areas = ["Operaciones"];
    var hoy = U.today(), creados = [];
    for (var i = 0; i < n; i++) {
      var f = Math.random() < 0.5, nombres = pick(f ? G.nf : G.nm) + " " + pick(f ? G.nf : G.nm);
      var ap = pick(G.ap), am = pick(G.ap), area = pick(areas);
      var ref = equipo.filter(function (t) { return t.area === area; })[0] || equipo[0] || {};
      var tipo = pick(["Indefinido", "Indefinido", "Plazo fijo", "Plazo fijo", "Obra o faena"]);
      var ini = U.addDays(hoy, -rnd(30, 900)), fin = tipo === "Indefinido" ? null : U.addDays(hoy, pick([rnd(1, 30), rnd(31, 300), rnd(31, 300)]));
      var sueldo = Math.round(rnd(560, 1800)) * 1000, salud = pick(["Fonasa", "Fonasa", "Isapre"]);
      var t = db.insert("trabajadores", {
        rut: newRut(), nombres: nombres, apellido_paterno: ap, apellido_materno: am,
        fecha_nacimiento: rnd(1968, 2003) + "-" + U.pad(rnd(1, 12)) + "-" + U.pad(rnd(1, 28)), nacionalidad: "Chilena",
        estado_civil: pick(HR.CAT.estadosCiviles), direccion: pick(G.calles) + " " + rnd(100, 4999), comuna: e.comuna, region: e.region,
        telefono: "+56 9 " + rnd(5000, 9999) + " " + rnd(1000, 9999), email_personal: U.norm(nombres.split(" ")[0] + "." + ap).replace(/\s/g, "") + rnd(1, 99) + "@correo.example",
        empresa_id: empresaId, cargo: ref.cargo || "Asistente", area: area, departamento: ref.departamento || area, centro_costo: ref.centro_costo || "",
        jefatura_id: ref.jefatura_id || null, fecha_ingreso: ini, tipo_jornada: "Completa", horas_semanales: 42, modalidad: "Presencial",
        estado_laboral: "Activo", afp: pick(HR.CAT.afps), salud: salud, plan_salud_uf: salud === "Isapre" ? pick([2.4, 3.1, 4.2]) : null,
        sueldo_base: sueldo, tipo_remuneracion: "Fija", banco: pick(HR.CAT.bancos), tipo_cuenta: pick(HR.CAT.tiposCuenta),
        numero_cuenta: rnd(10, 99) + "-" + rnd(1000000, 9999999), generado: true
      });
      db.insert("contratos", {
        trabajador_id: t.id, empresa_id: empresaId, tipo: tipo, cargo: t.cargo, area: area, fecha_inicio: ini, fecha_termino: fin,
        jornada: "Completa", horas_semanales: 42, sueldo: sueldo, finalizado: false, fecha_finalizacion: null, causal_termino: null, observaciones: "Generado automáticamente"
      });
      creados.push(t);
    }
    HR.log({ entidad: "empresa", entidad_id: empresaId, empresa_id: empresaId, accion: "Generación de datos", detalle: n + " trabajadores de prueba generados con su contrato" });
    return creados;
  };
})();
