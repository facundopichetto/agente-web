// Estado de pestanas y cache, llegadas, barra de pestanas y selector de motor, clones, dropdown y drag-and-drop de pestanas (Ola 3 modularizacion).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosTabsBarra y recibe sus dependencias del shell via crear(ctx).
(function (root) {
  "use strict";

  function crear(ctx) {
    var _ctx = ctx;
    var $ = ctx.$, API = ctx.API, AUTO = ctx.AUTO, CLON_VIS_DEFAULT = ctx.CLON_VIS_DEFAULT, CLON_VIS_LS = ctx.CLON_VIS_LS, DISPOSITIVO = ctx.DISPOSITIVO, E = ctx.E, ETIQUETA = ctx.ETIQUETA;
    var PESTANAS_TAB = ctx.PESTANAS_TAB, REPO = ctx.REPO, RE_CLON = ctx.RE_CLON, TEMAS_MIGRADAS = ctx.TEMAS_MIGRADAS, U = ctx.U, _estadoBase = ctx._estadoBase, _temasMod = ctx._temasMod, txt = ctx.txt;
    var abrirTab = ctx.abrirTab, anclasSS = ctx.anclasSS, api = ctx.api, aplicarSplit = ctx.aplicarSplit, baseTema = ctx.baseTema, borradoresLimpios = ctx.borradoresLimpios;
    var cajaDeTema = ctx.cajaDeTema, clasificar = ctx.clasificar, clonable = ctx.clonable, crudo = ctx.crudo, docsPedir = ctx.docsPedir, esClon = ctx.esClon;
    var esDirectTab = ctx.esDirectTab, esModo = ctx.esModo, esStandalone = ctx.esStandalone, esTactil = ctx.esTactil, esTema = ctx.esTema, esVistaMobile = ctx.esVistaMobile;
    var frenar = ctx.frenar, guardarBorrador = ctx.guardarBorrador, hashTexto = ctx.hashTexto, irDonde = ctx.irDonde, lanFetch = ctx.lanFetch, leerPosicion = ctx.leerPosicion;
    var leidosLimpios = ctx.leidosLimpios, limiteGithub = ctx.limiteGithub, mandar = ctx.mandar, menuTab = ctx.menuTab, mezclar = ctx.mezclar, normTema = ctx.normTema;
    var opcRemotasLimpias = ctx.opcRemotasLimpias, ordenLimpio = ctx.ordenLimpio, padreTema = ctx.padreTema, pintarTabs = ctx.pintarTabs, probarLan = ctx.probarLan, recibirBorradores = ctx.recibirBorradores;
    var recibirLeidos = ctx.recibirLeidos, recibirOpcRemotas = ctx.recibirOpcRemotas, recibirOrden = ctx.recibirOrden, recibirSplit = ctx.recibirSplit, recibirVistas = ctx.recibirVistas, recibirWsets = ctx.recibirWsets;
    var render = ctx.render, sistema = ctx.sistema, splitLimpio = ctx.splitLimpio, ticketsEnTexto = ctx.ticketsEnTexto, verPanel = ctx.verPanel, vistasLimpias = ctx.vistasLimpias;
    var wsetsLimpias = ctx.wsetsLimpias;

function ticketDeTema(t){
  if(ctx.CLON_INFO && ctx.CLON_INFO[t] && ctx.CLON_INFO[t].nombre) return ctx.CLON_INFO[t].nombre;
  var list = ctx.msgsHist[t] || (temaActivo() === t ? ctx.msgs : []);
  if(list && list.length){
    for(var i = list.length - 1; i >= 0; i--){
      var m = list[i];
      if(!m) continue;
      var txt = (m.texto || "") + " " + (m.pregunta || "") + " " + (m.respuesta || "");
      var mat = /\b(cx|mvp)[ -]?(\d{2,6})\b/i.exec(txt);
      if(mat) return mat[1].toLowerCase() + mat[2];
    }
  }
  return null;
}
function visibleTab(t){
  var n = normTema(t);
  if(ETIQUETA[t]) return ETIQUETA[t];
  if(ctx.CLON_VIS[n]) return ctx.CLON_VIS[n];
  if(ctx.CLON_INFO && ctx.CLON_INFO[n] && ctx.CLON_INFO[n].nombre){
    var b = ctx.CLON_INFO[n].base || baseTema(n);
    var ini = (b === "awtomic" ? "a" : ((ctx.CLON_VIS && ctx.CLON_VIS[b]) || b || "?").charAt(0));
    ctx.CLON_VIS[n] = ini + "/" + ctx.CLON_INFO[n].nombre;
    return ctx.CLON_VIS[n];
  }
  if(CLON_VIS_DEFAULT && CLON_VIS_DEFAULT[n]) return CLON_VIS_DEFAULT[n];
  var m = RE_CLON.exec(n);
  if(m){
    if(m[1] === "awtomic" || baseTema(n) === "awtomic"){
      var tk = ticketDeTema(n);
      if(tk){
        ctx.CLON_VIS[n] = "a/" + tk;
        return ctx.CLON_VIS[n];
      }
    }
    return (ETIQUETA[m[1]] || ctx.CLON_VIS[m[1]] || m[1]) + " " + parseInt(m[2], 10);
  }
  return t;
}
var layoutTs = _estadoBase.layoutTs;
var layoutBaseTs = _estadoBase.layoutBaseTs;
var tabsAbiertas = _estadoBase.tabsAbiertas, tabsCerradas = _estadoBase.tabsCerradas;
var tabsLecturaEnVuelo = null;
var shaTabs = null;
var etagTabs = null, tabsUlt = 0;
var tabsSync = true;
var aplicando = false;
var layoutFirma = null;
var tabsPendiente = null, tabsPub = 0;
var TABS_ARCHIVO = E.TABS_ARCHIVO;
var TABS_DEBOUNCE = E.TABS_DEBOUNCE, TABS_MINIMO = E.TABS_MINIMO;
var BORRA_DEBOUNCE = E.BORRA_DEBOUNCE;
var BORRA_TOPE = E.BORRA_TOPE;
var BORRA_VIDA = E.BORRA_VIDA;
var vistas = _estadoBase.vistas;
var avLeidos = _estadoBase.avLeidos;
var llegadas = _estadoBase.llegadas;
var LLEG_TOPE = E.LLEG_TOPE, LLEG_FRESCA = E.LLEG_FRESCA;
var AVL_TOPE = E.AVL_TOPE;
var split = _estadoBase.split;
var SPLIT_MIN = E.SPLIT_MIN;
var VISTA_DEBOUNCE = E.VISTA_DEBOUNCE;
var VISTA_VIDA = E.VISTA_VIDA;

// 7353: helpers de dispositivo/modo y marcas [enviado]/[desde] en web/modulos/utils.js
function navCorto(){ return U.navCorto(); }
var DISPOSITIVOS = U.DISPOSITIVOS;
function dispActual(ua, toques, lado){ return U.dispActual(ua, toques, lado); }
function dispDe(d){ return U.dispDe(d); }
var MODOS = U.MODOS;
function modoActual(standalone, nav){ return U.modoActual(standalone === undefined ? esStandalone() : standalone, nav); }
function modoDe(d){ return U.modoDe(d); }
function desdeActual(){
  return {tipo: esTactil() ? "celu" : "compu", id: DISPOSITIVO, nav: navCorto(), disp: dispActual(), modo: modoActual()};
}
function marcaDesde(){
  var d = desdeActual();
  return "[desde: " + d.tipo + " " + d.id + " " + d.nav + " " + d.disp + " " + d.modo + "]";
}
function marcaEnviado(ts){ return U.marcaEnviado(ts); }
var RE_ENVIADO = U.RE_ENVIADO;
var ADELANTO_ENVIO_MAX_MS = U.ADELANTO_ENVIO_MAX_MS;
var DESFASE_ENVIO_MAX_MS = U.DESFASE_ENVIO_MAX_MS;
function enviadoValido(enviadoMs, refMs){ return U.enviadoValido(enviadoMs, refMs); }
function sacarEnviado(t){ return U.sacarEnviado(t); }
var RE_DESDE = U.RE_DESDE;
function sacarDesde(t){ return U.sacarDesde(t); }

function sanearLayout(L){ return _temasMod.sanearLayout(L); }
function layoutActual(){ return {tabs: ctx.tabs, activo: ctx.activo}; }
function firmaLayout(L){ return E.firmaLayout(L); }
function marcarTabAbierta(tema, ts){
  tema = tema === AUTO ? AUTO : normTema(tema);
  if(!tema) return;
  var t = +ts || Math.max(Date.now(), layoutTs + 1);
  tabsAbiertas[tema] = Math.max(t, +tabsAbiertas[tema] || 0);
  delete tabsCerradas[tema];
}
function marcarTabCerrada(tema, ts){
  tema = tema === AUTO ? AUTO : normTema(tema);
  if(!tema) return;
  var t = +ts || Math.max(Date.now(), layoutTs + 1);
  tabsCerradas[tema] = Math.max(t, +tabsCerradas[tema] || 0);
  delete tabsAbiertas[tema];
}
function recibirAbiertasCerradas(remAb, remCe){
  var ab = remAb && typeof remAb === "object" ? remAb : {};
  var ce = remCe && typeof remCe === "object" ? remCe : {};
  Object.keys(ab).forEach(function(k){
    var tk = k === AUTO ? AUTO : normTema(k), v = +ab[k] || 0;
    if(tk && v > (+tabsAbiertas[tk] || 0)) tabsAbiertas[tk] = v;
  });
  Object.keys(ce).forEach(function(k){
    var tk = k === AUTO ? AUTO : normTema(k), v = +ce[k] || 0;
    if(tk && v > (+tabsCerradas[tk] || 0)) tabsCerradas[tk] = v;
  });
  Object.keys(tabsAbiertas).forEach(function(k){
    if((+tabsCerradas[k] || 0) > (+tabsAbiertas[k] || 0)) delete tabsAbiertas[k];
    else delete tabsCerradas[k];
  });
}
function abiertasLimpias(){
  var o = {};
  Object.keys(tabsAbiertas).forEach(function(k){
    if(ctx.tabs.indexOf(k) >= 0 && (+tabsAbiertas[k] || 0) > 0) o[k] = +tabsAbiertas[k];
  });
  return Object.keys(o).length ? o : null;
}
function cerradasLimpias(){
  var o = {}, ahora = Date.now();
  Object.keys(tabsCerradas).forEach(function(k){
    var v = +tabsCerradas[k] || 0;
    if(v > 0 && ctx.tabs.indexOf(k) < 0 && ahora - v < BORRA_VIDA) o[k] = v;
  });
  return Object.keys(o).length ? o : null;
}
// 6451 {persistencia-raiz-pestanas-celu}: deduce y reconstruye en la barra todas las pestañas de temas y tickets
// que tengan tareas activas o en curso, vuelos activos o subpestañas de ticket abiertas.
function temaDeOrdenEnCurso(f){
  if(!f) return null;
  var estado = String(f.estado || (f.marca === ">" ? "corriendo" : "cola")).toLowerCase();
  var slug = String(f.slug || f.nombre || "").trim();
  var txt = String(f.completo || f.texto || "");
  var todo = slug + " " + txt;
  if(/\[madrugada\b/i.test(todo)) return null;
  if(/\[a las\s+\d/i.test(todo) && estado !== "corriendo" && estado !== "corre") return null;
  var mp = /\[pestana\s+([\w\/#~-]+)\]/i.exec(todo);
  var pExp = (mp && mp[1]) ? normTema(mp[1].replace(/~/g, "#")) : (f.pestana ? normTema(String(f.pestana).replace(/~/g, "#")) : null);
  if(pExp && pExp !== AUTO && esTema(pExp)) return pExp;
  var tks = typeof ticketsEnTexto === "function" ? ticketsEnTexto(todo) : [];
  if(tks.length){
    var mapaTk = {};
    if(typeof ctx.CLON_INFO !== "undefined" && ctx.CLON_INFO){
      Object.keys(ctx.CLON_INFO).forEach(function(k){
        var inf = ctx.CLON_INFO[k];
        if(inf && !inf.archivado && inf.nombre){
          var tn = ticketNorm(inf.nombre);
          if(tn) mapaTk[tn] = normTema(k);
        }
      });
    }
    if(typeof ctx.CLON_VIS !== "undefined" && ctx.CLON_VIS){
      Object.keys(ctx.CLON_VIS).forEach(function(k){
        var v = String(ctx.CLON_VIS[k] || "").split("/").pop();
        var tn = ticketNorm(v);
        if(tn && !mapaTk[tn]) mapaTk[tn] = normTema(k);
      });
    }
    for(var i = 0; i < tks.length; i++){
      if(mapaTk[tks[i]]) return mapaTk[tks[i]];
    }
  }
  if(estado !== "corriendo" && estado !== "corre" && !f.pedida_ts) return null;
  var tCand = f.tema ? normTema(f.tema) : null;
  if(!tCand){
    var mt = /(?:^|\s)tema\s+([\w\/#~-]+)\s*:/i.exec(todo);
    if(mt && mt[1]) tCand = normTema(mt[1].replace(/~/g, "#"));
  }
  if(tCand && tCand !== AUTO && esTema(tCand)){
    if(esClon(tCand) && ctx.CLON_INFO && ctx.CLON_INFO[tCand] && ctx.CLON_INFO[tCand].archivado) return null;
    return tCand;
  }
  return null;
}
function pestanasEnCurso(){
  var out = [];
  function sumar(t){
    t = normTema(t);
    if(!t || t === AUTO || !esTema(t) || out.indexOf(t) >= 0) return;
    if(esClon(t) && ctx.CLON_INFO && ctx.CLON_INFO[t] && ctx.CLON_INFO[t].archivado) return;
    out.push(t);
  }
  var ag = (typeof ctx.widDatos !== "undefined" && ctx.widDatos && (ctx.widDatos.agente || ctx.widDatos.agent)) || null;
  if(ag){
    var corr = ag.corriendo || [];
    for(var i = 0; i < corr.length; i++){
      var c = corr[i];
      var tc = temaDeOrdenEnCurso(c ? {estado: "corriendo", slug: c.slug, nombre: c.nombre,
                                       completo: c.completo, texto: c.texto,
                                       pestana: c.pestana, tema: c.tema} : null);
      if(tc) sumar(tc);
    }
    var tab = ag.tabla || [];
    for(var j = 0; j < tab.length; j++){
      var f = tab[j];
      if(!f || (f.estado !== "corriendo" && f.estado !== "corre" && f.estado !== "cola")) continue;
      var tf = temaDeOrdenEnCurso(f);
      if(tf) sumar(tf);
    }
  }
  if(typeof _ctx.vuelos !== "undefined" && _ctx.vuelos){
    var ahora = Date.now();
    Object.keys(_ctx.vuelos).forEach(function(k){
      var v = _ctx.vuelos[k];
      if(v && v.tema && !v.listo && (v.activoReal || !v.t || ahora - (v.ultAct || v.t) <= (typeof _ctx.VUELO_MAX_MS !== "undefined" ? _ctx.VUELO_MAX_MS : 1800000))){
        sumar(v.tema);
      }
    });
  }
  if(typeof ctx.CLON_INFO !== "undefined" && ctx.CLON_INFO && Array.isArray(ctx.CLONES)){
    ctx.CLONES.forEach(function(c){
      var id = normTema(c && c.id ? c.id : c);
      var inf = ctx.CLON_INFO[id];
      if(id && esSubTicket(id) && inf && !inf.archivado && inf.nombre) sumar(id);
    });
  }
  return out;
}
function asegurarPestanasEnCurso(sinPublicar){
  var enC = pestanasEnCurso();
  if(!enC.length) return false;
  var agregadas = false;
  enC.forEach(function(t){
    if(ctx.tabs.indexOf(t) >= 0) return;
    if((+tabsCerradas[t] || 0) > (+tabsAbiertas[t] || 0)) return;
    var idx = ctx.tabs.length && ctx.tabs[ctx.tabs.length - 1] === AUTO ? ctx.tabs.length - 1 : ctx.tabs.length;
    ctx.tabs.splice(idx, 0, t);
    marcarTabAbierta(t, layoutTs || Date.now());
    agregadas = true;
  });
  if(!agregadas) return false;
  var prevAplicando = aplicando;
  if(sinPublicar) aplicando = true;
  try{ pintarTabs(); }finally{ aplicando = prevAplicando; }
  guardarCache();
  if(!sinPublicar && tabsListo) publicarTabs();
  return true;
}
var _streamBus = E.crearBusStream();
var streamListeners = _streamBus.listeners;
function notificarStream(evento, detalle){ _streamBus.notificar(evento, detalle); }
function suscribirStream(fn){ return _streamBus.suscribir(fn); }
// pinta un layout (venga del cache o del buzon) sin dispararme una publicacion de vuelta
function aplicarLayout(L, ts){
  var s = sanearLayout(L);
  if(!s) return false;
  var igual = firmaLayout(s) === firmaLayout(layoutActual());
  ctx.tabs = s.tabs; ctx.activo = s.activo;
  layoutTs = ts || Date.now();
  aplicando = true;
  try{ pintarTabs(); if(!igual){ render(); irDonde(true); } }finally{ aplicando = false; }
  guardarCache();
  notificarStream("tab");
  return !igual;
}
function guardarCache(){
  layoutFirma = firmaLayout(layoutActual());
  try{
    localStorage.setItem("agente_tabs", JSON.stringify(
      {tabs: ctx.tabs, activo: ctx.activo, ts: layoutTs, visto_ts: layoutBaseTs, origen: DISPOSITIVO,
       abiertas: abiertasLimpias(), cerradas: cerradasLimpias(),
       borradores: borradoresLimpios(), vistas: vistasLimpias(), split: splitLimpio(),
       wsets: wsetsLimpias(), orden_widgets: ordenLimpio(), avisos_leidos: leidosLimpios(),
       llegadas: llegadasLimpias(), opciones_cajas: typeof opcRemotasLimpias === "function" ? opcRemotasLimpias() : null}));
  }catch(x){}
}
// 2149 {pestana} (facundo, 2026-09-23: "escribo y no veo lo que escribo y en un segundo actualiza"): tipear no
// puede bajar el cache entero a disco por tecla (un `JSON.stringify` de pestañas, borradores, vistas, widgets y
// llegadas, mas un `localStorage.setItem` sincronico). el estado en MEMORIA se actualiza al instante -asi un
// `tabs.json` viejo nunca le gana a lo que se esta escribiendo-; el que baja a disco espera 300 ms de silencio.
// lo que no es tipeo (abrir una pestaña, una vista, un widget) sigue guardando en el acto.
var cacheTimer = null;
function guardarCachePronto(ms){
  if(cacheTimer){ clearTimeout(cacheTimer); cacheTimer = null; }
  if(!ms){ guardarCache(); return; }
  cacheTimer = setTimeout(function(){ cacheTimer = null; guardarCache(); }, ms);
}
function guardarCacheYa(){ if(cacheTimer) guardarCachePronto(0); }
// cambio local: sube el reloj, guarda el cache y encola la publicacion. si el layout quedo igual
// (el pintado de siempre, un foco que ya estaba) no toca el `ts`: si no, abrir la pagina se llevaria
// por delante lo que dejo el otro dispositivo.
function guardarLayout(){
  if(aplicando || firmaLayout(layoutActual()) === layoutFirma){ guardarCache(); return; }
  layoutTs = Math.max(Date.now(), layoutTs + 1);
  guardarCache();
  publicarTabs();
}
function restaurarCacheInicial(){                                   // cache: pinta al instante, antes de hablar con github
  try{
    var L = JSON.parse(localStorage.getItem("agente_tabs") || "null");
    var s = L && sanearLayout(L);
    if(s){ ctx.tabs = s.tabs; ctx.activo = s.activo; layoutTs = L.ts || 0; layoutBaseTs = +L.visto_ts || 0; }
    if(L && (L.abiertas || L.cerradas)) recibirAbiertasCerradas(L.abiertas, L.cerradas);
    if(L && L.borradores) recibirBorradores(L.borradores);
    if(L && L.vistas) recibirVistas(L.vistas);
    // 1770: la posicion exacta guardada al recargar manda sobre una vista mas vieja del buzon
    ctx.posLocal = leerPosicion();
    if(ctx.posLocal){ var pv = {}; pv[ctx.posLocal.tema] = {ancla: ctx.posLocal.ancla, abajo: !!ctx.posLocal.abajo, ts: +ctx.posLocal.ts || 0}; recibirVistas(pv); }
    // 1805: el ancla de ESTA ventana (sessionStorage) es la mas precisa: trae el delta en px
    var ssTodas = anclasSS();
    Object.keys(ssTodas).forEach(function(t){
      var a = ssTodas[t];
      if(!a || !(a.abajo || a.id)) return;
      var pa = {}; pa[t] = {ancla: a.abajo ? null : a.id, abajo: !!a.abajo, ts: +a.ts || 0};
      recibirVistas(pa);
      if(vistas[t] && !a.abajo && String(vistas[t].ancla || "") === String(a.id || "")) vistas[t].delta = +a.delta || 0;
    });
    if(L && L.split) recibirSplit(L.split);
    if(L && L.wsets) recibirWsets(L.wsets);
    if(L && L.orden_widgets) recibirOrden(L.orden_widgets);
    if(L && L.avisos_leidos) recibirLeidos(L.avisos_leidos);
    if(L && L.llegadas) recibirLlegadas(L.llegadas);
    if(L && L.opciones_cajas && typeof recibirOpcRemotas === "function") recibirOpcRemotas(L.opciones_cajas);
  }catch(x){}
  aplicarSplit();
  layoutFirma = firmaLayout(layoutActual());
  cajaDeTema(temaActivo(), true);        // la caja arranca con lo que quedaste escribiendo
}

// --- tabs.json en el buzon: leer al abrir y en cada poll, escribir cuando cambia algo ---
var tabsListo = false;    // hasta la primera lectura no publico (si no, cada carga pisa el remoto)
function b64aTexto(b64){ return U.b64aTexto(b64); }
function textoAb64(t){ return U.textoAb64(t); }
function sinSync(motivo){
  if(!tabsSync) return;
  tabsSync = false;
  sistema("las pestañas quedan solo en este dispositivo: no puedo escribir " + TABS_ARCHIVO +
          " en el buzón (" + motivo + "). el token necesita permiso `Contents: read and write`.", "error");
}
var tabsReqSeq = 0;       // 6956: descartar respuestas atrasadas fuera de orden de tabs.json
function cargarTabs(){
  if(!ctx.token) return Promise.resolve();
  tabsUlt = Date.now();
  var reqSeq = ++tabsReqSeq;
  var p = api("GET", "/repos/" + REPO + "/contents/" + TABS_ARCHIVO, null, etagTabs).then(function(r){
    if(reqSeq !== tabsReqSeq) return;
    tabsListo = true;
    if(r.status === 304){ asegurarPestanasEnCurso(true); return; }
    etagTabs = r.etag;
    var j = r.json || {};
    if(j.sha) shaTabs = j.sha;
    var L = null;
    try{ L = JSON.parse(b64aTexto(j.content || "")); }catch(x){}
    if(L) recibirTabs(L);
  }).catch(function(e){
    if(reqSeq !== tabsReqSeq) return;
    var m = (e && e.message) || "";
    if(/http 404/.test(m)){                                        // todavia no existe: lo creo yo
      tabsListo = true; shaTabs = null; publicarTabs(true); return;
    }
    if(m === "401" || m === "freno") return;
    throw e;
  });
  tabsLecturaEnVuelo = p.then(function(){ tabsLecturaEnVuelo = null; }, function(e){ tabsLecturaEnVuelo = null; throw e; });
  return tabsLecturaEnVuelo;
}
// llego un layout del buzon: gana el `ts` mas nuevo. si el mio es mas nuevo y lo escribio otro
// dispositivo, fusiono las pestañas abiertas que no vi antes y publico el resultado. devuelve "remoto" | "mio" | "igual".
function recibirTabs(L, desdePut){
  var ts = +L.ts || 0;
  recibirAbiertasCerradas(L.abiertas, L.cerradas);
  // los borradores no se resuelven por el `ts` del layout: uno por uno, el mas nuevo de cada tema
  var borr = recibirBorradores(L.borradores);
  // idem el scroll: donde quedaste leyendo cada pestaña se resuelve por tema, no por layout
  var vis = recibirVistas(L.vistas);
  // idem el ancho de los paneles: por su propio `ts`, no por el del layout
  var sp = recibirSplit(L.split);
  // idem las settings de cada widget: una por una, gana el `ts` de esa caja
  var ws = recibirWsets(L.wsets);
  // idem el orden de los widgets: por su propio `ts`
  var orw = recibirOrden(L.orden_widgets);
  // las notificaciones leidas se suman: si el otro tiene alguna que yo no, se la agrego; si yo tengo de mas, publico
  var avl = recibirLeidos(L.avisos_leidos);
  // 1553: la hora en que llego cada respuesta: se suman y gana la mas temprana
  var lle = recibirLlegadas(L.llegadas);
  // 4134 {sincronizar-cajas-web}: las cajas tocadas viajan en tabs.json para reflejarse al instante entre celu y mac
  var opcR = typeof recibirOpcRemotas === "function" ? recibirOpcRemotas(L.opciones_cajas) : false;
  // la ultima vez que facundo miro el board (el daemon lo usa para poner el badge en 0): gana el mayor
  if(+L.push_leido > ctx.pushLeido) ctx.pushLeido = +L.push_leido;
  var basePrev = layoutBaseTs;
  if(ts > layoutTs){
    var sRem = sanearLayout(L);
    if(sRem && basePrev > 0 && L.origen && L.origen !== DISPOSITIVO){
      ctx.tabs.forEach(function(t){
        var tAb = +tabsAbiertas[t] || 0;
        var rCe = (L.cerradas && +L.cerradas[t]) || 0;
        if(sRem.tabs.indexOf(t) < 0 && tAb > basePrev && tAb > rCe){
          var idx = sRem.tabs.length && sRem.tabs[sRem.tabs.length - 1] === AUTO ? sRem.tabs.length - 1 : sRem.tabs.length;
          sRem.tabs.splice(idx, 0, t);
        }
      });
      L = {tabs: sRem.tabs, activo: sRem.activo};
    }
    layoutBaseTs = Math.max(layoutBaseTs, ts);
    aplicarLayout(L, ts);
    asegurarPestanasEnCurso(true);
    return "remoto";
  }
  if(layoutTs > ts && L.origen !== DISPOSITIVO){
    var sOtro = sanearLayout(L);
    if(sOtro && ((basePrev > 0 && ts > basePrev) || L.abiertas)){
      var abRem = (L.abiertas && typeof L.abiertas === "object") ? L.abiertas : {};
      var sumadas = false;
      sOtro.tabs.forEach(function(t){
        if(ctx.tabs.indexOf(t) >= 0) return;
        var tAp = +abRem[t] || (basePrev > 0 && ts > basePrev ? ts : 0);
        if(!tAp) return;
        if((+tabsCerradas[t] || 0) > tAp) return;
        var idx = ctx.tabs.length && ctx.tabs[ctx.tabs.length - 1] === AUTO ? ctx.tabs.length - 1 : ctx.tabs.length;
        ctx.tabs.splice(idx, 0, t);
        sumadas = true;
      });
      if(sumadas){
        aplicando = true;
        try{ pintarTabs(); }finally{ aplicando = false; }
        guardarCache();
      }
    }
    layoutBaseTs = Math.max(layoutBaseTs, ts);
    asegurarPestanasEnCurso(true);
    if(!desdePut) publicarTabs(true);
    return "mio";
  }
  layoutBaseTs = Math.max(layoutBaseTs, ts);
  asegurarPestanasEnCurso(true);
  // si este layout vino como eco del propio PUT a la lan (`desdePut`), no volver a publicar en bucle
  if(!desdePut && (borr || vis || sp || ws || orw || avl === "mio" || lle === "mio" || opcR === "mio")) publicarTabs();   // mezcle los dos lados: que el otro vea el resultado
  return "igual";
}
// agrupa los cambios seguidos (abrir una pestaña, cambiar de pestaña, mover el separador) en una
// sola escritura. con el endpoint directo (`lan.base`) no espera los 8 s del buzon de github.
function publicarTabs(ya, debounce){
  if(!ctx.token || !tabsSync || !tabsListo) return;
  if(tabsPendiente) clearTimeout(tabsPendiente);
  var minIntervalo = ctx.lan.base ? (ya ? 0 : 150) : TABS_MINIMO;
  var espera = Math.max(ya ? 0 : (debounce || (ctx.lan.base ? 150 : TABS_DEBOUNCE)), minIntervalo - (Date.now() - tabsPub));
  tabsPendiente = setTimeout(function(){
    tabsPendiente = null;
    if(tabsLecturaEnVuelo){
      tabsLecturaEnVuelo.then(function(){ ponerTabs(false); }, function(){ ponerTabs(false); });
      return;
    }
    ponerTabs(false);
  }, espera);
}
function ponerTabs(reintento){
  if(!ctx.token || !tabsSync) return Promise.resolve();
  var usaLan = !!(ctx.lan.base && !reintento);
  // solo el PUT directo a github respeta frenoHasta; con el freno activo esperar hasta que venza (sin girar cada 150ms)
  if(!usaLan && Date.now() < ctx.frenoHasta){
    publicarTabs(false, Math.max(1000, ctx.frenoHasta - Date.now() + 500));
    return Promise.resolve();
  }
  tabsPub = Date.now();
  var L = layoutActual();
  L.v = 1; L.ts = layoutTs; L.visto_ts = layoutBaseTs || layoutTs; L.origen = DISPOSITIVO;
  var abL = abiertasLimpias(), ceL = cerradasLimpias();
  if(abL) L.abiertas = abL;
  if(ceL) L.cerradas = ceL;
  L.borradores = borradoresLimpios();
  L.vistas = vistasLimpias();
  L.split = splitLimpio();
  L.wsets = wsetsLimpias();
  L.orden_widgets = ordenLimpio();
  L.avisos_leidos = leidosLimpios();
  L.llegadas = llegadasLimpias();
  var opcL = typeof opcRemotasLimpias === "function" ? opcRemotasLimpias() : null;
  if(opcL) L.opciones_cajas = opcL;
  if(ctx.pushLeido) L.push_leido = ctx.pushLeido;
  var cuerpo = {message: "tabs " + DISPOSITIVO, content: textoAb64(JSON.stringify(L))};
  if(shaTabs) cuerpo.sha = shaTabs;
  // con el endpoint del server vivo, las pestañas se guardan ahi (anda sin github; el daemon las sube despues).
  // si el endpoint no contesta, el PUT de siempre al buzon.
  var ruta = "/repos/" + REPO + "/contents/" + TABS_ARCHIVO;
  if(usaLan){
    return lanFetch(ctx.lan.base + ruta, {method: "PUT", cache: "no-store", keepalive: true,
      headers: {"authorization": "Bearer " + ctx.token, "content-type": "application/json"},
      body: JSON.stringify(cuerpo)
    }).then(function(r){
      if(!r.ok) throw new Error("http " + r.status);
      return r.json().then(function(j){
        shaTabs = ((j || {}).content || {}).sha || null;
        etagTabs = null;
        if(j && j.layout && Array.isArray(j.layout.tabs)) recibirTabs(j.layout, true);
      });
    }).catch(function(){ return ponerTabs(true); });
  }
  if(shaTabs && /^lan-/.test(shaTabs)){ delete cuerpo.sha; }
  // 2026-12-21: serializar el PUT por `ghEscribir` (evita colisiones 409 con subidas de fotos/votos al mismo branch)
  var hacerPut = function(){ return fetch(API + ruta, {
    method: "PUT", cache: "no-store", keepalive: true,   // que sobreviva al cierre de la pagina
    headers: {"authorization": "Bearer " + ctx.token, "accept": "application/vnd.github+json",
              "content-type": "application/json"},
    body: JSON.stringify(cuerpo)
  }); };
  return (ctx.ghEscribir ? ctx.ghEscribir(hacerPut) : hacerPut()).then(function(r){
    if(r.ok) return r.json().then(function(j){
      shaTabs = ((j || {}).content || {}).sha || null;
      etagTabs = null;                                   // la proxima lectura trae el archivo nuevo
    });
    if((r.status === 409 || r.status === 422) && !reintento){   // otro dispositivo escribio primero
      var antes = firmaLayout(layoutActual());
      shaTabs = null; etagTabs = null;
      return cargarTabs().then(function(){
        if(firmaLayout(layoutActual()) === antes) return ponerTabs(true);   // si gane yo, reintento
      });
    }
    if(r.status === 403 || r.status === 404 || r.status === 429) return r.json().catch(function(){ return {}; })
      .then(function(j){
        var msg = (j && j.message) || ("http " + r.status);
        var lim = limiteGithub(r.status, r.headers, msg);
        if(lim){ frenar(lim.seg + 5, r.status + " " + (lim.secundario ? "límite secundario" : "sin cuota") + " al guardar las pestañas", false, !lim.secundario); return; }   // no es permiso
        sinSync(msg);
      });
  }).catch(function(){});                                 // sin red: queda el cache y se reintenta solo
}
function temaActivo(){ return ctx.activo; }
// `auto` junta lo que no tiene pestaña propia: nada desaparece cuando el daemon clasifica a un tema
// que facundo no abrio.
// la general junta lo que mando ella (sin prefijo) y lo que no tiene pestaña propia.
// cada pestaña —incluidos motores (`awtomic/qa`) y clones (`awtomic#N`)— esta estrictamente aislada:
// un mensaje de `awtomic/qa` vive SOLO en `awtomic/qa` y nunca cae en `awtomic`.
function deEstaTab(tm, tab){
  var nTm = typeof normTema === "function" ? normTema(tm) : tm;
  var nTab = typeof normTema === "function" ? normTema(tab) : tab;
  if(typeof esDirectTab === "function" && (esDirectTab(nTm) || esDirectTab(nTab))) return nTm === nTab;
  if(nTab === AUTO) return nTm === AUTO || ctx.tabs.indexOf(nTm) < 0;
  return nTm === nTab;
}

// ---------- barra ----------
function btnBarra(texto, accion){
  var b = document.createElement("button");
  b.type = "button"; b.className = "barrabtn"; b.textContent = texto; b.dataset.accion = accion;
  return b;
}
// 2073 {pestana}: la pestaña con un mensaje de una tarea sin contestar va cyan (clase `espera`) hasta que
// facundo contesta AHI. la verdad la tiene el server: `espera: true` en la entrada de ese tema de
// `chat/index.json` (`recetas/pestana_espera.py`), asi que sobrevive a recargar y la ven todos los
// dispositivos. `esperaApagar` es solo el adelanto local al mandar: el server la apaga de verdad al recibir.
function esperaTab(t){
  t = normTema(t);
  return !!(_ctx.chatIndex && _ctx.chatIndex[t] && _ctx.chatIndex[t].espera);
}
function esperaTabs(){
  return Object.keys(_ctx.chatIndex || {}).filter(function(t){ return !!_ctx.chatIndex[t].espera; }).sort();
}
function esperaApagar(tema){
  var t = normTema(tema);
  if(!(_ctx.chatIndex && _ctx.chatIndex[t] && _ctx.chatIndex[t].espera)) return false;
  delete _ctx.chatIndex[t].espera;
  pintarTabs();
  return true;
}
function pintarTabsDom(){
  var barra = $("tabs");
  if(!barra) return;
  // 2299 {ordentabs}: mientras se arrastra una pestaña no se le puede sacar el nodo de abajo del dedo
  // (un poll del buzon repinta la barra cuando quiere). el repintado queda anotado y sale al soltar.
  if(arrT){ arrT.repintar = true; return; }
  // 2300 {visible}: lo mismo con el input del nombre: un poll del buzon no le saca el teclado a facundo
  var _te = clonesMod ? clonesMod.tabEdit() : null;
  if(_te && document.activeElement === _te.input) return;
  var tAct = temaActivo();
  // 6965 {acelerar-chat-y-tablero}: al cambiar de pestaña sin cambios en la lista/nombres/esperas,
  // actualizar `.activo` en el lugar evita destruir y recrear toda la barra en cada toque.
  var sigTabs = ctx.tabs.map(function(t){
    return t + "\x01" + visibleTab(t) + "\x01" + (esperaTab(t) ? 1 : 0) + "\x01" +
           (clonable(t) && padreTema(t) === t && !esClon(t) ? 1 : 0) + "\x01" + (esModo(t) ? 1 : 0);
  }).join("\x02");
  var botonesEx = (barra.__tabsSig === sigTabs && !barra.querySelector(".tabnom")) ? barra.querySelectorAll("button.tab[data-tema]") : null;
  var mismoOrden = !!(botonesEx && botonesEx.length === ctx.tabs.length);
  if(mismoOrden){
    for(var oi = 0; oi < ctx.tabs.length; oi++){
      if(botonesEx[oi].dataset.tema !== ctx.tabs[oi]){ mismoOrden = false; break; }
    }
  }
  if(mismoOrden){
    for(var bi = 0; bi < botonesEx.length; bi++){
      var tb = botonesEx[bi];
      var esAct = tb.dataset.tema === tAct;
      if(tb.classList.contains("activo") !== esAct) tb.classList.toggle("activo", esAct);
    }
  } else {
    barra.__tabsSig = sigTabs;
    barra.innerHTML = "";
    var fragTabs = document.createDocumentFragment();
    ctx.tabs.forEach(function(t){
      var b = document.createElement("button");
      b.type = "button";
      b.className = "tab" + (t === tAct ? " activo" : "") + (esperaTab(t) ? " espera" : "");
      b.dataset.tema = t;
      b.textContent = visibleTab(t);        // 2300 {visible}: el visible del clon, nunca el id crudo
      // punto 4 (facundo): todas las pestañas deben siempre mostrar x , y las principales el +
      if(clonable(t) && padreTema(t) === t && !esClon(t)){
        var mas = document.createElement("span");
        mas.className = "mas"; mas.textContent = "+"; mas.dataset.clonar = t;
        mas.title = normTema(t) === TEMA_TICKET ? "pestaña de un ticket (cx5129, mvp6484)"
                                                : "otra pestaña de " + t;
        b.appendChild(mas);
      }
      if(!esModo(t)){
        var x = document.createElement("span");
        x.className = "x"; x.textContent = "×"; x.dataset.cerrar = t;
        b.appendChild(x);
      }
      fragTabs.appendChild(b);
    });
    // 6167 {centrado-pestanas}: el `+` principal lleva el mismo `span.mas` que el de cada pestaña, asi el css lo
    // dibuja y lo centra igual (a media altura de las minusculas) y no queda mas abajo que los otros
    var nueva = btnBarra("", "nueva_tab");
    var masNueva = document.createElement("span");
    masNueva.className = "mas"; masNueva.textContent = "+";
    nueva.appendChild(masNueva);
    fragTabs.appendChild(nueva);
    var r = document.createElement("span"); r.className = "relleno";
    fragTabs.appendChild(r);
    barra.appendChild(fragTabs);
  }
  return tAct;
}
// scroll automatico con scrollIntoView a la pestana activa (3561 {pestanas-mobile-scroll})
function scrollTabActiva(suave){
  try{
    var barra = $("tabs");
    if(!barra) return;
    var el = barra.querySelector(".tab.activo");
    if(!el) return;
    if(typeof el.scrollIntoView === "function"){
      try{
        el.scrollIntoView({behavior: suave ? "smooth" : "auto", block: "nearest", inline: "nearest"});
      }catch(_){
        el.scrollIntoView();
      }
    }
  }catch(_){}
}

// 3333 {selector}: motor, modelo y effort por pestaña respaldados por el server (pestana_motor.py)
var cfgMotor = null;

function cargarCfgMotor(){
  return crudo("pestanas-motor.json").then(function(r){
    if(r && r.json){
      cfgMotor = r.json;
      if($("tab-motor-fila")) pintarFilaMotor();
    }
    return cfgMotor;
  }).catch(function(){ return null; });
}

function _rolesSemanticosAgy(){
  return (cfgMotor && Array.isArray(cfgMotor.roles_semanticos) && cfgMotor.roles_semanticos.length)
    ? cfgMotor.roles_semanticos.slice()
    : ["fast", "mid", "pro"];
}
function _modeloVivoDeRol(rol){
  var r = String(rol || "").trim().toLowerCase();
  var mapa = cfgMotor && cfgMotor.roles_agy;
  if(mapa && mapa[r]){
    return (typeof mapa[r] === "string") ? mapa[r] : (mapa[r].modelo || "");
  }
  return "";
}

function filaDeTab(tAct){
  if(!tAct) return null;
  var act = (typeof normTema === "function" ? normTema(tAct) : tAct).toLowerCase();
  var base = act.split(/[#/]/)[0].toLowerCase();
  var _modelosAgyVivos = (cfgMotor && cfgMotor.modelos_agy)
    ? (Array.isArray(cfgMotor.modelos_agy) ? cfgMotor.modelos_agy.slice() : Object.keys(cfgMotor.modelos_agy))
    : [];
  var _perfilSos = (cfgMotor && cfgMotor.perfiles && (cfgMotor.perfiles.direct || cfgMotor.perfiles.sos)) || {};
  var _perfilChat = (cfgMotor && cfgMotor.perfiles && cfgMotor.perfiles.chat) || {};
  var _modSosDef = _perfilSos.modelo || _modeloVivoDeRol("pro") || _modelosAgyVivos[0] || "pro";
  var _effSosDef = _perfilSos.effort || "xhigh";
  var _effChatDef = _perfilChat.effort || "low";

  if(esDirectTab(act)){
    if(cfgMotor && cfgMotor.filas){
      if(cfgMotor.filas[act]) return cfgMotor.filas[act];
      if(cfgMotor.filas["direct"]) return cfgMotor.filas["direct"];
      if(cfgMotor.filas["flos/sos"]) return cfgMotor.filas["flos/sos"];
    }
    return {
      modelos: (_modelosAgyVivos.length ? _modelosAgyVivos : ["pro", "mid", "fast"]).concat(["opus", "sonnet", "claude", "cadena"]),
      modelo_default: _modSosDef,
      efforts: ["xhigh", "high", "medium", "low"],
      effort_default: _effSosDef
    };
  }
  if(cfgMotor && cfgMotor.filas){
    if(cfgMotor.filas[act]) return cfgMotor.filas[act];
    if(cfgMotor.filas[base]) return cfgMotor.filas[base];
  }
  var agyFallback = _modelosAgyVivos.length ? _modelosAgyVivos : _rolesSemanticosAgy();
  return {
    modelos: ["cadena"].concat(agyFallback).concat(["sonnet", "opus", "claude"]),
    modelo_default: "cadena",
    efforts: ["ultracode", "max", "xhigh", "high", "medium", "low"],
    effort_default: _effChatDef
  };
}

function elegidoDeTab(tAct){
  if(!tAct) return null;
  var act = (typeof normTema === "function" ? normTema(tAct) : tAct).toLowerCase();
  var base = act.split(/[#/]/)[0];
  if(esDirectTab(act)){
    if(cfgMotor && cfgMotor.elegidos){
      if(cfgMotor.elegidos[act]) return cfgMotor.elegidos[act];
      if(act === "direct" && cfgMotor.elegidos["flos/sos"]) return cfgMotor.elegidos["flos/sos"];
    }
    if(cfgMotor && cfgMotor.resueltos){
      if(cfgMotor.resueltos[act]) return cfgMotor.resueltos[act];
      if(act === "direct" && cfgMotor.resueltos["flos/sos"]) return cfgMotor.resueltos["flos/sos"];
    }
    var pSos = (cfgMotor && cfgMotor.perfiles && (cfgMotor.perfiles.direct || cfgMotor.perfiles.sos)) || {};
    return {motor: pSos.motor || "agy", modelo: pSos.modelo || _modeloVivoDeRol("pro") || "pro", effort: pSos.effort || "xhigh"};
  }
  if(cfgMotor && cfgMotor.elegidos){
    if(cfgMotor.elegidos[act]) return cfgMotor.elegidos[act];
    if(cfgMotor.elegidos[base]) return cfgMotor.elegidos[base];
  }
  if(cfgMotor && cfgMotor.resueltos){
    if(cfgMotor.resueltos[act]) return cfgMotor.resueltos[act];
    if(cfgMotor.resueltos[base]) return cfgMotor.resueltos[base];
  }
  return null;
}

// 3341 {chiquita}: lo que corrio DE VERDAD en la ultima respuesta (`corrio` de la fila, lo anota el daemon al
// guardarla). sin dato no se completa con lo elegido ni con un default: eso es lo pedido, no lo corrido
function ultimoCorridoDeTab(tAct){
  if(!tAct) return null;
  var act = (typeof normTema === "function" ? normTema(tAct) : tAct).toLowerCase();
  var list = ctx.msgsHist[act] || (normTema(temaActivo()) === act ? ctx.msgs.filter(function(m){ return m && m.tema && deEstaTab(m.tema, act); }) : []);
  for(var i = (list || []).length - 1; i >= 0; i--){
    var m = list[i];
    if(m && m.clase === "agente"){
      if(m.corrio && m.corrio.modelo) return m.corrio;
      if(m.modelo){
        var mot = m.motor || (/^(gemini|agy|fast$|mid$|pro$)/i.test(m.modelo) ? "agy" : "claude");
        return {motor: mot, modelo: m.modelo, effort: m.effort || null};
      }
    }
  }
  if(cfgMotor && cfgMotor.ultimos && cfgMotor.ultimos[act]) return cfgMotor.ultimos[act];
  return null;
}

function textoCorrido(u){
  if(!u) return "";
  var vistas = [];
  [u.motor, u.modelo, u.effort].forEach(function(x){ if(x && vistas.indexOf(x) < 0) vistas.push(x); });
  return vistas.join(" \u00b7 ");
}

function refrescarUltimoCorrido(t){
  var u = $("tab-motor-fila") && $("tab-motor-fila").querySelector(".tab-motor-ultimo");
  if(!u) return;
  var act = t || temaActivo();
  if(!act) return;
  u.textContent = textoCorrido(ultimoCorridoDeTab(act));
}

function pintarFilaMotor(){
  var filaMotor = $("tab-motor-fila");
  if(!filaMotor) return;
  var tAct = temaActivo();
  if(!tAct){
    filaMotor.classList.add("oculta");
    filaMotor.style.display = "none";
    notificarStream("motor");
    return;
  }
  var actNorm = (typeof normTema === "function" ? normTema(tAct) : tAct).toLowerCase();
  var esSos = esDirectTab(actNorm);
  // 3801 {chat-cadena-fija} + 7033 {renombrar-sos-a-direct}: oculto en pestañas comunes, visible en direct y cada direct#N
  filaMotor.innerHTML = "";
  if(esSos){
    filaMotor.className = "tab-motor-fila";
    filaMotor.hidden = false;
    filaMotor.removeAttribute("hidden");
    filaMotor.style.setProperty("display", "flex", "important");
    filaMotor.removeAttribute("aria-hidden");
  } else {
    filaMotor.className = "tab-motor-fila oculta";
    filaMotor.hidden = true;
    filaMotor.style.setProperty("display", "none", "important");
    filaMotor.setAttribute("aria-hidden", "true");
  }

  var controles = document.createElement("div");
  controles.className = "tab-motor-controles";
  controles.style.setProperty("display", esSos ? "flex" : "none", "important");
  filaMotor.appendChild(controles);

  var fil = filaDeTab(tAct);
  var el = elegidoDeTab(tAct);

  // Nivel 1: Motor (3617 {opcion-cadena}: incluye 'cadena'; 6614: en flos/sos agy por defecto y cambio a claude/opus)
  var selMot = document.createElement("select");
  selMot.className = "sel-motor";
  selMot.title = "motor de " + tAct;
  var motores = esSos ? ["agy", "claude"] : ["claude", "agy", "cadena"];

  // 3341: lo guardado en el server manda; lo que recuerda el navegador es solo para cuando el server no llego
  var motGuardado = (el && el.motor) || null;
  if(!motGuardado && !cfgMotor && typeof localStorage !== "undefined"){
    motGuardado = localStorage.getItem("flos_motor_motor_" + actNorm) || (actNorm === "direct" ? localStorage.getItem("flos_motor_motor_flos/sos") : null);
  }
  if(!motGuardado && el && el.modelo){
    if(el.modelo === "cadena") motGuardado = "cadena";
    else if(el.modelo === "agy" || el.modelo === "fast" || el.modelo === "mid" || el.modelo === "pro" || el.modelo.indexOf("gemini") >= 0) motGuardado = "agy";
    else motGuardado = "claude";
  }
  if(!motGuardado) motGuardado = esSos ? "agy" : "claude";
  if(esSos && motGuardado === "cadena") motGuardado = "agy";

  motores.forEach(function(m){
    var opt = document.createElement("option");
    opt.value = m; opt.textContent = m;
    if(m === motGuardado) opt.selected = true;
    selMot.appendChild(opt);
  });
  controles.appendChild(selMot);

  // Nivel 2: Modelo
  var selMod = document.createElement("select");
  selMod.className = "sel-modelo";
  selMod.title = "modelo de " + tAct;
  controles.appendChild(selMod);

  // Nivel 3: Effort
  var selEff = document.createElement("select");
  selEff.className = "sel-effort";
  selEff.title = "effort de " + tAct;
  controles.appendChild(selEff);

  function modelosDisponibles(mot){
    var listaAgyLive = [];
    if(cfgMotor && cfgMotor.modelos_agy){
      listaAgyLive = Array.isArray(cfgMotor.modelos_agy) ? cfgMotor.modelos_agy.slice() : Object.keys(cfgMotor.modelos_agy);
    }
    if(esSos){
      if(mot === "claude") return ["opus", "sonnet"];
      return listaAgyLive.length ? listaAgyLive : ["pro", "mid", "fast"];
    }
    if(mot === "cadena") return ["cadena"];
    var permitidos = (fil && fil.modelos) ? fil.modelos.slice() : [];
    if(mot === "agy"){
      var listaAgy = listaAgyLive.slice();
      if(!listaAgy.length){
        listaAgy = permitidos.filter(function(x){
          return x !== "agy" && x !== "claude" && x !== "sonnet" && x !== "opus" && x !== "fable" && x !== "cadena";
        });
      }
      listaAgy = listaAgy.filter(function(x){ return x !== "agy" && x !== "cadena"; });
      if(listaAgy.indexOf("cadena") < 0) listaAgy.push("cadena");
      return listaAgy;
    }
    var modsClaude = permitidos.filter(function(x){
      if(x === "agy" || x === "fast" || x === "mid" || x === "pro" || x === "geminiflash" || x === "geminipro" || x === "geminiargon" || x === "cadena" || x === "fable") return false;
      if(cfgMotor && cfgMotor.modelos_agy && cfgMotor.modelos_agy[x]) return false;
      if(x.indexOf("gemini-") === 0 || x.indexOf("gpt-oss-") === 0 || x.indexOf("claude-") === 0) return false;
      return true;
    });
    if(!modsClaude.length) modsClaude = ["sonnet", "opus", "claude"];
    if(modsClaude.indexOf("cadena") < 0) modsClaude.push("cadena");
    return modsClaude;
  }

  function defaultModeloDe(mot){
    var pSos = (cfgMotor && cfgMotor.perfiles && (cfgMotor.perfiles.direct || cfgMotor.perfiles.sos)) || {};
    var pChat = (cfgMotor && cfgMotor.perfiles && cfgMotor.perfiles.chat) || {};
    if(esSos) return mot === "claude" ? "opus" : (pSos.modelo || _modeloVivoDeRol("pro") || "pro");
    if(mot === "cadena") return "cadena";
    var disp = modelosDisponibles(mot);
    if(mot === "agy"){
      if(pChat.modelo && disp.indexOf(pChat.modelo) >= 0) return pChat.modelo;
      if(fil && fil.modelo_default && disp.indexOf(fil.modelo_default) >= 0) return fil.modelo_default;
      return disp[0];
    }
    if(fil && fil.modelo_default && disp.indexOf(fil.modelo_default) >= 0) return fil.modelo_default;
    if(disp.indexOf("sonnet") >= 0) return "sonnet";
    return disp[0] || "sonnet";
  }

  function effortsDisponibles(mot){
    var modSel = (selMod && selMod.value) || (el && el.modelo) || defaultModeloDe(mot);
    if(mot === "agy"){
      var modEffKey = (cfgMotor && cfgMotor.modelos_agy && cfgMotor.modelos_agy[modSel]) ? modSel : _modeloVivoDeRol(modSel);
      if(modEffKey && cfgMotor && cfgMotor.modelos_agy && cfgMotor.modelos_agy[modEffKey]){
        var effsMod = cfgMotor.modelos_agy[modEffKey];
        if(Array.isArray(effsMod) && effsMod.length) return effsMod;
      }
      return ["xhigh", "high", "medium", "low"];
    }
    if(esSos) return ["high", "medium", "low"];
    if(mot === "cadena") return ["low", "medium", "high"];
    var permitidos = (fil && fil.efforts) ? fil.efforts.slice() : ["max", "xhigh", "high", "medium", "low"];
    permitidos = permitidos.filter(function(e){ return e !== "standard"; });
    return permitidos.length ? permitidos : ["high", "medium", "low"];
  }

  function defaultEffortDe(mot){
    var pSos = (cfgMotor && cfgMotor.perfiles && (cfgMotor.perfiles.direct || cfgMotor.perfiles.sos)) || {};
    var pChat = (cfgMotor && cfgMotor.perfiles && cfgMotor.perfiles.chat) || {};
    var disp = effortsDisponibles(mot);
    if(esSos){
      var efS = pSos.effort || "xhigh";
      return (disp.indexOf(efS) >= 0) ? efS : disp[0];
    }
    if(mot === "cadena") return pChat.effort || "low";
    if(mot === "agy") return (disp.indexOf("medium") >= 0) ? "medium" : disp[0];
    if(fil && fil.effort_default && fil.effort_default !== "standard" && disp.indexOf(fil.effort_default) >= 0) return fil.effort_default;
    if(disp.indexOf("medium") >= 0) return "medium";
    return disp[0] || "medium";
  }

  function refrescarModelos(forzarDefPorMotor){
    var mot = selMot.value;
    var listaMods = modelosDisponibles(mot);
    var defMod = defaultModeloDe(mot);
    var modGuardado = forzarDefPorMotor ? null : ((el && el.modelo) || null);
    if(!modGuardado && !forzarDefPorMotor && !cfgMotor && typeof localStorage !== "undefined"){
      modGuardado = localStorage.getItem("flos_motor_modelo_" + actNorm) || (actNorm === "direct" ? localStorage.getItem("flos_motor_modelo_flos/sos") : null);
    }
    if(mot === "cadena") modGuardado = "cadena";
    else if(!modGuardado || modGuardado === "agy" || modGuardado === "cadena" || listaMods.indexOf(modGuardado) < 0) modGuardado = defMod;
    if(esSos && forzarDefPorMotor){
      var pSos2 = (cfgMotor && cfgMotor.perfiles && (cfgMotor.perfiles.direct || cfgMotor.perfiles.sos)) || {};
      modGuardado = (mot === "claude") ? "opus" : (pSos2.modelo || defMod);
    }
    selMod.innerHTML = "";
    listaMods.forEach(function(mod){
      var opt = document.createElement("option");
      opt.value = mod; opt.textContent = mod;
      if(mod === modGuardado) opt.selected = true;
      selMod.appendChild(opt);
    });
  }

  function refrescarEfforts(){
    var mot = selMot.value;
    var listaEffs = effortsDisponibles(mot);
    var defEff = defaultEffortDe(mot);
    var effGuardado = (el && el.effort) || null;
    if(!effGuardado && !cfgMotor && typeof localStorage !== "undefined"){
      effGuardado = localStorage.getItem("flos_motor_effort_" + actNorm) || (actNorm === "direct" ? localStorage.getItem("flos_motor_effort_flos/sos") : null);
    }
    if(!effGuardado || effGuardado === "standard" || listaEffs.indexOf(effGuardado) < 0) effGuardado = defEff;
    selEff.innerHTML = "";
    listaEffs.forEach(function(ef){
      var opt = document.createElement("option");
      opt.value = ef; opt.textContent = ef;
      if(ef === effGuardado) opt.selected = true;
      selEff.appendChild(opt);
    });
  }

  refrescarModelos(false);
  refrescarEfforts();

  var ultimoDiv = document.createElement("div");
  ultimoDiv.className = "tab-motor-ultimo";
  ultimoDiv.style.setProperty("display", esSos ? "block" : "none", "important");
  ultimoDiv.title = "lo que corrio en la ultima respuesta";
  ultimoDiv.textContent = textoCorrido(ultimoCorridoDeTab(tAct));
  filaMotor.appendChild(ultimoDiv);

  function guardarElegidoLocal(motVal, modVal, effVal){
    if(typeof localStorage !== "undefined"){
      localStorage.setItem("flos_motor_motor_" + actNorm, motVal);
      localStorage.setItem("flos_motor_modelo_" + actNorm, modVal);
      localStorage.setItem("flos_motor_effort_" + actNorm, effVal);
    }
    if(cfgMotor){
      if(!cfgMotor.elegidos) cfgMotor.elegidos = {};
      if(!cfgMotor.resueltos) cfgMotor.resueltos = {};
      cfgMotor.elegidos[actNorm] = {motor: motVal, modelo: modVal, effort: effVal};
      cfgMotor.resueltos[actNorm] = {motor: motVal, modelo: modVal, effort: effVal, fuente: "selector"};
    }
  }

  selMot.onchange = function(){
    refrescarModelos(true);
    refrescarEfforts();
    guardarElegidoLocal(selMot.value, selMod.value, selEff.value);
    ctx.mandarAparte = true;
    try{
      mandar("motor " + actNorm + " " + selMot.value + " " + selMod.value, actNorm, false);
      mandar("effort " + actNorm + " " + selEff.value, actNorm, false);   // la lista de efforts cambia con el motor
    }finally{ ctx.mandarAparte = false; }
  };

  selMod.onchange = function(){
    if(selMod.value === "cadena" && selMot.value !== "cadena"){
      selMot.value = "cadena";
      refrescarModelos(false);
    } else if(esSos){
      var nuevoMot = (selMod.value === "opus" || selMod.value === "sonnet" || selMod.value === "claude") ? "claude" : "agy";
      if(selMot.value !== nuevoMot) selMot.value = nuevoMot;
    }
    refrescarEfforts();
    guardarElegidoLocal(selMot.value, selMod.value, selEff.value);
    ctx.mandarAparte = true;
    try{
      if(esSos){
        mandar("motor " + actNorm + " " + selMot.value + " " + selMod.value, actNorm, false);
        mandar("effort " + actNorm + " " + selEff.value, actNorm, false);
      } else {
        mandar("motor " + actNorm + " " + selMod.value, actNorm, false);
        if(selMot.value === "agy" || selMot.value === "cadena"){
          mandar("effort " + actNorm + " " + selEff.value, actNorm, false);
        }
      }
    }finally{ ctx.mandarAparte = false; }
  };

  selEff.onchange = function(){
    guardarElegidoLocal(selMot.value, selMod.value, selEff.value);
    ctx.mandarAparte = true;
    try{
      mandar("effort " + actNorm + " " + selEff.value, actNorm, false);
    }finally{ ctx.mandarAparte = false; }
  };
  notificarStream("motor");
}
// ---------- clones y gestion de pestanas (extraido a web/modulos/clones.js, orden 6875) ----------
var clonStub = null;
var clonesMod = window.FlosClones.crear({
  AUTO: AUTO,
  RE_CLON: RE_CLON,
  CLON_VIS_LS: CLON_VIS_LS,
  CLONES_RUTA: "/clones",
  getTabs: function(){ return ctx.tabs; },
  getActivo: function(){ return ctx.activo; },
  setActivo: function(v){ ctx.activo = v; },
  getClones: function(){ return ctx.CLONES; },
  setClones: function(v){ ctx.CLONES = v; },
  getClonInfo: function(){ return ctx.CLON_INFO; },
  setClonInfo: function(v){ ctx.CLON_INFO = v; },
  getClonVis: function(){ return ctx.CLON_VIS; },
  setClonVis: function(v){ ctx.CLON_VIS = v; },
  getClonStub: function(){ return clonStub; },
  getPestanasTab: function(){ return typeof PESTANAS_TAB !== "undefined" ? PESTANAS_TAB : []; },
  getMigradas: function(){ return typeof TEMAS_MIGRADAS !== "undefined" ? TEMAS_MIGRADAS : {}; },
  setMigradas: function(m){
    if(m && typeof m === "object"){
      for(var k in m){ if(m[k]) TEMAS_MIGRADAS[String(k).trim().toLowerCase()] = String(m[k]).trim().toLowerCase(); }
    }
  },
  docsPedir: docsPedir,
  abrirTab: abrirTab,
  pintarTabs: pintarTabs,
  render: render,
  irDonde: irDonde,
  marcarTabCerrada: marcarTabCerrada,
  marcarTabAbierta: marcarTabAbierta,
  asegurarPestanasEnCurso: asegurarPestanasEnCurso,
  sistema: sistema,
  probarLan: probarLan,
  dd: dd,
  normTema: normTema,
  esClon: esClon,
  baseTema: baseTema,
  clonable: clonable,
  esTema: esTema,
  visibleTab: visibleTab
});
var TEMA_TICKET = clonesMod.TEMA_TICKET;
var RE_TICKET_TAB = clonesMod.RE_TICKET_TAB;
var CLON_PEND_LS = clonesMod.CLON_PEND_LS;
var CLON_PEND_CADA = clonesMod.CLON_PEND_CADA;
var CLON_SIN = clonesMod.CLON_SIN;
function clonPedir(ruta, opts){ return clonesMod.clonPedir(ruta, opts); }
function clonPendLeer(){ return clonesMod.clonPendLeer(); }
function clonPendGuardar(l){ return clonesMod.clonPendGuardar(l); }
function clonPendProgramar(){ return clonesMod.clonPendProgramar(); }
function clonProvisorio(cuerpo){ return clonesMod.clonProvisorio(cuerpo); }
function clonProvAbrir(cuerpo){ return clonesMod.clonProvAbrir(cuerpo); }
function clonProvReconciliar(prov, real){ return clonesMod.clonProvReconciliar(prov, real); }
function clonPendClave(c){ return clonesMod.clonPendClave(c); }
function clonSinServer(e, cuerpo, que, dePend){ return clonesMod.clonSinServer(e, cuerpo, que, dePend); }
function clonAplicar(it){ return clonesMod.clonAplicar(it); }
function clonPendFlush(){ return clonesMod.clonPendFlush(); }
function clonesPedir(){ return clonesMod.clonesPedir(); }
function clonCrear(tema, dePend){ return clonesMod.clonCrear(tema, dePend); }
function clonBorrar(tema, forzar, dePend){ return clonesMod.clonBorrar(tema, forzar, dePend); }
function clonVisPoner(m, info){ return clonesMod.clonVisPoner(m, info); }
function clonRenombrar(tema, nombre, sacar, dePend){ return clonesMod.clonRenombrar(tema, nombre, sacar, dePend); }
function ticketNorm(x){ return clonesMod.ticketNorm(x); }
function esSubTicket(t){ return clonesMod.esSubTicket(t); }
function clonTicket(ticket, dePend){ return clonesMod.clonTicket(ticket, dePend); }
function clonArchivar(tema, dePend){ return clonesMod.clonArchivar(tema, dePend); }
function tabEditar(tema){ return clonesMod.tabEditar(tema); }
function tabTicketNuevo(tema){ return clonesMod.tabTicketNuevo(tema); }
function clonMas(tema){ return clonesMod.clonMas(tema); }
function cerrarOClon(tema){ return clonesMod.cerrarOClon(tema); }
function renombrarTab(viejo, nuevo){ return clonesMod.renombrarTab(viejo, nuevo); }
function cerrarTab(tema){ return clonesMod.cerrarTab(tema); }
function nuevaTab(){ return clonesMod.nuevaTab(); }
// ---------- dropdown (pestaña nueva / esto parece de otro tema) ----------
function dd(titulo, opciones, alElegir){
  var d = $("dd");
  d.innerHTML = "";
  // 4144 {embellecer-board-captura}: cabecera con el titulo y la `✕` del molde (2002 {back}); la `✕` cierra sin elegir
  var head = document.createElement("div");
  head.className = "ddhead";
  var t = document.createElement("div");
  t.className = "ddtit"; t.textContent = titulo;
  head.appendChild(t);
  var bx = document.createElement("button");
  bx.type = "button"; bx.className = "bglifo mesquina b-x"; bx.innerHTML = ctx.SVG_X;
  bx.setAttribute("aria-label", "cerrar"); bx.title = "cerrar";
  bx.addEventListener("click", function(e){ e.preventDefault(); cerrarDd(); });
  head.appendChild(bx);
  d.appendChild(head);
  opciones.forEach(function(o){
    if(Array.isArray(o)){
      var b = document.createElement("button");
      b.type = "button"; b.className = "ddop"; b.textContent = o[0];
      b.addEventListener("click", function(){ cerrarDd(); alElegir(o[1]); });
      d.appendChild(b);
    } else if(o && o.hijos && o.hijos.length){
      var grp = document.createElement("div");
      grp.className = "ddgrupo";

      var fila = document.createElement("div");
      fila.className = "ddpadre-fila";

      var bPadre = document.createElement("button");
      bPadre.type = "button";
      bPadre.className = "ddop ddpadre-btn" + (o.abierto ? " ddabierta" : "");
      bPadre.textContent = o.txt;
      bPadre.addEventListener("click", function(){
        cerrarDd();
        alElegir(o.val);
      });
      // 4144 {embellecer-board-captura}: la marca `abierta` va ADENTRO del boton del padre, a la derecha, en gris
      // y sin borde (antes era una cajita suelta que parecia un boton apagado)
      if(o.abierto){
        var badge = document.createElement("span");
        badge.className = "ddbadge";
        badge.textContent = "abierta";
        bPadre.appendChild(badge);
      }
      fila.appendChild(bPadre);

      var tog = document.createElement("button");
      tog.type = "button";
      tog.className = "ddtoggle";
      tog.textContent = "▾";
      tog.setAttribute("aria-label", "colapsar subpestañas de " + o.txt);
      tog.addEventListener("click", function(e){
        e.stopPropagation();
        e.preventDefault();
        var col = grp.classList.toggle("colapsado");
        tog.textContent = col ? "▸" : "▾";
        ddOptico();
      });
      fila.appendChild(tog);
      grp.appendChild(fila);

      var hijosDiv = document.createElement("div");
      hijosDiv.className = "ddhijos";
      o.hijos.forEach(function(h){
        var bHijo = document.createElement("button");
        bHijo.type = "button";
        bHijo.className = "ddop ddsubop";
        bHijo.textContent = h[0];
        bHijo.addEventListener("click", function(){
          cerrarDd();
          alElegir(h[1]);
        });
        hijosDiv.appendChild(bHijo);
      });
      grp.appendChild(hijosDiv);

      d.appendChild(grp);
    }
  });
  d.classList.remove("oculta");
  $("ddfondo").classList.remove("oculta");
  ddOptico();
}
// 4150 {modal-ubicacion-y-alto}: mismo criterio que `capaOptico` (1642): `.optico` solo si la caja mide hasta el 80% del alto
function ddOptico(){
  var d = $("dd");
  if(!d || d.classList.contains("oculta")) return;
  d.classList.remove("optico");
  var h = d.getBoundingClientRect().height;
  d.classList.toggle("optico", h > 0 && h <= window.innerHeight * ctx.CAPA_OPTICO_MAX);
}
function cerrarDd(){
  $("dd").classList.add("oculta"); $("dd").innerHTML = ""; $("dd").classList.remove("optico");
  $("ddfondo").classList.add("oculta");
}
// [extraido a web/modulos/chat.js]
// [extraido a web/modulos/cajas.js]
function hhmmDe(m){ return U.hhmmDe(m); }   // 1553: la de buenos aires, como la cabecera
// 1553 (facundo, 2026-09-15): cada respuesta de flaudio muestra la hora en que LLEGO y se dibujo en el cliente,
// no la de inicio ni la de escritura en el daemon. el primer dispositivo que la dibuja fresca (hasta
// `LLEG_FRESCA` despues de que el server la escribio) anota `llegadas[tema|hash] = [ms dibujada, ms server]`;
// viaja en `tabs.json` y entre dispositivos gana la mas temprana, asi recargar o abrir el otro no la mueve.
// una que nadie dibujo fresca (el board estaba cerrado) queda con la hora del server.
function llaveLlegada(m){ return normTema(m.tag || m.tema || "") + "|" + hashTexto(m.texto); }
function horaLlegada(m){
  var srv = +m.srv || 0;
  if(m.clase !== "agente" || !srv) return false;
  var k = llaveLlegada(m), e = llegadas[k], nuevo = false;
  if(!(e && Math.abs(e[1] - srv) < _ctx.CERCA)){
    var ahora = Date.now();
    if(ahora - srv >= LLEG_FRESCA){ m.iso = new Date(srv).toISOString(); return false; }
    e = llegadas[k] = [Math.max(ahora, srv), srv]; nuevo = true;
  }
  m.iso = new Date(e[0]).toISOString();
  return nuevo;
}
function llegadasLimpias(){
  var ks = Object.keys(llegadas);
  if(!ks.length) return null;
  ks.sort(function(a, b){ return llegadas[b][0] - llegadas[a][0]; });
  var o = {};
  ks.slice(0, LLEG_TOPE).forEach(function(k){ o[k] = llegadas[k]; });
  return o;
}
// las del otro dispositivo: se suman y, si los dos la dibujaron, queda la mas temprana. "mio" = tengo alguna que
// el otro no (o mas temprana): hay que publicar; "remoto" = tome alguna; "igual"; false si no vino nada
function recibirLlegadas(rem){
  if(!rem || typeof rem !== "object") return false;
  var tome = false, tengo = false;
  Object.keys(rem).forEach(function(k){
    var r = rem[k];
    if(!r || !(+r[0] > 0) || !(+r[1] > 0)) return;
    var e = llegadas[k];
    if(!e || Math.abs(e[1] - r[1]) >= _ctx.CERCA || +r[0] < e[0]){ llegadas[k] = [+r[0], +r[1]]; tome = true; }
    else if(e[0] < +r[0]) tengo = true;
  });
  // podar llegadas al mismo LLEG_TOPE que llegadasLimpias() antes de comparar contra rem:
  // si no, al superar 400 claves las excedentes quedan fuera del PUT pero siguen disparando "mio" en bucle.
  var ksL = Object.keys(llegadas);
  if(ksL.length > LLEG_TOPE){
    ksL.sort(function(a, b){ return llegadas[b][0] - llegadas[a][0]; });
    ksL.slice(LLEG_TOPE).forEach(function(k){ delete llegadas[k]; });
  }
  Object.keys(llegadas).forEach(function(k){ if(!(k in rem)) tengo = true; });
  if(tome){ guardarCache(); if(typeof ctx.msgs !== "undefined" && ctx.msgs && ctx.msgs.length){ mezclar(); render(); } }
  return tengo ? "mio" : tome ? "remoto" : "igual";
}

// ---------- 2299 {ordentabs}: las pestañas se reacomodan arrastrandolas (facundo, 2026-09-23) ----------
// "las pestanas del chat deberian poder reacomodarse via drag and drop". mismo molde que las cajas de
// widgets (2026-09-12) pero en horizontal: en la compu arranca al mover `TAB_PX` con el boton apretado,
// en el celu con tap and hold de `HOLD_MS` (el mismo del menu, que ahora sale del hold que se levanta SIN
// mover). el orden nuevo es el array `tabs`, o sea que se guarda y se publica con lo de siempre
// (`pintarTabs` -> `guardarLayout`: localStorage `agente_tabs` + `tabs.json` del server, resuelto por `ts`),
// asi sobrevive a un reload y a un repintado por pedazos. dos cosas que el arrastre NO hace: cambiar de
// pestaña activa (el click que viene atras se corta con `arrTUlt`, y `activo` no se toca nunca) y perder lo
// tipeado (`cajaDeTema` recibe siempre el mismo tema, asi que ni guarda ni cambia el borrador).
var TAB_PX = 6;                    // cuanto tiene que moverse el mouse para que sea un arrastre y no un click
var arrT = null, arrTUlt = 0, arrTHold = null, arrTTocado = null;
// la pestaña que se agarra: los botones de la barra siguen siendo botones aparte
function tabDeTarget(target){
  if(!target || !target.closest) return null;
  if(target.closest(".barrabtn")) return null;
  var n = target.closest("#tabs .tab[data-tema]");
  return n && n.dataset.tema ? n : null;
}
function arrTEmpezar(nodo, x){
  var barra = $("tabs");
  if(arrT || !barra || !nodo.parentNode) return;
  var r = nodo.getBoundingClientRect();
  var ph = document.createElement("span");
  ph.className = "tabfantasma";
  ph.style.width = r.width + "px";
  barra.insertBefore(ph, nodo);
  nodo.classList.add("arrastrando");
  nodo.style.position = "fixed";
  nodo.style.left = r.left + "px";
  nodo.style.top = r.top + "px";
  nodo.style.width = r.width + "px";
  nodo.style.height = r.height + "px";
  nodo.style.zIndex = "60";
  arrT = {tema: nodo.dataset.tema, nodo: nodo, ph: ph, dx: x - r.left, movio: false, repintar: false};
  document.body.classList.add("arrastrando-tab");
}
// donde caeria: la primera pestaña cuyo centro queda a la derecha del dedo
function arrTMover(x){
  if(!arrT) return;
  arrT.movio = true;
  arrT.nodo.style.left = (x - arrT.dx) + "px";
  var barra = $("tabs");
  var ts = [].filter.call(barra.children, function(c){
    return c !== arrT.nodo && c !== arrT.ph && c.dataset && c.dataset.tema;
  });
  for(var i = 0; i < ts.length; i++){
    var r = ts[i].getBoundingClientRect();
    if(x < r.left + r.width / 2){
      if(arrT.ph.nextSibling !== ts[i]) barra.insertBefore(arrT.ph, ts[i]);
      return;
    }
  }
  if(ts.length) barra.insertBefore(arrT.ph, ts[ts.length - 1].nextSibling);
}
// suelta la pestaña donde quedo el hueco y se queda con ese orden. devuelve el nodo que se solto.
function arrTSoltar(){
  if(!arrT) return null;
  var a = arrT; arrT = null; arrTUlt = Date.now();
  document.body.classList.remove("arrastrando-tab");
  a.nodo.classList.remove("arrastrando");
  a.nodo.removeAttribute("style");
  a.ph.parentNode.insertBefore(a.nodo, a.ph);
  a.ph.parentNode.removeChild(a.ph);
  var orden = [].map.call($("tabs").children, function(c){ return (c.dataset || {}).tema || ""; })
                .filter(function(t){ return t; });
  if(!ordenarTabs(orden) && a.repintar) pintarTabs();   // el repintado que se quedo esperando el dedo
  return a.nodo;
}
function arrTCancelarHold(){ if(arrTHold){ clearTimeout(arrTHold); arrTHold = null; } arrTTocado = null; }
// el orden nuevo de la barra al array `tabs`: solo mueve de lugar. lo que no este en `tabs` se ignora y lo
// que la barra no nombre queda atras, en su orden (una pestaña nueva nunca se pierde).
function ordenarTabs(orden){
  var res = [];
  (orden || []).forEach(function(t){ if(ctx.tabs.indexOf(t) >= 0 && res.indexOf(t) < 0) res.push(t); });
  ctx.tabs.forEach(function(t){ if(res.indexOf(t) < 0) res.push(t); });
  if(res.join("\n") === ctx.tabs.join("\n")) return false;
  ctx.tabs = res;
  pintarTabs();          // el que guarda y publica (`fueraDelGesto(guardarLayout)`), sin tocar `activo`
  return true;
}

(function(){
  var barra = $("tabs");
  if(!barra) return;
  barra.addEventListener("pointerdown", function(e){
    if(e.pointerType === "touch" || e.button !== 0) return;    // el celu va por touchstart (hold)
    var n = tabDeTarget(e.target);
    if(!n) return;
    var x0 = e.clientX, listo = false;
    function mover(ev){
      if(!listo){
        if(Math.abs(ev.clientX - x0) < TAB_PX) return;
        listo = true;
        arrTEmpezar(n, x0);
      }
      arrTMover(ev.clientX);
      ev.preventDefault();
    }
    function fin(){
      document.removeEventListener("pointermove", mover);
      document.removeEventListener("pointerup", fin);
      document.removeEventListener("pointercancel", fin);
      if(listo) arrTSoltar();
    }
    document.addEventListener("pointermove", mover);
    document.addEventListener("pointerup", fin);
    document.addEventListener("pointercancel", fin);
  });
  barra.addEventListener("touchstart", function(e){
    arrTCancelarHold();
    if(e.touches.length !== 1 || arrT) return;
    var n = tabDeTarget(e.target);
    if(!n) return;
    var t = e.touches[0];
    arrTTocado = {nodo: n, x: t.clientX, y: t.clientY};
    arrTHold = setTimeout(function(){
      arrTHold = null;
      if(!arrTTocado) return;
      arrTEmpezar(arrTTocado.nodo, arrTTocado.x);
      try{ if(navigator.vibrate) navigator.vibrate(8); }catch(x){}
    }, ctx.HOLD_MS);
  }, {passive: true});
  // no pasivo a proposito: una vez agarrada la pestaña, el dedo la mueve y no scrollea la barra
  barra.addEventListener("touchmove", function(e){
    var p = e.touches[0];
    if(!p) return;
    if(arrTHold && arrTTocado &&
       (Math.abs(p.clientX - arrTTocado.x) > ctx.HOLD_PX || Math.abs(p.clientY - arrTTocado.y) > ctx.HOLD_PX)){
      arrTCancelarHold();      // era un scroll de la barra, no un arrastre
      return;
    }
    if(arrT){ arrTMover(p.clientX); e.preventDefault(); }
  }, {passive: false});
  ["touchend", "touchcancel"].forEach(function(ev){
    barra.addEventListener(ev, function(e){
      arrTCancelarHold();
      if(!arrT) return;
      var movio = arrT.movio, t = (e.changedTouches || [])[0];
      var nodo = arrTSoltar();
      // hold y levantar el dedo sin moverlo = el menu de la pestaña de siempre (renombrar / cerrar),
      // que en el celu salia de este mismo gesto antes de que el hold agarrara la pestaña
      if(!movio && ev === "touchend" && nodo && t) menuTab(nodo, t.clientX, t.clientY);
    }, {passive: true});
  });
})();
// 2300 {visible}, 1930: doble toque sobre CUALQUIER pestaña = editarle el nombre. con mouse es el `dblclick` del
// navegador; en el celu son dos `touchend` sobre la MISMA pestaña dentro de `TAP2_MS` (el `dblclick` de
// touch no es confiable y el hold ya lo agarra el arrastre). el `+` y la `×` siguen siendo botones.
var TAP2_MS = 320, tab2 = null;

    function init() {
// cerrar la pestaña o irse a background no puede perder lo tipeado: lo pendiente baja ahi mismo
window.addEventListener("beforeunload", guardarCacheYa);
window.addEventListener("pagehide", guardarCacheYa);
document.addEventListener("visibilitychange", function(){ if(document.hidden) guardarCacheYa(); });
window.addEventListener("resize", ddOptico);
    }

    function initPost() {

// ---------- barra de pestañas: click y el foco del input ----------
$("tabs").addEventListener("click", function(e){
  // 2299 {ordentabs}: el click que viene atras de un arrastre no cambia de pestaña
  if(Date.now() - arrTUlt < 300){ e.stopPropagation(); e.preventDefault(); return; }
  var c = e.target.closest("[data-clonar]");
  if(c){ clonMas(c.dataset.clonar); return; }          // 2265 {clon}: el `+` de la pestaña (2220: awtomic pide el ticket)
  var x = e.target.closest("[data-cerrar]");
  if(x){ cerrarOClon(x.dataset.cerrar); return; }
  var b = e.target.closest("[data-accion]");
  if(b){
    if(b.dataset.accion === "nueva_tab") nuevaTab();
    return;
  }
  var t = e.target.closest("[data-tema]");
  if(t){
    abrirTab(t.dataset.tema); txt.focus();
    if(esVistaMobile()) verPanel("chat");   // la pestaña que se toca es la que se ve
  }
});
$("tabs").addEventListener("dblclick", function(e){
  if(e.target.closest && e.target.closest("[data-cerrar],[data-clonar]")) return;
  var n = tabDeTarget(e.target);
  if(!n) return;
  if(tabEditar(n.dataset.tema)){ e.preventDefault(); e.stopPropagation(); }
});
$("tabs").addEventListener("contextmenu", function(e){
  var n = tabDeTarget(e.target);
  if(!n || !n.dataset.tema || n.dataset.tema === AUTO) return;
  if(clonesMod && typeof clonesMod.tabMenu === "function" && clonesMod.tabMenu(n.dataset.tema)){
    e.preventDefault();
    e.stopPropagation();
  }
});
$("tabs").addEventListener("touchend", function(e){
  if(arrT) return;                                  // lo que se esta arrastrando no se edita
  if(e.target.closest && e.target.closest("[data-cerrar],[data-clonar]")) return;
  var n = tabDeTarget(e.target);
  if(!n){ tab2 = null; return; }
  var t = n.dataset.tema, ahora = Date.now();
  if(tab2 && tab2.tema === t && ahora - tab2.ts < TAP2_MS){
    tab2 = null;
    if(tabEditar(t)){ e.preventDefault(); }
    return;
  }
  tab2 = {tema: t, ts: ahora};
}, {passive: false});
$("ddfondo").addEventListener("click", cerrarDd);
    }

    var _mod = {
      init: init,
      initPost: initPost,
      _modeloVivoDeRol: _modeloVivoDeRol,
      abiertasLimpias: abiertasLimpias,
      asegurarPestanasEnCurso: asegurarPestanasEnCurso,
      cargarCfgMotor: cargarCfgMotor,
      cargarTabs: cargarTabs,
      cerradasLimpias: cerradasLimpias,
      cerrarDd: cerrarDd,
      cerrarTab: cerrarTab,
      clonPendFlush: clonPendFlush,
      clonTicket: clonTicket,
      clonesPedir: clonesPedir,
      dd: dd,
      deEstaTab: deEstaTab,
      dispActual: dispActual,
      dispDe: dispDe,
      enviadoValido: enviadoValido,
      esperaApagar: esperaApagar,
      esperaTabs: esperaTabs,
      firmaLayout: firmaLayout,
      guardarCache: guardarCache,
      guardarCachePronto: guardarCachePronto,
      guardarCacheYa: guardarCacheYa,
      guardarLayout: guardarLayout,
      hhmmDe: hhmmDe,
      horaLlegada: horaLlegada,
      layoutActual: layoutActual,
      llaveLlegada: llaveLlegada,
      llegadasLimpias: llegadasLimpias,
      marcaDesde: marcaDesde,
      marcaEnviado: marcaEnviado,
      marcarTabAbierta: marcarTabAbierta,
      modoDe: modoDe,
      notificarStream: notificarStream,
      pintarFilaMotor: pintarFilaMotor,
      pintarTabsDom: pintarTabsDom,
      ponerTabs: ponerTabs,
      publicarTabs: publicarTabs,
      refrescarUltimoCorrido: refrescarUltimoCorrido,
      restaurarCacheInicial: restaurarCacheInicial,
      sacarDesde: sacarDesde,
      sacarEnviado: sacarEnviado,
      scrollTabActiva: scrollTabActiva,
      tabEditar: tabEditar,
      temaActivo: temaActivo,
      textoAb64: textoAb64,
      ticketDeTema: ticketDeTema,
      ticketNorm: ticketNorm,
      visibleTab: visibleTab,
      agente: {
        avLeidos: function(){ return avLeidos; }
,
        msgs: function(){ return ctx.msgs.slice(); }
,
        stubToken: function(t){ ctx.token = t || ctx.token; tabsListo = true; tabsSync = true; ctx.frenoHasta = 0; return !!ctx.token; }
,
        pintarFilaMotor: pintarFilaMotor
,
        cargarCfgMotor: cargarCfgMotor
,
        cfgMotor: function(){ return cfgMotor; }
,
        setCfgMotor: function(c){ cfgMotor = c; }
,
        ultimoCorridoDeTab: ultimoCorridoDeTab
,
        refrescarUltimoCorrido: refrescarUltimoCorrido
,
        hhmmDe: hhmmDe
,
        leidos: function(){ return JSON.parse(JSON.stringify(avLeidos)); }
,
        clasificar: clasificar
,
        desde: desdeActual
,
        marcaDesde: marcaDesde
,
        sacarDesde: sacarDesde
,
        marcaEnviado: marcaEnviado
,
        sacarEnviado: sacarEnviado
,
        enviadoValido: enviadoValido
,
        dispActual: dispActual
,
        dispDe: dispDe
,
        modoActual: modoActual
,
        modoDe: modoDe
,
        estado: function(){ return {tabs: ctx.tabs, activo: ctx.activo, ts: layoutTs,
                              sync: tabsSync, dispositivo: DISPOSITIVO}; }
,
        aplicarLayout: aplicarLayout
,
        sanearLayout: sanearLayout
,
        recibirTabs: recibirTabs
,
        pestanasEnCurso: pestanasEnCurso
,
        asegurarPestanasEnCurso: asegurarPestanasEnCurso
,
        guardarLayout: guardarLayout
,
        llegadas: function(){ return JSON.parse(JSON.stringify(llegadas)); }
,
        recibirLlegadas: recibirLlegadas
,
        borrarLlegadas: function(){ llegadas = {}; guardarCache(); }
,
        abrirTab: abrirTab
,
        nuevaTab: nuevaTab
,
        renombrarTab: renombrarTab
,
        clones: function(){ return ctx.CLONES.slice(); }
,
        clonesPoner: function(l, vis){ ctx.CLONES = l || []; if(vis) clonVisPoner(vis); pintarTabs(); }
,
        clonVisibles: function(){ return JSON.parse(JSON.stringify(ctx.CLON_VIS)); }
,
        clonVisPoner: function(m, inf){ return clonVisPoner(m, inf); }
,
        visibleTab: visibleTab
,
        tabEditar: tabEditar
,
        clonRenombrar: clonRenombrar
,
        tabEditando: function(){ return clonesMod.tabEditando(); }
,
        esClon: esClon
,
        baseTema: baseTema
,
        clonable: clonable
,
        esTema: esTema
,
        esDirectTab: esDirectTab
,
        migradas: function(){ return JSON.parse(JSON.stringify(TEMAS_MIGRADAS || {})); }
,
        clonar: function(t){ return clonCrear(t); }
,
        clonBorrar: clonBorrar
,
        cerrarOClon: cerrarOClon
,
        tabMenu: function(t){ return clonesMod && clonesMod.tabMenu ? clonesMod.tabMenu(t) : false; }
,
        clonTicket: clonTicket
,
        clonArchivar: clonArchivar
,
        clonMas: clonMas
,
        tabTicketNuevo: tabTicketNuevo
,
        ticketNorm: ticketNorm
,
        esSubTicket: esSubTicket
,
        clonPendientes: function(){ return clonPendLeer(); }
,
        clonPendFlush: clonPendFlush
,
        clonPendLimpiar: function(){ return clonPendGuardar([]); }
,
        clonStub: function(fn){ clonStub = fn; }
,
        tabs: function(){ return {tabs: ctx.tabs.slice(), activo: ctx.activo}; }
,
        ordenTabs: function(){
    return [].map.call(document.querySelectorAll('#tabs .tab[data-tema]'), function(c){ return c.dataset.tema; });
  }
,
        ordenarTabs: ordenarTabs
,
        arrastrandoTab: function(){ return !!arrT; }
,
        pintarTabs: pintarTabs
,
        arrastrarTab: function(tema, i){
    var nodo = document.querySelector('#tabs .tab[data-tema="' + tema + '"]');
    var otras = [].filter.call(document.querySelectorAll('#tabs .tab[data-tema]'), function(c){
      return c.dataset.tema !== tema;
    });
    if(!nodo || i < 0 || !otras.length) return false;
    var r0 = nodo.getBoundingClientRect();
    var destino = otras[Math.min(i, otras.length - 1)];
    var rd = destino.getBoundingClientRect();
    var x = i >= otras.length ? rd.right - 2 : rd.left + 2;
    function ptr(tipo, cx){
      return new PointerEvent(tipo, {bubbles: true, cancelable: true, clientX: cx,
                                     clientY: r0.top + r0.height / 2, button: 0, pointerType: "mouse"});
    }
    nodo.dispatchEvent(ptr("pointerdown", r0.left + 4));
    document.dispatchEvent(ptr("pointermove", r0.left + 4 + TAB_PX + 2));
    document.dispatchEvent(ptr("pointermove", x));
    document.dispatchEvent(ptr("pointerup", x));
    return true;
  }
,
        guardarBorrador: guardarBorrador
,
        splitMin: SPLIT_MIN
,
        caja: function(){ return {tema: ctx.temaCaja, texto: txt.value, sel: txt.selectionStart}; }
,
        deEstaTab: deEstaTab
,
        ponerTabs: function(){ var t0 = ctx.token; ctx.token = ctx.token || "t-prueba"; tabsListo = true; tabsSync = true;
                         ctx.frenoHasta = 0; var p = ponerTabs(false); ctx.token = t0; return p; }
,
        normTema: normTema
,
        padreTema: padreTema
,
        esperaTabs: esperaTabs
,
        esperaTab: esperaTab
,
        esperaApagar: esperaApagar
,
        scrollTabActiva: scrollTabActiva
,
        temaActivo: function(){ return temaActivo(); }
,
        suscribirStream: suscribirStream

      }
    };
    Object.defineProperties(_mod, {
      AVL_TOPE: { get: function(){ return AVL_TOPE; }, set: function(val){ AVL_TOPE = val; }, enumerable: true },
      BORRA_DEBOUNCE: { get: function(){ return BORRA_DEBOUNCE; }, set: function(val){ BORRA_DEBOUNCE = val; }, enumerable: true },
      BORRA_TOPE: { get: function(){ return BORRA_TOPE; }, set: function(val){ BORRA_TOPE = val; }, enumerable: true },
      BORRA_VIDA: { get: function(){ return BORRA_VIDA; }, set: function(val){ BORRA_VIDA = val; }, enumerable: true },
      SPLIT_MIN: { get: function(){ return SPLIT_MIN; }, set: function(val){ SPLIT_MIN = val; }, enumerable: true },
      VISTA_DEBOUNCE: { get: function(){ return VISTA_DEBOUNCE; }, set: function(val){ VISTA_DEBOUNCE = val; }, enumerable: true },
      VISTA_VIDA: { get: function(){ return VISTA_VIDA; }, set: function(val){ VISTA_VIDA = val; }, enumerable: true },
      aplicando: { get: function(){ return aplicando; }, set: function(val){ aplicando = val; }, enumerable: true },
      avLeidos: { get: function(){ return avLeidos; }, set: function(val){ avLeidos = val; }, enumerable: true },
      cfgMotor: { get: function(){ return cfgMotor; }, set: function(val){ cfgMotor = val; }, enumerable: true },
      clonStub: { get: function(){ return clonStub; }, set: function(val){ clonStub = val; }, enumerable: true },
      clonesMod: { get: function(){ return clonesMod; }, set: function(val){ clonesMod = val; }, enumerable: true },
      etagTabs: { get: function(){ return etagTabs; }, set: function(val){ etagTabs = val; }, enumerable: true },
      layoutBaseTs: { get: function(){ return layoutBaseTs; }, set: function(val){ layoutBaseTs = val; }, enumerable: true },
      layoutFirma: { get: function(){ return layoutFirma; }, set: function(val){ layoutFirma = val; }, enumerable: true },
      layoutTs: { get: function(){ return layoutTs; }, set: function(val){ layoutTs = val; }, enumerable: true },
      shaTabs: { get: function(){ return shaTabs; }, set: function(val){ shaTabs = val; }, enumerable: true },
      split: { get: function(){ return split; }, set: function(val){ split = val; }, enumerable: true },
      tabsLecturaEnVuelo: { get: function(){ return tabsLecturaEnVuelo; }, set: function(val){ tabsLecturaEnVuelo = val; }, enumerable: true },
      tabsListo: { get: function(){ return tabsListo; }, set: function(val){ tabsListo = val; }, enumerable: true },
      tabsPendiente: { get: function(){ return tabsPendiente; }, set: function(val){ tabsPendiente = val; }, enumerable: true },
      tabsSync: { get: function(){ return tabsSync; }, set: function(val){ tabsSync = val; }, enumerable: true },
      tabsUlt: { get: function(){ return tabsUlt; }, set: function(val){ tabsUlt = val; }, enumerable: true },
      vistas: { get: function(){ return vistas; }, set: function(val){ vistas = val; }, enumerable: true }
    });
    return _mod;
  }

  root.FlosTabsBarra = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
