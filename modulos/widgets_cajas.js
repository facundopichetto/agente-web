// Cajas de widgets, tickets Jira frescos, propuestas, salud personal, que ver y nodos (Ola 1.5b, orden 7443).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosWidgetsCajas y es instanciado por web/modulos/widgets.js.
(function (root) {
  "use strict";

  function crear(ctx, w) {
    var $ = ctx.$, REPO = ctx.REPO, U = ctx.U, lan = ctx.lan;
    var alEnviar = ctx.alEnviar, anclaClavar = ctx.anclaClavar, anclaSoltar = ctx.anclaSoltar, apiLan = ctx.apiLan;
    var esTema = ctx.esTema, esc = ctx.esc, fecha = ctx.fecha, hace = ctx.hace, hora12 = ctx.hora12;
    var lanFetch = ctx.lanFetch, mandar = ctx.mandar, normTema = ctx.normTema, ocultoW = ctx.ocultoW;
    var repintarWidgets = ctx.repintarWidgets, sistema = ctx.sistema, ticketNorm = ctx.ticketNorm;
    var votLan = ctx.votLan, wset = ctx.wset;

    var corto = function(t, n){ return w.corto(t, n); };
    var unaLinea = function(t, n){ return w.unaLinea(t, n); };
    var abrirModal = function(o){ return w.abrirModal(o); };
    var cerrarModal = function(){ return w.cerrarModal(); };
    var pintarWidgets = function(d, err){ return w.pintarWidgets(d, err); };

// ---------- widgets (web 2): widgets.json que publica el daemon en el buzon ----------
// misma estetica que la consola: verde ok, rojo fallo, amarillo pendiente, cian corriendo, magenta $.
// el json lo arma `recetas/widgets_json.py` y lo sube el script `widgets_web` del daemon cada 60 s.
var podAbierto = null;   // el desplegable de podcast: null = lo que diga la setting `abierto`
function abiertoPod(){ return podAbierto === null ? !!wset("podcast", "abierto") : podAbierto; }

// 7353: formateadores puros de widgets y tiempo en web/modulos/utils.js
function kilo(n){ return U.kilo(n); }
function clasePct(p){ return U.clasePct(p); }
function bar(p, ancho){ return U.bar(p, ancho); }
function horaLocal(iso){ return U.horaLocal(iso); }
// duracion compacta, la misma que `chat_estado.fmt_tiempo` (inline por compatibilidad con eval aislado en prueba_web)
function fmtTiempo(s){
  if(s === null || s === undefined || s === "" || isNaN(+s)) return "";
  var n = Math.round(+s), signo = n < 0 ? "+" : "";
  n = Math.abs(n);
  var h = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), seg = n % 60, p = [];
  if(h) p.push(h + "h");
  if(m) p.push(m + "m");
  if(seg || !(h || m)) p.push(seg + "s");
  return signo + p.join(" ");
}
function haceSeg(s){ return U.haceSeg(s); }
function pad(t, n, der){
  t = String(t === null || t === undefined ? "" : t);
  if(t.length > n) t = t.slice(0, n);
  var h = " ".repeat(n - t.length);
  return der ? h + t : t + h;
}
function boton(texto, msg, clase){
  return '<button class="btn ' + (clase || "") + '" type="button" data-msg="' + esc(msg) + '">' + esc(texto) + "</button>";
}
// una caja de widget con su header (facundo, 2026-09-12): a la izquierda el titulo (tocarlo pliega)
// y `extra`, el dato esencial de una linea; a la derecha `[✎]` `[↻]` `[⚙]` `[×]`.
// `clave` es el nombre con el que se guardan las settings en `tabs.json` (default: el titulo).
function caja(tit, extra, cuerpo, tabla, clave){
  clave = clave || tit;
  var pleg = !!wset(clave, "plegado");
  return '<div class="caja' + (pleg ? " plegada" : "") + '" data-w="' + esc(clave) + '">' +
         '<div class="tit"><span class="wtit" data-fold="' + esc(clave) + '" title="' +
         (pleg ? "desplegar" : "plegar") + '">' + esc(tit) + "</span>" +
         '<span class="wesc">' + (extra || "") + "</span>" +
         '<span class="wacc">' +
         '<button class="wbtn" type="button" data-esc="' + esc(clave) + '" title="escribir sobre este widget"><span class="wglf">✎</span></button>' +
         '<button class="wbtn" type="button" data-ref="' + esc(clave) + '" title="actualizar"><span class="wglf">\u21bb</span></button>' +
         '<button class="wbtn" type="button" data-set="' + esc(clave) + '" title="settings"><span class="wglf">\u2699</span></button>' +
         '<button class="wbtn wx" type="button" data-ocultar="' + esc(clave) + '" title="ocultar este widget (vuelve desde settings del board)" aria-label="ocultar"><span class="wglf">\u00d7</span></button>' +
         "</span></div>" +
         '<div class="cuerpo' + (tabla ? " tabla" : "") + '">' + cuerpo + "</div></div>";
}
// las filas que se ven: la setting `filas` de cada widget (0 = todas)
function limFilas(clave, filas){
  var n = +wset(clave, "filas") || 0;
  if(!n || filas.length <= n) return filas;
  return filas.slice(0, n).concat(['<span class="vacio">+' + (filas.length - n) +
                                   " m\u00e1s (\u2699 filas)</span>"]);
}
// opciones que dependen de los datos de ahora (para el modal de settings)
function cuentasConocidas(){
  return ((ctx.widDatos || {}).gasto || {}).cuentas ?
         (ctx.widDatos.gasto.cuentas || []).map(function(c){ return c.nombre; }) : [];
}
function estadosConocidos(clave){
  var vs = [];
  ((((ctx.widDatos || {})[clave || "tickets_mvp"]) || {}).filas || []).forEach(function(t){
    if(t.estado && vs.indexOf(t.estado) < 0) vs.push(t.estado);
  });
  return vs;
}
function fuentesQueVer(){
  var vs = [];
  (((ctx.widDatos || {}).que_ver || {}).fuentes || []).forEach(function(f){
    if(f.ok && vs.indexOf(f.nombre) < 0) vs.push(f.nombre);
  });
  return vs;
}
function temasPropuestas(){
  var vs = [];
  ((ctx.widDatos || {}).propuestas || []).forEach(function(p){
    if(p.tema && vs.indexOf(p.tema) < 0) vs.push(p.tema);
  });
  return vs;
}
function vacio(t){ return '<span class="vacio">' + esc(t) + "</span>"; }
function pad2(n){ return (typeof window !== "undefined" && window.FlosUtils) ? window.FlosUtils.pad2(n) : ((n < 10 ? "0" : "") + n); }

// ---------- items tocables (facundo, 2026-09-11) ----------
// cada fila de un widget se registra aca y se envuelve en un `.it`: tocarla abre el modal con el item
// expandido y sus acciones. el registro se limpia en cada repintado.
var itemsW = {}, itemN = 0;
function it(o, html){
  var id = ++itemN;
  itemsW[id] = o;
  return '<span class="it" data-it="' + id + '">' + html + "</span>";
}
function resetItems(){ itemsW = {}; itemN = 0; }

// falta hasta el reset, corto: 4d23 / 1h55 / 12m. `s` viene calculado del daemon (falta_s).
function faltaTxt(s){
  if(s === null || s === undefined) return "";
  if(s <= 0) return "ya";
  var d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  if(d) return d + "d" + (h ? h : "");
  if(h) return h + "h" + (m < 10 ? "0" : "") + m;
  return m + "m";
}
function colorUso(c){ return /^hsl\(\s*\d+(\.\d+)?\s*,\s*\d+(\.\d+)?%\s*,\s*\d+(\.\d+)?%\s*\)$/.test(c || "") ? c : null; }
function barraUso(b){
  var pct = (b.pct === null || b.pct === undefined) ? null : Math.max(0, Math.min(100, b.pct));
  var tick = (b.linea === null || b.linea === undefined) ? null : Math.max(0, Math.min(100, b.linea));
  var col = colorUso(b.color), est = col ? 'style="color:' + col + '"' : "";
  return '<div class="ub n-' + esc(b.nivel || "sin") + '" title="' +
         esc(b.nombre + ": usado " + (pct === null ? "?" : Math.round(pct)) + "%, linea " +
             (tick === null ? "?" : Math.round(tick)) + "%" +
             (b.ratio ? ", ratio " + b.ratio : "") +
             (b.dist === null || b.dist === undefined ? "" :
              ", " + (b.dist > 0 ? "+" : "") + b.dist + " de la linea")) + '">' +
         '<span class="ub-n">' + esc(b.nombre) + "</span>" +
         '<span class="ub-pista"><span class="ub-lleno" style="width:' + (pct === null ? 0 : pct) + '%' +
         (col ? ";background:" + col : "") + '"></span>' +
         (tick === null ? "" : '<span class="ub-tick" style="left:' + tick + '%"></span>') + "</span>" +
         '<span class="ub-p" ' + est + ">" + (pct === null ? "?" : Math.round(pct)) + "%</span></div>";
}

// ---------- server (la geekom FLOS) ----------
function bytes(n){
  if(n === null || n === undefined) return "?";
  var u = ["b", "kb", "mb", "gb", "tb"], i = 0;
  while(n >= 1024 && i < u.length - 1){ n /= 1024; i++; }
  return (n >= 100 || i === 0 ? Math.round(n) : n.toFixed(1)) + " " + u[i];
}
function nivelPct(p, cerca, mal){
  if(p === null || p === undefined) return "sin";
  return p >= (mal || 90) ? "mal" : p >= (cerca || 75) ? "cerca" : "ok";
}
function barraPct(nombre, pct, txt){
  return '<div class="ub n-' + nivelPct(pct) + '"><span class="ub-n">' + esc(nombre) + "</span>" +
         '<span class="ub-pista"><span class="ub-lleno" style="width:' + (pct || 0) + '%"></span></span>' +
         '<span class="ub-p">' + (pct === null || pct === undefined ? "?" : Math.round(pct)) + "%</span>" +
         '<span class="ub-r">' + esc(txt || "") + "</span></div>";
}
function upTxt(s){
  if(!s) return "?";
  var d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return d ? d + "d" + h + "h" : h ? h + "h" + m + "m" : m + "m";
}
function cajaServer(s){
  if(!s || !s.host) return caja("server", "", vacio("sin datos del server"), false, "server");
  var on = !!s.online, filas = [];
  var cab = on ? '<span class="v b">' + esc(s.estado || "ok") + "</span>"
               : '<span class="r b">apagado</span> <span class="g">' + esc(s.estado || "") +
                 (s.visto_hace_s !== null && s.visto_hace_s !== undefined
                    ? " · visto hace " + haceSeg(s.visto_hace_s) : " · nunca visto") + "</span>";
  var barras = barraPct("cpu", s.cpu, s.temp ? s.temp + "\u00b0" : "") +
               barraPct("ram", (s.ram || {}).pct, s.ram ? bytes(s.ram.usado) : "") +
               barraPct("disco", (s.disco || {}).pct, s.disco ? bytes(s.disco.total - s.disco.usado) + " libre" : "");
  filas.push(it({tipo: "server", tema: "server", d: s},
    '<div class="usage' + (on ? "" : " off") + '">' + barras + "</div>" +
    '<span class="g">up</span> <span class="b">' + esc(upTxt(s.uptime_s)) + "</span>" +
    '  <span class="g">lan</span> <span class="c">' + esc(s.ip_lan || s.ip || "?") + "</span>" +
    '  <span class="g">ts</span> <span class="c">' + esc(s.ip_tailscale || "?") + "</span>" +
    (s.ping_ms !== null && s.ping_ms !== undefined ? '  <span class="g">ping</span> <span class="b">' + s.ping_ms + "ms</span>" : "")));
  var red = s.red || {}, thr = s.throughput || {};
  filas.push('<span class="g">red</span> ' +
    '<span class="v">&darr;' + bytes(red.rx_s) + "/s</span> " +
    '<span class="c">&uarr;' + bytes(red.tx_s) + "/s</span>" +
    (thr.mbps ? '  <span class="g">mac&rarr;server</span> <span class="m b">' + thr.mbps + " mbps</span>" : ""));
  filas.push('<span class="g">FLOS</span> ' +
    (s.agente ? '<span class="v b">corriendo</span>' : '<span class="r b">parado</span>') +
    (s.throughput && s.throughput.ts ? '  <span class="g">medido hace ' + hace(s.throughput.ts) + "</span>" : ""));
  var e = s.etapa || {};
  if(e.titulo){
    filas.push(it({tipo: "server", tema: "server", d: s},
      '<span class="a b">' + esc(e.titulo) + "</span>"));
    (e.puntos || []).forEach(function(p){
      filas.push('<span class="g">·</span> ' + esc(String(p).slice(0, 110)));
    });
  }
  var o = s.ordenes || {};
  (o.corriendo || []).forEach(function(t){
    filas.push(it({tipo: "tarea", estado: "corriendo", tema: "server", d: t},
      '<span class="a">&gt;</span> <span class="m b">' + esc(t.modelo) + '</span> <span class="g">' +
      (t.min === null || t.min === undefined ? "?" : t.min) + "m</span> " + esc(String(t.texto || "").slice(0, 90))));
  });
  (o.cola || []).forEach(function(t){
    filas.push(it({tipo: "tarea", estado: "cola", tema: "server", d: t},
      '<span class="a">[ ]</span> ' + esc(String(t.texto || "").slice(0, 90))));
  });
  (o.hechas || []).forEach(function(t){
    filas.push(it({tipo: "tarea", estado: "hecha", tema: "server", d: t},
      '<span class="g">' + esc(hora12((t.fecha || "").slice(11, 16)) || "--:--") + "</span> " +
      (t.ok ? '<span class="v">ok</span>' : '<span class="r">!!</span>') + " " +
      esc(String(t.texto || "").slice(0, 80))));
  });
  if(!(o.corriendo || []).length && !(o.cola || []).length && !(o.hechas || []).length)
    filas.push(vacio("sin ordenes de server"));
  (s.esperando || []).forEach(function(p){
    filas.push(it({tipo: "server", tema: "server", d: s},
      '<span class="a b">?</span> ' + esc(String(p).slice(0, 100))));
  });
  if(wset("server", "log"))
    (s.log || []).slice(0, 3).forEach(function(l){
      filas.push('<span class="g">' + esc(String(l).slice(0, 110)) + "</span>");
    });
  var ese = cab + (s.cpu === null || s.cpu === undefined ? "" :
    ' <span class="g">cpu</span> <span class="' + (nivelPct(s.cpu) === "mal" ? "r" : "b") + '">' +
    Math.round(s.cpu) + "%</span>");
  return caja("server", ese, limFilas("server", filas).join("\n"), false, "server");
}

// salud (facundo, 2026-09-13, PLAN-INVENCIBLE capa 4)
var SALUD_COLOR = {rojo: "r", amarillo: "a", verde: "v", gris: "g"};
function cajaSalud(s){
  if(!s || !s.filas) return caja("salud", "", vacio((s && s.error) || "salud todavia no corrio"), false, "salud");
  var r = s.resumen || {}, filas = [], solo = !!wset("salud", "solo_problemas");
  s.filas.forEach(function(f){
    if(solo && (f.estado === "verde" || f.estado === "gris")) return;
    var vence = (f.falta_s !== null && f.falta_s !== undefined && f.grupo !== "oauth" && f.estado !== "rojo")
      ? '<span class="g">vence en</span> <span class="b">' + faltaTxt(f.falta_s) + "</span> " : "";
    filas.push(it({tipo: "salud", tema: "flos", d: f},
      '<span class="' + (SALUD_COLOR[f.estado] || "g") + ' b">' + esc(f.estado || "?") + "</span> " +
      '<span class="b">' + esc(f.nombre || "") + "</span> " + vence +
      '<span class="g">' + esc(String(f.detalle || "").slice(0, 70)) + "</span>"));
  });
  if(!filas.length) filas.push(vacio("todo verde"));
  var ese = (r.rojo ? '<span class="r b">' + r.rojo + " rojo</span> " : "") +
            (r.amarillo ? '<span class="a b">' + r.amarillo + " amarillo</span> " : "") +
            (!r.rojo && !r.amarillo ? '<span class="v b">todo verde</span> ' : "") +
            '<span class="g">' + (r.verde || 0) + " verde</span>";
  return caja("salud", ese, limFilas("salud", filas).join("\n"), false, "salud");
}

function cajaVerif(v){
  if(v.verify === undefined)
    return caja("verification agent", "", vacio("sin cache de jira"), false, "verificaciones");
  var edad = v.edad_min > 30 ? ' <span class="g">(' + v.edad_min + "m)</span>" : "";
  return caja("verification agent", 'verify <span class="c b">' + v.verify + "</span>",
    it({tipo: "verif", tema: "awtomic", d: v},
      'verify <span class="c b">' + v.verify + '</span> · mine <span class="b">' + v.mine +
      '</span> · unassigned <span class="b">' + v.unassigned + "</span>" + edad +
      ' · running <span class="' + (v.running ? "a" : "v") + ' b">' + v.running + "</span>"), false, "verificaciones");
}

// 1932 {jira}: tres cajas independientes (CX, MVP, QA) desde una sola consulta a Jira
var TIC_CAJAS = {tickets_cx: "CX", tickets_mvp: "MVP", tickets_qa: "QA"};
function ticGente(x){
  var p = [];
  if(x.assignee) p.push('<span class="g">a</span> ' + esc(x.assignee));
  if(x.reporter) p.push('<span class="g">r</span> ' + esc(x.reporter));
  return p.length ? " " + p.join(" ") : "";
}
function ticDeltaS(d){
  var b = d && d._recibido_ms;
  if(!b) return 0;
  return Math.max(0, Math.floor((Date.now() - b) / 1000));
}
function ticFila(x, gente, deltaS){
  var hs = (typeof x.hace_s === "number" && isFinite(x.hace_s)) ? x.hace_s + (deltaS || 0) : x.hace_s;
  return it({tipo: "ticket", tema: "awtomic", d: x},
    '<span class="ticfila"><span class="tichead">' +
    '<span class="c b" data-ticket="' + esc(x.key) + '" title="abrir la pestaña ' +
    esc(ticketNorm(x.key) || x.key) + '">' + esc(x.key) + '</span> <span class="ticchip ' + (x.cerrado ? "v" : "a") + '">' +
    esc(x.estado) + '</span> <span class="g">' + haceSeg(hs) + "</span>" +
    (gente ? '<span class="ticgente">' + ticGente(x) + "</span>" : "") + "</span>" +
    '<span class="tictit">' + esc(x.titulo) + "</span></span>");
}
function ticFiltrar(clave, filas){
  var f = wset(clave, "estado");
  if(!f || f === "abiertos") return filas.filter(function(x){ return !x.cerrado; });
  if(f === "todos") return filas;
  return filas.filter(function(x){ return x.estado === f; });
}
function cajaTic(clave, d){
  var tit = TIC_CAJAS[clave];
  if(!d || d.sin_datos) return caja(tit, "", vacio("sin jira_mine.json"), false, clave);
  var gente = clave === "tickets_cx";
  var deltaS = ticDeltaS(d);
  var vis = ticFiltrar(clave, d.filas || []);
  var filas = limFilas(clave, vis.map(function(x){ return ticFila(x, gente, deltaS); }));
  var f = wset(clave, "estado");
  if(!filas.length) filas.push(vacio(f && f !== "abiertos" && f !== "todos" ? "nada en " + f : "nada en curso"));
  var cacheS = (typeof d.cache_s === "number" && isFinite(d.cache_s) ? d.cache_s : 0) + deltaS;
  var ese = '<span class="c b">' + vis.length + "</span> " +
            '<span class="g">ticket' + (vis.length === 1 ? "" : "s") +
            (f && f !== "abiertos" ? " \u00b7 " + esc(f) : "") + "</span>" +
            (cacheS > 300 ? ' <span class="g">cache ' + haceSeg(cacheS) + "</span>" : "") +
            (ticAviso ? ' <span class="a" title="' + esc(ticAviso) + '">cache</span>' : "");
  return caja(tit, ese, filas.join(""), false, clave);
}
function cajaTicCX(d){ return cajaTic("tickets_cx", d); }
function cajaTicMVP(d){ return cajaTic("tickets_mvp", d); }
function cajaTicQA(d){ return cajaTic("tickets_qa", d); }

var TIC_TTL = 5000, TIC_HOLD = 90000;
var ticPidiendo = false, ticUlt = 0, ticAviso = null, ticFresco = null;
function ticClaves(){ return Object.keys(TIC_CAJAS); }
function ticEsCaja(c){ return !!TIC_CAJAS[c]; }
function ticAlgunaVisible(){
  return ticClaves().some(function(c){ return !ocultoW(c) && !wset(c, "plegado"); });
}
function ticDebeMantenerFresco(fr, ent){
  if(!fr) return false;
  var tf = fr.jira_ts ? fecha(fr.jira_ts) : 0;
  var te = ent && ent.jira_ts ? fecha(ent.jira_ts) : 0;
  if(tf && te) return tf > te;
  return !!(ticFresco && Date.now() - ticFresco.t < TIC_HOLD);
}
function ticGirar(on){
  if(w.refrescando()) return;   // el `[↻]` ya maneja su propia animacion
  ticClaves().forEach(function(c){
    var b = document.querySelector('#widgets .caja[data-w="' + c + '"] button[data-ref]');
    if(b) b.classList[on ? "add" : "remove"]("girando");
  });
}
function ticPintar(){
  if(!ctx.widDatos) return repintarWidgets();
  var faltan = ticClaves().filter(function(c){ return !document.querySelector('#widgets .caja[data-w="' + c + '"]'); });
  if(faltan.length === ticClaves().length) return repintarWidgets();
  anclaClavar();
  try{
    ticClaves().forEach(function(c){
      var n = document.querySelector('#widgets .caja[data-w="' + c + '"]');
      if(!n) return;
      var t = document.createElement("div");
      t.innerHTML = cajaTic(c, ctx.widDatos[c] || {});
      var nuevo = t.firstElementChild;
      if(nuevo) n.parentNode.replaceChild(nuevo, n);
    });
  } finally { anclaSoltar(); }
}
function ticketsFresco(motivo, forzar){
  if(!lan.base) return Promise.resolve(false);
  if(ticPidiendo) return Promise.resolve(false);
  if(!forzar && Date.now() - ticUlt < TIC_TTL) return Promise.resolve(false);
  ticPidiendo = true; ticUlt = Date.now();
  ticGirar(true);
  return apiLan("GET", "/repos/" + REPO + "/contents/tickets.json?fresco=1", null, null,
                "application/vnd.github.raw+json").then(function(r){
    var j = r && r.json;
    if(!j || !ticClaves().some(function(c){ return j[c]; })) return false;
    var ahoraT = Date.now();
    ticAviso = j.aviso || null;
    var d = {};
    ticClaves().forEach(function(c){
      if(j[c]){
        var x = Object.assign({}, j[c], {_recibido_ms: ahoraT});
        d[c] = x;
      }
    });
    ticFresco = {t: ahoraT, d: d};
    if(ctx.widDatos) ticClaves().forEach(function(c){ if(d[c]) ctx.widDatos[c] = d[c]; });
    ticPintar();
    return true;
  }, function(){
    if(forzar){ ticAviso = "no se pudo refrescar desde jira"; ticPintar(); }
    return false;
  }).then(function(v){
    ticPidiendo = false; ticGirar(false);
    return v;
  });
}

// 7245 {propuestas-y-notificaciones-raiz}: propuestas curadas accionables (aprobar / descartar en un toque)
var PROP_ACC_KEY = "agente_prop_acciones";
var propAcciones = (function(){
  try{
    var d = JSON.parse(localStorage.getItem(PROP_ACC_KEY) || "{}");
    var now = Date.now(), out = {};
    Object.keys(d || {}).forEach(function(k){
      if(d[k] && now - (+d[k].ts || 0) < 24 * 3600 * 1000) out[k] = d[k];
    });
    return out;
  }catch(x){ return {}; }
})();
function propKey(p){ return (p && (p.slug || p.id)) ? String(p.slug || p.id) : ("chat-" + (p && p.n)); }
function propAccionGuardar(){
  try{ localStorage.setItem(PROP_ACC_KEY, JSON.stringify(propAcciones)); }catch(x){}
}
function propBuscar(key){
  var lista = (ctx.widDatos && ctx.widDatos.propuestas) || [];
  for(var i = 0; i < lista.length; i++){
    if(propKey(lista[i]) === key) return lista[i];
  }
  return null;
}
function propActuar(p, accion){
  if(!p) return false;
  var k = propKey(p);
  propAcciones[k] = {acc: accion, ts: Date.now()};
  propAccionGuardar();
  pintarWidgets(null);
  var tema = (p.tema && esTema(p.tema)) ? normTema(p.tema) : "flos";
  var revertirUI = function(mot){
    delete propAcciones[k];
    propAccionGuardar();
    pintarWidgets(null);
    sistema("no salió (" + (mot || "error") + ")", "error");
  };
  var fallbackChat = function(){
    var msg, crudo = true, dest = tema;
    if(p.fuente === "propuestas" && p.slug){
      if(accion === "aprobar"){
        if(p.rama_lista){
          msg = "aprobar rama " + p.rama_lista;
          dest = "flos";
        }else if(p.es_lista_negra){
          msg = "resolvé esta propuesta aprobada en el tablero ({" + p.slug + "}): " +
                (p.detalle || p.titulo || "") + " — al terminar ejecutar python3 -m recetas.sin_propuestas aprobar " + p.slug;
          dest = "direct";
          crudo = false;
        }else{
          var ordRaw = String(p.orden || ("tema " + tema + ": {" + p.slug + "} " + (p.detalle || p.titulo || "")));
          var esPreg = /^pregunta-/i.test(p.slug) || /\bconfirmar\s+con\s+facundo\b/i.test(ordRaw);
          var notaOk = esPreg ? " [facundo aprobó esta propuesta en el widget: su respuesta es SÍ — aplicar directamente sin volver a preguntar]" : "";
          msg = "orden: " + ordRaw + notaOk +
                " — al terminar ejecutar python3 -m recetas.sin_propuestas aprobar " + p.slug;
        }
      }else{
        msg = "orden: tema flos: {descartar-propuesta-" + p.slug + "} [toca: propuestas.md, propuestas-archivo.md] " +
              "ejecutar python3 -m recetas.sin_propuestas descartar " + p.slug + " y confirmar";
        dest = "flos";
      }
    }else if(accion === "aprobar"){
      msg = "dale " + p.n;
    }else{
      msg = "descartá la propuesta " + p.n + " («" + corto(p.orden, 90) + "»): borrala de propuestas-chat.md y no la encoles";
      crudo = false;
    }
    ctx.mandarAparte = true;
    try{
      alEnviar((ctx.accMandarFn || mandar)(msg, dest, crudo), function(ok, r){
        if(ok) return;
        revertirUI((r && r.motivo) || "error");
      });
    }finally{ ctx.mandarAparte = false; }
  };
  if(p.fuente === "propuestas" && p.slug && typeof votLan === "function" && typeof lanFetch === "function"){
    Promise.resolve(votLan()).then(function(base){
      if(!base) return fallbackChat();
      return lanFetch(base + "/propuestas/actuar", {
        method: "POST",
        headers: {"content-type": "application/json", "authorization": "Bearer " + (ctx.token || "")},
        body: JSON.stringify({slug: p.slug, accion: accion, rama: p.rama_lista || null})
      }).then(function(r){
        return r.json().catch(function(){ return {}; }).then(function(j){
          if(!r.ok || !j.ok) throw new Error(j.motivo || ("http " + r.status));
          if(j.accion === "descartar") sistema("propuesta descartada (" + p.slug + ").");
          else if(j.accion === "aprobar_rama") sistema("rama verde integrada en main (" + (j.sha || j.rama) + ").");
          else if(j.accion === "direct") sistema("propuesta enviada a direct (" + p.slug + ").");
          else sistema("propuesta encolada (" + p.slug + ").");
          if(typeof w.pedirWidgets === "function") setTimeout(function(){ w.pedirWidgets(); }, 400);
        });
      });
    }).catch(function(e){
      // Si el endpoint directo no respondio por red/offline, caer al canal chat de siempre
      if(e && /http 409/i.test(String(e.message || ""))) revertirUI(e.message);
      else fallbackChat();
    });
    return true;
  }
  fallbackChat();
  return true;
}
function propLabelOk(p){
  if(p && p.rama_lista) return "integrar (verde)";
  if(p && p.es_lista_negra) return "resolver en direct";
  return "aprobar";
}
function cajaPropuestas(pr){
  pr = (pr || []).slice();
  var vivos = {};
  pr.forEach(function(p){ vivos[propKey(p)] = true; });
  var lim = false;
  Object.keys(propAcciones).forEach(function(k){
    if(!vivos[k] && Date.now() - (+propAcciones[k].ts || 0) > 60000){ delete propAcciones[k]; lim = true; }
  });
  if(lim) propAccionGuardar();
  pr = pr.filter(function(p){ return !propAcciones[propKey(p)]; });
  var tf = wset("propuestas", "tema");
  if(tf && tf !== "todos") pr = pr.filter(function(p){ return p.tema === tf; });
  var ese = '<span class="a b">' + pr.length + "</span> " +
            '<span class="g">esperando tu ok' + (tf && tf !== "todos" ? " · " + esc(tf) : "") + "</span>";
  if(!pr.length) return caja("propuestas", ese, vacio("nada esperando tus ojos"), false, "propuestas");
  var clsNivel = {urgente: "r", mejora: "c", higiene: "a", infra: "g"};
  return caja("propuestas", ese, limFilas("propuestas", pr.map(function(p){
    var k = propKey(p);
    var nv = String(p.nivel || "mejora").toLowerCase();
    var tag = '<span class="' + (clsNivel[nv] || "a") + ' b">' + esc(nv) + "</span> ";
    var mot = p.motivo_ojos ? ' <span class="g">· ' + esc(p.motivo_ojos) + "</span>" : "";
    var txtP = unaLinea(p.titulo || p.detalle || p.orden || "", 135);
    return it({tipo: "propuesta", tema: p.tema, d: p},
      tag + '<span class="g">' + esc(p.tema || "flos") + "</span>" + mot + " " + esc(txtP)) +
      '\n  <button class="btn dale" type="button" data-prop-ok="' + esc(k) + '">' + esc(propLabelOk(p)) + '</button> ' +
      '<button class="btn" type="button" data-prop-no="' + esc(k) + '">descartar</button>';
  })).join("\n"), false, "propuestas");
}

function link(url, texto){
  return '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(texto) + "</a>";
}

function cajaPodcast(p){
  var eps = p.episodios || [], ab = abiertoPod();
  var btn = '<button class="btn" type="button" data-pod="1">' + (ab ? "cerrar" : "podcast") + "</button>";
  var ult = eps[0];
  var extra = ult ? '<span class="b">' + esc(corto(ult.titulo, 42)) + "</span>" +
                    '<span class="g"> · ' + eps.length + " ep</span>"
                  : '<span class="g">sin episodios</span>';
  if(p.pausa) extra = '<span class="a">' + esc(p.pausa) + "</span> " + extra;
  if(!ab) return caja("podcast", extra, btn + '<span class="g">' + (eps.length ? "tocá para ver los links" : "sin episodios") + "</span>",
                      false, "podcast");
  var filas = [btn + link(p.web || "#", "la web del podcast")];
  if(!eps.length) filas.push(vacio("sin episodios"));
  eps.forEach(function(e){
    filas.push(it({tipo: "episodio", tema: "flos", d: e},
               '<span class="g">' + esc((e.fecha || "").slice(5)) +
               (/T\d\d:\d\d/.test(e.actualizado || "") ? " · act " + esc(hora12(e.actualizado.slice(11, 16))) : "") +
               "</span> " + esc(e.titulo)));
    filas.push("  " + (e.voces || []).map(function(v){
      return link(v.url, v.voz + (v.min ? " " + v.min + "m" : ""));
    }).join(" · "));
  });
  return caja("podcast", extra, limFilas("podcast", filas).join("\n"), false, "podcast");
}
function cajaDj(p){
  if(!p.plan) return caja("dj", '<span class="g">fuzzer · sin plan</span>',
    '<span class="g">' + esc(p.texto || "sin plan") + "</span>", false, "dj");
  var extra = (p.sonando ? '<span class="v b">suena</span> <span class="g">' + esc(corto(p.sonando, 30)) + "</span>"
             : p.listo ? '<span class="g">en espera</span>' : '<span class="r">falta el oauth</span>') +
              ' <span class="a b">' + p.hechos + "/" + p.bloques + "</span>";
  var filas = ['<span class="g">noche ' + esc(p.noche) + " · " + p.reproducciones + " reproducciones</span>"];
  if(p.sonando) filas.push('<span class="v b">suena</span> ' + esc(p.sonando));
  else if(p.proximo) filas.push('<span class="g">proximo bloque</span> ' + esc(p.proximo));
  if(!p.listo) filas.push('<span class="r">falta el oauth de spotify (premium)</span>');
  if(wset("dj", "cola")) (p.top || []).forEach(function(t){
    filas.push('  <span class="g">' + esc(t.tema) + "</span> " + t.n + "×");
  });
  return caja("dj", extra, limFilas("dj", filas).join("\n"), false, "dj");
}

// carga de salud desde el widget (1432)
var spCarga = null, SP_CARGA_MS = 5 * 60 * 1000, spUltimoCmd = "";
var RE_SP_CONF = /(?:guardé en salud|saqué de salud|corregí en salud|no cargué nada|no había nada para deshacer|no pude:)[^\n]*/;
function spMandar(cmdTxt, visto){
  spCarga = {texto: visto, ts: Date.now(), conf: ""};
  spUltimoCmd = cmdTxt;
  cerrarModal();
  ctx.mandarAparte = true;
  try{ mandar(cmdTxt, "personal", false); }
  finally{ ctx.mandarAparte = false; }
  repintarWidgets();
}
function spConfirmo(m){
  if(!spCarga || spCarga.conf || m.clase !== "agente") return false;
  var r = RE_SP_CONF.exec(String(m.texto || ""));
  if(!r) return false;
  spCarga.conf = r[0].replace(/[`*]/g, "").trim();
  spCarga.ts = Date.now();
  repintarWidgets();
  return true;
}
function spDia(fechaDia, p){
  return fechaDia === ((p || {}).hoy || {}).fecha ? "hoy" : fechaDia === ((p || {}).ayer || {}).fecha ? "ayer" : fechaDia;
}
function spItemTxt(x, p){
  var dia = spDia(x.fecha, p), v = x.tipo === "peso" ? (+x.valor).toFixed(1) + " kg" : String(x.valor);
  return x.tipo + " <code>" + esc(unaLinea(v, 60)) + "</code>" + (dia === "hoy" ? "" : ' <span class="g">(' + esc(dia) + ")</span>");
}
function cajaSaludPersonal(p){
  if(p.error) return caja("salud personal", "", vacio(p.error), false, "salud_personal");
  var t = p.tendencia_7;
  var extra = (p.peso ? '<span class="v b">' + (+p.peso).toFixed(1) + " kg</span>" : '<span class="g">sin peso</span>') +
              (t === null || t === undefined ? "" :
               ' <span class="' + (t <= 0 ? "v" : "a") + '">7d ' + (t > 0 ? "+" : "") + (+t).toFixed(1) + "</span>");
  var filas = [it({tipo: "salud_cargar", tema: "personal", d: {}},
                  '<span class="c b">+ cargar</span> <span class="g">comí, peso, nota, ayer...</span>')];
  if(spCarga && Date.now() - spCarga.ts > SP_CARGA_MS) spCarga = null;
  if(spCarga) filas.push(it({tipo: "salud_ultima", tema: "personal", d: {}}, spCarga.conf ?
    '<span class="' + (/^no /.test(spCarga.conf) ? "a" : "v") + '">' + esc(spCarga.conf) + "</span>" :
    '<span class="g">guardando: ' + esc(unaLinea(spCarga.texto, 80)) + "</span>"));
  else if(p.ultima && (p.ultima.items || []).length) filas.push(it({tipo: "salud_ultima", tema: "personal", d: p.ultima},
    '<span class="g">última carga</span> ' + p.ultima.items.map(function(x){ return spItemTxt(x, p); }).join(", ")));
  [p.hoy, p.ayer].forEach(function(dia, n){
    if(!dia) return;
    var dd = [];
    if(dia.peso) dd.push(it({tipo: "salud_dato", tema: "personal", d: {fecha: dia.fecha, tipo: "peso", valor: dia.peso}},
                            "peso <b>" + (+dia.peso).toFixed(1) + " kg</b>"));
    (dia.comidas || []).forEach(function(c, i){
      dd.push(it({tipo: "salud_dato", tema: "personal", d: {fecha: dia.fecha, tipo: "comida", i: i, valor: c}}, "· " + esc(c)));
    });
    (dia.notas || []).forEach(function(c, i){
      dd.push(it({tipo: "salud_dato", tema: "personal", d: {fecha: dia.fecha, tipo: "nota", i: i, valor: c}},
                 '<span class="g">nota:</span> ' + esc(c)));
    });
    if(!n && !dd.length) dd.push(vacio("hoy todavía nada"));
    if(dd.length) filas.push('<span class="g b">' + (n ? "ayer" : "hoy") + "</span>");
    filas = filas.concat(dd);
  });
  if(!p.hoy){
    (p.comidas_hoy || []).forEach(function(c){ filas.push("· " + esc(c)); });
    (p.notas_hoy || []).forEach(function(n){ filas.push('<span class="g">nota: ' + esc(n) + "</span>"); });
  }
  var pie = "racha <b>" + (p.racha || 0) + "d</b>" + (p.edad !== null && p.edad !== undefined ? " · " + p.edad + " años" : "") +
            (p.imc ? " · imc " + p.imc : "");
  if((p.faltan_perfil || []).length) pie += ' <span class="g">· falta ' + esc(p.faltan_perfil.join(", ")) + "</span>";
  filas.push(pie);
  return caja("salud personal", extra, limFilas("salud_personal", filas).join("\n"), false, "salud_personal");
}

function cajaReglas(p){
  if(p.error) return caja("reglas", "", vacio(p.error), false, "reglas");
  var tot = p.total || 0, con = p.con_enforcement || 0, pct = tot ? Math.round(100 * con / tot) : 0;
  var extra = '<span class="b">' + con + "/" + tot + '</span> <span class="g">con enforcement ·</span> <span class="b">' +
              pct + '%</span>';
  var filas = [];
  (p.rotas || []).forEach(function(r){
    filas.push('<span class="r b">rota</span> <span class="b">' + esc(r.titulo || r.id) + '</span> <span class="g">' +
               esc(String(r.enforcement || "")) + " · " + esc(String(r.detalle || "").slice(0, 60)) + "</span>");
  });
  (p.deuda || []).forEach(function(r){
    filas.push('<span class="a">prosa</span> ' + esc(r.titulo || r.id) + ' <span class="g">' + (r.frecuencia || 0) + "×</span>");
  });
  if(!filas.length) filas.push(vacio("todas las reglas tienen quien las haga cumplir"));
  var pie = '<span class="g">' + (p.ninguno || 0) + " en prosa · " + (p.ordenes_sin_receta || 0) + " órdenes con pasos sin receta</span>";
  return caja("reglas", extra, limFilas("reglas", filas).join("\n") + "\n" + pie, false, "reglas");
}

function cajaMail(p){
  if(!p.intervalo_min) return caja("mail", '<span class="g">sin datos</span>',
    '<span class="g">' + esc(p.error || "sin datos del mail") + "</span>", false, "mail");
  var cal = !!p.caliente;
  var extra = '<span class="' + (cal ? "v b" : "g") + '">cada ' + p.intervalo_min + " min</span>" +
              (p.pendientes ? ' <span class="a b">' + p.pendientes + " pend</span>" : "");
  var filas = ['<span class="' + (cal ? "v" : "g") + '">' + esc(p.motivo || "") + "</span>"];
  if(p.ultima) filas.push('<span class="g">ultima pasada ' + esc(p.ultima) + "</span>");
  if(p.pendientes && wset("mail", "pendientes"))
    filas.push('<span class="a">' + p.pendientes + " pedido(s) esperando que decidas</span> " +
               '<span class="g">(`mail` en el chat)</span>');
  return caja("mail", extra, limFilas("mail", filas).join("\n"), false, "mail");
}

// `que ver` ocultos locales (memoizados en memoria por raw string para evitar JSON.parse en cada repintado)
var QV_OCULTOS = "agente_que_ver_ocultos", QV_VIDA_MS = 2 * 86400000, QV_UMBRAL = 0.4;
var qvOcRaw = null, qvOcMem = null;
function qvOcultos(){
  var raw = null;
  try{ raw = localStorage.getItem(QV_OCULTOS) || "{}"; }catch(x){ raw = "{}"; }
  var o = (raw === qvOcRaw && qvOcMem) ? Object.assign({}, qvOcMem) : null;
  if(!o){
    try{ o = JSON.parse(raw) || {}; }catch(x){ o = {}; }
  }
  var ahora = Date.now(), cambio = false;
  Object.keys(o).forEach(function(k){ if(!(ahora - (+o[k] || 0) < QV_VIDA_MS)){ delete o[k]; cambio = true; } });
  if(cambio){
    var ser = JSON.stringify(o);
    try{ localStorage.setItem(QV_OCULTOS, ser); }catch(x){}
    qvOcRaw = ser; qvOcMem = Object.assign({}, o);
  }else if(raw !== qvOcRaw){
    qvOcRaw = raw; qvOcMem = Object.assign({}, o);
  }
  return o;
}
function qvOcultar(id){
  var o = qvOcultos(); o[id] = Date.now();
  var ser = JSON.stringify(o);
  try{ localStorage.setItem(QV_OCULTOS, ser); }catch(x){}
  qvOcRaw = ser; qvOcMem = Object.assign({}, o);
}
function filasQueVer(p){
  var oc = qvOcultos();
  var cand = (p.candidatos || p.items || []).filter(function(i){ return !oc[i.id]; });
  var fu = wset("que_ver", "fuentes"), porF = +wset("que_ver", "por_fuente") || 2;
  var nuevos = !!wset("que_ver", "solo_nuevos"), tope = +p.tope || 5;
  var libres = cand.filter(function(i){
    if(fu && fu !== "todas" && i.nombre !== fu) return false;
    if(nuevos && String(i.porque || "").indexOf("nuevo") !== 0) return false;
    return true;
  });
  if(fu === "todas" && porF === 2 && !nuevos && (p.items || []).length &&
     !(p.items || []).some(function(i){ return oc[i.id]; })) return p.items;
  var out = [], cuenta = {};
  [porF, tope].forEach(function(lim){
    libres.forEach(function(i){
      if(out.length >= tope || out.indexOf(i) >= 0) return;
      if((cuenta[i.fuente] || 0) >= lim) return;
      out.push(i); cuenta[i.fuente] = (cuenta[i.fuente] || 0) + 1;
    });
  });
  return out;
}

function cajaQueVer(p){
  var its = filasQueVer(p);
  if(!its.length) return caja("que ver", '<span class="g">sin nada</span>',
    '<span class="g">' + esc(p.error || p.texto || "sin nada para recomendar") + "</span>" +
    ((p.falta_login || []).length ? '\n<span class="a">falta login: ' + esc(p.falta_login.join(", ")) + "</span>" : ""),
    false, "que_ver");
  var extra = '<span class="v b">' + its.length + "</span> " +
              '<span class="g">' + esc((p.con_sesion || []).join(" · ")) + "</span>";
  var filas = its.map(function(i, n){
    return '<span class="qv" data-qv="' + esc(i.id) + '" data-qvt="' + esc(corto(i.titulo, 60)) + '">' +
      '<span class="qvf qvv">visto</span><span class="qvf qvn">no me interesa</span>' +
      '<span class="qvin">' + it({tipo: "queVer", tema: "flos", d: i},
      '<span class="c b">' + (n + 1) + '</span> <span class="g">' + esc(i.nombre) + "</span> " +
      esc(corto(i.titulo, 64)) + ' <span class="g">' + esc(i.porque) + "</span>") +
      "\n  " + link(i.url, "abrir") + "</span>" +
      '<span class="qvb"><button type="button" data-qvacc="visto" title="marcar como visto">visto</button>' +
      '<button type="button" data-qvacc="no" title="no me interesa">no me interesa</button></span></span>';
  });
  if((p.falta_login || []).length && wset("que_ver", "falta_login"))
    filas.push('<span class="a">falta login: ' + esc(p.falta_login.join(", ")) + "</span> " +
               '<span class="g">(`que ver login` en el chat)</span>');
  return caja("que ver", extra, limFilas("que_ver", filas).join("\n"), false, "que_ver");
}

// ---------- selector de nodos (facundo, 2026-09-12) ----------
var nodosEl = null;
function pintarNodos(n){
  if(!nodosEl) nodosEl = $("nodos");
  if(!nodosEl) return;
  var ns = (n && n.nodos) || [];
  var html = !ns.length ? '<span class="g" style="font-size:13px">nodos…</span>' : (function(){
    var orden = ns.map(function(x, i){ return i; }).sort(function(a, b){
      var ua = ns[a].uptime_s, ub = ns[b].uptime_s;
      var sa = typeof ua !== "number", sb = typeof ub !== "number";
      if(sa !== sb) return sa ? 1 : -1;
      if(!sa && ua !== ub) return ub - ua;
      return a - b;
    });
    return orden.map(function(i){
      var x = ns[i];
      var col = ["verde", "amarillo", "naranja", "rojo", "gris"].indexOf(x.color) >= 0 ? x.color : "gris";
      var mot = (x.motivos || []).join(" \u00b7 ") || x.estado || "";
      return '<span class="nodo' + (x.main || x.guardia ? " main" : "") + '" role="button" tabindex="0" data-nodo="' + i +
        '" title="' + esc((x.nombre || x.id || "?").toLowerCase() + " \u00b7 " + col + (mot ? ": " + mot : "")) + '">' +
        '<span class="luz ' + col + '"></span>' + esc(x.nombre || x.id || "?") + "</span>";
    }).join("");
  })();
  if(nodosEl._ultHtml !== html){ nodosEl._ultHtml = html; nodosEl.innerHTML = html; }
}
function abrirNodo(e){
  var b = e.target.closest(".nodo[data-nodo]");
  if(!b) return;
  var n = ((ctx.widDatos || {}).nodos || {}).nodos || [];
  var x = n[+b.dataset.nodo];
  if(!x) return;
  abrirModal({tipo: "nodo", tema: x.id === "mbp" ? "flos" : "server", d: x});
  var ma = w.modalAbierto();
  if(ma){ ma.nodoId = x.id; ma.reabrir = function(){ abrirNodo(e); }; }
}

    var api = {
      abiertoPod: abiertoPod,
      abrirNodo: abrirNodo,
      barraUso: barraUso,
      boton: boton,
      bytes: bytes,
      caja: caja,
      cajaDj: cajaDj,
      cajaMail: cajaMail,
      cajaPodcast: cajaPodcast,
      cajaPropuestas: cajaPropuestas,
      cajaQueVer: cajaQueVer,
      cajaReglas: cajaReglas,
      cajaSalud: cajaSalud,
      cajaSaludPersonal: cajaSaludPersonal,
      cajaServer: cajaServer,
      cajaTicCX: cajaTicCX,
      cajaTicMVP: cajaTicMVP,
      cajaTicQA: cajaTicQA,
      cajaVerif: cajaVerif,
      cuentasConocidas: cuentasConocidas,
      estadosConocidos: estadosConocidos,
      faltaTxt: faltaTxt,
      fmtTiempo: fmtTiempo,
      fuentesQueVer: fuentesQueVer,
      haceSeg: haceSeg,
      it: it,
      limFilas: limFilas,
      link: link,
      pad: pad,
      pad2: pad2,
      pintarNodos: pintarNodos,
      propActuar: propActuar,
      propBuscar: propBuscar,
      qvOcultar: qvOcultar,
      qvOcultos: qvOcultos,
      QV_UMBRAL: QV_UMBRAL,
      resetItems: resetItems,
      SALUD_COLOR: SALUD_COLOR,
      spConfirmo: spConfirmo,
      spDia: spDia,
      spEstado: function(){ return {carga: spCarga, cmd: spUltimoCmd}; },
      spItemTxt: spItemTxt,
      spMandar: spMandar,
      spReset: function(){ spCarga = null; spUltimoCmd = ""; },
      temasPropuestas: temasPropuestas,
      TIC_HOLD: TIC_HOLD,
      ticAlgunaVisible: ticAlgunaVisible,
      ticClaves: ticClaves,
      ticDebeMantenerFresco: ticDebeMantenerFresco,
      ticEsCaja: ticEsCaja,
      ticketsFresco: ticketsFresco,
      upTxt: upTxt,
      vacio: vacio
    };
    Object.defineProperties(api, {
      itemsW: { get: function(){ return itemsW; }, set: function(v){ itemsW = v; }, enumerable: true },
      podAbierto: { get: function(){ return podAbierto; }, set: function(v){ podAbierto = v; }, enumerable: true },
      spCarga: { get: function(){ return spCarga; }, enumerable: true },
      ticAviso: { get: function(){ return ticAviso; }, set: function(v){ ticAviso = v; }, enumerable: true },
      ticFresco: { get: function(){ return ticFresco; }, set: function(v){ ticFresco = v; }, enumerable: true },
      ticUlt: { get: function(){ return ticUlt; }, set: function(v){ ticUlt = v; }, enumerable: true }
    });
    return api;
  }

  root.FlosWidgetsCajas = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
