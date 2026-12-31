// Sincronizacion del chat: novedades long-poll, historial por dia, cache local, /clear y red (Ola 1.5b, orden 7443).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosChatSync y es instanciado por web/modulos/chat.js.
(function (root) {
  "use strict";

  function crear(ctx, ch) {
    var $ = ctx.$, AUTO = ctx.AUTO, MARCA = ctx.MARCA, QUIEN_AGENTE = ctx.QUIEN_AGENTE, QUIEN_F = ctx.QUIEN_F;
    var REPO = ctx.REPO, RE_LAN_MARCA = ctx.RE_LAN_MARCA, RE_TEMA = ctx.RE_TEMA, horas = ctx.horas, lan = ctx.lan, lidsPropios = ctx.lidsPropios;
    var _invalidarDedIdx = ctx._invalidarDedIdx, api = ctx.api, audSegsPoner = ctx.audSegsPoner, clonN = ctx.clonN;
    var deEstaTab = ctx.deEstaTab, dispDe = ctx.dispDe, enviadoValido = ctx.enviadoValido, esClon = ctx.esClon;
    var esDirectTab = ctx.esDirectTab, esTema = ctx.esTema, esperaTabs = ctx.esperaTabs, fecha = ctx.fecha;
    var hashTexto = ctx.hashTexto, hhmmBA = ctx.hhmmBA, lanFetch = ctx.lanFetch, modoDe = ctx.modoDe;
    var normTema = ctx.normTema, notiLocal = ctx.notiLocal, notiLocalCerrar = ctx.notiLocalCerrar, ordenCajaMsg = ctx.ordenCajaMsg;
    var pintarAvisos = ctx.pintarAvisos, pintarEstado = ctx.pintarEstado, pintarTabs = ctx.pintarTabs, probarLan = ctx.probarLan;
    var refrescarNotiPush = ctx.refrescarNotiPush, refrescarUltimoCorrido = ctx.refrescarUltimoCorrido;
    var reintentarImagenesRotas = ctx.reintentarImagenesRotas, render = ctx.render, sacarDesde = ctx.sacarDesde;
    var sacarEnviado = ctx.sacarEnviado, seguirAlFinal = ctx.seguirAlFinal, sincronizar = ctx.sincronizar, temaActivo = ctx.temaActivo;

    var esCierreTarea = function(t){ return ch.esCierreTarea(t); };
    var temaCierreTarea = function(m, l){ return ch.temaCierreTarea(m, l); };
    var leerMeta = function(c){ return ch.leerMeta(c); };
    var modeloCorto = function(s){ return ch.modeloCorto(s); };
    var normTextoDedup = function(t, cl){ return ch.normTextoDedup(t, cl); };
    var filaId = function(f, t){ return ch.filaId(f, t); };
    var mezclar = function(){ return ch.mezclar(); };
    var sinRed = function(){ return ch.sinRed(); };
    var errRed = function(e){ return ch.errRed(e); };
    var alFinal = function(){ return ch.render.alFinal(); };
    var restaurarVistas = function(){ return ch.render.restaurarVistas(); };
    var irDonde = function(f){ return ch.render.irDonde(f); };
    var ruidoso = function(e){ return ch.render.ruidoso(e); };
    var vueloDe = function(t){ return ch.vuelo.vueloDe(t); };
    var vueloTerminar = function(t){ return ch.vuelo.vueloTerminar(t); };
    var vueloHidratarSiFalta = function(t){ return ch.vuelo.vueloHidratarSiFalta(t); };

// ---------- {chat-celu-instantaneo}: el server avisa, el board pinta en el acto ----------
function novedadesArrancar(){
  if(ctx.nov.on || !lan.base || document.hidden || (!ctx.token && !ctx.lanStub)) return;
  if(Date.now() < ctx.nov.apagadoHasta) return;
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
  if(ctx.nov.seq !== null){
    q += "&desde=" + ctx.nov.seq + (ctx.nov.sello ? "&sello=" + encodeURIComponent(ctx.nov.sello) : "");
    if(ctx.nov.fseq !== null && ctx.nov.fseq !== undefined) q += "&fdesde=" + ctx.nov.fseq;
  }
  var ctl = typeof AbortController !== "undefined" ? new AbortController() : null, tmo = null, t0 = Date.now(), mal = false;
  ctx.nov.ctl = ctl;
  if(ctl) tmo = setTimeout(function(){ ctl.abort(); }, 40000);
  lanFetch(lan.base + "/chat/novedades" + q, {headers: {"authorization": "Bearer " + ctx.token}, cache: "no-store",
                                              signal: ctl ? ctl.signal : undefined})
    .then(function(r){
      if(r.status === 404 || r.status === 501){ ctx.nov.apagadoHasta = Date.now() + 600000; throw new Error("sin novedades"); }
      if(r.status === 401){ ctx.nov.apagadoHasta = Date.now() + 30000; throw new Error("401"); }
      if(!r.ok && ctx.nov.seq === null){ ctx.nov.apagadoHasta = Date.now() + 600000; throw new Error("http " + r.status); }
      if(!r.ok) throw new Error("http " + r.status);
      return r.json();
    })
    .then(function(j){
      if(gen !== ctx.nov.gen) return;
      if(!j || typeof j.seq !== "number"){ ctx.nov.apagadoHasta = Date.now() + 600000; throw new Error("respuesta sin seq"); }
      ctx.nov.falla = 0; novedadesAplicar(j);
    })
    .catch(function(e){ mal = true; ctx.nov.error = (e && e.message) || String(e); })
    .then(function(){
      if(tmo) clearTimeout(tmo);
      if(gen !== ctx.nov.gen) return;
      ctx.nov.ctl = null;
      if(mal) ctx.nov.falla++;
      if(ctx.nov.falla >= 8){ ctx.nov.apagadoHasta = Date.now() + 120000; ctx.nov.falla = 0; }
      if(Date.now() < ctx.nov.apagadoHasta){ ctx.nov.on = false; return; }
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
    var alguReciente = false;
    Object.keys(chatTabUltFetch).forEach(function(tk0){
      var u0 = chatTabUltFetch[tk0];
      if(u0 && u0.base === baseAct && (!u0.sello || u0.sello === j.sello) && (Date.now() - u0.ts) < 10000){
        u0.sello = j.sello;
        u0.seq = j.seq;
        if(typeof j.fseq === "number") u0.fseq = j.fseq;
        if(tk0 === normTema(temaActivo())) alguReciente = true;
      }
    });
    if(!alguReciente && (!ultAct || ultAct.base !== baseAct || (ultAct.sello && ultAct.sello !== j.sello))){
      cambio = true;
    }
  }
  ctx.nov.seq = j.seq; ctx.nov.sello = j.sello;
  if(typeof j.fseq === "number") ctx.nov.fseq = j.fseq;
  var nuevos = 0, pego = seguirAlFinal();
  (j.msgs || []).forEach(function(m){
    if(!m || !m.lid || ctx.lanMsgs[m.lid] || lidsPropios[m.lid]) return;
    ctx.lanMsgs[m.lid] = true;
    var mc = /^<!--clear:([^:>]+):([^>]+)-->$/.exec(String(m.body || "").trim());
    if(mc){
      aplicarCorteClearLocal(mc[1], mc[2], Number(m.t || 0), true);
      nuevos++;
      return;
    }
    agregar({id: "lan-" + m.lid, body: m.body, created_at: m.iso}, false);
    nuevos++;
  });
  var filasAplicadas = 0, tocoActiva = false, tabsEmpujadas = [];
  if(Array.isArray(j.filas) && j.filas.length){
    var porTema = {};
    j.filas.forEach(function(it){
      if(!it || !it.fila || !it.tema) return;
      var tIt = normTema(it.tema);
      if(!tIt) return;
      (porTema[tIt] = porTema[tIt] || []).push(it.fila);
    });
    var actNow = normTema(temaActivo());
    Object.keys(porTema).forEach(function(tIt){
      var loteF = porTema[tIt];
      if(chatPed[tIt]){
        var porDia = {};
        loteF.forEach(function(f){
          var dDia = String((f && f.ts) || "").slice(0, 10);
          if(/^\d{4}-\d\d-\d\d$/.test(dDia)) (porDia[dDia] = porDia[dDia] || []).push(f);
        });
        Object.keys(porDia).forEach(function(dDia){
          var prevD = chatPed[tIt][dDia];
          var mezD = mezclarFilasDia(prevD && prevD.filas, porDia[dDia], true);
          chatPed[tIt][dDia] = {firma: (prevD && prevD.firma) || "", filas: mezD.filas, viaLan: true};
        });
      }
      recibirChat(tIt, {filas: loteF});
      _marcarChatTabFetch(tIt);
      tabsEmpujadas.push(tIt);
      filasAplicadas += loteF.length;
      if(actNow === AUTO || deEstaTab(tIt, actNow) || deEstaTab(actNow, tIt)) tocoActiva = true;
    });
    if(filasAplicadas){
      mezclar();
      tabsEmpujadas.forEach(function(tIt){
        try{ ch.vuelo.vueloContestado(tIt); }catch(x){}
        if(tIt !== actNow && ch.render && typeof ch.render.precalentarTab === "function"){
          ch.render.precalentarTab(tIt);
        }
      });
      chatCacheGuardarPronto();
    }
  }
  // Actualizar sellos de las pestañas que NO cambiaron para que `chatDeTab` sepa en 0 ms que siguen al día
  if(Array.isArray(j.temas) && !j.overflow){
    var cambiadasMap = {};
    j.temas.forEach(function(tc){ cambiadasMap[normTema(tc)] = true; });
    Object.keys(chatTabUltFetch).forEach(function(tk){
      var u = chatTabUltFetch[tk];
      if(u && u.base === baseAct && !cambiadasMap[tk] && ctx.msgsHist[tk]){
        u.sello = ctx.nov.sello;
        u.seq = ctx.nov.seq;
        u.fseq = ctx.nov.fseq;
      }
    });
  }
  function pintar(){
    if(!nuevos && !tocoActiva && !chatPendiente()) return;
    if(chatPendiente() || nuevos) mezclar();
    render();
    if(pego) alFinal(); else restaurarVistas();
    if(!vueloDe(temaActivo())) vueloHidratarSiFalta();
  }
  if(nuevos || tocoActiva) pintar();
  if(cambio){
    if(filasAplicadas && !j.overflow) return;
    chatUlt = Date.now();
    var pintarTrasChat = function(){ pego = seguirAlFinal(); pintar(); };
    if(Array.isArray(j.temas) && j.temas.length){
      Promise.all(j.temas.map(function(tRef){
        var tn = normTema(tRef);
        return cargarChatTemaSuave(tn).then(function(n){
          mezclar();
          if(tn !== normTema(temaActivo()) && ch.render && typeof ch.render.precalentarTab === "function"){
            ch.render.precalentarTab(tn);
          }
          return n;
        });
      })).then(pintarTrasChat).catch(function(e){ fallaRed("chat", e); });
      return;
    }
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
function agregar(c, arriba){
  ctx.vistos[c.id] = true;
  var b = (c.body || "").replace(RE_LAN_MARCA, "").replace(/\n?<!--tab-ticket:[^>]*-->/gi, ""), m;
  if(b.indexOf(MARCA) === 0){
    var lm = leerMeta(b.slice(MARCA.length).replace(/^\n/, "")), mm = lm.meta;
    var cuerpo = lm.cuerpo, mt = /^\[([\w\/#-]+)\]\s*/.exec(cuerpo), tag = null;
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
         rid: mm.rid || null,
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
    var envOk = enviadoValido(se.enviado, c.created_at);
    m = {id: c.id, clase: "yo", quien: QUIEN_F, texto: texto,
         iso: envOk ? new Date(envOk).toISOString() : c.created_at,
         creado: c.created_at || null, tag: tg,
         desde: sd.desde, disp: dispDe(sd.desde) || null, modo: modoDe(sd.desde) || null};
  }
  if(arriba) ctx.msgsCom.unshift(m); else ctx.msgsCom.push(m);
  return m;
}

var comReqSeq = 0;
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
      if(ld && ctx.lanMsgs[ld[1]]){ ctx.vistos[c.id] = true; ctx.ultimoIso = c.created_at; return; }
      agregar(c, false);
      if(ld) ctx.lanMsgs[ld[1]] = true;
      ctx.ultimoIso = c.created_at;
      nuevos++;
    });
    if(nuevos) ctx.etagCom = null;
    if(nuevos || reemplazar){ mezclar(); render(); }
    if(pego) alFinal();
  });
}

// ---------- historial por tema, completo, desde el buzon ----------
var CHAT_INDEX = "chat/index.json";
var chatUlt = 0;
var chatIndex = null;
var etagChat = {};
function archivoChat(tema){ return "chat/" + slugChat(tema) + ".json"; }
function slugChat(tema){ return normTema(tema).replace(/\//g, "-").replace(/#/g, "~"); }
var dirChat = function(tema){ return "chat/" + slugChat(tema); };
var chatPed = {};
var CHAT_PED_MSJ = 300;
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
function juntarPedazos(tema, usar){
  var have = chatPed[tema] || {}, filas = [];
  usar.forEach(function(p){ var c = have[p.dia]; if(c) filas = filas.concat(c.filas || []); });
  filas.sort(function(a, b){ return fecha(a.ts) - fecha(b.ts); });
  return filas;
}
var CHAT_CACHE_LS = "agente_chat_cache", CHAT_CACHE_ACT = 550000, CHAT_CACHE_OTRA = 180000, CHAT_CACHE_TOTAL = 2200000;
var chatCacheTimer = null;
var _filasCacheTab = {};
function _compactarFilasCache(filas){
  if(!Array.isArray(filas) || !filas.length) return [];
  var desdeTramos = Math.max(0, filas.length - 2);
  var out = new Array(filas.length);
  for(var i = 0; i < filas.length; i++){
    var f = filas[i];
    if(!f || !f.tramos){ out[i] = f; continue; }
    if(i < desdeTramos){
      var copiaSin = Object.assign({}, f);
      delete copiaSin.tramos;
      out[i] = copiaSin;
    } else if(Array.isArray(f.tramos) && f.tramos.length > 16){
      var copiaRec = Object.assign({}, f);
      copiaRec.tramos = f.tramos.slice(-16);
      out[i] = copiaRec;
    } else {
      out[i] = f;
    }
  }
  return out;
}
function _recortarFilasPorBytes(filas, maxBytes){
  if(!filas.length || maxBytes <= 256) return null;
  var sAll = JSON.stringify(filas);
  if(sAll.length <= maxBytes) return {filas: filas, tam: sAll.length, completo: true};
  var lo = 1, hi = filas.length - 1, mejor = null;
  while(lo <= hi){
    var mid = (lo + hi) >> 1;
    var sub = filas.slice(filas.length - mid);
    var tam = JSON.stringify(sub).length;
    if(tam <= maxBytes){
      mejor = {filas: sub, tam: tam, completo: false};
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return mejor;
}
function chatCacheArmar(solo){
  var out = {}, total = 0, act = normTema(temaActivo());
  var temas = [act].concat((ctx.tabs || []).map(normTema).filter(function(t){ return t !== act; }));
  Object.keys(_filasCacheTab).forEach(function(tk){
    if(temas.indexOf(tk) < 0 && tk !== AUTO) temas.push(tk);
  });
  temas.forEach(function(t){
    if(!t || (solo && t !== act)) return;
    var tope = t === act ? CHAT_CACHE_ACT : CHAT_CACHE_OTRA;
    var dispGlobal = CHAT_CACHE_TOTAL - total;
    var presupuesto = Math.min(tope, dispGlobal);
    if(presupuesto <= 512) return;
    var index = chatIndexTema[t], have = chatPed[t];
    if(index && index.pedazos && have){
      var usado = 0, dias = [];
      for(var i = index.pedazos.length - 1; i >= 0; i--){
        var p = index.pedazos[i], c = have[p.dia];
        if(!c || !Array.isArray(c.filas) || !c.filas.length) continue;
        var comp = _compactarFilasCache(c.filas);
        var ajuste = _recortarFilasPorBytes(comp, presupuesto - usado);
        if(!ajuste){
          if(!dias.length) continue;
          break;
        }
        usado += ajuste.tam;
        dias.push({
          dia: p.dia,
          firma: (ajuste.completo && c.firma === p.firma && comp.length === c.filas.length) ? p.firma : "",
          n: ajuste.filas.length,
          filas: ajuste.filas
        });
        if(!ajuste.completo) break;
      }
      if(dias.length){
        total += usado;
        out[t] = dias.reverse();
        return;
      }
    }
    var sueltas = _filasCacheTab[t];
    if(Array.isArray(sueltas) && sueltas.length){
      var compS = _compactarFilasCache(sueltas);
      var ajS = _recortarFilasPorBytes(compS, presupuesto);
      if(ajS && ajS.filas.length){
        total += ajS.tam;
        out[t] = [{dia: "_lote", firma: "", n: ajS.filas.length, filas: ajS.filas}];
      }
    }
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
  delete _filasCacheTab[t];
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
function chatCacheLeer(){
  var c = null, n = 0;
  try{ c = JSON.parse(localStorage.getItem(CHAT_CACHE_LS) || "null"); }catch(x){ c = null; }
  if(!c || c.v !== 1 || !c.temas) return 0;
  var otrasCache = [];
  Object.keys(c.temas).forEach(function(t){
    var dias = c.temas[t];
    if(!Array.isArray(dias) || !dias.length || ctx.msgsHist[t]) return;
    var filas = [], pedReales = [];
    dias.forEach(function(d){
      if(!d || !d.dia || !Array.isArray(d.filas)) return;
      if(d.dia !== "_lote"){
        chatPed[t] = chatPed[t] || {};
        chatPed[t][d.dia] = {firma: d.firma || "", filas: d.filas};
        if(d.firma) pedReales.push({dia: d.dia, firma: d.firma, n: d.n || 0});
      }
      filas = filas.concat(d.filas);
    });
    if(pedReales.length) chatIndexTema[t] = {pedazos: pedReales};
    recibirChat(t, {filas: filas});
    if(normTema(t) !== normTema(temaActivo())) otrasCache.push(normTema(t));
    n += filas.length;
  });
  if(otrasCache.length && ch.render && typeof ch.render.precalentarDomPestanas === "function"){
    setTimeout(function(){ ch.render.precalentarDomPestanas(otrasCache); }, 30);
  }
  return n;
}
function crudo(rutaP, etag){
  return api("GET", "/repos/" + REPO + "/contents/" + rutaP, null, etag,
             "application/vnd.github.raw+json");
}

var chatSello = 0, chatMezclado = 0;
function chatPendiente(){ return chatSello !== chatMezclado; }
function mezclarSiFalta(){ if(!chatPendiente()) return false; mezclar(); return true; }

var CHAT_CONSERVA = 600;
function _esPreguntaSintetica(p){
  var s = String(p || "").trim();
  return !s || /^\((?:aviso de [fc]laudio|menu de [fc]laudio|turno nocturno|tarea [^:()\s]+:|borrador viejo|caja orden sin toque)/i.test(s);
}
function _enriquecerMsgHist(dest, src){
  if(!dest || !src) return;
  if(!dest.audio && src.audio) dest.audio = src.audio;
  if(!dest.audios_seg && src.audios_seg) dest.audios_seg = src.audios_seg;
  if((!dest.tramos || !dest.tramos.length) && src.tramos && src.tramos.length) dest.tramos = src.tramos;
  if((!dest.opciones || !dest.opciones.length) && src.opciones && src.opciones.length) dest.opciones = src.opciones;
  if(!dest.opc_id && src.opc_id) dest.opc_id = src.opc_id;
  if((!dest.tardes || !dest.tardes.length) && src.tardes && src.tardes.length) dest.tardes = src.tardes;
  if(!dest.ts_resp && src.ts_resp) dest.ts_resp = src.ts_resp;
  if(!dest.rid && src.rid) dest.rid = src.rid;
  if(src.texto && dest.texto && /github\.com\//i.test(src.texto) && !/github\.com\//i.test(dest.texto) &&
     normTextoDedup(src.texto, src.clase || "") === normTextoDedup(dest.texto, dest.clase || "")){
    dest.texto = src.texto;
  }
}
function conservarFuera(previas, out, filas){
  previas = previas || [];
  if(!previas.length) return out;
  var nuevas = {}, nuevasRid = {}, nuevasCanon = {}, nuevasTurno = {};
  out.forEach(function(m){
    var fk = m.fila || m.id;
    if(fk) nuevas[fk] = m;
    if(m.rid) nuevasRid[(m.clase || "") + "|" + m.rid] = m;
    var tsRef = m.ts_envio || m.iso || "";
    var txtC = normTextoDedup(m.texto || "", m.clase || "");
    if(tsRef && txtC) nuevasCanon[(m.clase || "") + "|" + tsRef + "|" + hashTexto(txtC)] = m;
    var bt = m.clase === "yo" ? String(m.texto || "") : String(m.pregunta || "");
    if(tsRef && !_esPreguntaSintetica(bt)){
      var btNorm = normTextoDedup(bt, "yo");
      if(btNorm) nuevasTurno[(m.clase || "") + "|" + tsRef + "|" + hashTexto(btNorm)] = m;
    }
  });
  var quedan = previas.filter(function(m){
    if(!m || !m.fila) return false;
    var hit = nuevas[m.fila] || (m.rid ? nuevasRid[(m.clase || "") + "|" + m.rid] : null);
    if(hit){
      _enriquecerMsgHist(hit, m);
      return false;
    }
    var tsRef = m.ts_envio || m.iso || "";
    var txtC = normTextoDedup(m.texto || "", m.clase || "");
    var ck = (tsRef && txtC) ? ((m.clase || "") + "|" + tsRef + "|" + hashTexto(txtC)) : "";
    if(ck && nuevasCanon[ck]){
      _enriquecerMsgHist(nuevasCanon[ck], m);
      return false;
    }
    var bt = m.clase === "yo" ? String(m.texto || "") : String(m.pregunta || "");
    if(tsRef && !_esPreguntaSintetica(bt)){
      var btNorm = normTextoDedup(bt, "yo");
      var tk = btNorm ? ((m.clase || "") + "|" + tsRef + "|" + hashTexto(btNorm)) : "";
      if(tk && nuevasTurno[tk]){
        _enriquecerMsgHist(nuevasTurno[tk], m);
        return false;
      }
    }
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
  var RE_DERIVADO_WEB = ch.render.RE_DERIVADO_WEB;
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
  filas.forEach(function(f){
    var fila = filaId(f, t), filaTema = f.tema ? normTema(f.tema) : null;
    audSegsPoner(f.audios_seg);
    var pregRaw = String(f.pregunta || "");
    var esPrefijoPropia = /^\((aviso de [fc]laudio|menu de [fc]laudio|turno nocturno|tarea [^:()\s]+:)/.test(pregRaw);
    var origLow = String(f.origen || "").toLowerCase();
    var esOrigenUsuario = origLow === "web" || origLow === "telegram" || origLow === "whatsapp" || origLow === "tui" || origLow === "consola";
    var esOrigenInterno = origLow === "agente" || origLow === "sistema";
    var propia = f.fuente === "menu" || esPrefijoPropia || !!f.tarea || esOrigenInterno ||
        ((f.fuente === "tarea" || f.fuente === "aviso") && !esOrigenUsuario);
    if(f.pregunta && !propia) out.push({id: "h:" + fila + ":q", fila: fila + ":q", filaTema: filaTema,
                             clase: "yo", quien: QUIEN_F, texto: f.pregunta,
                             iso: f.ts, ts_resp: f.ts_llegada ? fecha(f.ts_llegada) : 0,
                             tema: t, explicito: true, disp: dispDe(f.desde) || null,
                             modo: modoDe(f.desde) || null});
    var r = String(f.respuesta || ""), mt = /^\s*\[([\w\/#-]+)\]\s*/.exec(r), tFila = t;
    if(/^aviso: /.test(r)) return;
    if(mt && esTema(mt[1])){
      var tagFila = normTema(mt[1]);
      if(t === AUTO && !deEstaTab(tagFila, t) && !deEstaTab(t, tagFila)) tFila = tagFila;
      r = r.slice(mt[0].length);
    }
    var lm = leerMeta(r), nodo = f.nodo || lm.meta.nodo || null;
    r = lm.cuerpo;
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
    var k = f.ts + "|" + hashTexto(r);
    var kRid = f.rid ? ("rid:" + f.rid) : "";
    if(r && !resp[k] && (!kRid || !resp[kRid])){
      resp[k] = true;
      if(kRid) resp[kRid] = true;
      out.push({id: "h:" + fila + ":r", fila: fila + ":r", filaTema: filaTema,
                clase: "agente", quien: QUIEN_AGENTE, texto: r, iso: f.ts_llegada || f.ts,
                srv: fecha(f.ts_llegada || f.ts),
                clave: "r:" + tFila + "|" + (f.ts_llegada || f.ts || "") + "|" + hashTexto(r),
                tema: tFila, explicito: true, tag: tFila, audio: (esPuente || derivA) ? null : (f.audio || null), nodo: nodo, tarea: f.tarea || null,
                ts_envio: f.ts || null,
                rid: f.rid || null,
                audios_seg: f.audios_seg || null,
                motor: f.motor || null, effort: f.effort || null, corrio: f.corrio || null,
                modelo: f.nodo && f.modelo ? modeloCorto(f.modelo) : (f.modelo ? modeloCorto(f.modelo) : null),
                duracion_s: f.duracion_s !== undefined ? f.duracion_s : null, cuello: f.cuello || null,
                derivado_a: derivA, derivado_de: derivDe,
                opciones: f.opciones || null, opc_id: f.opc_id || null, tramos: Array.isArray(f.tramos) && f.tramos.length ? f.tramos : null,
                pregunta: f.pregunta || null,
                tardes: Array.isArray(f.tardes) && f.tardes.length ? f.tardes : null});
      if(derivA && derivA !== t && typeof esTema === "function" && esTema(derivA) && f.ts){
        var srvMsD = fecha(f.ts_llegada || f.ts);
        if(srvMsD && Date.now() - srvMsD < 180000){
          var ckD = derivA + "|" + f.ts;
          if(!_derivRefrescadas[ckD]){
            _derivRefrescadas[ckD] = Date.now();
            var dks = Object.keys(_derivRefrescadas);
            if(dks.length > 200){
              dks.sort(function(a, b){ return (_derivRefrescadas[a] || 0) - (_derivRefrescadas[b] || 0); });
              dks.slice(0, dks.length - 200).forEach(function(dk){ delete _derivRefrescadas[dk]; });
            }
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
  if(filas.length){
    var mezCache = mezclarFilasDia(_filasCacheTab[t] || [], filas, true);
    _filasCacheTab[t] = mezCache.filas.slice(-100);
  }
  if(t === temaActivo() && $("tab-motor-fila")) refrescarUltimoCorrido(t);
  if(ctx.notiPush) setTimeout(refrescarNotiPush, 0);
  return out.length;
}

var chat404 = {};
var chatReqSeq = {};
var _derivRefrescadas = {};
function _claveFilaCruda(f){
  return (f && f.ts ? String(f.ts) : "") + "|" + hashTexto(String((f && f.pregunta) || "") + "\n" + String((f && f.respuesta) || ""));
}
function _claveFilaCanon(f){
  if(!f || !f.ts) return "";
  var p = normTextoDedup(f.pregunta || "", "yo");
  var r = normTextoDedup(f.respuesta || "", "agente");
  return String(f.ts) + "|" + hashTexto(p + "\n" + r);
}
function _claveTurnoCruda(f){
  var raw = String((f && f.pregunta) || "").trim();
  if(!f || !f.ts || _esPreguntaSintetica(raw)) return "";
  var p = normTextoDedup(raw, "yo");
  return p ? (String(f.ts) + "|" + hashTexto(p)) : "";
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
  if(!out.rid && vieja.rid) out.rid = vieja.rid;
  return out;
}
function mezclarFilasDia(prevFilas, nuevasFilas, desdeLan){
  prevFilas = Array.isArray(prevFilas) ? prevFilas : [];
  nuevasFilas = Array.isArray(nuevasFilas) ? nuevasFilas : [];
  if(!prevFilas.length) return {filas: nuevasFilas.slice(), conservoExtras: false};
  var porRid = {}, porId = {}, porCanon = {}, porTurno = {}, out = [];
  nuevasFilas.forEach(function(f){
    if(!f) return;
    var k = _claveFilaCruda(f), kc = _claveFilaCanon(f), kt = _claveTurnoCruda(f);
    var copy = Object.assign({}, f);
    if(copy.rid) porRid[copy.rid] = copy;
    porId[k] = copy;
    if(kc) porCanon[kc] = copy;
    if(kt) porTurno[kt] = copy;
    out.push(copy);
  });
  var conservoExtras = false;
  prevFilas.forEach(function(pf){
    if(!pf) return;
    var k = _claveFilaCruda(pf), kc = _claveFilaCanon(pf), kt = _claveTurnoCruda(pf);
    var hitExacto = porId[k] || null;
    if(hitExacto){
      var ix = out.indexOf(hitExacto);
      if(ix >= 0){
        var merged = _enriquecerFilaCruda(out[ix], pf);
        out[ix] = merged;
        porId[k] = merged;
        if(merged.rid) porRid[merged.rid] = merged;
        if(kc) porCanon[kc] = merged;
        if(kt) porTurno[kt] = merged;
      }
      return;
    }
    var hit = (pf.rid && porRid[pf.rid]) || (kc && porCanon[kc]) || (kt && porTurno[kt]) || null;
    if(hit){
      var ix2 = out.indexOf(hit);
      if(ix2 >= 0){
        var prefNueva = desdeLan ? !!String((out[ix2] && out[ix2].respuesta) || "").trim() : !String((pf && pf.respuesta) || "").trim();
        var merged2 = prefNueva ? _enriquecerFilaCruda(out[ix2], pf) : _enriquecerFilaCruda(pf, out[ix2]);
        out[ix2] = merged2;
        if(merged2.rid) porRid[merged2.rid] = merged2;
        if(kc) porCanon[kc] = merged2;
        if(kt) porTurno[kt] = merged2;
      }
      return;
    }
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
    if(prev && !viaLan && (prev.viaLan || (prev.n || 0) > (p.n || 0))){
      return;
    }
    porDia[p.dia] = pCopy;
  });
  var dias = Object.keys(porDia).sort().map(function(d){ return porDia[d]; });
  return Object.assign({}, nuevoIndex, {pedazos: dias});
}
var chatTabUltFetch = {}, CHAT_TAB_DEDUPE_MS = 5000;
function _marcarChatTabFetch(t){
  chatTabUltFetch[t] = {
    ts: Date.now(),
    sello: (ctx.nov && ctx.nov.sello) || "",
    seq: ctx.nov ? ctx.nov.seq : null,
    fseq: (ctx.nov && typeof ctx.nov.fseq === "number") ? ctx.nov.fseq : null,
    base: (lan && lan.base) || ""
  };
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
      if(etagPend && todosOk) etagChat[idx] = etagPend;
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
var chatIndexTema = {};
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
      if(n && !chat404[t] && t === temaActivo()){
        chat404[t] = true;
        notiLocal("fetch-chat", "no encuentro el historial de `" + t + "` (" + arch + " no está en el buzón): " +
                  "el panel queda vacío hasta que el server lo publique.", t);
      }
      return 0;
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
    if(esperaTabs().join(",") !== antes) pintarTabs();
    return chatIndex;
  }).catch(function(e){
    var m = (e && e.message) || "";
    if(/http 404/.test(m) || m === "401" || m === "freno"){ chatIndex = chatIndex || {}; return chatIndex; }
    throw e;
  });
}
function temasACargar(){
  var out = [];
  function sumar(t){ t = normTema(t); if(t && t !== AUTO && out.indexOf(t) < 0) out.push(t); }
  sumar(temaActivo());
  if(ctx.tabs.indexOf(AUTO) >= 0) Object.keys(chatIndex || {}).forEach(sumar);
  if(ctx.tabs.indexOf(AUTO) >= 0 && chatIndex && chatIndex[AUTO] && out.indexOf(AUTO) < 0) out.push(AUTO);
  ctx.tabs.forEach(sumar);
  return out;
}
var chatFalla = {};
function cargarChatTemaSuave(t){
  return cargarChatTema(t).then(function(n){
    if(chatFalla[t]){ delete chatFalla[t]; }
    return n;
  }, function(e){
    var m = (e && e.message) || "?";
    if(errRed(e)){ fallaRed("chat", e); return 0; }
    if(!chatFalla[t]){
      chatFalla[t] = m;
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
      if(chatPendiente()) mezclar();
      if(ch.render && typeof ch.render.precalentarDomPestanas === "function"){
        ch.render.precalentarDomPestanas(lote);
      }
      return sig();
    });
  }
  return sig();
}
function _cargarChatLoteLan(temasLote, nFilas){
  if(!lan || !lan.base || !ctx.token || ctx.apiStub || !temasLote.length) return Promise.resolve(null);
  var url = lan.base + "/chat/lote?temas=" + encodeURIComponent(temasLote.join(",")) + "&n=" + (nFilas || 80);
  return lanFetch(url, {headers: {"authorization": "Bearer " + ctx.token}, cache: "no-store"})
    .then(function(r){
      if(!r || !r.ok) return null;
      return typeof r.json === "function" ? r.json() : (r.json || null);
    })
    .then(function(j){
      if(!j || !j.ok || !j.temas || typeof j.temas !== "object") return null;
      if(ctx.nov){
        if(j.sello && ctx.nov.sello === null) ctx.nov.sello = j.sello;
        if(typeof j.seq === "number" && ctx.nov.seq === null) ctx.nov.seq = j.seq;
        if(typeof j.fseq === "number" && (ctx.nov.fseq === null || j.fseq > ctx.nov.fseq)) ctx.nov.fseq = j.fseq;
      }
      return j;
    })
    .catch(function(){ return null; });
}
function _aplicarLoteTemas(j, ordenTemas, alTenerActiva){
  var tAct = normTema(temaActivo()), total = 0, precal = [];
  var mapa = (j && j.temas) || {};
  function aplicarUno(t){
    var dT = mapa[t];
    if(!dT){
      if(!ctx.msgsHist[t]) ctx.msgsHist[t] = [];
      _marcarChatTabFetch(t);
      return 0;
    }
    delete chat404[t];
    if(chatFalla[t]) delete chatFalla[t];
    var cnt = recibirChat(t, {filas: dT.filas || [], clear_ts: dT.clear_ts, clear_epoch: dT.clear_epoch});
    _marcarChatTabFetch(t);
    if(t !== tAct) precal.push(t);
    return cnt;
  }
  if(ordenTemas.indexOf(tAct) >= 0){
    total += aplicarUno(tAct);
    mezclar();
    if(typeof alTenerActiva === "function") alTenerActiva();
  }
  ordenTemas.forEach(function(t){
    if(t === tAct) return;
    total += aplicarUno(t);
  });
  Object.keys(mapa).forEach(function(tExtra){
    var tn = normTema(tExtra);
    if(tn && ordenTemas.indexOf(tn) < 0){
      total += aplicarUno(tn);
    }
  });
  if(Array.isArray(j.activos_sv2) && ch.vuelo && typeof ch.vuelo.vueloDesdeStream === "function"){
    j.activos_sv2.forEach(function(mSv2){
      if(mSv2 && mSv2.pestana) ch.vuelo.vueloDesdeStream(mSv2.pestana, mSv2);
    });
  }
  mezclar();
  chatCacheGuardarPronto();
  if(precal.length && ch.render && typeof ch.render.precalentarDomPestanas === "function"){
    ch.render.precalentarDomPestanas(precal);
  }
  return total;
}
function cargarChat(alTenerActiva){
  var iniciales = temasACargar(), vistosT = {}, tAct = normTema(temaActivo());
  iniciales.forEach(function(t){ vistosT[t] = true; });
  if(lan && lan.base && ctx.token && !ctx.apiStub && iniciales.length){
    return _cargarChatLoteLan(iniciales, 80).then(function(jLote){
      if(!jLote) return _cargarChatClasico(iniciales, vistosT, tAct, alTenerActiva);
      var tot0 = _aplicarLoteTemas(jLote, iniciales, alTenerActiva);
      return cargarChatIndex().then(function(idx){
        delete chatFalla[CHAT_INDEX];
        var extras = temasACargar().filter(function(t){ return !vistosT[t]; });
        // Precalentar tambien en background las 6 pestañas cerradas mas recientes del indice para que `+` sea instantaneo
        if(idx && typeof idx === "object"){
          var recientesCerradas = Object.keys(idx)
            .map(normTema)
            .filter(function(t){ return t && t !== AUTO && !vistosT[t] && extras.indexOf(t) < 0 && !ctx.msgsHist[t]; })
            .sort(function(a, b){
              var ta = String((idx[a] && idx[a].ts) || ""), tb = String((idx[b] && idx[b].ts) || "");
              return tb.localeCompare(ta);
            })
            .slice(0, 6);
          extras = extras.concat(recientesCerradas);
        }
        if(!extras.length) return tot0;
        return _cargarChatLoteLan(extras, 60).then(function(jEx){
          if(jEx) return tot0 + _aplicarLoteTemas(jEx, extras, null);
          return _bajarEnLotes(extras, 3).then(function(ns){
            return tot0 + (ns || []).reduce(function(a, b){ return a + (b || 0); }, 0);
          });
        });
      }, function(e){
        if(errRed(e)) fallaRed("chat", e);
        return tot0;
      });
    });
  }
  return _cargarChatClasico(iniciales, vistosT, tAct, alTenerActiva);
}
function _cargarChatClasico(iniciales, vistosT, tAct, alTenerActiva){
  var tieneAct = iniciales.indexOf(tAct) >= 0;
  var otras = iniciales.filter(function(t){ return t !== tAct; });
  var pAct = tieneAct
    ? cargarChatTemaSuave(tAct).then(function(n){
        mezclar();
        if(typeof alTenerActiva === "function") alTenerActiva();
        return [n];
      })
    : Promise.resolve([]);
  var pResto = pAct.then(function(){
    var tamLote = (lan && lan.base) ? 4 : 2;
    var pOtras = otras.length ? _bajarEnLotes(otras, tamLote) : Promise.resolve([]);
    var pIdx = cargarChatIndex().then(function(idx){ delete chatFalla[CHAT_INDEX]; return idx; }, function(e){
      if(errRed(e)) fallaRed("chat", e);
      else if(!chatFalla[CHAT_INDEX]){
        chatFalla[CHAT_INDEX] = true;
        var m = (e && e.message) || "?";
        if(m !== "401" && m !== "freno") notiLocal("fetch-chat", "no pude bajar el índice del chat (" + m + ").", null);
      }
      return chatIndex || {};
    }).then(function(){
      var extras = temasACargar().filter(function(t){ return !vistosT[t]; });
      if(!extras.length) return [];
      return _bajarEnLotes(extras, tamLote);
    });
    return Promise.all([pOtras, pIdx]).then(function(r){ return (r[0] || []).concat(r[1] || []); });
  });
  return Promise.all([pAct, pResto]).then(function(res){
    var ns = (res[0] || []).concat(res[1] || []);
    return ns.reduce(function(a, b){ return a + (b || 0); }, 0);
  });
}
function chatDeTab(tema){
  var t = normTema(tema);
  if(!ctx.token || t === AUTO) return Promise.resolve(0);
  var ultF = chatTabUltFetch[t];
  if(ultF && lan && lan.base && ctx.nov && ctx.nov.on && ctx.nov.sello && ctx.msgsHist[t]
     && ultF.base === lan.base && ultF.sello === ctx.nov.sello && ultF.seq === ctx.nov.seq
     && (ctx.nov.fseq === null || ultF.fseq === ctx.nov.fseq)){
    return Promise.resolve(ctx.msgsHist[t].length);
  }
  if(ultF && ctx.msgsHist[t] && !vueloDe(t) && (Date.now() - ultF.ts) < CHAT_TAB_DEDUPE_MS){
    return Promise.resolve(ctx.msgsHist[t].length);
  }
  return cargarChatTemaSuave(t).then(function(n){
    if(mezclarSiFalta()){
      var actNow = normTema(temaActivo());
      if(actNow === AUTO || deEstaTab(t, actNow)){
        var pego = seguirAlFinal();
        render();
        if(pego) alFinal(); else irDonde();
      } else if(ch.render && typeof ch.render.precalentarTab === "function"){
        ch.render.precalentarTab(t);
      }
    }
    return n;
  });
}

// ---------- fallos de red fuera del chat (4214) ----------
var RED_AVISO_MS = 90000;
var red = {caida: 0, fallos: 0, noti: null, ult: 0};
function fallaRed(ambito, e){
  if(!ruidoso(e)) return;
  if(!errRed(e) && !sinRed()){
    notiLocal("sync-" + ambito, ambito + ": " + e.message, null, "amarillo");
    return;
  }
  var ahora = Date.now();
  if(red.caida && ahora - red.ult > RED_AVISO_MS * 2){ red.caida = 0; red.fallos = 0; }
  if(!red.caida) red.caida = ahora;
  red.fallos++; red.ult = ahora;
  if(ahora - red.caida < RED_AVISO_MS) return;
  var txt = "sin conexión con el server desde las " + hhmmBA(red.caida) + ": " + red.fallos +
            " pedidos fallaron. reintento solo al volver la red o la pestaña.";
  var n = red.noti ? ctx.notisLocales.filter(function(x){ return x.id === red.noti; })[0] : null;
  if(n){ if(n.texto !== txt){ n.texto = txt; pintarAvisos(); } }
  else red.noti = notiLocal("red", txt, null, "naranja");
}
function redVolvio(){
  if(!red.caida && !red.noti) return;
  red.caida = 0; red.fallos = 0;
  if(red.noti){ var id = red.noti; red.noti = null; notiLocalCerrar(id); }
  if(lan.base){ try{ reintentarImagenesRotas(false); }catch(x){} }
}
function redProbar(){
  if(!ctx.token || document.hidden) return Promise.resolve(false);
  lan.ult = 0;
  return probarLan().then(function(){ return sincronizar(false); })
    .then(function(){ return true; }, function(e){ fallaRed("sync", e); return false; });
}

    function init() {
      try{ chatClearMap = JSON.parse(localStorage.getItem(CHAT_CLEAR_LS) || "{}") || {}; }catch(x){ chatClearMap = {}; }
      window.addEventListener("online", function(){ redProbar(); });
    }

    var apiObj = {
      init: init,
      agregar: agregar,
      archivoChat: archivoChat,
      cargarChat: cargarChat,
      cargarChatTema: cargarChatTema,
      cargarChatTemaSuave: cargarChatTemaSuave,
      cargarComentarios: cargarComentarios,
      cargarEstado: cargarEstado,
      chatCacheLeer: chatCacheLeer,
      chatClearInfo: chatClearInfo,
      chatClearMs: chatClearMs,
      chatDeTab: chatDeTab,
      chatFalla: function(){ return chatFalla; },
      chatFallas: function(){ return Object.keys(chatFalla); },
      chatIndexPoner: function(idx){ chatIndex = idx || {}; pintarTabs(); return chatIndex; },
      chatPed: function(t){ return chatPed[normTema(t)] || null; },
      chatPendiente: chatPendiente,
      conservarFuera: conservarFuera,
      crudo: crudo,
      dirChat: dirChat,
      esCmdClearWeb: esCmdClearWeb,
      fallaRed: fallaRed,
      juntarPedazos: juntarPedazos,
      limpiarPestana: limpiarPestana,
      mezclarFilasDia: mezclarFilasDia,
      mezclarSiFalta: mezclarSiFalta,
      novedadesArrancar: novedadesArrancar,
      novedadesParar: novedadesParar,
      pedazosFaltan: pedazosFaltan,
      recibirChat: recibirChat,
      redAvisoMs: function(v){ if(v != null) RED_AVISO_MS = +v; return RED_AVISO_MS; },
      redProbar: redProbar,
      redVolvio: redVolvio,
      slugChat: slugChat,
      temasACargar: temasACargar
    };
    Object.defineProperties(apiObj, {
      CHAT_CLEAR_LS: { get: function(){ return CHAT_CLEAR_LS; }, set: function(v){ CHAT_CLEAR_LS = v; }, enumerable: true },
      chatClearMap: { get: function(){ return chatClearMap; }, set: function(v){ chatClearMap = v; }, enumerable: true },
      chatIndex: { get: function(){ return chatIndex; }, set: function(v){ chatIndex = v; }, enumerable: true },
      chatMezclado: { get: function(){ return chatMezclado; }, set: function(v){ chatMezclado = v; }, enumerable: true },
      chatReqSeq: { get: function(){ return chatReqSeq; }, set: function(v){ chatReqSeq = v; }, enumerable: true },
      chatSello: { get: function(){ return chatSello; }, set: function(v){ chatSello = v; }, enumerable: true },
      chatTabUltFetch: { get: function(){ return chatTabUltFetch; }, set: function(v){ chatTabUltFetch = v; }, enumerable: true },
      chatUlt: { get: function(){ return chatUlt; }, set: function(v){ chatUlt = v; }, enumerable: true },
      etagChat: { get: function(){ return etagChat; }, set: function(v){ etagChat = v; }, enumerable: true },
      red: { get: function(){ return red; }, set: function(v){ red = v; }, enumerable: true }
    });
    return apiObj;
  }

  root.FlosChatSync = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
