// Mensaje en vuelo, tramos en stream, rastro, ETA y reconciliacion de respuestas vivas (Ola 1.5b, orden 7443).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosChatVuelo y es instanciado por web/modulos/chat.js.
(function (root) {
  "use strict";

  function crear(ctx, ch) {
    var AUTO = ctx.AUTO, QUIEN_AGENTE = ctx.QUIEN_AGENTE, lan = ctx.lan, lista = ctx.lista;
    var anclaMedir = ctx.anclaMedir, anclaPoner = ctx.anclaPoner, animPoner = ctx.animPoner, animSpinner = ctx.animSpinner;
    var deEstaTab = ctx.deEstaTab, desde = ctx.desde, esDirectTab = ctx.esDirectTab, esMensajeCaja = ctx.esMensajeCaja;
    var fecha = ctx.fecha, fmtTiempo = ctx.fmtTiempo, lanFetch = ctx.lanFetch, lidNuevo = ctx.lidNuevo;
    var marcaLetra = ctx.marcaLetra, modalMolde = ctx.modalMolde, normTema = ctx.normTema, notificarStream = ctx.notificarStream;
    var opcionesDe = ctx.opcionesDe, ordenCajaMsg = ctx.ordenCajaMsg, pegadoAbajo = ctx.pegadoAbajo;
    var puntajeFila = ctx.puntajeFila, puntuable = ctx.puntuable, render = ctx.render, reprogramar = ctx.reprogramar;
    var resaltar = ctx.resaltar, seguirAlFinal = ctx.seguirAlFinal, selBuzon = ctx.selBuzon, temaActivo = ctx.temaActivo;
    var votEscribir = ctx.votEscribir, votLan = ctx.votLan, votLeer = ctx.votLeer;

    var esCierreTarea = function(t){ return ch.esCierreTarea(t); };
    var mezclar = function(){ return ch.mezclar(); };
    var mandar = function(t, tm, cr, ts){ return ch.mandar(t, tm, cr, ts); };
    var alFinal = function(){ return ch.render.alFinal(); };
    var msgDeVuelo = function(m, v){ return ch.render.msgDeVuelo(m, v); };
    var adoptarVuelo = function(m, v){ return ch.render.adoptarVuelo(m, v); };
    var slugChat = function(t){ return ch.sync.slugChat(t); };
    var dirChat = function(t){ return ch.sync.dirChat(t); };
    var archivoChat = function(t){ return ch.sync.archivoChat(t); };
    var crudo = function(r, e){ return ch.sync.crudo(r, e); };
    var cargarChatTemaSuave = function(t){ return ch.sync.cargarChatTemaSuave(t); };
    var cargarComentarios = function(r){ return ch.sync.cargarComentarios(r); };
    var mezclarSiFalta = function(){ return ch.sync.mezclarSiFalta(); };

// ---------- mensaje en vuelo (facundo, 2026-09-13: "ver que pasa mientras espero") ----------
var GIRO = ["-", "\\", "|", "/"], VUELO_MAX_MS = 600000, VUELO_TECHO_MS = 3600000, VUELO_TECHO_DIRECT_MS = 24 * 3600 * 1000, VUELO_LISTO_MS = 30000, VUELO_LISTO_REINTENTO_MS = 2500, VUELO_GUARDANDO_MS = 25000;
var vuelo = null, vuelos = {}, vueloGiro = null, vueloPoll = null, etagEstado = null;
var vueloHidratando = false, vuelosHidratando = {}, vuelosHidratandoProm = {};
var VIVOS_TOPE = 30, VIVOS_VIDA_MS = 6 * 3600 * 1000;

function vueloActividad(tema, conProsa){
  var v = vueloDe(tema || temaActivo());
  if(v){
    var ahora = Date.now();
    v.ultAct = ahora;
    if(conProsa) v.ultProsaTs = ahora;
    return true;
  }
  return false;
}
function vueloTurnDone(tema, opts){
  var v = vueloDe(tema || temaActivo());
  if(!v) return false;
  var ahora = Date.now();
  v.turnDoneAt = ahora;
  v.esperandoComandante = !!(opts && opts.esperandoComandante);
  if(!v.esperandoComandante){
    vueloRefrescarChatListo(v, true);
  }
  return true;
}
function vueloServidorReiniciado(tema){
  var v = vueloDe(tema || temaActivo());
  if(!v) return false;
  v.activoReal = false;
  vueloRefrescarChatListo(v, true);
  if(!v.listo && !v.recuperando){
    v.listo = Date.now();
  }
  return true;
}
function textoVisibleDeVuelo(v){
  if(!v) return {texto: "", tramos: []};
  var bloques = [], vistosB = {}, tramosExtra = [];
  function sumarBloque(raw){
    var limp = typeof limpiarOpcionesDeTramoWeb === "function" ? limpiarOpcionesDeTramoWeb(raw) : String(raw || "");
    var t = String(limp || raw || "").trim();
    if(!t) return;
    var sinProto = t.split("\n").filter(function(l){ return !/^\s*»\s/.test(l); }).join("\n").trim();
    if(!sinProto) return;
    var k = typeof normTramo === "function" ? normTramo(sinProto).toLowerCase() : sinProto.toLowerCase();
    if(!k || vistosB[k]) return;
    for(var j = 0; j < bloques.length; j++){
      var kj = typeof normTramo === "function" ? normTramo(bloques[j]).toLowerCase() : bloques[j].toLowerCase();
      if(kj && kj.indexOf(k) >= 0) return;
      if(kj && k.indexOf(kj) >= 0){ bloques[j] = sinProto; vistosB[k] = true; return; }
    }
    vistosB[k] = true;
    bloques.push(sinProto);
  }
  (v.tramos || []).forEach(function(tr){
    if(!tr || !String(tr.texto || "").trim()) return;
    var tp = tipoTramo(tr);
    if(tp === "texto") sumarBloque(tr.texto);
    else if(tp === "hecho" || tp === "paso" || tp === "thinking") tramosExtra.push(tr);
  });
  try{
    var sv2 = window.FlosStreamV2 && window.FlosStreamV2.integracion;
    if(sv2 && typeof sv2.textoVisible === "function"){
      var sv2Txt = sv2.textoVisible(v.tema, v.id);
      if(sv2Txt) sumarBloque(sv2Txt);
    }
  }catch(x){}
  return {texto: bloques.join("\n\n").trim(), tramos: tramosExtra};
}
function esRespuestaDeVivo(m, mv){
  if(!m || !mv || m.clase !== "agente" || m.vueloProvisional) return false;
  if(m.tarea || esCierreTarea(m.texto)) return false;
  var tm = normTema(m.tag || m.tema || AUTO);
  var tv = normTema(mv.tema || AUTO);
  if(tv !== AUTO && tm !== AUTO && !deEstaTab(tm, tv) && !deEstaTab(tv, tm)) return false;
  var refV = mv.vueloRef || fecha(mv.ts_envio) || 0;
  if(m.ts_envio){
    var te = fecha(m.ts_envio);
    if(te > 0 && refV > 0 && Math.abs(te - refV) <= 15000) return true;
    if(te > 0 && refV > 0 && Math.abs(te - refV) > 15000) return false;
  }
  if(refV > 0 && fecha(m.iso) < refV - 2000) return false;
  if(typeof tramoDuplicaCuerpo === "function" && tramoDuplicaCuerpo(mv.texto, m.texto)) return true;
  var a = normTramo(mv.texto).toLowerCase(), b = normTramo(m.texto).toLowerCase();
  if(a.length >= 16 && b.indexOf(a.slice(0, 80)) >= 0) return true;
  return false;
}
function reconciliarVivos(reales){
  if(!ctx.msgsVivos.length) return [];
  var ahora = Date.now(), vivos = [];
  ctx.msgsVivos.forEach(function(mv){
    if(!mv || !mv.texto) return;
    if(mv.creadoEn && (ahora - mv.creadoEn) > VIVOS_VIDA_MS) return;
    var match = null;
    for(var i = 0; i < reales.length; i++){
      if(esRespuestaDeVivo(reales[i], mv)){ match = reales[i]; break; }
    }
    if(match){
      if(mv.vueloRef) match.__reconcilioVivoRef = mv.vueloRef;
      if((!match.tramos || !match.tramos.length) && mv.tramos && mv.tramos.length){
        match.tramos = tramosSinFinal(mv.tramos, match.texto);
      }
      return;
    }
    vivos.push(mv);
  });
  ctx.msgsVivos = vivos.slice(-VIVOS_TOPE);
  return ctx.msgsVivos.slice();
}
function preservarVueloVivo(v, motivo, techoIsoMs){
  if(!v) return null;
  for(var i = ctx.msgs.length - 1; i >= 0; i--){
    if(msgDeVuelo(ctx.msgs[i], v)) return null;
  }
  var ext = textoVisibleDeVuelo(v);
  if(!ext.texto) return null;
  var kTab = claveVueloTab(v.tema);
  var vid = String(v.id || v.ref || v.t || Date.now());
  var idVivo = "vivo:" + kTab + ":" + vid;
  var refMs = v.ref || v.t || Date.now();
  var tBase = v.ultProsaTs || Date.now();
  var isoMs = tBase;
  if(techoIsoMs && techoIsoMs > 0){
    isoMs = Math.max(Math.min(refMs, techoIsoMs - 1) + 1, Math.min(tBase, techoIsoMs - 1));
    if(isoMs >= techoIsoMs) isoMs = techoIsoMs - 1;
  }
  var mv = {
    id: idVivo,
    vivoId: vid,
    clase: "agente",
    quien: QUIEN_AGENTE,
    texto: ext.texto,
    iso: new Date(isoMs).toISOString(),
    ts_envio: v.iso || new Date(refMs).toISOString(),
    vueloRef: refMs,
    tema: normTema(v.tema || AUTO) || AUTO,
    tag: normTema(v.tema || AUTO) || AUTO,
    explicito: true,
    tramos: ext.tramos.length ? tramosSinFinal(ext.tramos, ext.texto) : null,
    enVivo: true,
    vueloProvisional: true,
    creadoEn: Date.now()
  };
  var existe = -1;
  for(var j = 0; j < ctx.msgsVivos.length; j++){
    if(ctx.msgsVivos[j].id === idVivo){ existe = j; break; }
  }
  if(existe >= 0) ctx.msgsVivos[existe] = mv;
  else ctx.msgsVivos.push(mv);
  if(ctx.msgsVivos.length > VIVOS_TOPE) ctx.msgsVivos = ctx.msgsVivos.slice(-VIVOS_TOPE);
  return mv;
}
function vueloRef(tema){
  var v = vueloDe(tema || temaActivo());
  if(!v) return 0;
  return Math.floor((v.inicio || v.ref || v.t || Date.now()) / 1000);
}
function vueloInfo(tema){
  var v = vueloDe(tema || temaActivo());
  if(!v) return null;
  var trs = Array.isArray(v.tramos) ? v.tramos : [];
  var tieneCajas = false;
  for(var i = 0; i < trs.length; i++){
    if(trs[i] && trs[i].tipo === "caja"){ tieneCajas = true; break; }
  }
  return {
    id: v.id !== undefined ? String(v.id) : "",
    tema: claveVueloTab(v.tema),
    t: Math.floor((v.t || Date.now()) / 1000),
    ref: Math.floor((v.ref || v.t || Date.now()) / 1000),
    inicio: v.inicio ? Math.floor(v.inicio / 1000) : 0,
    fase: faseTexto(undefined, v),
    palabra: v.palabra || "",
    paso: v.paso || "",
    modelo: v.modelo || "",
    tramosCount: trs.length,
    tieneCajas: tieneCajas,
    sv2Activo: !!(v.sv2 && v.sv2.activo),
    activoReal: !!v.activoReal,
    enCola: Number(v.enCola || 0),
    pendientesN: Number(v.pendientesN || 0),
    turnoAnteriorActivo: !!v.turnoAnteriorActivo
  };
}
function vuelosActivos(){
  return Object.keys(vuelos).filter(function(k){ return !!vuelos[k]; });
}
function claveEstado(cuerpo){
  var m = /^\s*tema\s+([\w\/#-]+)\s*:/i.exec(cuerpo || "");
  return m ? m[1].toLowerCase().replace(/\//g, "-").replace(/#/g, "~") : "auto";
}
function claveDeTema(tema){
  return (!tema || tema === AUTO) ? "auto" : slugChat(tema);
}
function claveVueloTab(tema){
  var t = normTema(tema || AUTO);
  return t || AUTO;
}
function vueloDe(tema){
  var t = claveVueloTab(tema || temaActivo());
  if(vuelos[t]) return vuelos[t];
  var ks = Object.keys(vuelos), mejor = null;
  for(var i = 0; i < ks.length; i++){
    var v = vuelos[ks[i]];
    if(v && deEstaTab(v.tema, t)){
      if(!mejor || (v.t || 0) >= (mejor.t || 0)) mejor = v;
    }
  }
  return mejor;
}
function hayVuelos(){
  return Object.keys(vuelos).length > 0;
}
function sincronizarVueloActivo(){
  vuelo = vueloDe(temaActivo());
  etagEstado = vuelo ? (vuelo.etag || null) : null;
  vueloHidratando = !!vuelosHidratando[claveVueloTab(temaActivo())];
  return vuelo;
}
function asegurarTimersVuelo(){
  if(hayVuelos()){
    if(!vueloGiro) vueloGiro = setInterval(vueloGirar, 120);
    if(!vueloPoll) vueloPoll = setInterval(vueloMirar, 1000);
  } else {
    if(vueloGiro){ clearInterval(vueloGiro); vueloGiro = null; }
    if(vueloPoll){ clearInterval(vueloPoll); vueloPoll = null; }
  }
}
function vueloIniciar(m, cuerpo){
  var t0 = fecha(m.iso) || Date.now();
  var temaV = normTema((m && m.tema) || temaActivo() || AUTO) || AUTO;
  var cl = claveEstado(cuerpo);
  if(cl === "auto" && temaV !== AUTO && (!cuerpo || !/^\s*tema\s+/i.test(cuerpo))) cl = claveDeTema(temaV);
  var kTab = claveVueloTab(temaV);
  var prev = vuelos[kTab];
  var preservado = null;
  if(prev && String(prev.id) !== String(m.id)){
    preservado = preservarVueloVivo(prev, "reemplazado", t0);
  }
  var v = {id: m.id, tema: temaV, iso: m.iso, t: t0, ultAct: t0, ultProsaTs: 0, ref: fecha(m.creado) || t0, clave: cl,
           etag: null, subprocesoSeq: 0, listoChatPed: false, vioActivoSrv: false, srvDijoInactivo: false,
           palabra: "", paso: null, eta: null, fin: 0, giro: 0, listo: 0, anim: animSpinner(),
           tramos: []};
  vuelos[kTab] = v;
  delete vuelosHidratando[kTab];
  delete vuelosHidratandoProm[kTab];
  sincronizarVueloActivo();
  if(!vuelo && deEstaTab(v.tema, temaActivo())) vuelo = v;
  asegurarTimersVuelo();
  if(preservado){ mezclar(); render(); }
  else pintarVuelo();
  reprogramar();
}
function vueloTerminar(tema){
  if(tema && typeof tema === "object" && tema.tema) tema = tema.tema;
  var temaFin = (tema === undefined || tema === null) ? claveVueloTab(temaActivo()) : claveVueloTab(tema);
  if(tema === undefined || tema === null){
    var act = claveVueloTab(temaActivo());
    if(vuelos[act]) delete vuelos[act];
    Object.keys(vuelos).forEach(function(k){
      if(vuelos[k] && (vuelos[k] === vuelo || deEstaTab(vuelos[k].tema, act))) delete vuelos[k];
    });
  } else {
    var kt = claveVueloTab(tema);
    delete vuelos[kt];
    Object.keys(vuelos).forEach(function(k){
      if(vuelos[k] && claveVueloTab(vuelos[k].tema) === kt) delete vuelos[k];
    });
  }
  sincronizarVueloActivo();
  asegurarTimersVuelo();
  var n = document.getElementById("vuelo");
  if(!vuelo && n) n.remove();
  else if(vuelo) pintarVuelo();
  notificarStream("vuelo-fin", temaFin);
  reprogramar();
}
function pintarVuelo(){
  sincronizarVueloActivo();
  var v = vuelo;
  var n = document.getElementById("vuelo");
  if(!v || !lista || !deEstaTab(v.tema, temaActivo())){ if(n) n.remove(); notificarStream("vuelo"); return; }
  var kTab = claveVueloTab(v.tema), idV = String(v.id !== undefined ? v.id : "");
  var sv2Int = window.FlosStreamV2 && window.FlosStreamV2.integracion;
  var usaSv2 = !!(sv2Int && typeof sv2Int.esActivoPara === "function" && sv2Int.esActivoPara(kTab));
  if(n && n.dataset.tema === kTab && n.dataset.vueloId && n.dataset.vueloId.indexOf("env:") === 0 && idV && idV.indexOf("env:") !== 0){
    n.dataset.vueloId = idV;
  } else if(n && (n.dataset.tema !== kTab || n.dataset.vueloId !== idV)){
    n.remove();
    n = null;
  }
  if(!n){
    n = document.createElement("div");
    n.id = "vuelo"; n.className = "msg agente vuelo" + (usaSv2 ? " sv2-active" : "");
    n.dataset.tema = kTab; n.dataset.vueloId = idV;
    n.innerHTML = ctx.vueloBloqueHtml();
    v.tramos.forEach(function(t){
      if(t && t.tipo && t.tipo !== "vacio" && String(t.texto || "").trim()) n.querySelector(".hilo").appendChild(nodoTramo(t));
    });
  } else if(usaSv2 && !n.classList.contains("sv2-active")){
    n.classList.add("sv2-active");
  }
  if(n.parentNode !== lista || lista.lastChild !== n) lista.appendChild(n);
  n.querySelector(".ts").textContent = " · " + desde(v.iso);
  var gi = n.querySelector(".giro");
  if(v.anim){ if(gi.dataset.anim !== v.anim.id || !ctx.animEls.some(function(x){ return x.el === gi; })) animPoner(gi, v.anim); }
  else gi.textContent = GIRO[v.giro % GIRO.length];
  var fs = n.querySelector(".fase"), ft = faseTexto(undefined, v);
  if(fs.textContent !== ft) faseCambiar(fs, ft);
  n.querySelector(".eta").textContent = etaTexto(undefined, v);
  vueloOcultarActivo();
  notificarStream("vuelo", kTab);
}

function normTramo(t){
  return String(t || "").replace(/^\s*\[[\w\/#-]+\]\s*/, "").replace(/\s+/g, " ").trim();
}
function limpiarOpcionesDeTramoWeb(txt){
  var s = String(txt || "");
  if(!s) return "";
  var od = opcionesDe(s);
  var base = (od && od.cuerpo !== null) ? String(od.cuerpo || "") : s;
  var lns = base.split("\n").filter(function(l){
    var t = l.trim();
    if(!t) return true;
    if(ctx.RE_OPCION.test(t) || /^(?:[-*]\s+)?\**OPCI[OÓ]N\s+[A-P]\b/i.test(t)) return false;
    return true;
  });
  return lns.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
function preservarStreamInmutableWeb(prevTxt, nuevoTxt, esDelta){
  var prev = String(prevTxt || "");
  var nuevo = String(nuevoTxt || "");
  if(!prev) return nuevo;
  if(!nuevo) return prev;
  if(nuevo.indexOf(prev) === 0) return nuevo;
  if(prev.indexOf(nuevo) === 0) return prev;
  var prevBase = prev.replace(/[.…\s]+$/, "");
  if(prevBase && prevBase.length >= 6 && nuevo.indexOf(prevBase) === 0) return nuevo;
  if(esDelta && nuevo.length < prev.length && prev.indexOf(nuevo) < 0){
    var prefN = nuevo.trim().slice(0, 24);
    if(prefN.length >= 16 && prev.indexOf(prefN) >= 0) return prev;
    if(/^\s*OPCI[OÓ]N\s+[A-P]\s*:/i.test(nuevo) && /OPCI[OÓ]N\s+[A-P]\s*:/i.test(prev)) return prev;
    return prev + nuevo;
  }
  return prev;
}
function tramoDuplicaCuerpo(tTexto, finalTxt){
  if(!tTexto || !finalTxt) return false;
  var aLimp = limpiarOpcionesDeTramoWeb(tTexto), bLimp = limpiarOpcionesDeTramoWeb(finalTxt);
  var a = normTramo(aLimp || tTexto), b = normTramo(bLimp || finalTxt);
  if(!a || !b) return false;
  if(a === b) return true;
  if(typeof ch !== "undefined" && ch && typeof ch.normTextoDedup === "function"){
    var ac = ch.normTextoDedup(aLimp || tTexto, "agente"), bc = ch.normTextoDedup(bLimp || finalTxt, "agente");
    if(ac && bc && ac === bc) return true;
  }
  var sa = opcionesDe(tTexto).cuerpo, sb = opcionesDe(finalTxt).cuerpo;
  var a2 = sa !== null ? normTramo(sa) : a, b2 = sb !== null ? normTramo(sb) : b;
  if(a2 && b2 && a2 === b2) return true;
  var aMin = a2 || a, bMin = b2 || b;
  var minLen = 12;
  if(aMin.length >= minLen && bMin.indexOf(aMin) >= 0) return true;
  if(aMin.length > bMin.length + 20) return false;
  if(bMin.length >= minLen && aMin.indexOf(bMin) >= 0) return true;
  var prefA = aMin.slice(0, 120);
  if(prefA.length >= minLen && bMin.indexOf(prefA) >= 0 && bMin.length + 20 >= aMin.length) return true;
  return false;
}
function tipoTramo(t){
  if(!t) return "texto";
  if(t.tipo === "hecho") return "hecho";
  if(t.tipo === "paso") return "paso";
  if(t.tipo === "caja") return "caja";
  if(t.tipo === "thinking") return "thinking";
  return (!t.tipo || t.tipo === "texto") ? "texto" : null;
}
function nodoTramo(t){
  var d = document.createElement("div");
  var tipo = tipoTramo(t) || "texto", apagado = tipo === "hecho" || tipo === "paso";
  if(tipo === "caja"){
    d.className = "tramo caja opciones llegando";
    var b = document.createElement("button");
    b.type = "button"; b.setAttribute("aria-disabled", "true"); b.className = "opc " + String(t.letra || "");
    b.innerHTML = '<span class="l"></span><span class="t"></span>';
    b.querySelector(".l").textContent = String(t.letra || "");
    b.querySelector(".t").textContent = String(t.texto || "");
    b.dataset.letra = String(t.letra || ""); b.dataset.varias = "1"; marcaLetra(b);
    b.title = "llegando las demas: se toca cuando termine la ronda";
    if(puntuable(t.texto)) b.appendChild(puntajeFila(t.tema || (vuelo && vuelo.tema) || temaActivo(), String(t.letra || ""), String(t.texto || "")));
    d.appendChild(b);
    return d;
  }
  if(tipo === "thinking"){
    d.className = "tramo thinking" + (t.delta ? " vivo" : "");
    d.dataset.i = String(t.i !== undefined ? t.i : "");
    var det = document.createElement("details");
    det.className = "thinking-bloque";
    det.open = !!t.delta;
    var sum = document.createElement("summary");
    sum.className = "thinking-resumen";
    sum.textContent = "› pensamiento";
    var cont = document.createElement("div");
    cont.className = "thinking-contenido";
    cont.textContent = String(t.texto || "");
    det.appendChild(sum);
    det.appendChild(cont);
    d.appendChild(det);
    return d;
  }
  d.className = "tramo " + tipo + (t.i === 0 && !apagado ? " entendi" : "") + (t.delta ? " vivo" : "");
  d.dataset.i = String(t.i !== undefined ? t.i : "");
  if(apagado) d.textContent = String(t.texto || "");
  else d.innerHTML = resaltar(String(t.texto || ""));
  return d;
}
function vueloTramos(listaT, vTarget){
  var v = vTarget || vueloDe(temaActivo()) || vuelo;
  if(!v || !Array.isArray(listaT)) return 0;
  var kTab = claveVueloTab(v.tema);
  if(vuelos[kTab] && vuelos[kTab] !== v) return 0;
  var visible = deEstaTab(v.tema, temaActivo()) && (!vuelo || vuelo === v);
  var n = visible ? document.getElementById("vuelo") : null;
  if(n && n.dataset.tema && n.dataset.tema !== kTab) n = null;
  var hilo = n && n.querySelector(".hilo"), nuevos = 0;
  var pego = visible ? pegadoAbajo() : false, ancla = (visible && !pego) ? anclaMedir() : null;
  for(var k = 0; k < v.tramos.length && k < listaT.length; k++){
    var tk = listaT[k], vk = v.tramos[k];
    if(tk && vk && (tk.delta || vk.delta) && (tk.tipo === "texto" || tk.tipo === "thinking") && (vk.tipo === "texto" || vk.tipo === "thinking")){
      var txtNuevo = String(tk.texto || "");
      if(txtNuevo !== String(vk.texto || "") || !!tk.delta !== !!vk.delta){
        vk.texto = preservarStreamInmutableWeb(vk.texto, txtNuevo, !!tk.delta);
        vk.delta = !!tk.delta;
        if(vk.tipo === "texto" && String(vk.texto || "").trim()) v.ultProsaTs = Date.now();
        if(hilo){
          var nk = hilo.querySelector('.tramo[data-i="' + k + '"]') || hilo.children[k];
          if(nk){
            nk.className = "tramo " + vk.tipo + (vk.i === 0 && vk.tipo === "texto" ? " entendi" : "") + (vk.delta ? " vivo" : "");
            if(vk.tipo === "thinking"){
              var cont = nk.querySelector(".thinking-contenido");
              if(cont) cont.textContent = vk.texto;
              else nk.textContent = vk.texto;
            } else {
              nk.innerHTML = resaltar(vk.texto);
            }
          }
        }
        nuevos++;
      }
    }
  }
  for(var i = v.tramos.length; i < listaT.length; i++){
    var t = listaT[i], tipo = tipoTramo(t);
    if(!tipo || !String(t.texto || "").trim()) { v.tramos.push({i: i, tipo: "vacio", texto: ""}); continue; }
    if(t.pestana && normTema(t.pestana) !== normTema(v.tema)) { v.tramos.push({i: i, tipo: "vacio", texto: ""}); continue; }
    var copia = {i: i, tipo: tipo, texto: String(t.texto), tema: v.tema};
    if(t.letra) copia.letra = String(t.letra);
    if(t.voto) copia.voto = String(t.voto);
    if(t.etapa) copia.etapa = String(t.etapa);
    if(t.delta) copia.delta = true;
    v.tramos.push(copia);
    if(tipo === "texto" && String(copia.texto || "").trim()) v.ultProsaTs = Date.now();
    if(hilo) hilo.appendChild(nodoTramo(copia));
    nuevos++;
  }
  if(visible){
    if(nuevos && pego) alFinal();
    else if(nuevos && ancla) anclaPoner(ancla);
    vueloOcultarActivo();
  }
  return nuevos;
}
function coincideAccionVuelo(textoTramo, ft){
  if(!textoTramo || !ft) return false;
  var a = normTramo(textoTramo).toLowerCase().replace(/\.+$/, "").trim();
  var b = normTramo(ft).toLowerCase().replace(/\.+$/, "").trim();
  if(!a || !b) return false;
  if(a === b) return true;
  var col = b.indexOf(":");
  var bAcc = (col >= 0 ? b.slice(col + 1) : b).trim();
  if(bAcc && (bAcc === a || (a.length >= 4 && bAcc.indexOf(a) >= 0) || (bAcc.length >= 4 && a.indexOf(bAcc) >= 0))) return true;
  if(a.length >= 4 && b.indexOf(a) >= 0) return true;
  return false;
}
function vueloOcultarActivo(){
  var n = document.getElementById("vuelo");
  if(!n) return;
  var hilo = n.querySelector(".hilo");
  if(!hilo) return;
  var ft = faseTexto();
  var grises = hilo.querySelectorAll(".tramo.hecho, .tramo.paso");
  for(var j = 0; j < grises.length; j++){
    if(grises[j].classList.contains("oculto-vuelo")){
      grises[j].classList.remove("oculto-vuelo");
      grises[j].style.display = "";
    }
  }
  if(!ft || !grises.length) return;
  var ult = grises[grises.length - 1];
  if(coincideAccionVuelo(ult.textContent, ft)){
    ult.classList.add("oculto-vuelo");
    ult.style.display = "none";
  }
}
function tramosSinFinal(tramos, final){
  var l = (tramos || []).filter(function(t){ return t && tipoTramo(t) && tipoTramo(t) !== "caja" && String(t.texto || "").trim(); });
  if(!l.length) return null;
  var tieneHecho = l.some(function(t){ return tipoTramo(t) === "hecho"; });
  if(!tieneHecho){
    l = l.filter(function(t){
      if(tipoTramo(t) !== "texto") return true;
      return !tramoDuplicaCuerpo(t.texto, final);
    });
  } else {
    var ult = -1;
    for(var i = 0; i < l.length; i++) if(tipoTramo(l[i]) === "texto") ult = i;
    if(ult >= 0 && tramoDuplicaCuerpo(l[ult].texto, final)){
      l = l.slice(0, ult).concat(l.slice(ult + 1));
    }
  }
  return l.length ? l : null;
}

// 1931: menu del rastro
var rastroM = null, rastroT = null, rastroSub = null;
function rastroMenu(t){
  if(!t || !t.texto) return false;
  rastroT = t;
  if(!rastroM) rastroM = modalMolde({id: "rastromenu", z: 44, sinServer: true});
  var cu = document.createElement("div");
  var f = document.createElement("div");
  f.className = "rmfrase"; f.textContent = t.texto;
  cu.appendChild(f);
  var ta = document.createElement("textarea");
  ta.placeholder = "preguntame por este paso";
  ta.setAttribute("autocomplete", "off"); ta.setAttribute("autocapitalize", "off"); ta.setAttribute("spellcheck", "false");
  cu.appendChild(ta);
  var botones = [];
  if(t.voto){
    botones.push({tipo: "term", txt: "más de esto", accion: function(m){ rastroVoto("mas", m); }});
    botones.push({tipo: "term", txt: "menos de esto", accion: function(m){ rastroVoto("menos", m); }});
  }
  botones.push({tipo: "term", txt: "preguntar", accion: function(m){ rastroPreguntar(ta.value, m); }});
  return rastroM.abrir({titulo: t.tipo === "hecho" ? "este comando" : "este paso", cuerpo: cu, botones: botones});
}
function rastroVoto(tipo, m){
  var t = rastroT;
  if(!t || !t.voto || ["mas", "menos"].indexOf(tipo) < 0) return false;
  var pend = votLeer("rastro_pend", []);
  if(!Array.isArray(pend)) pend = [];
  pend.push({id: lidNuevo(), tipo: tipo, frase: t.voto, ts: Date.now()});
  votEscribir("rastro_pend", pend);
  if(m) m.estado(tipo === "mas" ? "anotado: sale más seguido" : "anotado: sale menos seguido");
  rastroSubir();
  setTimeout(function(){ if(rastroM) rastroM.cerrar(false); }, 1200);
  return true;
}
function rastroPreguntar(texto, m){
  texto = String(texto || "").trim();
  if(!texto){ if(m) m.estado("escribí algo primero"); return false; }
  mandar("sobre este paso (`" + (rastroT ? rastroT.texto : "") + "`): " + texto);
  if(m) m.estado("va al chat");
  setTimeout(function(){ if(rastroM) rastroM.cerrar(false); }, 600);
  return true;
}
function rastroSubir(){
  if(rastroSub) return rastroSub;
  var pend = votLeer("rastro_pend", []);
  if(!Array.isArray(pend) || !pend.length) return Promise.resolve(true);
  function sacar(){
    var ids = {};
    pend.forEach(function(r){ ids[r.id] = true; });
    var q = votLeer("rastro_pend", []);
    votEscribir("rastro_pend", (Array.isArray(q) ? q : []).filter(function(r){ return !ids[r.id]; }));
  }
  rastroSub = votLan().then(function(base){
    if(!base) throw new Error("sin lan");
    return lanFetch(base + "/votos/etapas", {method: "POST", cache: "no-store", body: JSON.stringify({gustos: pend}),
                    headers: {"authorization": "Bearer " + ctx.token, "content-type": "application/json"}});
  }).then(function(r){
    if(!r || !r.ok) throw new Error("http " + (r && r.status));
    sacar(); return true;
  }, function(){ return selBuzon("etapas-gustos", pend).then(function(){ sacar(); return true; }); })
    .catch(function(){ return false; })
    .then(function(ok){ rastroSub = null; return ok; });
  return rastroSub;
}

function faseTexto(ahora, v){
  v = v || vuelo || (typeof vueloDe === "function" && typeof temaActivo === "function" ? vueloDe(temaActivo()) : null);
  if(!v) return "";
  return v.paso || v.palabra || "";
}
var ETA_SUBE_MS = 1500;
var ETA_DESFASE_MS = 3000;
var ETA_CLAVADO_MS = 1000;
function etaFin(inicio, eta, ahora, v){
  v = v || vuelo || (typeof vueloDe === "function" && typeof temaActivo === "function" ? vueloDe(temaActivo()) : null);
  if(!v) return;
  var fin = inicio + eta * 1000;
  if(v.reest && ahora !== undefined && fin < v.fin && fin <= ahora + ETA_CLAVADO_MS) return;
  if(!v.fin || fin < v.fin || fin > v.fin + ETA_SUBE_MS) v.fin = fin;
}
function etaReestimar(ahora, v){
  v = v || vuelo || (typeof vueloDe === "function" && typeof temaActivo === "function" ? vueloDe(temaActivo()) : null);
  if(!v || !v.fin || ahora < v.fin + ETA_CLAVADO_MS) return false;
  var base = v.base || v.t, trans = (ahora - base) / 1000;
  var quedan = (v.recientes || []).filter(function(x){ return x > trans + 1; }).sort(function(a, b){ return a - b; });
  var total = trans + Math.max(5, trans * 0.25);
  if(quedan.length){
    var i = 0.75 * (quedan.length - 1), lo = Math.floor(i), hi = Math.min(lo + 1, quedan.length - 1);
    total = quedan[lo] + (quedan[hi] - quedan[lo]) * (i - lo);
  }
  v.fin = base + Math.max(total, trans + 2) * 1000;
  v.reest = (v.reest || 0) + 1;
  return true;
}
function etaFalta(ahora, v){
  v = v || vuelo || (typeof vueloDe === "function" && typeof temaActivo === "function" ? vueloDe(temaActivo()) : null);
  if(!v || !v.fin) return null;
  ahora = ahora === undefined ? Date.now() : ahora;
  etaReestimar(ahora, v);
  return Math.max(1, Math.ceil((v.fin - ahora) / 1000));
}
function etaTexto(ahora, v){
  var f = etaFalta(ahora, v);
  return f === null ? "" : " " + fmtTiempo(f);
}
function vueloGirar(){
  Object.keys(vuelos).forEach(function(k){
    if(vuelos[k]) vuelos[k].giro++;
  });
  sincronizarVueloActivo();
  if(!vuelo || document.hidden) return;
  var vEl = document.getElementById("vuelo");
  if(vEl && vEl.classList.contains("sv2-active")) return;
  var g = vEl && vEl.querySelector(".giro");
  if(g && !vuelo.anim) g.textContent = GIRO[vuelo.giro % GIRO.length];
  var e = vEl && vEl.querySelector(".eta"), t = etaTexto(undefined, vuelo);
  if(e && e.textContent !== t) e.textContent = t;
  var f = vEl && vEl.querySelector(".fase"), ft = faseTexto(undefined, vuelo);
  if(f && f.textContent !== ft) faseCambiar(f, ft);
}
function faseCambiar(f, ft){
  var pego = pegadoAbajo(), ancla = pego ? null : anclaMedir(), h0 = f.offsetHeight;
  f.textContent = ft;
  vueloOcultarActivo();
  if(f.offsetHeight === h0) return;
  if(pego) alFinal();
  else if(ancla) anclaPoner(ancla);
}
function vueloRefrescarChatListo(v, forzarFresco){
  if(!v || (!ctx.token && !ctx.apiStub)) return;
  var tListo = v.tema;
  v.listoUltFetch = Date.now();
  if(!tListo || tListo === AUTO || ctx.apiStub) return;
  if(forzarFresco){
    try{
      delete ch.sync.etagChat[dirChat(tListo) + "/index.json"];
      delete ch.sync.etagChat[archivoChat(tListo)];
      delete ch.sync.chatTabUltFetch[normTema(tListo)];
    }catch(x){}
  }
  if(typeof cargarChatTemaSuave === "function"){
    cargarChatTemaSuave(tListo).then(function(){
      if(mezclarSiFalta()){ var pg = seguirAlFinal(); render(); if(pg) alFinal(); }
    }).catch(function(){});
  }
  if(forzarFresco && typeof cargarComentarios === "function"){
    cargarComentarios(false).catch(function(){});
  }
}
function vueloExpirarSiCorresponde(v, ahora){
  if(!v) return false;
  ahora = ahora === undefined ? Date.now() : ahora;
  if(vueloContestadoDe(v)) return true;
  if(v.listo){
    if(ahora - v.listo <= VUELO_LISTO_MS){
      if(!v.listoUltFetch || (ahora - v.listoUltFetch) >= VUELO_LISTO_REINTENTO_MS){
        vueloRefrescarChatListo(v, true);
      }
      return false;
    }
    var presL = preservarVueloVivo(v, "listo-timeout");
    var tFinL = v.tema;
    vueloTerminar(tFinL);
    if(presL){ mezclar(); render(); }
    vueloRefrescarChatListo({tema: tFinL}, true);
    return true;
  }
  if(v.turnDoneAt && !v.esperandoComandante){
    var refCada = v.activoReal ? 5000 : VUELO_LISTO_REINTENTO_MS;
    if(!v.listoUltFetch || (ahora - v.listoUltFetch) >= refCada){
      vueloRefrescarChatListo(v, true);
    }
    if(!v.activoReal && !v.recuperando && (ahora - v.turnDoneAt) > VUELO_GUARDANDO_MS){
      var presG = preservarVueloVivo(v, "guardando-timeout");
      var tFinG = v.tema;
      vueloTerminar(tFinG);
      if(presG){ mezclar(); render(); }
      vueloRefrescarChatListo({tema: tFinG}, true);
      return true;
    }
  }
  var esDirV = typeof esDirectTab === "function" && esDirectTab(v.tema);
  var techoMs = esDirV ? VUELO_TECHO_DIRECT_MS : VUELO_TECHO_MS;
  var faseLargaDir = (v.fase === "modelo" || v.fase === "recuperando");
  var tBaseV = Math.min(v.t || ahora, ahora);
  var ultActV = Math.min(v.ultAct || tBaseV, ahora);
  var vivoPorSrv = !!(v.activoReal || (esDirV && faseLargaDir && !v.srvDijoInactivo));
  var sinAct = !vivoPorSrv && (ahora - ultActV) > VUELO_MAX_MS;
  var pasoTecho = (ahora - tBaseV) > techoMs && !v.activoReal;
  if(sinAct || pasoTecho){
    var presT = preservarVueloVivo(v, "timeout");
    var tFinT = v.tema;
    vueloTerminar(tFinT);
    if(presT){ mezclar(); render(); }
    vueloRefrescarChatListo({tema: tFinT}, true);
    return true;
  }
  return false;
}
function recibirEstado(e, ahora, vTarget){
  var v = vTarget || vuelo || (typeof vueloDe === "function" && typeof temaActivo === "function" ? vueloDe(temaActivo()) : null);
  if(!v || !e) return false;
  if(e.tema && typeof normTema === "function" && typeof deEstaTab === "function"){
    var eTema = normTema(e.tema);
    var autoVal = typeof AUTO !== "undefined" ? AUTO : "auto";
    if(eTema && eTema !== autoVal && v.tema !== autoVal && !deEstaTab(eTema, v.tema) && !deEstaTab(v.tema, eTema)) return false;
  }
  if(e.clave){
    var eClave = String(e.clave).toLowerCase();
    var vClave = String(v.clave || "").toLowerCase();
    var cTema = typeof claveDeTema === "function" ? claveDeTema(v.tema) : vClave;
    if(eClave && vClave && eClave !== vClave && cTema !== eClave) return false;
  }
  var pendN = Number(e.pendientes_n || 0) || 0;
  var enColaN = Number(e.en_cola || 0) || 0;
  var tieneBoolActivo = (typeof e.activo_real === "boolean");
  var srvActivoReal = !!(e.activo_real || pendN > 0 || (e.sv2 && e.sv2.activo));
  ahora = ahora === undefined ? Date.now() : ahora;
  if(e.ts_inicio && e.ts_inicio * 1000 < v.ref - 15000){
    if(srvActivoReal || e.turno_anterior_activo){
      v.ultAct = ahora;
      v.activoReal = true;
      v.vioActivoSrv = true;
      v.srvDijoInactivo = false;
      v.pendientesN = Math.max(pendN, 1);
      v.enCola = enColaN;
      v.turnoAnteriorActivo = true;
      var modAnt = e.turno_anterior_modelo || e.modelo || (e.sv2 && e.sv2.modelo) || "";
      if(modAnt && !v.modelo) v.modelo = modAnt;
      var sufCol = enColaN > 0 ? (" (+" + enColaN + " en cola)") : " (en cola)";
      if(!v.palabra || v.palabra === "recibido" || /^atendiendo turno anterior/i.test(v.palabra)){
        v.palabra = "atendiendo turno anterior" + (modAnt ? (" · " + modAnt) : "") + sufCol + "…";
      }
      if(typeof deEstaTab !== "function" || typeof temaActivo !== "function" || deEstaTab(v.tema, temaActivo())) pintarVuelo();
      return true;
    }
    if(tieneBoolActivo && !e.recuperando){
      v.activoReal = false;
      v.srvDijoInactivo = true;
      if(v.vioActivoSrv && !v.listo){
        v.listo = ahora;
        if(!v.listoChatPed){
          v.listoChatPed = true;
          vueloRefrescarChatListo(v, true);
        }
      }
    }
    return false;
  }
  var esFinal = (e.fase === "listo" || e.fase === "sin claude");
  if(v.listo && !esFinal && !srvActivoReal && (!e.ts_inicio || e.ts_inicio * 1000 <= (v.ref || v.t || 0) + 2000)) return false;
  if(e.ts && v.ultTs && Number(e.ts) < Number(v.ultTs) && !esFinal) return false;
  var mismoPre = !!(e.ts && v.ultTs && Number(e.ts) === Number(v.ultTs));
  var trAntes = v.tramos ? v.tramos.length : 0;
  var trNuevos = Array.isArray(e.tramos) ? e.tramos.length : 0;
  var srvPid = Number(e.server_pid || 0) || 0;
  var pidCambio = !!(srvPid > 0 && v.serverPid > 0 && srvPid !== v.serverPid);
  if(srvPid > 0) v.serverPid = srvPid;
  v.recuperando = !!e.recuperando;
  if(srvActivoReal || esFinal || !mismoPre || trNuevos > trAntes || (e.fase && e.fase !== v.fase)){
    v.ultAct = ahora;
  }
  v.activoReal = srvActivoReal && !esFinal;
  if(v.activoReal){
    v.vioActivoSrv = true;
    v.srvDijoInactivo = false;
  } else if(tieneBoolActivo && !e.recuperando && !e.turno_anterior_activo){
    v.srvDijoInactivo = true;
  }
  if((pidCambio || (tieneBoolActivo && v.vioActivoSrv && !esFinal)) && !srvActivoReal && !e.recuperando && !e.turno_anterior_activo){
    vueloServidorReiniciado(v.tema);
  }
  v.pendientesN = pendN;
  v.enCola = enColaN;
  v.turnoAnteriorActivo = !!e.turno_anterior_activo;
  if(e.sv2 && typeof e.sv2 === "object"){
    v.sv2 = e.sv2;
    if(e.sv2.activo){
      if(e.sv2.modelo && !v.modelo) v.modelo = e.sv2.modelo;
      if(e.sv2.t_inicio_turno){
        var sv2IniMs = Number(e.sv2.t_inicio_turno) * 1000;
        if(sv2IniMs > 0) v.inicio = v.inicio ? Math.min(v.inicio, sv2IniMs) : sv2IniMs;
      }
    }
  }
  if(e.tramos && typeof vueloTramos === "function") vueloTramos(e.tramos, v);
  v.palabra = e.palabra || e.fase || v.palabra;
  v.paso = e.paso ? String(e.paso) : null;
  if(e.fase === "modelo"){
    v.modelo = e.modelo || v.modelo || e.palabra;
    v.accion = e.accion || null;
  } else {
    if(e.turno_anterior_modelo && !v.modelo) v.modelo = e.turno_anterior_modelo;
    v.accion = null;
  }
  v.fase = e.fase;
  if(e.ts){ var d = ahora - e.ts * 1000; if(v.desfase === undefined || v.desfase === null || d < v.desfase) v.desfase = d; }
  var corr = Math.abs(v.desfase || 0) > ETA_DESFASE_MS ? v.desfase : 0;
  if(e.ts_inicio){
    var iniMs = e.ts_inicio * 1000;
    v.inicio = v.inicio ? Math.min(v.inicio, iniMs) : iniMs;
  }
  v.base = (v.inicio || v.t) + corr;
  if(e.recientes_s && e.recientes_s.length) v.recientes = e.recientes_s;
  var mismo = e.ts && v.ultTs && Number(e.ts) === Number(v.ultTs);
  if(e.ts) v.ultTs = Math.max(Number(v.ultTs || 0), Number(e.ts));
  if(!mismo && (e.eta_respuesta_s || e.eta_s)){ v.eta = e.eta_respuesta_s || e.eta_s; etaFin(v.base, v.eta, ahora, v); }
  if(esFinal && !v.listo && !(srvActivoReal && pendN > 0)){
    v.listo = Date.now();
    if(!v.listoChatPed){
      v.listoChatPed = true;
      vueloRefrescarChatListo(v, true);
    }
  }
  if(typeof deEstaTab !== "function" || typeof temaActivo !== "function" || deEstaTab(v.tema, temaActivo())) pintarVuelo();
  return true;
}
function mirarUnVuelo(v){
  if(!v) return;
  var kTab = claveVueloTab(v.tema);
  if(vuelos[kTab] !== v) return;
  var ahoraM = Date.now();
  if(vueloExpirarSiCorresponde(v, ahoraM)) return;
  if(!ctx.token && !ctx.apiStub) return;
  var sv2IntM = window.FlosStreamV2 && window.FlosStreamV2.integracion;
  var usaSv2M = !!(sv2IntM && typeof sv2IntM.esActivoPara === "function" && sv2IntM.esActivoPara(kTab));
  var muxVivo = !!(usaSv2M && sv2IntM && typeof sv2IntM.muxConectado === "function" && sv2IntM.muxConectado());
  if(!usaSv2M && lan.base && v.tema && v.tema !== AUTO && !v.subprocesoEnVuelo) {
    v.subprocesoEnVuelo = true;
    var sSeq = v.subprocesoSeq || 0;
    var refBase = v.ref || v.t;
    var desdeT = Math.max(0, Math.floor((refBase - 2000) / 1000));
    lanFetch(lan.base + "/subproceso/buffer?pestana=" + encodeURIComponent(v.tema) + "&desde=" + sSeq + "&desde_t=" + desdeT, {headers: {"authorization": "Bearer " + ctx.token}, cache: "no-store"})
      .then(function(r) {
        if(!r) return null;
        if(typeof r.json === "function") return r.ok ? r.json() : null;
        return r.json || null;
      })
      .then(function(j) {
        v.subprocesoEnVuelo = false;
        if(vuelos[kTab] !== v) return;
        if(j && j.ok && j.chunks && j.chunks.length > 0) {
           if(j.pestana && normTema(j.pestana) !== normTema(v.tema)) return;
           var seqPrev = v.subprocesoSeq || 0;
           var seqNuevo = Number(j.ultimo_seq || 0);
           if(seqNuevo && seqNuevo <= seqPrev) return;
           v.ultAct = Date.now();
           if(seqNuevo > seqPrev) v.subprocesoSeq = seqNuevo;
           var trs = v.tramos ? v.tramos.slice() : [];
           j.chunks.forEach(function(c) {
             if(c.seq && Number(c.seq) <= seqPrev) return;
             if(c.t * 1000 < refBase - 2000) return;
             if(c.meta && c.meta.pestana && normTema(c.meta.pestana) !== normTema(v.tema)) return;
             if(c.tipo === "evento" && c.meta && (c.meta.event === "chunk" || c.meta.event === "thinking" || c.meta.event === "paso" || c.meta.event === "hecho") && c.meta.texto !== undefined && c.meta.texto !== null && String(c.meta.texto).length > 0) {
               var txtChunk = String(c.meta.texto);
               var esPaso = c.meta.tipo === "paso" || c.meta.tipo === "hecho" || c.meta.event === "paso" || c.meta.event === "hecho" || txtChunk.trim().indexOf("»") === 0;
               var tTipo = (c.meta.thinking || c.meta.event === "thinking") ? "thinking" : (esPaso ? "paso" : (c.meta.tipo || "texto"));
               if(tTipo === "paso") {
                 if(txtChunk.trim() && !trs.some(function(x){ return (x.tipo === "paso" || x.tipo === "hecho") && x.texto === txtChunk; })) {
                   if(trs.length > 0) {
                     var last = Object.assign({}, trs[trs.length-1]);
                     last.delta = false;
                     trs[trs.length-1] = last;
                   }
                   trs.push({tipo: "paso", texto: txtChunk, delta: false, tema: v.tema});
                 }
               } else if(trs.length > 0 && trs[trs.length-1].tipo === tTipo && trs[trs.length-1].delta !== false) {
                 var last2 = Object.assign({}, trs[trs.length-1]);
                 last2.texto = preservarStreamInmutableWeb(last2.texto, txtChunk, true);
                 trs[trs.length-1] = last2;
               } else if(txtChunk.trim()) {
                 if(trs.length > 0) {
                   var last3 = Object.assign({}, trs[trs.length-1]);
                   last3.delta = false;
                   trs[trs.length-1] = last3;
                 }
                 var isDelta = c.meta.delta !== false;
                 trs.push({tipo: tTipo, texto: txtChunk, delta: isDelta, tema: v.tema});
               }
             }
           });
           if(typeof vueloTramos === "function") vueloTramos(trs, v);
        }
      }).catch(function(){ v.subprocesoEnVuelo = false; });
  }
  // Con SSE multiplexado vivo ya recibimos eventos en tiempo real de todas las pestañas; consultar estado-*.json
  // solo cada 4 s como red de seguridad evita saturar el pool de conexiones HTTP/1.1 del navegador.
  if(muxVivo && !v.listo && !v.turnDoneAt && v.ultEstadoPollTs && (ahoraM - v.ultEstadoPollTs) < 4000) return;
  v.ultEstadoPollTs = ahoraM;
  var reqEst = (v.estadoReqSeq = (v.estadoReqSeq || 0) + 1);
  crudo("chat/estado-" + v.clave + ".json", v.etag).then(function(r){
    if(vuelos[kTab] !== v || reqEst !== v.estadoReqSeq) return;
    if(!r) return;
    if(r.status === 304){
      var esDir304 = typeof esDirectTab === "function" && esDirectTab(v.tema);
      var faseLarga304 = (v.fase === "modelo" || v.fase === "recuperando");
      if(!v.listo && (v.activoReal || (esDir304 && !v.srvDijoInactivo && faseLarga304 && !r.viaLan))) v.ultAct = Date.now();
      return;
    }
    v.etag = r.etag;
    if(vuelo === v) etagEstado = r.etag;
    recibirEstado(r.json, undefined, v);
  }).catch(function(){});
}
function vueloMirar(){
  var ks = Object.keys(vuelos);
  if(!ks.length){ asegurarTimersVuelo(); return; }
  ks.forEach(function(k){
    if(vuelos[k]) mirarUnVuelo(vuelos[k]);
  });
}
function vueloContestadoDe(v){
  if(!v) return false;
  for(var i = ctx.msgs.length - 1; i >= 0; i--){
    var m = ctx.msgs[i];
    if(msgDeVuelo(m, v)){
      adoptarVuelo(m, v);
      vueloTerminar(v.tema);
      return true;
    }
  }
  return false;
}
function vueloContestado(tema){
  if(typeof vueloContestadoDe !== "function" || typeof vuelos !== "object" || !vuelos){
    if(!vuelo) return false;
    var _ms = (typeof ctx !== "undefined" && ctx && ctx.msgs) ? ctx.msgs : msgs;
    for(var i = _ms.length - 1; i >= 0; i--){
      var m = _ms[i];
      if(m.clase !== "agente" || fecha(m.iso) < (vuelo.ref || vuelo.t) - 2000) continue;
      if((m.tag && (!vuelo.tema || m.tag === vuelo.tema)) || vuelo.listo){ vueloTerminar(vuelo.tema); return true; }
    }
    return false;
  }
  if(tema !== undefined && tema !== null){
    return vueloContestadoDe(vueloDe(tema));
  }
  var ks = Object.keys(vuelos);
  for(var j = 0; j < ks.length; j++){
    var v = vuelos[ks[j]];
    if(v && !deEstaTab(v.tema, temaActivo())) vueloContestadoDe(v);
  }
  var vAct = vueloDe(temaActivo()) || vuelo;
  return vueloContestadoDe(vAct);
}
function vueloHidratarSiFalta(tema){
  tema = normTema(tema || temaActivo()) || AUTO;
  var kTab = claveVueloTab(tema);
  if(!ctx.token && !ctx.apiStub) return Promise.resolve(false);
  var vExist = vueloDe(tema);
  if(vExist){
    if(!vueloExpirarSiCorresponde(vExist, Date.now())){
      return Promise.resolve(false);
    }
  }
  if(vuelos[kTab]) return Promise.resolve(false);
  if(vuelosHidratando[kTab]) return vuelosHidratandoProm[kTab] || Promise.resolve(false);

  var ultYo = null, contestadosEnvio = [], ultAgenteSinEnvio = 0;
  for(var i = ctx.msgs.length - 1; i >= 0; i--){
    var m = ctx.msgs[i];
    if(!deEstaTab(m.tema, tema)) continue;
    if(m.clase === "agente"){
      if(m.vueloProvisional || m.tarea || esCierreTarea(m.texto)) continue;
      if(m.ts_envio){
        var teA = fecha(m.ts_envio);
        if(teA > 0){ contestadosEnvio.push(teA); continue; }
      }
      var tiA = fecha(m.iso);
      if(tiA > ultAgenteSinEnvio) ultAgenteSinEnvio = tiA;
      continue;
    }
    if(m.clase === "yo"){
      if(esMensajeCaja(m.texto) && ordenCajaMsg(m.texto)) continue;
      var tY = fecha(m.iso) || 0;
      var tYC = (m.creado && fecha(m.creado)) || 0;
      var tRefY = (tY && tYC) ? Math.min(tY, tYC) : (tYC || tY);
      var yaContestado = (ultAgenteSinEnvio > 0 && tRefY > 0 && ultAgenteSinEnvio >= tRefY - 2000)
        || (tY > 0 && contestadosEnvio.some(function(te){ return Math.abs(te - tY) <= 15000; }))
        || (tYC > 0 && contestadosEnvio.some(function(te){ return Math.abs(te - tYC) <= 15000; }));
      if(yaContestado) return Promise.resolve(false);
      ultYo = m;
      break;
    }
  }
  if(!ultYo || ultYo.enviando) return Promise.resolve(false);
  var tMsg = fecha(ultYo.iso) || Date.now();
  var tRefMsg = (ultYo.creado && fecha(ultYo.creado)) || tMsg;
  var techoHid = (typeof esDirectTab === "function" && esDirectTab(tema)) ? VUELO_TECHO_DIRECT_MS : VUELO_TECHO_MS;
  if(Date.now() - Math.min(tMsg, tRefMsg) > techoHid) return Promise.resolve(false);

  var clave = claveEstado(ultYo.texto);
  if(clave === "auto"){
    if(ultYo.tag) clave = slugChat(ultYo.tag);
    else if(ultYo.tema) clave = claveDeTema(ultYo.tema);
    else clave = claveDeTema(tema);
  }

  var hidSeq = (vuelosHidratando[kTab] = (typeof vuelosHidratando[kTab] === "number" ? vuelosHidratando[kTab] : 0) + 1);
  sincronizarVueloActivo();
  var hidProm = crudo("chat/estado-" + clave + ".json").then(function(r){
    if(vuelosHidratando[kTab] !== hidSeq) return false;
    delete vuelosHidratando[kTab];
    delete vuelosHidratandoProm[kTab];
    sincronizarVueloActivo();
    if(!r || !r.json || vuelos[kTab]) return false;
    var e = r.json, ahora = Date.now();
    if(e.tema){
      var eTema = normTema(e.tema);
      if(eTema && eTema !== AUTO && tema !== AUTO && !deEstaTab(eTema, tema) && !deEstaTab(tema, eTema)) return false;
    }
    if(e.clave && String(e.clave).toLowerCase() !== String(clave).toLowerCase()) return false;
    var pendH = Number(e.pendientes_n || 0) || 0;
    var activoRealH = !!(e.activo_real || pendH > 0 || (e.sv2 && e.sv2.activo));
    var tEstado = (e.ts || e.ts_inicio || 0) * 1000;
    if(!activoRealH && tEstado && Math.abs(ahora - tEstado) > VUELO_MAX_MS) return false;
    if(!activoRealH && !e.turno_anterior_activo && e.ts_inicio && e.ts_inicio * 1000 < tMsg - 15000) return false;
    if(!activoRealH && (e.fase === "listo" || e.fase === "sin claude") && ahora - ((e.ts || 0) * 1000 || tMsg) > VUELO_LISTO_MS) return false;

    var t0 = tMsg;
    var vNuevo = {
      id: ultYo.id,
      tema: normTema(ultYo.tema || tema) || AUTO,
      iso: ultYo.iso,
      t: t0,
      inicio: (e.ts_inicio && e.ts_inicio * 1000 >= tRefMsg - 15000) ? e.ts_inicio * 1000 : tRefMsg,
      ultAct: ahora,
      ref: tRefMsg,
      clave: clave,
      etag: r.etag || null,
      subprocesoSeq: 0,
      palabra: e.palabra || e.fase || "",
      paso: e.paso ? String(e.paso) : null,
      modelo: e.modelo || e.turno_anterior_modelo || (e.sv2 && e.sv2.modelo) || "",
      activoReal: activoRealH,
      vioActivoSrv: activoRealH,
      srvDijoInactivo: (e.activo_real === false && !e.recuperando && !e.turno_anterior_activo),
      recuperando: !!e.recuperando,
      serverPid: Number(e.server_pid || 0) || 0,
      pendientesN: pendH,
      enCola: Number(e.en_cola || 0) || 0,
      turnoAnteriorActivo: !!e.turno_anterior_activo,
      eta: null,
      fin: 0,
      giro: 0,
      listo: (!activoRealH && (e.fase === "listo" || e.fase === "sin claude")) ? ahora : 0,
      anim: animSpinner(),
      tramos: []
    };
    vuelos[kTab] = vNuevo;
    sincronizarVueloActivo();
    asegurarTimersVuelo();
    pintarVuelo();
    recibirEstado(e, ahora, vNuevo);
    reprogramar();
    if(deEstaTab(vNuevo.tema, temaActivo()) && seguirAlFinal()) alFinal();
    return true;
  }).catch(function(){
    if(vuelosHidratando[kTab] === hidSeq){
      delete vuelosHidratando[kTab];
      delete vuelosHidratandoProm[kTab];
    }
    sincronizarVueloActivo();
    return false;
  });
  vuelosHidratandoProm[kTab] = hidProm;
  return hidProm;
}

function vueloDesdeStream(tema, meta){
  var t = normTema(tema || (meta && meta.pestana) || AUTO);
  if(!t || t === AUTO || (!ctx.token && !ctx.apiStub)) return false;
  meta = meta && typeof meta === "object" ? meta : {};
  var activoM = !!(meta.activo || meta.turno_anterior_activo);
  var kTab = claveVueloTab(t);
  var clearMs = (ch && ch.sync && typeof ch.sync.chatClearMs === "function") ? ch.sync.chatClearMs(t) : 0;
  var iniSec = Number(meta.t_inicio_turno || meta.turno_anterior_inicio || 0);
  var iniMs = iniSec > 0 ? Math.round(iniSec * 1000) : 0;
  if(clearMs > 0 && iniMs > 0 && iniMs <= clearMs) return false;
  var v = vuelos[kTab];
  if(v){
    var ahoraU = Date.now();
    v.sv2 = meta;
    if(activoM){
      v.activoReal = true;
      v.vioActivoSrv = true;
      v.srvDijoInactivo = false;
      v.ultAct = ahoraU;
    }
    var modU = String(meta.modelo || meta.turno_anterior_modelo || "");
    if(modU && !v.modelo) v.modelo = modU;
    if(iniMs > 0) v.inicio = v.inicio ? Math.min(v.inicio, iniMs) : iniMs;
    if(deEstaTab(v.tema, temaActivo())) pintarVuelo();
    return true;
  }
  if(!activoM) return false;
  var ahora = Date.now();
  var ultYo = null, ultRespMs = 0;
  for(var i = ctx.msgs.length - 1; i >= 0; i--){
    var m = ctx.msgs[i];
    if(!m || !deEstaTab(m.tema, t)) continue;
    if(m.clase === "agente" && !m.vueloProvisional && !m.tarea && !esCierreTarea(m.texto)){
      var trM = fecha(m.iso) || 0;
      if(trM > ultRespMs) ultRespMs = trM;
      continue;
    }
    if(m.clase === "yo" && !(esMensajeCaja(m.texto) && ordenCajaMsg(m.texto))){
      ultYo = m;
      break;
    }
  }
  if(iniMs > 0 && ultRespMs > iniMs + 2000 && (!ultYo || (fecha(ultYo.iso) || 0) < ultRespMs)) return false;
  var refMs = ultYo ? ((ultYo.creado && fecha(ultYo.creado)) || fecha(ultYo.iso) || iniMs || ahora) : (iniMs || ahora);
  var t0 = ultYo ? (fecha(ultYo.iso) || refMs) : (iniMs || ahora);
  var modIni = String(meta.modelo || meta.turno_anterior_modelo || "");
  var vNuevo = {
    id: ultYo ? ultYo.id : ("sv2:" + kTab + ":" + String(meta.ultimo_turno_id || Math.floor(t0 / 1000))),
    tema: t,
    iso: (ultYo && ultYo.iso) ? ultYo.iso : new Date(t0).toISOString(),
    t: t0,
    inicio: iniMs > 0 ? iniMs : refMs,
    ultAct: ahora,
    ultProsaTs: 0,
    ref: refMs,
    clave: claveDeTema(t),
    etag: null,
    subprocesoSeq: 0,
    palabra: meta.turno_anterior_activo && !meta.activo
      ? ("atendiendo turno anterior" + (modIni ? (" · " + modIni) : "") + " (en cola)…")
      : (modIni ? ("trabajando con " + modIni) : "procesando…"),
    paso: null,
    modelo: modIni,
    sv2: meta,
    activoReal: true,
    vioActivoSrv: true,
    srvDijoInactivo: false,
    recuperando: false,
    serverPid: Number(meta.server_pid || 0) || 0,
    pendientesN: meta.turno_anterior_activo ? 1 : 0,
    enCola: 0,
    turnoAnteriorActivo: !!meta.turno_anterior_activo,
    eta: null,
    fin: 0,
    giro: 0,
    listo: 0,
    anim: animSpinner(),
    tramos: []
  };
  vuelos[kTab] = vNuevo;
  sincronizarVueloActivo();
  asegurarTimersVuelo();
  if(deEstaTab(vNuevo.tema, temaActivo())){
    pintarVuelo();
    if(seguirAlFinal()) alFinal();
  }
  return true;
}

    var api = {
      claveEstado: claveEstado,
      coincideAccionVuelo: coincideAccionVuelo,
      hayVuelos: hayVuelos,
      limpiarOpcionesDeTramoWeb: limpiarOpcionesDeTramoWeb,
      nodoTramo: nodoTramo,
      normTramo: normTramo,
      pintarVuelo: pintarVuelo,
      preservarStreamInmutableWeb: preservarStreamInmutableWeb,
      preservarVueloVivo: preservarVueloVivo,
      rastroCerrar: function(){ if(rastroM) rastroM.cerrar(false); },
      rastroMenu: rastroMenu,
      rastroPreguntar: rastroPreguntar,
      rastroVoto: rastroVoto,
      recibirEstado: recibirEstado,
      reconciliarVivos: reconciliarVivos,
      sincronizarVueloActivo: sincronizarVueloActivo,
      tipoTramo: tipoTramo,
      tramoDuplicaCuerpo: tramoDuplicaCuerpo,
      tramosSinFinal: tramosSinFinal,
      vueloActividad: vueloActividad,
      vueloContestado: vueloContestado,
      vueloDe: vueloDe,
      vueloDesdeStream: vueloDesdeStream,
      vueloExpirarSiCorresponde: vueloExpirarSiCorresponde,
      vueloHidratarSiFalta: vueloHidratarSiFalta,
      vueloInfo: vueloInfo,
      vueloIniciar: vueloIniciar,
      vueloMirar: vueloMirar,
      vueloOcultarActivo: vueloOcultarActivo,
      vueloRef: vueloRef,
      vueloResumen: function(t){
        var v = (t !== undefined && t !== null) ? vueloDe(t) : (vueloDe(temaActivo()) || vuelo);
        return v ? {clave: v.clave, tema: v.tema, palabra: v.palabra, paso: v.paso || null, eta: v.eta, fin: v.fin, giro: v.giro} : null;
      },
      vueloServidorReiniciado: vueloServidorReiniciado,
      vueloTerminar: vueloTerminar,
      vueloTramos: vueloTramos,
      vueloTurnDone: vueloTurnDone,
      vuelosActivos: vuelosActivos
    };
    Object.defineProperties(api, {
      VUELO_MAX_MS: { get: function(){ return VUELO_MAX_MS; }, set: function(v){ VUELO_MAX_MS = v; }, enumerable: true },
      etagEstado: { get: function(){ return etagEstado; }, set: function(v){ etagEstado = v; }, enumerable: true },
      rastroM: { get: function(){ return rastroM; }, set: function(v){ rastroM = v; }, enumerable: true },
      rastroT: { get: function(){ return rastroT; }, set: function(v){ rastroT = v; }, enumerable: true },
      vuelo: { get: function(){ return vuelo; }, set: function(v){ vuelo = v; }, enumerable: true },
      vuelos: { get: function(){ return vuelos; }, set: function(v){ vuelos = v; }, enumerable: true },
      vuelosHidratando: { get: function(){ return vuelosHidratando; }, set: function(v){ vuelosHidratando = v; }, enumerable: true },
      vuelosHidratandoProm: { get: function(){ return vuelosHidratandoProm; }, set: function(v){ vuelosHidratandoProm = v; }, enumerable: true }
    });
    return api;
  }

  root.FlosChatVuelo = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
