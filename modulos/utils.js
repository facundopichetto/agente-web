// Utilidades puras del board FLOS (Ola 1 modularizacion, orden 7353).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Expone `window.FlosUtils` sin estado mutable ni dependencias del DOM.
(function (root) {
  "use strict";

  // ---------- texto, escapado y claves ----------
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function att(s) {
    return String(s).replace(/"/g, "&quot;");
  }

  function unaLinea(t, n) {
    t = String(t || "").replace(/\s+/g, " ").trim();
    return n && t.length > n ? t.slice(0, n - 1) + "\u2026" : t;
  }

  // token o clave suelta: prefijos conocidos, uuid, hex largo, o 24+ chars sin espacios con mayuscula,
  // minuscula y numero. rutas y nombres de archivo no (tienen `.` o arrancan con `/` `~`).
  function esClave(t) {
    t = String(t || "").trim();
    if (!t || /\s/.test(t)) return false;
    if (/^(sk-|sk_|ghp_|gho_|ghs_|github_pat_|xox[abpcsd]-|tskey-|AIza|ya29\.|glpat-|ATATT|shpat_|shpss_)\S{8,}$/.test(t)) return true;
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t)) return true;
    if (/^[0-9a-f]{32,}$/i.test(t)) return true;
    return t.length >= 24 && /^[A-Za-z0-9_\-+\/=]+$/.test(t) && !/^[\/~]/.test(t) &&
           /[A-Z]/.test(t) && /[a-z]/.test(t) && /\d/.test(t);
  }

  function normCita(t) {
    return String(t || "").replace(/\*\*|`/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  }

  function kilo(n) {
    n = n || 0;
    if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
    if (n >= 1000) return Math.round(n / 1000) + "k";
    return String(Math.round(n));
  }

  function clasePct(p) {
    return p >= 80 ? "alto" : p >= 50 ? "med" : "ok";
  }

  function bar(p, ancho) {
    ancho = ancho || 10;
    var v = (p === null || p === undefined) ? null : Math.max(0, Math.min(100, p));
    var n = v === null ? 0 : Math.round(v * ancho / 100);
    var cl = v === null ? "" : clasePct(v);
    return '<span class="bar ' + cl + '"><span class="lleno">' + "\u2588".repeat(n) + '</span>' +
           '<span class="hueco">' + "\u2591".repeat(ancho - n) + '</span></span> ' +
           '<span class="pct ' + (cl || "g") + '">' + (v === null ? "?" : Math.round(v)) + "%</span>";
  }

  // ---------- base64 / binario ----------
  function b64aTexto(b64) {
    var bin = atob(String(b64).replace(/\s/g, "")), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(u);
  }

  function textoAb64(t) {
    var u = new TextEncoder().encode(t), bin = "";
    for (var i = 0; i < u.length; i++) bin += String.fromCharCode(u[i]);
    return btoa(bin);
  }

  function b64uABytes(s) {
    var b = atob(String(s).replace(/-/g, "+").replace(/_/g, "/") + "===".slice((String(s).length + 3) % 4));
    var u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return u;
  }

  function b64a(s) {
    var b = atob(s), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return u;
  }

  // ---------- fechas, horas (Buenos Aires UTC-3, 12h) y duraciones ----------
  var TZ_BA = "America/Argentina/Buenos_Aires";
  var fmtBA = null;
  var fmtDiaBA = null;

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  // el daemon escribe "2026-09-08 04:55:12" en hora de buenos aires (UTC-3, sin horario de verano); safari no
  // parsea eso con new Date(). 1553: se lee como -03:00 y no como la zona del dispositivo
  function fecha(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(s || ""));
    if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] + 3, +m[5], +(m[6] || 0));
    var d = new Date(s).getTime();
    return isNaN(d) ? 0 : d;
  }

  // `h:mm am|pm` en minusculas y sin cero adelante. medianoche `12:00 am`, mediodia `12:00 pm`, 13:05 `1:05 pm`.
  // devuelve "" si no es una hora: esto corre adentro de un render y nunca tiene que explotar.
  function hora12(h, m) {
    if (m === undefined) {
      var mm = /^\s*(\d{1,2}):([0-5]\d)(?::[0-5]\d)?\s*$/.exec(String(h == null ? "" : h));
      if (!mm) return "";
      h = +mm[1]; m = +mm[2];
    }
    h = +h; m = +m;
    if (!(h >= 0 && h <= 23 && m >= 0 && m <= 59)) return "";
    return ((h % 12) || 12) + ":" + pad2(m) + " " + (h < 12 ? "am" : "pm");
  }

  // una hora escrita de cualquier forma (`19:41`, `7:41 pm`, `7:41pm`) -> `7:41 pm`, para poder compararlas
  function norm12(t) {
    t = String(t || "").trim().toLowerCase();
    var mm = /^(\d{1,2}):([0-5]\d)\s*([ap]m)?$/.exec(t);
    if (!mm) return t;
    var h = +mm[1];
    if (mm[3]) { h = h % 12 + (mm[3] === "pm" ? 12 : 0); }
    return hora12(h, +mm[2]) || t;
  }

  function hhmmBA(ms) {
    ms = +ms || 0;
    var d = new Date(ms);
    if (!ms || isNaN(d)) return "";
    try {
      if (!fmtBA) fmtBA = new Intl.DateTimeFormat("es-AR", {timeZone: TZ_BA, hour: "2-digit", minute: "2-digit", hourCycle: "h23"});
      return hora12(fmtBA.format(d).replace(/\D+/, ":").replace(/^(\d):/, "0$1:"));
    } catch (x) {
      return hora12(d.getHours(), d.getMinutes());
    }
  }

  function hhmmDe(m) {
    return hhmmBA(fecha(m && m.iso || ""));
  }

  // 1553: `hh:mm` siempre de buenos aires, sea cual sea la zona del dispositivo
  function desde(iso) {
    return hhmmBA(fecha(iso)) || "--:--";
  }

  function hace(iso) {
    if (!iso) return "?";
    var s = Math.floor((Date.now() - fecha(iso)) / 1000);
    if (s < 0) s = 0;
    if (s < 60) return s + "s";
    if (s < 3600) return Math.floor(s / 60) + "m";
    return Math.floor(s / 3600) + "h";
  }

  // 2132 {dia}: el dia (en buenos aires, no en la zona del dispositivo) de un ms -> `2026-09-19`.
  function diaBA(ms) {
    ms = +ms || 0;
    var d = new Date(ms);
    if (!ms || isNaN(d)) return "";
    try {
      if (!fmtDiaBA) fmtDiaBA = new Intl.DateTimeFormat("en-US", {timeZone: TZ_BA, year: "numeric", month: "2-digit", day: "2-digit"});
      var pp = {};
      fmtDiaBA.formatToParts(d).forEach(function (x) { pp[x.type] = x.value; });
      if (pp.year && pp.month && pp.day) return pp.year + "-" + pad2(+pp.month) + "-" + pad2(+pp.day);
    } catch (x) {}
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function hoyBA() {
    return diaBA(Date.now());
  }

  // `2026-09-19` + n dias, en el calendario (sin zonas: buenos aires no tiene horario de verano)
  function diaMas(dia, n) {
    var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dia || ""));
    if (!p) return "";
    var d = new Date(Date.UTC(+p[1], +p[2] - 1, +p[3]) + (+n || 0) * 86400000);
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }

  function ddmm(dia) {
    var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dia || ""));
    return p ? p[3] + "/" + p[2] : "";
  }

  // la hora de un mensaje del hilo: los de hoy solo la hora (1660), los de otro dia con `dd/mm` adelante
  function selloMsg(iso) {
    var t = fecha(iso), h = desde(iso), d = diaBA(t);
    return (t && d && d !== hoyBA()) ? ddmm(d) + " " + h : h;
  }

  // el texto de la linea separadora del dia que empieza: `ayer`, `hoy` o `dd/mm`
  function etiquetaDia(dia) {
    var hoy = hoyBA();
    if (dia === hoy) return "hoy";
    if (dia === diaMas(hoy, -1)) return "ayer";
    return ddmm(dia);
  }

  function horaLocal(iso) {
    if (!iso) return "";
    var t = fecha(iso);
    if (!t) return "";
    var d = new Date(t), hoy = new Date();
    var dias = ["dom", "lun", "mar", "mie", "jue", "vie", "sab"];
    var mismo = d.toDateString() === hoy.toDateString();
    return (mismo ? "hoy " : dias[d.getDay()] + " ") + desde(iso);
  }

  // duracion compacta, la misma que `chat_estado.fmt_tiempo` (facundo, 2026-09-13): `9s`, `1m 7s`, `1h 2m 5s`,
  // y negativo = se paso: `+3s`.
  function fmtTiempo(s) {
    if (s === null || s === undefined || s === "" || isNaN(+s)) return "";
    var n = Math.round(+s), signo = n < 0 ? "+" : "";
    n = Math.abs(n);
    var h = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), seg = n % 60, p = [];
    if (h) p.push(h + "h");
    if (m) p.push(m + "m");
    if (seg || !(h || m)) p.push(seg + "s");
    return signo + p.join(" ");
  }

  function haceSeg(s) {
    if (s === null || s === undefined) return "?";
    if (s < 60) return Math.round(s) + "s";
    if (s < 3600) return Math.round(s / 60) + "m";
    if (s < 86400) return Math.round(s / 3600) + "h";
    return Math.round(s / 86400) + "d";
  }

  // `hh:mm` si es de hoy, `dd/mm hh:mm` si no
  function horaNoti(n) {
    var f = String((n && n.fecha) || "");
    if (!/^\d{4}-\d\d-\d\d \d\d:\d\d/.test(f)) return "";
    var hoy = new Date(), d = hoy.getFullYear() + "-" + pad2(hoy.getMonth() + 1) + "-" + pad2(hoy.getDate());
    var h = hora12(f.slice(11, 16));
    return f.slice(0, 10) === d ? h : f.slice(8, 10) + "/" + f.slice(5, 7) + " " + h;
  }

  // las horas de un estado `{l, h}`: `{A: "9:58 am"}`, solo de las letras marcadas (1203).
  function horasDe(e) {
    var h = e && e.h || {}, out = {};
    String(e && e.l || "").split("").forEach(function (l) {
      var t = hhmmBA(h[l]);
      if (t) out[l] = t;
    });
    return out;
  }

  // 6949: si una caja de un dia anterior se acepta en otro dia, devuelve `enviada hoy` / `enviada 03/12`
  function diasAccionDe(e, diaMsg) {
    var h = e && e.h || {}, out = {};
    if (!diaMsg) return out;
    String(e && e.l || "").split("").forEach(function (l) {
      var ms = +h[l] || 0;
      if (!ms) return;
      var dH = diaBA(ms);
      if (dH && dH !== diaMsg) out[l] = "enviada " + etiquetaDia(dH);
    });
    return out;
  }

  // lo que se ve de un estado (letras + hora + dia si cruza de fecha)
  function firmaEstado(e, diaMsg) {
    var h = horasDe(e), d = diasAccionDe(e, diaMsg);
    return String(e && e.l || "").split("").sort().map(function (l) {
      return l + "@" + (d[l] ? d[l] + " " : "") + (h[l] || "");
    }).join("|");
  }

  // ---------- urls, markdown-lite, rutas y tablas puras ----------
  var RE_MDLINK = /\[([^\]\n]+)\]\(\s*(https?:\/\/[^)\s]+)\s*\)/g;
  var RE_MDARCH = /\[([^\]\n]+)\]\(\s*(archivo\/[\w][\w.@%+=-]{0,200})\s*\)/g;
  var RE_MDARCH_LOCAL = /\[([^\]\n]+)\]\(\s*archivo-local:(\/[^)\s]+)\s*\)/g;
  var RE_URL = /(https?:\/\/[^\s<>"'`]+)/g;

  function nombreArchivoLimpio(ruta, fallback) {
    var b = String(ruta || "").split("?")[0].split("#")[0].split("/").pop() || "";
    var m = /^[0-9a-f]{12}-(.+)$/i.exec(b);
    return (m && m[1]) || b || String(fallback || "archivo");
  }

  function unLink(u, texto) {
    return '<a href="' + String(u).replace(/"/g, "&quot;") + '" target="_blank" rel="noopener">' +
           (texto === undefined ? u : texto) + "</a>";
  }

  function unArchivoLink(ruta, texto, esLocal) {
    var nom = nombreArchivoLimpio(ruta, texto);
    var etq = (texto === undefined || texto === "") ? nom : texto;
    var attr = esLocal ? 'data-archivo-local="' + att(ruta) + '"' : 'data-archivo="' + att(ruta) + '"';
    return '<a href="#descargar" class="arch-dl" ' + attr + ' data-nombre="' + att(nom) +
           '" title="descargar ' + att(nom) + '">\u2b07 ' + etq + "</a>";
  }

  function enlaces(l) {
    // `;` no se saca como puntuacion final: es el cierre de `&amp;`, que trae casi toda url larga
    var COLA = /(?:[).,:!?]|&quot;|&gt;)+$/;
    var hechos = [];
    var x = String(l).replace(RE_MDLINK, function (m0, texto, u) {
      hechos.push(unLink(u, texto));
      return "\u0002" + (hechos.length - 1) + "\u0002";
    });
    x = x.replace(RE_MDARCH, function (m0, texto, ruta) {
      hechos.push(unArchivoLink(ruta, texto, false));
      return "\u0002" + (hechos.length - 1) + "\u0002";
    });
    x = x.replace(RE_MDARCH_LOCAL, function (m0, texto, ruta) {
      hechos.push(unArchivoLink(ruta, texto, true));
      return "\u0002" + (hechos.length - 1) + "\u0002";
    });
    x = x.replace(RE_URL, function (u) {
      var m = COLA.exec(u), cola = m ? m[0] : "";
      if (cola) u = u.slice(0, u.length - cola.length);
      return unLink(u) + cola;
    });
    return x.replace(/\u0002(\d+)\u0002/g, function (m0, i) { return hechos[+i]; });
  }

  function costos(l) {
    return l.replace(/\$\d+(?:[.,]\d+)?/g, '<span class="costo">$&</span>')
            .replace(/\brc=(\d+)\b/g, function (m0, n) {
              return '<span class="' + (n === "0" ? "ok" : "fallo") + '">' + m0 + "</span>";
            });
  }

  // ruta local vieja del server (`/home/.../tmp/img/x.png`) -> `img/x.png` del buzon
  function srcBuzon(src) {
    var limpio = (src || "").split("?")[0];
    var qs = (src || "").indexOf("?") >= 0 ? src.substring(src.indexOf("?")) : "";
    return (/^[\/~]/.test(limpio) ? "img/" + limpio.split("/").pop() : limpio) + qs;
  }

  function esFila(l) {
    return /^\s*\|.*\|/.test(l);
  }

  function esSepFila(l) {
    return /^[\s|:\-+├┼┤┌┐└┘┬┴─│═╪╞╡]+$/.test(l) && /[-─═]/.test(l);
  }

  // parte por `|`, salvo adentro de un `code`
  function celdas(l) {
    var x = l.trim(), out = [], cur = "", cod = false;
    if (x[0] === "|") x = x.slice(1);
    if (x.slice(-1) === "|") x = x.slice(0, -1);
    for (var k = 0; k < x.length; k++) {
      var ch = x[k];
      if (ch === "`") cod = !cod;
      if (ch === "|" && !cod) { out.push(cur.trim()); cur = ""; } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }

  // ---------- limpieza de texto de notificaciones ----------
  var RE_MARCA_NOTI = /\s*\[forzar:\d{1,5}\]/g;
  var RE_NL_NOTI = /\s*⏎\s*/g;

  function textoNoti(n) {
    return String((n && n.texto) || "").replace(RE_MARCA_NOTI, "");
  }

  function renglonesNoti(t) {
    return String(t || "").replace(RE_NL_NOTI, "\n");
  }

  function tituloNoti(n) {
    var base = String((n && (n.titulo || textoNoti(n))) || "").split(RE_NL_NOTI)[0].replace(/^aviso\s*:\s*/i, "");
    return unaLinea(base, 110);
  }

  function cortoNoti(n) {
    var base = String((n && (n.titulo || textoNoti(n))) || "").split(RE_NL_NOTI)[0].replace(/^aviso\s*:\s*/i, "");
    return unaLinea(base, 140);
  }

  // ---------- marcas [enviado] / [desde] y deteccion de dispositivo ----------
  var DISPOSITIVOS = ["iphone", "ipad", "mac", "android", "pc"];
  var MODOS = ["app", "safari", "navegador"];
  var RE_ENVIADO = /\s*\[enviado:\s*(\d{10,16})\]\s*$/;
  var ADELANTO_ENVIO_MAX_MS = 120000;    // igual que daemon.ADELANTO_ENVIO_MAX (2 min)
  var DESFASE_ENVIO_MAX_MS = 86400000;   // igual que daemon.DESFASE_ENVIO_MAX (24 h)
  var RE_DESDE = /\s*\[desde:\s*(celu|compu)\s+([\w.-]{1,24})(?:\s+([\w./+-]{1,32}))?(?:\s+(iphone|ipad|mac|android|pc))?(?:\s+(app|safari|navegador))?\]\s*$/i;

  function navCorto(ua) {
    var raw = ua === undefined ? ((typeof navigator !== "undefined" && navigator.userAgent) || "") : ua;
    var s = String(raw || "").toLowerCase(), os = "", nav = "";
    if (/iphone|ipad|ipod/.test(s)) os = "ios";
    else if (/android/.test(s)) os = "android";
    else if (/mac os x|macintosh/.test(s)) os = "mac";
    else if (/windows/.test(s)) os = "win";
    else if (/linux/.test(s)) os = "linux";
    if (/edg\//.test(s)) nav = "edge";
    else if (/opr\/|opera/.test(s)) nav = "opera";
    else if (/firefox|fxios/.test(s)) nav = "firefox";
    else if (/chrome|crios/.test(s)) nav = "chrome";
    else if (/safari/.test(s)) nav = "safari";
    return [os, nav].filter(Boolean).join("/") || "otro";
  }

  function dispActual(ua, toques, lado) {
    var navObj = typeof navigator !== "undefined" ? navigator : null;
    ua = String(ua === undefined ? (navObj && navObj.userAgent) || "" : ua).toLowerCase();
    toques = toques === undefined ? ((navObj && navObj.maxTouchPoints) || 0) : toques;
    if (lado === undefined) {
      try { lado = Math.min(screen.width, screen.height); } catch (x) { lado = 0; }
    }
    if (/ipad/.test(ua)) return "ipad";
    if (/iphone|ipod/.test(ua)) return lado >= 700 ? "ipad" : "iphone";
    if (/android/.test(ua)) return "android";
    if (/mac os x|macintosh/.test(ua)) return toques > 1 ? "ipad" : "mac";
    return "pc";
  }

  function dispDe(d) {
    if (!d) return "";
    if (d.disp) return String(d.disp);
    var os = String(d.nav || "").split("/")[0], celu = d.tipo === "celu";
    if (os === "ios") return celu ? "iphone" : "ipad";
    if (os === "mac") return celu ? "ipad" : "mac";
    if (os === "android") return "android";
    return celu || !os ? "" : "pc";
  }

  function modoActual(standalone, nav) {
    if (standalone) return "app";
    nav = nav === undefined ? navCorto() : String(nav || "");
    return /(^|\/)safari$/.test(nav) ? "safari" : "navegador";
  }

  function modoDe(d) {
    return d && MODOS.indexOf(d.modo) >= 0 ? d.modo : "";
  }

  function marcaEnviado(ts) {
    return "[enviado: " + (ts || Date.now()) + "]";
  }

  function enviadoValido(enviadoMs, refMs) {
    var e = Number(enviadoMs || 0);
    if (!e || isNaN(e)) return null;
    var r = typeof refMs === "number" ? refMs : fecha(refMs);
    if (r && !isNaN(r)) {
      var d = e - r;
      if (d > ADELANTO_ENVIO_MAX_MS || d < -DESFASE_ENVIO_MAX_MS) return null;
    }
    return e;
  }

  function sacarEnviado(t) {
    var m = RE_ENVIADO.exec(t || "");
    if (!m) return {texto: t || "", enviado: null};
    return {texto: (t || "").slice(0, m.index).replace(/\s+$/, ""), enviado: +m[1]};
  }

  function sacarDesde(t) {
    var m = RE_DESDE.exec(t || "");
    if (!m) return {texto: t || "", desde: null};
    var d = {tipo: m[1].toLowerCase(), id: m[2], nav: m[3] || ""};
    if (m[4]) d.disp = m[4].toLowerCase();
    if (m[5]) d.modo = m[5].toLowerCase();
    return {texto: (t || "").slice(0, m.index).replace(/\s+$/, ""), desde: d};
  }

  root.FlosUtils = {
    esc: esc,
    att: att,
    unaLinea: unaLinea,
    esClave: esClave,
    normCita: normCita,
    kilo: kilo,
    clasePct: clasePct,
    bar: bar,
    b64aTexto: b64aTexto,
    textoAb64: textoAb64,
    b64uABytes: b64uABytes,
    b64a: b64a,
    TZ_BA: TZ_BA,
    pad2: pad2,
    fecha: fecha,
    hora12: hora12,
    norm12: norm12,
    hhmmBA: hhmmBA,
    hhmmDe: hhmmDe,
    desde: desde,
    hace: hace,
    diaBA: diaBA,
    hoyBA: hoyBA,
    diaMas: diaMas,
    ddmm: ddmm,
    selloMsg: selloMsg,
    etiquetaDia: etiquetaDia,
    horaLocal: horaLocal,
    fmtTiempo: fmtTiempo,
    haceSeg: haceSeg,
    horaNoti: horaNoti,
    horasDe: horasDe,
    diasAccionDe: diasAccionDe,
    firmaEstado: firmaEstado,
    RE_MDLINK: RE_MDLINK,
    RE_MDARCH: RE_MDARCH,
    RE_MDARCH_LOCAL: RE_MDARCH_LOCAL,
    RE_URL: RE_URL,
    nombreArchivoLimpio: nombreArchivoLimpio,
    unLink: unLink,
    unArchivoLink: unArchivoLink,
    enlaces: enlaces,
    costos: costos,
    srcBuzon: srcBuzon,
    esFila: esFila,
    esSepFila: esSepFila,
    celdas: celdas,
    RE_MARCA_NOTI: RE_MARCA_NOTI,
    RE_NL_NOTI: RE_NL_NOTI,
    textoNoti: textoNoti,
    renglonesNoti: renglonesNoti,
    tituloNoti: tituloNoti,
    cortoNoti: cortoNoti,
    DISPOSITIVOS: DISPOSITIVOS,
    MODOS: MODOS,
    RE_ENVIADO: RE_ENVIADO,
    ADELANTO_ENVIO_MAX_MS: ADELANTO_ENVIO_MAX_MS,
    DESFASE_ENVIO_MAX_MS: DESFASE_ENVIO_MAX_MS,
    RE_DESDE: RE_DESDE,
    navCorto: navCorto,
    dispActual: dispActual,
    dispDe: dispDe,
    modoActual: modoActual,
    modoDe: modoDe,
    marcaEnviado: marcaEnviado,
    enviadoValido: enviadoValido,
    sacarEnviado: sacarEnviado,
    sacarDesde: sacarDesde
  };
})(typeof window !== "undefined" ? window : globalThis);
