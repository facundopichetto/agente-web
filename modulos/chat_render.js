// Render incremental del chat, cache de nodos DOM, content-visibility y scroll (Ola 1.5b, orden 7443).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosChatRender y es instanciado por web/modulos/chat.js.
(function (root) {
  "use strict";

  function crear(ctx, ch) {
    var $ = ctx.$, AUTO = ctx.AUTO, hist = ctx.hist, lista = ctx.lista, perf = ctx.perf, vistas = ctx.vistas;
    var abajo = ctx.abajo, abrirTab = ctx.abrirTab, accionesDe = ctx.accionesDe, ahoraMs = ctx.ahoraMs;
    var aplicarVista = ctx.aplicarVista, audioEnCamino = ctx.audioEnCamino, audiosDeMsg = ctx.audiosDeMsg;
    var cajasDe = ctx.cajasDe, cargarAudios = ctx.cargarAudios, cargarImagenes = ctx.cargarImagenes, cargarVideos = ctx.cargarVideos;
    var deEstaTab = ctx.deEstaTab, diaBA = ctx.diaBA, draftsDe = ctx.draftsDe, esMensajeCaja = ctx.esMensajeCaja;
    var esTema = ctx.esTema, etiquetaDia = ctx.etiquetaDia, fecha = ctx.fecha, fmtTiempo = ctx.fmtTiempo;
    var moldeBoton = ctx.moldeBoton, nodoAcciones = ctx.nodoAcciones, nodoCajas = ctx.nodoCajas, nodoDrafts = ctx.nodoDrafts;
    var normTema = ctx.normTema, pegadoAbajo = ctx.pegadoAbajo, playerAudio = ctx.playerAudio, playerEnCamino = ctx.playerEnCamino;
    var ponerCopiar = ctx.ponerCopiar, purgarOpc = ctx.purgarOpc, refrescarCajas = ctx.refrescarCajas, resaltar = ctx.resaltar;
    var selTxViva = ctx.selTxViva, sepDias = ctx.sepDias, sinDictado = ctx.sinDictado, sinMarcaAudio = ctx.sinMarcaAudio;
    var spConfirmo = ctx.spConfirmo, subioAManoSoltar = ctx.subioAManoSoltar, temaActivo = ctx.temaActivo, tieneCajas = ctx.tieneCajas;
    var autoFrenarDe = function(x){ return typeof ctx.autoFrenarDe === "function" ? ctx.autoFrenarDe(x) : null; };
    var nodoAutoFrenar = function(m, af){ return typeof ctx.nodoAutoFrenar === "function" ? ctx.nodoAutoFrenar(m, af) : null; };
    var tieneAutoFrenar = function(m){ return typeof ctx.tieneAutoFrenar === "function" ? ctx.tieneAutoFrenar(m) : false; };
    var tieneCajaInteractiva = function(m){ return !!(tieneCajas(m) || tieneAutoFrenar(m)); };
    var visibleTab = ctx.visibleTab;

    var esCierreTarea = function(t){ return ch.esCierreTarea(t); };
    var esEstadoTransitorio = function(m){ return ch.esEstadoTransitorio(m); };
    var mandar = function(t, tm, cr, ts){ return ch.mandar(t, tm, cr, ts); };
    var vueloDe = function(t){ return ch.vuelo.vueloDe(t); };
    var pintarVuelo = function(){ return ch.vuelo.pintarVuelo(); };
    var tramosSinFinal = function(tr, fn){ return ch.vuelo.tramosSinFinal(tr, fn); };
    var tipoTramo = function(t){ return ch.vuelo.tipoTramo(t); };
    var limpiarOpcionesDeTramoWeb = function(t){ return ch.vuelo.limpiarOpcionesDeTramoWeb(t); };
    var tramoDuplicaCuerpo = function(a, b){ return ch.vuelo.tramoDuplicaCuerpo(a, b); };
    var nodoTramo = function(t){ return ch.vuelo.nodoTramo(t); };

// ---------- 2417 {boton}: `lo entendiste mal` (facundo, 2026-09-29) ----------
var MARCA_MAL = "[entendiste mal]";
function sinMarcaMal(t){
  var s = String(t || "");
  if(s.indexOf(MARCA_MAL) !== 0) return s;
  var i = s.indexOf("\n\n");
  return "`lo entendiste mal` · " + (i < 0 ? "" : s.slice(i + 2).trim());
}
var malMandarFn = null;
function malMandar(fn){ malMandarFn = fn; }
function tocarMal(b){
  var ts = b.dataset.mal, tema = b.dataset.tema || temaActivo();
  if(!ts) return;
  b.disabled = true; b.classList.add("hecho");
  var msg = "#mal " + ts;
  if(malMandarFn) malMandarFn(msg, tema);
  else mandar(msg, tema);
  setTimeout(function(){ b.disabled = false; }, 2000);
}
function nodoAccMsg(m){
  var w = document.createElement("div");
  w.className = "msgacc";
  var b = document.createElement("button");
  b.type = "button"; b.className = "malent";
  b.textContent = "lo entendiste mal";
  b.dataset.mal = m.ts_envio; b.dataset.tema = m.tema || "";
  b.setAttribute("aria-label", "lo entendiste mal: volvé a leer lo que te pedí");
  b.addEventListener("click", function(){ tocarMal(b); });
  w.appendChild(b);
  return w;
}

// 3779 {audio-cabecera}: reproductor oculto por defecto en respuestas de flaudio, acotado en memoria
var AUD_ABIERTOS = {}, AUD_ABIERTOS_TOPE = 500;
function audClaveMsg(m){ return String(m.id || m.iso || String(m.texto || "").slice(0, 40)); }
function audOcultoPorDefecto(m){ return !!m && m.clase === "agente"; }
function botonAudioCabecera(m, player){
  var clave = audClaveMsg(m);
  function pintar(b, abierto){
    player.style.display = abierto ? "" : "none";
    b.textContent = abierto ? "▼" : "▶";
    b.classList.toggle("abierto", abierto);
    b.setAttribute("aria-expanded", abierto ? "true" : "false");
    b.setAttribute("aria-label", abierto ? "ocultar el audio" : "mostrar el audio");
    b.title = abierto ? "ocultar el audio" : "escuchar";
  }
  var b = moldeBoton({tipo: "term", txt: "▶", clase: "audtog"});
  b.style.cssText = "padding:0 6px;margin-left:8px;font-size:12px;line-height:18px;min-width:0;vertical-align:baseline";
  pintar(b, !!AUD_ABIERTOS[clave]);
  b.addEventListener("click", function(e){
    e.stopPropagation();
    var abrir = player.style.display === "none";
    if(abrir){
      AUD_ABIERTOS[clave] = Date.now();
      var ks = Object.keys(AUD_ABIERTOS);
      if(ks.length > AUD_ABIERTOS_TOPE){
        ks.sort(function(a, b2){ return (AUD_ABIERTOS[a] || 0) - (AUD_ABIERTOS[b2] || 0); });
        ks.slice(0, ks.length - AUD_ABIERTOS_TOPE).forEach(function(k){ delete AUD_ABIERTOS[k]; });
      }
    } else delete AUD_ABIERTOS[clave];
    pintar(b, abrir);
  });
  return b;
}

var RE_DERIVADO_WEB = /esto es de `([\w\/#-]+)`,\s*no de ac[áa]:\s*te dejo la respuesta entera en esa pesta[ñn]a/i;
function destinoDerivadoDe(m){
  if(!m || m.clase !== "agente") return null;
  var d = m.derivado_a ? normTema(m.derivado_a) : "";
  if(!d){
    var md = RE_DERIVADO_WEB.exec(String(m.texto || ""));
    if(md) d = normTema(md[1]);
  }
  return (d && typeof esTema === "function" && esTema(d)) ? d : null;
}

function nodoMsg(m){
  var div = document.createElement("div");
  div.className = "msg " + m.clase + (m.enviando ? " enviando" : "");
  var auds = audiosDeMsg(m);
  if(m.id) div.dataset.id = m.id;
  var cab = document.createElement("div");
  cab.innerHTML = '<span class="quien"></span><span class="ts"></span>';
  cab.querySelector(".quien").textContent = m.quien;
  var isoMsg = m.iso || new Date().toISOString();
  cab.querySelector(".ts").textContent = ctx.formatoTsMsg(isoMsg);
  div.dataset.dia = diaBA(fecha(isoMsg));
  var derivDesdeEtq = (m.clase === "agente" && m.derivado_de)
    ? ("desde " + (typeof visibleTab === "function" ? visibleTab(m.derivado_de) : m.derivado_de)) : null;
  var info = (m.clase === "yo" ? [m.disp, m.modo] : [derivDesdeEtq, m.nodo]).filter(function(x){ return !!x; });
  if(info.length){
    var sp = document.createElement("span");
    sp.className = "nodo"; sp.textContent = " · " + info.join(" · ");
    cab.appendChild(sp);
  }
  if(m.duracion_s !== undefined && m.duracion_s !== null && m.duracion_s !== ""){
    var mi = document.createElement("span");
    mi.className = "mini";
    mi.textContent = fmtTiempo(m.duracion_s) + (m.cuello ? " · " + m.cuello : "");
    cab.appendChild(mi);
  }
  function resumirPasos(textos){
    var cats = [];
    (textos || []).forEach(function(t){
      var txtL = String(t || "").toLowerCase();
      var c = "herramientas";
      if(txtL.indexOf("leyendo") === 0 || txtL.indexOf("mirando") === 0) c = "inspección";
      else if(txtL.indexOf("buscando") === 0) c = "búsqueda";
      else if(txtL.indexOf("corriendo") === 0) c = "ejecución";
      else if(txtL.indexOf("editando") === 0 || txtL.indexOf("escribiendo") === 0) c = "edición";
      if(cats.indexOf(c) < 0) cats.push(c);
    });
    return cats.join(", ") || "herramientas";
  }
  var acc = m.clase === "agente" ? accionesDe(m.texto) : null;
  var textoSinAcc = acc && acc.cuerpo !== null ? acc.cuerpo : m.texto;
  var ops = m.clase === "agente" ? (textoSinAcc === m.texto ? cajasDe(m) : cajasDe({texto: textoSinAcc, opciones: m.opciones, tramos: m.tramos, pregunta: m.pregunta})) : null;
  var af = (m.clase === "agente" && (!ops || !ops.lista.length))
    ? (textoSinAcc === m.texto ? autoFrenarDe(m) : autoFrenarDe({texto: textoSinAcc, opciones: m.opciones, tarea: m.tarea, derivado_a: m.derivado_a}))
    : null;
  if(af && af.cuerpo !== null) textoSinAcc = af.cuerpo;
  var cuerpoOps = ops && ops.cuerpo !== null ? (ops.despues ? ops.antes : ops.cuerpo) : null;
  var dr = m.clase === "agente" ? draftsDe(cuerpoOps !== null ? cuerpoOps : textoSinAcc, ops ? ops.lista : m.opciones, m.pregunta) : {cuerpo: "", bloques: [], antes: null, despues: ""};
  var tieneDespuesDraft = Boolean(m.clase === "agente" && dr.bloques.length && dr.despues);
  var cuerpoTxt = m.clase === "agente" ? (tieneDespuesDraft ? (dr.antes || "") : dr.cuerpo) : (m.clase === "yo" ? sinMarcaMal(sinDictado(m.texto)) : textoSinAcc);
  var finalCuerpo = (m.clase === "agente" ? (ops && ops.despues ? ((dr.cuerpo || "") + "\n\n" + ops.despues).trim() : dr.cuerpo) : cuerpoTxt) || m.texto || "";
  var hilo = null;
  if(m.clase === "agente" && m.tramos && m.tramos.length){
    var trs = tramosSinFinal(m.tramos, finalCuerpo) || [];
    var tt = [];
    trs.forEach(function(t){
      if(!t || !tipoTramo(t) || tipoTramo(t) === "caja") return;
      var s = String(t.texto || "").trim();
      if(!s) return;
      if(t.tipo === "texto"){
        var sLimp = limpiarOpcionesDeTramoWeb(s);
        if(!sLimp || tramoDuplicaCuerpo(sLimp, finalCuerpo)) return;
        if(dr.bloques.length && /^\s*(?:```|~~~)/m.test(sLimp)) return;
        tt.push(Object.assign({}, t, {texto: sLimp}));
        return;
      }
      tt.push(t);
    });
    if(tt.some(function(t){ return tipoTramo(t) === "texto"; })){
      while(tt.length && tipoTramo(tt[tt.length - 1]) === "paso"
            && (tt[tt.length - 1].etapa === "respondiendo" || tt[tt.length - 1].etapa === "calculando" || tt[tt.length - 1].etapa === "calculando_con")){
        tt.pop();
      }
    }
    if(tt.length){
      hilo = document.createElement("div"); hilo.className = "hilo";
      var grupo = [], tiposGrupo = [];
      function volcarGrupo(){
        if(!grupo.length) return;
        if(grupo.length > 2){
          var det = document.createElement("details");
          det.className = "consola-pasos";
          var sum = document.createElement("summary");
          sum.className = "consola-resumen";
          sum.textContent = "› consola: " + grupo.length + " pasos (" + resumirPasos(tiposGrupo) + ")";
          det.appendChild(sum);
          grupo.forEach(function(el){ det.appendChild(el); });
          hilo.appendChild(det);
        } else {
          grupo.forEach(function(el){ hilo.appendChild(el); });
        }
        grupo = []; tiposGrupo = [];
      }
      tt.forEach(function(t, i){
        var tipo = tipoTramo(t);
        var nodo = nodoTramo({i: t.i !== undefined ? t.i : i, tipo: tipo, texto: t.texto,
                              voto: t.voto || null, etapa: t.etapa || null});
        if(tipo === "hecho" || tipo === "paso"){
          grupo.push(nodo);
          tiposGrupo.push(String(t.texto || ""));
        } else {
          volcarGrupo();
          hilo.appendChild(nodo);
        }
      });
      volcarGrupo();
    }
  }
  div.appendChild(cab); if(hilo) div.appendChild(hilo);
  var nodosCuerpo = [];
  if(m.clase === "agente" && dr.bloques.length && dr.partes && dr.partes.length){
    dr.partes.forEach(function(pt){
      if(pt.tipo === "draft"){
        div.appendChild(nodoDrafts(pt.bloques));
      } else {
        var txtPt = auds.length ? sinMarcaAudio(pt.texto) : pt.texto;
        if(!String(txtPt || "").trim()) return;
        var elC = document.createElement("div");
        elC.className = "cuerpo" + (pt.despuesDraft ? " despues-draft" : "");
        elC.innerHTML = resaltar(txtPt);
        div.appendChild(elC);
        nodosCuerpo.push(elC);
      }
    });
    if(!nodosCuerpo.length){
      var bVacio = document.createElement("div");
      bVacio.className = "cuerpo";
      div.appendChild(bVacio);
      nodosCuerpo.push(bVacio);
    }
  } else {
    var b = document.createElement("div");
    b.className = "cuerpo";
    var textoCuerpo1 = tieneDespuesDraft && !String(cuerpoTxt || "").trim() ? dr.despues : cuerpoTxt;
    b.innerHTML = resaltar(auds.length ? sinMarcaAudio(textoCuerpo1) : textoCuerpo1);
    if(tieneDespuesDraft && !String(cuerpoTxt || "").trim()){
      div.appendChild(nodoDrafts(dr.bloques));
      div.appendChild(b);
    } else {
      div.appendChild(b);
      if(m.clase === "agente" && dr.bloques.length){
        div.appendChild(nodoDrafts(dr.bloques));
        if(tieneDespuesDraft){
          var bDesp = document.createElement("div");
          bDesp.className = "cuerpo despues-draft";
          bDesp.innerHTML = resaltar(auds.length ? sinMarcaAudio(dr.despues) : dr.despues);
          div.appendChild(bDesp);
          nodosCuerpo.push(bDesp);
        }
      }
    }
    nodosCuerpo.unshift(b);
  }
  var destDeriv = destinoDerivadoDe(m);
  if(destDeriv){
    var dbar = document.createElement("div");
    dbar.className = "deriv-bar";
    var dbtn = document.createElement("button");
    dbtn.type = "button";
    dbtn.className = "deriv-ir";
    dbtn.dataset.irTab = destDeriv;
    dbtn.textContent = "ir a " + (typeof visibleTab === "function" ? visibleTab(destDeriv) : destDeriv) + " →";
    dbtn.addEventListener("click", function(e){
      e.stopPropagation();
      abrirTab(destDeriv);
    });
    dbar.appendChild(dbtn);
    div.appendChild(dbar);
  }
  if(acc && acc.lista.length) div.appendChild(nodoAcciones(m, acc.lista));
  if(ops && ops.lista.length) div.appendChild(nodoCajas(m, ops.lista));
  else if(af){ var nAf = nodoAutoFrenar(m, af); if(nAf) div.appendChild(nAf); }
  var dpcTxt = ops && ops.lista.length && ops.despues ? (auds.length ? sinMarcaAudio(ops.despues) : ops.despues) : "";
  if(dpcTxt){
    var dpc = document.createElement("div");
    dpc.className = "cuerpo despues-cajas";
    dpc.innerHTML = resaltar(dpcTxt);
    div.appendChild(dpc);
    if(m.clase === "agente") ponerCopiar(dpc);
  }
  if(m.clase === "agente" && m.tardes && m.tardes.length) div.appendChild(nodoTardes(m.tardes));
  var plAgente = [];
  auds.forEach(function(sa){ var p = playerAudio(sa, "escuchar"); div.appendChild(p); plAgente.push(p); });
  if(!auds.length && !destDeriv && audioEnCamino(m)){ var pc = playerEnCamino(); div.appendChild(pc); plAgente.push(pc); }
  if(audOcultoPorDefecto(m) && plAgente.length){
    var tog = botonAudioCabecera(m, plAgente[0]);
    var pintarTodos = function(){ plAgente.forEach(function(p){ p.style.display = plAgente[0].style.display; }); };
    tog.addEventListener("click", pintarTodos);
    pintarTodos();
    cab.appendChild(tog);
  }
  div.__msg = m;
  nodosCuerpo.forEach(function(elC){
    if(m.clase === "agente" && !destDeriv) ponerCopiar(elC);
    cargarImagenes(elC);
    cargarVideos(elC);
    cargarAudios(elC);
  });
  return div;
}

function nodoTardes(ts){
  var w = document.createElement("div");
  w.className = "tardes";
  w.style.cssText = "color:var(--gris);font-size:13px;opacity:.8;margin:6px 0 0 0";
  ts.forEach(function(t){
    if(!t || !String(t.texto || "").trim()) return;
    var l = document.createElement("div");
    var seg = t.latencia ? fmtTiempo(Math.round(t.latencia)) : "tarde";
    l.textContent = String(t.id || "") + " (" + seg + ", afuera por tiempo): " + String(t.texto);
    w.appendChild(l);
  });
  return w;
}

function pintarMsg(m, arriba){
  if(!arriba) adoptarVuelo(m);
  if(m.clase === "agente" && tieneCajaInteractiva(m) && purgarOpc() && !ctx.renderando) refrescarCajas();
  var oculto = m.clase === "yo" && esMensajeCaja(m.texto);
  if(deEstaTab(m.tema, temaActivo()) && lista && !oculto){
    var n = nodoMsg(m);
    n.dataset.clave = claveNodo(m); n.dataset.firma = firmaMsg(m);
    if(arriba){
      lista.insertBefore(n, lista.firstChild);
    } else {
      // 6949 + 7443: recorrido inverso desde el final para insercion O(1) en el caso comun (append cronologico)
      var tNuevo = fecha(m.iso), refSig = null;
      if(tNuevo){
        var cur = lista.lastElementChild;
        while(cur){
          if(cur.dataset && cur.dataset.clave){
            var tEx = fecha(cur.__msg && cur.__msg.iso);
            if(tEx && tEx > tNuevo) refSig = cur;
            else if(tEx) break;
          }
          cur = cur.previousElementSibling;
        }
      }
      if(refSig) lista.insertBefore(n, refSig); else lista.appendChild(n);
    }
  }
  if(!arriba && m.clase === "yo" && !ctx.renderando) refrescarCajas();
  if(!arriba && m.clase === "agente") spConfirmo(m);
  if(!ctx.renderando) sepDias();
  if(!arriba && vueloDe(temaActivo())) pintarVuelo();
}

function claveNodo(m){
  if(m.id !== undefined && m.id !== null && m.id !== "") return String(m.id);
  return m.clase + "|" + (m.iso || "") + "|" + String(m.texto || "").slice(0, 60);
}
function firmaMsg(m){
  if(m && !m.enviando && !m.audio && !m.audios && !m.tardes){
    var c = m._fC;
    if(c && c.clase === m.clase && c.texto === m.texto && c.iso === m.iso && c.quien === m.quien
       && c.tag === m.tag && c.nodo === m.nodo && c.disp === m.disp && c.modo === m.modo
       && c.tema === m.tema && c.dur === m.duracion_s && c.cuello === m.cuello
       && c.da === (m.derivado_a || null) && c.dd === (m.derivado_de || null)
       && c.opc === m.opciones && (!m.opciones || (m.opciones.length === c.opcL && m.opciones[c.opcL - 1] === c.opcU))
       && c.tr === m.tramos && (!m.tramos || (m.tramos.length === c.trL && m.tramos[c.trL - 1] === c.trU))){
      return c.val;
    }
  }
  try{
    var val = JSON.stringify([m.clase, m.texto, m.iso, m.quien, m.tag, m.nodo, m.disp, m.modo, m.tema,
                           m.duracion_s, m.cuello, !!m.enviando, m.audio || null, m.audios || null,
                           m.derivado_a || null, m.derivado_de || null,
                           m.opciones || null, m.tramos || null, m.tardes || null]);
    if(m && !m.enviando && !m.audio && !m.audios && !m.tardes){
      var ol = m.opciones ? m.opciones.length : 0, tl = m.tramos ? m.tramos.length : 0;
      m._fC = {clase: m.clase, texto: m.texto, iso: m.iso, quien: m.quien, tag: m.tag, nodo: m.nodo,
               disp: m.disp, modo: m.modo, tema: m.tema, dur: m.duracion_s, cuello: m.cuello,
               da: m.derivado_a || null, dd: m.derivado_de || null,
               opc: m.opciones, opcL: ol, opcU: ol ? m.opciones[ol - 1] : null,
               tr: m.tramos, trL: tl, trU: tl ? m.tramos[tl - 1] : null, val: val};
    }
    return val;
  }catch(x){ return String(Math.random()); }
}

function msgsVisibles(){
  return ctx.msgs.filter(function(m){
    return deEstaTab(m.tema, temaActivo()) && !(m.clase === "yo" && esMensajeCaja(m.texto));
  });
}

// 2149 {pestana} + 6965 {acelerar-chat-y-tablero}: cache de nodos e hidratacion incremental
var nodoCache = {}, NODO_CACHE_TOPE = 4000, renderSello = 0;
var RENDER_VENTANA_INICIAL = 40, RENDER_LOTE_HIDRATAR = 48;
var _hidratarPend = null, _hidratarTimer = null, _hidratarGen = 0, _hidChan = null, _hidCb = null;
var _renderCompletoProximo = false;
function _hidratarCancelar(){
  _hidratarGen++;
  _hidratarPend = null;
  _hidCb = null;
  if(_hidratarTimer){
    try{
      if(_hidratarTimer.rafId) cancelAnimationFrame(_hidratarTimer.rafId);
      if(_hidratarTimer.tId) clearTimeout(_hidratarTimer.tId);
    }catch(x){}
    _hidratarTimer = null;
  }
  perf.hidratando = 0;
}
function _hacerDiaSep(d){
  var s = document.createElement("div");
  s.className = "diasep"; s.setAttribute("data-dia", d);
  var t = document.createElement("span");
  t.textContent = etiquetaDia(d);
  s.appendChild(t);
  return s;
}
function _hidratarProgramar(demoraMs){
  if(!_hidratarPend || _hidratarTimer) return;
  var gen = _hidratarGen, disparo = false;
  var fn = function(){
    if(disparo) return;
    disparo = true;
    var h = _hidratarTimer;
    _hidratarTimer = null;
    if(h){
      try{ if(h.rafId) cancelAnimationFrame(h.rafId); if(h.tId) clearTimeout(h.tId); }catch(x){}
    }
    _hidratarPaso(gen);
  };
  if(demoraMs > 0){
    _hidratarTimer = {rafId: 0, tId: setTimeout(fn, demoraMs)};
  }else if(!document.hidden && typeof requestAnimationFrame === "function"){
    _hidratarTimer = {rafId: requestAnimationFrame(fn), tId: setTimeout(fn, 24)};
  }else if(typeof MessageChannel !== "undefined"){
    if(!_hidChan){
      _hidChan = new MessageChannel();
      _hidChan.port1.onmessage = function(){ var cb = _hidCb; _hidCb = null; if(cb) cb(); };
    }
    _hidCb = fn;
    _hidratarTimer = {rafId: 0, tId: 0, mc: true};
    _hidChan.port2.postMessage(0);
  }else{
    _hidratarTimer = {rafId: 0, tId: setTimeout(fn, 8)};
  }
}
function _hidratarPaso(gen, todoYa){
  var pend = _hidratarPend;
  if(!pend || pend.gen !== gen || !lista || normTema(temaActivo()) !== normTema(pend.tab)){
    _hidratarCancelar();
    return false;
  }
  if(!todoYa && selTxViva()){
    _hidratarProgramar(120);
    return false;
  }
  var prevBatch = ctx._dedBatch;
  ctx._dedBatch = ++ctx._dedBatchSeq;
  var huboCajas = false;
  try{
    var ahora = ahoraMs();
    while(pend && pend.gen === gen && (pend.desde > 0 || pend.hasta < pend.vis.length)){
      if(pend.desde > 0){
        var nuevoDesde = todoYa ? 0 : Math.max(0, pend.desde - RENDER_LOTE_HIDRATAR);
        var lote = pend.vis.slice(nuevoDesde, pend.desde);
        var primMsg = lista.querySelector(".msg[data-clave]");
        var prevSH = hist ? hist.scrollHeight : 0, prevST = hist ? hist.scrollTop : 0, estabaAbajo = pegadoAbajo();
        var frag = document.createDocumentFragment(), prevDia = "", ultDia = "";
        ctx.renderando = true;
        try{
          for(var li = 0; li < lote.length; li++){
            var m = lote[li], k = claveNodo(m), f = firmaMsg(m), n = nodoCache[k];
            if(n && n.dataset.firma === f){ n.__msg = m; adoptarCajas(n, m); }
            else { n = nodoMsg(m); n.dataset.clave = k; n.dataset.firma = f; }
            n.__visto = ahora;
            nodoCache[k] = n;
            if(m.clase === "agente" && tieneCajaInteractiva(m)) huboCajas = true;
            var d = n.getAttribute("data-dia") || "";
            if(prevDia && d && d !== prevDia) frag.appendChild(_hacerDiaSep(d));
            if(d){ prevDia = d; ultDia = d; }
            frag.appendChild(n);
          }
        } finally { ctx.renderando = false; }
        var refIns = primMsg || lista.firstChild;
        if(primMsg){
          var diaPrim = primMsg.getAttribute("data-dia") || "";
          var antSep = primMsg.previousElementSibling;
          var esAntSep = !!(antSep && antSep.className === "diasep");
          if(ultDia && diaPrim && ultDia !== diaPrim){
            if(esAntSep && antSep.getAttribute("data-dia") === diaPrim){ refIns = antSep; }
            else {
              if(esAntSep) lista.removeChild(antSep);
              frag.appendChild(_hacerDiaSep(diaPrim));
            }
          }else if(esAntSep){
            lista.removeChild(antSep);
          }
        }
        lista.insertBefore(frag, refIns);
        if(hist){
          var dh = hist.scrollHeight - prevSH;
          if(dh){
            ctx.aplicandoVista = true;
            try{
              if(estabaAbajo) hist.scrollTop = hist.scrollHeight;
              else hist.scrollTop = prevST + dh;
            } finally { ctx.aplicandoVista = false; }
          }
        }
        pend.desde = nuevoDesde;
      }else if(pend.hasta < pend.vis.length){
        var nuevoHasta = todoYa ? pend.vis.length : Math.min(pend.vis.length, pend.hasta + RENDER_LOTE_HIDRATAR);
        var loteD = pend.vis.slice(pend.hasta, nuevoHasta);
        var vueloEl = $("vuelo");
        var refFin = (vueloEl && vueloEl.parentNode === lista) ? vueloEl : null;
        var ultMsg = refFin ? refFin.previousElementSibling : lista.lastElementChild;
        while(ultMsg && !(ultMsg.dataset && ultMsg.dataset.clave)) ultMsg = ultMsg.previousElementSibling;
        var prevDiaD = ultMsg ? (ultMsg.getAttribute("data-dia") || "") : "";
        var fragD = document.createDocumentFragment();
        ctx.renderando = true;
        try{
          for(var di = 0; di < loteD.length; di++){
            var mD = loteD[di], kD = claveNodo(mD), fD = firmaMsg(mD), nD = nodoCache[kD];
            if(nD && nD.dataset.firma === fD){ nD.__msg = mD; adoptarCajas(nD, mD); }
            else { nD = nodoMsg(mD); nD.dataset.clave = kD; nD.dataset.firma = fD; }
            nD.__visto = ahora;
            nodoCache[kD] = nD;
            if(mD.clase === "agente" && tieneCajaInteractiva(mD)) huboCajas = true;
            var dD = nD.getAttribute("data-dia") || "";
            if(prevDiaD && dD && dD !== prevDiaD) fragD.appendChild(_hacerDiaSep(dD));
            if(dD) prevDiaD = dD;
            fragD.appendChild(nD);
          }
        } finally { ctx.renderando = false; }
        lista.insertBefore(fragD, refFin);
        pend.hasta = nuevoHasta;
      }
      if(!todoYa) break;
    }
    if(pend.desde <= 0 && pend.hasta >= pend.vis.length){
      var finTab = pend.tab;
      _hidratarPend = null;
      perf.hidratando = 0;
      podarNodoCache();
      if(huboCajas) refrescarCajas();
      var todasCola = lista.querySelectorAll(".msg[data-clave]");
      var colaDesdeH = Math.max(0, todasCola.length - CV_COLA_SIN_SALTEO);
      for(var chi = colaDesdeH; chi < todasCola.length; chi++) cvSoltarNodo(todasCola[chi]);
      if(normTema(temaActivo()) === normTema(finTab)) cvRepasar();
      return true;
    }
    _hidratarProgramar(0);
    return false;
  } finally {
    ctx._dedBatch = prevBatch;
  }
}
function hidratarAhora(){
  if(!_hidratarPend) return false;
  _hidCb = null;
  if(_hidratarTimer){
    try{
      if(_hidratarTimer.rafId) cancelAnimationFrame(_hidratarTimer.rafId);
      if(_hidratarTimer.tId) clearTimeout(_hidratarTimer.tId);
    }catch(x){}
    _hidratarTimer = null;
  }
  return _hidratarPaso(_hidratarGen, true);
}
// 7443: prioriza podar nodos desconectados del DOM y suelta su referencia `__msg` para liberar memoria en GC
function podarNodoCache(){
  var ks = Object.keys(nodoCache);
  if(ks.length <= NODO_CACHE_TOPE) return;
  var sobran = ks.length - NODO_CACHE_TOPE;
  var sueltos = ks.filter(function(k){ var n = nodoCache[k]; return !n || !n.isConnected; });
  sueltos.sort(function(a, b){ return ((nodoCache[a] && nodoCache[a].__visto) || 0) - ((nodoCache[b] && nodoCache[b].__visto) || 0); });
  var borrados = 0;
  for(var i = 0; i < sueltos.length && borrados < sobran; i++){
    var nd = nodoCache[sueltos[i]];
    if(nd && !nd.isConnected) nd.__msg = null;
    delete nodoCache[sueltos[i]];
    borrados++;
  }
  if(borrados < sobran){
    var rest = Object.keys(nodoCache);
    rest.sort(function(a, b){ return ((nodoCache[a] && nodoCache[a].__visto) || 0) - ((nodoCache[b] && nodoCache[b].__visto) || 0); });
    for(var j = 0; j < rest.length && borrados < sobran; j++){
      delete nodoCache[rest[j]];
      borrados++;
    }
  }
}

// Precalentado DOM en idle para pestañas en background: al tocar una pestaña `nodoCache` ya tiene sus nodos listos (0 red, ~1 ms).
var _precalCola = [], _precalTimer = null;
function _precalProgramar(demoraMs){
  if(!_precalCola.length || _precalTimer) return;
  var ric = root && root.requestIdleCallback;
  if(!demoraMs && typeof ric === "function"){
    var idIdle = ric.call(root, function(dl){
      _precalTimer = null;
      _precalPaso(dl);
    }, {timeout: 300});
    _precalTimer = {idle: idIdle, tId: 0};
  } else {
    _precalTimer = {idle: 0, tId: setTimeout(function(){ _precalTimer = null; _precalPaso(null); }, demoraMs || 24)};
  }
}
function _precalPaso(deadline){
  if(!_precalCola.length) return;
  if(document.hidden || _hidratarPend || selTxViva() || (typeof ctx.gestoVivo === "function" && ctx.gestoVivo())){
    _precalProgramar(80);
    return;
  }
  var t0 = ahoraMs(), presupuestoMs = 3.5, construidos = 0, act = normTema(temaActivo());
  while(_precalCola.length && construidos < 8 && (ahoraMs() - t0) < presupuestoMs){
    if(deadline && typeof deadline.timeRemaining === "function" && deadline.timeRemaining() < 1 && construidos > 0) break;
    var tab = _precalCola[0];
    if(!tab || tab === AUTO || tab === act){
      _precalCola.shift();
      continue;
    }
    var visTab = [];
    for(var i = ctx.msgs.length - 1; i >= 0 && visTab.length < RENDER_VENTANA_INICIAL; i--){
      var m = ctx.msgs[i];
      if(m && deEstaTab(m.tema, tab) && !(m.clase === "yo" && esMensajeCaja(m.texto))) visTab.push(m);
    }
    var faltoEnTab = false, prevRend = ctx.renderando;
    ctx.renderando = true;
    try{
      for(var j = 0; j < visTab.length; j++){
        var mj = visTab[j], k = claveNodo(mj), f = firmaMsg(mj), n = nodoCache[k];
        if(n && n.dataset.firma === f){
          n.__msg = mj;
          continue;
        }
        if(construidos >= 8 || (ahoraMs() - t0) >= presupuestoMs){
          faltoEnTab = true;
          break;
        }
        var nuevoN = nodoMsg(mj);
        nuevoN.dataset.clave = k;
        nuevoN.dataset.firma = f;
        nuevoN.__visto = ahoraMs();
        nodoCache[k] = nuevoN;
        construidos++;
      }
    } finally {
      ctx.renderando = prevRend;
    }
    if(!faltoEnTab) _precalCola.shift();
    else break;
  }
  if(construidos > 0) podarNodoCache();
  if(_precalCola.length) _precalProgramar(0);
}
function precalentarTab(tema){
  var t = normTema(tema || "");
  if(!t || t === AUTO || t === normTema(temaActivo())) return;
  var ix = _precalCola.indexOf(t);
  if(ix >= 0) _precalCola.splice(ix, 1);
  _precalCola.unshift(t);
  if(_precalCola.length > 24) _precalCola.length = 24;
  _precalProgramar(0);
}
function precalentarDomPestanas(temas){
  var listaT = Array.isArray(temas) ? temas : (ctx.tabs || []);
  var act = normTema(temaActivo());
  for(var i = listaT.length - 1; i >= 0; i--){
    var t = normTema(listaT[i]);
    if(!t || t === AUTO || t === act) continue;
    if(_precalCola.indexOf(t) < 0) _precalCola.push(t);
  }
  if(_precalCola.length > 24) _precalCola.length = 24;
  _precalProgramar(16);
}

// registro de salidas (qd3d)
var REG_SAL_TOPE = 120, REG_SAL_LS = "agente_reg_salidas", regSalidas = [], regTabVista = null;
function regOrigen(){
  try{
    return String(new Error().stack || "").split("\n").slice(2).map(function(l){
      var m = /at\s+([^\s(]+)/.exec(l); return m ? m[1] : "";
    }).filter(function(n){ return n && n.indexOf("/") < 0 && n !== "sincronizarLista" && n !== "regSalida" && n !== "regOrigen" && n !== "renderYa" && n !== "Object.perfMedir" && n !== "perfMedir" && !/^(Object\.)?(anonymous|<anonymous>)$/.test(n); })
      .slice(0, 4).join(" < ");
  }catch(x){ return ""; }
}
function regMotivo(k, tab, firma){
  var m = null;
  for(var i = 0; i < ctx.msgs.length; i++){ if(claveNodo(ctx.msgs[i]) === k){ m = ctx.msgs[i]; break; } }
  if(!m) return "fuera-de-msgs";
  if(firma && firmaMsg(m) !== firma) return "clave-ahora-de-otra-fila";
  if(m.clase === "yo" && esMensajeCaja(m.texto)) return "mensaje-de-caja";
  if(!deEstaTab(m.tema, tab)) return "otra-pestana:" + normTema(m.tema || "");
  return "filtrada";
}
function regSalida(tab, antes, despues, nodos){
  try{
    var filas = nodos.map(function(n){
      var k = n.dataset.clave, t = (n.__msg && n.__msg.texto) || (n.textContent || "");
      return {clave: k, motivo: regMotivo(k, tab, n.dataset.firma), texto: String(t).replace(/\s+/g, " ").slice(0, 60)};
    });
    regSalidas.push({ts: Date.now(), tab: tab, antes: antes, despues: despues, filas: filas.slice(0, 8),
                     sacadas: filas.length, origen: regOrigen()});
    if(regSalidas.length > REG_SAL_TOPE) regSalidas = regSalidas.slice(-REG_SAL_TOPE);
    try{ localStorage.setItem(REG_SAL_LS, JSON.stringify(regSalidas)); }catch(x){}
  }catch(x){}
}

function sincronizarLista(){
  if(!lista) return;
  var prevBatch = ctx._dedBatch;
  ctx._dedBatch = ++ctx._dedBatchSeq;
  try{
    var vis = msgsVisibles();
    vis.forEach(adoptarVuelo);
    var enLista = {}, prevDom = lista.querySelectorAll(".msg[data-clave]"), antesReg = prevDom.length;
    for(var pi = 0; pi < antesReg; pi++){
      var pn = prevDom[pi];
      enLista[pn.dataset.clave] = pn;
      if(!nodoCache[pn.dataset.clave]) nodoCache[pn.dataset.clave] = pn;
    }
    var tabReg = temaActivo(), cambiandoTab = (regTabVista !== null && regTabVista !== tabReg);
    var usarCompleto = _renderCompletoProximo;
    _renderCompletoProximo = false;
    var inicio = 0, fin = vis.length;
    if(!usarCompleto && vis.length > RENDER_VENTANA_INICIAL){
      var vAncla = (vistas && vistas[tabReg] && !vistas[tabReg].abajo && vistas[tabReg].ancla) ? String(vistas[tabReg].ancla) : null;
      var idxAncla = -1;
      if(vAncla){
        for(var ai = vis.length - 1; ai >= 0; ai--){
          if(String(vis[ai].id || "") === vAncla || claveNodo(vis[ai]) === vAncla){ idxAncla = ai; break; }
        }
      }
      var winIni = (idxAncla >= 0) ? Math.max(0, idxAncla - 12) : Math.max(0, vis.length - RENDER_VENTANA_INICIAL);
      var winFin = (idxAncla >= 0) ? Math.min(vis.length, Math.max(winIni + RENDER_VENTANA_INICIAL, idxAncla + 28)) : vis.length;
      if(!cambiandoTab){
        for(var kk = 0; kk < winIni; kk++){
          if(enLista[claveNodo(vis[kk])]){ winIni = kk; break; }
        }
        for(var kr = vis.length - 1; kr >= winFin; kr--){
          if(enLista[claveNodo(vis[kr])]){ winFin = kr + 1; break; }
        }
      }
      if(winIni > 0 || winFin < vis.length){
        var sinConstruir = 0;
        for(var wi = 0; wi < winIni; wi++){
          var km = claveNodo(vis[wi]);
          if(!enLista[km] && !nodoCache[km]){ if(++sinConstruir > 16) break; }
        }
        if(sinConstruir <= 16){
          for(var wf = winFin; wf < vis.length; wf++){
            var km2 = claveNodo(vis[wf]);
            if(!enLista[km2] && !nodoCache[km2]){ if(++sinConstruir > 16) break; }
          }
        }
        if(sinConstruir > 16){ inicio = winIni; fin = winFin; }
      }
    }
    _hidratarCancelar();
    var quiero = [], nuevos = 0, reusados = 0, ahora = ahoraMs(), hayCajasVis = false;
    for(var vi = inicio; vi < fin; vi++){
      var m = vis[vi], k = claveNodo(m), f = firmaMsg(m), n = enLista[k] || nodoCache[k];
      if(enLista[k]) delete enLista[k];
      if(n && n.dataset.firma === f){ n.__msg = m; adoptarCajas(n, m); reusados++; }
      else { n = nodoMsg(m); n.dataset.clave = k; n.dataset.firma = f; nuevos++; }
      if(m.clase === "agente" && tieneCajaInteractiva(m)) hayCajasVis = true;
      n.__visto = ahora;
      nodoCache[k] = n;
      quiero.push(n);
    }
    var sacados = 0, movidos = 0, sello = ++renderSello, perdidas = [], claves = {};
    for(var qi = 0; qi < quiero.length; qi++){
      quiero[qi].__sello = sello;
      claves[quiero[qi].dataset.clave] = true;
    }
    if(cambiandoTab || (antesReg === 0 && quiero.length > 0)){
      var chN = lista.firstChild, refExtra = null;
      while(chN){
        var sig = chN.nextSibling;
        if(chN.dataset && chN.dataset.clave){
          if(chN.__sello !== sello){
            if(!claves[chN.dataset.clave]) perdidas.push(chN);
            sacados++;
          }
          lista.removeChild(chN);
        }else if(chN.className === "diasep"){
          lista.removeChild(chN);
        }else if(!refExtra){
          refExtra = chN;
        }
        chN = sig;
      }
      var frag = document.createDocumentFragment(), prevDia = "";
      for(var fi = 0; fi < quiero.length; fi++){
        var nf = quiero[fi], df = nf.getAttribute("data-dia") || "";
        if(prevDia && df && df !== prevDia) frag.appendChild(_hacerDiaSep(df));
        if(df) prevDia = df;
        frag.appendChild(nf);
      }
      if(quiero.length) lista.insertBefore(frag, refExtra);
      movidos = quiero.length;
      ctx._sepDiasHecho = true;
    }else{
      for(var si = 0; si < antesReg; si++){
        var sn = prevDom[si];
        if(sn.__sello !== sello){
          if(!claves[sn.dataset.clave]) perdidas.push(sn);
          if(sn.parentNode === lista) lista.removeChild(sn);
          sacados++;
        }
      }
      var cur = lista.firstChild;
      for(var mi = 0; mi < quiero.length; mi++){
        var mn = quiero[mi];
        while(cur && cur !== mn && !(cur.dataset && cur.dataset.clave)) cur = cur.nextSibling;
        if(cur === mn){ cur = cur.nextSibling; continue; }
        lista.insertBefore(mn, cur);
        movidos++;
      }
      if(nuevos === 0 && sacados === 0 && movidos === 0) ctx._sepDiasHecho = true;
    }
    if(perdidas.length && regTabVista === tabReg) regSalida(tabReg, antesReg, quiero.length, perdidas);
    regTabVista = tabReg;
    if(nuevos > 0 || sacados > 0) podarNodoCache();
    var colaDesde = Math.max(0, quiero.length - CV_COLA_SIN_SALTEO);
    for(var ci = colaDesde; ci < quiero.length; ci++){ cvSoltarNodo(quiero[ci]); }
    perf.nodos = nuevos; perf.reusados = reusados; perf.sacados = sacados; perf.movidos = movidos;
    if(inicio > 0 || fin < vis.length){
      _hidratarPend = {gen: _hidratarGen, tab: tabReg, vis: vis, desde: inicio, hasta: fin};
      perf.hidratando = 1;
      _hidratarProgramar(0);
    }
    if(hayCajasVis){ purgarOpc(); refrescarCajas(); }
    for(var spi = inicio; spi < fin; spi++){
      if(vis[spi].clase === "agente") spConfirmo(vis[spi]);
    }
  } finally {
    ctx._dedBatch = prevBatch;
  }
}

function msgDeVuelo(m, v){
  if(!m || !v || m.clase !== "agente" || m.vueloProvisional) return false;
  var refV = v.ref || v.t || 0;
  if(fecha(m.iso) < refV - 2000) return false;
  if(m.ts_envio){
    var te = fecha(m.ts_envio);
    if(te > 0 && refV > 0 && te < refV - 15000) return false;
  }
  if(m.__reconcilioVivoRef && refV > 0 && m.__reconcilioVivoRef < refV - 15000) return false;
  if(m.tarea || esCierreTarea(m.texto)) return false;
  if(!(m.tag || v.listo)) return false;
  var tm = normTema(m.tag || m.tema || AUTO);
  var tv = normTema(v.tema || AUTO);
  if(tv === AUTO) return deEstaTab(tm, AUTO);
  return deEstaTab(tm, tv);
}
function adoptarVuelo(m, v){
  if(!m || m.clase !== "agente" || m.tramos) return;
  v = v || vueloDe(m.tag || m.tema);
  if(v && v.tramos && v.tramos.length && msgDeVuelo(m, v)) m.tramos = tramosSinFinal(v.tramos, m.texto);
}
function adoptarCajas(n, m){
  var c = n.querySelector(".opciones");
  if(c && c.dataset.clave){
    ctx.cajaMsg[c.dataset.clave] = m;
    var dMsg = diaBA(fecha(m && m.iso));
    if(dMsg) c.dataset.diaMsg = dMsg;
  }
}
function alFinal(){ abajo(); }
function restaurarVistas(){ if(selTxViva() || ctx.subioAMano) return false; return aplicarVista(); }

var ASENTAR_MS = 1500, asentarHasta = 0, asentarPendiente = false;
function asentarVista(){
  if(!hist || !lista) return false;
  if(selTxViva()) return false;
  if(ctx.subioAMano) return false;
  var conLayout = hist.clientHeight > 0 && (hist.scrollHeight > hist.clientHeight || !lista.querySelector(".msg"));
  if(!aplicarVista()) abajo();
  if(conLayout){ asentarPendiente = false; cvRepasar(); }
  return conLayout;
}

var cvAncho = -1;
function cvSoltarNodo(n){
  if(!n || !n.style) return;
  if(n.style.contentVisibility){ n.style.contentVisibility = ""; n.style.containIntrinsicSize = ""; }
}
function cvSoltar(){
  if(lista) [].forEach.call(lista.querySelectorAll(".msg[data-clave]"), cvSoltarNodo);
  Object.keys(nodoCache).forEach(function(k){ cvSoltarNodo(nodoCache[k]); });
  cvAncho = -1;
}
var CV_COLA_SIN_SALTEO = 24;
var cvAdentro = false;
function cvRepasar(){
  if(cvAdentro || !lista || !hist || !hist.clientHeight) return;
  var w = hist.clientWidth;
  if(w !== cvAncho){ cvSoltar(); cvAncho = w; return; }
  var todas = lista.querySelectorAll(".msg[data-clave]");
  var limiteCv = Math.max(0, todas.length - CV_COLA_SIN_SALTEO);
  var pend = [];
  for(var idx = 0; idx < todas.length; idx++){
    var n = todas[idx];
    if(idx >= limiteCv){
      if(n.style.contentVisibility) cvSoltarNodo(n);
      continue;
    }
    if(n.style.contentVisibility) continue;
    var h = n.getBoundingClientRect().height;
    if(h) pend.push([n, Math.round(h * 1000) / 1000]);
  }
  cvAdentro = true;
  try{ pend.forEach(function(x){
    x[0].style.containIntrinsicSize = "auto none auto " + x[1] + "px";
    x[0].style.contentVisibility = "auto";
  }); } finally { cvAdentro = false; }
}
function irDonde(forzar){
  if(forzar) subioAManoSoltar();
  asentarPendiente = true;
  asentarHasta = Date.now() + ASENTAR_MS;
  asentarVista();
  requestAnimationFrame(function(){ requestAnimationFrame(asentarVista); });
}
function ruidoso(e){
  var m = e && e.message;
  return !!m && m !== "401" && m !== "freno";
}
function sistema(t, clase){
  if(esEstadoTransitorio({clase: clase || "sistema", quien: "web", texto: t})) return;
  var pego = pegadoAbajo();
  var m = {clase: clase || "sistema", quien: "web", texto: t, iso: new Date().toISOString(),
           explicito: true, tema: temaActivo()};
  ctx.msgsCom.push(m); ctx.msgs.push(m); pintarMsg(m, false);
  if(pego) alFinal();
}

    function init() {
      try{ regSalidas = JSON.parse(localStorage.getItem(REG_SAL_LS) || "[]"); if(!Array.isArray(regSalidas)) regSalidas = []; }
      catch(x){ regSalidas = []; }
      if(lista) lista.addEventListener("load", function(e){
        var t = e.target;
        if(!t || t.tagName !== "IMG" || !t.closest) return;
        var n = t.closest(".msg[data-clave]") || t.closest(".msg");
        if(!n || !n.style.contentVisibility) return;
        cvSoltarNodo(n);
        requestAnimationFrame(cvRepasar);
      }, true);
      (function(){
        if(typeof ResizeObserver === "undefined" || !lista) return;
        var roRaf = 0;
        new ResizeObserver(function(){
          if(!(asentarPendiente || Date.now() < asentarHasta) || roRaf) return;
          roRaf = requestAnimationFrame(function(){ roRaf = 0; if(asentarPendiente || Date.now() < asentarHasta) asentarVista(); });
        }).observe(lista);
      })();
      document.addEventListener("visibilitychange", function(){ if(!document.hidden && asentarPendiente) asentarVista(); });
    }

    var api = {
      init: init,
      _hidratarCancelar: _hidratarCancelar,
      adoptarCajas: adoptarCajas,
      adoptarVuelo: adoptarVuelo,
      alFinal: alFinal,
      asentarVista: asentarVista,
      claveNodo: claveNodo,
      cvRepasar: cvRepasar,
      cvSoltar: cvSoltar,
      firmaMsg: firmaMsg,
      hidratarAhora: hidratarAhora,
      irDonde: irDonde,
      malMandar: malMandar,
      msgDeVuelo: msgDeVuelo,
      nodoAccMsg: nodoAccMsg,
      nodoMsg: nodoMsg,
      pintarMsg: pintarMsg,
      podarNodoCache: podarNodoCache,
      precalentarDomPestanas: precalentarDomPestanas,
      precalentarTab: precalentarTab,
      RE_DERIVADO_WEB: RE_DERIVADO_WEB,
      registroBorrar: function(){ regSalidas = []; regTabVista = null; try{ localStorage.removeItem(REG_SAL_LS); }catch(x){} },
      registroSalidas: function(){ return JSON.parse(JSON.stringify(regSalidas)); },
      restaurarVistas: restaurarVistas,
      ruidoso: ruidoso,
      sinMarcaMal: sinMarcaMal,
      sincronizarLista: sincronizarLista,
      sistema: sistema,
      tocarMal: tocarMal
    };
    Object.defineProperties(api, {
      _renderCompletoProximo: { get: function(){ return _renderCompletoProximo; }, set: function(v){ _renderCompletoProximo = v; }, enumerable: true },
      asentarHasta: { get: function(){ return asentarHasta; }, set: function(v){ asentarHasta = v; }, enumerable: true },
      asentarPendiente: { get: function(){ return asentarPendiente; }, set: function(v){ asentarPendiente = v; }, enumerable: true },
      nodoCache: { get: function(){ return nodoCache; }, set: function(v){ nodoCache = v; }, enumerable: true }
    });
    return api;
  }

  root.FlosChatRender = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
