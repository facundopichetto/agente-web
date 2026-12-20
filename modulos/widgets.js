// Widgets, nodos, notificaciones, campana, persona, tema, BOARD/modulos y modales de widgets (Ola 2 modularizacion, orden 7362).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosWidgets y recibe sus dependencias del shell via crear(ctx).
(function (root) {
  "use strict";

  function crear(ctx) {
    // Constantes y referencias inmutables del shell
    var $ = ctx.$, AVL_TOPE = ctx.AVL_TOPE, E = ctx.E, HOLD_MS = ctx.HOLD_MS, HOLD_PX = ctx.HOLD_PX, MOLDE_SW = ctx.MOLDE_SW, REPO = ctx.REPO, RE_URL = ctx.RE_URL;
    var U = ctx.U, WSETS_DEBOUNCE = ctx.WSETS_DEBOUNCE, lan = ctx.lan, txt = ctx.txt, wsets = ctx.wsets;
    // Funciones compartidas del shell y modulos hermanos
    var abrirTab = ctx.abrirTab, activarPush = ctx.activarPush, alEnviar = ctx.alEnviar, anclaClavar = ctx.anclaClavar, anclaSoltar = ctx.anclaSoltar, api = ctx.api;
    var apiLan = ctx.apiLan, asegurarPestanasEnCurso = ctx.asegurarPestanasEnCurso, capaMostrar = ctx.capaMostrar, capaOcultar = ctx.capaOcultar, cerrarMenu = ctx.cerrarMenu, clasificar = ctx.clasificar;
    var clonTicket = ctx.clonTicket, docsPedir = ctx.docsPedir, enlaces = ctx.enlaces, esTema = ctx.esTema, esVistaMobile = ctx.esVistaMobile, esc = ctx.esc;
    var fecha = ctx.fecha, guardarBorrador = ctx.guardarBorrador, guardarCache = ctx.guardarCache, guardarOrden = ctx.guardarOrden, guardarWset = ctx.guardarWset, hace = ctx.hace;
    var hora12 = ctx.hora12, hoyBA = ctx.hoyBA, lanAnuncio = ctx.lanAnuncio, lanFetch = ctx.lanFetch, lisAbrirCuenta = ctx.lisAbrirCuenta, mandar = ctx.mandar;
    var menu = ctx.menu, menuVCerrar = ctx.menuVCerrar, mezclarOcultas = ctx.mezclarOcultas, modalBoard = ctx.modalBoard, modalMolde = ctx.modalMolde, modalReinicia = ctx.modalReinicia;
    var modalSalir = ctx.modalSalir, moldeBoton = ctx.moldeBoton, moldeCheck = ctx.moldeCheck, moldeSwitch = ctx.moldeSwitch, moldeSwitchReg = ctx.moldeSwitchReg, moverWidget = ctx.moverWidget;
    var normTema = ctx.normTema, ocultoW = ctx.ocultoW, ordenarClaves = ctx.ordenarClaves, pintarFilaMotor = ctx.pintarFilaMotor, podVistaPintar = ctx.podVistaPintar, ponerCaja = ctx.ponerCaja;
    var publicarTabs = ctx.publicarTabs, refrescarCajas = ctx.refrescarCajas, refrescarNotiPush = ctx.refrescarNotiPush, render = ctx.render, repintarWidgets = ctx.repintarWidgets, ruidoso = ctx.ruidoso;
    var selDesdeWidgets = ctx.selDesdeWidgets, setsDe = ctx.setsDe, sistema = ctx.sistema, temaActivo = ctx.temaActivo, ticketNorm = ctx.ticketNorm, tocarCopiar = ctx.tocarCopiar;
    var verPanel = ctx.verPanel, viaTexto = ctx.viaTexto, vistaEs = ctx.vistaEs, votLan = ctx.votLan, wset = ctx.wset;

// ---------- widgets (web 2): widgets.json que publica el daemon en el buzon ----------
// misma estetica que la consola: verde ok, rojo fallo, amarillo pendiente, cian corriendo, magenta $.
// el json lo arma `recetas/widgets_json.py` y lo sube el script `widgets_web` del daemon cada 60 s.
var widgetsEl = $("widgets");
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
// 3674 (facundo, 2026-10-14: "saca eso de 2:43pm de TODOS LOS WIDGETS"): el header de una caja no lleva hora ni
// `hace N min`; el server sigue mandando `_frescura` pero el board no la pinta.
// 2132 {dia}: el board queda abierto de noche. al cruzar la medianoche de facundo, lo que era `hoy` pasa a
// `ayer`: se repinta el hilo una vez (el reloj es el mismo de 1 s, la comparacion es un string).
var diaVisto = hoyBA();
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
// y `extra`, el dato esencial de una linea; a la derecha `hace Xs`, `[↻]` actualizar y `[⚙]` settings.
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

// falta hasta el reset, corto: 4d23 / 1h55 / 12m. `s` viene calculado del daemon (falta_s).
function faltaTxt(s){
  if(s === null || s === undefined) return "";
  if(s <= 0) return "ya";
  var d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  if(d) return d + "d" + (h ? h : "");
  if(h) return h + "h" + (m < 10 ? "0" : "") + m;
  return m + "m";
}
// una barra: el ancho es el % usado, el tick blanco es la linea (la parte de la ventana que ya paso)
// y el color es el `color` continuo que ya calculo reparto_cuentas.py por distancia a la linea
// (verde bien abajo, amarillo justo en la linea, rojo arriba). la clase `n-*` queda de fallback.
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
// ---------- server (la geekom `claudio`) ----------
// facundo (2026-09-11): un widget dedicado, arriba de `gasto`. si no contesta muestra "apagado / sin red"
// con la ultima vez que se lo vio; las metricas que se pintan son las cacheadas de esa ultima vez.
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
  filas.push('<span class="g">agente</span> ' +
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
  // dato esencial: vivo o apagado, y como viene la cpu
  var ese = cab + (s.cpu === null || s.cpu === undefined ? "" :
    ' <span class="g">cpu</span> <span class="' + (nivelPct(s.cpu) === "mal" ? "r" : "b") + '">' +
    Math.round(s.cpu) + "%</span>");
  return caja("server", ese, limFilas("server", filas).join("\n"), false, "server");
}

// salud (facundo, 2026-09-13, PLAN-INVENCIBLE capa 4): cuando vence cada credencial. lo arma
// recetas/salud.py cada 10 min; rojo y amarillo arriba, tocar una fila da el arreglo como boton.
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

// facundo (2026-09-14, orden 1218): el widget `gasto` (ex `usage`) rehecho. menos informacion: arriba UNA barra de proyeccion
// general (las dos cuentas como un solo tanque, `u.proyeccion.combinada`, con su lectura corta), una linea por
// modelo (a que cuenta va y por que, corto) y abajo las dos cuentas en DOS COLUMNAS (faacuu izquierda, orugote
// derecha) con `5h`, `week` y `fable` a la misma altura. un numero por barra; el tick de la linea sigue igual.
// caidas de hoy quedan en el dato esencial del header. todo lo calcula python (`proyeccion_uso`, `reparto_cuentas`).
// interruptor del modo de modelo (facundo, 2026-09-15, orden 1659): `reparto` (lo decide el script cada 5 min mirando
// week y fable de cada cuenta), `opus` y `fable` (override a mano, se respeta hasta que lo saque). manda el comando
// `modelos <modo>` a la pestaña tools sin tocar la caja del chat, y lo contesta el daemon sin modelo.
// abajo, una linea por cuenta con que modelo sale hoy ahi. usa el molde `moldeSwitch` (docs/componentes-web.md).
// widgets `gasto` (ex `usage`, ex titulo CLAUDE) y `agent` (queue): en `web/widgets/gasto.js` y `web/widgets/agent.js`
// (orden 1793, 2026-09-16). el shell los carga con `cargarModulo()` y pide su html con `modHtml()`; cuando
// `version.json` dice que cambio SOLO uno de esos modulos, se recarga ese archivo y se repinta ESA caja, sin
// tocar el chat ni el scroll. lo que un modulo puede usar del shell esta en `BOARD` (`window.__board`).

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

// 1932 {jira} (facundo, 2026-09-24: "hay que partir el widget de tickets en 3 widgets"): el widget `my tickets`
// se fue y en su lugar hay TRES cajas, cada una con su clave (`tickets_cx`, `tickets_mvp`, `tickets_qa`), su fila
// en widgets.json, su plegado y su `[↻]`. las tres salen de UNA sola consulta a jira (el server la reparte en
// memoria, `widgets_json._tickets_datos`), asi que un toque en cualquiera refresca a las tres.
//   CX  -> cx en `need eng` o `in progress` de facundo, de nadie o de emily, con ASIGNADO y REPORTER en la fila
//   MVP -> los MVP donde facundo es el asignado, por default solo los abiertos (filtro de estado en la caja)
//   QA  -> los MVP donde facundo es el Verifier, igual: abiertos por default y el filtro en la caja
var TIC_CAJAS = {tickets_cx: "CX", tickets_mvp: "MVP", tickets_qa: "QA"};
function ticGente(x){
  var p = [];
  if(x.assignee) p.push('<span class="g">a</span> ' + esc(x.assignee));
  if(x.reporter) p.push('<span class="g">r</span> ' + esc(x.reporter));
  return p.length ? " " + p.join(" ") : "";
}
// una fila de ticket: la misma en las tres cajas (el modal `ticket` no cambia). `gente` solo en CX.
// 2220 {ticket} (facundo, 2026-09-27: "tocar un ticket en cualquier lista o widget del board abre la
// subpestaña de ese ticket"): la CLAVE (`CX-5129`) es el botón que salta a su sub (la crea o la desarchiva);
// el resto de la fila sigue abriendo la ficha de siempre, que además tiene la acción de saltar.
function ticDeltaS(d){
  var b = d && d._recibido_ms;
  if(!b) return 0;
  return Math.max(0, Math.floor((Date.now() - b) / 1000));
}
function ticFila(x, gente, deltaS){
  var hs = (typeof x.hace_s === "number" && isFinite(x.hace_s)) ? x.hace_s + (deltaS || 0) : x.hace_s;
  return it({tipo: "ticket", tema: "awtomic", d: x},
    // {pulida-mobile}: renglon de datos (clave, estado como chip, hace, gente) y debajo el titulo en peso normal
    '<span class="ticfila"><span class="tichead">' +
    '<span class="c b" data-ticket="' + esc(x.key) + '" title="abrir la pestaña ' +
    esc(ticketNorm(x.key) || x.key) + '">' + esc(x.key) + '</span> <span class="ticchip ' + (x.cerrado ? "v" : "a") + '">' +
    esc(x.estado) + '</span> <span class="g">' + haceSeg(hs) + "</span>" +
    (gente ? '<span class="ticgente">' + ticGente(x) + "</span>" : "") + "</span>" +
    '<span class="tictit">' + esc(x.titulo) + "</span></span>");
}
// `abiertos` (el default de MVP y QA) esconde los cerrados; `todos` los muestra; un estado filtra por ese estado.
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
  return caja(tit, ese, filas.join(""), false, clave);   // {pulida-mobile}: cada fila es un bloque, sin `\n` entre medio
}
function cajaTicCX(d){ return cajaTic("tickets_cx", d); }
function cajaTicMVP(d){ return cajaTic("tickets_mvp", d); }
function cajaTicQA(d){ return cajaTic("tickets_qa", d); }

// 1883 {periodo} (facundo): las cajas de jira no se conforman con el cache. el script `jira_mine` corre cada
// 60 s y, ademas, ABRIR una caja (desplegarla) o TOCARLA pide `tickets.json?fresco=1` por la lan: el daemon le
// vuelve a pegar a jira en el momento (`recetas/jira_mine_fresco.py`, 1932 {jira}: UNA jql por la rest api, cero
// tokens) y recien con ESE json se repintan las TRES cajas, en vez de servir lo que dejo el script. un solo
// pedido las refresca a las tres, porque en el server salen todas de la misma consulta.
// regla {cache}: la cache pinta el primer frame, el server manda. si no hay lan, si el pedido falla o si jira no
// contesta, queda a la vista lo cacheado con lo que haya y la marca `cache` en el header: la caja no se rompe
// ni queda en blanco nunca. `TIC_TTL` evita que dos gestos seguidos disparen dos pedidos (el server tiene su
// propio freno de 10 s) y `TIC_HOLD` evita que el repintado de 30 s pise lo fresco con el widgets.json anterior.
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
  if(refrescando) return;   // el `[↻]` ya maneja su propia animacion
  ticClaves().forEach(function(c){
    var b = document.querySelector('#widgets .caja[data-w="' + c + '"] button[data-ref]');
    if(b) b.classList[on ? "add" : "remove"]("girando");
  });
}
function ticPintar(){
  if(!ctx.widDatos) return repintarWidgets();
  var faltan = ticClaves().filter(function(c){ return !document.querySelector('#widgets .caja[data-w="' + c + '"]'); });
  if(faltan.length === ticClaves().length) return repintarWidgets();
  anclaClavar();              // 1813: repintar una caja no puede mover el chat
  try{
    ticClaves().forEach(function(c){
      var n = document.querySelector('#widgets .caja[data-w="' + c + '"]');
      if(!n) return;          // oculta o plegada fuera del dom: nada que repintar
      var t = document.createElement("div");
      t.innerHTML = cajaTic(c, ctx.widDatos[c] || {});
      var nuevo = t.firstElementChild;
      if(nuevo) n.parentNode.replaceChild(nuevo, n);
    });
  } finally { anclaSoltar(); }
}
function ticketsFresco(motivo, forzar){
  if(!lan.base) return Promise.resolve(false);          // sin lan no hay a quien pedirle: queda el cache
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

// 2144 {oportunidades}: el widget `opportunities` (y su caja `decided`) se fueron del board a pedido
// de facundo ("saca el widget oportunidades es feo y no tiene sentido"). 2240 {widgets} paso 1: el dato
// tampoco viaja mas en widgets.json (eran 20.953 bytes cada 60 s que no pintaba nadie), asi que `chipsOp`
// arma el chip con la letra que diga el texto; `oportunidades.py` sigue entero como script.

// 1832: `cajaSombra` (el widget `models`) vive en `web/widgets/sombra.js` (la clave del setting y el id siguen `sombra`)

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
  var msg, crudo = true;
  if(p.fuente === "propuestas" && p.slug){
    if(accion === "aprobar"){
      msg = "orden: " + String(p.orden || ("tema " + tema + ": {" + p.slug + "} " + (p.detalle || p.titulo || ""))) +
            " — al terminar ejecutar python3 -m recetas.sin_propuestas aprobar " + p.slug;
    }else{
      msg = "orden: tema flos: {descartar-propuesta-" + p.slug + "} [toca: propuestas.md, propuestas-archivo.md] " +
            "ejecutar python3 -m recetas.sin_propuestas descartar " + p.slug + " y confirmar";
      tema = "flos";
    }
  }else if(accion === "aprobar"){
    msg = "dale " + p.n;
  }else{
    msg = "descartá la propuesta " + p.n + " («" + corto(p.orden, 90) + "»): borrala de propuestas-chat.md y no la encoles";
    crudo = false;
  }
  ctx.mandarAparte = true;
  try{
    alEnviar((ctx.accMandarFn || mandar)(msg, tema, crudo), function(ok, r){
      if(ok) return;
      delete propAcciones[k];
      propAccionGuardar();
      pintarWidgets(null);
      sistema("no salió (" + ((r && r.motivo) || "error") + ")", "error");
    });
  }finally{ ctx.mandarAparte = false; }
  return true;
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
            '<span class="g">esperando un dale' + (tf && tf !== "todos" ? " · " + esc(tf) : "") + "</span>";
  if(!pr.length) return caja("propuestas", ese, vacio("sin propuestas abiertas"), false, "propuestas");
  var clsNivel = {urgente: "r", mejora: "c", higiene: "a", infra: "g"};
  return caja("propuestas", ese, limFilas("propuestas", pr.map(function(p){
    var k = propKey(p);
    var nv = String(p.nivel || "mejora").toLowerCase();
    var tag = '<span class="' + (clsNivel[nv] || "a") + ' b">' + esc(nv) + "</span> ";
    var txtP = unaLinea(p.titulo || p.detalle || p.orden || "", 135);
    return it({tipo: "propuesta", tema: p.tema, d: p},
      tag + '<span class="g">' + esc(p.tema || "flos") + "</span> " + esc(txtP)) +
      '\n  <button class="btn dale" type="button" data-prop-ok="' + esc(k) + '">aprobar</button> ' +
      '<button class="btn" type="button" data-prop-no="' + esc(k) + '">descartar</button>';
  })).join("\n"), false, "propuestas");
}

function link(url, texto){
  return '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(texto) + "</a>";
}

function cajaPodcast(p){
  var eps = p.episodios || [], ab = abiertoPod();
  var btn = '<button class="btn" type="button" data-pod="1">' + (ab ? "cerrar" : "podcast") + "</button>";
  // dato esencial: el episodio de arriba (el mas nuevo) y cuantos hay
  var ult = eps[0];
  var extra = ult ? '<span class="b">' + esc(corto(ult.titulo, 42)) + "</span>" +
                    '<span class="g"> · ' + eps.length + " ep</span>"
                  : '<span class="g">sin episodios</span>';
  // automatico apagado en daemon.json (podcast_auto.activo: false)
  if(p.pausa) extra = '<span class="a">' + esc(p.pausa) + "</span> " + extra;
  if(!ab) return caja("podcast", extra, btn + '<span class="g">' + (eps.length ? "tocá para ver los links" : "sin episodios") + "</span>",
                      false, "podcast");
  var filas = [btn + link(p.web || "#", "la web del podcast")];
  if(!eps.length) filas.push(vacio("sin episodios"));
  eps.forEach(function(e){
    filas.push(it({tipo: "episodio", tema: "flos", d: e},
               '<span class="g">' + esc((e.fecha || "").slice(5)) +
               // la hora de la ultima actualizacion (el podcast vivo se republica con el mismo id)
               (/T\d\d:\d\d/.test(e.actualizado || "") ? " · act " + esc(hora12(e.actualizado.slice(11, 16))) : "") +
               "</span> " + esc(e.titulo)));
    filas.push("  " + (e.voces || []).map(function(v){
      return link(v.url, v.voz + (v.min ? " " + v.min + "m" : ""));
    }).join(" · "));
  });
  return caja("podcast", extra, limFilas("podcast", filas).join("\n"), false, "podcast");
}
function cajaDj(p){
  // motor `fuzzer/dj`: la cola nocturna de spotify. orden fijo, huecos aleatorios.
  if(!p.plan) return caja("dj", '<span class="g">fuzzer · sin plan</span>',
    '<span class="g">' + esc(p.texto || "sin plan") + "</span>", false, "dj");
  // dato esencial: que esta pasando ahora y cuantos bloques van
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

// carga de salud desde el widget (1432): sale `salud cargar: ...` a la pestaña personal sin tocar la caja del chat
// (`mandarAparte`) y lo resuelve el daemon sin modelo (`recetas/salud_chat.cmd`). `spCarga` pinta `guardando`
// hasta que llega la respuesta, y despues su linea de confirmacion unos minutos.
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
function spDia(fecha, p){
  return fecha === ((p || {}).hoy || {}).fecha ? "hoy" : fecha === ((p || {}).ayer || {}).fecha ? "ayer" : fecha;
}
function spItemTxt(x, p){
  var dia = spDia(x.fecha, p), v = x.tipo === "peso" ? (+x.valor).toFixed(1) + " kg" : String(x.valor);
  return x.tipo + " <code>" + esc(unaLinea(v, 60)) + "</code>" + (dia === "hoy" ? "" : ' <span class="g">(' + esc(dia) + ")</span>");
}
function cajaSaludPersonal(p){
  // salud de facundo (tema personal, 2026-09-13): peso y tendencia, comidas de hoy, racha y edad.
  // lo arma `recetas/salud_personal.py` (`widget()`). 1432 (facundo, 2026-09-15: "no puedo cargarle cosas desde
  // el widget"): la primera fila `+ cargar` abre un modal con texto libre, cada dato de hoy y ayer se toca para
  // corregir o borrar, y la linea `guardé` (o la ultima carga del json) se toca para deshacer.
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
  if(!p.hoy){                                   // json viejo (antes de 1432): lo de siempre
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
  // 1653 (facundo, 2026-09-15: "quiero un programa, no hojas de palabras"): cuantas reglas tienen script, hook o test
  // que las haga cumplir, las rotas y la deuda en prosa. lo arma `recetas/reglas_chequeo.py` cada 6 h, cero tokens.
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

// widget `igcola` (1929 {colaig}): vive en `web/widgets/igcola.js` y pide `igcola.json` por la lan cada 2 s
// (`recetas/ig_cola_fresca.py`), como `agent` con `cola.json`: los follows y unfollows programados, con la hora
// a la que la franja los deja salir, el tope del dia y cuanto falta para el proximo.
// widget `seguidores`: se fue a `web/widgets/seguidores.js` (1915 {widgets}), que ademas pide su
// numero fresco por la lan (`seguidores.json`, `recetas/ig_contador.py`), como `agent` con `cola.json`.

function cajaMail(p){
  // el chequeo del mail: adaptativo (facundo, 2026-09-12). 15 min de base, 2 min con conversacion
  // abierta, y vuelve a 15 al enfriarse. lo decide `recetas/mail_fuzzer.py` (`intervalo()`).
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

// que filas se ven segun el `[⚙]`: fuente, cuantas por fuente y "solo lo nuevo". el json trae
// `candidatos` (todo lo que hay), asi que cambiar una setting no vuelve a pedirle nada a nadie.
// lo que facundo ya saco con swipe o boton (1229): se esconde en el acto, sin esperar a que el daemon
// republique `widgets.json`. vence a los 2 dias (para entonces la receta ya no lo manda).
var QV_OCULTOS = "agente_que_ver_ocultos", QV_VIDA_MS = 2 * 86400000, QV_UMBRAL = 0.4;
function qvOcultos(){
  var o = {}, ahora = Date.now(), cambio = false;
  try{ o = JSON.parse(localStorage.getItem(QV_OCULTOS) || "{}") || {}; }catch(x){ o = {}; }
  Object.keys(o).forEach(function(k){ if(!(ahora - (+o[k] || 0) < QV_VIDA_MS)){ delete o[k]; cambio = true; } });
  if(cambio) try{ localStorage.setItem(QV_OCULTOS, JSON.stringify(o)); }catch(x){}
  return o;
}
function qvOcultar(id){
  var o = qvOcultos(); o[id] = Date.now();
  try{ localStorage.setItem(QV_OCULTOS, JSON.stringify(o)); }catch(x){}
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
  // `que ver` (facundo, 2026-09-12): 5 cosas para poner ahora, con link directo al titulo. lo arma
  // `recetas/que_ver.py` con las sesiones de facundo (youtube y prime por cookies; plex, disney+,
  // max y flow atan la sesion a tokens y necesitan login aca). tocar una fila abre el modal a/b/c.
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
// SERVER (la geekom, main), MAC (la macbook) y CLOUD (todavia no existe: gris). los datos salen de
// `widgets.json` (clave `nodos`, la arma `recetas/nodos.py` sin gastar un token). tocar un nodo abre
// el modal de siempre con sus acciones: revivir y poner de guardia.
var nodosEl = null;
function pintarNodos(n){
  if(!nodosEl) nodosEl = $("nodos");
  if(!nodosEl) return;
  var ns = (n && n.nodos) || [];
  if(!ns.length){ nodosEl.innerHTML = '<span class="g" style="font-size:13px">nodos…</span>'; return; }
  // el que lleva mas tiempo corriendo a la izquierda; sin `uptime_s` al final en su orden (nodos.orden_uptime)
  var orden = ns.map(function(x, i){ return i; }).sort(function(a, b){
    var ua = ns[a].uptime_s, ub = ns[b].uptime_s;
    var sa = typeof ua !== "number", sb = typeof ub !== "number";
    if(sa !== sb) return sa ? 1 : -1;
    if(!sa && ua !== ub) return ub - ua;
    return a - b;
  });
  nodosEl.innerHTML = orden.map(function(i){
    var x = ns[i];
    var col = ["verde", "amarillo", "naranja", "rojo", "gris"].indexOf(x.color) >= 0 ? x.color : "gris";
    var mot = (x.motivos || []).join(" \u00b7 ") || x.estado || "";
    return '<span class="nodo' + (x.main || x.guardia ? " main" : "") + '" role="button" tabindex="0" data-nodo="' + i +
      '" title="' + esc((x.nombre || x.id || "?").toLowerCase() + " \u00b7 " + col + (mot ? ": " + mot : "")) + '">' +
      '<span class="luz ' + col + '"></span>' + esc(x.nombre || x.id || "?") + "</span>";
  }).join("");
}
function abrirNodo(e){
  var b = e.target.closest(".nodo[data-nodo]");
  if(!b) return;
  var n = ((ctx.widDatos || {}).nodos || {}).nodos || [];
  var x = n[+b.dataset.nodo];
  if(!x) return;
  abrirModal({tipo: "nodo", tema: x.id === "mbp" ? "flos" : "server", d: x});
  // el del server dice "habla por: lan|tailscale|buzón" (1166): si cambia el camino con el menu abierto, se repinta
  if(modalAbierto){ modalAbierto.nodoId = x.id; modalAbierto.reabrir = function(){ abrirNodo(e); }; }
}

// ---------- notificaciones: los avisos sin leer (facundo, 2026-09-13, orden 1162) ----------
// los datos salen de `widgets.json` (clave `notificaciones`, `widgets_json.w_notificaciones`: id estable, texto,
// fecha, tema). responder o cerrar marca el id en `avLeidos`, que viaja en `tabs.json`.
// 2151 {tira} (facundo, 2026-09-19: "las notificaciones EN EL CHAT te habia dicho que las saques"): la tira que
// pintaba el mas nuevo adentro del chat se fue del todo. lo que queda aca es el dato (quien esta sin leer, el
// detalle, responder y las leidas sincronizadas), y lo PINTA solo la campana (1166 / 2022) o el modal de push.
var notisPor = {};                 // id -> aviso sin leer, lo ultimo pintado
function leidosLimpios(){
  var ids = Object.keys(ctx.avLeidos);
  if(!ids.length) return null;
  ids.sort(function(a, b){ return (+ctx.avLeidos[b] || 0) - (+ctx.avLeidos[a] || 0); });
  var o = {};
  ids.slice(0, AVL_TOPE).forEach(function(i){ o[i] = +ctx.avLeidos[i] || 0; });
  return o;
}
// llego la lista de leidas del buzon (o del cache): se suman. "remoto" = sume alguna del otro, "mio" = yo tengo
// alguna que el otro no (hay que publicar), "igual" = nada nuevo. false si no vino nada.
function recibirLeidos(rem){
  if(!rem || typeof rem !== "object") return false;
  var sume = false, tengo = false;
  Object.keys(rem).forEach(function(i){
    var t = +rem[i] || 1;
    if(!ctx.avLeidos[i]){ ctx.avLeidos[i] = t; sume = true; }
  });
  // podar avLeidos al mismo AVL_TOPE que leidosLimpios() antes de comparar contra rem:
  // si no, al superar 400 avisos leidos las claves podadas disparan "mio" y publican tabs.json en bucle.
  var ksA = Object.keys(ctx.avLeidos);
  if(ksA.length > AVL_TOPE){
    ksA.sort(function(a, b){ return (+ctx.avLeidos[b] || 0) - (+ctx.avLeidos[a] || 0); });
    ksA.slice(AVL_TOPE).forEach(function(i){ delete ctx.avLeidos[i]; });
  }
  Object.keys(ctx.avLeidos).forEach(function(i){ if(!(i in rem)) tengo = true; });
  if(sume){ guardarCache(); pintarAvisos(); }
  return tengo ? "mio" : sume ? "remoto" : "igual";   // con alguna mia de mas se publica: los dos quedan con la suma
}
function marcarLeidos(ids){
  var ahora = Date.now(), cambio = false;
  (ids || []).forEach(function(i){
    if(i && String(i).indexOf("local-") === 0){   // 2102: un aviso del board se cierra sacandolo, no viaja al server
      var k = notisLocales.findIndex(function(n){ return n.id === i; });
      if(k >= 0){ notisLocales.splice(k, 1); cambio = true; }
      return;
    }
    if(i && !ctx.avLeidos[i]){ ctx.avLeidos[i] = ahora; cambio = true; }
  });
  if(!cambio) return false;
  guardarCache();
  publicarTabs(true);
  pintarAvisos();
  return true;
}
// 2102 {resultado}: avisos que nacen en el board (un fetch de la charla de otra pestaña que fallo) viven aca,
// solo en memoria: nunca en el chat, nunca en un jsonl, nunca en `avisos.md`. entran a la campana como los del
// server, con `familia` para que los repetidos sean UNA fila (`· N`), y cerrarlos los saca de la lista.
var notisLocales = [], notiLocalN = 0;
function notiLocal(familia, texto, tema, nivel){
  var d = new Date(), f = d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " +
          pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  var n = {id: "local-" + familia + "-" + (++notiLocalN), ts: Math.floor(d.getTime() / 1000), fecha: f,
           texto: String(texto || ""), nivel: nivel || "amarillo", clase: "accion", familia: familia || "",
           tema: tema && esTema(tema) ? normTema(tema) : "flos", local: true};
  notisLocales.push(n);
  pintarAvisos();
  return n.id;
}
function notiLocalCerrar(id){   // 4214: cerrar una local sin tocar `avLeidos` ni publicar las pestañas
  var k = notisLocales.findIndex(function(n){ return n.id === id; });
  if(k < 0) return false;
  notisLocales.splice(k, 1);
  pintarAvisos();
  return true;
}
function notisNoLeidas(){
  var ns = ((ctx.widDatos || {}).notificaciones);
  ns = (Array.isArray(ns) ? ns : []).concat(notisLocales);
  return ns.filter(function(n){ return n && n.id && !ctx.avLeidos[n.id]; })
           .sort(function(a, b){ return (+b.ts || 0) - (+a.ts || 0); });
}
// 2022 {campana}: la clase la escribe o la infiere el server (`recetas/nivel_aviso.clase`), ortogonal al color.
// facundo: "necesito recibir menos del 10% de las notificaciones": a la campana y a la tira entran SOLO los
// `accion` (los que piden que decida, tipee, confirme o mire algo); lo `info` vive en la solapa `todo`.
// sin el campo (un `widgets.json` viejo del cache o del buzon) vale `accion`: se ve como antes del filtro, nunca
// una campana vacia por un json de ayer
function claseNoti(n){ return n && n.clase === "info" ? "info" : "accion"; }
function familiaNoti(n){ return n && typeof n.familia === "string" ? n.familia : ""; }
// los `accion` de una misma familia en UNA fila (seis `regla rota` le dicen lo mismo): la mas nueva manda y
// lleva el `· N`; cerrarla cierra las N. `ns` viene ordenado de lo mas nuevo a lo mas viejo.
function notisAccion(ns){
  ns = ns || notisNoLeidas();
  var por = {}, out = [];
  ns.forEach(function(n){
    if(claseNoti(n) !== "accion") return;
    var f = familiaNoti(n), g = f ? por[f] : null;
    if(g){ g.n++; g.ids.push(n.id); if(n.critica) g.noti = n; return; }
    g = {noti: n, n: 1, ids: [n.id], familia: f};
    if(f) por[f] = g;
    out.push(g);
  });
  // 7245 {propuestas-y-notificaciones-raiz}: caidas criticas (`critica: true`) siempre arriba de todo,
  // conservando el orden mas-nuevo-arriba dentro de las criticas y dentro del resto.
  out.sort(function(a, b){
    var ca = a.noti && a.noti.critica ? 0 : 1, cb = b.noti && b.noti.critica ? 0 : 1;
    if(ca !== cb) return ca - cb;
    return 0;
  });
  return out;
}
// 7353: helpers puros de notificaciones en web/modulos/utils.js
function horaNoti(n){ return U.horaNoti(n); }
function temaNoti(n){ return n && n.tema && esTema(n.tema) ? normTema(n.tema) : "flos"; }
var RE_MARCA_NOTI = U.RE_MARCA_NOTI;
function textoNoti(n){ return U.textoNoti(n); }
var RE_NL_NOTI = U.RE_NL_NOTI;
function renglonesNoti(t){ return U.renglonesNoti(t); }
function tituloNoti(n){ return U.tituloNoti(n); }
function cortoNoti(n){ return U.cortoNoti(n); }
// repinta lo que depende de los avisos sin leer: el badge de la campana, su desplegable si esta abierto y el
// modal de una push ya abierta. desde la 2151 {tira} no hay nada mas que pintar: el chat no muestra avisos.
function pintarAvisos(){
  if(ctx.notiPush) setTimeout(refrescarNotiPush, 0);   // 1350: llego widgets.json con el aviso del modal abierto
  var ns = notisNoLeidas();
  notisPor = {};
  ns.forEach(function(n){ notisPor[n.id] = n; });   // el mapa lleva todas: la solapa `todo` abre cualquiera
  pintarCampana(ns);            // el badge y, si esta abierto, el desplegable
}
// la cita que lleva la respuesta: `> aviso hh:mm: <texto>` + linea vacia (el daemon la separa con `marcas_chat`)
function citaNoti(n){
  return "> aviso " + (hora12((n.fecha || "").slice(11, 16)) || (n.fecha || "").slice(0, 16)) +
         ": " + unaLinea(textoNoti(n).replace(RE_NL_NOTI, " · "), ESC_CHARS) + "\n\n";
}
function responderNoti(n, texto){
  texto = String(texto || "").trim();
  if(!n || !texto) return false;
  if(ctx.enviando){ sistema("hay un mensaje saliendo: tocá responder de nuevo en un segundo."); return false; }
  var tema = temaNoti(n);
  cerrarModal();
  marcarLeidos([n.id]);
  if(ctx.tabs.indexOf(tema) < 0 || temaActivo() !== tema) abrirTab(tema);
  if(esVistaMobile()) verPanel("chat");
  mandar(citaNoti(n) + texto, tema);
  return true;
}
function abrirNoti(id){
  var n = notisPor[id];
  if(!n) return false;
  var tema = temaNoti(n);
  var txtN = renglonesNoti(textoNoti(n));   // 2238 {cola} paso 5: el parte de la mañana es de varios renglones
  var conUrl = RE_URL.test(txtN);
  RE_URL.lastIndex = 0;
  // 2202 {forzar} pieza 3: el aviso de "la cola espera" trae `[forzar:<n>]`, y eso es un boton adentro del
  // aviso (2151 {tira}: la campana es el UNICO lugar donde se ve un aviso; 2022: solo lo que pide decidir).
  var mf = /\[forzar:(\d{1,5})\]/.exec(n.texto || "");
  var accForzar = mf ? [["forzar: largarla ya", function(){
        cerrarModal(); marcarLeidos([n.id]);
        (ctx.accMandarFn || mandar)("forzar " + mf[1], tema, true);
      }, true]] : [];
  pintarModal({titulo: "aviso · " + horaNoti(n), tema: tema, noti: n.id, acciones: accForzar.concat([
    ["responder", function(){
      var c = $("notiresp");
      if(!responderNoti(n, c && c.value) && c) c.focus();
    }, !mf],
    ["cerrar sin responder", function(){ cerrarModal(); marcarLeidos([n.id]); }, false]
  ]), cuerpo: (conUrl ? enlaces(esc(txtN)) : esc(txtN)) +
    '\n\n<span class="g">' + esc(n.fecha || "") + '</span> <span class="g">tema</span> <span class="c">' + esc(tema) +
    (n.tema ? "" : " (sin tema)") + "</span>" +
    '<textarea id="notiresp" class="nresp" rows="3" placeholder="responder (opcional)" enterkeyhint="send" ' +
    'autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>'});
  return true;
}
// ---------- campana: todas las no leidas, con badge del color de la peor (facundo, 2026-09-13, orden 1166) ----------
// "desplegame notificaciones que yo no haya cerrado ni respondido, o que hayan sucedido durante la noche sin nadie
// mirando el board". el badge dice cuantas y su fondo es el nivel de la peor; cada fila tiene el circulito de su
// nivel y las mismas acciones que la tira: abrir el detalle, responder, cerrar sin responder. mas `cerrar todas`.
// el nivel lo pone el daemon en avisos.md (`[rojo] ...`, `recetas/nivel_aviso.py`) y llega como `nivel`.
var NIVELES_NOTI = ["rojo", "naranja", "amarillo", "verde", "gris"];   // de peor a mejor
function nivelNoti(n){ return n && NIVELES_NOTI.indexOf(n.nivel) >= 0 ? n.nivel : "gris"; }
function peorNivel(ns){
  var j = NIVELES_NOTI.length - 1;
  (ns || []).forEach(function(n){ j = Math.min(j, NIVELES_NOTI.indexOf(nivelNoti(n))); });
  return NIVELES_NOTI[j];
}
var campanaAbierta = false;
var campanaSolapa = "accion";   // 2022 {campana}: `accion` (lo que te pide algo) o `todo` (tambien lo de sistema)
function pintarCampana(ns){
  ns = ns || notisNoLeidas();
  var acc = notisAccion(ns);    // 2022: el contador cuenta SOLO las filas que piden una decision
  var b = $("badge"), c = $("campana");
  if(b){
    b.textContent = acc.length ? (acc.length > 99 ? "99+" : String(acc.length)) : "";
    b.className = "badge " + (acc.length ? peorNivel(acc.map(function(g){ return g.noti; })) : "oculta");
  }
  if(c) c.title = acc.length ? "notificaciones: " + acc.length + " para vos" : "notificaciones";
  if(campanaAbierta) pintarListaNotis(ns);
}
// 2022 {campana}: dos solapas en el MISMO panel (sin modal nuevo), `para vos` abierta por default y `todo` a un
// toque, sin badge. una fila puede ser un grupo de familia (`· N`): cerrarla cierra las N de una.
function filaNoti(g){
  var n = g.noti, ids = g.ids.join(","), veces = g.n > 1 ? ' <span class="nn">· ' + g.n + "</span>" : "";
  return '<div class="nfila" data-nid="' + esc(n.id) + '">' +
    '<button class="nabrir" type="button" data-nabrir="' + esc(n.id) + '" title="' + esc(cortoNoti(n)) + '">' +
      '<span class="luz ' + nivelNoti(n) + '"></span><span class="nh">' + esc(horaNoti(n)) + "</span>" +
      '<span class="nt">' + esc(tituloNoti(n)) + "</span>" + veces + "</button>" +
    '<button class="nacc" type="button" data-nresp="' + esc(n.id) + '">responder</button>' +
    '<button class="nacc nx" type="button" data-ncerrar="' + esc(ids) + '" title="' +
      (g.n > 1 ? "cerrar las " + g.n : "cerrar sin responder") + '" aria-label="cerrar sin responder">×</button></div>';
}
function pintarListaNotis(ns){
  var el = $("nlista");
  ns = ns || notisNoLeidas();
  var acc = notisAccion(ns);
  var todo = campanaSolapa === "todo";
  var filas = todo ? ns.map(function(n){ return {noti: n, n: 1, ids: [n.id], familia: ""}; }) : acc;
  var tit = todo ? (ns.length ? ns.length + " sin leer" : "al día")
                 : (acc.length ? acc.length + " para vos" : "nada para vos");
  el.innerHTML = '<div class="nsol">' +
      '<button class="nsolb' + (todo ? "" : " on") + '" type="button" data-nsol="accion">para vos' +
        (acc.length ? " (" + acc.length + ")" : "") + "</button>" +
      '<button class="nsolb' + (todo ? " on" : "") + '" type="button" data-nsol="todo">todo' +
        (ns.length ? " (" + ns.length + ")" : "") + "</button>" +
      '<span class="nsoltit">' + esc(tit) + "</span></div>" +
    (filas.length ? filas.map(filaNoti).join("") +
        '<button class="ntodas" type="button" data-ntodas="1">cerrar ' + (todo ? "todas" : "estas") + "</button>"
     : '<div class="nvacio">' + (todo ? "nada sin leer" : "nada que necesite algo tuyo · tocá `todo` para ver el resto") +
       "</div>");
}
function abrirCampana(){
  cerrarMenu();
  campanaAbierta = true;
  campanaSolapa = "accion";   // 2022: cada vez que se abre arranca en `para vos`
  var el = $("nlista");
  pintarListaNotis(notisNoLeidas());
  el.style.top = Math.round($("cabecera").getBoundingClientRect().bottom + 4) + "px";
  el.classList.remove("oculta");
  $("nfondo").classList.remove("oculta");
  $("campana").classList.add("on");
  return true;
}
function cerrarCampana(){
  if(!campanaAbierta) return;
  campanaAbierta = false;
  $("nlista").classList.add("oculta"); $("nlista").innerHTML = "";
  $("nfondo").classList.add("oculta");
  $("campana").classList.remove("on");
}

// ---------- persona: menu de cuenta (facundo, 2026-09-13, orden 1166) ----------
// reemplaza al `[⚙]` de arriba a la derecha: settings del board, `reinicia` con confirmacion y abajo de todo
// `salir`. 1806 (facundo, 2026-09-16): las opciones de cuenta se fueron de aca: la cuenta se cambia desde el
// widget `gasto` (tocar `faacuu` u `orugote` abre su modal con el boton verde). el titulo sigue diciendo cual usa.
function cuentaEnUso(){
  var rep = ((ctx.widDatos || {}).gasto || {}).reparto || {};
  // 1915 {widgets}: `agente.cuenta` puede ser `sin cuenta hasta ...`; para el menu del tipito vale `cuenta_activa`
  var ag = (ctx.widDatos || {}).agente || {};
  return {elegida: rep.elegida || ag.cuenta_activa || ag.cuenta || "", modo: rep.modo || ""};
}
// ---------- 2086 {notificaciones}: el checkbox del modo notificaciones (facundo, 2026-09-18, por audio) ----------
// "el setting de notificaciones tiene que ser algo GLOBAL que se setea en el dropdown de la personita", y en la
// correccion de las 11:21 pm: "que deje de ser un switch de dos botones y pase a ser un CHECKBOX, un solo control
// marcable/desmarcable, con el molde de los que ya existen", y la etiqueta **`notificaciones de audio enviado`**,
// nunca "notificaciones" a secas: el board ya tiene otros avisos del sistema y se confunden.
// global de verdad: el estado no vive en este telefono (`tabs.json` es de este dispositivo, lo dice el propio
// `settings del board`), vive en el server (`widgets.json` -> `agente.notificaciones`, archivo
// `tmp/push-notificaciones.json`), asi que un reload no lo pierde y el celu y la compu ven lo mismo.
// marcarlo manda `notificaciones on|off` a la pestaña `tools` sin pasar por la caja del chat, y queda marcado AL
// TOQUE (1659: un control que espera al server parece roto): `notiPuesto` lo sostiene hasta que el `widgets.json`
// siguiente diga lo mismo.
var NOTI_ETIQUETA = "notificaciones de audio enviado";
var notiPuesto = null;        // lo que acabo de tocar, mientras el server no conteste
function notiModo(){
  var v = ((ctx.widDatos || {}).agente || {}).notificaciones;
  if(notiPuesto !== null && notiPuesto.v !== !!v && Date.now() - notiPuesto.ts < 20000) return notiPuesto.v;
  notiPuesto = null;
  return !!v;
}
function notiPoner(on){
  notiPuesto = {v: !!on, ts: Date.now()};
  ctx.mandarAparte = true;
  try{ mandar("notificaciones " + (on ? "on" : "off"), "flos", true); }
  finally{ ctx.mandarAparte = false; }
}
function notiFila(){
  var f = document.createElement("div");
  f.className = "cswf";
  f.appendChild(moldeCheck({nombre: "notiglobal", txt: NOTI_ETIQUETA, valor: notiModo(),
                            aria: NOTI_ETIQUETA, clase: "cchk",
                            accion: function(marcado, i, l){
                              notiPoner(marcado);
                              var g = l.parentNode && l.parentNode.querySelector(".cswg");
                              if(g) g.textContent = "mandando…";
                            }}));
  var g = document.createElement("span");
  g.className = "cswg";
  g.textContent = "te suena cuando el audio de una respuesta ya se puede escuchar";
  f.appendChild(g);
  return f;
}

// ---------- {rediseno}: selector de temas (facu / nuevo) ----------
var TEMA_LS = "agente_board_tema";
var temaActual = "facu";

function aplicarTema(nombre, avisar){
  if(nombre !== "nuevo" && nombre !== "facu") nombre = "facu";
  temaActual = nombre;
  try { localStorage.setItem(TEMA_LS, nombre); } catch(x){}
  var link = $("csstema");
  if(!link){
    link = document.createElement("link");
    link.id = "csstema";
    link.rel = "stylesheet";
    document.head.appendChild(link);
  }
  var ver = (document.querySelector('meta[name="agente-web-version"]') || {}).content || ctx.verEmbebida || ctx.verWeb || "";
  var nuevaRuta = (nombre === "nuevo" ? "tema-nuevo.css" : "tema-facu.css") + (ver ? "?v=" + encodeURIComponent(ver) : "");
  if(link.getAttribute("href") !== nuevaRuta){
    link.setAttribute("href", nuevaRuta);
  }
  document.documentElement.setAttribute("data-tema", nombre);
  document.body.classList.toggle("tema-nuevo", nombre === "nuevo");
  document.body.classList.toggle("tema-facu", nombre === "facu");
  var bTxt = document.querySelector("#ver-tema .mvtxt");
  if(bTxt) bTxt.textContent = "tema: " + nombre;
  if(avisar && typeof sistema === "function"){
    sistema("tema activo: " + nombre);
  }
  return temaActual;
}

function alternarTema(){
  var nuevo = (temaActual === "nuevo") ? "facu" : "nuevo";
  return aplicarTema(nuevo, true);
}

function abrirPersona(){
  cerrarCampana();
  // 2118 {barra}: el tipito vive adentro del menu de la hamburguesa, asi que su dropdown cuelga de la
  // hamburguesa (siempre a la vista), pegado al borde izquierdo, y el menu se cierra antes
  menuVCerrar();
  var r = $("hamb").getBoundingClientRect(), cu = cuentaEnUso(), auto = cu.modo === "auto";
  var ops = [];
  ops.push({nodo: notiFila(), nombre: NOTI_ETIQUETA});
  ops.push(["tema: " + (temaActual === "nuevo" ? "nuevo (cambiar a facu)" : "facu (cambiar a nuevo)"), function(){ alternarTema(); }]);
  ops.push(["settings del board", function(){ pintarModal(modalBoard()); }]);
  ops.push(["reinicia", function(){ pintarModal(modalReinicia()); }]);
  ops.push(["salir", function(){ pintarModal(modalSalir()); }]);
  return menu(Math.max(4, Math.round(r.left)), Math.round(r.bottom + 4),
              "cuenta en uso: " + (cu.elegida || "?") + (auto ? " (auto)" : ""), ops, null);
}

// en la caja de respuesta: cmd/ctrl+enter manda (enter solo hace salto, como en el celu)

// ---------- el board por modulos (orden 1793, 2026-09-16: "como las secciones de shopify") ----------
// el shell (este archivo) es el arranque, el transporte, las pestañas y el chat. cada widget migrado vive en
// `web/widgets/<clave>.js` y se carga aparte, con su version en el `?v=`. cuando `version.json` dice que cambio
// SOLO el css, se intercambia el `href` del `<link>` (`swapCss`) y no se recarga nada; si cambio SOLO el modulo
// de un widget ya migrado, se vuelve a cargar ese archivo y se repinta ESA caja (`repintarMod`), sin tocar el
// chat, su scroll ni lo que este tipeado. si cambio el shell (o algo que no se sabe repintar), el reload de
// siempre. un modulo no ve el adentro del shell: solo esto.
var MODULOS = ["gasto", "agent", "sombra", "seguidores", "igcola", "claves", "madrugada", "cadenas", "inversiones", "standup"];   // widgets migrados, en `web/widgets/<clave>.js` (1832: `models` = clave `sombra`)
var MOD_DATOS = {gasto: "gasto", agent: "agente"};   // de que campo de `widgets.json` come cada uno
var mods = {}, modsVer = {}, modsTimers = {}, modsError = {}, modCargando = null, modsCargas = 0;
var visibleForzada = false;   // 1849: las pruebas headless corren con `document.hidden` y fuerzan `B.visible()`

// 1843 (facundo, 2026-09-17): toda tabla de widget (`queue`, la escalera de `models`) ocupa el 100% del ancho de
// la caja con columnas `fr` proporcionales al contenido, nunca anchos fijos que dejen hueco a la derecha. `cols` es
// una lista por columna con los textos de sus celdas (sin la cabecera: su `min-content` ya pone el piso); el valor
// es `grid-template-columns`. la primera columna es el nombre: `minmax(0, Nfr)`, la unica que se achica y se corta
// con `…`, asi en el celu entra sin scroll horizontal; las demas `Nfr` con piso `auto` (una hora no se parte).
function gridFr(cols){
  return (cols || []).map(function(celdas, i){
    var n = 2;
    (celdas || []).forEach(function(t){ n = Math.max(n, String(t == null ? "" : t).length); });
    return i === 0 ? "minmax(0," + n + "fr)" : n + "fr";
  }).join(" ");
}
function limpiarIgCola(w){
  if(!w || typeof w !== "object") return w;
  if(Array.isArray(w.frenos)) w.frenos = w.frenos.filter(function(t){ return t === "follow" || t === "unfollow"; });
  if(Array.isArray(w.tabla)) w.tabla = w.tabla.filter(function(f){ var t = (f && (f.tipo || f.que)) || ""; return t === "follow" || t === "unfollow"; });
  return w;
}
var BOARD = {
  contrato: 1,
  registrar: function(clave, api){
    if(clave === "igcola" && api){
      var origRecibir = api.recibir, origHtml = api.html, origPintar = api.pintar;
      if(typeof origRecibir === "function"){
        api.recibir = function(j){
          if(j && j.igcola) limpiarIgCola(j.igcola);
          return origRecibir.call(this, j);
        };
      }
      if(typeof origHtml === "function"){
        api.html = function(w){ return origHtml.call(this, limpiarIgCola(w)); };
      }
      if(typeof origPintar === "function"){
        api.pintar = function(w, nodo){ return origPintar.call(this, limpiarIgCola(w), nodo); };
      }
    }
    mods[clave] = api; delete modsError[clave]; modsCargas++;
  },
  // lo que un modulo puede usar del shell, y nada mas
  esc: esc, it: it, caja: caja, vacio: vacio, wset: wset, limFilas: limFilas, corto: corto, pad: pad,
  gridFr: gridFr,   // 1843: las columnas de una tabla de widget, en `fr` proporcional al contenido
  barraUso: barraUso, moldeSwitch: moldeSwitch, moldeSwitchReg: moldeSwitchReg,
  moldeSwitchSacar: function(nombre){ delete MOLDE_SW[nombre]; },
  modalMolde: modalMolde,   // 1806: el modal de una cuenta del widget `gasto` usa el molde (esc cierra, sin borde)
  // 2190 {vista}: un modulo que es una VISTA (`claves`) pide su json al server por la lan (`GET /claves`) y
  // copia al portapapeles con el mismo boton de siempre (1214), sin que el valor pase por `sistema()`
  pedir: function(ruta, opts){ return docsPedir(ruta, opts); },
  tocarCopiar: tocarCopiar,
  abrirCuenta: function(c){ return lisAbrirCuenta(c); },   // {votador}: el arroba de un widget abre el votador de su lista
  repintarWidgets: repintarWidgets,
  // 1849 {fluida}: un widget puede pedir su pedazo fresco por la lan (nunca por github: sin lan no pide nada),
  // dejar ese dato en `widDatos` para que el repintado de 30 s no lo pise con uno mas viejo, y repintar su caja
  // con el ancla del chat clavada (1813). `bajar` devuelve `{status, json, etag}` o `{status: 304}`.
  lan: function(){ return !!lan.base; },
  visible: function(){ return !document.hidden || visibleForzada; },   // en background un widget no pide nada
  bajar: function(arch, etag){
    if(!lan.base) return Promise.reject(new Error("sin lan"));
    // directo al endpoint, sin el respaldo a github de `api()`: un pedazo de widget no existe en el buzon
    return apiLan("GET", "/repos/" + REPO + "/contents/" + arch, null, etag || null, "application/vnd.github.raw+json").then(function(r){
      if(arch === "igcola.json" && r && r.json && r.json.igcola) limpiarIgCola(r.json.igcola);
      return r;
    });
  },
  datos: function(clave, v){
    if(v){ ctx.widDatos = ctx.widDatos || {}; ctx.widDatos[clave] = clave === "igcola" ? limpiarIgCola(v) : v; }
    if(clave === "agente" || clave === "agent"){
      asegurarPestanasEnCurso();
      if(!ctx.renderando && typeof refrescarCajas === "function") refrescarCajas();
    }
  },
  anclado: function(fn){ anclaClavar(); try{ return fn(); } finally{ anclaSoltar(); } },
  // el chat es del shell: un widget que manda un comando lo manda por aca (sin burbuja, como el switch)
  mandarAparte: function(cmd, tema){
    ctx.mandarAparte = true;
    try{ return mandar(cmd, tema || "flos", false); }   // 2267: devuelve la promesa `{ok, via, motivo}` de `mandar()`
    finally{ ctx.mandarAparte = false; }
  },
  // cambiar UNA caja sin tocar el resto del panel
  reemplazar: function(nodo, html){
    if(!nodo) return null;
    var t = document.createElement("div");
    t.innerHTML = html;
    var n = t.firstElementChild;
    if(!n){ nodo.parentNode.removeChild(nodo); return null; }
    nodo.parentNode.replaceChild(n, nodo);
    return n;
  },
  // un timer de un modulo lo anota el shell: cuando el modulo se suelta, se apagan todos (nada colgado)
  cada: function(ms, fn){
    var id = setInterval(fn, ms);
    if(modCargando) (modsTimers[modCargando] = modsTimers[modCargando] || []).push(id);
    return id;
  },
  parar: function(id){ clearInterval(id); }
};
// 3814 {cola-sin-desfase} (facundo, 2026-10-16: "por que veo una cola vieja?"): al volver a la pestaña o tocar el `[↻]`
// la caja `queue` se confirma contra el server en el acto (el modulo olvida su backoff y pide la cola entera, sin etag).
// y si no logra confirmarse, la caja misma lo dice (`sin sync · hace N min`): nunca una cola pasada dibujada como viva.
function colaReanudar(){
  var m = mods.agent;
  if(m && m.reanudar){ try{ m.reanudar(); }catch(x){} }
}
// 3816 {foto-409-sync-cola}: ¿la caja de la cola esta marcada `sin sync`? (la lee `tick` para sondear la lan mas seguido)
function colaVieja(){
  try{ var m = mods && mods.agent; return !!(m && m.vivo && m.vivo().viejo); }catch(x){ return false; }
}

function modUrl(clave, v){ return "widgets/" + clave + ".js?v=" + encodeURIComponent(v || verWebCorta()); }
function verWebCorta(){ return (ctx.verWeb || ctx.verEmbebida || "0").split("/")[0]; }
// `file://` no deja `import()` (lo pide con cors y lo rechaza): ahi el MISMO archivo entra como script clasico.
// por eso los modulos no tienen `export`: se registran en `window.__board` y sirven para las dos formas.
function modScript(url){
  return new Promise(function(res, rej){
    var e = document.createElement("script");
    e.src = url; e.async = false;
    e.onload = function(){ if(e.parentNode) e.parentNode.removeChild(e); res(); };
    e.onerror = function(){ if(e.parentNode) e.parentNode.removeChild(e); rej(new Error("no cargo " + url)); };
    document.head.appendChild(e);
  });
}
function cargarModulo(clave, v){
  var url = modUrl(clave, v);
  modCargando = clave;
  var p = location.protocol === "file:" ? modScript(url)
        : Promise.resolve().then(function(){ return import("./" + url); }).catch(function(){ return modScript(url); });
  return p.then(function(){ modsVer[clave] = v || verWebCorta(); },
                function(e){ modsError[clave] = e.message || "no cargo"; })
          .then(function(){ modCargando = null; });
}
// de a uno: el modulo que se esta evaluando es el que anota sus timers (`BOARD.cada`)
function cargarModulos(v){
  return MODULOS.reduce(function(p, clave){
    return p.then(function(){ return mods[clave] ? null : cargarModulo(clave, v); });
  }, Promise.resolve()).then(function(){ if(ctx.widDatos) repintarWidgets(); });
}
function soltarMod(clave){
  (modsTimers[clave] || []).forEach(function(id){ clearInterval(id); });
  modsTimers[clave] = [];
  var m = mods[clave];
  delete mods[clave];
  if(m && m.destruir){ try{ m.destruir(); }catch(x){} }
}
function modDatos(clave){
  var d = (ctx.widDatos || {})[MOD_DATOS[clave] || clave] || {};
  return clave === "igcola" ? limpiarIgCola(d) : d;
}
// el html de un widget migrado; mientras no cargo, su caja dice que esta cargando (y no rompe el orden)
function modHtml(clave){
  var m = mods[clave];
  if(m) return m.html(modDatos(clave));
  return caja(clave, "", modsError[clave] ? '<span class="r">' + esc(modsError[clave]) + "</span>"
                                          : vacio("cargando..."), false, clave);
}
// cambio el modulo de un widget: se suelta el viejo (timers y listeners incluidos), se carga el nuevo
// y se repinta SOLO esa caja. el chat no se entera.
function repintarMod(clave, v){
  anclaClavar();                      // 1805: repintar una caja de widget no mueve el chat
  soltarMod(clave);
  return cargarModulo(clave, v).then(function(){
    var m = mods[clave];
    // 2190 {vista}: un modulo que es una VISTA entera (`claves`) no tiene caja en `#widgets`: su nodo es el
    // contenedor que declara en `vista`, y se repinta ahi mismo (con lo que ya tenia, sin volver a pedir).
    if(m && m.vista){ var c = document.getElementById(m.vista); if(c) m.abrir(c, false); }
    else{
      var nodo = document.querySelector('#widgets [data-w="' + clave + '"]');
      if(nodo && m) m.pintar(modDatos(clave), nodo);
      else repintarWidgets();
    }
    anclaSoltar();
    return !!mods[clave];
  });
}
// css: se enchufa el `<link>` nuevo al lado del viejo y recien cuando cargo se saca el viejo (sin parpadeo,
// sin perder scroll, ni lo tipeado, ni un modal abierto). es el hot reload de assets de shopify theme dev.
function swapCss(v){
  var vieja = $("cssppal");
  var viejaTema = $("csstema");
  if(!vieja) return Promise.resolve(false);
  anclaClavar();                      // 1805: el css nuevo puede cambiar los altos del chat
  return new Promise(function(res){
    var n = document.createElement("link");
    n.rel = "stylesheet";
    n.href = "estilos.css?v=" + encodeURIComponent(v);
    vieja.id = "cssviejo";
    if(viejaTema){
      var actualTema = (temaActual === "nuevo" ? "tema-nuevo.css" : "tema-facu.css") + "?v=" + encodeURIComponent(v);
      viejaTema.setAttribute("href", actualTema);
    }
    var listo = function(){
      if(vieja.parentNode) vieja.parentNode.removeChild(vieja);
      n.id = "cssppal";
      anclaSoltar();
      res(true);
    };
    n.onload = listo;
    n.onerror = listo;
    vieja.parentNode.insertBefore(n, vieja.nextSibling);
  });
}

function pintarWidgets(d, err){
  if(!d && !ctx.widDatos){
    widgetsEl.innerHTML = caja("widgets", "", err ? '<span class="r">' + esc(err) + "</span>" : vacio("cargando..."));
    return;
  }
  if(d) ctx.widDatos = d;
  d = ctx.widDatos;
  if(d && d.igcola) limpiarIgCola(d.igcola);
  // 1883 {periodo}: lo que acaba de bajar fresco de jira manda sobre un `widgets.json` mas viejo (por `jira_ts` o `TIC_HOLD`)
  if(d && ticFresco){
    var mantuvoAlguno = false;
    for(var kt in ticFresco.d){
      if(ticDebeMantenerFresco(ticFresco.d[kt], d[kt])){
        d[kt] = ticFresco.d[kt];
        mantuvoAlguno = true;
      }
    }
    if(!mantuvoAlguno && Date.now() - ticFresco.t >= TIC_HOLD){
      ticFresco = null;
      ticAviso = null;
    }
  }
  itemsW = {}; itemN = 0;            // los items del repintado anterior ya no existen
  var t0 = fecha(d.ts);
  var edad = t0 ? haceSeg((Date.now() - t0) / 1000) : "?";
  // cada caja con su clave: el orden lo pone `orden_widgets` (arrastrando el header) y las que
  // tengan la setting `oculto` no se pintan, pero se pueden volver a mostrar desde el pie.
  var partes = [
    ["server", cajaServer(d.server || {})],
    ["gasto", modHtml("gasto")],
    ["salud", cajaSalud(d.salud || {})],
    ["agent", modHtml("agent")],
    ["verificaciones", cajaVerif(d.verificaciones || {})],
    ["tickets_cx", cajaTicCX(d.tickets_cx || {})],
    ["tickets_mvp", cajaTicMVP(d.tickets_mvp || {})],
    ["tickets_qa", cajaTicQA(d.tickets_qa || {})],
    ["sombra", modHtml("sombra")],
    ["propuestas", cajaPropuestas(d.propuestas || [])],
    ["podcast", cajaPodcast(d.podcast || {})],
    ["dj", cajaDj(d.dj || {})],
    ["mail", cajaMail(d.mail || {})],
    ["que_ver", cajaQueVer(d.que_ver || {})],
    ["salud_personal", d.salud_personal ? cajaSaludPersonal(d.salud_personal) : ""],
    ["seguidores", d.seguidores ? modHtml("seguidores") : ""],
    ["igcola", d.igcola ? modHtml("igcola") : ""],
    ["madrugada", d.madrugada ? modHtml("madrugada") : ""],
    ["cadenas", ""],   // 3801 {chat-cadena-fija}: widget `cadenas` retirado (ex modHtml("cadenas"))
    ["inversiones", d.inversiones ? modHtml("inversiones") : ""],   // 2078: la cartera de ibkr, modulo
    ["standup", d.standup ? modHtml("standup") : ""],   // 2267 {standup}: el draft de la proxima standup, modulo
    ["reglas", d.reglas ? cajaReglas(d.reglas) : ""]
  ];
  var mapa = {}, hay = [];
  partes.forEach(function(pa){ if(pa[1]){ mapa[pa[0]] = pa[1]; hay.push(pa[0]); } });
  ctx.clavesW = ordenarClaves(hay);
  var ocultas = ctx.clavesW.filter(ocultoW);
  var html = ctx.clavesW.filter(function(c){ return !ocultoW(c); })
                    .map(function(c){ return mapa[c]; }).join("");
  html += '<div class="caja pie"><div class="cuerpo g">datos de hace ' + edad +
          (err ? ' · <span class="r">' + esc(err) + "</span>" : "") +
          (ocultas.length ? " · ocultos: " + ocultas.map(function(c){
            return '<button class="wbtn oc" type="button" data-mostrar="' + esc(c) + '" ' +
                   'title="volver a mostrarlo">' + esc(c) + "</button>";
          }).join(" ") : "") + "</div></div>";
  var y = $("panel-widgets").scrollTop;
  widgetsEl.innerHTML = html;
  if(typeof vistaEs === "function" && vistaEs("podcast")) podVistaPintar();   // 1875: la vista podcast vive del mismo json
  $("panel-widgets").scrollTop = y;
  pintarNodos(d.nodos);         // la barra de arriba: SERVER | MAC | CLOUD, con quien esta de guardia
  pintarAvisos();                // los avisos sin leer: el badge de la campana (la tira del chat se fue, 2151)
  if(!ctx.renderando && typeof refrescarCajas === "function") refrescarCajas();
}

// el `[↻]` del header: vuelve a bajar widgets.json aunque no haya cambiado (sin etag) y repinta.
// el json lo republica el script `widgets_web` del daemon cada 60 s, asi que esto trae lo ultimo
// publicado sin gastar un solo token.
// 1841 (facundo, 2026-09-17: "el widget no refresca cuando toco en refrescar"): dos causas. (1) por la lan el endpoint
// servia el json del script de 60 s (ahora `?fresco=1`, `cargarWidgets`). (2) `refrescando` podia quedar trabado en
// `true` para siempre: si `pintarWidgets` tiraba adentro del `catch`, el `then` que lo soltaba no corria y desde ahi
// cada toque del `[↻]` volvia sin hacer nada. ahora se suelta pase lo que pase y un refresco de mas de 15 s se da
// por muerto (`REFRESCO_TRABADO_MS`).
var refrescando = false, refrescos = 0, refrescandoDesde = 0, REFRESCO_TRABADO_MS = 15000;
function refrescarWidgets(clave){
  if(refrescando && Date.now() - refrescandoDesde < REFRESCO_TRABADO_MS) return Promise.resolve();
  refrescando = true; refrescandoDesde = Date.now(); refrescos++;
  var b = document.querySelector('#widgets [data-ref="' + (clave || "").replace(/"/g, "") + '"]');
  if(b) b.classList.add("girando");
  ctx.etagWid = null;
  if(clave === "agent") colaReanudar();   // 3814: el `[↻]` de la cola tambien la pide fresca por la lan
  if(clave && mods[clave] && typeof mods[clave].pedir === "function"){ try{ mods[clave].pedir(); }catch(x){} }
  function listo(){
    refrescando = false;
    var n = document.querySelector('#widgets [data-ref="' + (clave || "").replace(/"/g, "") + '"]');
    if(n) n.classList.remove("girando");
  }
  // 1883 {periodo}: el `[↻]` de una caja de jira le pega directo a `tickets.json?fresco=1` (~1 s) sin forzar
  // el armado completo de `widgets.json?fresco=1` (que antes vencia el timeout y tiraba la LAN). Solo cae a
  // `cargarWidgets(true)` si no hay LAN o si `tickets.json` falla.
  if(ticEsCaja(clave) && lan.base){
    return ticketsFresco("[↻]", true).then(function(ok){
      return ok ? undefined : cargarWidgets(true);
    }).catch(function(e){
      if(ruidoso(e)) pintarWidgets(null, e.message);
    }).then(listo, function(e){ listo(); throw e; });
  }
  return cargarWidgets(true).catch(function(e){
    if(ruidoso(e)) pintarWidgets(null, e.message);
  }).then(listo, function(e){ listo(); throw e; });
}

// 1666: `votaciones.json`, el archivo chico con las votaciones abiertas. va aparte de `widgets.json` porque el
// daemon lo publica por un carril con prioridad (`buzon.RESERVA_VOTAR`): aunque el buzon este al tope de la hora y
// los widgets queden viejos, esto llega fresco y el modal puede abrir. mismas reglas: si viene viejo, solo cierra.
var etagVot = null, votJsonUlt = 0;
function cargarVotaciones(){
  votJsonUlt = Date.now();
  return api("GET", "/repos/" + REPO + "/contents/votaciones.json", null, etagVot,
             "application/vnd.github.raw+json").then(function(r){
    if(r.status === 304) return;
    etagVot = r.etag;
    selDesdeWidgets(r.json);
  }).catch(function(e){ if(e && /404/.test(e.message || "")) return; throw e; });   // todavia no lo publico ningun daemon
}

// 1841 (facundo, 2026-09-17: "el widget no refresca cuando toco en refrescar"): por la lan el endpoint servia el json
// que dejo el script de 60 s, asi que tres toques seguidos traian lo mismo (mismo `ts`, mismo etag). con `fresco`
// (el `[↻]`) va `?fresco=1` y el daemon lo arma en el momento, cero tokens. sin lan (buzon) se baja lo publicado.
var widEnVuelo = null, widSeq = 0;
function cargarWidgets(fresco){
  if(!fresco && widEnVuelo) return widEnVuelo;
  ctx.widUlt = Date.now();
  var seq = ++widSeq;
  var q = fresco && lan.base ? "?fresco=1" : "";
  var p = api("GET", "/repos/" + REPO + "/contents/widgets.json" + q, null, fresco ? null : ctx.etagWid,
             "application/vnd.github.raw+json").then(function(r){
    if(seq < widSeq) return;   // respuesta vieja que llego despues de un pedido mas nuevo
    if(r.status === 304){ pintarWidgets(null); return; }
    var j = r.json;
    if(!fresco && j && ctx.widDatos && j.ts && ctx.widDatos.ts){
      var tj = fecha(j.ts), tw = fecha(ctx.widDatos.ts);
      if(tj && tw && tj < tw) return;   // nunca pisar datos frescos de la LAN con un snapshot viejo del buzon
    }
    var ahoraW = Date.now();
    if(j) ticClaves().forEach(function(c){ if(j[c]) j[c]._recibido_ms = ahoraW; });
    ctx.etagWid = r.etag;
    lanAnuncio(j);
    if(j && j.motor){
      ctx.cfgMotor = j.motor;
      if($("tab-motor-fila")) pintarFilaMotor();
    }
    selDesdeWidgets(j);   // 1407: respaldo del modal y del boton `votar` sin lan
    pintarWidgets(j);
    asegurarPestanasEnCurso();
  });
  if(!fresco){
    widEnVuelo = p.then(function(v){ widEnVuelo = null; return v; }, function(e){ widEnVuelo = null; throw e; });
    return widEnVuelo;
  }
  return p;
}

// ---------- arrastrar una caja para reordenarla (facundo, 2026-09-12) ----------
// se agarra del header (no de los botones `[↻]` `[⚙]`, que siguen funcionando): en la compu con el
// mouse (arranca al mover ARR_PX), en el celu con tap and hold de HOLD_MS, el mismo del menu
// contextual, que en el header no se pide. mientras se arrastra el panel no scrollea. el orden que
// queda se guarda en `tabs.json` (`orden_widgets`).
var ARR_PX = 5;
var arrW = null, arrUlt = 0, arrHold = null, arrTocado = null;
function cajaDeHeader(target){
  if(!target || !target.closest) return null;
  if(target.closest(".wbtn")) return null;
  var t = target.closest(".caja > .tit");
  if(!t) return null;
  var c = t.parentNode;
  return c && c.dataset && c.dataset.w ? c : null;
}
function arrEmpezar(nodo, y){
  if(arrW) return;
  var r = nodo.getBoundingClientRect();
  var ph = document.createElement("div");
  ph.className = "caja fantasma";
  ph.style.height = r.height + "px";
  nodo.parentNode.insertBefore(ph, nodo);
  nodo.classList.add("arrastrando");
  nodo.style.position = "fixed";
  nodo.style.left = r.left + "px";
  nodo.style.top = r.top + "px";
  nodo.style.width = r.width + "px";
  nodo.style.zIndex = "60";
  arrW = {clave: nodo.dataset.w, nodo: nodo, ph: ph, dy: y - r.top};
  document.body.classList.add("arrastrando-w");
}
// donde caeria: la primera caja cuyo centro queda abajo del dedo
function arrMover(y){
  if(!arrW) return;
  arrW.nodo.style.top = (y - arrW.dy) + "px";
  var cs = [].filter.call(widgetsEl.children, function(c){
    return c !== arrW.nodo && c !== arrW.ph && c.dataset && c.dataset.w;
  });
  for(var i = 0; i < cs.length; i++){
    var r = cs[i].getBoundingClientRect();
    if(y < r.top + r.height / 2){
      if(arrW.ph.nextSibling !== cs[i]) widgetsEl.insertBefore(arrW.ph, cs[i]);
      return;
    }
  }
  if(cs.length) widgetsEl.insertBefore(arrW.ph, cs[cs.length - 1].nextSibling);
}
function arrSoltar(){
  if(!arrW) return;
  var a = arrW; arrW = null; arrUlt = Date.now();
  document.body.classList.remove("arrastrando-w");
  a.nodo.classList.remove("arrastrando");
  a.nodo.removeAttribute("style");
  a.ph.parentNode.insertBefore(a.nodo, a.ph);
  a.ph.parentNode.removeChild(a.ph);
  var vis = [].map.call(widgetsEl.children, function(c){ return (c.dataset || {}).w || ""; })
              .filter(function(x){ return x; });
  guardarOrden(mezclarOcultas(vis), true);
}
function arrCancelarHold(){ if(arrHold){ clearTimeout(arrHold); arrHold = null; } arrTocado = null; }


// ---------- swipe de `que ver` (facundo, 2026-09-14, orden 1229) ----------
// derecha = visto (verde), izquierda = no me interesa (rojo). pasado el 40% del ancho al soltar se aplica
// y la fila se va; si no, vuelve. solo arranca si el dedo va de costado: un scroll vertical no lo toca.
// la accion sale como comando crudo (`que ver visto <id>` / `que ver no <id>`), la contesta el daemon sin modelo.
var qvSw = null, qvUlt = 0;
function qvMandar(msg, intentos){
  if(ctx.enviando && intentos > 0){ setTimeout(function(){ qvMandar(msg, intentos - 1); }, 700); return; }
  mandar(msg, "flos", true);
}
function qvAplicar(fila, accion, dir){
  if(!fila || fila.classList.contains("chau")) return false;
  var id = fila.dataset.qv, inn = fila.querySelector(".qvin");
  qvOcultar(id);
  fila.classList.add("suelta", dir > 0 ? "der" : "izq");
  fila.classList.remove(dir > 0 ? "izq" : "der");
  fila.style.maxHeight = fila.offsetHeight + "px";
  if(inn) inn.style.transform = "translateX(" + (dir > 0 ? "" : "-") + "110%)";
  void fila.offsetHeight;
  fila.classList.add("chau");
  setTimeout(function(){ if(!arrW) pintarWidgets(null); }, 420);   // antes de mandar: si mandar tira, la fila igual se va
  try{ qvMandar("que ver " + (accion === "visto" ? "visto " : "no ") + id, 8); }catch(x){}
  return true;
}
function qvVolver(fila){
  var inn = fila.querySelector(".qvin");
  fila.classList.add("suelta");
  if(inn) inn.style.transform = "";
  setTimeout(function(){ fila.classList.remove("suelta", "der", "izq", "listo"); }, 200);
}

// no pasivo a proposito: una vez que agarro la caja, el dedo la mueve y no scrollea el panel


// ---------- modal de item de widget (facundo, 2026-09-11) ----------
// el widget muestra una linea; el modal muestra el item entero (lo que manda widgets_json) y 2 a 4
// acciones a/b/c segun el tipo. lo que termina en un mensaje sale **por la pestaña del tema del item**
// (la abre si no existe), salvo los comandos que el daemon atiende crudos (`dale N`, `op N X`, `cola`).
var JIRA = "https://shopbundle.atlassian.net/browse/";

function corto(t, n){
  t = String(t === null || t === undefined ? "" : t).replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n) + "…" : t;
}
function temaItem(o){
  var t = o.tema || clasificar(String((o.d || {}).texto || (o.d || {}).titulo || "")).tema || "flos";
  t = normTema(t);
  return esTema(t) ? t : "flos";
}
// un mensaje que sale del modal: a la pestaña del tema del item (los crudos no llevan prefijo ni saltan)
function actuar(tema, msg, crudo){
  cerrarModal();
  if(!crudo && esTema(tema) && temaActivo() !== tema) abrirTab(tema);
  (ctx.accMandarFn || mandar)(msg, esTema(tema) ? tema : temaActivo(), crudo);
}
// "hablar de esto": deja el chat en la pestaña del tema, con el contexto del item ya escrito
function hablar(o, contexto){
  cerrarModal();
  var tema = temaItem(o);
  if(temaActivo() !== tema) abrirTab(tema);
  ponerCaja("sobre " + contexto + ": ");
  guardarBorrador(temaActivo(), txt.value, true);
  if(esVistaMobile()) verPanel("chat");
  txt.focus();
}
function accHablar(o, contexto){
  return ["hablar de esto en el chat", function(){ hablar(o, contexto); }];
}

// ---------- escribir desde un widget (facundo, 2026-09-12) ----------
// "los widgets tienen que tener una opcion que sea escribir, asi te puedo decir algo ahi y ya tenes el
// contexto": el `[✎]` del header (y `escribir` en el modal de cada fila) lleva a la pestaña del tema
// del widget y deja una cita `> widget <nombre>: ...` + linea vacia en el input, sin mandar nada. el
// daemon la separa del pedido con `marcas_chat` (igual que `responder`) y se la pasa al modelo.
var TEMA_WIDGET = E.TEMA_WIDGET;
var ESC_CHARS = E.ESC_CHARS;
function temaWidget(clave){
  var t = TEMA_WIDGET[clave] || "flos";
  return esTema(t) ? normTema(t) : "flos";
}
function unaLinea(t, n){ return U.unaLinea(t, n); }
function escribirEn(tema, cita){
  cerrarModal();
  if(temaActivo() !== tema) abrirTab(tema);
  var resto = txt.value;
  if(/^> widget /.test(resto)) resto = resto.replace(/^(>[^\n]*\n)+\n?/, "");   // una sola cita de widget
  ponerCaja(cita + "\n\n" + resto);
  guardarBorrador(ctx.temaCaja || temaActivo(), txt.value, true);
  if(esVistaMobile()) verPanel("chat");
  txt.focus();
}
function escribirWidget(clave){
  var c = document.querySelector('#widgets .caja[data-w="' + clave + '"]');
  var tit = c && c.querySelector(".wtit"), ese = c && c.querySelector(".wesc");
  var nombre = tit ? tit.textContent : clave;
  // `CLAUDE` no tiene texto al lado del titulo (solo la bateria): la cita lleva la linea del reparto, que desde
  // la 1806 ya no se pinta en el widget pero sigue viniendo en el json (`gasto.reparto.linea`)
  var txEse = ese ? ese.textContent.trim() : "";
  var repL = clave === "gasto" ? ((((ctx.widDatos || {}).gasto || {}).reparto || {}).linea || "") : "";
  var dato = unaLinea(txEse || repL, ESC_CHARS);
  escribirEn(temaWidget(clave), "> widget " + nombre + ":" + (dato ? " " + dato : ""));
}
// la clave del widget donde esta pintada una fila (el item no la sabe: se busca en el dom)
function claveDeItem(o){
  for(var id in itemsW){
    if(itemsW[id] !== o) continue;
    var c = document.querySelector('#widgets [data-it="' + id + '"]');
    c = c && c.closest(".caja[data-w]");
    return c ? c.dataset.w : "";
  }
  return "";
}
function accEscribir(o, m){
  var clave = claveDeItem(o);
  var c = clave && document.querySelector('#widgets .caja[data-w="' + clave + '"] .wtit');
  var nombre = c ? c.textContent : (clave || o.tipo || "widget");
  var d = document.createElement("div");
  d.innerHTML = m.cuerpo || "";
  var completo = unaLinea(d.textContent || (o.d || {}).completo || (o.d || {}).texto || "", ESC_CHARS);
  var tema = esTema(m.tema) ? normTema(m.tema) : temaWidget(clave);
  return ["escribir sobre esto", function(){
    escribirEn(tema, "> widget " + nombre + " / " + unaLinea(m.titulo, 80) + ": " + completo);
  }];
}

function modalDe(o){
  var d = o.d || {}, tema = temaItem(o), m = {tema: tema, acciones: [], titulo: o.tipo, cuerpo: ""};
  if(o.tipo === "tarea"){
    var cerrada = o.estado === "hecha" || o.estado === "fallo";   // 1792: la tabla distingue `[x]` de `[!]`
    m.titulo = o.estado === "corriendo" ? "tarea corriendo" : cerrada ? "tarea terminada" : "tarea en la cola";
    m.cuerpo = esc(d.completo || d.texto || "") + '\n\n<span class="g">tema</span> <span class="c">' + esc(tema) + "</span>" +
      (d.modelo ? ' <span class="g">modelo</span> <span class="m">' + esc(d.modelo) + "</span>" : "") +
      (d.tags ? ' <span class="g">' + esc(d.tags) + "</span>" : "") +
      (d.min !== null && d.min !== undefined ? ' <span class="g">' + d.min + " min</span>" : "") +
      (d.fecha ? ' <span class="g">' + esc(d.fecha) + "</span>" : "") +
      (d.usd ? ' <span class="m">$' + d.usd.toFixed(2) + "</span>" : "") +
      (cerrada ? (o.estado !== "fallo" && d.ok !== false ? ' <span class="v">ok</span>' : ' <span class="r">fallo</span>') : "") +
      (d.meta ? '\n<span class="g">' + esc(d.meta) + "</span>" : "");
    // 1862 {cola} (facundo, 2026-09-17: "tocar en un item de la cola debería mostrarme opciones tipo forzar
    // inicio, forzar pausa, subir / bajar en la cola"). solo para una fila del widget `queue` (`o.cola`): el
    // widget `server` pinta items `tarea` de otro nodo, que no se tocan desde aca. reordenar sale directo
    // (`primero N` / `ultimo N`, sin modelo y reversible); forzar inicio y frenar piden la caja verde `dale`.
    if(o.cola && d.n && o.estado === "cola"){
      // 2202 {forzar}: el modal dice POR QUE espera (el recurso concreto que la frena, calculado por el
      // server) y `forzar` la larga IGNORANDO ese choque; `arrancar` sigue existiendo para lo de siempre
      // (primera de su tema), que en una fila que no avanza no alcanza.
      if(d.espera)
        m.cuerpo += '\n<span class="g">espera por</span> <span class="a">' + esc(d.espera) + "</span>" +
                    (d.espera_motivo ? ' <span class="g">' + esc(d.espera_motivo) + "</span>" : "");
      if(d.forzada) m.cuerpo += '\n<span class="v">forzada: arranca en el próximo tick</span>';
      m.acciones.push(["forzar: largarla ya, ignorando el choque", function(){
        modalDale(m, tema, "forzar " + d.n,
                  "sale igual aunque el clasificador diga que choca" + (d.espera ? " por `" + d.espera + "`" : "") +
                  "; PAUSA, tope de hilos y falta de tokens sí la siguen frenando");
      }, true]);
      m.acciones.push(["arrancar: primera de su tema", function(){
        modalDale(m, tema, "arrancar " + d.n,
                  "va al frente de su tema y arranca en el próximo tick (y le saco la pausa de su tema, si la tenía)");
      }]);
      m.acciones.push(["subir: primera de su tema", function(){ actuar(tema, "primero " + d.n, true); }]);
      m.acciones.push(["bajar: última de su tema", function(){ actuar(tema, "ultimo " + d.n, true); }]);
      m.acciones.push(["frenarla: no llega a correr", function(){
        modalDale(m, tema, "cancelar " + d.n, "queda [x] sin correr: para que vuelva hay que encolarla de nuevo");
      }]);
    } else if(o.cola && d.n && o.estado === "corriendo"){
      m.acciones.push(["frenar ahora: mata el proceso", function(){
        modalDale(m, tema, "frenar " + d.n, "le mando TERM y KILL al proceso y a sus hijos; la línea queda [x]");
      }]);
    }
    // 2901 {pestana-viva}: lo que va haciendo la orden (o lo que hizo), digerido en el server sin modelo y
    // refrescado cada 3 s mientras el modal este abierto. arranca en `cargando`: nunca con datos viejos.
    if(o.cola && d.n){
      m.viva = d.n;
      m.cuerpo += '\n\n<div class="viva" id="vivacaja"><span class="g">pestaña viva: cargando lo que va haciendo…</span></div>';
    }
    if(cerrada)
      m.acciones.push(["ver el log de esta tarea", function(){
        actuar(tema, "mostrame el log de la tarea «" + corto(d.texto, 90) + "»" +
                     (d.log ? " (logs/" + d.log + ".txt)" : "") + ": qué hizo, qué falló y cuánto costó");
      }]);
    else
      m.acciones.push(["ver la cola entera", function(){ actuar(tema, "cola", true); }]);
    m.acciones.push(accHablar(o, "la tarea «" + corto(d.texto, 70) + "»"));
  } else if(o.tipo === "propuesta"){
    m.titulo = d.slug ? ((d.nivel ? "[" + d.nivel + "] " : "") + d.slug) : ("propuesta " + d.n);
    m.cuerpo = esc(d.detalle || d.titulo || d.orden) +
      (d.orden && d.orden !== d.detalle ? '\n\n<span class="g">orden</span> ' + esc(d.orden) : "") +
      '\n\n<span class="g">tema</span> <span class="c">' + esc(tema) + "</span>";
    m.acciones.push(["aprobar (dale): encolar ahora", function(){ cerrarModal(); propActuar(d, "aprobar"); }, true]);
    m.acciones.push(accHablar(o, "la propuesta " + (d.slug || d.n) + " (" + corto(d.titulo || d.orden, 70) + ")"));
    m.acciones.push(["descartar", function(){ cerrarModal(); propActuar(d, "descartar"); }]);
  } else if(o.tipo === "modelo"){
    var inf = d.info || {}, hoy = d.hoy || {}, med = inf.medidas || {};
    // 2240 {widgets} paso 2: una fila de la grilla es un MODELO, no un proveedor: el titulo lo dice (los chips
    // de `hoy` siguen siendo por proveedor y llegan sin `modelo`)
    m.titulo = "model: " + d.prov + (d.modelo && d.modelo !== d.prov ? " " + d.modelo : "");
    m.cuerpo = esc(inf.que_es || "modelo de respaldo que se mide en sombra.") +
      '\n\n<span class="g">hoy</span> ' + esc(inf.estado || hoy.estado || "?") +
      (hoy.latencia !== null && hoy.latencia !== undefined ? " " + hoy.latencia + "s" : "") +
      (inf.modelo || hoy.modelo ? '\n<span class="g">modelo</span> <span class="c">' + esc(inf.modelo || hoy.modelo) + "</span>"
       : d.prov === "local" ? '\n<span class="g">modelo</span> <span class="g">sin local</span>' : "") +
      '\n<span class="g">clave</span> ' + (inf.clave === false ? '<span class="r">falta</span>' : '<span class="v">ok</span>') +
      // 2176 {models} paso 1: lo que sale el modelo. la grilla lo resume, aca va con la letra chica (el free
      // tier dice cuanto saldria el dia que se pase a pago, y claude aclara que es medido, no una tarifa).
      (d.precio ? '\n<span class="g">$/M</span> ' +
        (d.precio.free ? '<span class="v">$0</span>'
         : d.precio.medido ? (d.precio.usd_tok ? '<span class="a">~$' + d.precio.usd_tok + "</span>" : '<span class="g">-</span>')
         : d.precio["in"] == null ? '<span class="g">sin precio publico</span>'
         : '<span class="c">$' + d.precio["in"] + " in / $" + d.precio.out + " out</span>") +
        (d.precio.lista ? '<span class="g"> (si se pagara: $' + d.precio.lista["in"] + " / $" + d.precio.lista.out + ")</span>" : "") +
        (d.precio.nota ? '\n<span class="g">' + esc(d.precio.nota) + "</span>" : "") : "") +
      // 2176 paso 3: la red no es el modelo. el `tok/s` de un remoto que contesta un token medía la ida y
      // vuelta por internet (1817): aca van separados, el piso de latencia y lo que de verdad genera.
      ((med.red_s != null || med.gen_toks != null)
        ? '\n<span class="g">red</span> ' + (med.red_s == null ? '<span class="g">-</span>' : '<span class="c">' + med.red_s + "s</span>") +
          '<span class="g"> de ida y vuelta · </span>' +
          (med.gen_toks == null ? '<span class="g">velocidad sin medir (ninguna salida larga)</span>'
           : '<span class="c">' + med.gen_toks + '</span><span class="g"> tok/s generando</span>') : "") +
      // dos medidas que ahora TAMBIEN estan en la grilla (2176 paso 2): errores/cuota de 7 dias y tokens por corrida
      (med.n ? '\n<span class="g">7 días</span> ' + med.n + " corridas · " +
               '<span class="' + (med.tasa_error >= 30 ? "r" : med.tasa_error > 0 ? "a" : "v") + '">' +
               med.tasa_error + "% error</span>" +
               (med.cuota ? '<span class="g"> (' + med.cuota + " por cuota" +
                            (med.tasa_cuota != null ? ", " + med.tasa_cuota + "%" : "") + ")</span>" : "") +
               (med.ultimo ? '\n<span class="g">ultima corrida</span> <span class="c">' + esc(med.ultimo) + "</span>" : "") +
               '\n<span class="g">tokens</span> ' +
               (med.tokens_medios === null || med.tokens_medios === undefined ? '<span class="g">no los reporta</span>'
                : '<span class="c">' + med.tokens_medios + "</span>" + '<span class="g"> por corrida (' +
                  (med.tokens_in || 0) + " in / " + (med.tokens_out || 0) + " out)</span>") +
               (med.sin_juez ? '\n<span class="g">sin juzgar</span> ' + med.sin_juez : "")
       : '\n<span class="g">7 días</span> <span class="g">sin corridas</span>') +
      "\n" + (d.cats || []).map(function(c){
        var x = ((d.tabla || {})[c] || {})[d.prov];
        if(!x || x.acierto === null || x.acierto === undefined) return "";
        return '\n<span class="g">' + pad(c, 11) + "</span>" + x.acierto + " (crudo " + x.crudo + ") · " +
               (x.latencia === null ? "?" : x.latencia) + "s · " + x.n + " corridas";
      }).join("");
    m.acciones.push(["probarlo ahora (manda un `eco:`)", function(){
      actuar(tema, "eco: probando " + d.prov + ": contestame en una linea que modelo sos", true);
    }]);
    m.acciones.push(accHablar(o, "el modelo de backup " + d.prov));
    m.acciones.push(["sacarlo del widget", function(){
      actuar("flos", "sacá " + d.prov + " del widget `models`: quitalo de COLS_SOMBRA en " +
                      "recetas/widgets_json.py y de donde se mida en recetas/sombra.py, y decime por qué quedó afuera");
    }]);
  } else if(o.tipo === "ahora"){
    // 2176 paso 5: una de las cosas que estan corriendo en este momento (una tarea de la cola, o el chat)
    m.titulo = "ahora: " + (d.nombre || "chat");
    m.cuerpo = '<span class="g">modelo</span> <span class="c">' + esc(d.modelo || "?") + "</span>" +
      (d.escalon ? '<span class="g"> (escalon ' + esc(d.escalon) + ")</span>" : "") +
      (d.cuenta ? '\n<span class="g">cuenta</span> <span class="c">' + esc(d.cuenta) + "</span>" : "") +
      (d.carril ? '\n<span class="g">carril</span> ' + esc(d.carril) : "") +
      (d.tema ? '\n<span class="g">tema</span> ' + esc(d.tema) : "") +
      (d.min || d.min === 0 ? '\n<span class="g">corriendo hace</span> ' + d.min + " min" : "") +
      (d.chrome ? '\n<span class="g">con chrome</span>' : "") +
      (d.motivo ? '\n\n<span class="g">' + esc(d.motivo) + "</span>" : "");
    m.acciones.push(accHablar(o, "lo que esta corriendo ahora con " + (d.modelo || "claude")));
  } else if(o.tipo === "catbackup"){
    var v = d.veredicto || {};
    m.titulo = "backup: categoria " + d.cat;
    m.cuerpo = '<span class="g">calidad por modelo en esta categoria (100 = el mejor, crudo = puntaje absoluto)</span>' +
      (d.cols || []).map(function(c){
        var x = (d.fila || {})[c];
        if(!x) return "";
        return "\n" + pad(c, 11) + (x.acierto === null || x.acierto === undefined ? "sin datos"
               : x.acierto + " (crudo " + x.crudo + ") · " + (x.latencia === null ? "?" : x.latencia) + "s · " + x.n + " corridas");
      }).join("") +
      '\n\n<span class="g">veredicto</span> ' + esc(v.veredicto || "pocos datos") +
      (v.proveedor ? " (" + esc(v.proveedor) + ")" : "") +
      // 2176 paso 4: de cuando es lo que se esta mirando
      ((d.fresco && d.fresco.ultimo) ? '\n<span class="g">medido por ultima vez</span> <span class="c">' +
        esc(d.fresco.ultimo) + '</span><span class="g"> (hace ' + esc(d.fresco.edad || "?") + ")</span>" : "");
    m.acciones.push(accHablar(o, "la categoria " + d.cat + " de los modelos de backup"));
  } else if(o.tipo === "ticket"){
    m.titulo = d.key;
    m.cuerpo = esc(d.titulo) + '\n\n<span class="a">' + esc(d.estado) + '</span> <span class="g">hace ' +
      haceSeg(d.hace_s) + "</span>\n" + link(JIRA + d.key, "abrir " + d.key + " en jira");
    // 2220 {ticket}: desde la ficha tambien se salta a la subpestaña de ese ticket (la crea si no existe)
    var tkf = ticketNorm(d.key);
    if(tkf) m.acciones.push(["abrir la pestaña " + tkf, function(){ cerrarModal(); clonTicket(d.key); }, true]);
    m.acciones.push(accHablar(o, "el ticket " + d.key + " (" + corto(d.titulo, 70) + ")"));
  } else if(o.tipo === "caidas"){
    // los ratos sin claude de hoy (facundo, 2026-09-12): hora, causa y duracion de cada uno
    m.titulo = "caidas de hoy: " + (d.n || 0) + " (" + (d.minutos || 0) + " min)";
    m.cuerpo = (d.episodios || []).map(function(e){
      // 1660: `desde`/`hasta` vienen en 24 h (con eso python cuenta los minutos) y se pintan en 12 h
      return pad(hora12(e.desde) + " a " + hora12(e.hasta), 20) + pad(e.minutos + " min", 8, true) + "  " + esc(e.causa) +
             (e.abierta ? ' <span class="r">sigue</span>' : "") +
             (e.veces > 1 ? ' <span class="g">x' + e.veces + "</span>" : "");
    }).join("\n") || '<span class="v">sin caidas hoy</span>';
    m.acciones.push(["que intente salvarse ahora", function(){ actuar(tema, "salvame", true); }, true]);
    m.acciones.push(["ver el uso de las cuentas", function(){ actuar(tema, "usage", true); }]);
    m.acciones.push(accHablar(o, "las caidas de hoy (" + (d.texto || "") + ")"));
  } else if(o.tipo === "reparto"){
    // la linea del reparto entera (en el widget puede ir en varios renglones): que hace el agente y por que
    m.titulo = "reparto";
    m.cuerpo = esc(d.linea || "") +
      (d.porque && d.porque !== d.linea ? '\n\n<span class="g">por que</span>\n' + esc(d.porque) : "") +
      (d.elegida ? '\n\n<span class="g">ahora usa</span> ' + esc(d.elegida) : "");
    m.acciones.push(["ver el uso ahora", function(){ actuar(tema, "usage", true); }, true]);
    m.acciones.push(accHablar(o, "el reparto de cuentas"));
  } else if(o.tipo === "cuenta"){
    m.titulo = "cuenta de claude: " + d.nombre;
    m.cuerpo = (d.activa ? '<span class="v">es la cuenta que usa el agente ahora</span>'
                         : '<span class="g">no es la cuenta activa</span>') +
      (d.barras || []).map(function(b){
        return "\n" + pad(b.nombre, 6) + pad((b.pct === null || b.pct === undefined ? "?" : Math.round(b.pct) + "%"), 5, true) +
               (b.linea === null || b.linea === undefined ? "" : ' <span class="g">linea ' + Math.round(b.linea) + "%</span>") +
               (b.falta_s === null || b.falta_s === undefined ? "" : ' <span class="g">reset en ' + esc(faltaTxt(b.falta_s)) + "</span>");
      }).join("");
    if(!d.activa)
      m.acciones.push(["pasar el agente a esta cuenta", function(){ actuar(tema, "cuenta " + d.nombre, true); }, true]);
    m.acciones.push(["ver el uso ahora", function(){ actuar(tema, "status", true); }]);
    m.acciones.push(accHablar(o, "la cuenta " + d.nombre));
  } else if(o.tipo === "server"){
    m.titulo = "server · " + (d.host || "FLOS");
    m.cuerpo = (d.online ? '<span class="v">vivo</span>' : '<span class="r">apagado / ' + esc(d.estado || "") + "</span>") +
      '  <span class="g">up</span> ' + esc(upTxt(d.uptime_s)) +
      '\n<span class="g">lan</span> ' + esc(d.ip_lan || d.ip || "?") +
      '  <span class="g">tailscale</span> ' + esc(d.ip_tailscale || "?") +
      (d.ping_ms ? '  <span class="g">ping</span> ' + d.ping_ms + "ms" : "") +
      '\n<span class="g">cpu</span> ' + (d.cpu === null || d.cpu === undefined ? "?" : d.cpu + "%") +
      '  <span class="g">temp</span> ' + (d.temp ? d.temp + "\u00b0C" : "?") +
      '  <span class="g">ram</span> ' + bytes((d.ram || {}).usado) + " / " + bytes((d.ram || {}).total) +
      '  <span class="g">disco</span> ' + bytes((d.disco || {}).usado) + " / " + bytes((d.disco || {}).total) +
      '\n<span class="g">red</span> \u2193' + bytes((d.red || {}).rx_s) + "/s \u2191" + bytes((d.red || {}).tx_s) + "/s" +
      ((d.throughput || {}).mbps ? '  <span class="g">mac\u2192server</span> ' + d.throughput.mbps + " mbps" : "") +
      '  <span class="g">agente</span> ' + (d.agente ? "corriendo" : "parado") +
      ((d.etapa || {}).titulo ? '\n\n<span class="a">' + esc(d.etapa.titulo) + "</span>\n" +
        (d.etapa.puntos || []).map(function(x){ return "· " + esc(x); }).join("\n") : "") +
      ((d.esperando || []).length ? '\n\n<span class="g">esperando a facundo</span>\n' +
        d.esperando.map(function(x){ return "? " + esc(x); }).join("\n") : "");
    m.acciones.push(["ver el estado del server en el chat", function(){ actuar("server", "status", true); }]);
    m.acciones.push(accHablar(o, "el server"));
  } else if(o.tipo === "nodo"){
    m.titulo = "nodo " + (d.nombre || d.id) + " \u00b7 " + (d.detalle || "");
    var color = d.nivel === "bien" ? "v" : d.nivel === "medio" ? "a" : d.nivel === "mal" ? "r" : "g";
    var colNodo = {verde: "var(--verde)", amarillo: "var(--amarillo)", naranja: "var(--naranja)",
                   rojo: "var(--rojo)", gris: "var(--gris)"}[d.color] || "var(--gris)";
    m.cuerpo = '<span class="' + color + ' b">' + esc(d.estado || "?") + "</span>" +
      (d.color ? '\n<span class="b" style="color:' + colNodo + '">● ' + esc(d.color) + "</span>" +
        (d.motivos || []).map(function(x){ return '\n<span class="g">·</span> ' + esc(x); }).join("") : "") +
      (d.guardia ? '  <span class="v">\u25c9 de guardia</span>' +
          (d.publica_hace_s !== null && d.publica_hace_s !== undefined
            ? ' <span class="g">publica en el buz\u00f3n hace</span> ' + haceSeg(d.publica_hace_s) : "")
        : '  <span class="g">no publica (respaldo)</span>') +
      (d.aqui ? '  <span class="g">(el chat corre aca)</span>' : "") +
      (d.id === "server" ? '\n<span class="g">habla por:</span> <span class="' + (lan.base ? "v" : "g") + '">' +
        esc(viaTexto()) + "</span>" : "") +
      (d.senal_hace_s !== null && d.senal_hace_s !== undefined
        ? '\n<span class="g">ultima se\u00f1al</span> hace ' + haceSeg(d.senal_hace_s) : "") +
      (d.pid ? '  <span class="g">pid</span> ' + d.pid : "") +
      (d.unit ? '  <span class="g">unit</span> ' + esc(d.unit) : "") +
      (d.corriendo !== null && d.corriendo !== undefined
        ? '\n<span class="g">tareas</span> ' + d.corriendo + " corriendo" +
          (d.cola !== null && d.cola !== undefined ? " \u00b7 " + d.cola + " en cola" : "") : "") +
      (d.cuenta ? '\n<span class="g">cuenta claude</span> <span class="c">' + esc(d.cuenta) + "</span>" +
        (d.uso_pct !== null && d.uso_pct !== undefined ? '  <span class="g">uso</span> ' + d.uso_pct + "%" : "") : "") +
      (d.porque ? '\n<span class="g">' + esc(d.porque) + "</span>" : "") +
      (d.host ? '\n<span class="g">host</span> ' + esc(d.host) : "") +
      (d.motivo && d.nivel !== "bien" ? '\n<span class="g">' + esc(d.motivo) + "</span>" : "");
    if((d.acciones || []).indexOf("revivir") >= 0)
      m.acciones.push(["revivir el daemon de " + (d.nombre || d.id),
                       function(){ actuar(m.tema, "revivir " + d.id, true); }, !!d.guardia]);
    if((d.acciones || []).indexOf("guardia") >= 0)
      m.acciones.push(["poner de guardia a " + (d.nombre || d.id) + " (la web le habla a ese)",
                       function(){ actuar(m.tema, "guardia " + d.id, true); }]);
    m.acciones.push(["ver los tres nodos en el chat", function(){ actuar(m.tema, "nodos", true); }]);
    m.acciones.push(accHablar(o, "el nodo " + (d.nombre || d.id)));
  } else if(o.tipo === "queVer"){
    // abrir / otra de esta fuente / no me interesa. los dos ultimos los atiende el daemon sin modelo.
    m.titulo = d.nombre + " · " + corto(d.titulo, 50);
    m.cuerpo = '<span class="a b">' + esc(d.titulo) + "</span>" +
      '\n<span class="g">' + esc(d.porque) + (d.extra ? " · " + esc(d.extra) : "") + "</span>" +
      "\n\n" + link(d.url, "abrir en " + d.nombre);
    m.acciones.push(["abrir " + d.nombre, function(){
      window.open(d.url, "_blank", "noopener"); cerrarModal();
    }, true]);
    m.acciones.push(["otra de " + d.nombre, function(){ actuar("flos", "que ver otra " + d.fuente, true); }]);
    m.acciones.push(["no me interesa", function(){ actuar("flos", "que ver no " + d.id, true); }]);
    m.acciones.push(accHablar(o, "«" + corto(d.titulo, 60) + "» de " + d.nombre));
  } else if(o.tipo === "verif"){
    m.titulo = "verification agent";
    m.cuerpo = "verify " + d.verify + " · mine " + d.mine + " · unassigned " + d.unassigned +
      " · running " + d.running + (d.edad_min !== null && d.edad_min !== undefined
        ? '\n<span class="g">cache de jira de hace ' + d.edad_min + " min</span>" : "");
    m.acciones.push(accHablar(o, "los tickets en verify"));
  } else if(o.tipo === "aviso"){
    m.titulo = "aviso" + (d.fecha ? " · " + d.fecha : "");
    m.cuerpo = esc(d.texto || "");
    m.tema = tema = temaItem({tema: null, d: d});
    m.acciones.push(accHablar({tema: tema, d: d}, "el aviso «" + corto(d.texto, 70) + "»"));
  } else if(o.tipo === "episodio"){
    m.titulo = "podcast · " + (d.fecha || "");
    m.cuerpo = esc(d.titulo || "") + "\n" + (d.voces || []).map(function(v){
      return link(v.url, v.voz + (v.min ? " " + v.min + "m" : ""));
    }).join(" · ");
    m.acciones.push(accHablar(o, "el episodio «" + corto(d.titulo, 60) + "»"));
  } else if(o.tipo === "salud_cargar"){
    // 1432: texto libre como en el chat. corregir llega con el dato viejo escrito y lo reemplaza en su dia
    var p = (ctx.widDatos || {}).salud_personal || {};
    m.titulo = d.corregir ? "corregir " + d.tipo + " de " + spDia(d.fecha, p) : "cargar en salud";
    m.cuerpo = '<span class="g">como en el chat:</span> <code>ayer comí 250g de ojo de bife</code>, <code>72.8</code>, ' +
      "<code>hoy no me pesé</code>" +
      '<textarea id="spcarga" class="nresp" rows="3" enterkeyhint="send" autocomplete="off" autocapitalize="off" ' +
      'spellcheck="false" placeholder="qué comiste, cuánto pesás o una nota">' +
      esc(d.corregir ? (d.tipo === "peso" ? (+d.valor).toFixed(1) : d.valor) : "") + "</textarea>";
    m.foco = "spcarga";
    m.sinEscribir = true;
    m.acciones.push(["guardar", function(){
      var v = ($("spcarga") || {}).value || "";
      v = v.replace(/\s+/g, " ").trim();
      if(!v) return;
      spMandar(d.corregir ? "salud corregir " + d.fecha + " " + d.tipo + (d.i === undefined ? "" : " " + d.i) + ": " + v
                          : "salud cargar: " + v, v);
    }, true]);
    m.acciones.push(["cerrar", cerrarModal]);
  } else if(o.tipo === "salud_dato"){
    var p2 = (ctx.widDatos || {}).salud_personal || {};
    m.titulo = "salud · " + d.tipo + " de " + spDia(d.fecha, p2);
    m.cuerpo = d.tipo === "peso" ? "<b>" + (+d.valor).toFixed(1) + " kg</b>" : esc(d.valor);
    m.sinEscribir = true;
    m.acciones.push(["corregir", function(){
      abrirModal({tipo: "salud_cargar", tema: "personal", d: {corregir: true, fecha: d.fecha, tipo: d.tipo, i: d.i, valor: d.valor}});
    }, true]);
    m.acciones.push(["borrar", function(){
      spMandar("salud borrar " + d.fecha + " " + d.tipo + (d.i === undefined ? "" : " " + d.i), "borrar " + d.tipo);
    }]);
    m.acciones.push(["cerrar", cerrarModal]);
  } else if(o.tipo === "salud_ultima"){
    m.titulo = "última carga en salud";
    m.cuerpo = spCarga && spCarga.conf ? esc(spCarga.conf) : spCarga ? '<span class="g">guardando: ' + esc(spCarga.texto) + "</span>" :
      (d.items || []).map(function(x){ return spItemTxt(x, (ctx.widDatos || {}).salud_personal); }).join("\n");
    m.sinEscribir = true;
    m.acciones.push(["deshacer", function(){ spMandar("salud deshacer", "deshacer"); }, true]);
    m.acciones.push(["cargar otra cosa", function(){ abrirModal({tipo: "salud_cargar", tema: "personal", d: {}}); }]);
    m.acciones.push(["cerrar", cerrarModal]);
  } else if(o.tipo === "salud"){
    m.titulo = "salud · " + (d.nombre || "");
    m.cuerpo = '<span class="' + (SALUD_COLOR[d.estado] || "g") + ' b">' + esc(d.estado || "?") + "</span>" +
      (d.nodo ? '  <span class="g">nodo</span> ' + esc(d.nodo) : "") + "\n" + esc(d.detalle || "") +
      (d.vence ? '\n<span class="g">vence</span> ' + esc(d.vence) +
        (d.falta_s > 0 ? " (en " + faltaTxt(d.falta_s) + ")" : "") : "") +
      (d.arreglo ? '\n<span class="g">arreglo</span> ' + esc(d.arreglo) : "");
    if(d.comando) m.acciones.push([d.comando, function(){ actuar("flos", d.comando, true); }, true]);
    m.acciones.push(["volver a medir ahora", function(){ actuar("flos", "salud fresco", true); }]);
    m.acciones.push(accHablar(o, "la credencial " + (d.nombre || "")));
  } else {
    m.cuerpo = esc(JSON.stringify(d, null, 1));
    m.acciones.push(accHablar(o, "esto del widget"));
  }
  return m;
}

var LETRAS = "abcdefghij";
var modalAbierto = null;
function abrirModal(o){
  var m = modalDe(o);
  if(!m.sinEscribir) m.acciones.push(accEscribir(o, m));
  pintarModal(m);
  if(m.foco && $(m.foco)){                 // en el mismo toque: ios solo abre el teclado asi
    var f = $(m.foco);
    f.focus();
    f.setSelectionRange(f.value.length, f.value.length);
  }
}

// ---------- settings de un widget (facundo, 2026-09-12) ----------
// el `[⚙]` del header abre el MISMO modal con look terminal: una accion por setting, que la cambia
// en el momento (bool: si/no; opciones: cicla la lista) y repinta. se guardan en `tabs.json`.
function valorTxt(v){
  if(v === true) return "si";
  if(v === false) return "no";
  if(v === 0) return "todas";
  return String(v);
}
function modalSets(clave){
  var ls = setsDe(clave);
  var pos = ordenarClaves(ctx.clavesW.slice()).indexOf(clave);
  var m = {titulo: "settings \u00b7 " + clave, tema: "flos", acciones: [],
           cuerpo: '<span class="g">se guardan en el buz\u00f3n: las ves igual en el celu y en la compu.' +
                   (pos >= 0 ? " caja " + (pos + 1) + " de " + ctx.clavesW.length +
                               " (se arrastra del header).</span>" : "</span>")};
  ls.forEach(function(st){
    var v = wset(clave, st.k);
    m.acciones.push([st.et + ": " + valorTxt(v), function(){
      var nuevo;
      if(st.tipo === "bool") nuevo = !v;
      else{
        var ops = st.ops || [], i = ops.indexOf(v);
        nuevo = ops[(i + 1) % (ops.length || 1)];
        if(nuevo === undefined) nuevo = st.def;
      }
      guardarWset(clave, st.k, nuevo);
      pintarModal(modalSets(clave));      // el modal se queda abierto con el valor nuevo
    }, false]);
  });
  // la alternativa sin arrastrar (facundo, 2026-09-12: "por si el drag no va")
  m.acciones.push(["subir", function(){
    moverWidget(clave, -1); pintarModal(modalSets(clave));
  }, false]);
  m.acciones.push(["bajar", function(){
    moverWidget(clave, 1); pintarModal(modalSets(clave));
  }, false]);
  m.acciones.push(["volver a los valores de f\u00e1brica", function(){
    wsets[clave] = {ts: Math.max(Date.now(), (+((wsets[clave] || {}).ts) || 0) + 1)};
    guardarCache(); publicarTabs(false, WSETS_DEBOUNCE); repintarWidgets();
    pintarModal(modalSets(clave));
  }, false]);
  m.acciones.push(["cerrar", cerrarModal, true]);
  return m;
}
function abrirSets(clave){ pintarModal(modalSets(clave)); }

// 1862 {cola}: lo que toca la cola de verdad no sale al toque. repinta el MISMO modal con el comando exacto a
// la vista y UNA caja verde `dale` (el molde de siempre, `moldeBoton`), como la del chat: sin caja `no`, no
// tocarla es no confirmar. tocarla manda el comando crudo, que el daemon resuelve sin modelo y cero tokens.
function modalDale(m, tema, cmd, que){
  pintarModal({titulo: m.titulo, tema: tema, sinEscribir: true,
    cuerpo: (m.cuerpo || "") + '\n\n<span class="a">' + esc(cmd) + "</span>" +
            (que ? '\n<span class="g">' + esc(que) + "</span>" : ""),
    dale: {txt: "dale", aria: cmd, accion: function(){ actuar(tema, cmd, true); }},
    acciones: [["volver sin tocar nada", function(){ pintarModal(m); }]]});
}
// 2901 {pestana-viva}: el digest de `GET /viva/<N>` (`recetas/pestana_viva.py`): `>` lo que dice el modelo, `$` lo
// que toca, arriba el estado. el poll vive mientras el modal que lo pidio siga abierto.
var viva = {n: null, t: null, seq: 0};
function vivaParar(){
  if(viva.t) clearTimeout(viva.t);
  viva.t = null; viva.n = null; viva.seq++;
}
function vivaPintar(j){
  var el = $("vivacaja");
  if(!el) return false;
  var abajo = el.scrollHeight - el.scrollTop - el.clientHeight < 30;
  var cl = {"corriendo": "c", "terminó": "v", "falló": "r", "murió": "r"}[j.estado] || "g";
  var h = '<div class="vivacab"><span class="g">pestaña viva</span> <span class="' + cl + '">' + esc(j.estado || "?") + "</span>" +
    (j.motor ? ' <span class="g">' + esc(j.motor) + "</span>" : "") +
    (j.corridas > 1 ? ' <span class="g">' + j.corridas + " corridas</span>" : "") +
    (j.aviso ? ' <span class="a">' + esc(j.aviso) + "</span>" : "") + "</div>";
  (j.lineas || []).forEach(function(x){
    var t = x[0], tx = x[1];
    h += t === ">" ? '<div class="vivatx">&gt; ' + esc(tx) + "</div>"
       : t === "$" ? '<div class="vivacmd"><span class="c">$ ' + esc(tx) + "</span></div>"
       : '<div class="g">' + esc(t + " " + tx) + "</div>";
  });
  if(j.final) h += '<div class="vivatx vivafin">= ' + esc(j.final) + "</div>";
  el.innerHTML = h;
  if(abajo) el.scrollTop = el.scrollHeight;
  return true;
}
function vivaPedir(n){
  var seq = viva.seq;
  return votLan().then(function(base){
    if(!base) throw new Error("sin lan");
    return lanFetch(base + "/viva/" + n, {cache: "no-store", headers: {"authorization": "Bearer " + ctx.token}});
  }).then(function(r){
    if(!r || !r.ok) throw new Error("http " + (r && r.status));
    return r.json();
  }).then(function(j){
    if(seq !== viva.seq || viva.n !== n) return;
    if(!vivaPintar(j)) return vivaParar();
    viva.t = setTimeout(function(){ vivaPedir(n); }, 3000);
  }).catch(function(e){
    if(seq !== viva.seq || viva.n !== n) return;
    var el = $("vivacaja");
    if(!el) return vivaParar();
    el.innerHTML = '<span class="g">pestaña viva: no llego al server (' + esc(String(e && e.message || e)) +
                   "), reintento en 10 s</span>";
    viva.t = setTimeout(function(){ vivaPedir(n); }, 10000);
  });
}
function pintarModal(m){
  vivaParar();
  modalAbierto = m;
  $("mtitulo").textContent = m.titulo || "item";
  $("mcuerpo").innerHTML = m.cuerpo || "";
  var acc = $("macc");
  acc.innerHTML = "";
  if(m.dale){  // la caja verde arriba de todo: es lo que confirma
    var bd = moldeBoton({tipo: "dale", txt: m.dale.txt || "dale", clase: "accdale", accion: m.dale.accion});
    if(m.dale.aria){ bd.setAttribute("aria-label", "dale: " + m.dale.aria); bd.title = m.dale.aria; }
    acc.appendChild(bd);
  }
  (m.acciones || []).forEach(function(a, i){   // accion = [texto, fn, principal, clase]: el boton lo arma el molde
    acc.appendChild(moldeBoton({tipo: "term", letra: LETRAS[i], txt: a[0], principal: a[2], clase: a[3], accion: a[1]}));
  });
  capaMostrar("modal", "mfondo");
  if(m.viva){ viva.n = m.viva; vivaPedir(m.viva); }
}
function cerrarModal(){
  vivaParar();
  modalAbierto = null;
  capaOcultar("modal", "mfondo");
  $("macc").innerHTML = "";
}
// 1432: en la carga de salud enter guarda (shift+enter baja de linea), igual que el chat

    function init() {
setInterval(function(){
  var h = hoyBA();
  if(h === diaVisto) return;
  diaVisto = h;
  if(typeof render === "function") render();
}, 1000);
$("nodos").addEventListener("click", abrirNodo);
$("nodos").addEventListener("keydown", function(e){
  if(e.key === "Enter" || e.key === " "){ e.preventDefault(); abrirNodo(e); }
});
$("campana").addEventListener("click", function(){ if(campanaAbierta) cerrarCampana(); else abrirCampana(); });
$("nfondo").addEventListener("click", cerrarCampana);
$("nlista").addEventListener("click", function(e){
  var t = e.target.closest("[data-nsol]");   // 2022: cambiar de solapa no cierra ni marca nada
  if(t){ campanaSolapa = t.dataset.nsol === "todo" ? "todo" : "accion"; pintarListaNotis(); return; }
  t = e.target.closest("[data-ncerrar]");
  if(t){ marcarLeidos(String(t.dataset.ncerrar).split(",")); return; }   // repinta la lista y baja el badge
  t = e.target.closest("[data-ntodas]");
  if(t){                                     // 2022: en `para vos` cierra las que piden algo, en `todo` cierra todo
    var ns = notisNoLeidas();
    var ids = campanaSolapa === "todo" ? ns.map(function(n){ return n.id; })
            : notisAccion(ns).reduce(function(a, g){ return a.concat(g.ids); }, []);
    marcarLeidos(ids); cerrarCampana(); return;   // y cierra el desplegable (1320)
  }
  t = e.target.closest("[data-nresp]");
  if(t){
    var id = t.dataset.nresp;
    cerrarCampana();
    if(abrirNoti(id)){ var c = $("notiresp"); if(c) c.focus(); }
    return;
  }
  t = e.target.closest("[data-nabrir]");
  if(t){ var id2 = t.dataset.nabrir; cerrarCampana(); abrirNoti(id2); }
});
try {
  var _t = localStorage.getItem(TEMA_LS);
  if(_t === "nuevo" || _t === "facu") temaActual = _t;
} catch(x){}
$("persona").addEventListener("click", abrirPersona);
document.addEventListener("keydown", function(e){
  if(e.target && e.target.id === "notiresp" && e.key === "Enter" && (e.metaKey || e.ctrlKey)){
    e.preventDefault();
    var bs = $("macc").querySelectorAll("button");
    if(bs[0]) bs[0].click();
  }
});
window.__board = BOARD;
widgetsEl.addEventListener("pointerdown", function(e){
  if(e.pointerType === "touch" || e.button !== 0) return;    // el celu va por touchstart (hold)
  var c = cajaDeHeader(e.target);
  if(!c) return;
  var y0 = e.clientY, listo = false;
  function mover(ev){
    if(!listo){
      if(Math.abs(ev.clientY - y0) < ARR_PX) return;
      listo = true;
      arrEmpezar(c, y0);
    }
    arrMover(ev.clientY);
    ev.preventDefault();
  }
  function fin(){
    document.removeEventListener("pointermove", mover);
    document.removeEventListener("pointerup", fin);
    document.removeEventListener("pointercancel", fin);
    if(listo) arrSoltar();
  }
  document.addEventListener("pointermove", mover);
  document.addEventListener("pointerup", fin);
  document.addEventListener("pointercancel", fin);
});
widgetsEl.addEventListener("touchstart", function(e){
  qvSw = null;
  if(e.touches.length !== 1) return;
  var f = e.target.closest && e.target.closest(".qv");
  if(!f || f.classList.contains("chau")) return;
  qvSw = {fila: f, x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, lado: false, ancho: f.offsetWidth || 1};
}, {passive: true});
widgetsEl.addEventListener("touchmove", function(e){
  var s = qvSw, p = e.touches[0];
  if(!s || !p || arrW) return;
  var dx = p.clientX - s.x, dy = p.clientY - s.y;
  if(!s.lado){
    if(Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)){ qvSw = null; return; }   // era un scroll
    if(Math.abs(dx) < 10) return;
    s.lado = true;
    s.fila.classList.remove("suelta");
  }
  e.preventDefault();
  s.dx = dx;
  s.fila.classList.toggle("der", dx > 0);
  s.fila.classList.toggle("izq", dx < 0);
  s.fila.classList.toggle("listo", Math.abs(dx) >= s.ancho * QV_UMBRAL);
  var inn = s.fila.querySelector(".qvin");
  if(inn) inn.style.transform = "translateX(" + dx + "px)";
}, {passive: false});
["touchend", "touchcancel"].forEach(function(ev){
  widgetsEl.addEventListener(ev, function(){
    var s = qvSw; qvSw = null;
    if(!s || !s.lado) return;
    qvUlt = Date.now();
    if(ev === "touchend" && Math.abs(s.dx) >= s.ancho * QV_UMBRAL)
      qvAplicar(s.fila, s.dx > 0 ? "visto" : "no", s.dx > 0 ? 1 : -1);
    else qvVolver(s.fila);
  }, {passive: true});
});
widgetsEl.addEventListener("touchstart", function(e){
  arrCancelarHold();
  if(e.touches.length !== 1 || arrW) return;
  var c = cajaDeHeader(e.target);
  if(!c) return;
  var t = e.touches[0];
  arrTocado = {nodo: c, x: t.clientX, y: t.clientY};
  arrHold = setTimeout(function(){
    arrHold = null;
    if(!arrTocado) return;
    arrEmpezar(arrTocado.nodo, arrTocado.y);
    try{ if(navigator.vibrate) navigator.vibrate(8); }catch(x){}
  }, HOLD_MS);
}, {passive: true});
widgetsEl.addEventListener("touchmove", function(e){
  var p = e.touches[0];
  if(!p) return;
  if(arrHold && arrTocado &&
     (Math.abs(p.clientX - arrTocado.x) > HOLD_PX || Math.abs(p.clientY - arrTocado.y) > HOLD_PX)){
    arrCancelarHold();       // era un scroll, no un arrastre
    return;
  }
  if(arrW){ arrMover(p.clientY); e.preventDefault(); }
}, {passive: false});
["touchend", "touchcancel"].forEach(function(ev){
  widgetsEl.addEventListener(ev, function(){
    arrCancelarHold();
    if(arrW) arrSoltar();
  }, {passive: true});
});
widgetsEl.addEventListener("click", function(e){
  if(Date.now() - arrUlt < 300){ e.stopPropagation(); return; }   // el click que viene atras del arrastre
  // 1883 {periodo}: tocar una caja de jira (el header, una fila, desplegarla) pide el json fresco. el `[↻]`
  // va por `refrescarWidgets` y los botones que no miran datos (ocultar, settings) no disparan nada.
  if(e.target.closest && e.target.closest('.caja[data-w^="tickets_"]') &&
     !e.target.closest("button[data-ref],button[data-ocultar],button[data-set]")) ticketsFresco("toque");
  if(Date.now() - qvUlt < 400){ e.stopPropagation(); e.preventDefault(); return; }   // idem atras de un swipe
  var qvb = e.target.closest("button[data-qvacc]");       // `que ver` en desktop: visto / no me interesa
  if(qvb){ qvAplicar(qvb.closest(".qv"), qvb.dataset.qvacc, qvb.dataset.qvacc === "visto" ? 1 : -1); return; }
  var ver = e.target.closest("button[data-mostrar]");      // el pie: volver a mostrar una caja oculta
  if(ver){ guardarWset(ver.dataset.mostrar, "oculto", false); return; }
  var pbtn = e.target.closest("button[data-push]");       // activar notificaciones (gesto de facundo)
  if(pbtn){ activarPush(); return; }
  var escw = e.target.closest("button[data-esc]");        // [✎] escribir en el chat sobre este widget
  if(escw){ escribirWidget(escw.dataset.esc); return; }
  var ref = e.target.closest("button[data-ref]");         // [↻] volver a bajar widgets.json
  if(ref){ refrescarWidgets(ref.dataset.ref); return; }
  var set = e.target.closest("button[data-set]");         // [⚙] settings de ese widget
  if(set){ abrirSets(set.dataset.set); return; }
  var ocw = e.target.closest("button[data-ocultar]");     // [×] oculta la caja (1166): vuelve desde settings del board
  if(ocw){ guardarWset(ocw.dataset.ocultar, "oculto", true); return; }
  // tocar el titulo (o el header fuera de botones, links e items) pliega y despliega (orden 1378). el click que
  // viene atras de un arrastre ya se corto arriba (`arrUlt`). `plegado` viaja en tabs.json con su ts: mac y celu.
  var fold = e.target.closest("[data-fold]") ||
             (!e.target.closest("a,button,input,select,textarea,[data-it]") && cajaDeHeader(e.target));
  if(fold){
    var fk = fold.dataset.fold || fold.dataset.w;
    guardarWset(fk, "plegado", !wset(fk, "plegado"));
    return;
  }
  var pod = e.target.closest("button[data-pod]");
  if(pod){ podAbierto = !abiertoPod(); pintarWidgets(null); return; }
  var pok = e.target.closest("button[data-prop-ok]");
  if(pok){
    var pOk = propBuscar(pok.dataset.propOk);
    if(pOk) propActuar(pOk, "aprobar");
    return;
  }
  var pno = e.target.closest("button[data-prop-no]");
  if(pno){
    var pNo = propBuscar(pno.dataset.propNo);
    if(pNo) propActuar(pNo, "descartar");
    return;
  }
  var b = e.target.closest("button[data-msg]");
  if(b){
    b.disabled = true;
    b.classList.add("hecho", "confirmando");
    alEnviar((ctx.accMandarFn || mandar)(b.dataset.msg, temaActivo(), true), function(ok, r){
      b.classList.remove("confirmando");
      if(ok){ setTimeout(function(){ b.disabled = false; b.classList.remove("hecho"); }, 1500); return; }
      b.classList.remove("hecho");
      b.disabled = false;
      sistema("no salió (" + ((r && r.motivo) || "error") + ")", "error");
    });
    return;
  }
  // 2220 {ticket}: la clave de un ticket salta a su subpestaña, antes de que la fila abra la ficha
  var tk = e.target.closest("[data-ticket]");
  if(tk){ e.stopPropagation(); clonTicket(tk.dataset.ticket); return; }
  var n = e.target.closest("[data-it]");         // tocar la fila = modal con el item expandido
  if(n && itemsW[n.dataset.it]) abrirModal(itemsW[n.dataset.it]);
});
$("mfondo").addEventListener("click", cerrarModal);
$("mcerrar").addEventListener("click", cerrarModal);
$("mcuerpo").addEventListener("keydown", function(e){
  if(e.target.id !== "spcarga" || e.key !== "Enter" || e.shiftKey || e.isComposing) return;
  e.preventDefault();
  var b = $("macc").querySelector("button.principal");
  if(b) b.click();
});
    }

    var _mod = {
      init: init,
      abrirModal: abrirModal,
      actuar: actuar,
      alternarTema: alternarTema,
      aplicarTema: aplicarTema,
      cargarModulos: cargarModulos,
      cargarVotaciones: cargarVotaciones,
      cargarWidgets: cargarWidgets,
      cerrarCampana: cerrarCampana,
      cerrarModal: cerrarModal,
      citaNoti: citaNoti,
      colaReanudar: colaReanudar,
      colaVieja: colaVieja,
      corto: corto,
      cuentasConocidas: cuentasConocidas,
      estadosConocidos: estadosConocidos,
      fmtTiempo: fmtTiempo,
      fuentesQueVer: fuentesQueVer,
      horaNoti: horaNoti,
      leidosLimpios: leidosLimpios,
      marcarLeidos: marcarLeidos,
      notiLocal: notiLocal,
      notiLocalCerrar: notiLocalCerrar,
      notisAccion: notisAccion,
      pad2: pad2,
      pintarAvisos: pintarAvisos,
      pintarModal: pintarModal,
      pintarWidgets: pintarWidgets,
      recibirLeidos: recibirLeidos,
      repintarMod: repintarMod,
      spConfirmo: spConfirmo,
      swapCss: swapCss,
      temaNoti: temaNoti,
      temasPropuestas: temasPropuestas,
      ticAlgunaVisible: ticAlgunaVisible,
      ticEsCaja: ticEsCaja,
      ticketsFresco: ticketsFresco,
      tituloNoti: tituloNoti,
      unaLinea: unaLinea,
      agente: {
      notiLocal: notiLocal,
      notisNoLeidas: notisNoLeidas,
      notisLocales: function(){ return notisLocales.slice(); },
      clavesEstado: function(){ var m = mods["claves"]; return m && m.estado ? m.estado() : null; },
      clavesFila: function(id){ var m = mods["claves"]; return m && m.abrirFila ? m.abrirFila(id) : null; },
      fmtTiempo: fmtTiempo,
      spCaja: function(p){ ctx.widDatos = ctx.widDatos || {}; ctx.widDatos.salud_personal = p; return cajaSaludPersonal(p); },
      spItems: function(){ return itemsW; },
      spConfirmo: spConfirmo,
      spEstado: function(){ return {carga: spCarga, cmd: spUltimoCmd}; },
      spReset: function(){ spCarga = null; spUltimoCmd = ""; },
      cargarVotaciones: cargarVotaciones,
      cuentaAbrir: function(cu){ return mods.gasto ? mods.gasto.cuentaAbrir(cu) : false; },
      cuEstado: function(){ return mods.gasto ? mods.gasto.cuEstado() : null; },
      qvOcultos: qvOcultos,
      qvUmbral: QV_UMBRAL,
      horaNoti: horaNoti,
      pintarNodos: function(n){ pintarNodos(n); },
      pintarAvisos: pintarAvisos,
      abrirNoti: abrirNoti,
      responderNoti: responderNoti,
      citaNoti: citaNoti,
      marcarLeidos: marcarLeidos,
      recibirLeidos: recibirLeidos,
      borrarLeidos: function(){ ctx.avLeidos = {}; guardarCache(); pintarAvisos(); },
      abrirSets: abrirSets,
      refrescarWidgets: refrescarWidgets,
      arrastrarWidget: function(clave, i){
    var nodo = document.querySelector('#widgets .caja[data-w="' + clave + '"] > .tit');
    var cajas = [].filter.call(document.querySelectorAll("#widgets > .caja[data-w]"), function(c){
      return c.dataset.w !== clave;
    });
    if(!nodo || i < 0) return false;
    var r0 = nodo.getBoundingClientRect();
    var destino = cajas[Math.min(i, cajas.length - 1)];
    var rd = destino.getBoundingClientRect();
    var y = i >= cajas.length ? rd.bottom - 2 : rd.top + 2;
    function ptr(tipo, cy){
      return new PointerEvent(tipo, {bubbles: true, cancelable: true, clientX: r0.left + 4,
                                     clientY: cy, button: 0, pointerType: "mouse"});
    }
    nodo.dispatchEvent(ptr("pointerdown", r0.top + 4));
    document.dispatchEvent(ptr("pointermove", r0.top + 4 + ARR_PX + 2));
    document.dispatchEvent(ptr("pointermove", y));
    document.dispatchEvent(ptr("pointerup", y));
    return true;
  },
      arrastrando: function(){ return !!arrW; },
      refrescos: function(){ return refrescos; },
      refrescando: function(){ return {en: refrescando, desde: refrescandoDesde}; },
      colaVieja: colaVieja,
      modPoner: function(clave, m){ if(m) mods[clave] = m; else delete mods[clave]; },
      ticUlt: function(v){ ticUlt = +v || 0; ticFresco = null; return ticUlt; },
      abrirCampana: abrirCampana,
      cerrarCampana: cerrarCampana,
      abrirPersona: abrirPersona,
      peorNivel: peorNivel,
      notiModo: notiModo,
      notiPoner: notiPoner,
      notisAccion: function(){ return notisAccion().map(function(g){ return {id: g.noti.id, n: g.n, familia: g.familia}; }); },
      campana: function(){
    var b = $("badge"), c = $("campana"), l = $("nlista"), rc = c.getBoundingClientRect();
    return {n: b.classList.contains("oculta") ? 0 : parseInt(b.textContent, 10) || 0, texto: b.textContent,
            nivel: NIVELES_NOTI.filter(function(x){ return b.classList.contains(x); })[0] || null,
            fondo: getComputedStyle(b).backgroundColor, ancho: Math.round(rc.width), alto: Math.round(rc.height),
            svg: !!c.querySelector("svg"), borde: getComputedStyle(c).borderTopWidth, bg: getComputedStyle(c).backgroundColor,
            // 2118 {barra}: la campana esta afuera, a la derecha de la hamburguesa y a la izquierda de los nodos
            izqNodos: (function(){ var n = $("nodos").getBoundingClientRect(); return n.width === 0 || rc.right <= n.left + 1; })(),
            derHamb: rc.left >= $("hamb").getBoundingClientRect().right - 1,
            abierta: !l.classList.contains("oculta"), todas: !!l.querySelector("[data-ntodas]"),
            // 2022 {campana}: la solapa puesta, las dos etiquetas y cuantas entran en cada clase
            solapa: campanaSolapa, accion: notisAccion().length, sinLeer: notisNoLeidas().length,
            solapas: [].map.call(l.querySelectorAll(".nsolb"), function(x){
              return {cual: x.dataset.nsol, txt: x.textContent.trim(), on: x.classList.contains("on")}; }),
            filas: [].map.call(l.querySelectorAll(".nfila"), function(f){
              var r = f.getBoundingClientRect(), lz = f.querySelector(".luz");
              return {id: f.dataset.nid, nivel: lz ? lz.className.replace("luz", "").trim() : "",
                      veces: (f.querySelector(".nn") || {}).textContent || "",
                      cerrar: (f.querySelector("[data-ncerrar]") || {dataset: {}}).dataset.ncerrar || "",
                      fondo: lz ? getComputedStyle(lz).backgroundColor : "", hora: (f.querySelector(".nh") || {}).textContent,
                      texto: (f.querySelector(".nt") || {}).textContent, alto: Math.round(r.height),
                      acciones: [].map.call(f.querySelectorAll(".nacc"), function(a){ return a.title || a.textContent; })};
            })};
  },
      cargarWidgets: cargarWidgets,
      pintarWidgets: pintarWidgets,
      abrirModal: abrirModal,
      cerrarModal: cerrarModal,
      modalDe: modalDe,
      items: function(){ return itemsW; },
      modalInfo: function(){
    if(!modalAbierto) return null;
    var bd = $("macc").querySelector(".accdale");   // 1862: la caja verde `dale` de una accion de la cola
    return {titulo: $("mtitulo").textContent, cuerpo: $("mcuerpo").textContent, tema: modalAbierto.tema,
            dale: bd ? {txt: bd.textContent.trim(), clase: bd.className, aria: bd.getAttribute("aria-label")} : null,
            acciones: [].map.call($("macc").querySelectorAll("button"), function(b){ return b.textContent; })};
  },
      modulos: MODULOS,
      modInfo: function(){
    return {cargados: MODULOS.filter(function(k){ return !!mods[k]; }), cargas: modsCargas,
            ver: modsVer, error: modsError, cargando: modCargando,
            timers: MODULOS.reduce(function(n, k){ return n + (modsTimers[k] || []).length; }, 0),
            switches: Object.keys(MOLDE_SW).length, nombresSw: Object.keys(MOLDE_SW),
            links: document.querySelectorAll('link[rel="stylesheet"][href*="estilos.css"]').length,
            css: (($("cssppal") || {}).href || "").split("?v=")[1] || null,
            scripts: document.querySelectorAll('script[src*="widgets/"]').length};
  },
      cargarModulos: cargarModulos,
      repintarMod: repintarMod,
      soltarMod: soltarMod,
      swapCss: swapCss,
      tema: function(cual){ return cual ? aplicarTema(cual, true) : temaActual; },
      alternarTema: alternarTema,
      temaActual: function(){ return temaActual; },
      mod: function(clave){ return mods[clave] || null; },
      visibleForzar: function(v){ visibleForzada = !!v; },
      modHtml: modHtml
      }
    };
    Object.defineProperties(_mod, {
      ESC_CHARS: { get: function(){ return ESC_CHARS; }, set: function(v){ ESC_CHARS = v; }, enumerable: true },
      LETRAS: { get: function(){ return LETRAS; }, set: function(v){ LETRAS = v; }, enumerable: true },
      MODULOS: { get: function(){ return MODULOS; }, set: function(v){ MODULOS = v; }, enumerable: true },
      campanaAbierta: { get: function(){ return campanaAbierta; }, set: function(v){ campanaAbierta = v; }, enumerable: true },
      itemsW: { get: function(){ return itemsW; }, set: function(v){ itemsW = v; }, enumerable: true },
      modalAbierto: { get: function(){ return modalAbierto; }, set: function(v){ modalAbierto = v; }, enumerable: true },
      mods: { get: function(){ return mods; }, set: function(v){ mods = v; }, enumerable: true },
      notisLocales: { get: function(){ return notisLocales; }, set: function(v){ notisLocales = v; }, enumerable: true },
      temaActual: { get: function(){ return temaActual; }, set: function(v){ temaActual = v; }, enumerable: true },
      votJsonUlt: { get: function(){ return votJsonUlt; }, set: function(v){ votJsonUlt = v; }, enumerable: true },
      widgetsEl: { get: function(){ return widgetsEl; }, set: function(v){ widgetsEl = v; }, enumerable: true }
    });
    return _mod;
  }

  root.FlosWidgets = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
