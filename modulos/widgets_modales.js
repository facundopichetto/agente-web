// Notificaciones, campana, menu persona, tema y modales de widgets/settings/pestana-viva (Ola 1.5b, orden 7443).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosWidgetsModales y es instanciado por web/modulos/widgets.js.
(function (root) {
  "use strict";

  function crear(ctx, w) {
    var $ = ctx.$, AVL_TOPE = ctx.AVL_TOPE, E = ctx.E, RE_URL = ctx.RE_URL, U = ctx.U;
    var WSETS_DEBOUNCE = ctx.WSETS_DEBOUNCE, lan = ctx.lan, txt = ctx.txt, wsets = ctx.wsets;
    var abrirTab = ctx.abrirTab, capaMostrar = ctx.capaMostrar, capaOcultar = ctx.capaOcultar, cerrarMenu = ctx.cerrarMenu;
    var clasificar = ctx.clasificar, clonTicket = ctx.clonTicket, enlaces = ctx.enlaces, esTema = ctx.esTema;
    var esVistaMobile = ctx.esVistaMobile, esc = ctx.esc, guardarBorrador = ctx.guardarBorrador, guardarCache = ctx.guardarCache;
    var guardarWset = ctx.guardarWset, hora12 = ctx.hora12, lanFetch = ctx.lanFetch, mandar = ctx.mandar;
    var menu = ctx.menu, menuVCerrar = ctx.menuVCerrar, modalBoard = ctx.modalBoard, modalReinicia = ctx.modalReinicia;
    var modalSalir = ctx.modalSalir, moldeBoton = ctx.moldeBoton, moldeCheck = ctx.moldeCheck, moverWidget = ctx.moverWidget;
    var normTema = ctx.normTema, ordenarClaves = ctx.ordenarClaves, ponerCaja = ctx.ponerCaja, publicarTabs = ctx.publicarTabs;
    var refrescarNotiPush = ctx.refrescarNotiPush, repintarWidgets = ctx.repintarWidgets, setsDe = ctx.setsDe;
    var sistema = ctx.sistema, temaActivo = ctx.temaActivo, ticketNorm = ctx.ticketNorm, verPanel = ctx.verPanel;
    var viaTexto = ctx.viaTexto, votLan = ctx.votLan, wset = ctx.wset;

    var bytes = function(n){ return w.cajas.bytes(n); };
    var faltaTxt = function(s){ return w.cajas.faltaTxt(s); };
    var haceSeg = function(s){ return w.cajas.haceSeg(s); };
    var link = function(u, t){ return w.cajas.link(u, t); };
    var pad = function(t, n, d){ return w.cajas.pad(t, n, d); };
    var pad2 = function(n){ return w.cajas.pad2(n); };
    var propActuar = function(p, a){ return w.cajas.propActuar(p, a); };
    var spDia = function(f, p){ return w.cajas.spDia(f, p); };
    var spItemTxt = function(x, p){ return w.cajas.spItemTxt(x, p); };
    var spMandar = function(c, v){ return w.cajas.spMandar(c, v); };
    var upTxt = function(s){ return w.cajas.upTxt(s); };

// ---------- notificaciones: los avisos sin leer (facundo, 2026-09-13, orden 1162) ----------
var notisPor = {};                 // id -> aviso sin leer, lo ultimo pintado
function leidosLimpios(){
  var ids = Object.keys(ctx.avLeidos);
  if(!ids.length) return null;
  ids.sort(function(a, b){ return (+ctx.avLeidos[b] || 0) - (+ctx.avLeidos[a] || 0); });
  var o = {};
  ids.slice(0, AVL_TOPE).forEach(function(i){ o[i] = +ctx.avLeidos[i] || 0; });
  return o;
}
function recibirLeidos(rem){
  if(!rem || typeof rem !== "object") return false;
  var sume = false, tengo = false;
  Object.keys(rem).forEach(function(i){
    var t = +rem[i] || 1;
    if(!ctx.avLeidos[i]){ ctx.avLeidos[i] = t; sume = true; }
  });
  var ksA = Object.keys(ctx.avLeidos);
  if(ksA.length > AVL_TOPE){
    ksA.sort(function(a, b){ return (+ctx.avLeidos[b] || 0) - (+ctx.avLeidos[a] || 0); });
    ksA.slice(AVL_TOPE).forEach(function(i){ delete ctx.avLeidos[i]; });
  }
  Object.keys(ctx.avLeidos).forEach(function(i){ if(!(i in rem)) tengo = true; });
  if(sume){ guardarCache(); pintarAvisos(); }
  return tengo ? "mio" : sume ? "remoto" : "igual";
}
function marcarLeidos(ids){
  var ahora = Date.now(), cambio = false;
  (ids || []).forEach(function(i){
    if(i && String(i).indexOf("local-") === 0){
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
function notiLocalCerrar(id){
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
function claseNoti(n){ return n && n.clase === "info" ? "info" : "accion"; }
function familiaNoti(n){ return n && typeof n.familia === "string" ? n.familia : ""; }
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
  out.sort(function(a, b){
    var ca = a.noti && a.noti.critica ? 0 : 1, cb = b.noti && b.noti.critica ? 0 : 1;
    if(ca !== cb) return ca - cb;
    return 0;
  });
  return out;
}
function horaNoti(n){ return U.horaNoti(n); }
function temaNoti(n){ return n && n.tema && esTema(n.tema) ? normTema(n.tema) : "flos"; }
var RE_NL_NOTI = U.RE_NL_NOTI;
function textoNoti(n){ return U.textoNoti(n); }
function renglonesNoti(t){ return U.renglonesNoti(t); }
function tituloNoti(n){ return U.tituloNoti(n); }
function cortoNoti(n){ return U.cortoNoti(n); }
function pintarAvisos(){
  if(ctx.notiPush) setTimeout(refrescarNotiPush, 0);
  var ns = notisNoLeidas();
  notisPor = {};
  ns.forEach(function(n){ notisPor[n.id] = n; });
  pintarCampana(ns);
}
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
// 2026-12-25 (facundo): "esta notificación no era necesaria" -> suprime, despierta al notificador y dispara fix en código
function notiInnecesaria(info, cb){
  info = info || {};
  var id = String(info.id || info.ref || "");
  var ids = Array.isArray(info.ids) && info.ids.length ? info.ids : (id ? [id] : []);
  var texto = String(info.texto || info.titulo || "").trim();
  var titulo = String(info.titulo || "").trim();
  var tema = info.tema && esTema(info.tema) ? normTema(info.tema) : "flos";
  var canal = String(info.canal || "board");
  if(ids.length) marcarLeidos(ids);
  var payload = {id: id, ref: String(info.ref || id), texto: texto, titulo: titulo, tema: tema,
                 nota: String(info.nota || ""), canal: canal};
  var fallbackChat = function(){
    var linea = "notificador innecesaria " + (payload.ref || "") + " | " + unaLinea(texto || titulo, 180);
    ctx.mandarAparte = true;
    try{ (ctx.accMandarFn || mandar)(linea, "flos", true); }
    finally{ ctx.mandarAparte = false; }
    sistema("anotado: esta notificación no era necesaria (enviado al notificador).");
    if(cb) cb(true, {ok: true, via: "chat"});
  };
  if(typeof votLan === "function" && typeof lanFetch === "function"){
    return Promise.resolve(votLan()).then(function(base){
      if(!base) return fallbackChat();
      return lanFetch(base + "/notificador/feedback", {
        method: "POST",
        headers: {"content-type": "application/json", "authorization": "Bearer " + (ctx.token || "")},
        body: JSON.stringify(payload)
      }).then(function(r){
        if(!r || !r.ok) throw new Error("http " + (r && r.status));
        return r.json();
      }).then(function(j){
        sistema((j && j.mensaje) || "anotado: el notificador va a corregir el código emisor.");
        if(typeof ctx.cargarWidgets === "function"){ try{ ctx.cargarWidgets(true); }catch(x){} }
        if(cb) cb(true, j);
        return j;
      });
    }).catch(function(){ fallbackChat(); });
  }
  fallbackChat();
  return Promise.resolve({ok: true, via: "chat"});
}
function notiPorId(id){ return notisPor[id] || null; }
function abrirNoti(id){
  var n = notisPor[id];
  if(!n) return false;
  var tema = temaNoti(n);
  var txtN = renglonesNoti(textoNoti(n));
  var conUrl = RE_URL.test(txtN);
  RE_URL.lastIndex = 0;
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
    ["esta notificación no era necesaria", function(){
      var c = $("notiresp");
      var nota = c ? String(c.value || "").trim() : "";
      cerrarModal();
      notiInnecesaria({id: n.id, ref: n.id, texto: n.texto || "", titulo: tituloNoti(n), tema: tema, nota: nota, canal: "modal_aviso"});
    }, false],
    ["cerrar sin responder", function(){ cerrarModal(); marcarLeidos([n.id]); }, false]
  ]), cuerpo: (conUrl ? enlaces(esc(txtN)) : esc(txtN)) +
    '\n\n<span class="g">' + esc(n.fecha || "") + '</span> <span class="g">tema</span> <span class="c">' + esc(tema) +
    (n.tema ? "" : " (sin tema)") + "</span>" +
    '<textarea id="notiresp" class="nresp" rows="3" placeholder="responder (opcional)" enterkeyhint="send" ' +
    'autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>'});
  return true;
}

// ---------- campana: todas las no leidas, con badge del color de la peor ----------
var NIVELES_NOTI = ["rojo", "naranja", "amarillo", "verde", "gris"];
function nivelNoti(n){ return n && NIVELES_NOTI.indexOf(n.nivel) >= 0 ? n.nivel : "gris"; }
function peorNivel(ns){
  var j = NIVELES_NOTI.length - 1;
  (ns || []).forEach(function(n){ j = Math.min(j, NIVELES_NOTI.indexOf(nivelNoti(n))); });
  return NIVELES_NOTI[j];
}
var campanaAbierta = false;
var campanaSolapa = "accion";
var nlistaHtmlUlt = null;
function pintarCampana(ns){
  ns = ns || notisNoLeidas();
  var acc = notisAccion(ns);
  var b = $("badge"), c = $("campana");
  if(b){
    var txtB = acc.length ? (acc.length > 99 ? "99+" : String(acc.length)) : "";
    var clsB = "badge " + (acc.length ? peorNivel(acc.map(function(g){ return g.noti; })) : "oculta");
    if(b.textContent !== txtB) b.textContent = txtB;
    if(b.className !== clsB) b.className = clsB;
  }
  if(c){
    var titC = acc.length ? "notificaciones: " + acc.length + " para vos" : "notificaciones";
    if(c.title !== titC) c.title = titC;
  }
  if(campanaAbierta) pintarListaNotis(ns);
}
function filaNoti(g){
  var n = g.noti, ids = g.ids.join(","), veces = g.n > 1 ? ' <span class="nn">· ' + g.n + "</span>" : "";
  return '<div class="nfila" data-nid="' + esc(n.id) + '">' +
    '<button class="nabrir" type="button" data-nabrir="' + esc(n.id) + '" title="' + esc(cortoNoti(n)) + '">' +
      '<span class="luz ' + nivelNoti(n) + '"></span><span class="nh">' + esc(horaNoti(n)) + "</span>" +
      '<span class="nt">' + esc(tituloNoti(n)) + "</span>" + veces + "</button>" +
    '<button class="nacc" type="button" data-nresp="' + esc(n.id) + '">responder</button>' +
    '<button class="nacc nnoera" type="button" data-nnoera="' + esc(ids) + '" data-nid="' + esc(n.id) +
      '" title="esta notificación no era necesaria" aria-label="esta notificación no era necesaria">no</button>' +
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
  var html = '<div class="nsol">' +
      '<button class="nsolb' + (todo ? "" : " on") + '" type="button" data-nsol="accion">para vos' +
        (acc.length ? " (" + acc.length + ")" : "") + "</button>" +
      '<button class="nsolb' + (todo ? " on" : "") + '" type="button" data-nsol="todo">todo' +
        (ns.length ? " (" + ns.length + ")" : "") + "</button>" +
      '<span class="nsoltit">' + esc(tit) + "</span></div>" +
    (filas.length ? filas.map(filaNoti).join("") +
        '<button class="ntodas" type="button" data-ntodas="1">cerrar ' + (todo ? "todas" : "estas") + "</button>"
     : '<div class="nvacio">' + (todo ? "nada sin leer" : "nada que necesite algo tuyo · tocá `todo` para ver el resto") +
       "</div>");
  if(nlistaHtmlUlt !== html){ nlistaHtmlUlt = html; el.innerHTML = html; }
}
function abrirCampana(){
  cerrarMenu();
  campanaAbierta = true;
  campanaSolapa = "accion";
  nlistaHtmlUlt = null;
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
  nlistaHtmlUlt = null;
  $("nlista").classList.add("oculta"); $("nlista").innerHTML = "";
  $("nfondo").classList.add("oculta");
  $("campana").classList.remove("on");
}

// ---------- persona: menu de cuenta ----------
function cuentaEnUso(){
  var rep = ((ctx.widDatos || {}).gasto || {}).reparto || {};
  var ag = (ctx.widDatos || {}).agente || {};
  return {elegida: rep.elegida || ag.cuenta_activa || ag.cuenta || "", modo: rep.modo || ""};
}
var NOTI_ETIQUETA = "notificaciones de audio enviado";
var notiPuesto = null;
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
  var linkEl = $("csstema");
  if(!linkEl){
    linkEl = document.createElement("link");
    linkEl.id = "csstema";
    linkEl.rel = "stylesheet";
    document.head.appendChild(linkEl);
  }
  var ver = (document.querySelector('meta[name="agente-web-version"]') || {}).content || ctx.verEmbebida || ctx.verWeb || "";
  var nuevaRuta = (nombre === "nuevo" ? "tema-nuevo.css" : "tema-facu.css") + (ver ? "?v=" + encodeURIComponent(ver) : "");
  if(linkEl.getAttribute("href") !== nuevaRuta){
    linkEl.setAttribute("href", nuevaRuta);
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

// ---------- modal de item de widget (facundo, 2026-09-11) ----------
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
function actuar(tema, msg, crudo){
  cerrarModal();
  if(!crudo && esTema(tema) && temaActivo() !== tema) abrirTab(tema);
  (ctx.accMandarFn || mandar)(msg, esTema(tema) ? tema : temaActivo(), crudo);
}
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
  if(/^> widget /.test(resto)) resto = resto.replace(/^(>[^\n]*\n)+\n?/, "");
  ponerCaja(cita + "\n\n" + resto);
  guardarBorrador(ctx.temaCaja || temaActivo(), txt.value, true);
  if(esVistaMobile()) verPanel("chat");
  txt.focus();
}
function escribirWidget(clave){
  var c = document.querySelector('#widgets .caja[data-w="' + clave + '"]');
  var tit = c && c.querySelector(".wtit"), ese = c && c.querySelector(".wesc");
  var nombre = tit ? tit.textContent : clave;
  var txEse = ese ? ese.textContent.trim() : "";
  var repL = clave === "gasto" ? ((((ctx.widDatos || {}).gasto || {}).reparto || {}).linea || "") : "";
  var dato = unaLinea(txEse || repL, ESC_CHARS);
  escribirEn(temaWidget(clave), "> widget " + nombre + ":" + (dato ? " " + dato : ""));
}
function claveDeItem(o){
  var items = w.cajas.itemsW;
  for(var id in items){
    if(items[id] !== o) continue;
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
  var SALUD_COLOR = w.cajas.SALUD_COLOR;
  var spCarga = w.cajas.spCarga;
  if(o.tipo === "tarea"){
    var cerrada = o.estado === "hecha" || o.estado === "fallo";
    m.titulo = o.estado === "corriendo" ? "tarea corriendo" : cerrada ? "tarea terminada" : "tarea en la cola";
    m.cuerpo = esc(d.completo || d.texto || "") + '\n\n<span class="g">tema</span> <span class="c">' + esc(tema) + "</span>" +
      (d.modelo ? ' <span class="g">modelo</span> <span class="m">' + esc(d.modelo) + "</span>" : "") +
      (d.tags ? ' <span class="g">' + esc(d.tags) + "</span>" : "") +
      (d.min !== null && d.min !== undefined ? ' <span class="g">' + d.min + " min</span>" : "") +
      (d.fecha ? ' <span class="g">' + esc(d.fecha) + "</span>" : "") +
      (d.usd ? ' <span class="m">$' + d.usd.toFixed(2) + "</span>" : "") +
      (cerrada ? (o.estado !== "fallo" && d.ok !== false ? ' <span class="v">ok</span>' : ' <span class="r">fallo</span>') : "") +
      (d.meta ? '\n<span class="g">' + esc(d.meta) + "</span>" : "");
    if(o.cola && d.n && o.estado === "cola"){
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
    var lblOk = d.rama_lista ? ("integrar rama verde (" + d.rama_lista + ")")
              : d.es_lista_negra ? "resolver en direct (sesión conducida)"
              : "aprobar (dale): encolar ahora";
    var cuerpoP = d.resumen_claro || d.titulo || d.detalle || d.orden;
    m.cuerpo = esc(cuerpoP) +
      (d.motivo_ojos ? '\n\n<span class="g">por qué pide tus ojos</span> <span class="a">' + esc(d.motivo_ojos) + "</span>" : "") +
      (d.que_hace_ok ? '\n<span class="g">si tocás aprobar</span> ' + esc(d.que_hace_ok) : "") +
      (!d.que_hace_ok && d.orden && d.orden !== cuerpoP ? '\n\n<span class="g">orden</span> ' + esc(d.orden) : "") +
      '\n\n<span class="g">tema</span> <span class="c">' + esc(tema) + "</span>";
    m.acciones.push([lblOk, function(){ cerrarModal(); propActuar(d, "aprobar"); }, true]);
    m.acciones.push(accHablar(o, "la propuesta " + (d.slug || d.n) + " (" + corto(d.titulo || d.orden, 70) + ")"));
    m.acciones.push(["descartar (al instante)", function(){ cerrarModal(); propActuar(d, "descartar"); }]);
  } else if(o.tipo === "modelo"){
    var inf = d.info || {}, hoy = d.hoy || {}, med = inf.medidas || {};
    m.titulo = "model: " + d.prov + (d.modelo && d.modelo !== d.prov ? " " + d.modelo : "");
    m.cuerpo = esc(inf.que_es || "modelo de respaldo que se mide en sombra.") +
      '\n\n<span class="g">hoy</span> ' + esc(inf.estado || hoy.estado || "?") +
      (hoy.latencia !== null && hoy.latencia !== undefined ? " " + hoy.latencia + "s" : "") +
      (inf.modelo || hoy.modelo ? '\n<span class="g">modelo</span> <span class="c">' + esc(inf.modelo || hoy.modelo) + "</span>"
       : d.prov === "local" ? '\n<span class="g">modelo</span> <span class="g">sin local</span>' : "") +
      '\n<span class="g">clave</span> ' + (inf.clave === false ? '<span class="r">falta</span>' : '<span class="v">ok</span>') +
      (d.precio ? '\n<span class="g">$/M</span> ' +
        (d.precio.free ? '<span class="v">$0</span>'
         : d.precio.medido ? (d.precio.usd_tok ? '<span class="a">~$' + d.precio.usd_tok + "</span>" : '<span class="g">-</span>')
         : d.precio["in"] == null ? '<span class="g">sin precio publico</span>'
         : '<span class="c">$' + d.precio["in"] + " in / $" + d.precio.out + " out</span>") +
        (d.precio.lista ? '<span class="g"> (si se pagara: $' + d.precio.lista["in"] + " / $" + d.precio.lista.out + ")</span>" : "") +
        (d.precio.nota ? '\n<span class="g">' + esc(d.precio.nota) + "</span>" : "") : "") +
      ((med.red_s != null || med.gen_toks != null)
        ? '\n<span class="g">red</span> ' + (med.red_s == null ? '<span class="g">-</span>' : '<span class="c">' + med.red_s + "s</span>") +
          '<span class="g"> de ida y vuelta · </span>' +
          (med.gen_toks == null ? '<span class="g">velocidad sin medir (ninguna salida larga)</span>'
           : '<span class="c">' + med.gen_toks + '</span><span class="g"> tok/s generando</span>') : "") +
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
    m.titulo = "ahora: " + (d.nombre || "chat");
    m.cuerpo = '<span class="g">modelo</span> <span class="c">' + esc(d.modelo || "?") + "</span>" +
      (d.escalon ? '<span class="g"> (escalon ' + esc(d.escalon) + ")</span>" : "") +
      (d.cuenta ? '\n<span class="g">cuenta</span> <span class="c">' + esc(d.cuenta) + "</span>" : "") +
      (d.carril ? '\n<span class="g">carril</span> ' + esc(d.carril) : "") +
      (d.tema ? '\n<span class="g">tema</span> ' + esc(d.tema) : "") +
      (d.min || d.min === 0 ? '\n<span class="g">corriendo hace</span> ' + d.min + " min" : "") +
      (d.chrome ? '\n<span class="g">con chrome</span>' : "") +
      (d.motivo ? '\n\n<span class="g">' + esc(d.motivo) + "</span>" : "");
    m.acciones.push(accHablar(o, "lo que esta corriendo ahora con " + (d.modelo || "motor principal")));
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
      ((d.fresco && d.fresco.ultimo) ? '\n<span class="g">medido por ultima vez</span> <span class="c">' +
        esc(d.fresco.ultimo) + '</span><span class="g"> (hace ' + esc(d.fresco.edad || "?") + ")</span>" : "");
    m.acciones.push(accHablar(o, "la categoria " + d.cat + " de los modelos de backup"));
  } else if(o.tipo === "ticket"){
    m.titulo = d.key;
    m.cuerpo = esc(d.titulo) + '\n\n<span class="a">' + esc(d.estado) + '</span> <span class="g">hace ' +
      haceSeg(d.hace_s) + "</span>\n" + link(JIRA + d.key, "abrir " + d.key + " en jira");
    var tkf = ticketNorm(d.key);
    if(tkf) m.acciones.push(["abrir la pestaña " + tkf, function(){ cerrarModal(); clonTicket(d.key); }, true]);
    m.acciones.push(accHablar(o, "el ticket " + d.key + " (" + corto(d.titulo, 70) + ")"));
  } else if(o.tipo === "caidas"){
    m.titulo = "caidas de hoy: " + (d.n || 0) + " (" + (d.minutos || 0) + " min)";
    m.cuerpo = (d.episodios || []).map(function(e){
      return pad(hora12(e.desde) + " a " + hora12(e.hasta), 20) + pad(e.minutos + " min", 8, true) + "  " + esc(e.causa) +
             (e.abierta ? ' <span class="r">sigue</span>' : "") +
             (e.veces > 1 ? ' <span class="g">x' + e.veces + "</span>" : "");
    }).join("\n") || '<span class="v">sin caidas hoy</span>';
    m.acciones.push(["que intente salvarse ahora", function(){ actuar(tema, "salvame", true); }, true]);
    m.acciones.push(["ver el uso de las cuentas", function(){ actuar(tema, "usage", true); }]);
    m.acciones.push(accHablar(o, "las caidas de hoy (" + (d.texto || "") + ")"));
  } else if(o.tipo === "reparto"){
    m.titulo = "reparto";
    m.cuerpo = esc(d.linea || "") +
      (d.porque && d.porque !== d.linea ? '\n\n<span class="g">por que</span>\n' + esc(d.porque) : "") +
      (d.elegida ? '\n\n<span class="g">ahora usa</span> ' + esc(d.elegida) : "");
    m.acciones.push(["ver el uso ahora", function(){ actuar(tema, "usage", true); }, true]);
    m.acciones.push(accHablar(o, "el reparto de cuentas"));
  } else if(o.tipo === "cuenta"){
    m.titulo = (d.activa ? "cuenta activa: " : "cuenta: ") + d.nombre;
    m.cuerpo = (d.activa ? '<span class="v">es la cuenta que usa FLOS ahora</span>'
                         : '<span class="g">no es la cuenta activa</span>') +
      (d.barras || []).map(function(b){
        return "\n" + pad(b.nombre, 6) + pad((b.pct === null || b.pct === undefined ? "?" : Math.round(b.pct) + "%"), 5, true) +
               (b.linea === null || b.linea === undefined ? "" : ' <span class="g">linea ' + Math.round(b.linea) + "%</span>") +
               (b.falta_s === null || b.falta_s === undefined ? "" : ' <span class="g">reset en ' + esc(faltaTxt(b.falta_s)) + "</span>");
      }).join("");
    if(!d.activa)
      m.acciones.push(["pasar FLOS a esta cuenta", function(){ actuar(tema, "cuenta " + d.nombre, true); }, true]);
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
      '  <span class="g">FLOS</span> ' + (d.agente ? "corriendo" : "parado") +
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
      (d.cuenta ? '\n<span class="g">cuenta activa</span> <span class="c">' + esc(d.cuenta) + "</span>" +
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
  if(m.foco && $(m.foco)){
    var f = $(m.foco);
    f.focus();
    f.setSelectionRange(f.value.length, f.value.length);
  }
}

// ---------- settings de un widget ----------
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
      pintarModal(modalSets(clave));
    }, false]);
  });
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

function modalDale(m, tema, cmd, que){
  pintarModal({titulo: m.titulo, tema: tema, sinEscribir: true,
    cuerpo: (m.cuerpo || "") + '\n\n<span class="a">' + esc(cmd) + "</span>" +
            (que ? '\n<span class="g">' + esc(que) + "</span>" : ""),
    dale: {txt: "dale", aria: cmd, accion: function(){ actuar(tema, cmd, true); }},
    acciones: [["volver sin tocar nada", function(){ pintarModal(m); }]]});
}

// 2901 {pestana-viva}: poll de `GET /viva/<N>` mientras el modal este abierto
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
  if(m.dale){
    var bd = moldeBoton({tipo: "dale", txt: m.dale.txt || "dale", clase: "accdale", accion: m.dale.accion});
    if(m.dale.aria){ bd.setAttribute("aria-label", "dale: " + m.dale.aria); bd.title = m.dale.aria; }
    acc.appendChild(bd);
  }
  (m.acciones || []).forEach(function(a, i){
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
  $("mcuerpo").innerHTML = "";
}

    var api = {
      abrirCampana: abrirCampana,
      abrirModal: abrirModal,
      abrirNoti: abrirNoti,
      abrirPersona: abrirPersona,
      abrirSets: abrirSets,
      actuar: actuar,
      alternarTema: alternarTema,
      aplicarTema: aplicarTema,
      cerrarCampana: cerrarCampana,
      cerrarModal: cerrarModal,
      citaNoti: citaNoti,
      corto: corto,
      escribirWidget: escribirWidget,
      horaNoti: horaNoti,
      leidosLimpios: leidosLimpios,
      marcarLeidos: marcarLeidos,
      modalDe: modalDe,
      NIVELES_NOTI: NIVELES_NOTI,
      notiInnecesaria: notiInnecesaria,
      notiLocal: notiLocal,
      notiLocalCerrar: notiLocalCerrar,
      notiModo: notiModo,
      notiPoner: notiPoner,
      notiPorId: notiPorId,
      notisAccion: notisAccion,
      notisNoLeidas: notisNoLeidas,
      peorNivel: peorNivel,
      pintarAvisos: pintarAvisos,
      pintarListaNotis: pintarListaNotis,
      pintarModal: pintarModal,
      recibirLeidos: recibirLeidos,
      responderNoti: responderNoti,
      TEMA_LS: TEMA_LS,
      temaNoti: temaNoti,
      tituloNoti: tituloNoti,
      unaLinea: unaLinea
    };
    Object.defineProperties(api, {
      ESC_CHARS: { get: function(){ return ESC_CHARS; }, set: function(v){ ESC_CHARS = v; }, enumerable: true },
      LETRAS: { get: function(){ return LETRAS; }, set: function(v){ LETRAS = v; }, enumerable: true },
      campanaAbierta: { get: function(){ return campanaAbierta; }, set: function(v){ campanaAbierta = v; }, enumerable: true },
      campanaSolapa: { get: function(){ return campanaSolapa; }, set: function(v){ campanaSolapa = v; }, enumerable: true },
      modalAbierto: { get: function(){ return modalAbierto; }, set: function(v){ modalAbierto = v; }, enumerable: true },
      notisLocales: { get: function(){ return notisLocales; }, set: function(v){ notisLocales = v; }, enumerable: true },
      temaActual: { get: function(){ return temaActual; }, set: function(v){ temaActual = v; }, enumerable: true }
    });
    return api;
  }

  root.FlosWidgetsModales = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
