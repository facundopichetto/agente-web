// Chat, reparto por tema, render incremental, SSE, historial, mensaje en vuelo, mandar y comandos (Ola 2 modularizacion, orden 7362).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosChat y recibe sus dependencias del shell via crear(ctx).
(function (root) {
  "use strict";

  function crear(ctx) {
    // Constantes y referencias inmutables del shell
    var $ = ctx.$, AUTO = ctx.AUTO, MARCA = ctx.MARCA, QUIEN_AGENTE = ctx.QUIEN_AGENTE, QUIEN_F = ctx.QUIEN_F, REPO = ctx.REPO, RE_CRUDO = ctx.RE_CRUDO, RE_LAN_MARCA = ctx.RE_LAN_MARCA;
    var RE_TEMA = ctx.RE_TEMA, clonesMod = ctx.clonesMod, hist = ctx.hist, horas = ctx.horas, lan = ctx.lan, lidsPropios = ctx.lidsPropios, lista = ctx.lista, perf = ctx.perf;
    var salida = ctx.salida, txt = ctx.txt, vistas = ctx.vistas;
    // Funciones compartidas del shell y modulos hermanos
    var _invalidarDedIdx = ctx._invalidarDedIdx, _slugsCompatiblesCaja = ctx._slugsCompatiblesCaja, abajo = ctx.abajo, abrirTab = ctx.abrirTab, accionesDe = ctx.accionesDe, ahoraMs = ctx.ahoraMs;
    var alternarTema = ctx.alternarTema, anclaMedir = ctx.anclaMedir, anclaPoner = ctx.anclaPoner, animPoner = ctx.animPoner, animSpinner = ctx.animSpinner, api = ctx.api;
    var aplicarTema = ctx.aplicarTema, aplicarVista = ctx.aplicarVista, audSegsPoner = ctx.audSegsPoner, audioEnCamino = ctx.audioEnCamino, audiosDeMsg = ctx.audiosDeMsg, baseTema = ctx.baseTema;
    var borrarBorrador = ctx.borrarBorrador, cajasDe = ctx.cajasDe, cargarAudios = ctx.cargarAudios, cargarImagenes = ctx.cargarImagenes, cargarVideos = ctx.cargarVideos, chipRecorte = ctx.chipRecorte;
    var clasificar = ctx.clasificar, clonN = ctx.clonN, clonTicket = ctx.clonTicket, colaReanudar = ctx.colaReanudar, deEstaTab = ctx.deEstaTab, desde = ctx.desde;
    var diaBA = ctx.diaBA, dispDe = ctx.dispDe, draftsDe = ctx.draftsDe, enviadoValido = ctx.enviadoValido, esClon = ctx.esClon, esDirectTab = ctx.esDirectTab;
    var esMensajeCaja = ctx.esMensajeCaja, esTema = ctx.esTema, esc = ctx.esc, esperaApagar = ctx.esperaApagar, esperaTabs = ctx.esperaTabs, etiquetaDia = ctx.etiquetaDia;
    var fecha = ctx.fecha, fmtTiempo = ctx.fmtTiempo, guardarBorrador = ctx.guardarBorrador, guardarCache = ctx.guardarCache, hashTexto = ctx.hashTexto, hhmmBA = ctx.hhmmBA;
    var horaLlegada = ctx.horaLlegada, lanFetch = ctx.lanFetch, lidNuevo = ctx.lidNuevo, mandarAdjunto = ctx.mandarAdjunto, marcaDesde = ctx.marcaDesde, marcaEnviado = ctx.marcaEnviado;
    var marcaLetra = ctx.marcaLetra, modalMolde = ctx.modalMolde, modoDe = ctx.modoDe, moldeBoton = ctx.moldeBoton, nodoAcciones = ctx.nodoAcciones, nodoCajas = ctx.nodoCajas;
    var nodoDrafts = ctx.nodoDrafts, normTema = ctx.normTema, notiLocal = ctx.notiLocal, notiLocalCerrar = ctx.notiLocalCerrar, notificarStream = ctx.notificarStream, opcionesDe = ctx.opcionesDe;
    var ordenCajaMsg = ctx.ordenCajaMsg, padreTema = ctx.padreTema, pegadoAbajo = ctx.pegadoAbajo, pintarAvisos = ctx.pintarAvisos, pintarEstado = ctx.pintarEstado, pintarTabs = ctx.pintarTabs;
    var playerAudio = ctx.playerAudio, playerEnCamino = ctx.playerEnCamino, ponerCaja = ctx.ponerCaja, ponerCopiar = ctx.ponerCopiar, probarLan = ctx.probarLan, publicarTabs = ctx.publicarTabs;
    var puntajeFila = ctx.puntajeFila, puntuable = ctx.puntuable, purgarOpc = ctx.purgarOpc, refrescarCajas = ctx.refrescarCajas, refrescarNotiPush = ctx.refrescarNotiPush, refrescarUltimoCorrido = ctx.refrescarUltimoCorrido;
    var reintentarImagenesRotas = ctx.reintentarImagenesRotas, render = ctx.render, reprogramar = ctx.reprogramar, resaltar = ctx.resaltar, sacarDesde = ctx.sacarDesde, sacarEnviado = ctx.sacarEnviado;
    var seguirAlFinal = ctx.seguirAlFinal, selBuzon = ctx.selBuzon, selTxViva = ctx.selTxViva, selloMsg = ctx.selloMsg, sepDias = ctx.sepDias, sinDictado = ctx.sinDictado;
    var sinMarcaAudio = ctx.sinMarcaAudio, sincronizar = ctx.sincronizar, slugCajaOrden = ctx.slugCajaOrden, spConfirmo = ctx.spConfirmo, subioAManoSoltar = ctx.subioAManoSoltar, temaActivo = ctx.temaActivo;
    var ticketDeTema = ctx.ticketDeTema, ticketNorm = ctx.ticketNorm, tieneCajas = ctx.tieneCajas, visibleTab = ctx.visibleTab, votEscribir = ctx.votEscribir, votLan = ctx.votLan;
    var votLeer = ctx.votLeer;

// el tema de un mensaje: el que ya trae explicito, el `[tema]` con el que contesto el daemon, el
// `tema x:` que escribio facundo, las palabras clave, y si no hay nada, el del mensaje anterior
// (lo mismo que hace el daemon con `.ultimo-tema`).
// 1875 {clonvista}: una respuesta SIN tag hereda el tema del ultimo mensaje **de facundo**, no el del
// mensaje anterior cualquiera. con varias pestañas del mismo tema abiertas (`awtomic#2`, `#3`, `#4`) la
// linea de tiempo mezcla las respuestas de todas, asi que heredar "la anterior" le ponia a la respuesta
// de un clon el tema de OTRO clon y quedaba pintada en la pestaña equivocada (y su caja, al tocarla,
// salia con ese tema). los comandos sin modelo, que son los que contestan sin tag, siguen cayendo donde
// se escribieron: en la pestaña del mensaje de facundo que contestan.
// 3923 {ruteo-cierre-pestana-2}: un cierre de tarea (`listo (...):`, `terminó \`slug\` (...):`, `falló ...`)
// NUNCA es respuesta al último mensaje que facundo escribió en otra pestaña (`prevF`), ni debe clasificarse con
// la cabecera técnica `(sonnet, cuenta awtomic (opus), 2 min, $0.48):` (donde `sonnet`/`opus` matchean `modelos`).
// se separa cabecera y cuerpo, y se resuelve la pestaña donde nació la orden (por slug, caja `orden:` encolada,
// `[pestana ...]` en `widDatos.agent`, ticket CX/MVP del clon, `cuenta awtomic` o contenido del cuerpo).
function partesCierreTarea(texto){
  var s = String(texto || "").trim();
  if(!s) return null;
  var m = /^(?:listo|fall[oó]\s*\(rc=-?\d+\))\s*\(([^\n]+)\)\s*:\s*(?:\n|$)([\s\S]*)$/i.exec(s);
  if(m) return {slug: null, etiqueta: m[1], cuerpo: m[2] || ""};
  m = /^termin[oó]\s+`([^`\n]+)`\s*\(([^\n]+)\)(?:\s*·\s*sin verificar[^\n:]*)?\s*:\s*(?:\n|$)([\s\S]*)$/i.exec(s);
  if(m) return {slug: m[1].trim().toLowerCase(), etiqueta: m[2], cuerpo: m[3] || ""};
  m = /^fall[oó]\s*\(rc=-?\d+\)\s+`([^`\n]+)`\s*\(([^\n]+)\)\s*:\s*(?:\n|$)([\s\S]*)$/i.exec(s);
  if(m) return {slug: m[1].trim().toLowerCase(), etiqueta: m[2], cuerpo: m[3] || ""};
  m = /^`([^`\n]+)`\s+(?:corri[oó]\s+pero\s+no\s+cierra|espera\s+a\s+[^\n(]+)\s*\(([^\n]+)\)[^\n:]*:\s*(?:\n|$)([\s\S]*)$/i.exec(s);
  if(m) return {slug: m[1].trim().toLowerCase(), etiqueta: m[2], cuerpo: m[3] || ""};
  return null;
}
function esCierreTarea(texto){
  return !!partesCierreTarea(texto);
}
function ticketsEnTexto(s){
  var out = [], re = /\b(cx|mvp)[ -]?(\d{2,6})\b/gi, m;
  while((m = re.exec(String(s || ""))) !== null){
    var tk = (m[1] + m[2]).toLowerCase();
    if(out.indexOf(tk) < 0) out.push(tk);
  }
  return out;
}
var STOP_CIERRE = {
  para:1, como:1, cuando:1, hacer:1, solo:1, esta:1, este:1, esto:1, todo:1, toda:1, todos:1, todas:1,
  entre:1, sobre:1, desde:1, hasta:1, pero:1, sino:1, tambien:1, mientras:1, porque:1, donde:1,
  modelo:1, claude:1, sonnet:1, opus:1, fable:1, haiku:1, agy:1, gemini:1, effort:1, high:1, medium:1, low:1,
  toca:1, facundo:1, toco:1, caja:1, texto:1, literal:1, ninguna:1, otra:1, otro:1, letra:1, menu:1,
  autoriza:1, nada:1, contexto:1, charla:1, previa:1, pestana:1, pedido:1, escrito:1, pediste:1, quedo:1,
  hecho:1, lados:1, coincide:1, actualice:1, estado:1, tema:1, corre:1, sola:1, cola:1, apenas:1,
  terminar:1, termine:1, cierra:1, sesion:1, dejar:1, dejo:1,
  con:1, sin:1, por:1, una:1, uno:1, los:1, las:1, del:1, que:1, mas:1
};
var CORTAS_CIERRE = {pc:1, ig:1, wa:1, rx:1, ip:1, db:1, pr:1, qa:1, ui:1};
function normAcentosCierre(s){
  var r = String(s || "").toLowerCase();
  try{ r = r.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }catch(x){}
  return r;
}
function palabrasCierre(s){
  var lim = normAcentosCierre(s)
    .replace(/\[(?:modelo|toca|contexto|pestana|hilo)[^\]]*\]/g, " ")
    .replace(/\[facundo toco la caja[^\]]*\]/g, " ");
  var ws = lim.match(/[a-z0-9]{2,}/g) || [], out = [];
  for(var i = 0; i < ws.length; i++){
    var w = ws[i];
    if(STOP_CIERRE[w]) continue;
    if(w.length < 4 && !CORTAS_CIERRE[w]) continue;
    if(out.indexOf(w) < 0) out.push(w);
  }
  return out;
}
function puntajeCierreOrden(candSlug, candTexto, cuerpo){
  var cNorm = normAcentosCierre(cuerpo);
  if(!cNorm) return 0;
  var sNorm = normAcentosCierre(candSlug || "").replace(/^\{+|\}+$/g, "").trim();
  if(sNorm.length >= 4 && cNorm.indexOf(sNorm) >= 0) return 100;
  var mPed = /(?:^|\n)\s*(?:[-*]\s*)?\*{0,2}pediste\*{0,2}\s*:\s*([^\n]+)/i.exec(cuerpo || "");
  var pedNorm = mPed ? normAcentosCierre(mPed[1]) : "";
  var wCand = palabrasCierre((sNorm ? sNorm.replace(/-/g, " ") + " " : "") + (candTexto || ""));
  if(!wCand.length) return 0;
  var hits = 0, pts = 0;
  for(var i = 0; i < wCand.length; i++){
    var w = wCand[i], raiz = w.length >= 7 ? w.slice(0, 6) : w;
    var enPed = pedNorm && (pedNorm.indexOf(w) >= 0 || (raiz.length >= 6 && pedNorm.indexOf(raiz) >= 0));
    var enCue = cNorm.indexOf(w) >= 0 || (raiz.length >= 6 && cNorm.indexOf(raiz) >= 0);
    if(enPed){ hits++; pts += 2; }
    else if(enCue){ hits++; pts += 1; }
  }
  if(sNorm){
    var partesS = sNorm.split("-").filter(function(p){ return p.length >= 3 || CORTAS_CIERRE[p]; });
    var hitsSlug = 0;
    for(var j = 0; j < partesS.length; j++){
      var ps = partesS[j], rPs = ps.length >= 7 ? ps.slice(0, 6) : ps;
      if(cNorm.indexOf(ps) >= 0 || (rPs.length >= 6 && cNorm.indexOf(rPs) >= 0)) hitsSlug++;
    }
    if(partesS.length >= 2 && hitsSlug >= 2) pts += 3;
  }
  return (hits >= 2 && pts >= 4) ? pts : 0;
}
function temaRutaEnCuerpo(cuerpo){
  var s = String(cuerpo || "");
  var re = /(?:^|[\s`'"(])(?:\/home\/agente\/\.claudio\/)?(personal|juegos|tinder|fuzzer|plata|server|podcast|flabs|mesa|flaudio|board|modelos|awtomic)\/[\w.\/-]+/gi, m;
  while((m = re.exec(s)) !== null){
    var t = normTema(m[1]);
    if(t && esTema(t)) return t;
  }
  return null;
}
function temaCierreTarea(m, listaMsgs){
  if(!m) return "flos";
  if(m.explicito && m.tema && esTema(m.tema)) return normTema(m.tema);
  if(m.tag && esTema(m.tag)) return normTema(m.tag);
  var pc = partesCierreTarea(m.texto);
  if(!pc) return "flos";
  var slug = pc.slug, cuerpo = String(pc.cuerpo || ""), etq = String(pc.etiqueta || "");
  var tickets = ticketsEnTexto((slug || "") + " " + cuerpo);
  var ctaTema = /\bcuenta\s+awtomic\b/i.test(etq) ? "awtomic" : null;
  var rutaTema = temaRutaEnCuerpo(cuerpo);
  var cuerpoTema = rutaTema || clasificar(cuerpo).tema;
  var baseLista = (listaMsgs && listaMsgs.length) ? listaMsgs.slice() : ctx.msgs.concat(ctx.msgsCom || []);
  var vistosU = [], universo = [];
  function sumarListaU(arr){
    if(!Array.isArray(arr)) return;
    for(var k = 0; k < arr.length; k++){
      var item = arr[k];
      if(item && vistosU.indexOf(item) < 0){ vistosU.push(item); universo.push(item); }
    }
  }
  sumarListaU(baseLista);
  sumarListaU(ctx.msgs);
  sumarListaU(ctx.msgsCom);
  if(typeof ctx.msgsHist !== "undefined" && ctx.msgsHist){
    Object.keys(ctx.msgsHist).forEach(function(tk){ sumarListaU(ctx.msgsHist[tk]); });
  }
  var tsM = fecha(m.iso) || Infinity;
  // 1) recolectar órdenes candidatas desde mensajes de facundo (`orden:`) y cajas `orden` ofrecidas en el historial de cada pestaña
  var candPorTicket = null, candPorTema = null;
  var mejorTextoTema = null, mejorTextoPts = 0;
  for(var i = universo.length - 1; i >= 0; i--){
    var x = universo[i];
    if(!x || x === m) continue;
    var tsX = fecha(x.iso) || 0;
    if(tsX && tsM && tsX > tsM + 120000) continue;
    if(x.clase === "yo"){
      var oc = ordenCajaMsg(x.texto);
      var tOrig = (oc && oc.tema) ? normTema(oc.tema) : ((x.tag && esTema(x.tag)) ? normTema(x.tag) : ((x.explicito && x.tema && esTema(x.tema)) ? normTema(x.tema) : null));
      if(!tOrig || !oc || oc.tipo !== "encolar") continue;
      if(slug && ((oc.slug && oc.slug === slug) || (oc.slugs && oc.slugs.indexOf(slug) >= 0))) return tOrig;
      if(!slug && oc.slug && cuerpo.toLowerCase().indexOf(oc.slug) >= 0) return tOrig;
      if(tickets.length && !candPorTicket){
        var tksOc = ticketsEnTexto((oc.slug || "") + " " + (oc.linea || "") + " " + (x.texto || ""));
        for(var ti = 0; ti < tickets.length; ti++){
          if(tksOc.indexOf(tickets[ti]) >= 0){ candPorTicket = tOrig; break; }
        }
      }
      if(!slug){
        var ptsYo = puntajeCierreOrden(oc.slug, oc.texto || x.texto, cuerpo);
        if(ptsYo > mejorTextoPts){ mejorTextoPts = ptsYo; mejorTextoTema = tOrig; }
      }
      var baseCand0 = ctaTema || cuerpoTema;
      if(baseCand0 && !candPorTema && baseTema(tOrig) === baseTema(baseCand0)) candPorTema = tOrig;
    }else if(x.clase === "agente" && Array.isArray(x.opciones) && x.opciones.length){
      var tAg = (x.tag && esTema(x.tag)) ? normTema(x.tag) : ((x.tema && esTema(x.tema)) ? normTema(x.tema) : null);
      if(!tAg) continue;
      for(var oi = 0; oi < x.opciones.length; oi++){
        var op = x.opciones[oi];
        if(!op || (!op.orden && !op.slug)) continue;
        var opSlugs = _slugsCompatiblesCaja(x, op);
        var opSlug = opSlugs[0] || String(op.slug || slugCajaOrden(x, op) || "").toLowerCase();
        var opTxt = String(op.texto || "");
        if(slug && opSlugs.indexOf(slug) >= 0) return tAg;
        if(!slug && opSlugs.some(function(s0){ return s0 && s0.length >= 4 && cuerpo.toLowerCase().indexOf(s0) >= 0; })) return tAg;
        if(tickets.length && !candPorTicket){
          var tksOp = ticketsEnTexto(opSlug + " " + opTxt);
          for(var tki = 0; tki < tickets.length; tki++){
            if(tksOp.indexOf(tickets[tki]) >= 0){ candPorTicket = tAg; break; }
          }
        }
        if(!slug){
          var ptsOp = puntajeCierreOrden(opSlug, opTxt, cuerpo);
          if(ptsOp > mejorTextoPts){ mejorTextoPts = ptsOp; mejorTextoTema = tAg; }
        }
      }
    }
  }
  if(candPorTicket) return candPorTicket;
  // 2) buscar en `widDatos.agent` (`tabla`, `corriendo`, `hechas`, `ultimas`, `programadas`) por slug, ticket o similitud con el pedido
  var ag = (typeof ctx.widDatos !== "undefined" && ctx.widDatos && ctx.widDatos.agent) ? ctx.widDatos.agent : null;
  var temaAgente = null;
  if(ag){
    var bolsas = [ag.tabla || [], ag.corriendo || [], ag.hechas || [], ag.ultimas || [], ag.programadas || []];
    for(var bi = 0; bi < bolsas.length; bi++){
      var filas = bolsas[bi] || [];
      for(var fi = 0; fi < filas.length; fi++){
        var f = filas[fi];
        if(!f) continue;
        var fSlug = String(f.slug || f.nombre || "").trim().toLowerCase();
        var fTxt = String(f.completo || f.texto || "");
        var mpF = /\[pestana\s+([\w\/#-]+)\]/i.exec(fTxt);
        var fDest = (mpF && esTema(mpF[1])) ? normTema(mpF[1]) : ((f.pestana && esTema(f.pestana)) ? normTema(f.pestana) : ((f.tema && esTema(f.tema)) ? normTema(f.tema) : null));
        var coincide = false;
        if(slug && fSlug && (fSlug === slug || fSlug.indexOf(slug) === 0 || slug.indexOf(fSlug) === 0)) coincide = true;
        else if(slug && fTxt.toLowerCase().indexOf("{" + slug) >= 0) coincide = true;
        else if(!slug && fSlug && fSlug.length >= 4 && cuerpo.toLowerCase().indexOf(fSlug) >= 0) coincide = true;
        else if(!slug && tickets.length){
          var tksF = ticketsEnTexto(fSlug + " " + fTxt);
          for(var tj = 0; tj < tickets.length; tj++){
            if(tksF.indexOf(tickets[tj]) >= 0){ coincide = true; break; }
          }
        }
        if(coincide && fDest){
          if(mpF && esTema(mpF[1])) return normTema(mpF[1]);
          if(!temaAgente) temaAgente = fDest;
        }
        if(!slug && fDest){
          var ptsF = puntajeCierreOrden(fSlug, fTxt, cuerpo);
          if(ptsF > mejorTextoPts){ mejorTextoPts = ptsF; mejorTextoTema = fDest; }
        }
      }
    }
  }
  if(temaAgente && (slug || tickets.length)) return temaAgente;
  if(!slug && mejorTextoTema && mejorTextoPts >= 4) return mejorTextoTema;
  // 3) si el cierre menciona un ticket (`CX-5250`) y existe un clon abierto o con historial de ese ticket (`awtomic#102`), va a ese clon
  if(tickets.length){
    var candidatosClon = (ctx.tabs || []).slice();
    Object.keys(ctx.msgsHist || {}).forEach(function(k){ if(candidatosClon.indexOf(k) < 0) candidatosClon.push(k); });
    if(typeof ctx.CLON_INFO !== "undefined" && ctx.CLON_INFO) Object.keys(ctx.CLON_INFO).forEach(function(k){ if(candidatosClon.indexOf(k) < 0) candidatosClon.push(k); });
    if(typeof ctx.CLON_VIS !== "undefined" && ctx.CLON_VIS) Object.keys(ctx.CLON_VIS).forEach(function(k){ if(candidatosClon.indexOf(k) < 0) candidatosClon.push(k); });
    if(typeof ctx.CLONES !== "undefined" && Array.isArray(ctx.CLONES)) ctx.CLONES.forEach(function(k){ if(candidatosClon.indexOf(k) < 0) candidatosClon.push(k); });
    for(var ci = 0; ci < candidatosClon.length; ci++){
      var ct = candidatosClon[ci];
      if(!esClon(ct)) continue;
      if(ctaTema && baseTema(ct) !== ctaTema) continue;
      var infoClon = (typeof ctx.CLON_INFO !== "undefined" && ctx.CLON_INFO && ctx.CLON_INFO[ct]) ? ctx.CLON_INFO[ct] : null;
      var tkClon = ((typeof ticketDeTema === "function") ? ticketDeTema(ct) : null)
                   || (infoClon && (infoClon.nombre || infoClon.ticket)) || "";
      var visRaw = (typeof ctx.CLON_VIS !== "undefined" && ctx.CLON_VIS && ctx.CLON_VIS[ct]) ? String(ctx.CLON_VIS[ct]) : "";
      var visClon = visRaw ? visRaw.toLowerCase().replace(/^[a-z]\//, "").replace(/[^a-z0-9]/g, "") : null;
      var tksClon = ticketsEnTexto(String(tkClon) + " " + visRaw);
      for(var tkIdx = 0; tkIdx < tickets.length; tkIdx++){
        var tkNorm = tickets[tkIdx];
        if(tksClon.indexOf(tkNorm) >= 0
           || (tkClon && String(tkClon).toLowerCase().replace(/[^a-z0-9]/g, "") === tkNorm)
           || (visClon && visClon === tkNorm)){
          return normTema(ct);
        }
      }
    }
  }
  if(rutaTema) return rutaTema;
  if(candPorTema) return candPorTema;
  var base = temaAgente || ctaTema || cuerpoTema;
  if(base && !esClon(base) && Array.isArray(ctx.tabs) && ctx.tabs.indexOf(base) < 0){
    var clonesBase = ctx.tabs.filter(function(t){ return esClon(t) && baseTema(t) === base; });
    if(clonesBase.length === 1) return normTema(clonesBase[0]);
  }
  return base || "flos";
}
function claveCierreMsg(m){
  if(!m || m.clase !== "agente") return null;
  var pc = partesCierreTarea(m.texto);
  if(!pc) return null;
  var c = String(pc.cuerpo || "").replace(/\s+/g, " ").trim().slice(0, 120).toLowerCase();
  return c ? ("cierre|" + c) : null;
}
function temaDe(m, prev, prevF){
  if(m.explicito) return m.tema;
  if(m.tag) return m.tag;
  if(m.clase === "agente"){
    if(esCierreTarea(m.texto)) return temaCierreTarea(m, ctx.msgs);
    return prevF || prev || "flos";
  }
  var oc = ordenCajaMsg(m.texto);
  if(oc && oc.tema) return oc.tema;
  var c = clasificar(m.texto);
  return c.tema || prevF || prev || "flos";
}
function recalcularTemas(){
  var prev = null, prevF = null;
  ctx.msgs.forEach(function(m){
    m.tema = temaDe(m, prev, prevF);
    if(!(m.clase === "agente" && esCierreTarea(m.texto))){
      prev = m.tema;
    }
    if(m.clase === "yo"){
      var oc = ordenCajaMsg(m.texto);
      if(!(oc && oc.tipo === "frenar")) prevF = m.tema;
    }
  });
}
// el mismo mensaje puede venir por las dos fuentes (el daemon publica la charla despues de contestar,
// el comentario ya estaba): se compara texto normalizado completo (con hash si pasa 120 chars para no
// colisionar preambulos repetidos) y fecha cercana dentro de la misma pestaña, y gana el del historial.
function claveMsg(m){
  var s = String((m && m.texto) || "");
  if(m && m.clase === "yo" && typeof RE_TEMA !== "undefined"){
    var mp = RE_TEMA.exec(s);
    if(mp && typeof esTema === "function" && esTema(mp[1])) s = s.slice(mp[0].length);
  } else if(m && m.clase === "agente"){
    var mt = /^\s*\[([\w\/#-]+)\]\s*/.exec(s);
    if(mt && typeof esTema === "function" && esTema(mt[1])) s = s.slice(mt[0].length);
  }
  s = s.replace(/\s+/g, " ").trim().toLowerCase();
  var cuerpo = s.length <= 120 ? s : (s.slice(0, 120) + "|" + hashTexto(s));
  return (m ? m.clase : "") + "|" + cuerpo;
}
var CERCA = 1800000;   // 30 min: para respuestas del agente (puede diferir created_at vs ts_llegada)
var CERCA_YO = 120000; // 2 min: los mensajes de f comparten hora de envio (`[enviado:]`), no deben pisar repeticiones posteriores
// mezcla varias listas YA ordenadas en una sola, por fecha. cada lista conserva su orden interno:
// el historial de un tema queda como lo escribio el log y los comentarios como fueron llegando
// (dos comentarios del mismo segundo no se dan vuelta por el sort).
function mezclarOrdenadas(listas){
  var i = listas.map(function(){ return 0; }), out = [];
  for(;;){
    var mejor = -1, mejorT = 0;
    for(var k = 0; k < listas.length; k++){
      if(i[k] >= listas[k].length) continue;
      var t = fecha(listas[k][i[k]].iso);
      if(mejor < 0 || t < mejorT){ mejor = k; mejorT = t; }
    }
    if(mejor < 0) return out;
    out.push(listas[mejor][i[mejor]++]);
  }
}
// 6949 {tablero-stream-cronologia-y-videos}: orden estable estrictamente cronológico por `fecha(m.iso)`.
// Garantiza que ningún mensaje ni caja verde reciente (ej. 9:58) quede arriba de mensajes anteriores (ej. 6:58 / 8:55).
function ordenarCronologico(l){
  if(!Array.isArray(l) || l.length < 2) return Array.isArray(l) ? l.slice() : [];
  var ix = l.map(function(m, i){ return [fecha(m && m.iso), i, m]; });
  ix.sort(function(a, b){
    if(a[0] && b[0] && a[0] !== b[0]) return a[0] - b[0];
    return a[1] - b[1];
  });
  return ix.map(function(x){ return x[2]; });
}
// 1553: cada respuesta toma su hora de llegada (una respuesta nunca antes de su pregunta) y la lista se reordena
// por esas horas, estable: el orden del chat sigue lo que se ve en las cabeceras
// los comentarios del buzon (`ordenar` false) solo toman la hora: siguen en el orden en que llegaron, que es del
// que dependen las cajas (la respuesta a una caja es el mensaje de f que viene despues) y las vistas guardadas
function conLlegadas(l, ordenar){
  var nuevo = false, ultQ = 0;
  l.forEach(function(m){
    if(!m) return;
    if(m.clase === "yo"){ ultQ = fecha(m.iso); return; }
    if(horaLlegada(m)) nuevo = true;
    // 6949: solo acotar una respuesta contra SU propia pregunta (`m.ts_envio` si existe; nunca contra un `yo` posterior
    // ajeno ni sobre cierres de tareas sin pregunta).
    if(ordenar && m.srv && !(m.tarea || esCierreTarea(m.texto))){
      var refQ = m.ts_envio ? fecha(m.ts_envio) : ultQ;
      if(refQ && fecha(m.iso) < refQ) m.iso = new Date(refQ).toISOString();
    }
  });
  if(!ordenar) return nuevo;
  var ord = ordenarCronologico(l);
  ord.forEach(function(m, i){ l[i] = m; });
  return nuevo;
}
// 1658 (facundo, 2026-09-15): un estado transitorio ("subiendo la foto...", "grabando...") no es un mensaje del
// chat: se ve en el boton, no en la linea de tiempo. si uno quedo pintado en una version vieja (historial del buzon,
// otro dispositivo), aca no se vuelve a dibujar nunca.
// caso 13 (2026-10-11): `copiado: ...` y `no pude copiar` eran lineas `sistema` del copiar al portapapeles; ya no se
// escriben, y las que quedaron en un historial viejo tampoco se vuelven a pintar.
var TRANSITORIOS = /^(subiendo (la foto|el audio|la imagen)|grabando|mandando|enviando|procesando|copiado(?=:)|no pude copiar)\b/i;
function esEstadoTransitorio(m){
  return !!m && (m.clase === "sistema" || m.quien === "web") && TRANSITORIOS.test(String(m.texto || "").trim());
}
// 4042 {duplicados-chat-board} (facundo, 2026-10-21: "está todo duplicado en esa ultima charla"): un motor
// comparte el log de su padre (`chat_log_tema`: `awtomic/qa` -> `chat-awtomic.jsonl`), asi que con las dos
// pestañas abiertas la misma fila llegaba en `msgsHist.awtomic` y en `msgsHist["awtomic/qa"]`, con otro `id` y
// otra `clave`, y la pestaña del padre pintaba la tira entera dos veces. la identidad de una fila es la del
// jsonl (hora de envio + pregunta + respuesta), no la de la pestaña que la bajo, y se pinta UNA copia.
// {pestanas-sin-vaiven}: la identidad lleva el DUEÑO DEL LOG (`logDe`). cada pestaña —incluidos motores
// (`awtomic/qa` -> `chat-awtomic-qa.jsonl`) y clones (`awtomic#130`)— tiene su propio jsonl aislado.
function logDe(t){
  return normTema(t || "");
}
function filaId(f, t){
  return "f:" + (f.ts || "") + "|" + hashTexto(String(f.pregunta || "") + "\n" + String(f.respuesta || "")) +
         (t ? "@" + logDe(t) : "");
}
// que copia gana: la de la lista del tema propio de la fila (`tema` del jsonl), si no la del padre, si no la
// primera. dentro de una misma lista, la primera vez que aparece.
function duenosFila(){
  var dueno = {}, rango = {};
  Object.keys(ctx.msgsHist).sort().forEach(function(t){
    (ctx.msgsHist[t] || []).forEach(function(m){
      if(!m.fila) return;
      var r = m.filaTema === t ? 2 : (padreTema(t) === t ? 1 : 0);
      if(!dueno[m.fila] || r > rango[m.fila]){ dueno[m.fila] = m; rango[m.fila] = r; }
    });
  });
  return dueno;
}
function mezclar(){
  var porClave = {}, listas = [], lleNuevas = false, histReales = [];
  Object.keys(ctx.msgsHist).forEach(function(t){ if(conLlegadas(ctx.msgsHist[t] || [], true)) lleNuevas = true; });
  if(conLlegadas(ctx.msgsCom, false)) lleNuevas = true;
  if(lleNuevas){ guardarCache(); publicarTabs(); }
  var dueno = duenosFila();
  Object.keys(ctx.msgsHist).sort().forEach(function(t){
    var l = (ctx.msgsHist[t] || []).filter(function(m){ return !m.fila || dueno[m.fila] === m; });
    if(l.length) listas.push(l);
    l.forEach(function(m){
      histReales.push(m);
      var item = {ts: fecha(m.iso), tema: normTema(m.tag || m.tema || t || ""), ts_resp: m.ts_resp || 0, usado: false};
      var k = claveMsg(m);
      (porClave[k] = porClave[k] || []).push(item);
      var kc = claveCierreMsg(m);
      if(kc) (porClave[kc] = porClave[kc] || []).push({ts: item.ts, tema: item.tema, ts_resp: 0, cierre: true, usado: false});
    });
  });
  // 6945 {evitar-desaparicion-mensajes-tablero}: deduplicación 1-a-1 aislada por pestaña.
  // Un "ok" o respuesta corta en otra pestaña, o repetida después de que ya contestaron la anterior,
  // nunca se borra de `msgsCom` por chocar con otra fila del historial.
  function temaCompatibleDedup(hTema, mTema){
    if(!mTema || mTema === AUTO || !hTema || hTema === AUTO) return true;
    return deEstaTab(hTema, mTema) || deEstaTab(mTema, hTema);
  }
  function consumirDup(cands, ts, m, esCierre){
    if(!cands || !cands.length) return false;
    var mTema = normTema(m.tag || m.tema || "");
    var ventana = m.clase === "yo" ? (m.enviando ? 15000 : CERCA_YO) : CERCA;
    var tsCreado = (m.clase === "yo" && m.creado) ? (fecha(m.creado) || 0) : 0;
    var tsRefResp = (m.clase === "yo" && tsCreado) ? Math.min(ts || tsCreado, tsCreado) : ts;
    var mejor = -1, mejorDist = Infinity;
    for(var i = 0; i < cands.length; i++){
      var c = cands[i];
      if(c.usado) continue;
      if(!esCierre && !temaCompatibleDedup(c.tema, mTema)) continue;
      if(m.clase === "yo" && c.ts_resp && tsRefResp > c.ts_resp + 2000) continue;
      var dist = Math.abs(c.ts - ts);
      if(tsCreado){
        var distC = Math.abs(c.ts - tsCreado);
        if(distC < dist) dist = distC;
      }
      if(dist < ventana && dist < mejorDist){ mejor = i; mejorDist = dist; }
    }
    if(mejor < 0) return false;
    cands[mejor].usado = true;
    return true;
  }
  // lo que ya esta en el historial no se pinta de nuevo cuando vuelve por el poll de comentarios
  var sueltos = ctx.msgsCom.filter(function(m){
    var ts = fecha(m.iso);
    var mTema = normTema(m.tag || m.tema || "");
    if(esCmdClearWeb(m.texto)) return false;
    var cMs = mTema ? chatClearMs(mTema) : 0;
    if(cMs > 0 && ts > 0 && ts <= cMs) return false;
    if(consumirDup(porClave[claveMsg(m)], ts, m, false)) return false;
    var kc = claveCierreMsg(m);
    if(kc && consumirDup(porClave[kc], ts, m, true)) return false;
    return true;
  });
  if(sueltos.length) listas.push(ordenarCronologico(sueltos));
  // 6945: respuestas intermedias preservadas en vivo (`msgsVivos`) siguen visibles hasta que llega su fila real
  var vivosActivos = typeof reconciliarVivos === "function" ? reconciliarVivos(histReales.concat(sueltos)) : [];
  if(vivosActivos.length) listas.push(ordenarCronologico(vivosActivos));
  ctx.msgs = ordenarCronologico(sinDobles(mezclarOrdenadas(listas)).filter(function(m){ return !esEstadoTransitorio(m); }));
  recalcularTemas();
  chatMezclado = chatSello;        // 1997 {pestana}: hasta aca esta mezclado
  return ctx.msgs.length;
}
// dos respuestas al mismo mensaje (facundo, 2026-09-13): si contestaron el server y cloud, se ve solo la de
// cloud. mismo mensaje de facundo, mismo `[tema]` y menos de 3 min entre las dos. un aviso (sin tag) no cuenta.
// 6945: nunca borra cierres de tarea ni respuestas de turnos distintos (`ts_envio` o `pregunta` diferentes),
// y agrupa por el último mensaje de `yo` de ESA pestaña (no global).
var DOBLE_MS = 180000;
function sinDobles(l){
  var ultYoPorTab = {}, grupos = {}, fuera = {};
  l.forEach(function(m, i){
    var tm = normTema(m.tag || m.tema || AUTO);
    if(m.clase === "yo"){ ultYoPorTab[tm] = i; return; }
    if(m.clase !== "agente" || !m.tag || m.tarea || m.vueloProvisional || esCierreTarea(m.texto)) return;
    var u = ultYoPorTab[tm];
    if(u === undefined) return;
    var k = u + "|" + tm;
    (grupos[k] = grupos[k] || []).push(i);
  });
  function mismaPreguntaDoble(a, b){
    if(a.ts_envio && b.ts_envio){
      var ta = fecha(a.ts_envio), tb = fecha(b.ts_envio);
      if(ta && tb && Math.abs(ta - tb) > 30000) return false;
    }
    if(a.pregunta && b.pregunta){
      var pa = String(a.pregunta).replace(/\s+/g, " ").trim().toLowerCase();
      var pb = String(b.pregunta).replace(/\s+/g, " ").trim().toLowerCase();
      if(pa && pb && pa !== pb) return false;
    }
    return true;
  }
  Object.keys(grupos).forEach(function(k){
    var g = grupos[k], nube = g.filter(function(i){ return l[i].nodo === "cloud"; });
    if(g.length < 2 || !nube.length) return;
    g.forEach(function(i){
      if(l[i].nodo === "cloud") return;
      var t = fecha(l[i].iso);
      if(nube.some(function(j){ return Math.abs(fecha(l[j].iso) - t) < DOBLE_MS && mismaPreguntaDoble(l[i], l[j]); })) fuera[i] = true;
    });
  });
  return l.filter(function(m, i){ return !fuera[i]; });
}
// nodo y modelo de cada respuesta (2026-09-13): el daemon los manda en `<!--nodo:cloud modelo:fable dur:12
// cuello:modelo-->` abajo de la marca, y en `chat/<tema>.json` como campos. la misma logica que
// `recetas/chat_estado.leer_meta` (tambien entiende el `[cloud]` viejo en el cuerpo).
var RE_META = /^\s*<!--nodo:([^>]*?)-->\s*\n?/, RE_NODO_VIEJO = /^((?:\s*\[[\w\/#-]+\])?)\s*\[(mac|cloud|nube)\]\s*/i;
function leerMeta(cuerpo){
  cuerpo = String(cuerpo || "");
  var meta = {}, m = RE_META.exec(cuerpo);
  if(m){
    ("nodo:" + m[1]).split(/\s+/).forEach(function(p){
      var i = p.indexOf(":");
      if(i > 0 && p.slice(i + 1)) meta[p.slice(0, i)] = p.slice(i + 1).replace(/_/g, " ");
    });
    if(meta.dur !== undefined){ meta.dur = parseInt(meta.dur, 10); if(isNaN(meta.dur)) delete meta.dur; }
    if(meta.envio !== undefined){ meta.envio = parseInt(meta.envio, 10); if(isNaN(meta.envio) || meta.envio <= 0) delete meta.envio; }
    return {meta: meta, cuerpo: cuerpo.slice(m[0].length)};
  }
  var v = RE_NODO_VIEJO.exec(cuerpo);
  if(v){
    meta.nodo = /nube/i.test(v[2]) ? "cloud" : v[2].toLowerCase();
    var tg = (v[1] || "").trim();
    cuerpo = (tg ? tg + " " : "") + cuerpo.slice(v[0].length);
  }
  return {meta: meta, cuerpo: cuerpo};
}
function modeloCorto(s){
  s = String(s || "").trim();
  var b = s.toLowerCase(), ks = ["fable", "opus", "sonnet", "haiku"];
  for(var i = 0; i < ks.length; i++) if(b.indexOf(ks[i]) >= 0) return ks[i];
  if(!s) return "";
  if(b.indexOf("sin modelo") === 0) return "sin modelo";
  return s.split(/[\/:\s]/)[0].slice(0, 20);
}
// ---------- 2417 {boton}: `lo entendiste mal` (facundo, 2026-09-29) ----------
// cada respuesta del chat lleva un boton chico al pie. no escribe nada en la caja y no le pide a facundo que
// repita el pedido: manda `#mal <ts>` (el `ts` de ESA fila del jsonl) y el daemon, sin modelo, anota el
// entendimiento errado en la memoria de la pestaña y re-larga ESE turno con la instruccion de preguntar antes
// de tocar nada. sin `ts` no se pinta: el turno no se adivina (una respuesta recien llegada por el buzon lo
// toma en cuanto se publica su fila, que es el mismo segundo).
var MARCA_MAL = "[entendiste mal]";
function sinMarcaMal(t){
  var s = String(t || "");
  if(s.indexOf(MARCA_MAL) !== 0) return s;
  var i = s.indexOf("\n\n");
  return "`lo entendiste mal` · " + (i < 0 ? "" : s.slice(i + 2).trim());
}
// las pruebas (`prueba_web_mal`) se quedan con lo que mandaria el boton en vez de dejarlo salir al buzon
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
// 3779 {audio-cabecera} (facundo, 2026-10-15): el reproductor de las respuestas de flaudio arranca OCULTO y se
// despliega con un `▶` en la cabecera del mensaje (`.audtog`); el de los mensajes de facundo sigue visible. `AUD_ABIERTOS`
// guarda cual desplegó (por mensaje, no por nodo) para que un repintado del hilo no lo vuelva a cerrar.
var AUD_ABIERTOS = {};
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
  // chico, pegado al `mini` de la cabecera: el `.bterm` de 8x10 de padding es para las cajas, no para una linea de 13 px
  b.style.cssText = "padding:0 6px;margin-left:8px;font-size:12px;line-height:18px;min-width:0;vertical-align:baseline";
  pintar(b, !!AUD_ABIERTOS[clave]);
  b.addEventListener("click", function(e){
    e.stopPropagation();
    var abrir = player.style.display === "none";
    if(abrir) AUD_ABIERTOS[clave] = true; else delete AUD_ABIERTOS[clave];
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
  // 1963 {player} + 2044 {audiotodas}: en TODAS las pestañas el audio va abajo del mensaje y entero, como
  // reproductor de dos renglones (`playerAudio`): el de flaudio (`m.audio`, daniela) y los que manda facundo
  var auds = audiosDeMsg(m);
  if(m.id) div.dataset.id = m.id;
  var cab = document.createElement("div");
  cab.innerHTML = '<span class="quien"></span><span class="ts"></span>';
  cab.querySelector(".quien").textContent = m.quien;
  var isoMsg = m.iso || new Date().toISOString();
  cab.querySelector(".ts").textContent = ctx.formatoTsMsg(isoMsg);
  div.dataset.dia = diaBA(fecha(isoMsg));   // 2132 {dia}: de que dia es, para la linea separadora del hilo
  // `claudio · 12:46 · cloud`: que nodo contesto (facundo, 2026-09-13: el modelo viaja en el json pero no se
  // pinta). mensajes viejos sin nodo: nada.
  // `f · 12:46 · iphone`: desde que dispositivo escribio facundo (1140). mensajes viejos sin `desde`: nada.
  // `f · 12:46 · iphone · app`: si escribio desde la pwa o desde safari/otro navegador (1215)
  var derivDesdeEtq = (m.clase === "agente" && m.derivado_de)
    ? ("desde " + (typeof visibleTab === "function" ? visibleTab(m.derivado_de) : m.derivado_de)) : null;
  var info = (m.clase === "yo" ? [m.disp, m.modo] : [derivDesdeEtq, m.nodo]).filter(function(x){ return !!x; });
  if(info.length){
    var sp = document.createElement("span");
    sp.className = "nodo"; sp.textContent = " · " + info.join(" · ");
    cab.appendChild(sp);
  }
  // mini estado antes del [▶]: cuanto tardo la ida y vuelta y que fue lo mas lento
  if(m.duracion_s !== undefined && m.duracion_s !== null && m.duracion_s !== ""){
    var mi = document.createElement("span");
    mi.className = "mini";
    mi.textContent = fmtTiempo(m.duracion_s) + (m.cuello ? " · " + m.cuello : "");
    cab.appendChild(mi);
  }
  // 2044 {audiotodas}: el `[▶]` chico de daniela en la cabecera se fue ("saca tambien el audio chiquito que
  // hay ahora"); el audio de la respuesta (campo `audio` de la fila, que llega en el poll siguiente al texto)
  // se pinta abajo del mensaje, entero, con `playerAudio`. 3779 {audio-cabecera}: en las respuestas de flaudio ese
  // reproductor sale oculto y la cabecera lleva un `▶` NUEVO (`.audtog`, no el `.play` viejo) que lo despliega.
  // 1776: el hilo que facundo ya vio mientras contestaba (entendi, textos intermedios), del jsonl (`tramos`) o
  // adoptado del bloque en vuelo; arriba del cuerpo, mismo orden, nunca editado. 1850: el comando crudo y su salida
  // (`salida` de un daemon viejo) no se pintan nunca. 1868 (facundo, 2026-09-17: "cuando ya me respondiste, esta
  // bien ver el razonamiento antes y que quede"): las lineas `hecho` SI quedan, cada una en su linea, apagadas.
  // 3307 (facundo, 2026-10-08): las herramientas se agrupan en una consola colapsable para no tener mas de 5 o 6 lineas
  function resumirPasos(textos){
    var cats = [];
    (textos || []).forEach(function(t){
      var txt = String(t || "").toLowerCase();
      var c = "herramientas";
      if(txt.indexOf("leyendo") === 0 || txt.indexOf("mirando") === 0) c = "inspección";
      else if(txt.indexOf("buscando") === 0) c = "búsqueda";
      else if(txt.indexOf("corriendo") === 0) c = "ejecución";
      else if(txt.indexOf("editando") === 0 || txt.indexOf("escribiendo") === 0) c = "edición";
      if(cats.indexOf(c) < 0) cats.push(c);
    });
    return cats.join(", ") || "herramientas";
  }
  // las `ACCION <id>:` salen del cuerpo antes que nada: abajo van como caja verde `dale`, no como texto
  var acc = m.clase === "agente" ? accionesDe(m.texto) : null;
  var textoSinAcc = acc && acc.cuerpo !== null ? acc.cuerpo : m.texto;
  var ops = m.clase === "agente" ? (textoSinAcc === m.texto ? cajasDe(m) : cajasDe({texto: textoSinAcc, opciones: m.opciones, tramos: m.tramos, pregunta: m.pregunta})) : null;
  var cuerpoOps = ops && ops.cuerpo !== null ? (ops.despues ? ops.antes : ops.cuerpo) : null;   // 3752: sin la prosa de abajo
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
    // Si quedo un tramo `texto` visible antes del cuerpo final, no dejar colgado abajo un `paso` efimero de
    // etapa `respondiendo` (`cerrando la idea`, `pasando en limpio`, `escribiendo la respuesta`) suelto en el medio.
    if(tt.some(function(t){ return tipoTramo(t) === "texto"; })){
      while(tt.length && tipoTramo(tt[tt.length - 1]) === "paso" && tt[tt.length - 1].etapa === "respondiendo"){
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
  // 2336 {cambios} + 3767 {audio} + 6770 + 2026-12-08 {textos-y-cajas-de-raiz} (facundo: "la orden dice 'arriba' y la
  // caja está arriba. las cajas tienen que ir al final"): el orden de un mensaje es SIEMPRE
  // cabecera -> hilo -> contenido en orden natural (texto y bloques `.drafts` intercalados tal como fueron escritos,
  // SIEMPRE arriba de las cajas) -> cajas (`nodoAcciones` + `nodoCajas`) -> comparación (`despues-cajas`) -> tardes -> audio.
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
  // 2561 {hacerlo}: el pie `lo entendiste mal` (2417) ya no se pinta, y desde la 2566 tampoco la caja `ninguna,
  // entendieron mal`: el voto es el puntaje 0-5, y escribir cierra la ronda sin voto. `nodoAccMsg` queda para el revert.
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
  var dpcTxt = ops && ops.lista.length && ops.despues ? (auds.length ? sinMarcaAudio(ops.despues) : ops.despues) : "";
  if(dpcTxt){   // 3752: la comparacion entre opciones, DESPUES de las cajas
    var dpc = document.createElement("div");
    dpc.className = "cuerpo despues-cajas";
    dpc.innerHTML = resaltar(dpcTxt);
    div.appendChild(dpc);
    if(m.clase === "agente") ponerCopiar(dpc);
  }
  if(m.clase === "agente" && m.tardes && m.tardes.length) div.appendChild(nodoTardes(m.tardes));
  // el reproductor completo, uno por audio (2044: en todas las pestañas), al FINAL DE TODO: despues de las cajas y
  // de la comparacion (`despues-cajas`) (2336 + 3767). 3779 {audio-cabecera}: en las respuestas de
  // flaudio el reproductor va OCULTO (`display:none`) y lo despliega el `▶` de la cabecera (`.audtog`, junto al `mini`);
  // en los mensajes de facundo sigue visible y automatico.
  var plAgente = [];
  auds.forEach(function(sa){ var p = playerAudio(sa, "escuchar"); div.appendChild(p); plAgente.push(p); });
  if(!auds.length && !destDeriv && audioEnCamino(m)){ var pc = playerEnCamino(); div.appendChild(pc); plAgente.push(pc); }
  if(audOcultoPorDefecto(m) && plAgente.length){
    // un solo boton por mensaje, aunque lleve varios audios: despliega/oculta todos juntos
    var tog = botonAudioCabecera(m, plAgente[0]);
    var pintarTodos = function(){ plAgente.forEach(function(p){ p.style.display = plAgente[0].style.display; }); };
    tog.addEventListener("click", pintarTodos);
    pintarTodos();
    cab.appendChild(tog);
  }
  div.__msg = m;          // el menu contextual (delegado) lee el mensaje del nodo
  nodosCuerpo.forEach(function(elC){
    if(m.clase === "agente" && !destDeriv) ponerCopiar(elC);   // 1214: `copiar` de un toque en links, claves y code
    cargarImagenes(elC);
    cargarVideos(elC);
    cargarAudios(elC);
  });
  return div;
}
// 2563 {caja} (facundo, 2026-09-30: "los que llegan tarde, metelos en gris"): el `entendí` de un modelo que no
// llego al corte de 25 s va abajo de las cajas, gris y sin boton: no se toca, no suma y dice a los cuantos segundos.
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
  // 1776: la respuesta que cierra el bloque en vuelo se lleva su hilo (lo pintado no desaparece ni se repite)
  if(!arriba) adoptarVuelo(m);
  // 1212: respuesta nueva con cajas -> se limpia el estado viejo antes de pintarla (no se hereda una marca)
  if(m.clase === "agente" && tieneCajas(m) && purgarOpc() && !ctx.renderando) refrescarCajas();
  // 2096 {codigocaja} + 3868 {orden-directa-cola}: un mensaje de f que es SOLO el codigo o el envio directo de
  // una caja no se pinta como burbuja (la marca visual es la caja tocada: letra, hora y el checkmark `enviada`).
  // sigue en `msgs`, asi los otros dispositivos deducen de el que esa opcion ya salio o se revirtio.
  var oculto = m.clase === "yo" && esMensajeCaja(m.texto);
  if(deEstaTab(m.tema, temaActivo()) && lista && !oculto){
    var n = nodoMsg(m);
    n.dataset.clave = claveNodo(m); n.dataset.firma = firmaMsg(m);
    if(arriba){
      lista.insertBefore(n, lista.firstChild);
    } else {
      // 6949: mantener secuencia cronológica incluso en inserciones optimistas sin `mezclar()`
      var tNuevo = fecha(m.iso), refSig = null;
      if(tNuevo){
        var existentes = lista.querySelectorAll(".msg[data-clave]");
        for(var ei = 0; ei < existentes.length; ei++){
          var tEx = fecha(existentes[ei].__msg && existentes[ei].__msg.iso);
          if(tEx && tEx > tNuevo){ refSig = existentes[ei]; break; }
        }
      }
      if(refSig) lista.insertBefore(n, refSig); else lista.appendChild(n);
    }
  }
  // f contesto (1168): ya no se cierran todas las cajas; cada una se deduce de lo que dijo (letra sola = la mas
  // reciente, con cita = la de esa respuesta, `me arrepentí` = la reabre)
  if(!arriba && m.clase === "yo" && !ctx.renderando) refrescarCajas();
  if(!arriba && m.clase === "agente") spConfirmo(m);   // 1432: la confirmacion de una carga del widget de salud
  if(!ctx.renderando) sepDias();                            // 2132 {dia}: el hilo cambio, las separadoras tambien
  if(!arriba && vueloDe(temaActivo())) pintarVuelo();   // el bloque en vuelo de la pestaña activa queda siempre al final
}
// 2132 {dia} (facundo, 2026-09-19: "si son de otro dia que no es hoy... el separador"): entre el ultimo
// mensaje de un dia y el primero del siguiente va UNA linea con el dia que empieza (`ayer`, `hoy`, `18/09`).
// arriba del primer mensaje del hilo nunca va: si la charla arranca hoy no se pinta nada. la dibuja el css
// (`.diasep`), nunca un `---` de texto. el bloque en vuelo (`#vuelo`, sin `data-dia`) no cuenta.
// 2149 {pestana}: tambien incremental. antes borraba TODAS las separadoras y las volvia a crear en cada render,
// asi que aunque no hubiera cambiado nada el dom quedaba sucio y el siguiente `anclaMedir` pagaba un layout
// entero. ahora la que ya esta donde va se deja tal cual y solo se toca lo que sobra o falta.
function claveNodo(m){
  if(m.id !== undefined && m.id !== null && m.id !== "") return String(m.id);
  return m.clase + "|" + (m.iso || "") + "|" + String(m.texto || "").slice(0, 60);
}
// todo lo que `nodoMsg` mira para dibujar. si dos firmas son iguales, las dos burbujas son identicas.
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
  }catch(x){ return String(Math.random()); }   // algo raro adentro: se rehace, nunca se reusa de mas
}
// los mensajes que van en la pestaña activa, en orden (mismo criterio que tenia `pintarMsg`)
function msgsVisibles(){
  return ctx.msgs.filter(function(m){
    // 2096 {codigocaja} + 3868 {orden-directa-cola}: un mensaje de f que es SOLO el codigo o envio directo de una caja no se pinta como burbuja
    return deEstaTab(m.tema, temaActivo()) && !(m.clase === "yo" && esMensajeCaja(m.texto));
  });
}
// 2149 {pestana} + 6965 {acelerar-chat-y-tablero}: el nodo de un mensaje sobrevive a que lo saquen del dom.
// tope ampliado (4000) para mantener varias pestañas largas vivas en memoria sin eviccion en cada cambio de tab,
// y render inicial en frio por ventana visible + hidratacion incremental en frames siguientes.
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
    // 6965: rAF mantiene sincronía con 60/120Hz en navegador real y el fallback 24ms evita estancamiento si rAF está frenado
    _hidratarTimer = {rafId: requestAnimationFrame(fn), tId: setTimeout(fn, 24)};
  }else if(typeof MessageChannel !== "undefined"){
    // 6965: en pestaña oculta/headless setTimeout se frena a 1Hz; MessageChannel cede el hilo sin throttling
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
            if(m.clase === "agente" && tieneCajas(m)) huboCajas = true;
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
            if(mD.clase === "agente" && tieneCajas(mD)) huboCajas = true;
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
function podarNodoCache(){
  var ks = Object.keys(nodoCache);
  if(ks.length <= NODO_CACHE_TOPE) return;
  ks.sort(function(a, b){ return (nodoCache[a].__visto || 0) - (nodoCache[b].__visto || 0); });
  ks.slice(0, ks.length - NODO_CACHE_TOPE).forEach(function(k){ delete nodoCache[k]; });
}
// registro de salidas (facundo, 2026-11-10, qd3d): una respuesta entera y sus cajas desaparecieron del chat y
// no hubo con que saber por que. cada vez que `sincronizarLista` saca de la pestaña ACTIVA una fila que ya
// estaba pintada (y que no se rehace en el mismo render) deja una linea: cuando, la pestaña, cuantas filas
// habia antes y cuantas quedaron, el motivo de cada fila y de que llamada vino el repintado. es local: ni
// red ni tokens, vive en memoria y en `localStorage` (`agente_reg_salidas`), con tope. cambiar de pestaña
// saca las filas de la otra a proposito y no cuenta. se lee con `__agente.registroSalidas()`.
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
  if(firma && firmaMsg(m) !== firma) return "clave-ahora-de-otra-fila";   // el id es posicional: sacar una fila corre las demas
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
    vis.forEach(adoptarVuelo);                 // 1776: la respuesta que cierra el bloque en vuelo se lleva su hilo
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
      if(m.clase === "agente" && tieneCajas(m)) hayCajasVis = true;
      n.__visto = ahora;
      nodoCache[k] = n;
      quiero.push(n);
    }
    var sacados = 0, movidos = 0, sello = ++renderSello, perdidas = [], claves = {};
    for(var qi = 0; qi < quiero.length; qi++){
      quiero[qi].__sello = sello;
      claves[quiero[qi].dataset.clave] = true;
    }
    // 6965: al cambiar de pestaña (o poblar lista vacia), reemplazar en bloque con DocumentFragment + `.diasep` inline
    if(cambiandoTab || (antesReg === 0 && quiero.length > 0)){
      var ch = lista.firstChild, refExtra = null;
      while(ch){
        var sig = ch.nextSibling;
        if(ch.dataset && ch.dataset.clave){
          if(ch.__sello !== sello){
            if(!claves[ch.dataset.clave]) perdidas.push(ch);
            sacados++;
          }
          lista.removeChild(ch);
        }else if(ch.className === "diasep"){
          lista.removeChild(ch);
        }else if(!refExtra){
          refExtra = ch;
        }
        ch = sig;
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
    // 6956 {estabilizar-sync-cambio-pestana}: las últimas burbujas (mensajes del día / cola visible) nunca quedan con
    // `content-visibility: auto`, evitando el frame negro vacío al volver a una pestaña o cambiar el alto de `#vuelo`.
    var colaDesde = Math.max(0, quiero.length - CV_COLA_SIN_SALTEO);
    for(var ci = colaDesde; ci < quiero.length; ci++){ cvSoltarNodo(quiero[ci]); }
    perf.nodos = nuevos; perf.reusados = reusados; perf.sacados = sacados; perf.movidos = movidos;
    if(inicio > 0 || fin < vis.length){
      _hidratarPend = {gen: _hidratarGen, tab: tabReg, vis: vis, desde: inicio, hasta: fin};
      perf.hidratando = 1;
      _hidratarProgramar(0);
    }
    // 1212: el estado viejo de las cajas se purga UNA vez por render (antes era una por mensaje) y las cajas
    // se refrescan porque un nodo reusado trae la marca con la que se pinto, no la de ahora
    if(hayCajasVis){ purgarOpc(); refrescarCajas(); }
    for(var spi = inicio; spi < fin; spi++){
      if(vis[spi].clase === "agente") spConfirmo(vis[spi]);   // 1432: la carga del widget de salud
    }
  } finally {
    ctx._dedBatch = prevBatch;
  }
}
// 1776: el hilo que facundo ya vio mientras el bloque estaba en vuelo se lo lleva la respuesta que lo cierra
// 6945: una respuesta de un turno ANTERIOR (`ts_envio` anterior a `v.ref - 15s` o ya reconciliada contra un vivo
// anterior) NO corresponde al vuelo actual `v` y jamás puede cerrarlo prematuramente.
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
// un nodo reusado sigue apuntando al objeto viejo: las cajas leen el mensaje por `cajaMsg`, se reapunta
function adoptarCajas(n, m){
  var c = n.querySelector(".opciones");
  if(c && c.dataset.clave){
    ctx.cajaMsg[c.dataset.clave] = m;
    var dMsg = diaBA(fecha(m && m.iso));
    if(dMsg) c.dataset.diaMsg = dMsg;
  }
}
function alFinal(){ abajo(); }
// abrir la web, volver al foco o cambiar de pestaña te deja **donde estabas**, no al final (facundo,
// 2026-09-11). el fondo sigue siendo el default: `aplicarVista` solo mueve si habia algo guardado.
// 1650 {historial} (facundo, 2026-09-21: "ES A ALGUN LUGAR, ME CAMBIA DE DONDE ESTOY"): un repintado con el
// historial subido a mano NO puede aplicar `vistas[tema]`, que es una vista GUARDADA (con su ancla y su delta, y
// pisada por la del otro dispositivo si su `ts` es mas nuevo). la posicion ya la conserva `renderYa` midiendo el
// ancla justo antes de tocar el dom: aca no se escribe `scrollTop`.
function restaurarVistas(){ if(selTxViva() || ctx.subioAMano) return false; return aplicarVista(); }   // 1622
// 1770 (facundo, 2026-09-16): el chat nunca queda arriba. antes `irDonde` iba al fondo y restauraba la
// vista en un `requestAnimationFrame`, que no corre si la pagina recargo sin estar a la vista (el
// chequeo de version es cada 60 s, tambien con el celu bloqueado) y `abajo()` con el alto sin medir
// dejaba `scrollTop` en 0. ahora: `asentarVista` aplica el ancla (o va al fondo) en el acto, se
// repite en dos rAF, cada vez que `#lista` cambia de alto durante `ASENTAR_MS` (fotos y layout que
// llegan tarde) y al volver al foco si quedo pendiente; un gesto de facundo (dedo o rueda) lo corta.
var ASENTAR_MS = 1500, asentarHasta = 0, asentarPendiente = false;
function asentarVista(){
  if(!hist || !lista) return false;
  if(selTxViva()) return false;     // 1622: queda pendiente y se asienta al soltar la seleccion
  if(ctx.subioAMano) return false;      // 1650: subio a mano -> ni el ResizeObserver ni el volver al foco lo mueven
  var conLayout = hist.clientHeight > 0 && (hist.scrollHeight > hist.clientHeight || !lista.querySelector(".msg"));
  if(!aplicarVista()) abajo();
  if(conLayout){ asentarPendiente = false; cvRepasar(); }   // 1822 {assertion}: el layout ya esta hecho, medir es gratis
  return conLayout;
}
// 1822 {assertion} (facundo, 2026-09-23: "que esos ~35 ms bajen y el 1.8x se cumpla solo"): cambiar de
// pestaña costaba ~35 ms y 22 de esos eran UN layout (`Performance.getMetrics`: `LayoutDuration` 22 ms,
// `RecalcStyleDuration` 4, `ScriptDuration` 0). o sea que el gesto ya no gasta nada en js -eso lo arreglo la
// 2149-: lo que queda es que para saber donde termina el historial el navegador tiene que maquetar el texto de
// las ~50 burbujas de esa charla, no el de las 6 que se ven.
// `content-visibility:auto` saltea el maquetado de lo que esta fuera de la pantalla y lo baja a 1.7 ms (medido,
// 20x), pero puesto a secas en el css MIENTE el alto: el `scrollHeight` pasa a ser una estimacion y ahi se rompe
// justo lo que no se puede romper -el ancla de la 1813 ({primeralinea}) y la vista guardada de cada pestaña-.
// medido tambien: con `contain-intrinsic-size: auto 90px` en el css, `prueba_web_ancla` y `prueba_web_seleccion`
// se ponen rojas.
// por eso el salteo se prende SOLO con el alto REAL de cada burbuja: se mide una vez con el layout ya hecho
// (`cvRepasar` corre con el layout limpio, asi que leer `offsetHeight` no fuerza nada) y se escribe como
// `contain-intrinsic-size`. una burbuja que todavia no se midio no se saltea: la primera vez que se abre una
// pestaña se paga el layout entero, como siempre, y de ahi en mas es gratis. si cambia la forma del scroller
// (girar el celu, resize, teclado, swap de css) los altos medidos ya no valen: `anclaRelayout` los suelta todos
// y se vuelve a medir con el layout nuevo.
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
// se llama con el layout LIMPIO (al final de `asentarVista`, que acaba de forzarlo): leer `offsetHeight` aca
// no cuesta un layout mas. lo que ya tiene su alto no se vuelve a tocar.
var CV_COLA_SIN_SALTEO = 24;   // 6956 / 6959: los mensajes recientes nunca se saltean con content-visibility:auto
var cvAdentro = false;
function cvRepasar(){
  if(cvAdentro || !lista || !hist || !hist.clientHeight) return;   // el RO de `#lista` entra por `asentarVista`
  var w = hist.clientWidth;
  if(w !== cvAncho){ cvSoltar(); cvAncho = w; return; }   // ancho nuevo: se mide en la pasada siguiente
  // PRIMERO se leen todos los altos y DESPUES se escriben todos los estilos. intercalado, cada escritura
  // ensucia el layout y el `offsetHeight` de la burbuja siguiente lo fuerza de nuevo: son 50 layouts en vez
  // de cero, y medido asi un cambio de pestaña pasaba de 35 ms a 1.170 ms.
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
    // el alto va con decimales (`getBoundingClientRect`, no `offsetHeight`, que redondea a entero): con el
    // entero cada burbuja pierde hasta un pixel, `#lista` cambia de alto al prenderse el salteo y el
    // `ResizeObserver` entra en loop (`ResizeObserver loop completed with undelivered notifications`).
    var h = n.getBoundingClientRect().height;
    if(h) pend.push([n, Math.round(h * 1000) / 1000]);
  }
  cvAdentro = true;
  try{ pend.forEach(function(x){
    // dos ejes: el ancho va `none` (una burbuja de bloque lo saca igual del contenedor) y el alto es el
    // medido. `auto` deja que el navegador se quede con el alto de verdad de la ultima vez que la dibujo.
    x[0].style.containIntrinsicSize = "auto none auto " + x[1] + "px";
    x[0].style.contentVisibility = "auto";
  }); } finally { cvAdentro = false; }
}
// 3054: una burbuja salteada (fuera de pantalla) se queda con el alto medido antes de que le cargue una imagen:
// `content-visibility:auto` no la maqueta y el `contain-intrinsic-size` viejo manda. `load` no burbujea, asi que
// se escucha en captura sobre `#lista` (corre ANTES que el `load` de la propia imagen, que es el que repone el
// ancla): se suelta el salteo de ESA burbuja, se maqueta con su alto real y `cvRepasar` la vuelve a medir.
// `forzar` = cambio de pestaña: lo que se ve es otra charla, asi que la marca de "subio a mano" (que era de la
// pestaña anterior) se apaga y la vista de la nueva se aplica. sin `forzar` (sync, volver al foco, historial que
// llega) la marca manda y no se mueve nada.
function irDonde(forzar){
  if(forzar) subioAManoSoltar();    // 1650 {historial}
  asentarPendiente = true;
  asentarHasta = Date.now() + ASENTAR_MS;
  asentarVista();                           // ya, con el layout que hay
  requestAnimationFrame(function(){ requestAnimationFrame(asentarVista); });   // y con el alto de verdad
}
function ruidoso(e){  // 401 ya abrio el login y "freno" ya aviso: no repetir en rojo
  var m = e && e.message;
  return !!m && m !== "401" && m !== "freno";
}
function sistema(t, clase){
  if(esEstadoTransitorio({clase: clase || "sistema", quien: "web", texto: t})) return;   // 1658: el estado va en el boton
  var pego = pegadoAbajo();
  var m = {clase: clase || "sistema", quien: "web", texto: t, iso: new Date().toISOString(),
           explicito: true, tema: temaActivo()};
  ctx.msgsCom.push(m); ctx.msgs.push(m); pintarMsg(m, false);
  if(pego) alFinal();
}
// ---------- {chat-celu-instantaneo}: el server avisa, el board pinta en el acto ----------
function novedadesArrancar(){
  if(ctx.nov.on || !lan.base || document.hidden || (!ctx.token && !ctx.lanStub)) return;
  if(Date.now() < ctx.nov.apagadoHasta) return;   // un server viejo sin `/chat/novedades`: se vuelve a probar en 10 min
  ctx.nov.on = true;
  novedadesVuelta(++ctx.nov.gen);
}
function novedadesParar(){
  ctx.nov.gen++; ctx.nov.on = false;
  if(ctx.nov.ctl){ try{ ctx.nov.ctl.abort(); }catch(x){} ctx.nov.ctl = null; }
}
function novedadesVuelta(gen){
  if(gen !== ctx.nov.gen) return;
  if(!lan.base || document.hidden){ ctx.nov.on = false; return; }
  var q = "?espera=25";
  if(ctx.nov.seq !== null) q += "&desde=" + ctx.nov.seq + (ctx.nov.sello ? "&sello=" + encodeURIComponent(ctx.nov.sello) : "");
  var ctl = typeof AbortController !== "undefined" ? new AbortController() : null, tmo = null, t0 = Date.now(), mal = false;
  ctx.nov.ctl = ctl;
  if(ctl) tmo = setTimeout(function(){ ctl.abort(); }, 40000);
  lanFetch(lan.base + "/chat/novedades" + q, {headers: {"authorization": "Bearer " + ctx.token}, cache: "no-store",
                                              signal: ctl ? ctl.signal : undefined})
    .then(function(r){
      if(r.status === 404 || r.status === 501){ ctx.nov.apagadoHasta = Date.now() + 600000; throw new Error("sin novedades"); }
      if(r.status === 401){ ctx.nov.apagadoHasta = Date.now() + 30000; throw new Error("401"); }   // token rechazado: el tick reabre cuando haya uno bueno
      // un server que todavia no tiene la ruta (daemon sin reiniciar) la contesta con un error: no se insiste cada 15 s
      if(!r.ok && ctx.nov.seq === null){ ctx.nov.apagadoHasta = Date.now() + 600000; throw new Error("http " + r.status); }
      if(!r.ok) throw new Error("http " + r.status);
      return r.json();
    })
    .then(function(j){
      if(gen !== ctx.nov.gen) return;
      // algo que contesta sin `seq` no es el endpoint de novedades (otro server, un proxy): no se gira sobre eso
      if(!j || typeof j.seq !== "number"){ ctx.nov.apagadoHasta = Date.now() + 600000; throw new Error("respuesta sin seq"); }
      ctx.nov.falla = 0; novedadesAplicar(j);
    })
    .catch(function(e){ mal = true; ctx.nov.error = (e && e.message) || String(e); })
    .then(function(){
      if(tmo) clearTimeout(tmo);
      if(gen !== ctx.nov.gen) return;
      ctx.nov.ctl = null;
      if(mal) ctx.nov.falla++;
      if(ctx.nov.falla >= 8){ ctx.nov.apagadoHasta = Date.now() + 120000; ctx.nov.falla = 0; }   // el server no contesta: el polling de siempre sigue y se reintenta en 2 min
      if(Date.now() < ctx.nov.apagadoHasta){ ctx.nov.on = false; return; }
      // sin falla vuelve ya (el server espera por nosotros); con falla, backoff; nunca mas de 3 vueltas por segundo
      var ms = mal ? Math.min(1000 * Math.pow(2, ctx.nov.falla - 1), 15000) : Math.max(0, 300 - (Date.now() - t0));
      setTimeout(function(){ novedadesVuelta(gen); }, ms);
    });
}
function novedadesAplicar(j){
  if(!j || typeof j.seq !== "number") return;
  var selloAntes = ctx.nov.sello;
  var baseAct = (lan && lan.base) || "";
  var ultAct = chatTabUltFetch[normTema(temaActivo())];
  var cambio = false;
  if(selloAntes !== null){
    cambio = j.sello !== selloAntes;
  } else if(j.sello){
    // 2026-12-21: primer /chat/novedades tras abrir o reconectar LAN: si la pestaña activa aun
    // no fue bajada fresca desde este mismo endpoint (o venia de GitHub / otro sello), bajar YA.
    var recienLan = !!(ultAct && ultAct.base === baseAct && !ultAct.sello && (Date.now() - ultAct.ts) < 3000);
    if(recienLan){
      ultAct.sello = j.sello;
      ultAct.seq = j.seq;
    } else if(!ultAct || ultAct.base !== baseAct || (ultAct.sello && ultAct.sello !== j.sello)){
      cambio = true;
    }
  }
  ctx.nov.seq = j.seq; ctx.nov.sello = j.sello;
  var nuevos = 0, pego = seguirAlFinal();
  (j.msgs || []).forEach(function(m){
    if(!m || !m.lid || ctx.lanMsgs[m.lid] || lidsPropios[m.lid]) return;   // lo mande yo, o ya lo trajo el buzon
    ctx.lanMsgs[m.lid] = true;                                              // y el comentario del buzon no lo repite
    var mc = /^<!--clear:([^:>]+):([^>]+)-->$/.exec(String(m.body || "").trim());
    if(mc){
      aplicarCorteClearLocal(mc[1], mc[2], Number(m.t || 0), true);
      nuevos++;
      return;
    }
    agregar({id: "lan-" + m.lid, body: m.body, created_at: m.iso}, false);
    nuevos++;
  });
  function pintar(){
    if(!nuevos && !chatPendiente()) return;
    mezclar(); render();
    if(pego) alFinal(); else restaurarVistas();   // {pelado}: subio a mano -> se queda donde esta
    if(!vueloDe(temaActivo())) vueloHidratarSiFalta();
  }
  if(nuevos) pintar();
  if(cambio){   // cambio una charla: la baja ya y pinta la pestaña activa sin esperar al resto ni al indice
    chatUlt = Date.now();
    var pintarTrasChat = function(){ pego = seguirAlFinal(); pintar(); };
    cargarChat(pintarTrasChat).then(pintarTrasChat).catch(function(e){ fallaRed("chat", e); });
  }
}

// ---------- carga ----------
function cargarEstado(){
  return api("GET", "/repos/" + REPO + "/issues/" + ctx.ISSUE, null, ctx.etagIssue).then(function(r){
    if(r.status === 304) return;
    ctx.etagIssue = r.etag;
    pintarEstado(r.json.body || "");
  });
}

function ruta(desdeIso){
  return "/repos/" + REPO + "/issues/" + ctx.ISSUE + "/comments?per_page=100&since=" + desdeIso;
}
// el daemon contesta con `[tema] ...` adelante (con_tag_tema): ese tag manda la respuesta a su
// pestaña y no se muestra como texto (ya lo dice la pestaña). los comandos cortos (status, cola,
// op N X) contestan sin tag: caen en la pestaña del mensaje anterior, que es desde donde salieron.
function agregar(c, arriba){
  ctx.vistos[c.id] = true;
  var b = (c.body || "").replace(RE_LAN_MARCA, "").replace(/\n?<!--tab-ticket:[^>]*-->/gi, ""), m;
  if(b.indexOf(MARCA) === 0){
    // `<!--nodo:cloud modelo:fable dur:12 cuello:modelo-->` va al header, no al cuerpo
    var lm = leerMeta(b.slice(MARCA.length).replace(/^\n/, "")), mm = lm.meta;
    var cuerpo = lm.cuerpo, mt = /^\[([\w\/#-]+)\]\s*/.exec(cuerpo), tag = null;
    // 1237: los `aviso: ...` que el daemon viejo comentaba en el buzon no se pintan: van a la campanita.
    // 3868 {orden-directa-cola}: el acuse técnico `encolada` y el `[sin modelo] frené ...` del revertir de una
    // caja `orden` tampoco se pintan como burbuja del chat (la confirmación visual es el estado de la caja).
    if(/^aviso: /.test(cuerpo) || /^encolada$/i.test(cuerpo.trim())) return null;
    if(mt && esTema(mt[1])){ tag = normTema(mt[1]); cuerpo = cuerpo.slice(mt[0].length); }
    else if(mm && mm.tema && esTema(mm.tema)){ tag = normTema(mm.tema); }
    var ultYo = null;
    for(var ui = ctx.msgsCom.length - 1; ui >= 0; ui--){ if(ctx.msgsCom[ui].clase === "yo"){ ultYo = ctx.msgsCom[ui]; break; } }
    if(!arriba && /^\[sin modelo\]\s+(frené|cancelé|no encontré|la \d+ ya )/i.test(cuerpo.trim())){
      if(ultYo && (ordenCajaMsg(ultYo.texto) || {}).tipo === "frenar") return null;
    }
    var temaIni = tag || (esCierreTarea(cuerpo) ? temaCierreTarea({clase: "agente", texto: cuerpo, iso: c.created_at}, ctx.msgsCom.concat(ctx.msgs)) : null);
    m = {id: c.id, clase: "agente", quien: QUIEN_AGENTE, texto: cuerpo, iso: c.created_at, srv: fecha(c.created_at), tag: tag,
         tema: temaIni, nodo: mm.nodo || null, modelo: mm.modelo ? modeloCorto(mm.modelo) : null,
         ts_envio: mm.envio ? new Date(mm.envio * 1000).toISOString() : null,
         duracion_s: mm.dur !== undefined ? mm.dur : null, cuello: mm.cuello || null,
         pregunta: (ultYo && ultYo.texto) || null};
  }else{
    var sd = sacarDesde(b), se = sacarEnviado(sd.texto), tg = null, texto = se.texto;
    var mp = RE_TEMA.exec(texto);
    if(mp && esTema(mp[1])){ tg = normTema(mp[1]); texto = texto.slice(mp[0].length); }
    else {
      var oc = ordenCajaMsg(texto);
      if(oc && oc.tema) tg = oc.tema;
    }
    // la hora de ENVIO manda sobre la que le puso github al comentario (1191): un audio se postea
    // recien cuando termino de subir, asi que `created_at` llega tarde. 2026-12-19: se valida el
    // desfase contra `created_at` igual que `daemon.marca_enviado` y se preserva `creado` para `#vuelo`/dedup.
    var envOk = enviadoValido(se.enviado, c.created_at);
    m = {id: c.id, clase: "yo", quien: QUIEN_F, texto: texto,
         iso: envOk ? new Date(envOk).toISOString() : c.created_at,
         creado: c.created_at || null, tag: tg,
         desde: sd.desde, disp: dispDe(sd.desde) || null, modo: modoDe(sd.desde) || null};
  }
  if(arriba) ctx.msgsCom.unshift(m); else ctx.msgsCom.push(m);
  return m;
}

// poll: pide solo desde el ultimo comentario que ya tengo. la url se queda quieta mientras no
// pasa nada, asi que el etag devuelve 304 y no gasta rate limit.
var comReqSeq = 0;        // 6956: descartar respuestas HTTP atrasadas fuera de orden de /comments
function cargarComentarios(reemplazar){
  if(reemplazar){ ctx.ultimoIso = null; }
  var reqSeq = ++comReqSeq;
  var ventana = new Date(Date.now() - horas * 3600 * 1000).toISOString();
  var desdeIso = (!reemplazar && ctx.ultimoIso) ? ctx.ultimoIso : ventana;
  return api("GET", ruta(desdeIso), null, reemplazar ? null : ctx.etagCom).then(function(r){
    if(reqSeq !== comReqSeq) return;
    if(r.status === 304) return;
    if(!reemplazar) ctx.etagCom = r.etag;
    var cs = r.json || [];
    if(reemplazar){
      // 6945 {evitar-desaparicion-mensajes-tablero}: nunca borrar mensajes recién enviados (`env:`/`enviando`)
      // ni mensajes llegados por LAN (`lan-...`) que todavía no replicaron a los comentarios de GitHub.
      var lidsEnCs = {};
      cs.forEach(function(c){
        var ld0 = RE_LAN_MARCA.exec((c && c.body) || "");
        if(ld0) lidsEnCs[ld0[1]] = true;
      });
      var ahoraRep = Date.now(), preservados = [], lanPres = {};
      ctx.msgsCom.forEach(function(m){
        if(!m) return;
        var mid = String(m.id || "");
        if(m.enviando || mid.indexOf("env:") === 0){
          preservados.push(m);
          return;
        }
        if(mid.indexOf("lan-") === 0){
          var lidM = mid.slice(4);
          if(!lidsEnCs[lidM] && Math.abs(ahoraRep - fecha(m.iso)) < 7200000){
            preservados.push(m);
            lanPres[lidM] = true;
          }
        }
      });
      ctx.msgsCom = preservados;
      ctx.vistos = {};
      ctx.lanMsgs = lanPres;
      preservados.forEach(function(m){ if(m.id !== undefined && m.id !== null) ctx.vistos[m.id] = true; });
    }
    var pego = seguirAlFinal() || reemplazar;
    var nuevos = 0;
    cs.sort(function(a, b){ return a.id - b.id; }).forEach(function(c){
      if(ctx.vistos[c.id]) return;
      var ld = RE_LAN_MARCA.exec(c.body || "");
      if(ld && ctx.lanMsgs[ld[1]]){ ctx.vistos[c.id] = true; ctx.ultimoIso = c.created_at; return; }   // ya se pinto al salir por la lan
      agregar(c, false);
      if(ld) ctx.lanMsgs[ld[1]] = true;   // {chat-celu-instantaneo}: el aviso del server no lo vuelve a pintar
      ctx.ultimoIso = c.created_at;
      nuevos++;
    });
    if(nuevos) ctx.etagCom = null;  // la url del proximo poll cambia (since nuevo)
    // el tema de cada mensaje depende del anterior, asi que se recalcula la charla entera y se
    // reparte de nuevo entre las pestañas (es una pasada por un par de cientos de mensajes)
    if(nuevos || reemplazar){ mezclar(); render(); }
    // 1657 {pelado}: un mensaje nuevo va al fondo SOLO si facundo ya estaba al final. si no, se queda
    // exactamente donde esta y `render` ya le dejo clavada la linea de arriba (1813).
    if(pego) alFinal();
  });
}


// ---------- historial por tema, completo, desde el buzon (facundo, 2026-09-11) ----------
// "cada vez que prendo el celu lo primero que veo es una conversacion re vieja": la web armaba el
// historial con los comentarios de las ultimas N horas y despues los repartia entre pestañas, asi que
// una pestaña con poca actividad reciente (`server`) abria vacia. ahora el daemon publica en el buzon
// `chat/<tema>.json` con TODA la charla de ese tema (`logs/chat-<tema>.jsonl`) y `chat/index.json`
// con `{tema: {ts, n}}`; cada pestaña baja la suya de una sola pasada, sin "cargar mas viejo".
var CHAT_INDEX = "chat/index.json";
var chatUlt = 0;           // ultima bajada del historial por el tick (el sync al abrir lo resetea)
var chatIndex = null;      // {tema: {ts, n}}
var etagChat = {};         // etag por archivo del buzon
// 2265 {clon}: el `#` de un clon pasa a `~` en el nombre del archivo del buzon. un `#` crudo en una url
// arranca el fragmento, asi que `chat/awtomic#2.json` se pediria como `chat/awtomic`. mismo mapeo que
// `clasificar_tema.slug_web()` del lado del server, que es quien lo escribe.
function archivoChat(tema){ return "chat/" + slugChat(tema) + ".json"; }
function slugChat(tema){ return normTema(tema).replace(/\//g, "-").replace(/#/g, "~"); }
// 2259 {redisenar} (facundo, 2026-09-28): la charla de un tema es una CARPETA append-only por dia
// (`chat/<slug>/index.json` + `chat/<slug>/AAAA-MM-DD.json`), asi que un mensaje nuevo cambia UN pedazo y
// el board se baja solo ese. antes cada mensaje reescribia el json entero del tema (763 KB en `tools`) y
// el board lo volvia a bajar completo. `chat/<slug>.json` sigue leyendose de fallback mientras dure la
// migracion. `chatPed[tema][dia] = {firma, filas}` es el cache de pedazos de esta sesion.
var dirChat = function(tema){ return "chat/" + slugChat(tema); };
var chatPed = {};          // tema -> {dia: {firma, filas}}
var CHAT_PED_MSJ = 300;    // cuantos mensajes (de los mas nuevos) se bajan al abrir: los dias que hagan falta
// los pedazos que hace falta bajar y el orden en que se juntan, mirando el cache por firma
function pedazosFaltan(tema, index){
  var have = chatPed[tema] || {}, ped = (index && index.pedazos) || [], falta = [], usar = [], n = 0;
  for(var i = ped.length - 1; i >= 0; i--){
    if(n >= CHAT_PED_MSJ) break;
    var p = ped[i]; usar.push(p); n += p.n || 0;
    if(!have[p.dia] || have[p.dia].firma !== p.firma) falta.push(p);
  }
  usar.reverse();
  return {falta: falta, usar: usar};
}
// el reconstructor: los pedazos del cache, en orden de dia, en una sola charla (misma logica que
// `buzon.juntar()` del lado del server)
function juntarPedazos(tema, usar){
  var have = chatPed[tema] || {}, filas = [];
  usar.forEach(function(p){ var c = have[p.dia]; if(c) filas = filas.concat(c.filas || []); });
  filas.sort(function(a, b){ return fecha(a.ts) - fecha(b.ts); });
  return filas;
}
// {chat-render-instantaneo} (facundo, 2026-11-12: "cuando abro el board para ver la respuesta tengo que esperar a
// que se pinte"): `arrancar` vaciaba `msgsHist` y la charla recien se pintaba cuando volvia la red. ahora los
// pedazos ya bajados (`chatPed`, con su firma) quedan en `localStorage` y el primer pintado sale de ahi, en el
// mismo tick que el arranque; la red solo trae lo que cambio (la firma de cada dia decide). tope en caracteres
// por tema (la activa mas, las demas menos) y en total; un dia entra entero o no entra, asi la firma nunca
// miente sobre un pedazo recortado. si `localStorage` no deja escribir, se intenta de nuevo solo con la activa.
var CHAT_CACHE_LS = "agente_chat_cache", CHAT_CACHE_ACT = 500000, CHAT_CACHE_OTRA = 120000, CHAT_CACHE_TOTAL = 1400000;
var chatCacheTimer = null;
function chatCacheArmar(solo){
  var out = {}, total = 0, act = normTema(temaActivo());
  var temas = [act].concat((ctx.tabs || []).map(normTema).filter(function(t){ return t !== act; }));
  temas.forEach(function(t){
    if(solo && t !== act) return;
    var index = chatIndexTema[t], have = chatPed[t];
    if(!index || !index.pedazos || !have) return;
    var tope = t === act ? CHAT_CACHE_ACT : CHAT_CACHE_OTRA, usado = 0, dias = [];
    for(var i = index.pedazos.length - 1; i >= 0; i--){
      var p = index.pedazos[i], c = have[p.dia];
      if(!c || c.firma !== p.firma) continue;
      var tam = JSON.stringify(c.filas || []).length;
      if(usado + tam > tope || total + usado + tam > CHAT_CACHE_TOTAL) break;
      usado += tam; dias.push({dia: p.dia, firma: p.firma, n: p.n || 0, filas: c.filas || []});
    }
    if(!dias.length) return;
    total += usado;
    out[t] = dias.reverse();
  });
  return out;
}
var CHAT_CLEAR_LS = "agente_chat_clear", chatClearMap = {};
function guardarChatClearMap(){
  try{ localStorage.setItem(CHAT_CLEAR_LS, JSON.stringify(chatClearMap)); }catch(x){}
}
function esCmdClearWeb(texto){
  var s = String(texto || "").replace(/<!--[\s\S]*?-->/g, "").trim();
  s = s.replace(/^\s*(?:orden\s*:\s*)?(?:\[pestana\s+[\w\/#~-]+\]\s*)?(?:tema\s+[\w\/#~-]+\s*:\s*)?/i, "").trim().toLowerCase();
  return s === "/clear" || s === "clear" || s === "/reset" || s === "reset";
}
function fmtTsLocalClear(ms){
  var d = new Date(ms || Date.now());
  function p2(n){ return (n < 10 ? "0" : "") + n; }
  return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()) + " " +
         p2(d.getHours()) + ":" + p2(d.getMinutes()) + ":" + p2(d.getSeconds());
}
function chatClearInfo(tema){
  var t = normTema(tema || AUTO);
  return (chatClearMap && chatClearMap[t]) || null;
}
function chatClearMs(tema){
  var inf = chatClearInfo(tema);
  if(!inf) return 0;
  var ms = Number(inf.ms || 0);
  if(!ms && inf.epoch) ms = Math.round(Number(inf.epoch) * 1000);
  if(!ms && inf.ts) ms = fecha(inf.ts) || 0;
  return ms > 0 ? ms : 0;
}
function sincronizarCorteClear(tema, tsStr, epochSec){
  var t = normTema(tema || AUTO);
  var ts = String(tsStr || "").trim();
  var ep = Number(epochSec || 0);
  var ms = ep > 0 ? Math.round(ep * 1000) : (ts ? (fecha(ts) || 0) : 0);
  if(!ts && !ms) return false;
  var prev = chatClearMap[t];
  var prevTs = prev && prev.ts ? String(prev.ts) : "";
  var prevMs = prev && prev.ms ? Number(prev.ms) : 0;
  if(prev && ((ts && prevTs && ts < prevTs) || (!ts && ms <= prevMs))) return false;
  chatClearMap[t] = {ts: ts || prevTs || fmtTsLocalClear(ms), epoch: ep || (ms ? ms / 1000 : 0), ms: Math.max(ms, prevMs)};
  guardarChatClearMap();
  return true;
}
function aplicarCorteClearLocal(tema, tsStr, epochSec, sinRender){
  var t = normTema(tema || temaActivo() || AUTO);
  var ahoraMs = epochSec ? Math.round(Number(epochSec) * 1000) : (tsStr ? (fecha(tsStr) || Date.now()) : Date.now());
  var ts = String(tsStr || fmtTsLocalClear(ahoraMs)).trim();
  var ep = Number(epochSec || (ahoraMs / 1000));
  sincronizarCorteClear(t, ts, ep);
  ctx.msgsHist[t] = [];
  delete chatPed[t];
  delete chatIndexTema[t];
  delete chat404[t];
  delete chatTabUltFetch[t];
  delete etagChat[archivoChat(t)];
  delete etagChat[dirChat(t) + "/index.json"];
  delete etagChat[CHAT_INDEX];
  if(chatIndex && chatIndex[t]){
    chatIndex[t] = Object.assign({}, chatIndex[t], {n: 0, clear_ts: ts});
  }
  ctx.msgsCom = ctx.msgsCom.filter(function(m){
    var mt = normTema(m.tag || m.tema || AUTO);
    if(t === AUTO) return mt !== AUTO;
    return !(deEstaTab(mt, t) || deEstaTab(t, mt));
  });
  if(Array.isArray(ctx.msgsVivos)){
    ctx.msgsVivos = ctx.msgsVivos.filter(function(m){
      var mt = normTema((m && (m.tag || m.tema)) || AUTO);
      if(t === AUTO) return mt !== AUTO;
      return !(deEstaTab(mt, t) || deEstaTab(t, mt));
    });
  }
  vueloTerminar(t);
  try{
    if(window.FlosStreamV2 && window.FlosStreamV2.integracion && typeof window.FlosStreamV2.integracion.limpiarTab === "function"){
      window.FlosStreamV2.integracion.limpiarTab(t, ep);
    }
  }catch(x){}
  _invalidarDedIdx();
  chatSello++;
  chatCacheGuardar();
  if(!sinRender){
    mezclar();
    render();
  }
  return {ok: true, pestana: t, clear_ts: ts, clear_epoch: ep};
}
function limpiarPestana(tema){
  var t = normTema(tema || temaActivo() || AUTO);
  var ahoraMs = Date.now();
  var loc = aplicarCorteClearLocal(t, fmtTsLocalClear(ahoraMs), ahoraMs / 1000, false);
  if(lan && lan.base && ctx.token && !sinRed()){
    lanFetch(lan.base + "/chat/clear", {
      method: "POST",
      cache: "no-store",
      headers: {"authorization": "Bearer " + ctx.token, "content-type": "application/json"},
      body: JSON.stringify({pestana: t})
    }).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){
      if(j && (j.clear_ts || j.clear_epoch)){
        sincronizarCorteClear(t, j.clear_ts, j.clear_epoch);
      }
    }).catch(function(){});
  }
  return loc;
}
function chatCacheGuardar(){
  chatCacheTimer = null;
  var intento = [false, true];
  for(var i = 0; i < intento.length; i++){
    try{ localStorage.setItem(CHAT_CACHE_LS, JSON.stringify({v: 1, ts: Date.now(), temas: chatCacheArmar(intento[i])})); return; }
    catch(x){}
  }
  try{ localStorage.removeItem(CHAT_CACHE_LS); }catch(x){}
}
function chatCacheGuardarPronto(){
  if(chatCacheTimer) return;
  chatCacheTimer = setTimeout(chatCacheGuardar, 1500);
}
// lo que quedo de la ultima vez, a `chatPed`/`msgsHist` antes del primer render. devuelve cuantas filas entraron
function chatCacheLeer(){
  var c = null, n = 0;
  try{ c = JSON.parse(localStorage.getItem(CHAT_CACHE_LS) || "null"); }catch(x){ c = null; }
  if(!c || c.v !== 1 || !c.temas) return 0;
  Object.keys(c.temas).forEach(function(t){
    var dias = c.temas[t];
    if(!Array.isArray(dias) || !dias.length || ctx.msgsHist[t]) return;
    chatPed[t] = chatPed[t] || {};
    var filas = [];
    dias.forEach(function(d){
      if(!d || !d.dia || !Array.isArray(d.filas)) return;
      chatPed[t][d.dia] = {firma: d.firma, filas: d.filas};
      filas = filas.concat(d.filas);
    });
    chatIndexTema[t] = {pedazos: dias.map(function(d){ return {dia: d.dia, firma: d.firma, n: d.n || 0}; })};
    recibirChat(t, {filas: filas});
    n += filas.length;
  });
  return n;
}
function crudo(ruta, etag){
  return api("GET", "/repos/" + REPO + "/contents/" + ruta, null, etag,
             "application/vnd.github.raw+json");
}
// el archivo de un tema convertido en mensajes: cada fila del log es pregunta + respuesta completa.
// 1997 {pestana}: `chatCambio` era UN booleano que ponia en false el que arrancaba la pasada y prendia
// `recibirChat`. dos problemas, y los dos dejaban una respuesta ADENTRO de `msgsHist` sin llegar nunca a
// `msgs` (o sea: invisible en su pestaña, para siempre): la pasada que fallaba en una sola charla no
// mezclaba NINGUNA, y una pasada que arrancaba encima de otra le apagaba la marca. ahora es un sello que
// solo crece: `recibirChat` lo sube y `mezclar` anota hasta donde mezclo. mientras los dos numeros no
// coincidan hay charla bajada sin mezclar, y eso lo mira tambien el cambio de pestaña.
var chatSello = 0, chatMezclado = 0;
function chatPendiente(){ return chatSello !== chatMezclado; }
// mezcla SOLO si hay algo bajado sin mezclar: en el caso normal no cuesta nada (2149 {pestana}: el toque
// de una pestaña no puede pagar una pasada por la charla entera al pedo)
function mezclarSiFalta(){ if(!chatPendiente()) return false; mezclar(); return true; }
// {pestanas-sin-vaiven} (facundo, 2026-11-26: "los mensajes siguen desapareciendo y apareciendo en algunas pestañas"): la
// lan sirve hasta 300 mensajes por pestaña (`TOPE_CHAT_WEB`) y el buzon de github solo 20 (`buzon.CHAT_TOPE_MSJ`), y el
// buzon ademas llega DESPUES que la lan. `recibirChat` reemplazaba `msgsHist[t]` entero por lo que traia la fuente de
// ese momento: cada cambio de camino (lan <-> buzon), o un buzon atrasado, borraba de la pestaña lo que la otra fuente
// ya habia mostrado, y volvia al reconectar. ahora la fuente manda SOLO dentro de su propio rango de horas (ahi si
// puede haber filas que se fueron o cambiaron); lo mas viejo que su primera fila y lo mas nuevo que su ultima se
// conserva. una fuente vacia no borra nada.
var CHAT_CONSERVA = 600;   // tope de filas conservadas fuera del rango de la fuente
function conservarFuera(previas, out, filas){
  previas = previas || [];
  if(!previas.length) return out;
  var nuevas = {}, nuevasTurno = {};
  out.forEach(function(m){
    var fk = m.fila || m.id;
    if(fk) nuevas[fk] = m;
    var bt = m.clase === "yo" ? String(m.texto || "") : String(m.pregunta || "");
    var btNorm = bt.replace(/\s+/g, " ").trim().toLowerCase();
    var tsRef = m.ts_envio || m.iso || "";
    if(tsRef && btNorm) nuevasTurno[(m.clase || "") + "|" + tsRef + "|" + hashTexto(btNorm)] = m;
  });
  var quedan = previas.filter(function(m){
    if(!m || !m.fila) return false;
    var hit = nuevas[m.fila];
    if(hit){
      // 6945: si una copia de respaldo atrasada vuelve sin campos más ricos (audio, tramos, opciones), conservarlos
      if(!hit.audio && m.audio) hit.audio = m.audio;
      if(!hit.audios_seg && m.audios_seg) hit.audios_seg = m.audios_seg;
      if((!hit.tramos || !hit.tramos.length) && m.tramos && m.tramos.length) hit.tramos = m.tramos;
      if((!hit.opciones || !hit.opciones.length) && m.opciones && m.opciones.length) hit.opciones = m.opciones;
      if(!hit.opc_id && m.opc_id) hit.opc_id = m.opc_id;
      if((!hit.tardes || !hit.tardes.length) && m.tardes && m.tardes.length) hit.tardes = m.tardes;
      if(!hit.ts_resp && m.ts_resp) hit.ts_resp = m.ts_resp;
      return false;
    }
    var bt = m.clase === "yo" ? String(m.texto || "") : String(m.pregunta || "");
    var btNorm = bt.replace(/\s+/g, " ").trim().toLowerCase();
    var tsRef = m.ts_envio || m.iso || "";
    var tk = (tsRef && btNorm) ? ((m.clase || "") + "|" + tsRef + "|" + hashTexto(btNorm)) : "";
    if(tk && nuevasTurno[tk]){
      var rep = nuevasTurno[tk];
      if(!rep.audio && m.audio) rep.audio = m.audio;
      if((!rep.tramos || !rep.tramos.length) && m.tramos && m.tramos.length) rep.tramos = m.tramos;
      return false;
    }
    // 6945: conservar cualquier mensaje ya recibido aunque un respaldo atrasado, un pedazo 404
    // o turnos guardados fuera de orden dejen huecos dentro del rango [ini, fin] de la fuente.
    return true;
  });
  if(!quedan.length) return out;
  quedan = quedan.slice(-CHAT_CONSERVA);
  return quedan.concat(out).map(function(m, i){ return [fecha(m.iso), i, m]; })
               .sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; }).map(function(x){ return x[2]; });
}
function recibirChat(tema, d){
  chatSello++;
  var t = normTema(tema), filas = ((d && d.filas) || []).slice(), out = [], resp = {};
  if(d && (d.clear_ts || d.clear_epoch)) sincronizarCorteClear(t, d.clear_ts, d.clear_epoch);
  var infoCl = chatClearInfo(t), cTs = (infoCl && infoCl.ts) ? String(infoCl.ts) : "", cMs = chatClearMs(t);
  var esDir = (typeof esDirectTab === "function") && esDirectTab(t);
  var tBase = t.split("#")[0];
  var tEsMotor = tBase.indexOf("/") >= 0;
  if(esDir || t === "flos"){
    var esClonDir = esDir && esClon(t);
    filas = filas.filter(function(f){
      if(!f) return false;
      var ft = f.tema ? normTema(f.tema) : "";
      var rLow = String(f.respuesta || "").trim().toLowerCase();
      var mTagDir = /^\[(?:direct|flos\/sos|flos-sos)(#\d+)?\]/.exec(rLow);
      var esFilaDir = ((typeof esDirectTab === "function" && esDirectTab(ft)) || String(f.motor || "").toLowerCase() === "sos" || !!mTagDir);
      if(t === "flos") return !esFilaDir;
      if(esClonDir){
        if(!ft && !mTagDir) return true;
        if(!esFilaDir) return false;
        var ftClon = (typeof esDirectTab === "function" && esDirectTab(ft)) ? ft : ("direct" + ((mTagDir && mTagDir[1]) || ""));
        return ftClon === t;
      }
      if(!esFilaDir) return false;
      var ftBase = (typeof esDirectTab === "function" && esDirectTab(ft)) ? ft : ("direct" + ((mTagDir && mTagDir[1]) || ""));
      return ftBase === "direct";
    });
  } else if(t && t !== AUTO){
    filas = filas.filter(function(f){
      if(!f) return false;
      var ft = f.tema ? normTema(f.tema) : "";
      var mot = String(f.motor || "").trim().toLowerCase();
      var rRaw = String(f.respuesta || "").trim();
      var mTag = /^\[([\w\/#-]+)\]/.exec(rRaw);
      var tagT = (mTag && typeof esTema === "function" && esTema(mTag[1])) ? normTema(mTag[1]) : "";
      var ftMot = (ft && ft.split("#")[0].indexOf("/") >= 0) ? ft
        : (tagT && tagT.split("#")[0].indexOf("/") >= 0) ? tagT
        : ((mot === "qa" && (tBase === "awtomic" || tBase === "awtomic/qa")) ? ("awtomic/qa" + (esClon(ft) ? ("#" + clonN(ft)) : "")) : "");
      if(tEsMotor){
        if(ftMot) return ftMot === t;
        if(ft && ft !== t) return false;
        if(tagT && tagT !== t) return false;
        return true;
      }
      if(ftMot) return false;
      return true;
    });
  }
  // por la hora de ENVIO (1191): el daemon ya las publica ordenadas asi, esto cubre los archivos viejos
  filas.sort(function(a, b){ return fecha(a.ts) - fecha(b.ts); });
  var filasPostClear = [];
  filas.forEach(function(f){
    if(!f) return;
    if(esCmdClearWeb(f.pregunta)){
      filasPostClear = [];
      if(f.ts && String(f.ts) > cTs){ cTs = String(f.ts); cMs = Math.max(cMs, fecha(f.ts) || 0); sincronizarCorteClear(t, cTs, 0); }
      return;
    }
    var fTs = String(f.ts || "");
    if(cTs && fTs && fTs <= cTs) return;
    if(!fTs && cMs > 0 && fecha(f.ts_llegada || "") <= cMs) return;
    filasPostClear.push(f);
  });
  filas = filasPostClear;
  filas.forEach(function(f, i){
    // {pestanas-sin-vaiven}: el `id` sale de la identidad de la fila (`filaId`), nunca de su posicion: con la posicion, la misma
    // fila tenia otro `id` en cada ventana de la charla (lan 300 / buzon 20) y el reproductor abierto o el nodo del DOM se perdian
    // 4042 {duplicados-chat-board}: la fila del jsonl, sin la pestaña que la bajo (`filaId`)
    var fila = filaId(f, t), filaTema = f.tema ? normTema(f.tema) : null;
    audSegsPoner(f.audios_seg);   // 2086: la duracion de cada audio de la fila, medida por el server
    // `(aviso de claudio)`, `(tarea 12: ...)`, `(menu de claudio)`: filas que escribe el agente solo, no son de f
    // 1237: el fin de tarea ahora dice `(tarea <nombre>: ...)` y trae `fuente: tarea`; la linea queda en el jsonl
    // como contexto del chat pero no se pinta como mensaje de f. 2026-12-19: una fila real de usuario (`origen` web/
    // telegram/whatsapp/tui sin prefijo `(tarea ...)` ni `f.tarea`) nunca se oculta aunque un cache viejo trajera `fuente: tarea`.
    var pregRaw = String(f.pregunta || "");
    var esPrefijoPropia = /^\((aviso de [fc]laudio|menu de [fc]laudio|turno nocturno|tarea [^:()\s]+:)/.test(pregRaw);
    var origLow = String(f.origen || "").toLowerCase();
    var esOrigenUsuario = origLow === "web" || origLow === "telegram" || origLow === "whatsapp" || origLow === "tui" || origLow === "consola";
    var propia = f.fuente === "menu" || esPrefijoPropia || !!f.tarea ||
        (f.fuente === "tarea" && !esOrigenUsuario);
    if(f.pregunta && !propia) out.push({id: "h:" + fila + ":q", fila: fila + ":q", filaTema: filaTema,
                             clase: "yo", quien: QUIEN_F, texto: f.pregunta,
                             iso: f.ts, ts_resp: f.ts_llegada ? fecha(f.ts_llegada) : 0,
                             tema: t, explicito: true, disp: dispDe(f.desde) || null,
                             modo: modoDe(f.desde) || null});
    var r = String(f.respuesta || ""), mt = /^\s*\[([\w\/#-]+)\]\s*/.exec(r), tFila = t;
    if(/^aviso: /.test(r)) return;   // 1237: los avisos van solo a la campanita, nunca al chat
    if(mt && esTema(mt[1])){
      var tagFila = normTema(mt[1]);
      // 6945: una fila guardada en el log propio de una pestaña (`t !== AUTO`) nunca se teletransporta a otra pestaña por un tag suelto
      if(t === AUTO && !deEstaTab(tagFila, t) && !deEstaTab(t, tagFila)) tFila = tagFila;
      r = r.slice(mt[0].length);   // el `[tema]` ya lo dice la pestaña
    }
    var lm = leerMeta(r), nodo = f.nodo || lm.meta.nodo || null;   // el `[cloud]` viejo sale del cuerpo
    r = lm.cuerpo;

    // 2311/2026-10-10: mensaje puente contestado junto con otro del mismo turno:
    // 1) no lleva reproductor de audio jamas (evita audio absurdo de "te lo contesté abajo")
    // 2) si varios mensajes seguidos del mismo turno se contestaron juntos, no repetir la burbuja identica
    var esPuente = !!(f.junto_con || /^\(esto te lo contest[eé] junto con/i.test(r));
    if(esPuente){
      f.audio = null;
      var cPuente = "puente:" + (f.junto_con || "j") + "|" + r.slice(0, 30);
      if(resp[cPuente]) return;
      resp[cPuente] = true;
    }
    var mDeriv = RE_DERIVADO_WEB.exec(r);
    var derivA = f.derivado_a ? normTema(f.derivado_a) : (mDeriv ? normTema(mDeriv[1]) : null);
    var derivDe = f.derivado_de ? normTema(f.derivado_de) : null;
    if(derivA) f.audio = null;

    // un mensaje partido en dos temas tuvo UNA sola respuesta: no se pinta dos veces
    var k = f.ts + "|" + hashTexto(r);
    if(r && !resp[k]){
      resp[k] = true;
      // nodo, modelo y mini estado solo en las filas que los traen (las viejas no tienen `nodo`: no se pinta nada)
      // la pregunta se pinta con la hora de envio; la respuesta, con la que llego al cliente (1553, `horaLlegada`
      // en `mezclar`), y si nadie la dibujo fresca con la que se escribio (`ts_llegada`). la clave no cambia
      out.push({id: "h:" + fila + ":r", fila: fila + ":r", filaTema: filaTema,
                clase: "agente", quien: QUIEN_AGENTE, texto: r, iso: f.ts_llegada || f.ts,
                srv: fecha(f.ts_llegada || f.ts),
                clave: "r:" + tFila + "|" + (f.ts_llegada || f.ts || "") + "|" + hashTexto(r),   // 1211: no por posicion
                tema: tFila, explicito: true, tag: tFila, audio: (esPuente || derivA) ? null : (f.audio || null), nodo: nodo, tarea: f.tarea || null,
                ts_envio: f.ts || null,   // 2417 {boton}: el `ts` de ESTA fila, lo unico que identifica el turno
                audios_seg: f.audios_seg || null,
                motor: f.motor || null, effort: f.effort || null, corrio: f.corrio || null,
                modelo: f.nodo && f.modelo ? modeloCorto(f.modelo) : (f.modelo ? modeloCorto(f.modelo) : null),
                duracion_s: f.duracion_s !== undefined ? f.duracion_s : null, cuello: f.cuello || null,
                derivado_a: derivA, derivado_de: derivDe,
                opciones: f.opciones || null, opc_id: f.opc_id || null, tramos: Array.isArray(f.tramos) && f.tramos.length ? f.tramos : null,
                pregunta: f.pregunta || null,
                tardes: Array.isArray(f.tardes) && f.tardes.length ? f.tardes : null});   // 2563: los `entendí` de despues del corte
      if(derivA && derivA !== t && typeof esTema === "function" && esTema(derivA) && f.ts){
        var srvMsD = fecha(f.ts_llegada || f.ts);
        if(srvMsD && Date.now() - srvMsD < 180000){
          var ckD = derivA + "|" + f.ts;
          if(!_derivRefrescadas[ckD]){
            _derivRefrescadas[ckD] = 1;
            setTimeout(function(){ if(typeof cargarChatTemaSuave === "function") cargarChatTemaSuave(derivA); }, 150);
          }
        }
      }
    }
  });
  var previasHist = ctx.msgsHist[t] || [];
  if(t && t !== AUTO && previasHist.length){
    previasHist = previasHist.filter(function(m){
      if(!m || !m.filaTema) return true;
      var fm = normTema(m.filaTema);
      if(tEsMotor) return fm === t;
      return fm.split("#")[0].indexOf("/") < 0;
    });
  }
  if(cTs || cMs > 0){
    previasHist = previasHist.filter(function(m){
      var mTs = String((m && (m.ts_envio || m.iso)) || "");
      if(cTs && /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d/.test(mTs) && mTs <= cTs) return false;
      if(cMs > 0 && fecha(m && (m.ts_envio || m.iso)) <= cMs) return false;
      return true;
    });
  }
  out = conservarFuera(previasHist, out, filas);
  ctx.msgsHist[t] = out;
  if(t === temaActivo() && $("tab-motor-fila")) refrescarUltimoCorrido(t);
  if(ctx.notiPush) setTimeout(refrescarNotiPush, 0);   // 1350: llego la fila de la tarea del modal abierto
  return out.length;
}
// 2278 {pestana} (facundo, 2026-09-24: "la pestaña `awtomic#3` se abre en negro"): un 404 del historial
// dejaba el panel VACIO y en silencio, asi que no se distinguia "esta pestaña no tiene charla todavia" de
// "el archivo con la charla no esta". si el indice (`chat/index.json`) dice que ese tema TIENE intercambios
// y su archivo igual da 404, el panel lo dice una vez, con el nombre del archivo que falta.
var chat404 = {};
var chatReqSeq = {};       // 6945: secuencia por pestaña para ignorar respuestas HTTP atrasadas fuera de orden
var _derivRefrescadas = {};
function _claveFilaCruda(f){
  return (f && f.ts ? String(f.ts) : "") + "|" + hashTexto(String((f && f.pregunta) || "") + "\n" + String((f && f.respuesta) || ""));
}
function _claveTurnoCruda(f){
  var p = String((f && f.pregunta) || "").replace(/\s+/g, " ").trim().toLowerCase();
  return (f && f.ts && p) ? (String(f.ts) + "|" + hashTexto(p)) : "";
}
function _enriquecerFilaCruda(nueva, vieja){
  if(!nueva || !vieja) return nueva || vieja;
  var out = Object.assign({}, nueva);
  if(!out.audio && vieja.audio) out.audio = vieja.audio;
  if(!out.audios_seg && vieja.audios_seg) out.audios_seg = vieja.audios_seg;
  if((!out.tramos || !out.tramos.length) && vieja.tramos && vieja.tramos.length) out.tramos = vieja.tramos;
  if((!out.opciones || !out.opciones.length) && vieja.opciones && vieja.opciones.length) out.opciones = vieja.opciones;
  if(!out.opc_id && vieja.opc_id) out.opc_id = vieja.opc_id;
  if((!out.tardes || !out.tardes.length) && vieja.tardes && vieja.tardes.length) out.tardes = vieja.tardes;
  if(!out.ts_llegada && vieja.ts_llegada) out.ts_llegada = vieja.ts_llegada;
  if(!out.derivado_a && vieja.derivado_a) out.derivado_a = vieja.derivado_a;
  if(!out.derivado_de && vieja.derivado_de) out.derivado_de = vieja.derivado_de;
  return out;
}
function mezclarFilasDia(prevFilas, nuevasFilas, desdeLan){
  prevFilas = Array.isArray(prevFilas) ? prevFilas : [];
  nuevasFilas = Array.isArray(nuevasFilas) ? nuevasFilas : [];
  if(!prevFilas.length) return {filas: nuevasFilas.slice(), conservoExtras: false};
  var porId = {}, porTurno = {}, out = [];
  nuevasFilas.forEach(function(f){
    if(!f) return;
    var k = _claveFilaCruda(f), kt = _claveTurnoCruda(f);
    var copy = Object.assign({}, f);
    porId[k] = copy;
    if(kt) porTurno[kt] = copy;
    out.push(copy);
  });
  var conservoExtras = false;
  prevFilas.forEach(function(pf){
    if(!pf) return;
    var k = _claveFilaCruda(pf), kt = _claveTurnoCruda(pf);
    if(porId[k]){
      var ix = out.indexOf(porId[k]);
      if(ix >= 0){ out[ix] = _enriquecerFilaCruda(out[ix], pf); porId[k] = out[ix]; }
      return;
    }
    if(kt && porTurno[kt]){
      var ix2 = out.indexOf(porTurno[kt]);
      if(ix2 >= 0){
        out[ix2] = desdeLan ? _enriquecerFilaCruda(out[ix2], pf) : _enriquecerFilaCruda(pf, out[ix2]);
        porTurno[kt] = out[ix2];
      }
      return;
    }
    // 6945: nunca perder una fila ya recibida de este día aunque GitHub o un caché atrasado no la incluya
    out.push(pf);
    conservoExtras = true;
  });
  out.sort(function(a, b){ return fecha(a.ts) - fecha(b.ts); });
  return {filas: out, conservoExtras: conservoExtras};
}
function _unirIndicesChat(prevIndex, nuevoIndex, viaLan){
  if(!prevIndex || !Array.isArray(prevIndex.pedazos) || !prevIndex.pedazos.length){
    if(!nuevoIndex || !Array.isArray(nuevoIndex.pedazos)) return nuevoIndex;
    return Object.assign({}, nuevoIndex, {
      pedazos: nuevoIndex.pedazos.map(function(p){ return p ? Object.assign({}, p, {viaLan: !!viaLan}) : p; })
    });
  }
  if(!nuevoIndex || !Array.isArray(nuevoIndex.pedazos)) return prevIndex;
  var porDia = {};
  prevIndex.pedazos.forEach(function(p){ if(p && p.dia) porDia[p.dia] = Object.assign({}, p); });
  nuevoIndex.pedazos.forEach(function(p){
    if(!p || !p.dia) return;
    var prev = porDia[p.dia];
    var pCopy = Object.assign({}, p, {viaLan: !!viaLan});
    // 6956: un respaldo atrasado (GitHub, !viaLan) nunca pisa un día más rico o venido de LAN
    if(prev && !viaLan && (prev.viaLan || (prev.n || 0) > (p.n || 0))){
      return;
    }
    porDia[p.dia] = pCopy;
  });
  var dias = Object.keys(porDia).sort().map(function(d){ return porDia[d]; });
  return Object.assign({}, nuevoIndex, {pedazos: dias});
}
// 2259 {redisenar}: primero el index de la carpeta (~200 B) y de ahi SOLO los pedazos que faltan. si la
// carpeta todavia no esta (404 del index), cae al `chat/<slug>.json` de siempre (`cargarChatViejo`).
var chatTabUltFetch = {}, CHAT_TAB_DEDUPE_MS = 5000;
function _marcarChatTabFetch(t){
  chatTabUltFetch[t] = {ts: Date.now(), sello: (ctx.nov && ctx.nov.sello) || "", seq: ctx.nov ? ctx.nov.seq : null, base: (lan && lan.base) || ""};
}
function cargarChatTema(tema){
  var t = normTema(tema), idx = dirChat(t) + "/index.json";
  var reqSeq = (chatReqSeq[t] = (chatReqSeq[t] || 0) + 1);
  return crudo(idx, etagChat[idx]).then(function(r){
    if(reqSeq !== chatReqSeq[t]) return (ctx.msgsHist[t] || []).length;
    var index = r.json || (chatIndexTema[t] || null);
    if(index && (index.clear_ts || index.clear_epoch)) sincronizarCorteClear(t, index.clear_ts, index.clear_epoch);
    if(r.status === 304){
      if(!index || !index.pedazos || !index.pedazos.length) return (ctx.msgsHist[t] || []).length;
      // 6956: incluso ante un 304, si una corrida anterior fue desplazada antes de bajar sus días faltantes, completarlos
      var q304 = pedazosFaltan(t, index);
      if(!q304.falta.length && chatPed[t] && ctx.msgsHist[t]){ _marcarChatTabFetch(t); return ctx.msgsHist[t].length; }
    }
    if(index && index.clear_ts && (!index.pedazos || !index.pedazos.length)){
      if(r.json && r.etag) etagChat[idx] = r.etag;
      chatIndexTema[t] = index;
      chatPed[t] = {};
      delete chat404[t];
      _marcarChatTabFetch(t);
      var vacioCl = recibirChat(t, {filas: [], clear_ts: index.clear_ts, clear_epoch: index.clear_epoch});
      chatCacheGuardarPronto();
      return vacioCl;
    }
    if(!index || !index.pedazos || !index.pedazos.length) return cargarChatViejo(t, reqSeq);
    var etagPend = r.json ? r.etag : null;
    var indexUnido = r.json ? _unirIndicesChat(chatIndexTema[t], index, !!r.viaLan) : index;
    chatIndexTema[t] = indexUnido;
    var q = pedazosFaltan(t, indexUnido);
    chatPed[t] = chatPed[t] || {};
    if(!q.falta.length && ctx.msgsHist[t]){
      if(etagPend) etagChat[idx] = etagPend;
      delete chat404[t];
      _marcarChatTabFetch(t);
      return ctx.msgsHist[t].length;
    }
    var todosOk = true;
    return Promise.all(q.falta.map(function(p){
      return crudo(dirChat(t) + "/" + p.dia + ".json", null).then(function(rp){
        if(reqSeq !== chatReqSeq[t]) return;
        if(rp.json){
          var prevDia = chatPed[t][p.dia];
          var mez = mezclarFilasDia(prevDia && prevDia.filas, rp.json.filas || [], !!rp.viaLan);
          var firmaFinal = (!rp.viaLan && mez.conservoExtras && prevDia && prevDia.firma) ? prevDia.firma : p.firma;
          chatPed[t][p.dia] = {firma: firmaFinal, filas: mez.filas, viaLan: !!(rp.viaLan || (prevDia && prevDia.viaLan))};
        }
      }).catch(function(e){
        if(/http 404/.test((e && e.message) || "")){ todosOk = false; return; }
        throw e;
      });
    })).then(function(){
      if(reqSeq !== chatReqSeq[t]) return (ctx.msgsHist[t] || []).length;
      // 6956: recién confirmar `etagChat[idx]` cuando TODOS los días faltantes terminaron de bajarse con este reqSeq
      if(etagPend && todosOk) etagChat[idx] = etagPend;
      // los dias que ya no estan en el index (github se queda con los ultimos 20) no se tiran del cache:
      // el board sigue mostrando lo que bajo antes, que es mas historial que el que quedo en el repo
      delete chat404[t];
      if(todosOk) _marcarChatTabFetch(t);
      var nuevo = recibirChat(t, {filas: juntarPedazos(t, q.usar)});
      chatCacheGuardarPronto();
      return nuevo;
    });
  }).catch(function(e){
    if(reqSeq !== chatReqSeq[t]) return (ctx.msgsHist[t] || []).length;
    var m = (e && e.message) || "";
    if(/http 404/.test(m)) return cargarChatViejo(t, reqSeq);
    if(m === "401" || m === "freno") return 0;
    throw e;
  });
}
var chatIndexTema = {};    // tema -> el index de su carpeta, como lo publico el server
function cargarChatViejo(tema, reqSeq){
  var arch = archivoChat(tema), t = normTema(tema);
  if(reqSeq === undefined) reqSeq = (chatReqSeq[t] = (chatReqSeq[t] || 0) + 1);
  return crudo(arch, etagChat[arch]).then(function(r){
    if(reqSeq !== chatReqSeq[t]) return (ctx.msgsHist[t] || []).length;
    if(r.status === 304) return (ctx.msgsHist[t] || []).length;
    etagChat[arch] = r.etag;
    delete chat404[t];
    return recibirChat(t, r.json);
  }).catch(function(e){
    if(reqSeq !== chatReqSeq[t]) return (ctx.msgsHist[t] || []).length;
    var m = (e && e.message) || "";
    if(/http 404/.test(m)){
      ctx.msgsHist[t] = ctx.msgsHist[t] || [];
      var n = ((chatIndex || {})[t] || {}).n || 0;
      if(n && !chat404[t] && t === temaActivo()){   // la linea se pinta en la pestaña activa: solo la de ella
        chat404[t] = true;
        notiLocal("fetch-chat", "no encuentro el historial de `" + t + "` (" + arch + " no está en el buzón): " +
                  "el panel queda vacío hasta que el server lo publique.", t);   // 2102: a la campana, no al chat
      }
      return 0;   // tema sin charla todavia
    }
    if(m === "401" || m === "freno") return 0;
    throw e;
  });
}
function cargarChatIndex(){
  return crudo(CHAT_INDEX, etagChat[CHAT_INDEX]).then(function(r){
    if(r.status === 304) return chatIndex;
    etagChat[CHAT_INDEX] = r.etag;
    var antes = esperaTabs().join(",");
    chatIndex = (r.json && r.json.temas) || {};
    if(esperaTabs().join(",") !== antes) pintarTabs();   // 2073 {pestana}: solo la barra, el chat no se toca
    return chatIndex;
  }).catch(function(e){
    var m = (e && e.message) || "";
    if(/http 404/.test(m) || m === "401" || m === "freno"){ chatIndex = chatIndex || {}; return chatIndex; }
    throw e;
  });
}
// que charlas hacen falta: la de la pestaña activa primero, las de las demas pestañas abiertas, y si esta
// abierta la general (`auto`), todas las del indice: la general junta lo que no tiene pestaña propia.
function temasACargar(){
  var out = [];
  function sumar(t){ t = normTema(t); if(t && t !== AUTO && out.indexOf(t) < 0) out.push(t); }
  sumar(temaActivo());
  if(ctx.tabs.indexOf(AUTO) >= 0) Object.keys(chatIndex || {}).forEach(sumar);
  // lo que el daemon publica en la general misma (el menu a/b/c al volver, 1117) viene en `chat/auto.json`
  if(ctx.tabs.indexOf(AUTO) >= 0 && chatIndex && chatIndex[AUTO] && out.indexOf(AUTO) < 0) out.push(AUTO);
  ctx.tabs.forEach(sumar);
  return out;
}
// 1997 {pestana}: una charla que se cae NO se lleva a las demas. antes era un `Promise.all` pelado, asi
// que un `http 500` (o un json cortado, o un parpadeo de red) en CUALQUIERA de las charlas -con la pestaña
// general abierta se piden las ~25 del indice- rechazaba la pasada entera: las que si bajaron quedaban en
// `msgsHist` y nunca se mezclaban, o sea que la respuesta estaba en memoria y no se pintaba en ninguna
// pestaña. cada tema se atrapa solo, el que falla lo dice UNA vez (como el 404 de la 2278) y lo que bajo
// bien se mezcla igual. `cargarChatIndex` ya no puede tumbar la pasada: sin indice se piden las pestañas
// abiertas, que es lo que le importa a facundo.
var chatFalla = {};
function cargarChatTemaSuave(t){
  return cargarChatTema(t).then(function(n){
    if(chatFalla[t]){ delete chatFalla[t]; }
    return n;
  }, function(e){
    var m = (e && e.message) || "?";
    if(errRed(e)){ fallaRed("chat", e); return 0; }   // 4214: sin red se calla y cuenta, una sola fila si sigue caida
    if(!chatFalla[t]){
      chatFalla[t] = m;
      // 2102 {resultado}: un fetch fallido de OTRA pestaña nunca escribe en la charla de la abierta ni en su
      // jsonl ({tira}): va a la campana, y los repetidos en una sola fila ({campana})
      if(m !== "401" && m !== "freno")
        notiLocal("fetch-chat", "no pude bajar la charla de `" + t + "` (" + m + "): las otras pestañas siguen andando.", t);
    }
    return 0;
  });
}
function _bajarEnLotes(temas, tam){
  var out = [], i = 0;
  function sig(){
    if(i >= temas.length) return Promise.resolve(out);
    var lote = temas.slice(i, i + tam);
    i += tam;
    return Promise.all(lote.map(cargarChatTemaSuave)).then(function(ns){
      out = out.concat(ns || []);
      return sig();
    });
  }
  return sig();
}
function cargarChat(alTenerActiva){
  var iniciales = temasACargar(), vistosT = {}, tAct = normTema(temaActivo());
  iniciales.forEach(function(t){ vistosT[t] = true; });
  var tieneAct = iniciales.indexOf(tAct) >= 0;
  var otras = iniciales.filter(function(t){ return t !== tAct; });
  // 2026-12-21: prioridad absoluta a la pestaña activa (evita que 8+ pestañas inactivas x 15 dias
  // saturen el limite de 6 sockets HTTP/1.1 del navegador y traben la vista que facundo esta mirando).
  var pAct = tieneAct
    ? cargarChatTemaSuave(tAct).then(function(n){
        if(typeof alTenerActiva === "function") alTenerActiva();
        return [n];
      })
    : Promise.resolve([]);
  var pResto = pAct.then(function(){
    var pOtras = otras.length ? _bajarEnLotes(otras, 2) : Promise.resolve([]);
    var pIdx = cargarChatIndex().then(function(idx){ delete chatFalla[CHAT_INDEX]; return idx; }, function(e){
      if(errRed(e)) fallaRed("chat", e);   // 4214: sin red se calla y cuenta
      else if(!chatFalla[CHAT_INDEX]){
        chatFalla[CHAT_INDEX] = true;
        var m = (e && e.message) || "?";
        if(m !== "401" && m !== "freno") notiLocal("fetch-chat", "no pude bajar el índice del chat (" + m + ").", null);
      }
      return chatIndex || {};
    }).then(function(){
      var extras = temasACargar().filter(function(t){ return !vistosT[t]; });
      if(!extras.length) return [];
      return _bajarEnLotes(extras, 2);
    });
    return Promise.all([pOtras, pIdx]).then(function(r){ return (r[0] || []).concat(r[1] || []); });
  });
  return Promise.all([pAct, pResto]).then(function(res){
    var ns = (res[0] || []).concat(res[1] || []);
    return ns.reduce(function(a, b){ return a + (b || 0); }, 0);
  });
}
// volver a una pestaña le pide SU charla (1997 {pestana}: "tan dificil es mantener las pestañas como una
// conversacion?"). antes solo se bajaba la de una pestaña que nunca se habia abierto (`msgsHist[t]` ya
// cargado cortaba), asi que al volver se veia lo que quedo del ultimo tick de 30 s y la respuesta que
// llego en el medio no aparecia hasta el siguiente. va con el etag de siempre, o sea que lo normal es un
// 304 de la lan, y fuera del gesto: el toque de la pestaña pinta igual de rapido.
function chatDeTab(tema){
  var t = normTema(tema);
  if(!ctx.token || t === AUTO) return Promise.resolve(0);
  var ultF = chatTabUltFetch[t];
  if(ultF && lan && lan.base && ctx.nov && ctx.nov.on && ctx.nov.sello && ctx.msgsHist[t] && !vueloDe(t)
     && ultF.base === lan.base && ultF.sello === ctx.nov.sello && ultF.seq === ctx.nov.seq
     && (Date.now() - ultF.ts) < CHAT_TAB_DEDUPE_MS){
    return Promise.resolve(ctx.msgsHist[t].length);
  }
  return cargarChatTemaSuave(t).then(function(n){
    if(mezclarSiFalta()){
      var actNow = normTema(temaActivo());
      // 6956: si facundo ya cambió a otra pestaña mientras bajaba el historial de `t`, mezclar en memoria sin tocar la vista actual
      if(actNow === AUTO || deEstaTab(t, actNow)){
        var pego = seguirAlFinal();
        render();
        if(pego) alFinal(); else irDonde();
      }
    }
    return n;
  });
}

// ---------- fallos de red fuera del chat (4214 {fallos-de-red-fuera-del-chat}, facundo 2026-10-27) ----------
// captura de las 2:30 am: veinte lineas rojas `error: Failed to fetch` / `votaciones: ...` / `pestañas: ...`
// adentro del chat. al volver de estar inactivo el board dispara varios pedidos de golpe y cada fallo se
// pintaba con `sistema(..., "error")`, contra {tira} (ningun aviso adentro del chat) y {campana} (los
// repetidos en UNA fila). ahora TODO fallo del refresco de fondo (`tick`, `sincronizar`, `alVolver`, el
// arranque) pasa por `fallaRed`: un fallo de red se calla y se reintenta solo (cada `tick`, al foco, en
// `pageshow`, al cambiar de visibilidad y en el evento `online`, que ademas vuelve a probar la lan ya), y
// recien si sigue caida RED_AVISO_MS queda UNA noti local en la campana (familia `red`) con el conteo, que
// se actualiza en lugar de sumar filas; la primera respuesta que llega (`lanFetch` o el fetch de github)
// la cierra sola. un error que no es de red (http 500, json roto) tampoco va al chat: una fila por ambito
// en la campana. **la hace cumplir** `prueba_web_red_campana`.
var RED_AVISO_MS = 90000;
var red = {caida: 0, fallos: 0, noti: null, ult: 0};
function fallaRed(ambito, e){
  if(!ruidoso(e)) return;                       // 401 ya abrio el login, "freno" ya aviso
  if(!errRed(e) && !sinRed()){                  // no es la red: a la campana igual, nunca al chat
    notiLocal("sync-" + ambito, ambito + ": " + e.message, null, "amarillo");
    return;
  }
  var ahora = Date.now();
  // el celu dormido o la laptop cerrada: si el ultimo fallo fue hace mas de 2x el umbral, el reloj salto mientras
  // la pestaña no corria y la red recien se esta despertando. se cuenta de cero, nunca una noti al primer fallo.
  if(red.caida && ahora - red.ult > RED_AVISO_MS * 2){ red.caida = 0; red.fallos = 0; }
  if(!red.caida) red.caida = ahora;
  red.fallos++; red.ult = ahora;
  if(ahora - red.caida < RED_AVISO_MS) return;  // recien volvio o es un parpadeo: callado, el tick reintenta
  var txt = "sin conexión con el server desde las " + hhmmBA(red.caida) + ": " + red.fallos +
            " pedidos fallaron. reintento solo al volver la red o la pestaña.";
  var n = red.noti ? ctx.notisLocales.filter(function(x){ return x.id === red.noti; })[0] : null;
  if(n){ if(n.texto !== txt){ n.texto = txt; pintarAvisos(); } }
  else red.noti = notiLocal("red", txt, null, "naranja");
}
// llego una respuesta (de la lan o de github): la red volvio, la noti se cierra sola y el conteo arranca de cero
function redVolvio(){
  if(!red.caida && !red.noti) return;
  red.caida = 0; red.fallos = 0;
  if(red.noti){ var id = red.noti; red.noti = null; notiLocalCerrar(id); }
  if(lan.base){ try{ reintentarImagenesRotas(false); }catch(x){} }
}
// reintento al volver la red o la pestaña: la lan se vuelve a probar ya (sin esperar los 60 s de `tick`)
function redProbar(){
  if(!ctx.token || document.hidden) return Promise.resolve(false);
  lan.ult = 0;
  return probarLan().then(function(){ return sincronizar(false); })
    .then(function(){ return true; }, function(e){ fallaRed("sync", e); return false; });
}

// ---------- mandar ----------
// cada mensaje sale con su `tema x:` explicito, asi que cae si o si en la pestaña desde donde se
// escribio (y el daemon contesta con ese mismo tema). `crudo` es para lo que el daemon atiende por
// texto exacto sin modelo (status, cola, op 2 B, dale 3): ahi el prefijo lo rompería.
// el texto tal cual sale al buzon: con `tema x:` adelante, salvo que ya lo traiga, que sea un comando
// crudo, o que venga de la pestaña general (que no fija tema: ahi clasifica el daemon)
function cuerpoMsg(texto, tema, crudo, tsEnvio){
  var ya = RE_TEMA.test(texto);
  var mOrd = (!crudo && tema && tema !== AUTO) ? /^\s*orden\s*:\s*([\s\S]+)$/i.exec(texto || "") : null;
  var base;
  if(mOrd){
    var rOrd = mOrd[1].trim(), tNorm = normTema(tema);
    var prefOrd = "[pestana " + tNorm + "] tema " + (esClon(tNorm) ? baseTema(tNorm) : tNorm) + ": ";
    if(/^\[pestana\s+[\w\/#-]+\]/i.test(rOrd)) base = "orden: " + rOrd;
    else if(RE_TEMA.test(rOrd)) base = "orden: [pestana " + tNorm + "] " + rOrd;
    else base = "orden: " + prefOrd + rOrd;
  }else{
    base = (crudo || ya || tema === AUTO) ? texto : "tema " + tema + ": " + texto;
  }
  // Si la pestaña es un clon provisorio de ticket abierto sin LAN, adjuntar su ticket invisible
  // para que el server lo registre en `pestanas_clon.json` apenas reciba el mensaje (aunque `/clones` no haya salido aun).
  var tkPend = (typeof clonesMod !== "undefined" && clonesMod && clonesMod.ticketPendienteDe)
    ? clonesMod.ticketPendienteDe(tema) : null;
  var metaTk = (tkPend && !/<!--tab-ticket:/i.test(base)) ? ("\n<!--tab-ticket:" + tkPend + "-->") : "";
  // las dos marcas al final, `desde` ultima: el daemon las saca antes de mirar el texto.
  // `tsEnvio` lo pasa lo que tarda en salir (una foto, un audio que se sube): es cuando facundo mando.
  return base + metaTk + "\n" + marcaEnviado(tsEnvio) + "\n" + marcaDesde();
}
// dos enter muy rapidos mandaban el mismo mensaje dos veces (facundo, 2026-09-11): la caja se vaciaba
// recien cuando volvia el POST, asi que el segundo enter leia el mismo texto. ahora `mandar()` es
// idempotente: mientras hay un envio en vuelo no sale nada nuevo, la caja se vacia **al toque** (y con
// ella el borrador, que si no lo resucita el `tabs.json` del otro dispositivo), y un texto identico al
// ultimo enviado hace menos de REPE_MS se ignora. si el POST falla, el texto vuelve a la caja.
// ---------- mensaje en vuelo (facundo, 2026-09-13: "ver que pasa mientras espero") ----------
// al mandar, abajo del mensaje aparece `agente> hh:mm` con un spinner de texto, la fase que publica el daemon
// en `chat/estado-<clave>.json` (clave = el tema del prefijo `tema x:` o `auto`, igual que
// `recetas/chat_estado.clave_archivo`) y lo que falta para la respuesta (`8s`... `1s`). mientras hay uno en vuelo el estado se mira cada 1 s y
// los comentarios cada 3 s. llega la respuesta (o el estado dice `listo` y pasan 15 s): el bloque se va.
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
    // Ignorar lineas puramente de protocolo `» ...`
    var sinProto = t.split("\n").filter(function(l){ return !/^\s*»\s/.test(l); }).join("\n").trim();
    if(!sinProto) return;
    var k = typeof normTramo === "function" ? normTramo(sinProto).toLowerCase() : sinProto.toLowerCase();
    if(!k || vistosB[k]) return;
    // Evitar duplicar prefijos/fragmentos ya contenidos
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
  // Si la respuesta final ya llegó a `msgs`, no crear ningún duplicado provisional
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
// `t` = reloj del celu (eta, tope); `ref` = reloj del server/github (`created_at` del POST): con eso se compara
// lo que publica el daemon. 1259: el iphone iba ~90 s adelantado, el estado y la respuesta parecian "de antes"
// y el bloque quedaba clavado en `enviado` hasta el tope de 10 min.
function vueloIniciar(m, cuerpo){
  var t0 = fecha(m.iso) || Date.now();
  var temaV = normTema((m && m.tema) || temaActivo() || AUTO) || AUTO;
  var cl = claveEstado(cuerpo);
  if(cl === "auto" && temaV !== AUTO && (!cuerpo || !/^\s*tema\s+/i.test(cuerpo))) cl = claveDeTema(temaV);
  var kTab = claveVueloTab(temaV);
  // 6945 {evitar-desaparicion-mensajes-tablero}: si llega un turno nuevo en la misma pestaña mientras el anterior
  // ya había mostrado texto en vivo (ej. respuesta intermedia esperando comandante), preservarla en pantalla hasta
  // que llegue la fila guardada en el historial en vez de borrarla al reemplazar `#vuelo`.
  var prev = vuelos[kTab];
  var preservado = null;
  if(prev && String(prev.id) !== String(m.id)){
    preservado = preservarVueloVivo(prev, "reemplazado", t0);
  }
  var v = {id: m.id, tema: temaV, iso: m.iso, t: t0, ultAct: t0, ultProsaTs: 0, ref: fecha(m.creado) || t0, clave: cl,
           etag: null, subprocesoSeq: 0, listoChatPed: false, vioActivoSrv: false, srvDijoInactivo: false,
           palabra: "", paso: null, eta: null, fin: 0, giro: 0, listo: 0, anim: animSpinner(),   // 1373: sin animaciones, la ruedita. 1842: arranca solo la animacion, sin texto
           tramos: []};   // 1776: lo ya pintado del hilo, en orden; solo crece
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
    n.dataset.vueloId = idV;   // 6928: el vuelo provisional se confirmó con su id real sin parpadear ni cortar SSE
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
    });   // el nodo se rehizo (cambio de pestaña): solo el hilo de ESTA pestaña
  } else if(usaSv2 && !n.classList.contains("sv2-active")){
    n.classList.add("sv2-active");
  }
  if(n.parentNode !== lista || lista.lastChild !== n) lista.appendChild(n);
  n.querySelector(".ts").textContent = " · " + desde(v.iso);
  var gi = n.querySelector(".giro");
  if(v.anim){ if(gi.dataset.anim !== v.anim.id || !ctx.animEls.some(function(x){ return x.el === gi; })) animPoner(gi, v.anim); }   // reloj local: `vuelo.t` puede venir corrido
  else gi.textContent = GIRO[v.giro % GIRO.length];
  var fs = n.querySelector(".fase"), ft = faseTexto(undefined, v);
  if(fs.textContent !== ft) faseCambiar(fs, ft);
  n.querySelector(".eta").textContent = etaTexto(undefined, v);
  vueloOcultarActivo();
  notificarStream("vuelo", kTab);
}
// 1776 (facundo, 2026-09-16: "comunicacion mas progresiva, que no se borren cosas y de repente aparezca un choclo"):
// el estado trae `tramos` = lo que el modelo ya termino (`recetas/chat_stream.py` -> `chat_estado.Intercambio.tramo`):
// `{i, tipo: texto|hecho, texto}`. se pintan SOLO los `i` que todavia no estan, abajo de los que ya estan y
// arriba de la linea de estado; uno ya pintado no se toca aunque el server lo mande distinto. si facundo estaba
// al final sigue al final; si scrolleo, no se mueve (misma regla que el resto del chat).
// 1850 (facundo, 2026-09-17: "una sola linea que diga lo que esta haciendo ese grep, y la animacion al lado; cuando
// ya sucedio lo dejas atras"): un comando nunca se pinta crudo ni con su salida. mientras corre, la bolita (la linea
// de estado) dice su frase con la animacion al lado; cuando volvio, el server manda un tramo `hecho` con esa frase y
// queda ATRAS: apagada (gris, chica), sin animacion, arriba de la linea activa. 1868 (facundo, 2026-09-17: "no
// desaparezcan, vayan a nueva linea y no borres... cuando ya me respondiste, esta bien ver el razonamiento antes y
// que quede"): los `hecho` YA NO son efimeros: la respuesta los adopta (`tramosSinFinal`), van en `tramos` de la
// fila del jsonl y `nodoMsg` los vuelve a pintar al recargar, cada uno en su linea, arriba del texto de la
// respuesta; como ya estaban pintados en el vuelo, publicar no los mueve (ancla de la 1813). la bolita (`#vuelo`) y
// el `paso` siguen sin dejar rastro. un `salida` (con `cmd`) de un daemon viejo no se pinta nunca. la frase la escribe el server
// (el modelo o `reglas_chat.haciendo`): la web no tiene vocabulario propio.
function normTramo(t){
  return String(t || "").replace(/^\s*\[[\w\/#-]+\]\s*/, "").replace(/\s+/g, " ").trim();
}
// 6832 {unificar-stream-intocable}: quita solo las lineas `OPCION A/B/C:` al pie de un tramo de texto (que pasan a
// renderizarse como cajas `.opcion` tocables abajo del mensaje) sin borrar nunca la prosa emitida en el stream.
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
// 6832 {unificar-stream-intocable}: una vez impreso un fragmento de texto en el stream en vivo (`vk.texto`),
// las actualizaciones subsiguientes solo pueden extenderlo o cerrar el cursor delta, nunca borrar, encoger ni
// reescribir lo que ya se imprimió en pantalla.
function preservarStreamInmutableWeb(prevTxt, nuevoTxt, esDelta){
  var prev = String(prevTxt || "");
  var nuevo = String(nuevoTxt || "");
  if(!prev) return nuevo;
  if(!nuevo) return prev;
  if(nuevo.indexOf(prev) === 0) return nuevo;
  if(prev.indexOf(nuevo) === 0) return prev;
  var prevBase = prev.replace(/[.…\s]+$/, "");
  if(prevBase && prevBase.length >= 6 && nuevo.indexOf(prevBase) === 0) return nuevo;
  // 6956: nunca concatenar un bloque que repite un prefijo/bloque ya presente (ej. `OPCION A:` duplicado entre fuentes)
  if(esDelta && nuevo.length < prev.length && prev.indexOf(nuevo) < 0){
    var prefN = nuevo.trim().slice(0, 24);
    if(prefN.length >= 16 && prev.indexOf(prefN) >= 0) return prev;
    if(/^\s*OPCI[OÓ]N\s+[A-P]\s*:/i.test(nuevo) && /OPCI[OÓ]N\s+[A-P]\s*:/i.test(prev)) return prev;
    return prev + nuevo;
  }
  return prev;
}
// {encolar-deduplicar} + 6832 {unificar-stream-intocable}: detecta si un tramo de texto ya está contenido íntegro
// en el cuerpo final; si el cuerpo final fue recortado o reescrito y es más corto que la prosa del tramo emitido,
// NO se considera duplicado para que el texto ya leído en el stream nunca desaparezca al cerrar el turno.
function tramoDuplicaCuerpo(tTexto, finalTxt){
  if(!tTexto || !finalTxt) return false;
  var aLimp = limpiarOpcionesDeTramoWeb(tTexto), bLimp = limpiarOpcionesDeTramoWeb(finalTxt);
  var a = normTramo(aLimp || tTexto), b = normTramo(bLimp || finalTxt);
  if(!a || !b) return false;
  if(a === b) return true;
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
  if(t.tipo === "paso") return "paso";   // 1931: el rastro de la bolita
  if(t.tipo === "caja") return "caja";   // 2557: la caja de un modelo que ya contesto, mientras llegan las demas
  if(t.tipo === "thinking") return "thinking";
  return (!t.tipo || t.tipo === "texto") ? "texto" : null;   // null = no se pinta
}
// 1931 (facundo, 2026-09-17: "cuando cambie, la anterior queda arriba en la linea de arriba como ya paso, en gris
// [...] quiero poder votar, quiero tocar y decirte mas de esto, menos de esto, o escribir"): un `paso` (la linea de
// estado que se fue) se pinta igual que un `hecho`, apagado y en su propia linea, y los dos son TOCABLES: abren el
// menu del rastro. la frase y la plantilla del voto las manda el server (`chat_estado._rastrear`): la web no redacta
// ni adivina nada.
function nodoTramo(t){
  var d = document.createElement("div");
  var tipo = tipoTramo(t) || "texto", apagado = tipo === "hecho" || tipo === "paso";
  // 2557 {votacion}: cada modelo que contesta pinta SU caja en el vuelo, con el molde de las `OPCION` (misma
  // letra, mismo color), todavia sin tocar: se tocan cuando llega la respuesta entera con el codigo del menu.
  if(tipo === "caja"){
    d.className = "tramo caja opciones llegando";
    var b = document.createElement("button");
    // 2565: `aria-disabled` y no `disabled`: un boton disabled se come los toques de adentro, y el puntaje se vota ya
    b.type = "button"; b.setAttribute("aria-disabled", "true"); b.className = "opc " + String(t.letra || "");
    b.innerHTML = '<span class="l"></span><span class="t"></span>';
    b.querySelector(".l").textContent = String(t.letra || "");
    b.querySelector(".t").textContent = String(t.texto || "");
    b.dataset.letra = String(t.letra || ""); b.dataset.varias = "1"; marcaLetra(b);   // 2026-10-15 (orden 3752): misma letra arriba al centro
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
function vueloTramos(lista, vTarget){
  var v = vTarget || vueloDe(temaActivo()) || vuelo;
  if(!v || !Array.isArray(lista)) return 0;
  var kTab = claveVueloTab(v.tema);
  if(vuelos[kTab] && vuelos[kTab] !== v) return 0;
  var visible = deEstaTab(v.tema, temaActivo()) && (!vuelo || vuelo === v);
  var n = visible ? document.getElementById("vuelo") : null;
  if(n && n.dataset.tema && n.dataset.tema !== kTab) n = null;
  var hilo = n && n.querySelector(".hilo"), nuevos = 0;
  var pego = visible ? pegadoAbajo() : false, ancla = (visible && !pego) ? anclaMedir() : null;   // 1805
  for(var k = 0; k < v.tramos.length && k < lista.length; k++){
    var tk = lista[k], vk = v.tramos[k];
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
  for(var i = v.tramos.length; i < lista.length; i++){
    var t = lista[i], tipo = tipoTramo(t);
    if(!tipo || !String(t.texto || "").trim()) { v.tramos.push({i: i, tipo: "vacio", texto: ""}); continue; }
    if(t.pestana && normTema(t.pestana) !== normTema(v.tema)) { v.tramos.push({i: i, tipo: "vacio", texto: ""}); continue; }
    var copia = {i: i, tipo: tipo, texto: String(t.texto), tema: v.tema};
    if(t.letra) copia.letra = String(t.letra);   // 2557: la letra de una caja que llego
    if(t.voto) copia.voto = String(t.voto);      // 1931: la plantilla del pool, para el `mas`/`menos`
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
// 3380 {aplicar-ambos} (facundo, 2026-10-08): la ultima accion en vuelo se ve en la bolita blanca de abajo
// y no se duplica en la lista gris de arriba; al terminar o pasar a otro paso vuelve a verse como hecho.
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
// la respuesta final repite el ultimo bloque de texto (el `result` de claude): ese no se pinta dos veces.
// 1868: los `hecho` (las lineas de los comandos) SI pasan a la respuesta, en su lugar, y quedan en el historial
function tramosSinFinal(tramos, final){
  // 2557: las cajas que llegaron en vuelo no quedan en el hilo: la respuesta las trae como cajas tocables
  var l = (tramos || []).filter(function(t){ return t && tipoTramo(t) && tipoTramo(t) !== "caja" && String(t.texto || "").trim(); });
  if(!l.length) return null;
  // {encolar-deduplicar}: si no hubo herramientas, los tramos de texto eran solo streaming del cuerpo final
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
// 1931 (facundo, 2026-09-17, audio): el menu del rastro. tocar una linea del hilo que quedo atras (un `paso` de la
// bolita o el `hecho` de un comando) abre el molde de siempre (`modalMolde` + `moldeBoton`, nunca un diseño nuevo)
// con `más de esto` / `menos de esto` (solo si esa linea sale de un pool: el server manda `voto` con la plantilla) y
// un campo para escribir, que manda un mensaje al chat con el contexto de ESE paso. el voto es cero tokens y no pasa
// por el modelo: sube por `POST /votos/etapas {gustos}` y, sin lan, por el buzon (`seleccion-web/etapas-gustos--<id>.json`),
// igual que el menu del spinner de la 1453 (`reglas_chat.gustos_recibir` lo aplica con dedup por id).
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
// 1292: en la fase `modelo` el daemon publica lo que hace el modelo (`recetas/chat_stream.py`).
// 1835 (facundo, 2026-09-17: "no quiero ver todo lo que hay antes de la respuesta"): el daemon manda ademas `paso`,
// el ruteo del mensaje (`chat_estado.Intercambio.paso`). es la MISMA linea de estado: se pisa, nunca se anexa al
// hilo ni queda en el historial: se va con el bloque en vuelo cuando llega la respuesta y ninguna fila del jsonl la trae.
// 1842 (facundo, 2026-09-17): la linea habla en su idioma (`recibiendo`, `calculando porongas con opus`, `ejecutando
// poronguismos: git log`, `porongueo aceptado`, `respondiendo`) y arranca vacia: solo la animacion hasta que el server
// dice algo. TODAS las frases las arma el server (`recetas/reglas_chat.ETAPAS`): la web no tiene vocabulario propio,
// pinta `paso` si hay y si no `palabra`, tal cual llegan.
function faseTexto(ahora, v){
  v = v || vuelo || (typeof vueloDe === "function" && typeof temaActivo === "function" ? vueloDe(temaActivo()) : null);
  if(!v) return "";
  return v.paso || v.palabra || "";
}
// `eta_respuesta_s` = segundos hasta la respuesta completa, contados desde `ts_inicio` (reloj del daemon). el numero
// es SIEMPRE lo que falta para poder leer la respuesta (facundo, 2026-09-13, orden 1160): en cada tick
// `falta = max(1, fin - ahora)`, baja de a un segundo, sube solo si una reestimacion corre el fin para arriba, y si
// el estimado se quedo corto se clava en `1s` (el `+Ns` y el total real quedan para el header `12s · fable`).
// reloj del celu corrido: `desfase` = lo minimo que tardo un estado en llegar contra su `ts` (local - daemon); si
// pasa de ETA_DESFASE_MS es el reloj y no la red, y el fin se corre a hora local.
// 1171 (awtomic, 60 s con eta de ~25: el `1s` quedo clavado medio minuto): pasado el fin, `1s` se ve como mucho
// ETA_CLAVADO_MS y se reestima en el acto con `recientes_s` (los totales reales de las ultimas 10 respuestas de esa
// pestaña y modelo, `recetas/eta_chat.recientes`): p75 de las que tardaron mas que lo transcurrido, y si ninguna
// tardo tanto, lo transcurrido + max(5 s, 25%). la cuenta sigue bajando desde ahi; nunca mas de 2 s en `1s`.
var ETA_SUBE_MS = 1500;   // un reestimado que corre el fin menos que esto para arriba no se pinta (sin saltos raros)
var ETA_DESFASE_MS = 3000;
var ETA_CLAVADO_MS = 1000;
function etaFin(inicio, eta, ahora, v){
  v = v || vuelo || (typeof vueloDe === "function" && typeof temaActivo === "function" ? vueloDe(temaActivo()) : null);
  if(!v) return;
  var fin = inicio + eta * 1000;
  // un eta del daemon que ya vencio no deshace la reestimacion local (volveria a clavar `1s`)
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
  if(!vuelo) return;
  // 2026-12-21: cuando stream-v2 gobierna `#vuelo` (.sv2-active oculta giro/eta/fase), no mutar DOM oculto cada 120ms
  var vEl = document.getElementById("vuelo");
  if(vEl && vEl.classList.contains("sv2-active")) return;
  var g = vEl && vEl.querySelector(".giro");
  if(g && !vuelo.anim) g.textContent = GIRO[vuelo.giro % GIRO.length];
  var e = vEl && vEl.querySelector(".eta"), t = etaTexto(undefined, vuelo);
  if(e && e.textContent !== t) e.textContent = t;
  var f = vEl && vEl.querySelector(".fase"), ft = faseTexto(undefined, vuelo);
  if(f && f.textContent !== ft) faseCambiar(f, ft);
}
// 1835 + 1813: la linea de estado cambia de largo (un paso del ruteo, `calculando porongas con opus`) y puede pasar a dos
// renglones: pegado abajo sigue pegado, scrolleado arriba el ancla no se mueve (el bloque en vuelo esta abajo de
// todo, asi que lo que esta arriba no se corre; si algo se moviera, `anclaPoner` lo devuelve).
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
      delete etagChat[dirChat(tListo) + "/index.json"];
      delete etagChat[archivoChat(tListo)];
      delete chatTabUltFetch[normTema(tListo)];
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
    // 2026-12-18: tras `turn_done` del stream inline ("guardando respuesta…"), refrescar la charla
    // activamente cada 2.5 s; si el server confirma que no hay turno vivo (`!v.activoReal && !v.recuperando`)
    // y pasan >25 s sin que llegue la fila, preservar la prosa visible y cerrar `#vuelo` en vez de
    // quedar tildado 21 minutos en "guardando respuesta…".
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
  // 2026-12-19: si el server autoritativo (LAN) informo `activo_real: false` (`v.srvDijoInactivo`),
  // una fase vieja en `direct` jamas mantiene el vuelo inmortal durante 24 h.
  var vivoPorSrv = !!(v.activoReal || (esDirV && faseLargaDir && !v.srvDijoInactivo));
  var sinAct = !vivoPorSrv && (ahora - ultActV) > VUELO_MAX_MS;
  var pasoTecho = (ahora - tBaseV) > techoMs && !v.activoReal;
  if(sinAct || pasoTecho){
    // 6945 + 2026-12-09: jamás cerrar un vuelo vencido sin preservar primero la prosa visible y refrescar la charla
    var presT = preservarVueloVivo(v, "timeout");
    var tFinT = v.tema;
    vueloTerminar(tFinT);
    if(presT){ mezclar(); render(); }
    vueloRefrescarChatListo({tema: tFinT}, true);
    return true;
  }
  return false;
}
// lo que publica el daemon. un estado de un intercambio anterior (ts_inicio viejo) no se pinta, y el estado de otra pestaña tampoco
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
    // Si el server confirma que sigue atendiendo un turno anterior con este mensaje en cola, mantener vivo el vuelo
    // (sin contaminar `v.tramos` con los tramos del turno previo: conserva 6945 intacto).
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
    // 2026-12-19: si el server autoritativo confirma `activo_real: false` sin recuperacion ni turno previo,
    // jamas dejar congelado `v.activoReal = true` (un `v.ref` desfasado o un turno ya cerrado pasaba 17h vivo).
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
  // 6956 {estabilizar-sync-cambio-pestana}: descartar instantáneas atrasadas (menor `ts` o fase no final tras `listo`)
  if(v.listo && !esFinal && !srvActivoReal && (!e.ts_inicio || e.ts_inicio * 1000 <= (v.ref || v.t || 0) + 2000)) return false;
  if(e.ts && v.ultTs && Number(e.ts) < Number(v.ultTs) && !esFinal) return false;
  var mismoPre = !!(e.ts && v.ultTs && Number(e.ts) === Number(v.ultTs));
  var trAntes = v.tramos ? v.tramos.length : 0;
  var trNuevos = Array.isArray(e.tramos) ? e.tramos.length : 0;
  var srvPid = Number(e.server_pid || 0) || 0;
  var pidCambio = !!(srvPid > 0 && v.serverPid > 0 && srvPid !== v.serverPid);
  if(srvPid > 0) v.serverPid = srvPid;
  v.recuperando = !!e.recuperando;
  // 2026-12-18: no refrescar `v.ultAct` cuando el server repite la misma instantánea vieja con `activo_real: false`
  // (antes mantenía `(ahora - v.ultAct) === 0` para siempre y congelaba "guardando respuesta…" por horas).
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
  if(e.tramos && typeof vueloTramos === "function") vueloTramos(e.tramos, v);   // 1776: el hilo crece, nunca se reescribe
  v.palabra = e.palabra || e.fase || v.palabra;
  v.paso = e.paso ? String(e.paso) : null;   // 1835: el ruteo, efimero: se pisa, no se anexa
  if(e.fase === "modelo"){
    v.modelo = e.modelo || v.modelo || e.palabra;   // un daemon viejo no manda `modelo`: la palabra es el modelo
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
  var mismo = e.ts && v.ultTs && Number(e.ts) === Number(v.ultTs);   // el mismo estado releido (poll sin etag) no vuelve a mover el fin
  if(e.ts) v.ultTs = Math.max(Number(v.ultTs || 0), Number(e.ts));
  if(!mismo && (e.eta_respuesta_s || e.eta_s)){ v.eta = e.eta_respuesta_s || e.eta_s; etaFin(v.base, v.eta, ahora, v); }
  if(esFinal && !v.listo && !(srvActivoReal && pendN > 0)){
    v.listo = Date.now();
    // 6945 + 2026-12-09: apenas el server avisa `listo`, pedir enseguida la charla fresca de esa pestaña (sin 304 viejo)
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
  // 6956 {estabilizar-sync-cambio-pestana}: cuando stream-v2 gobierna la pestaña, NO consultar `/subproceso/buffer`
  // en paralelo (fuente única de estado: evita mezclar chunks crudos / duplicar `OPCION A:` contra `estado-*.json`).
  // En modo fallback sin stream-v2, serializar el poll con `v.subprocesoEnVuelo` y descartar `seq` viejos.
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
             if(c.t * 1000 < refBase - 2000) return; // Ignore chunks from before this turn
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
                 var last = Object.assign({}, trs[trs.length-1]);
                 last.texto = preservarStreamInmutableWeb(last.texto, txtChunk, true);
                 trs[trs.length-1] = last;
               } else if(txtChunk.trim()) {
                 if(trs.length > 0) {
                   var last = Object.assign({}, trs[trs.length-1]);
                   last.delta = false;
                   trs[trs.length-1] = last;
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
  var reqEst = (v.estadoReqSeq = (v.estadoReqSeq || 0) + 1);
  crudo("chat/estado-" + v.clave + ".json", v.etag).then(function(r){
    if(vuelos[kTab] !== v || reqEst !== v.estadoReqSeq) return;
    if(!r) return;
    if(r.status === 304){
      // El server LAN recalcula `aislar_estado_pestana` en cada GET: un 304 mientras `activoReal` es true
      // confirma que el turno sigue vivo; en `direct` via GitHub sin LAN, solo si sigue en fase larga sin
      // que LAN haya reportado inactividad.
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
// llego la respuesta: un mensaje del agente despues del que esta en vuelo EN ESA PESTAÑA, con `[tema]` (un aviso suelto
// o un cierre de tarea en segundo plano no cuentan) o sin tag si el daemon ya dijo `listo` en esa pestaña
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
    for(var i = ctx.msgs.length - 1; i >= 0; i--){
      var m = ctx.msgs[i];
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
// {hidratar-vuelo}: hidrata el bloque de vuelo en cualquier instancia activa leyendo el estado
// de la pestaña cuando detecta un turno reciente sin respuesta (orden 3586), aislado por pestaña (orden 4002)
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

  // Buscar el último mensaje de `yo` sin respuesta real en esta pestaña.
  // Si el turno 1 respondió tarde (con `ts_envio` de Q1) pero ya existía Q2 posterior sin respuesta,
  // la fila de A1 al pie de `msgs` NO debe ocultar el vuelo activo de Q2!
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
var REPE_MS = 2000;
var ultimoTexto = "", ultimoTs = 0;
// 2334 {caja}: el resultado de un envio, siempre una promesa. `envioNo` es la salida que antes era muda
// (un `return` pelado); `alEnviar` normaliza lo que devuelve el que manda de verdad, tambien el hook de las
// pruebas (`accMandarFn`, que no devuelve nada) y un `mandar` viejo cacheado que resuelva a `undefined`.
function envioNo(motivo){ return Promise.resolve({ok: false, motivo: motivo}); }
function alEnviar(x, fn){
  return Promise.resolve(x).then(function(r){ r = (r && typeof r === "object") ? r : {ok: true, via: "hook"};
                                              fn(r.ok !== false, r); return r; },
                           function(e){ var r = {ok: false, motivo: (e && e.message) || "error"};
                                        fn(false, r); return r; });
}
// `tsEnvio` (1191): cuando facundo apreto mandar. lo pasan la foto y el audio, que salen recien
// despues de subirse; para un texto es ahora mismo. de ahi sale el `[enviado: ...]` y la hora que se pinta.
function mandar(texto, tema, crudo, tsEnvio){
  texto = (texto || "").trim();
  // 3868 {orden-directa-cola}: el envío de una caja `orden` (encolar o revertir con `frenar {<slug>}`) va
  // directo al sistema sin publicar burbuja en el chat, sin activar `#vuelo` y sin tocar el borrador del input
  var sinChat = !!ordenCajaMsg(texto);
  var esCaja = esMensajeCaja(texto);
  var aparte = ctx.mandarAparte || sinChat;   // 1350: sale del modal de una push o de una caja `orden`
  // 2334 {caja}: `mandar()` NUNCA sale muda. siempre devuelve una promesa con `{ok, via, motivo}`, asi el que
  // la llamo (una caja de decision, una caja `dale`) sabe si el mensaje salio de verdad o si se cayo por el
  // camino. `via` es `post` (entro al buzon), `espera` (quedo en `salida` y sale solo) o `hook` (una prueba).
  if(!texto) return envioNo("el mensaje estaba vacio");
  if(ctx.enviando && !aparte) return envioNo("hay otro mensaje saliendo");     // hay uno saliendo: este enter no cuenta
  if(texto === ultimoTexto && Date.now() - ultimoTs < REPE_MS) return envioNo("repetido, esperá un segundo");
  tema = tema || temaActivo();
  tsEnvio = tsEnvio || Date.now();
  esperaApagar(tema);   // 2073 {pestana}: contestar en la pestaña la saca del cyan ya; el server confirma
  var cuerpo = cuerpoMsg(texto, tema, crudo, tsEnvio);
  var caja = ctx.temaCaja;
  ultimoTexto = texto; ultimoTs = Date.now();
  if(Date.now() < ctx.frenoHasta){                                   // github frenado: ni lo intento, queda guardado
    if(!aparte && !esCaja){
      if(txt.value.trim() === texto){ txt.value = ""; txt.style.height = ""; }
      borrarBorrador(tema); if(caja && caja !== tema) borrarBorrador(caja);
    }
    guardarSalida(texto, tema, cuerpo);
    return Promise.resolve({ok: true, via: "espera", motivo: "github frenado"});
  }
  if(sinRed()){                                                  // 1631: pwa sin conexion: queda en espera y sale al volver
    if(!aparte && !esCaja){
      if(txt.value.trim() === texto){ txt.value = ""; txt.style.height = ""; }
      borrarBorrador(tema); if(caja && caja !== tema) borrarBorrador(caja);
    }
    guardarSalida(texto, tema, cuerpo, "red");
    return Promise.resolve({ok: true, via: "espera", motivo: "sin conexión"});
  }
  ctx.enviando++;
  if(!aparte && !esCaja) subioAManoSoltar();   // 1645: mandar un mensaje apaga la marca de "subio a mano"
  $("mandar").disabled = true;
  if(!aparte && !esCaja){
    if(txt.value.trim() === texto){ txt.value = ""; txt.style.height = ""; }   // la caja se vacia ya
    borrarBorrador(tema); if(caja && caja !== tema) borrarBorrador(caja);      // y su tumba se publica ya
  }
  // 2149 {pestana} (facundo, 2026-09-23: "antes volvia y aparecia como con menos opacidad mientras venia la
  // respuesta del server, ahora simplemente se queda congelado 1 o 2 segundos"): la burbuja sale EN EL ACTO,
  // con la clase `enviando` (opacidad .8, igual que el audio de la 2033) y viva: se puede scrollear, copiar y
  // seguir tipeando mientras el POST viaja. cuando vuelve, esa misma burbuja toma su id real y se apaga la marca.
  var m = {id: "env:" + tsEnvio, clase: "yo", quien: QUIEN_F, texto: texto, iso: new Date(tsEnvio).toISOString(),
           explicito: true, tema: tema, creado: null, enviando: true,
           disp: dispDe(sacarDesde(cuerpo).desde) || null, modo: modoDe(sacarDesde(cuerpo).desde) || null};
  if(!aparte){
    ctx.msgsCom.push(m); ctx.msgs.push(m); pintarMsg(m, false);
    if(!esCaja) vueloIniciar(m, cuerpo);   // 6928: el avance/spinner arranca al instante al mandar
    alFinal();
  }
  function sacarProvisional(){
    [ctx.msgs, ctx.msgsCom].forEach(function(l){ var i = l.indexOf(m); if(i >= 0) l.splice(i, 1); });
    var vProv = vueloDe(tema);
    if(vProv && vProv.id === m.id) vueloTerminar(tema);
    render();
  }
  var res = {ok: true, via: "post"};
  return api("POST", "/repos/" + REPO + "/issues/" + ctx.ISSUE + "/comments", {body: cuerpo})
    .then(function(r){
      var rid = r && r.json ? r.json.id : null;
      var yaEnCom = rid && ctx.msgsCom.some(function(x){
        return x !== m && (x.id === rid || (r.json.lid && x.id === "lan-" + r.json.lid));
      });
      if(r && r.json && (!ctx.vistos[rid] || !yaEnCom)){
        if(rid) ctx.vistos[rid] = true;
        // la hora que se pinta es la de ENVIO, no la que le puso github al comentario (1191),
        // salvo reloj del cliente adelantado >2 min o corrido >24 h (misma regla que daemon.marca_enviado).
        var provId = m.id;
        if(rid) m.id = rid;
        m.creado = r.json.created_at || null; m.enviando = false;
        if(m.creado && !enviadoValido(tsEnvio, m.creado)) m.iso = m.creado;
        if(aparte){ ctx.msgsCom.push(m); ctx.msgs.push(m); pintarMsg(m, false); }
        else {
          var vAct = vueloDe(tema);
          if(vAct && vAct.id === provId){
            vAct.id = m.id;
            vAct.iso = m.iso;
            vAct.ref = fecha(m.creado) || vAct.t;
            if(m.creado && !enviadoValido(vAct.t, m.creado)) vAct.t = fecha(m.creado) || vAct.t;
            vAct.ultAct = Date.now();
            render();
            pintarVuelo();
          } else {
            render();                  // la misma burbuja, ya sin la opacidad: es un solo nodo, no el hilo entero
            if(!esCaja) vueloIniciar(m, cuerpo);   // spinner + fase + eta hasta que llegue la respuesta
          }
          alFinal();
        }
      }
      else if(!aparte) sacarProvisional();
      if(sinChat){ try{ colaReanudar(); }catch(x){} }
      ctx.etagCom = null;
    })
    .catch(function(e){
      ultimoTexto = ""; ultimoTs = 0;                           // fallo: se puede reintentar igual
      if(!aparte) sacarProvisional();                           // la burbuja en vuelo se va con el error
      if(e && e.message === "freno"){ guardarSalida(texto, tema, cuerpo);             // sale solo al levantar
                                      res = {ok: true, via: "espera", motivo: "github frenado"}; return; }
      if(errRed(e)){ guardarSalida(texto, tema, cuerpo, "red");                       // 1631: se corto en el camino
                     res = {ok: true, via: "espera", motivo: "sin conexión"}; return; }
      res = {ok: false, motivo: (e && e.message) || "no se pudo mandar"};
      if(!aparte && !esCaja && !txt.value.trim()){ ponerCaja(texto); guardarBorrador(caja || tema, texto, true); }
      if(ruidoso(e)) sistema("no se pudo mandar: " + e.message, "error");
    })
    .then(function(){ ctx.enviando = Math.max(0, ctx.enviando - 1); $("mandar").disabled = false; return res; });
}
// github frenado (403 secondary rate limit, 2026-09-12): el mensaje no vuelve a la caja ni se pierde.
// queda en `salida` (localStorage `agente_salida`, sobrevive a recargar) y `vaciarSalida` lo manda solo
// desde `tick` apenas pasa `frenoHasta`, en orden y de a uno.
// sin conexion (1631) usa la misma salida: `motivo` "red" cambia solo el aviso, y `vaciarSalida` la manda al volver
// (evento `online` y cada `tick`), por `api`, que prueba la lan primero y cae al buzon.
var saliendo = false;
function sinRed(){ return typeof navigator !== "undefined" && navigator.onLine === false; }
function errRed(e){ return !!e && (e.name === "TypeError" || /failed to fetch|networkerror|load failed|network/i.test(e.message || "")); }
function guardarSalida(texto, tema, cuerpo, motivo){
  salida.push({texto: texto, tema: tema, cuerpo: cuerpo, ts: Date.now()});
  try{ localStorage.setItem("agente_salida", JSON.stringify(salida)); }catch(x){}
  if(motivo === "red"){
    sistema("sin conexión: quedó en espera y sale solo cuando vuelva" +
            (salida.length > 1 ? " (" + salida.length + " en espera)." : "."));
    return;
  }
  var seg = Math.max(1, Math.round((ctx.frenoHasta - Date.now()) / 1000));
  var cabGs = ctx.frenoPrimario
    ? "github agotó la cuota por hora de este token (" + (ctx.frenoMotivo || "403 sin cuota") + "). "
    : "github frenó las escrituras de este token (" + (ctx.frenoMotivo || "límite secundario: muchas escrituras seguidas al buzón") + "). ";
  sistema(cabGs + "tu mensaje quedó guardado y se manda solo en " + fmtTiempo(seg) +
          (salida.length > 1 ? " (" + salida.length + " en espera)." : "."), "error");
  ctx.avisoFreno = Date.now();
  reprogramar();
}
function vaciarSalida(){
  if(saliendo || !salida.length || Date.now() < ctx.frenoHasta || sinRed()) return Promise.resolve();   // sin token: api() da 401 callado
  saliendo = true;
  var m = salida[0];
  return api("POST", "/repos/" + REPO + "/issues/" + ctx.ISSUE + "/comments", {body: m.cuerpo})
    .then(function(r){
      salida.shift();
      try{ localStorage.setItem("agente_salida", JSON.stringify(salida)); }catch(x){}
      if(r.json && !ctx.vistos[r.json.id]){
        ctx.vistos[r.json.id] = true;
        // lo que espero al freno de github sale con la hora en que facundo lo mando, no la de ahora
        var ye = enviadoValido(sacarEnviado(sacarDesde(m.cuerpo).texto).enviado, r.json.created_at);
        var y = {id: r.json.id, clase: "yo", quien: QUIEN_F, texto: m.texto,
                 iso: ye ? new Date(ye).toISOString() : r.json.created_at,
                 creado: r.json.created_at || null,
                 explicito: true, tema: m.tema, disp: dispDe(sacarDesde(m.cuerpo).desde) || null,
                 modo: modoDe(sacarDesde(m.cuerpo).desde) || null};
        ctx.msgsCom.push(y); ctx.msgs.push(y); pintarMsg(y, false); alFinal();
      }
      ctx.etagCom = null;
      saliendo = false;
      if(!salida.length) sistema("volvió la conexión: salió lo que estaba en espera.");
      return vaciarSalida();
    })
    .catch(function(e){ saliendo = false; if(!errRed(e) && ruidoso(e)) sistema("no se pudo mandar lo guardado: " + e.message, "error"); });
}
// el mensaje escrito en la pestaña X viaja a otra: X se queda **solo con lo que no viajo** (caja y
// borrador de `tabs.json`), si no facundo lo ve repetido al volver. va **antes** de `abrirTab`, que
// guarda la caja como borrador de la pestaña que se deja.
function soltarOrigen(origen, resto){
  if(!origen) return;
  resto = (resto || "").trim();
  if(ctx.temaCaja === origen && txt.value !== resto) ponerCaja(resto);
  guardarBorrador(origen, resto, true);
}
// `texto` sin el fragmento `trozo` (la primera vez que aparece), pegando lo que queda a los costados
function sinTrozo(texto, trozo){
  texto = texto || ""; trozo = (trozo || "").trim();
  var i = trozo ? texto.indexOf(trozo) : -1;
  if(i < 0) return texto.trim();
  var a = texto.slice(0, i).trim(), b = texto.slice(i + trozo.length).trim();
  return a && b ? a + "\n\n" + b : (a || b);
}
// el tema lo detecta el clasificador (cero tokens) y se cruza con el de la pestaña:
// - `tema x:` escrito a mano: manda, y la charla se va a esa pestaña.
// - pestaña general (`auto`): la puerta de entrada. va sin prefijo (el clasificador es solo el default y el
//   daemon contesta viendo la charla de todos los temas) y **no se renombra nunca** (facundo, 2026-09-11:
//   quiere una puerta de entrada fija ademas de las pestañas de tema). si el tema detectado ya tiene
//   pestaña, salta ahi para que la respuesta se vea donde cae.
// - cualquier otra pestaña: sale directo a la pestaña activa, sin preguntar. el selector "esto parece de X"
//   / "partir" se saco (facundo, 2026-09-14: "cuando toco send quiero enviar").
function enviarMensaje(texto){
  texto = (texto || "").trim();
  // adjunto pendiente (foto o audio): sale un solo mensaje con el archivo y el texto, sin clasificar
  // ni preguntar por tema (siempre a la pestaña donde se mando).
  if(ctx.adjunto) return mandarAdjunto(texto, (ctx.adjunto && ctx.adjunto.tema) || temaActivo());
  // 2124 {audios}: `enviar` tocado apenas se solto el micro, con el audio todavia cerrandose (la gracia del
  // dictado): antes no habia adjunto y el toque no hacia nada. ahora espera a que el audio llegue al pie y sale.
  if(ctx.cierreGrab) return ctx.cierreGrab.then(function(){ if(ctx.adjunto) return mandarAdjunto(texto, (ctx.adjunto && ctx.adjunto.tema) || temaActivo()); if(texto) return enviarMensaje(texto); });
  if(!texto) return;
  if(cmdLocal(texto)){ if(txt.value.trim() === texto){ txt.value = ""; txt.style.height = ""; } return; }   // 1631: sin red
  // 2220 {ticket}: el mensaje que es SOLO el nombre de una sub de awtomic (`cx5129`, `CX-5129`) no es un
  // mensaje: es el gesto de abrirla. la crea si no existe y la saca del archivo si estaba cerrada.
  if(ticketNorm(texto)){
    if(txt.value.trim() === texto){ txt.value = ""; txt.style.height = ""; }
    clonTicket(texto);
    return;
  }
  if(RE_CRUDO.test(texto)){ mandar(texto, temaActivo(), true); return; }
  var activo = temaActivo(), c = clasificar(texto);
  if(c.fuente === "prefijo"){
    if(c.tema !== activo){ soltarOrigen(activo, sinTrozo(txt.value, texto)); abrirTab(c.tema); }
    mandar(texto, c.tema);
    return;
  }
  if(activo === AUTO){
    mandar(texto, AUTO);                                       // crudo: la general no fija tema
    if(c.tema && ctx.tabs.indexOf(c.tema) >= 0) abrirTab(c.tema);
    return;
  }
  mandar(texto, temaActivo());
}

// ---------- glifo `/` de comandos (facundo, 2026-09-15, orden 1631) ----------
// reemplaza el `f>`: tocarlo abre un modal (`modalMolde`, esc cierra) con los comandos que el daemon o la web atienden
// sin modelo. la lista **no se escribe aca**: la genera `recetas/comandos_web.py` leyendo el codigo (`web/comandos.json`,
// lo sirven pages y `chat_lan`), queda en localStorage para abrir sin red y un comando nuevo aparece solo.
// tocar uno sin argumento lo manda; con argumento lo deja en la caja con el cursor al final. sin red, los `local` se
// resuelven aca y los demas quedan en `salida` y salen solos al volver (lan primero, despues el buzon).
var CMD_LS = "agente_comandos", cmdLista = null, cmdModal = null;
function cmdCargar(){
  if(typeof fetch !== "function" || location.protocol === "file:") return Promise.resolve(cmdLista);
  return fetch("comandos.json?t=" + Date.now(), {cache: "no-store"})
    .then(function(r){ if(!r.ok) throw new Error("http " + r.status); return r.json(); })
    .then(function(j){
      if(j && j.grupos){ cmdLista = j; try{ localStorage.setItem(CMD_LS, JSON.stringify(j)); }catch(x){} }
      return cmdLista;
    })
    .catch(function(){ return cmdLista; });
}
// los que resuelve la web sola: andan sin conexion
var CMD_LOCALES = {
  "clear": function(){ limpiarPestana(temaActivo()); },
  "reset": function(){ limpiarPestana(temaActivo()); },
  "en espera": function(){
    if(!salida.length){ sistema("no hay nada en espera: todo lo que escribiste salió."); return; }
    sistema(salida.length + " en espera (salen solos al volver la conexión):\n" + salida.map(function(m){
      return "- " + chipRecorte(m.texto, 60);
    }).join("\n"));
  },
  "recargar": function(){ location.reload(); },
  "tema": function(){ alternarTema(); },
  "tema facu": function(){ aplicarTema("facu", true); },
  "tema nuevo": function(){ aplicarTema("nuevo", true); }
};
function cmdLocal(texto){
  var t = (texto || "").trim().toLowerCase();
  if(t.charAt(0) === "/") t = t.slice(1).trim();
  var f = CMD_LOCALES[t];
  if(!f) return false;
  f();
  return true;
}
function cmdCuerpo(lista){
  var cu = document.createElement("div");
  if(!lista || !(lista.grupos || []).length){
    cu.textContent = "todavía no tengo la lista: abrí el board una vez con conexión.";
    return cu;
  }
  lista.grupos.forEach(function(g){
    var t = document.createElement("div");
    t.className = "cmdgrupo"; t.textContent = g.grupo;
    cu.appendChild(t);
    (g.comandos || []).forEach(function(c){
      var b = document.createElement("button");
      b.type = "button";
      b.className = "cmdfila" + (g.grupo === "nuevos" ? " nuevo" : "");
      b.setAttribute("data-cmd", c.cmd);
      var local = c.offline === "local";
      b.innerHTML = '<span class="cmdc">' + esc(c.cmd) + '</span><span class="cmdq">' + esc(c.que || "") + "</span>" +
        '<span class="cmdo' + (local ? " local" : "") + '" title="' + (local ? "anda sin conexión" : "sin conexión queda en espera y sale solo al volver") +
        '">' + (local ? "offline" : "en espera") + "</span>";
      b.addEventListener("click", function(){ cmdTocar(c); });
      cu.appendChild(b);
    });
  });
  return cu;
}
function cmdTocar(c){
  if(cmdModal) cmdModal.cerrar(false);
  if(c.escribe){
    // con argumento: queda escrito y el foco en el mismo toque (el teclado de ios solo abre asi)
    ponerCaja(c.escribe);
    guardarBorrador(ctx.temaCaja || temaActivo(), c.escribe);
    txt.focus();
    try{ txt.setSelectionRange(c.escribe.length, c.escribe.length); }catch(x){}
    return;
  }
  enviarMensaje(c.cmd);
}
function cmdAbrir(){
  if(!cmdModal) cmdModal = modalMolde({id: "cmdmodal", z: 42, sinServer: true});   // lista local: no es una votacion
  var pintar = function(l){
    var n = 0;
    ((l || {}).grupos || []).forEach(function(g){ n += (g.comandos || []).length; });
    return {titulo: "comandos sin modelo", cuenta: n ? String(n) : "", cuerpo: cmdCuerpo(l)};
  };
  var r = cmdModal.abrir(pintar(cmdLista));
  cmdCargar().then(function(l){ if(cmdModal.abierto && l) cmdModal.pintar(pintar(l)); });
  return r;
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
try{ chatClearMap = JSON.parse(localStorage.getItem(CHAT_CLEAR_LS) || "{}") || {}; }catch(x){ chatClearMap = {}; }
window.addEventListener("online", function(){ redProbar(); });
window.addEventListener("online", function(){ vaciarSalida(); });   // 4214: `redProbar` va por su propio `online`
try{ cmdLista = JSON.parse(localStorage.getItem(CMD_LS) || "null"); }catch(x){ cmdLista = null; }
$("prompt").addEventListener("click", function(){ cmdAbrir(); });
cmdCargar();
    }

    var _mod = {
      init: init,
      _hidratarCancelar: _hidratarCancelar,
      alEnviar: alEnviar,
      alFinal: alFinal,
      cargarChat: cargarChat,
      cargarChatTema: cargarChatTema,
      cargarComentarios: cargarComentarios,
      cargarEstado: cargarEstado,
      chatCacheLeer: chatCacheLeer,
      chatDeTab: chatDeTab,
      chatPendiente: chatPendiente,
      claveNodo: claveNodo,
      crudo: crudo,
      cuerpoMsg: cuerpoMsg,
      cvSoltar: cvSoltar,
      enviarMensaje: enviarMensaje,
      errRed: errRed,
      fallaRed: fallaRed,
      firmaMsg: firmaMsg,
      hayVuelos: hayVuelos,
      irDonde: irDonde,
      mandar: mandar,
      mezclar: mezclar,
      mezclarSiFalta: mezclarSiFalta,
      nodoTramo: nodoTramo,
      normTramo: normTramo,
      novedadesArrancar: novedadesArrancar,
      novedadesParar: novedadesParar,
      pintarMsg: pintarMsg,
      pintarVuelo: pintarVuelo,
      podarNodoCache: podarNodoCache,
      redProbar: redProbar,
      redVolvio: redVolvio,
      restaurarVistas: restaurarVistas,
      ruidoso: ruidoso,
      sinRed: sinRed,
      sincronizarLista: sincronizarLista,
      sincronizarVueloActivo: sincronizarVueloActivo,
      sistema: sistema,
      ticketsEnTexto: ticketsEnTexto,
      tocarMal: tocarMal,
      tramosSinFinal: tramosSinFinal,
      vaciarSalida: vaciarSalida,
      vueloContestado: vueloContestado,
      vueloDe: vueloDe,
      vueloHidratarSiFalta: vueloHidratarSiFalta,
      vueloTerminar: vueloTerminar,
      vueloTramos: vueloTramos,
      agente: {
      malMandar: malMandar,
      sinMarcaMal: sinMarcaMal,
      nodoAccMsg: nodoAccMsg,
      nodoTramo: nodoTramo,
      chatFalla: function(){ return chatFalla; },
      cargarChatTemaSuave: cargarChatTemaSuave,
      fallaRed: fallaRed,
      redVolvio: redVolvio,
      redProbar: redProbar,
      red: function(){ return red; },
      redAvisoMs: function(v){ if(v != null) RED_AVISO_MS = +v; return RED_AVISO_MS; },
      cmdAbrir: cmdAbrir,
      cmdLocal: cmdLocal,
      cmdCargar: cmdCargar,
      limpiarPestana: limpiarPestana,
      chatClearInfo: chatClearInfo,
      cmdPoner: function(l){ cmdLista = l; },
      cmdAbierto: function(){ return !!(cmdModal && cmdModal.abierto); },
      rastroMenu: rastroMenu,
      rastroVoto: rastroVoto,
      rastroPreguntar: rastroPreguntar,
      rastroCerrar: function(){ if(rastroM) rastroM.cerrar(false); },
      partesCierreTarea: partesCierreTarea,
      esCierreTarea: esCierreTarea,
      temaCierreTarea: temaCierreTarea,
      ponerChatHist: function(t, filas, forzarReemplazo){ if(forzarReemplazo) ctx.msgsHist[normTema(t)] = []; recibirChat(t, {filas: filas}); mezclar(); render(); },
      guardarSalida: guardarSalida,
      vaciarSalida: vaciarSalida,
      nodoMsg: nodoMsg,
      asentarVista: asentarVista,
      irDonde: irDonde,
      restaurarVistas: restaurarVistas,
      cuerpoMsg: cuerpoMsg,
      enviarMensaje: enviarMensaje,
      mandar: mandar,
      esEstadoTransitorio: esEstadoTransitorio,
      sistema: function(t, c){ sistema(t, c); },
      ordenarCronologico: ordenarCronologico,
      envios: function(){ return {enviando: ctx.enviando, ultimo: ultimoTexto, repeMs: REPE_MS}; },
      cargarComentarios: cargarComentarios,
      cargar: function(coms){
    ctx.msgsCom = []; ctx.vistos = {};
    coms.forEach(function(c){ agregar(c, false); });
    mezclar(); render();
    return ctx.msgs.map(function(m){ return {id: m.id, tema: m.tema, texto: m.texto}; });
  },
      cargarChat: cargarChat,
      cargarChatTema: cargarChatTema,
      recibirChat: recibirChat,
      temasACargar: temasACargar,
      archivoChat: archivoChat,
      mezclar: mezclar,
      claveMsg: claveMsg,
      dirChat: dirChat,
      pedazosFaltan: pedazosFaltan,
      juntarPedazos: juntarPedazos,
      chatPed: function(t){ return chatPed[normTema(t)] || null; },
      chatPendiente: chatPendiente,
      mezclarSiFalta: mezclarSiFalta,
      chatFallas: function(){ return Object.keys(chatFalla); },
      chatIndex: function(){ return chatIndex; },
      chatIndexPoner: function(idx){ chatIndex = idx || {}; pintarTabs(); return chatIndex; },
      registroSalidas: function(){ return JSON.parse(JSON.stringify(regSalidas)); },
      registroBorrar: function(){ regSalidas = []; regTabVista = null; try{ localStorage.removeItem(REG_SAL_LS); }catch(x){} },
      perf: function(){ var o = {}; Object.keys(perf).forEach(function(k){ o[k] = perf[k]; });
                    o.enLista = lista ? lista.querySelectorAll(".msg[data-clave]").length : -1;
                    o.cache = Object.keys(nodoCache).length; return o; },
      hidratarAhora: hidratarAhora,
      sincronizarLista: sincronizarLista,
      claveNodo: claveNodo,
      firmaMsg: firmaMsg,
      leerMeta: leerMeta,
      modeloCorto: modeloCorto,
      sinDobles: sinDobles,
      claveEstado: claveEstado,
      vueloIniciar: vueloIniciar,
      vueloTerminar: vueloTerminar,
      recibirEstado: recibirEstado,
      vueloHidratar: vueloHidratarSiFalta,
      vueloExpirarSiCorresponde: vueloExpirarSiCorresponde,
      vueloDe: vueloDe,
      vueloTramos: vueloTramos,
      vueloMirar: vueloMirar,
      vueloActividad: vueloActividad,
      vueloTurnDone: vueloTurnDone,
      vueloServidorReiniciado: vueloServidorReiniciado,
      vueloRef: vueloRef,
      vueloInfo: vueloInfo,
      vuelosActivos: vuelosActivos,
      msgDeVuelo: msgDeVuelo,
      preservarVueloVivo: preservarVueloVivo,
      conservarFuera: conservarFuera,
      mezclarFilasDia: mezclarFilasDia,
      cvRepasar: cvRepasar,
      vueloOcultarActivo: vueloOcultarActivo,
      coincideAccionVuelo: coincideAccionVuelo,
      vuelo: function(t){
    var v = (t !== undefined && t !== null) ? vueloDe(t) : (vueloDe(temaActivo()) || vuelo);
    return v ? {clave: v.clave, tema: v.tema, palabra: v.palabra, paso: v.paso || null, eta: v.eta, fin: v.fin, giro: v.giro} : null;
  },
      tramosSinFinal: tramosSinFinal,
      normTramo: normTramo,
      tramoDuplicaCuerpo: tramoDuplicaCuerpo,
      limpiarOpcionesDeTramoWeb: limpiarOpcionesDeTramoWeb,
      preservarStreamInmutableWeb: preservarStreamInmutableWeb
      }
    };
    Object.defineProperties(_mod, {
      CERCA: { get: function(){ return CERCA; }, set: function(v){ CERCA = v; }, enumerable: true },
      CHAT_CLEAR_LS: { get: function(){ return CHAT_CLEAR_LS; }, set: function(v){ CHAT_CLEAR_LS = v; }, enumerable: true },
      VUELO_MAX_MS: { get: function(){ return VUELO_MAX_MS; }, set: function(v){ VUELO_MAX_MS = v; }, enumerable: true },
      _renderCompletoProximo: { get: function(){ return _renderCompletoProximo; }, set: function(v){ _renderCompletoProximo = v; }, enumerable: true },
      asentarHasta: { get: function(){ return asentarHasta; }, set: function(v){ asentarHasta = v; }, enumerable: true },
      asentarPendiente: { get: function(){ return asentarPendiente; }, set: function(v){ asentarPendiente = v; }, enumerable: true },
      chatClearMap: { get: function(){ return chatClearMap; }, set: function(v){ chatClearMap = v; }, enumerable: true },
      chatIndex: { get: function(){ return chatIndex; }, set: function(v){ chatIndex = v; }, enumerable: true },
      chatReqSeq: { get: function(){ return chatReqSeq; }, set: function(v){ chatReqSeq = v; }, enumerable: true },
      chatSello: { get: function(){ return chatSello; }, set: function(v){ chatSello = v; }, enumerable: true },
      chatTabUltFetch: { get: function(){ return chatTabUltFetch; }, set: function(v){ chatTabUltFetch = v; }, enumerable: true },
      chatUlt: { get: function(){ return chatUlt; }, set: function(v){ chatUlt = v; }, enumerable: true },
      etagChat: { get: function(){ return etagChat; }, set: function(v){ etagChat = v; }, enumerable: true },
      etagEstado: { get: function(){ return etagEstado; }, set: function(v){ etagEstado = v; }, enumerable: true },
      nodoCache: { get: function(){ return nodoCache; }, set: function(v){ nodoCache = v; }, enumerable: true },
      rastroM: { get: function(){ return rastroM; }, set: function(v){ rastroM = v; }, enumerable: true },
      rastroT: { get: function(){ return rastroT; }, set: function(v){ rastroT = v; }, enumerable: true },
      red: { get: function(){ return red; }, set: function(v){ red = v; }, enumerable: true },
      vuelo: { get: function(){ return vuelo; }, set: function(v){ vuelo = v; }, enumerable: true },
      vuelos: { get: function(){ return vuelos; }, set: function(v){ vuelos = v; }, enumerable: true },
      vuelosHidratando: { get: function(){ return vuelosHidratando; }, set: function(v){ vuelosHidratando = v; }, enumerable: true },
      vuelosHidratandoProm: { get: function(){ return vuelosHidratandoProm; }, set: function(v){ vuelosHidratandoProm = v; }, enumerable: true }
    });
    return _mod;
  }

  root.FlosChat = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
