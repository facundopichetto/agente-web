// Fachada del chat: reparto por tema, mezcla/dedup, envio, salida offline y comandos `/` (Ola 1.5b, orden 7443).
// Delega render DOM a `chat_render.js`, sync/historial/red a `chat_sync.js` y vuelos/stream a `chat_vuelo.js`.
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosChat y mantiene intacta su interfaz publica y `window.__agente`.
(function (root) {
  "use strict";

  function crear(ctx) {
    var $ = ctx.$, AUTO = ctx.AUTO, QUIEN_F = ctx.QUIEN_F, REPO = ctx.REPO, RE_CRUDO = ctx.RE_CRUDO, RE_TEMA = ctx.RE_TEMA;
    var clonesMod = ctx.clonesMod, lista = ctx.lista, perf = ctx.perf, salida = ctx.salida, txt = ctx.txt;
    var _slugsCompatiblesCaja = ctx._slugsCompatiblesCaja, abrirTab = ctx.abrirTab, alternarTema = ctx.alternarTema;
    var api = ctx.api, aplicarTema = ctx.aplicarTema, baseTema = ctx.baseTema, borrarBorrador = ctx.borrarBorrador;
    var chipRecorte = ctx.chipRecorte, clasificar = ctx.clasificar, clonTicket = ctx.clonTicket, colaReanudar = ctx.colaReanudar;
    var deEstaTab = ctx.deEstaTab, dispDe = ctx.dispDe, enviadoValido = ctx.enviadoValido, esClon = ctx.esClon;
    var esMensajeCaja = ctx.esMensajeCaja, esTema = ctx.esTema, esc = ctx.esc, esperaApagar = ctx.esperaApagar;
    var fecha = ctx.fecha, fmtTiempo = ctx.fmtTiempo, guardarBorrador = ctx.guardarBorrador, guardarCache = ctx.guardarCache;
    var hashTexto = ctx.hashTexto, horaLlegada = ctx.horaLlegada, mandarAdjunto = ctx.mandarAdjunto, marcaDesde = ctx.marcaDesde;
    var marcaEnviado = ctx.marcaEnviado, modalMolde = ctx.modalMolde, modoDe = ctx.modoDe, normTema = ctx.normTema;
    var ordenCajaMsg = ctx.ordenCajaMsg, padreTema = ctx.padreTema, ponerCaja = ctx.ponerCaja, publicarTabs = ctx.publicarTabs;
    var render = ctx.render, reprogramar = ctx.reprogramar, sacarDesde = ctx.sacarDesde, sacarEnviado = ctx.sacarEnviado;
    var slugCajaOrden = ctx.slugCajaOrden, subioAManoSoltar = ctx.subioAManoSoltar, temaActivo = ctx.temaActivo;
    var ticketDeTema = ctx.ticketDeTema, ticketNorm = ctx.ticketNorm;

    // Puente interno entre `chat.js`, `chat_render.js`, `chat_sync.js` y `chat_vuelo.js`
    var ch = {
      render: null,
      sync: null,
      vuelo: null,
      esCierreTarea: function(t){ return esCierreTarea(t); },
      temaCierreTarea: function(m, l){ return temaCierreTarea(m, l); },
      leerMeta: function(c){ return leerMeta(c); },
      modeloCorto: function(s){ return modeloCorto(s); },
      normTextoDedup: function(t, cl){ return normTextoDedup(t, cl); },
      filaId: function(f, t){ return filaId(f, t); },
      esEstadoTransitorio: function(m){ return esEstadoTransitorio(m); },
      mezclar: function(){ return mezclar(); },
      mandar: function(t, tm, cr, ts){ return mandar(t, tm, cr, ts); },
      sinRed: function(){ return sinRed(); },
      errRed: function(e){ return errRed(e); }
    };
    var R = ch.render = root.FlosChatRender.crear(ctx, ch);
    var S = ch.sync = root.FlosChatSync.crear(ctx, ch);
    var V = ch.vuelo = root.FlosChatVuelo.crear(ctx, ch);

// ---------- reparto de temas, cierres de tarea, mezcla y dedup ----------
var RE_CIERRE_1 = /^(?:listo|fall[oó]\s*\(rc=-?\d+\))\s*\(([^\n]+)\)\s*:\s*(?:\n|$)([\s\S]*)$/i;
var RE_CIERRE_2 = /^termin[oó]\s+`([^`\n]+)`\s*\(([^\n]+)\)(?:\s*·\s*sin verificar[^\n:]*)?\s*:\s*(?:\n|$)([\s\S]*)$/i;
var RE_CIERRE_3 = /^fall[oó]\s*\(rc=-?\d+\)\s+`([^`\n]+)`\s*\(([^\n]+)\)\s*:\s*(?:\n|$)([\s\S]*)$/i;
var RE_CIERRE_4 = /^`([^`\n]+)`\s+(?:corri[oó]\s+pero\s+no\s+cierra|espera\s+a\s+[^\n(]+)\s*\(([^\n]+)\)[^\n:]*:\s*(?:\n|$)([\s\S]*)$/i;
function partesCierreTarea(texto){
  var s = String(texto || "").trim();
  if(!s) return null;
  var c0 = s.charCodeAt(0), m;
  if(c0 === 108 || c0 === 76){
    m = RE_CIERRE_1.exec(s);
    return m ? {slug: null, etiqueta: m[1], cuerpo: m[2] || ""} : null;
  }
  if(c0 === 116 || c0 === 84){
    m = RE_CIERRE_2.exec(s);
    return m ? {slug: m[1].trim().toLowerCase(), etiqueta: m[2], cuerpo: m[3] || ""} : null;
  }
  if(c0 === 102 || c0 === 70){
    m = RE_CIERRE_1.exec(s);
    if(m) return {slug: null, etiqueta: m[1], cuerpo: m[2] || ""};
    m = RE_CIERRE_3.exec(s);
    return m ? {slug: m[1].trim().toLowerCase(), etiqueta: m[2], cuerpo: m[3] || ""} : null;
  }
  if(c0 === 96){
    m = RE_CIERRE_4.exec(s);
    return m ? {slug: m[1].trim().toLowerCase(), etiqueta: m[2], cuerpo: m[3] || ""} : null;
  }
  return null;
}
function esCierreTarea(texto){
  return !!partesCierreTarea(texto);
}
var RE_TICKET_TXT = /\b(cx|mvp)[ -]?(\d{2,6})\b/gi;
var RE_RUTA_CUERPO = /(?:^|[\s`'"(])(?:\/home\/agente\/\.claudio\/)?(personal|juegos|tinder|fuzzer|plata|server|podcast|flabs|mesa|flaudio|board|modelos|awtomic)\/[\w.\/-]+/gi;
var RE_TAG_AGENTE = /^\s*\[([\w\/#-]+)\]\s*/;
var RE_ESPACIOS = /\s+/g;
var RE_DIACRITICOS = /[\u0300-\u036f]/g;
var RE_TAG_BRACKET_CIERRE = /\[(?:modelo|toca|contexto|pestana|hilo)[^\]]*\]/g;
var RE_CAJA_TOCO_CIERRE = /\[facundo toco la caja[^\]]*\]/g;
var RE_PALABRAS_CIERRE = /[a-z0-9]{2,}/g;
var RE_PEDISTE_CIERRE = /(?:^|\n)\s*(?:[-*]\s*)?\*{0,2}pediste\*{0,2}\s*:\s*([^\n]+)/i;
var RE_CTA_AWTOMIC = /\bcuenta\s+awtomic\b/i;
var RE_PESTANA_TXT = /\[pestana\s+([\w\/#-]+)\]/i;
var RE_CLON_PREF = /^[a-z]\//;
var RE_NO_ALNUM = /[^a-z0-9]/g;
var RE_ORDEN_PREF = /^\s*orden\s*:\s*([\s\S]+)$/i;
var RE_PESTANA_INI = /^\[pestana\s+[\w\/#-]+\]/i;
var RE_TAB_TICKET = /<!--tab-ticket:/i;
var RE_ERR_RED = /failed to fetch|networkerror|load failed|network/i;
var RE_LLAVES = /^\{+|\}+$/g;
var RE_GUION = /-/g;
var RE_NUBE = /nube/i;
var RE_MOD_SEP = /[\/:\s]/;
var MOD_CORTOS = ["fable", "opus", "sonnet", "haiku"];
function ticketsEnTexto(s){
  var out = [], vistosT = {}, m;
  RE_TICKET_TXT.lastIndex = 0;
  var txtS = String(s || "");
  while((m = RE_TICKET_TXT.exec(txtS)) !== null){
    var tk = (m[1] + m[2]).toLowerCase();
    if(!vistosT[tk]){ vistosT[tk] = 1; out.push(tk); }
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
  try{ r = r.normalize("NFD").replace(RE_DIACRITICOS, ""); }catch(x){}
  return r;
}
function palabrasCierre(s){
  var lim = normAcentosCierre(s)
    .replace(RE_TAG_BRACKET_CIERRE, " ")
    .replace(RE_CAJA_TOCO_CIERRE, " ");
  var ws = lim.match(RE_PALABRAS_CIERRE) || [], out = [], vistosW = {};
  for(var i = 0; i < ws.length; i++){
    var w = ws[i];
    if(STOP_CIERRE[w] || vistosW[w]) continue;
    if(w.length < 4 && !CORTAS_CIERRE[w]) continue;
    vistosW[w] = 1;
    out.push(w);
  }
  return out;
}
function _prepCuerpoCierre(cuerpo){
  var cNorm = normAcentosCierre(cuerpo);
  if(!cNorm) return null;
  var mPed = RE_PEDISTE_CIERRE.exec(cuerpo || "");
  return {cNorm: cNorm, pedNorm: mPed ? normAcentosCierre(mPed[1]) : ""};
}
function puntajeCierreOrden(candSlug, candTexto, cuerpo, prep){
  var p = prep !== undefined ? prep : _prepCuerpoCierre(cuerpo);
  if(!p || !p.cNorm) return 0;
  var cNorm = p.cNorm, pedNorm = p.pedNorm;
  var sNorm = normAcentosCierre(candSlug || "").replace(RE_LLAVES, "").trim();
  if(sNorm.length >= 4 && cNorm.indexOf(sNorm) >= 0) return 100;
  var wCand = palabrasCierre((sNorm ? sNorm.replace(RE_GUION, " ") + " " : "") + (candTexto || ""));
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
    var partesS = sNorm.split("-"), validasS = 0, hitsSlug = 0;
    for(var j = 0; j < partesS.length; j++){
      var ps = partesS[j];
      if(ps.length < 3 && !CORTAS_CIERRE[ps]) continue;
      validasS++;
      var rPs = ps.length >= 7 ? ps.slice(0, 6) : ps;
      if(cNorm.indexOf(ps) >= 0 || (rPs.length >= 6 && cNorm.indexOf(rPs) >= 0)) hitsSlug++;
    }
    if(validasS >= 2 && hitsSlug >= 2) pts += 3;
  }
  return (hits >= 2 && pts >= 4) ? pts : 0;
}
function temaRutaEnCuerpo(cuerpo){
  var s = String(cuerpo || ""), m;
  RE_RUTA_CUERPO.lastIndex = 0;
  while((m = RE_RUTA_CUERPO.exec(s)) !== null){
    var t = normTema(m[1]);
    if(t && esTema(t)) return t;
  }
  return null;
}
function _armarUniversoCierre(baseLista){
  var vistosSet = typeof Set !== "undefined" ? new Set() : null, vistosU = [], universo = [];
  function sumarListaU(arr){
    if(!Array.isArray(arr)) return;
    for(var k = 0; k < arr.length; k++){
      var item = arr[k];
      if(!item) continue;
      if(vistosSet){
        if(!vistosSet.has(item)){ vistosSet.add(item); universo.push(item); }
      } else if(vistosU.indexOf(item) < 0){
        vistosU.push(item); universo.push(item);
      }
    }
  }
  sumarListaU(baseLista);
  sumarListaU(ctx.msgs);
  sumarListaU(ctx.msgsCom);
  if(typeof ctx.msgsHist !== "undefined" && ctx.msgsHist){
    Object.keys(ctx.msgsHist).forEach(function(tk){ sumarListaU(ctx.msgsHist[tk]); });
  }
  return universo;
}
function temaCierreTarea(m, listaMsgs, _univ, _pc){
  if(!m) return "flos";
  if(m.explicito && m.tema && esTema(m.tema)) return normTema(m.tema);
  if(m.tag && esTema(m.tag)) return normTema(m.tag);
  var pc = _pc !== undefined ? _pc : partesCierreTarea(m.texto);
  if(!pc) return "flos";
  var slug = pc.slug, cuerpo = String(pc.cuerpo || ""), cuerpoBajo = cuerpo.toLowerCase(), etq = String(pc.etiqueta || "");
  var prepCuerpo = !slug ? _prepCuerpoCierre(cuerpo) : null;
  var tickets = ticketsEnTexto((slug || "") + " " + cuerpo);
  var ctaTema = RE_CTA_AWTOMIC.test(etq) ? "awtomic" : null;
  var rutaTema = temaRutaEnCuerpo(cuerpo);
  var cuerpoTema = rutaTema || clasificar(cuerpo).tema;
  var universo = _univ || _armarUniversoCierre((listaMsgs && listaMsgs.length) ? listaMsgs : null);
  var tsM = fecha(m.iso) || Infinity;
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
      if(!slug && oc.slug && cuerpoBajo.indexOf(oc.slug) >= 0) return tOrig;
      if(tickets.length && !candPorTicket){
        var tksOc = ticketsEnTexto((oc.slug || "") + " " + (oc.linea || "") + " " + (x.texto || ""));
        for(var ti = 0; ti < tickets.length; ti++){
          if(tksOc.indexOf(tickets[ti]) >= 0){ candPorTicket = tOrig; break; }
        }
      }
      if(!slug){
        var ptsYo = puntajeCierreOrden(oc.slug, oc.texto || x.texto, cuerpo, prepCuerpo);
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
        if(!slug){
          for(var sIdx = 0; sIdx < opSlugs.length; sIdx++){
            if(opSlugs[sIdx] && opSlugs[sIdx].length >= 4 && cuerpoBajo.indexOf(opSlugs[sIdx]) >= 0) return tAg;
          }
        }
        if(tickets.length && !candPorTicket){
          var tksOp = ticketsEnTexto(opSlug + " " + opTxt);
          for(var tki = 0; tki < tickets.length; tki++){
            if(tksOp.indexOf(tickets[tki]) >= 0){ candPorTicket = tAg; break; }
          }
        }
        if(!slug){
          var ptsOp = puntajeCierreOrden(opSlug, opTxt, cuerpo, prepCuerpo);
          if(ptsOp > mejorTextoPts){ mejorTextoPts = ptsOp; mejorTextoTema = tAg; }
        }
      }
    }
  }
  if(candPorTicket) return candPorTicket;
  var ag = (typeof ctx.widDatos !== "undefined" && ctx.widDatos && ctx.widDatos.agent) ? ctx.widDatos.agent : null;
  var temaAgente = null;
  if(ag){
    var bolsas = [ag.tabla, ag.corriendo, ag.hechas, ag.ultimas, ag.programadas];
    for(var bi = 0; bi < bolsas.length; bi++){
      var filas = bolsas[bi];
      if(!filas || !filas.length) continue;
      for(var fi = 0; fi < filas.length; fi++){
        var f = filas[fi];
        if(!f) continue;
        var fSlug = String(f.slug || f.nombre || "").trim().toLowerCase();
        var fTxt = String(f.completo || f.texto || "");
        var mpF = RE_PESTANA_TXT.exec(fTxt);
        var fDest = (mpF && esTema(mpF[1])) ? normTema(mpF[1]) : ((f.pestana && esTema(f.pestana)) ? normTema(f.pestana) : ((f.tema && esTema(f.tema)) ? normTema(f.tema) : null));
        var coincide = false;
        if(slug && fSlug && (fSlug === slug || fSlug.indexOf(slug) === 0 || slug.indexOf(fSlug) === 0)) coincide = true;
        else if(slug && fTxt.toLowerCase().indexOf("{" + slug) >= 0) coincide = true;
        else if(!slug && fSlug && fSlug.length >= 4 && cuerpoBajo.indexOf(fSlug) >= 0) coincide = true;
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
          var ptsF = puntajeCierreOrden(fSlug, fTxt, cuerpo, prepCuerpo);
          if(ptsF > mejorTextoPts){ mejorTextoPts = ptsF; mejorTextoTema = fDest; }
        }
      }
    }
  }
  if(temaAgente && (slug || tickets.length)) return temaAgente;
  if(!slug && mejorTextoTema && mejorTextoPts >= 4) return mejorTextoTema;
  if(tickets.length){
    var candidatosClon = [], vistosClon = {};
    function sumarClonCand(k){ if(k && !vistosClon[k]){ vistosClon[k] = 1; candidatosClon.push(k); } }
    (ctx.tabs || []).forEach(sumarClonCand);
    Object.keys(ctx.msgsHist || {}).forEach(sumarClonCand);
    if(typeof ctx.CLON_INFO !== "undefined" && ctx.CLON_INFO) Object.keys(ctx.CLON_INFO).forEach(sumarClonCand);
    if(typeof ctx.CLON_VIS !== "undefined" && ctx.CLON_VIS) Object.keys(ctx.CLON_VIS).forEach(sumarClonCand);
    if(typeof ctx.CLONES !== "undefined" && Array.isArray(ctx.CLONES)) ctx.CLONES.forEach(sumarClonCand);
    for(var ci = 0; ci < candidatosClon.length; ci++){
      var ct = candidatosClon[ci];
      if(!esClon(ct)) continue;
      if(ctaTema && baseTema(ct) !== ctaTema) continue;
      var infoClon = (typeof ctx.CLON_INFO !== "undefined" && ctx.CLON_INFO && ctx.CLON_INFO[ct]) ? ctx.CLON_INFO[ct] : null;
      var tkClon = ((typeof ticketDeTema === "function") ? ticketDeTema(ct) : null)
                   || (infoClon && (infoClon.nombre || infoClon.ticket)) || "";
      var visRaw = (typeof ctx.CLON_VIS !== "undefined" && ctx.CLON_VIS && ctx.CLON_VIS[ct]) ? String(ctx.CLON_VIS[ct]) : "";
      var visClon = visRaw ? visRaw.toLowerCase().replace(RE_CLON_PREF, "").replace(RE_NO_ALNUM, "") : null;
      var tksClon = ticketsEnTexto(String(tkClon) + " " + visRaw);
      for(var tkIdx = 0; tkIdx < tickets.length; tkIdx++){
        var tkNorm = tickets[tkIdx];
        if(tksClon.indexOf(tkNorm) >= 0
           || (tkClon && String(tkClon).toLowerCase().replace(RE_NO_ALNUM, "") === tkNorm)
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
var RE_GH_MD_DEDUP = /\[[^\]\n]*\]\(\s*<?(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)(\/[^)\s>]*)?\s*>?\)/gi;
var RE_GH_URL_DEDUP = /`?(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)(\/[^\s)\]"'>`]*)?`?/gi;
var RE_GH_CORTO_DEDUP = /`?\b([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)#(\d+)`?/g;
var RE_GH_NUM_DEDUP = /^\/(pull|pulls|issues|issue)\/(\d+)/i;
var RE_GH_BT2_DEDUP = /`{2,}([A-Za-z0-9._-]+(?: (?:pr|issue) \d+)?)`{2,}/gi;
var RE_IMG_MD_DEDUP = /!\[([^\]\n]*)\]\(([^)\n]+)\)/g;
var RE_IMG_HASH_PREF = /^[0-9a-f]{8,16}-/i;
var RE_FILE_IMG_DEDUP = /file:(?:\/\/\/[^\s)\]]*\/tmp\/)?img\//gi;
function _ghTextoCanon(repo, cola){
  var c = cola || "";
  var m = RE_GH_NUM_DEDUP.exec(c);
  if(m){
    var cl = m[1].toLowerCase().indexOf("pull") === 0 ? "pr" : "issue";
    return "`" + repo + " " + cl + " " + m[2] + "`";
  }
  var resto = c.replace(/^\/+|\/+$/g, "").replace(/\//g, " ").replace(/  +/g, " ");
  return resto ? ("`" + repo + " " + resto + "`") : ("`" + repo + "`");
}
function normTextoDedup(texto, clase){
  var s = String(texto || "");
  if(clase === "yo" && typeof RE_TEMA !== "undefined"){
    var mp = RE_TEMA.exec(s);
    if(mp && typeof esTema === "function" && esTema(mp[1])) s = s.slice(mp[0].length);
  } else if(clase === "agente"){
    var mt = RE_TAG_AGENTE.exec(s);
    if(mt && typeof esTema === "function" && esTema(mt[1])) s = s.slice(mt[0].length);
  }
  if(/github\.com\//i.test(s) || /\/\S+#\d/.test(s)){
    s = s.replace(RE_GH_MD_DEDUP, function(_m0, _org, repo, cola){ return _ghTextoCanon(repo, cola); });
    s = s.replace(RE_GH_URL_DEDUP, function(_m0, _org, repo, cola){ return _ghTextoCanon(repo, cola); });
    s = s.replace(RE_GH_CORTO_DEDUP, function(_m0, _org, repo, num){ return "`" + repo + " pr " + num + "`"; });
  }
  if(s.indexOf("``") >= 0){
    s = s.replace(RE_GH_BT2_DEDUP, "`$1`");
  }
  if(s.indexOf("![") >= 0){
    s = s.replace(RE_IMG_MD_DEDUP, function(_m0, alt, rutaI){
      var p = String(rutaI || "").trim();
      var base = p.split("/").pop().replace(RE_IMG_HASH_PREF, "");
      return "![" + alt + "](img:" + base + ")";
    });
  }
  if(/file:/i.test(s)){
    s = s.replace(RE_FILE_IMG_DEDUP, "file:img/");
  }
  return s.replace(RE_ESPACIOS, " ").trim().toLowerCase();
}
function claveCierreMsg(m){
  if(!m || m.clase !== "agente") return null;
  var pc = partesCierreTarea(m.texto);
  if(!pc) return null;
  var c = normTextoDedup(pc.cuerpo || "", "").slice(0, 120);
  return c ? ("cierre|" + c) : null;
}
function temaDe(m, prev, prevF, getUniv, pcCierre){
  if(m.explicito) return m.tema;
  if(m.tag) return m.tag;
  if(m.clase === "agente"){
    var pc = pcCierre !== undefined ? pcCierre : partesCierreTarea(m.texto);
    if(pc) return temaCierreTarea(m, ctx.msgs, getUniv ? getUniv() : null, pc);
    return prevF || prev || "flos";
  }
  var oc = ordenCajaMsg(m.texto);
  if(oc && oc.tema) return oc.tema;
  var c = clasificar(m.texto);
  return c.tema || prevF || prev || "flos";
}
function recalcularTemas(){
  var prev = null, prevF = null, univCache = null;
  function getUniv(){
    if(!univCache) univCache = _armarUniversoCierre(ctx.msgs);
    return univCache;
  }
  ctx.msgs.forEach(function(m){
    var pcCierre = m.clase === "agente" ? partesCierreTarea(m.texto) : null;
    m.tema = temaDe(m, prev, prevF, getUniv, pcCierre);
    if(!pcCierre){
      prev = m.tema;
    }
    if(m.clase === "yo"){
      var oc = ordenCajaMsg(m.texto);
      if(!(oc && oc.tipo === "frenar")) prevF = m.tema;
    }
  });
}
function claveMsg(m){
  var s = String((m && m.texto) || "");
  if(m && m.clase === "yo" && typeof RE_TEMA !== "undefined"){
    var mp = RE_TEMA.exec(s);
    if(mp && typeof esTema === "function" && esTema(mp[1])) s = s.slice(mp[0].length);
  } else if(m && m.clase === "agente"){
    var mt = RE_TAG_AGENTE.exec(s);
    if(mt && typeof esTema === "function" && esTema(mt[1])) s = s.slice(mt[0].length);
  }
  s = s.replace(RE_ESPACIOS, " ").trim().toLowerCase();
  var cuerpo = s.length <= 120 ? s : (s.slice(0, 120) + "|" + hashTexto(s));
  return (m ? m.clase : "") + "|" + cuerpo;
}
function claveMsgCanon(m){
  var s = normTextoDedup(m && m.texto, m && m.clase);
  var cuerpo = s.length <= 120 ? s : (s.slice(0, 120) + "|" + hashTexto(s));
  return (m ? m.clase : "") + "|" + cuerpo;
}
var CERCA = 1800000;
var CERCA_YO = 120000;
function mezclarOrdenadas(listas){
  var nL = listas.length;
  if(!nL) return [];
  if(nL === 1) return listas[0].slice();
  var idx = new Array(nL), cabezas = new Array(nL), out = [];
  for(var k0 = 0; k0 < nL; k0++){
    idx[k0] = 0;
    cabezas[k0] = listas[k0].length ? fecha(listas[k0][0].iso) : 0;
  }
  for(;;){
    var mejor = -1, mejorT = 0;
    for(var k = 0; k < nL; k++){
      if(idx[k] >= listas[k].length) continue;
      var t = cabezas[k];
      if(mejor < 0 || t < mejorT){ mejor = k; mejorT = t; }
    }
    if(mejor < 0) return out;
    var lm = listas[mejor], pos = idx[mejor]++;
    out.push(lm[pos]);
    if(idx[mejor] < lm.length) cabezas[mejor] = fecha(lm[idx[mejor]].iso);
  }
}
function _estaOrdenadoCrono(l){
  var prevT = 0;
  for(var i = 0; i < l.length; i++){
    var t = fecha(l[i] && l[i].iso);
    if(t && prevT && t < prevT) return false;
    if(t) prevT = t;
  }
  return true;
}
function _sortCrono(l){
  var ix = l.map(function(m, i){ return [fecha(m && m.iso), i, m]; });
  ix.sort(function(a, b){
    if(a[0] && b[0] && a[0] !== b[0]) return a[0] - b[0];
    return a[1] - b[1];
  });
  return ix.map(function(x){ return x[2]; });
}
function ordenarCronologico(l){
  if(!Array.isArray(l) || l.length < 2) return Array.isArray(l) ? l.slice() : [];
  return _estaOrdenadoCrono(l) ? l.slice() : _sortCrono(l);
}
function conLlegadas(l, ordenar){
  var nuevo = false, ultQ = 0;
  l.forEach(function(m){
    if(!m) return;
    if(m.clase === "yo"){ ultQ = fecha(m.iso); return; }
    if(horaLlegada(m)) nuevo = true;
    if(ordenar && m.srv && !(m.tarea || esCierreTarea(m.texto))){
      var refQ = m.ts_envio ? fecha(m.ts_envio) : ultQ;
      if(refQ && fecha(m.iso) < refQ) m.iso = new Date(refQ).toISOString();
    }
  });
  if(!ordenar || l.length < 2 || _estaOrdenadoCrono(l)) return nuevo;
  var ord = _sortCrono(l);
  for(var i = 0; i < ord.length; i++) l[i] = ord[i];
  return nuevo;
}
var TRANSITORIOS = /^(subiendo (la foto|el audio|la imagen)|grabando|mandando|enviando|procesando|copiado(?=:)|no pude copiar)\b/i;
function esEstadoTransitorio(m){
  return !!m && (m.clase === "sistema" || m.quien === "web") && TRANSITORIOS.test(String(m.texto || "").trim());
}
function logDe(t){
  return normTema(t || "");
}
function filaId(f, t){
  return "f:" + (f.ts || "") + "|" + hashTexto(String(f.pregunta || "") + "\n" + String(f.respuesta || "")) +
         (t ? "@" + logDe(t) : "");
}
function duenosFila(histKeys){
  var dueno = {}, rango = {}, keys = histKeys || Object.keys(ctx.msgsHist).sort();
  for(var ki = 0; ki < keys.length; ki++){
    var t = keys[ki], arr = ctx.msgsHist[t];
    if(!arr) continue;
    var padreEsT = padreTema(t) === t;
    for(var mi = 0; mi < arr.length; mi++){
      var m = arr[mi];
      if(!m.fila) continue;
      var r = m.filaTema === t ? 2 : (padreEsT ? 1 : 0);
      if(!dueno[m.fila] || r > rango[m.fila]){ dueno[m.fila] = m; rango[m.fila] = r; }
    }
  }
  return dueno;
}
function mezclar(){
  var porClave = {}, porClaveCanon = {}, porRid = {}, porEnvio = {}, listas = [], lleNuevas = false, histReales = [];
  var histKeys = Object.keys(ctx.msgsHist).sort();
  for(var hk = 0; hk < histKeys.length; hk++){
    if(conLlegadas(ctx.msgsHist[histKeys[hk]] || [], true)) lleNuevas = true;
  }
  if(conLlegadas(ctx.msgsCom, false)) lleNuevas = true;
  if(lleNuevas){ guardarCache(); publicarTabs(); }
  var dueno = duenosFila(histKeys);
  for(var hki = 0; hki < histKeys.length; hki++){
    var t = histKeys[hki], raw = ctx.msgsHist[t] || [], cae = false;
    for(var ri = 0; ri < raw.length; ri++){
      if(raw[ri].fila && dueno[raw[ri].fila] !== raw[ri]){ cae = true; break; }
    }
    var l = cae ? raw.filter(function(m){ return !m.fila || dueno[m.fila] === m; }) : raw;
    if(l.length) listas.push(l);
    for(var li = 0; li < l.length; li++){
      var m = l[li];
      histReales.push(m);
      var tsEnvH = m.ts_envio ? fecha(m.ts_envio) : 0;
      var item = {ts: fecha(m.iso), tsEnv: tsEnvH, tema: normTema(m.tag || m.tema || t || ""), ts_resp: m.ts_resp || 0, usado: false, msg: m};
      if(m.clase === "agente" && m.rid){
        (porRid[m.rid] = porRid[m.rid] || []).push(item);
      }
      var k = claveMsg(m);
      (porClave[k] = porClave[k] || []).push(item);
      var kCanon = claveMsgCanon(m);
      (porClaveCanon[kCanon] = porClaveCanon[kCanon] || []).push(item);
      if(m.clase === "agente" && tsEnvH > 0 && !m.tarea && !m.vueloProvisional && !esCierreTarea(m.texto)){
        var secH = Math.round(tsEnvH / 1000);
        (porEnvio[secH] = porEnvio[secH] || []).push(item);
      }
      var kc = claveCierreMsg(m);
      if(kc) (porClave[kc] = porClave[kc] || []).push({ts: item.ts, tema: item.tema, ts_resp: 0, cierre: true, usado: false, msg: m});
    }
  }
  function temaCompatibleDedup(hTema, mTema){
    if(!mTema || mTema === AUTO || !hTema || hTema === AUTO) return true;
    return deEstaTab(hTema, mTema) || deEstaTab(mTema, hTema);
  }
  function esDerivStub(msgObj){
    if(!msgObj || msgObj.clase !== "agente") return false;
    if(msgObj.derivado_a) return true;
    return !!(R && R.RE_DERIVADO_WEB && R.RE_DERIVADO_WEB.test(String(msgObj.texto || "")));
  }
  function consumirDupRid(m){
    if(!m || m.clase !== "agente" || !m.rid) return false;
    var cands = porRid[m.rid];
    if(!cands || !cands.length) return false;
    var mTema = normTema(m.tag || m.tema || "");
    for(var i = 0; i < cands.length; i++){
      var c = cands[i], h = c.msg;
      if(c.usado || !h || !String(h.texto || "").trim()) continue;
      if(!temaCompatibleDedup(c.tema, mTema)) continue;
      c.usado = true;
      return true;
    }
    return false;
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
  function consumirDupEnvio(m, ts){
    if(!m || m.clase !== "agente" || !m.ts_envio || m.tarea || m.vueloProvisional || esCierreTarea(m.texto)) return false;
    var tsEnvM = fecha(m.ts_envio);
    if(!tsEnvM) return false;
    var sec = Math.round(tsEnvM / 1000);
    var mTema = normTema(m.tag || m.tema || "");
    var mCanon = normTextoDedup(m.texto, "agente");
    if(!mCanon) return false;
    var mDeriv = esDerivStub(m);
    var mejor = null, mejorDist = Infinity;
    for(var off = -2; off <= 2; off++){
      var cands = porEnvio[sec + off];
      if(!cands) continue;
      for(var i = 0; i < cands.length; i++){
        var c = cands[i], h = c.msg;
        if(c.usado || !h || h.clase !== "agente" || h.tarea || h.vueloProvisional || esCierreTarea(h.texto)) continue;
        if(!temaCompatibleDedup(c.tema, mTema)) continue;
        if(m.nodo && h.nodo && m.nodo !== h.nodo) continue;
        if(mDeriv !== esDerivStub(h)) continue;
        if(Math.abs(c.tsEnv - tsEnvM) > 2000) continue;
        var hCanon = c.canon || (c.canon = normTextoDedup(h.texto, "agente"));
        if(!hCanon) continue;
        var coincide = false;
        if(mCanon.length >= 50000 && hCanon.length >= mCanon.length &&
           hCanon.indexOf(mCanon.slice(0, mCanon.length - 120)) === 0){
          coincide = true;
        } else if(mCanon.length >= 80 && hCanon.length >= 80 && mCanon.slice(0, 80) === hCanon.slice(0, 80)){
          var esDiffCajaFinal = (mCanon.indexOf("no tengo el texto del draft escrito en esta respuesta") >= 0) ||
                                (mCanon.indexOf("opcion a:") >= 0 && hCanon.indexOf("opcion a:") >= 0);
          if(hCanon.length + 300 >= mCanon.length || esDiffCajaFinal) coincide = true;
        }
        if(!coincide) continue;
        var dist = Math.abs(c.ts - ts);
        if(dist < CERCA && dist < mejorDist){ mejor = c; mejorDist = dist; }
      }
    }
    if(!mejor) return false;
    mejor.usado = true;
    return true;
  }
  var sueltos = ctx.msgsCom.length ? ctx.msgsCom.filter(function(m){
    var ts = fecha(m.iso);
    var mTema = normTema(m.tag || m.tema || "");
    if(S.esCmdClearWeb(m.texto)) return false;
    var cMs = mTema ? S.chatClearMs(mTema) : 0;
    if(cMs > 0 && ts > 0 && ts <= cMs) return false;
    if(consumirDupRid(m)) return false;
    if(consumirDup(porClave[claveMsg(m)], ts, m, false)) return false;
    if(consumirDup(porClaveCanon[claveMsgCanon(m)], ts, m, false)) return false;
    var kc = claveCierreMsg(m);
    if(kc && consumirDup(porClave[kc], ts, m, true)) return false;
    if(consumirDupEnvio(m, ts)) return false;
    return true;
  }) : [];
  if(sueltos.length) listas.push(ordenarCronologico(sueltos));
  var vivosActivos = V.reconciliarVivos(sueltos.length ? histReales.concat(sueltos) : histReales);
  if(vivosActivos.length) listas.push(ordenarCronologico(vivosActivos));
  var mezclados = sinDobles(mezclarOrdenadas(listas));
  var hayTrans = false;
  for(var ti = 0; ti < mezclados.length; ti++){
    if(esEstadoTransitorio(mezclados[ti])){ hayTrans = true; break; }
  }
  if(hayTrans) mezclados = mezclados.filter(function(m){ return !esEstadoTransitorio(m); });
  ctx.msgs = (mezclados.length < 2 || _estaOrdenadoCrono(mezclados)) ? mezclados : _sortCrono(mezclados);
  recalcularTemas();
  S.chatMezclado = S.chatSello;
  return ctx.msgs.length;
}
var DOBLE_MS = 180000;
function sinDobles(l){
  var ultYoPorTab = {}, grupos = {}, fuera = {}, hayFuera = false;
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
      var pa = String(a.pregunta).replace(RE_ESPACIOS, " ").trim().toLowerCase();
      var pb = String(b.pregunta).replace(RE_ESPACIOS, " ").trim().toLowerCase();
      if(pa && pb && pa !== pb) return false;
    }
    return true;
  }
  for(var k in grupos){
    var g = grupos[k];
    if(g.length < 2) continue;
    var nube = [], nubeTs = [];
    for(var gi = 0; gi < g.length; gi++){
      if(l[g[gi]].nodo === "cloud"){ nube.push(g[gi]); nubeTs.push(fecha(l[g[gi]].iso)); }
    }
    if(!nube.length) continue;
    for(var gj = 0; gj < g.length; gj++){
      var idxG = g[gj];
      if(l[idxG].nodo === "cloud") continue;
      var t = fecha(l[idxG].iso);
      for(var ni = 0; ni < nube.length; ni++){
        if(Math.abs(nubeTs[ni] - t) < DOBLE_MS && mismaPreguntaDoble(l[idxG], l[nube[ni]])){
          fuera[idxG] = true; hayFuera = true; break;
        }
      }
    }
  }
  return hayFuera ? l.filter(function(m, i){ return !fuera[i]; }) : l;
}
var RE_META = /^\s*<!--nodo:([^>]*?)-->\s*\n?/, RE_NODO_VIEJO = /^((?:\s*\[[\w\/#-]+\])?)\s*\[(mac|cloud|nube)\]\s*/i;
function leerMeta(cuerpo){
  cuerpo = String(cuerpo || "");
  var meta = {}, m = RE_META.exec(cuerpo);
  if(m){
    var pts = ("nodo:" + m[1]).split(RE_ESPACIOS);
    for(var pi = 0; pi < pts.length; pi++){
      var p = pts[pi], idxP = p.indexOf(":");
      if(idxP > 0 && p.slice(idxP + 1)) meta[p.slice(0, idxP)] = p.slice(idxP + 1).replace(/_/g, " ");
    }
    if(meta.dur !== undefined){ meta.dur = parseInt(meta.dur, 10); if(isNaN(meta.dur)) delete meta.dur; }
    if(meta.envio !== undefined){ meta.envio = parseInt(meta.envio, 10); if(isNaN(meta.envio) || meta.envio <= 0) delete meta.envio; }
    return {meta: meta, cuerpo: cuerpo.slice(m[0].length)};
  }
  var v = RE_NODO_VIEJO.exec(cuerpo);
  if(v){
    meta.nodo = RE_NUBE.test(v[2]) ? "cloud" : v[2].toLowerCase();
    var tg = (v[1] || "").trim();
    cuerpo = (tg ? tg + " " : "") + cuerpo.slice(v[0].length);
  }
  return {meta: meta, cuerpo: cuerpo};
}
function modeloCorto(s){
  s = String(s || "").trim();
  var b = s.toLowerCase();
  for(var i = 0; i < MOD_CORTOS.length; i++) if(b.indexOf(MOD_CORTOS[i]) >= 0) return MOD_CORTOS[i];
  if(!s) return "";
  if(b.indexOf("sin modelo") === 0) return "sin modelo";
  return s.split(RE_MOD_SEP)[0].slice(0, 20);
}

// ---------- mandar ----------
function cuerpoMsg(texto, tema, crudo, tsEnvio){
  var ya = RE_TEMA.test(texto);
  var mOrd = (!crudo && tema && tema !== AUTO) ? RE_ORDEN_PREF.exec(texto || "") : null;
  var base;
  if(mOrd){
    var rOrd = mOrd[1].trim(), tNorm = normTema(tema);
    var prefOrd = "[pestana " + tNorm + "] tema " + (esClon(tNorm) ? baseTema(tNorm) : tNorm) + ": ";
    if(RE_PESTANA_INI.test(rOrd)) base = "orden: " + rOrd;
    else if(RE_TEMA.test(rOrd)) base = "orden: [pestana " + tNorm + "] " + rOrd;
    else base = "orden: " + prefOrd + rOrd;
  }else{
    base = (crudo || ya || tema === AUTO) ? texto : "tema " + tema + ": " + texto;
  }
  var tkPend = (typeof clonesMod !== "undefined" && clonesMod && clonesMod.ticketPendienteDe)
    ? clonesMod.ticketPendienteDe(tema) : null;
  var metaTk = (tkPend && !RE_TAB_TICKET.test(base)) ? ("\n<!--tab-ticket:" + tkPend + "-->") : "";
  return base + metaTk + "\n" + marcaEnviado(tsEnvio) + "\n" + marcaDesde();
}

var REPE_MS = 2000;
var ultimoTexto = "", ultimoTs = 0;
function envioNo(motivo){ return Promise.resolve({ok: false, motivo: motivo}); }
function alEnviar(x, fn){
  return Promise.resolve(x).then(function(r){ r = (r && typeof r === "object") ? r : {ok: true, via: "hook"};
                                              fn(r.ok !== false, r); return r; },
                           function(e){ var r = {ok: false, motivo: (e && e.message) || "error"};
                                        fn(false, r); return r; });
}
function _limpiarTxtSiIgual(texto){
  if(txt.value.trim() === texto){ txt.value = ""; txt.style.height = ""; }
}
function _limpiarCajaEnvio(texto, tema, caja){
  _limpiarTxtSiIgual(texto);
  borrarBorrador(tema);
  if(caja && caja !== tema) borrarBorrador(caja);
}
function _nuevoMsgYo(id, texto, tema, iso, creado, sd, enviando){
  var m = {id: id, clase: "yo", quien: QUIEN_F, texto: texto, iso: iso,
           explicito: true, tema: tema, creado: creado || null,
           disp: dispDe(sd.desde) || null, modo: modoDe(sd.desde) || null};
  if(enviando) m.enviando = true;
  return m;
}
function _encolarEspera(texto, tema, cuerpo, caja, aparte, esCaja, motivo, motivoSalida){
  if(!aparte && !esCaja) _limpiarCajaEnvio(texto, tema, caja);
  guardarSalida(texto, tema, cuerpo, motivoSalida);
  return Promise.resolve({ok: true, via: "espera", motivo: motivo});
}
function mandar(texto, tema, crudo, tsEnvio){
  texto = (texto || "").trim();
  var sinChat = !!ordenCajaMsg(texto);
  var esCaja = esMensajeCaja(texto);
  var aparte = ctx.mandarAparte || sinChat;
  if(!texto) return envioNo("el mensaje estaba vacio");
  if(ctx.enviando && !aparte) return envioNo("hay otro mensaje saliendo");
  if(texto === ultimoTexto && Date.now() - ultimoTs < REPE_MS) return envioNo("repetido, esperá un segundo");
  tema = tema || temaActivo();
  tsEnvio = tsEnvio || Date.now();
  esperaApagar(tema);
  var cuerpo = cuerpoMsg(texto, tema, crudo, tsEnvio);
  var caja = ctx.temaCaja;
  ultimoTexto = texto; ultimoTs = Date.now();
  if(Date.now() < ctx.frenoHasta) return _encolarEspera(texto, tema, cuerpo, caja, aparte, esCaja, "github frenado");
  if(sinRed()) return _encolarEspera(texto, tema, cuerpo, caja, aparte, esCaja, "sin conexión", "red");
  ctx.enviando++;
  if(!aparte && !esCaja) subioAManoSoltar();
  $("mandar").disabled = true;
  if(!aparte && !esCaja) _limpiarCajaEnvio(texto, tema, caja);
  var m = _nuevoMsgYo("env:" + tsEnvio, texto, tema, new Date(tsEnvio).toISOString(), null, sacarDesde(cuerpo), true);
  if(!aparte){
    ctx.msgsCom.push(m); ctx.msgs.push(m); R.pintarMsg(m, false);
    if(!esCaja) V.vueloIniciar(m, cuerpo);
    R.alFinal();
  }
  function sacarProvisional(){
    [ctx.msgs, ctx.msgsCom].forEach(function(l){ var i = l.indexOf(m); if(i >= 0) l.splice(i, 1); });
    var vProv = V.vueloDe(tema);
    if(vProv && vProv.id === m.id) V.vueloTerminar(tema);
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
        var provId = m.id;
        if(rid) m.id = rid;
        m.creado = r.json.created_at || null; m.enviando = false;
        if(m.creado && !enviadoValido(tsEnvio, m.creado)) m.iso = m.creado;
        if(aparte){ ctx.msgsCom.push(m); ctx.msgs.push(m); R.pintarMsg(m, false); }
        else {
          var vAct = V.vueloDe(tema);
          if(vAct && vAct.id === provId){
            vAct.id = m.id;
            vAct.iso = m.iso;
            vAct.ref = fecha(m.creado) || vAct.t;
            if(m.creado && !enviadoValido(vAct.t, m.creado)) vAct.t = fecha(m.creado) || vAct.t;
            vAct.ultAct = Date.now();
            render();
            V.pintarVuelo();
          } else {
            render();
            if(!esCaja) V.vueloIniciar(m, cuerpo);
          }
          R.alFinal();
        }
      }
      else if(!aparte) sacarProvisional();
      if(sinChat){ try{ colaReanudar(); }catch(x){} }
      ctx.etagCom = null;
    })
    .catch(function(e){
      ultimoTexto = ""; ultimoTs = 0;
      if(!aparte) sacarProvisional();
      if(e && e.message === "freno"){ guardarSalida(texto, tema, cuerpo);
                                      res = {ok: true, via: "espera", motivo: "github frenado"}; return; }
      if(errRed(e)){ guardarSalida(texto, tema, cuerpo, "red");
                     res = {ok: true, via: "espera", motivo: "sin conexión"}; return; }
      res = {ok: false, motivo: (e && e.message) || "no se pudo mandar"};
      if(!aparte && !esCaja && !txt.value.trim()){ ponerCaja(texto); guardarBorrador(caja || tema, texto, true); }
      if(R.ruidoso(e)) R.sistema("no se pudo mandar: " + e.message, "error");
    })
    .then(function(){ ctx.enviando = Math.max(0, ctx.enviando - 1); $("mandar").disabled = false; return res; });
}

var saliendo = false;
function sinRed(){ return typeof navigator !== "undefined" && navigator.onLine === false; }
function errRed(e){ return !!e && (e.name === "TypeError" || RE_ERR_RED.test(e.message || "")); }
function guardarSalida(texto, tema, cuerpo, motivo){
  salida.push({texto: texto, tema: tema, cuerpo: cuerpo, ts: Date.now()});
  try{ localStorage.setItem("agente_salida", JSON.stringify(salida)); }catch(x){}
  if(motivo === "red"){
    R.sistema("sin conexión: quedó en espera y sale solo cuando vuelva" +
            (salida.length > 1 ? " (" + salida.length + " en espera)." : "."));
    return;
  }
  var seg = Math.max(1, Math.round((ctx.frenoHasta - Date.now()) / 1000));
  var cabGs = ctx.frenoPrimario
    ? "github agotó la cuota por hora de este token (" + (ctx.frenoMotivo || "403 sin cuota") + "). "
    : "github frenó las escrituras de este token (" + (ctx.frenoMotivo || "límite secundario: muchas escrituras seguidas al buzón") + "). ";
  R.sistema(cabGs + "tu mensaje quedó guardado y se manda solo en " + fmtTiempo(seg) +
          (salida.length > 1 ? " (" + salida.length + " en espera)." : "."), "error");
  ctx.avisoFreno = Date.now();
  reprogramar();
}
function vaciarSalida(){
  if(saliendo || !salida.length || Date.now() < ctx.frenoHasta || sinRed()) return Promise.resolve();
  saliendo = true;
  var m = salida[0];
  return api("POST", "/repos/" + REPO + "/issues/" + ctx.ISSUE + "/comments", {body: m.cuerpo})
    .then(function(r){
      salida.shift();
      try{ localStorage.setItem("agente_salida", JSON.stringify(salida)); }catch(x){}
      if(r.json && !ctx.vistos[r.json.id]){
        ctx.vistos[r.json.id] = true;
        var sdSal = sacarDesde(m.cuerpo);
        var ye = enviadoValido(sacarEnviado(sdSal.texto).enviado, r.json.created_at);
        var y = _nuevoMsgYo(r.json.id, m.texto, m.tema, ye ? new Date(ye).toISOString() : r.json.created_at,
                            r.json.created_at, sdSal, false);
        ctx.msgsCom.push(y); ctx.msgs.push(y); R.pintarMsg(y, false); R.alFinal();
      }
      ctx.etagCom = null;
      saliendo = false;
      if(!salida.length) R.sistema("volvió la conexión: salió lo que estaba en espera.");
      return vaciarSalida();
    })
    .catch(function(e){ saliendo = false; if(!errRed(e) && R.ruidoso(e)) R.sistema("no se pudo mandar lo guardado: " + e.message, "error"); });
}
function soltarOrigen(origen, resto){
  if(!origen) return;
  resto = (resto || "").trim();
  if(ctx.temaCaja === origen && txt.value !== resto) ponerCaja(resto);
  guardarBorrador(origen, resto, true);
}
function sinTrozo(texto, trozo){
  texto = texto || ""; trozo = (trozo || "").trim();
  var i = trozo ? texto.indexOf(trozo) : -1;
  if(i < 0) return texto.trim();
  var a = texto.slice(0, i).trim(), b = texto.slice(i + trozo.length).trim();
  return a && b ? a + "\n\n" + b : (a || b);
}
function enviarMensaje(texto){
  texto = (texto || "").trim();
  if(ctx.adjunto) return mandarAdjunto(texto, (ctx.adjunto && ctx.adjunto.tema) || temaActivo());
  if(ctx.cierreGrab) return ctx.cierreGrab.then(function(){ if(ctx.adjunto) return mandarAdjunto(texto, (ctx.adjunto && ctx.adjunto.tema) || temaActivo()); if(texto) return enviarMensaje(texto); });
  if(!texto) return;
  if(cmdLocal(texto)){ _limpiarTxtSiIgual(texto); return; }
  if(ticketNorm(texto)){ _limpiarTxtSiIgual(texto); clonTicket(texto); return; }
  if(RE_CRUDO.test(texto)){ mandar(texto, temaActivo(), true); return; }
  var activo = temaActivo(), c = clasificar(texto);
  if(c.fuente === "prefijo"){
    if(c.tema !== activo){ soltarOrigen(activo, sinTrozo(txt.value, texto)); abrirTab(c.tema); }
    mandar(texto, c.tema);
    return;
  }
  if(activo === AUTO){
    mandar(texto, AUTO);
    if(c.tema && ctx.tabs.indexOf(c.tema) >= 0) abrirTab(c.tema);
    return;
  }
  mandar(texto, temaActivo());
}

// ---------- glifo `/` de comandos (orden 1631) ----------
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
var CMD_LOCALES = {
  "clear": function(){ S.limpiarPestana(temaActivo()); },
  "reset": function(){ S.limpiarPestana(temaActivo()); },
  "en espera": function(){
    if(!salida.length){ R.sistema("no hay nada en espera: todo lo que escribiste salió."); return; }
    R.sistema(salida.length + " en espera (salen solos al volver la conexión):\n" + salida.map(function(m){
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
function _sanearCmdQue(q){
  if(!q) return "";
  return String(q)
    .replace(/\bqué cuenta de claude está activa\b/i, "qué cuenta está activa")
    .replace(/\barranca el login de claude de esa cuenta\b/i, "arranca el login de esa cuenta")
    .replace(/\bapaga el simulacro y lo contesta claude\b/i, "apaga el simulacro y lo contesta el motor principal")
    .replace(/\b(el|del|al)\s+agente\b/gi, function(_, p){
      var l = p.toLowerCase();
      return l === "del" ? "de FLOS" : l === "al" ? "a FLOS" : "FLOS";
    })
    .replace(/\bclaudio\b/gi, "FLOS");
}
function cmdCuerpo(listaCmd){
  var cu = document.createElement("div");
  if(!listaCmd || !(listaCmd.grupos || []).length){
    cu.textContent = "todavía no tengo la lista: abrí el board una vez con conexión.";
    return cu;
  }
  var frag = document.createDocumentFragment(), cmds = [];
  listaCmd.grupos.forEach(function(g){
    var t = document.createElement("div");
    t.className = "cmdgrupo"; t.textContent = g.grupo;
    frag.appendChild(t);
    (g.comandos || []).forEach(function(c){
      var idx = cmds.length;
      cmds.push(c);
      var b = document.createElement("button");
      b.type = "button";
      b.className = "cmdfila" + (g.grupo === "nuevos" ? " nuevo" : "");
      b.setAttribute("data-cmd", c.cmd);
      b.setAttribute("data-cmd-i", String(idx));
      var local = c.offline === "local";
      b.innerHTML = '<span class="cmdc">' + esc(c.cmd) + '</span><span class="cmdq">' + esc(_sanearCmdQue(c.que || "")) + "</span>" +
        '<span class="cmdo' + (local ? " local" : "") + '" title="' + (local ? "anda sin conexión" : "sin conexión queda en espera y sale solo al volver") +
        '">' + (local ? "offline" : "en espera") + "</span>";
      frag.appendChild(b);
    });
  });
  cu.appendChild(frag);
  cu.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("button[data-cmd-i]");
    if(!b) return;
    var c = cmds[parseInt(b.getAttribute("data-cmd-i"), 10)];
    if(c) cmdTocar(c);
  });
  return cu;
}
function cmdTocar(c){
  if(cmdModal) cmdModal.cerrar(false);
  if(c.escribe){
    ponerCaja(c.escribe);
    guardarBorrador(ctx.temaCaja || temaActivo(), c.escribe);
    txt.focus();
    try{ txt.setSelectionRange(c.escribe.length, c.escribe.length); }catch(x){}
    return;
  }
  enviarMensaje(c.cmd);
}
function cmdAbrir(){
  if(!cmdModal) cmdModal = modalMolde({id: "cmdmodal", z: 42, sinServer: true});
  var pintar = function(l){
    var n = 0;
    ((l || {}).grupos || []).forEach(function(g){ n += (g.comandos || []).length; });
    return {titulo: "comandos sin modelo", cuenta: n ? String(n) : "", cuerpo: cmdCuerpo(l)};
  };
  var firma0 = cmdLista ? JSON.stringify(cmdLista) : "";
  var r = cmdModal.abrir(pintar(cmdLista));
  cmdCargar().then(function(l){
    if(!cmdModal.abierto || !l) return;
    var firma1 = JSON.stringify(l);
    if(firma1 !== firma0) cmdModal.pintar(pintar(l));
  });
  return r;
}

    function init() {
      R.init();
      S.init();
      window.addEventListener("online", function(){ vaciarSalida(); });
      try{ cmdLista = JSON.parse(localStorage.getItem(CMD_LS) || "null"); }catch(x){ cmdLista = null; }
      $("prompt").addEventListener("click", function(){ cmdAbrir(); });
      cmdCargar();
    }

    var _mod = {
      init: init,
      _hidratarCancelar: R._hidratarCancelar,
      alEnviar: alEnviar,
      alFinal: R.alFinal,
      cargarChat: S.cargarChat,
      cargarChatTema: S.cargarChatTema,
      cargarComentarios: S.cargarComentarios,
      cargarEstado: S.cargarEstado,
      chatCacheLeer: S.chatCacheLeer,
      chatDeTab: S.chatDeTab,
      chatPendiente: S.chatPendiente,
      claveNodo: R.claveNodo,
      crudo: S.crudo,
      cuerpoMsg: cuerpoMsg,
      cvSoltar: R.cvSoltar,
      enviarMensaje: enviarMensaje,
      errRed: errRed,
      fallaRed: S.fallaRed,
      firmaMsg: R.firmaMsg,
      hayVuelos: V.hayVuelos,
      irDonde: R.irDonde,
      mandar: mandar,
      mezclar: mezclar,
      mezclarSiFalta: S.mezclarSiFalta,
      nodoTramo: V.nodoTramo,
      normTramo: V.normTramo,
      novedadesArrancar: S.novedadesArrancar,
      novedadesParar: S.novedadesParar,
      pintarMsg: R.pintarMsg,
      pintarVuelo: V.pintarVuelo,
      podarNodoCache: R.podarNodoCache,
      redProbar: S.redProbar,
      redVolvio: S.redVolvio,
      restaurarVistas: R.restaurarVistas,
      ruidoso: R.ruidoso,
      sinRed: sinRed,
      sincronizarLista: R.sincronizarLista,
      sincronizarVueloActivo: V.sincronizarVueloActivo,
      sistema: R.sistema,
      ticketsEnTexto: ticketsEnTexto,
      tocarMal: R.tocarMal,
      tramosSinFinal: V.tramosSinFinal,
      vaciarSalida: vaciarSalida,
      vueloContestado: V.vueloContestado,
      vueloDe: V.vueloDe,
      vueloHidratarSiFalta: V.vueloHidratarSiFalta,
      vueloTerminar: V.vueloTerminar,
      vueloTramos: V.vueloTramos,
      agente: {
      malMandar: R.malMandar,
      sinMarcaMal: R.sinMarcaMal,
      nodoAccMsg: R.nodoAccMsg,
      nodoTramo: V.nodoTramo,
      chatFalla: S.chatFalla,
      cargarChatTemaSuave: S.cargarChatTemaSuave,
      fallaRed: S.fallaRed,
      redVolvio: S.redVolvio,
      redProbar: S.redProbar,
      red: function(){ return S.red; },
      redAvisoMs: S.redAvisoMs,
      cmdAbrir: cmdAbrir,
      cmdLocal: cmdLocal,
      cmdCargar: cmdCargar,
      limpiarPestana: S.limpiarPestana,
      chatClearInfo: S.chatClearInfo,
      cmdPoner: function(l){ cmdLista = l; },
      cmdAbierto: function(){ return !!(cmdModal && cmdModal.abierto); },
      rastroMenu: V.rastroMenu,
      rastroVoto: V.rastroVoto,
      rastroPreguntar: V.rastroPreguntar,
      rastroCerrar: V.rastroCerrar,
      partesCierreTarea: partesCierreTarea,
      esCierreTarea: esCierreTarea,
      temaCierreTarea: temaCierreTarea,
      ponerChatHist: function(t, filas, forzarReemplazo){ if(forzarReemplazo) ctx.msgsHist[normTema(t)] = []; S.recibirChat(t, {filas: filas}); mezclar(); render(); },
      guardarSalida: guardarSalida,
      vaciarSalida: vaciarSalida,
      nodoMsg: R.nodoMsg,
      asentarVista: R.asentarVista,
      irDonde: R.irDonde,
      restaurarVistas: R.restaurarVistas,
      cuerpoMsg: cuerpoMsg,
      enviarMensaje: enviarMensaje,
      mandar: mandar,
      esEstadoTransitorio: esEstadoTransitorio,
      sistema: function(t, c){ R.sistema(t, c); },
      ordenarCronologico: ordenarCronologico,
      envios: function(){ return {enviando: ctx.enviando, ultimo: ultimoTexto, repeMs: REPE_MS}; },
      cargarComentarios: S.cargarComentarios,
      cargar: function(coms){
    ctx.msgsCom = []; ctx.vistos = {};
    coms.forEach(function(c){ S.agregar(c, false); });
    mezclar(); render();
    return ctx.msgs.map(function(m){ return {id: m.id, tema: m.tema, texto: m.texto}; });
  },
      cargarChat: S.cargarChat,
      cargarChatTema: S.cargarChatTema,
      recibirChat: S.recibirChat,
      temasACargar: S.temasACargar,
      archivoChat: S.archivoChat,
      mezclar: mezclar,
      claveMsg: claveMsg,
      claveMsgCanon: claveMsgCanon,
      normTextoDedup: normTextoDedup,
      dirChat: S.dirChat,
      pedazosFaltan: S.pedazosFaltan,
      juntarPedazos: S.juntarPedazos,
      chatPed: S.chatPed,
      chatPendiente: S.chatPendiente,
      mezclarSiFalta: S.mezclarSiFalta,
      chatFallas: S.chatFallas,
      chatIndex: function(){ return S.chatIndex; },
      chatIndexPoner: S.chatIndexPoner,
      registroSalidas: R.registroSalidas,
      registroBorrar: R.registroBorrar,
      perf: function(){ var o = {}; Object.keys(perf).forEach(function(k){ o[k] = perf[k]; });
                    o.enLista = lista ? lista.querySelectorAll(".msg[data-clave]").length : -1;
                    o.cache = Object.keys(R.nodoCache).length; return o; },
      hidratarAhora: R.hidratarAhora,
      sincronizarLista: R.sincronizarLista,
      claveNodo: R.claveNodo,
      firmaMsg: R.firmaMsg,
      leerMeta: leerMeta,
      modeloCorto: modeloCorto,
      sinDobles: sinDobles,
      claveEstado: V.claveEstado,
      vueloIniciar: V.vueloIniciar,
      vueloTerminar: V.vueloTerminar,
      recibirEstado: V.recibirEstado,
      vueloHidratar: V.vueloHidratarSiFalta,
      vueloExpirarSiCorresponde: V.vueloExpirarSiCorresponde,
      vueloDe: V.vueloDe,
      vueloDesdeStream: V.vueloDesdeStream,
      vueloTramos: V.vueloTramos,
      vueloMirar: V.vueloMirar,
      vueloActividad: V.vueloActividad,
      vueloTurnDone: V.vueloTurnDone,
      vueloServidorReiniciado: V.vueloServidorReiniciado,
      vueloRef: V.vueloRef,
      vueloInfo: V.vueloInfo,
      vuelosActivos: V.vuelosActivos,
      msgDeVuelo: R.msgDeVuelo,
      preservarVueloVivo: V.preservarVueloVivo,
      conservarFuera: S.conservarFuera,
      mezclarFilasDia: S.mezclarFilasDia,
      cvRepasar: R.cvRepasar,
      vueloOcultarActivo: V.vueloOcultarActivo,
      coincideAccionVuelo: V.coincideAccionVuelo,
      vuelo: V.vueloResumen,
      tramosSinFinal: V.tramosSinFinal,
      normTramo: V.normTramo,
      tramoDuplicaCuerpo: V.tramoDuplicaCuerpo,
      limpiarOpcionesDeTramoWeb: V.limpiarOpcionesDeTramoWeb,
      preservarStreamInmutableWeb: V.preservarStreamInmutableWeb
      }
    };
    Object.defineProperties(_mod, {
      CERCA: { get: function(){ return CERCA; }, set: function(v){ CERCA = v; }, enumerable: true },
      CHAT_CLEAR_LS: { get: function(){ return S.CHAT_CLEAR_LS; }, set: function(v){ S.CHAT_CLEAR_LS = v; }, enumerable: true },
      VUELO_MAX_MS: { get: function(){ return V.VUELO_MAX_MS; }, set: function(v){ V.VUELO_MAX_MS = v; }, enumerable: true },
      _renderCompletoProximo: { get: function(){ return R._renderCompletoProximo; }, set: function(v){ R._renderCompletoProximo = v; }, enumerable: true },
      asentarHasta: { get: function(){ return R.asentarHasta; }, set: function(v){ R.asentarHasta = v; }, enumerable: true },
      asentarPendiente: { get: function(){ return R.asentarPendiente; }, set: function(v){ R.asentarPendiente = v; }, enumerable: true },
      chatClearMap: { get: function(){ return S.chatClearMap; }, set: function(v){ S.chatClearMap = v; }, enumerable: true },
      chatIndex: { get: function(){ return S.chatIndex; }, set: function(v){ S.chatIndex = v; }, enumerable: true },
      chatReqSeq: { get: function(){ return S.chatReqSeq; }, set: function(v){ S.chatReqSeq = v; }, enumerable: true },
      chatSello: { get: function(){ return S.chatSello; }, set: function(v){ S.chatSello = v; }, enumerable: true },
      chatTabUltFetch: { get: function(){ return S.chatTabUltFetch; }, set: function(v){ S.chatTabUltFetch = v; }, enumerable: true },
      chatUlt: { get: function(){ return S.chatUlt; }, set: function(v){ S.chatUlt = v; }, enumerable: true },
      etagChat: { get: function(){ return S.etagChat; }, set: function(v){ S.etagChat = v; }, enumerable: true },
      etagEstado: { get: function(){ return V.etagEstado; }, set: function(v){ V.etagEstado = v; }, enumerable: true },
      nodoCache: { get: function(){ return R.nodoCache; }, set: function(v){ R.nodoCache = v; }, enumerable: true },
      rastroM: { get: function(){ return V.rastroM; }, set: function(v){ V.rastroM = v; }, enumerable: true },
      rastroT: { get: function(){ return V.rastroT; }, set: function(v){ V.rastroT = v; }, enumerable: true },
      red: { get: function(){ return S.red; }, set: function(v){ S.red = v; }, enumerable: true },
      vuelo: { get: function(){ return V.vuelo; }, set: function(v){ V.vuelo = v; }, enumerable: true },
      vuelos: { get: function(){ return V.vuelos; }, set: function(v){ V.vuelos = v; }, enumerable: true },
      vuelosHidratando: { get: function(){ return V.vuelosHidratando; }, set: function(v){ V.vuelosHidratando = v; }, enumerable: true },
      vuelosHidratandoProm: { get: function(){ return V.vuelosHidratandoProm; }, set: function(v){ V.vuelosHidratandoProm = v; }, enumerable: true }
    });
    return _mod;
  }

  root.FlosChat = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
