// API GitHub, transporte LAN primero, subidas/bajadas de buzon, sync/tick/polling, auto-actualizacion por partes, login y modales del board (Ola 3 modularizacion).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosApiRed y recibe sus dependencias del shell via crear(ctx).
(function (root) {
  "use strict";

  function crear(ctx) {
    var _ctx = ctx;
    var $ = ctx.$, API = ctx.API, DISPOSITIVO = ctx.DISPOSITIVO, REPO = ctx.REPO, U = ctx.U, lista = ctx.lista, login = ctx.login, txt = ctx.txt;
    var activarPush = ctx.activarPush, actuar = ctx.actuar, alFinal = ctx.alFinal, alternarTema = ctx.alternarTema, arrancar = ctx.arrancar, asegurarPestanasEnCurso = ctx.asegurarPestanasEnCurso;
    var borradorDe = ctx.borradorDe, cargarCfgMotor = ctx.cargarCfgMotor, cargarChat = ctx.cargarChat, cargarComentarios = ctx.cargarComentarios, cargarEstado = ctx.cargarEstado, cargarTabs = ctx.cargarTabs;
    var cargarVideos = ctx.cargarVideos, cargarVotaciones = ctx.cargarVotaciones, cargarWidgets = ctx.cargarWidgets, cerrarModal = ctx.cerrarModal, chatPendiente = ctx.chatPendiente, clonPendFlush = ctx.clonPendFlush;
    var clonesPedir = ctx.clonesPedir, colaReanudar = ctx.colaReanudar, colaVieja = ctx.colaVieja, errRed = ctx.errRed, fallaRed = ctx.fallaRed, firmaLayout = ctx.firmaLayout;
    var fmtTiempo = ctx.fmtTiempo, guardarBorrador = ctx.guardarBorrador, guardarCache = ctx.guardarCache, guardarCacheYa = ctx.guardarCacheYa, guardarLayout = ctx.guardarLayout, guardarPosicion = ctx.guardarPosicion;
    var guardarVista = ctx.guardarVista, guardarWset = ctx.guardarWset, hayVuelos = ctx.hayVuelos, irDonde = ctx.irDonde, layoutActual = ctx.layoutActual, mezclar = ctx.mezclar;
    var notificarStream = ctx.notificarStream, novedadesArrancar = ctx.novedadesArrancar, novedadesParar = ctx.novedadesParar, ocultoW = ctx.ocultoW, pintarModal = ctx.pintarModal, pintarWidgets = ctx.pintarWidgets;
    var ponerTabs = ctx.ponerTabs, pushTexto = ctx.pushTexto, pushVisto = ctx.pushVisto, redProbar = ctx.redProbar, redVolvio = ctx.redVolvio, reintentarImagenesRotas = ctx.reintentarImagenesRotas;
    var render = ctx.render, repintarMod = ctx.repintarMod, restaurarVistas = ctx.restaurarVistas, ruidoso = ctx.ruidoso, seguirAlFinal = ctx.seguirAlFinal, selTxViva = ctx.selTxViva;
    var sinRed = ctx.sinRed, sistema = ctx.sistema, swapCss = ctx.swapCss, temaActivo = ctx.temaActivo, ticAlgunaVisible = ctx.ticAlgunaVisible, ticketsFresco = ctx.ticketsFresco;
    var vaciarSalida = ctx.vaciarSalida, vueloDe = ctx.vueloDe, vueloHidratarSiFalta = ctx.vueloHidratarSiFalta;

var issueUlt = 0, issueEnVuelo = null;
function cargarIssue(forzar){
  if(!forzar && Date.now() - issueUlt < 300000) return Promise.resolve(false);
  if(issueEnVuelo) return issueEnVuelo;
  issueUlt = Date.now();
  issueEnVuelo = api("GET", "/repos/" + REPO + "/contents/buzon.json", null, null, "application/vnd.github.raw+json")
    .then(function(r){
      var n = r && r.json && parseInt(r.json.issue, 10);
      if(!n || n === ctx.ISSUE) return false;
      ctx.ISSUE = n; etagCom = null; etagIssue = null;
      try{ localStorage.setItem("agente_issue", String(n)); }catch(x){}
      return true;
    })
    .catch(function(){ return false; })
    .then(function(c){ issueEnVuelo = null; return c; });
  return issueEnVuelo;
}
var urlSucia = null;    // el token llego por la url (mala idea): lo saco y aviso
var rescatePendiente = null;   // código de un solo uso llegado por `#rescate=...` (se limpia de la URL al instante)
// mensajes de facundo que github freno: quedan aca (y en localStorage) y salen solos al levantar el freno
var salida = (function(){ try{ return JSON.parse(localStorage.getItem("agente_salida") || "[]"); }catch(x){ return []; } })();
// el historial de cada pestaña ya no sale de los comentarios: lo publica el daemon entero por tema
// (`chat/<tema>.json`). el poll de comentarios solo cubre la franja reciente -lo que todavia no se
// publico y lo que el daemon contesta sin modelo (`status`, `cola`, `op N X`), que no va al log de
// chat-. `?h=<horas>` para agrandarla a mano.
var qs = new URLSearchParams(location.search);
var horas = parseFloat(qs.get("h")) || 3;
var ultimoIso = null;   // created_at del comentario mas nuevo cargado (el poll pide desde ahi)
var etagCom = null, etagIssue = null, etagWid = null;
var widUlt = 0, widDatos = null;
var enPausa = false;
var timer = null;
// 2149 {pestana}: render incremental por id de mensaje. antes esto era `lista.innerHTML = ""` + `msgs.forEach`,
// o sea rearmar cientos de burbujas (markdown, cajas, drafts, players) en el hilo principal en CADA tick de 30 s,
// en cada respuesta y en cada toque de pestaña: 1 a 2 segundos con la interfaz congelada. ahora cada nodo lleva
// su `data-clave` (el id del mensaje) y su `data-firma` (todo lo que se pinta de el): el que no cambio se reusa
// tal cual -ni se toca el dom-, el que cambio se rehace solo el, el que ya no va se saca y el orden se arregla
// moviendo lo justo. si no cambio nada, `sincronizarLista` no escribe una sola vez en el dom.
// [extraido a web/modulos/chat.js]

// ---------- api ----------
// cuanto frenar ante un 403/429 de github (0 = no es limite, ej un 403 de permisos). el limite
// SECUNDARIO ("secondary rate limit", "content creation") sin retry-after se reintenta a los 60 s: el
// `x-ratelimit-reset` es del primario y mandaba a esperar 900 s (2026-09-12 16:04).
function limiteGithub(status, headers, msg){
  if(status !== 403 && status !== 429) return null;
  var resta = headers.get("x-ratelimit-remaining");
  var reset = parseInt(headers.get("x-ratelimit-reset"), 10);
  var reint = parseInt(headers.get("retry-after"), 10);
  var secundario = /secondary rate limit|content creation|abuse/i.test(msg || "");
  if(!secundario && resta !== "0" && !(reint > 0) && status !== 429) return null;
  var seg = reint > 0 ? reint
          : (!secundario && resta === "0" && reset) ? reset - Math.floor(Date.now() / 1000)
          : 60;
  return {seg: seg, secundario: secundario || resta !== "0"};
}
var frenoMotivo = "", frenoPrimario = false;
function frenar(seg, motivo, callado, esPrimario){   // callado: el que llama avisa (el envio dice "quedó guardado")
  seg = Math.max(20, Math.min(Math.round(seg), 900));
  ctx.frenoHasta = Date.now() + seg * 1000;
  frenoMotivo = motivo || "";
  frenoPrimario = esPrimario !== undefined ? !!esPrimario : /sin cuota/i.test(frenoMotivo);
  if(!callado && Date.now() - ctx.avisoFreno > 60000){
    ctx.avisoFreno = Date.now();
    var cabF = frenoPrimario
      ? "github agotó la cuota por hora de este token (" + (frenoMotivo || "403 sin cuota") + "). "
      : "github frenó las escrituras de este token (" + (frenoMotivo || "límite secundario") + "): muchas escrituras seguidas al buzón. ";
    sistema(cabF + "vuelvo a intentar en " + fmtTiempo(seg) +
            (salida.length ? "; tu mensaje quedó guardado y se manda solo." : "."), "error");
  }
  reprogramar();
}
// ---------- lan primero (facundo, 2026-09-13) ----------
// "siempre que haya una comunicacion que sea en lan, intentar hacerla por lan primero. envio una screenshot, eso
// no deberia viajar por internet al pedo". al cargar y cada 60 s se prueba (1 s por candidato) el endpoint del
// daemon (`recetas/chat_lan.py`): el https de `tailscale serve` y, si el board se abrio por http desde el server,
// ese mismo origen. si contesta, TODO va por ahi: el poll (comentarios, estado, widgets, chat), el envio, la
// subida de fotos y audios y la bajada de imagenes. si una llamada falla, cae al buzon de github en el acto.
// el http de la lan no se prueba desde github pages: es mixed content y el navegador lo bloquea igual.
var LAN_PUERTO = 8781, LAN_PROBE_MS = 1000, LAN_CADA = 60000, LAN_FETCH_MS = 20000;
// 3816 {foto-409-sync-cola}: con la cola marcada `sin sync` (el buzon dejo de publicar) la lan se vuelve a probar cada 15 s
// en vez de cada 60: es el camino que la trae fresca, y esperar un minuto entero para enterarse de que volvio es lo que
// dejaba la caja congelada de mas
var LAN_CADA_VIEJA = 15000;
// nube (orden 1668, facundo 2026-09-15): por internet el board habla con claudio-nube (caddy -> tailscale -> el
// mismo endpoint del server) antes que con el buzon de github. se prueba despues de la lan/tailscale, con 3 s de
// tope (`ms`); si no contesta, el buzon como siempre. el cartel `#via` del header dice por donde va.
var NUBE_URL = "https://138-201-172-113.sslip.io", NUBE_PROBE_MS = 3000;
var LAN_DEFAULT = [{via: "tailscale", url: "https://claudio.taile8a6a7.ts.net"}, {via: "nube", url: NUBE_URL, ms: NUBE_PROBE_MS}];
var RE_LAN_MARCA = /\n?<!--lan:([\w-]{6,40})(?: atendido:[\w-]+)?-->/;
var lan = {base: null, via: "buzón", ult: 0, probando: null, fallas: 0};
// {chat-celu-instantaneo} (facundo, 2026-11-26): el server avisa por long-poll (`GET /chat/novedades`) apenas entra un
// mensaje por `/msg` o cambia una charla; el board lo pinta en el acto en vez de esperar al tick de 30 s o a que el
// mensaje suba al buzon (que ocurria DESPUES de la respuesta). `lidsPropios` = lo que mande yo: ya esta pintado.
var nov = {seq: null, fseq: null, sello: null, ctl: null, on: false, gen: 0, falla: 0, apagadoHasta: 0}, lidsPropios = {};
var lanMsgs = {};          // lid -> true: salio por la lan, su copia del buzon no se pinta dos veces
var lanStub = null;        // `prueba_web_tabs` simula el endpoint vivo o caido
function lanFetch(url, opts){
  return (lanStub ? Promise.resolve().then(function(){ return lanStub(url, opts || {}); }) : fetch(url, opts))
    .then(function(r){ lan.fallas = 0; redVolvio(); return r; });   // 4214: una respuesta = la red volvio
}
function lanCandidatos(){
  var c = [], extra = [];
  if(location.protocol === "http:" && location.port === String(LAN_PUERTO)) c.push({via: "lan", url: location.origin});
  try{ extra = JSON.parse(localStorage.getItem("agente_lan") || "[]") || []; }catch(x){}
  LAN_DEFAULT.concat(extra).forEach(function(e){
    if(!e || !e.url) return;
    if(/^http:/.test(e.url) && location.protocol !== "http:") return;   // desde https o file:// no llega
    var url = String(e.url).replace(/\/+$/, "");
    for(var i = 0; i < c.length; i++) if(c[i].url === url) return;
    c.push({via: e.via || "tailscale", url: url, ms: e.ms || (e.via === "nube" ? NUBE_PROBE_MS : 0)});
  });
  // la nube es el ultimo recurso antes del buzon: la lan y tailscale van primero, anunciadas o no
  c.sort(function(a, b){ return (a.via === "nube" ? 1 : 0) - (b.via === "nube" ? 1 : 0); });
  return c;
}
// `widgets.json` trae `lan.endpoints` (lo arma el daemon con tailscale serve y la ip de casa)
function lanAnuncio(d){
  var eps = d && d.lan && d.lan.endpoints;
  if(!eps) return;
  try{ localStorage.setItem("agente_lan", JSON.stringify(eps)); }catch(x){}
}
// por donde habla el board (lan primero). desde la 1166 no hay cartel en el header: lo dice el menu del nodo
// server ("habla por: ..."), y si ese menu esta abierto se repinta con el camino nuevo.
function viaTexto(){ return lan.base ? lan.via + (lan.sinGithub ? " (sin github)" : "") : "buzón"; }
// 1794 (facundo, 2026-09-16: "no lo quiero ver"): el cartel `#via` (1668: `lan` / `nube` / `buzón`) ya no se pinta en
// la cabecera. la deteccion de la via sigue igual (la usan `chat_lan.respaldo_github` y el menu del nodo server):
// queda en `window.__agente.lan().texto` y en el `title` de la cabecera, solo para debug.
function pintarVia(){
  var cab = $("cabecera");
  if(cab) cab.title = "el board habla por: " + viaTexto();
  if(_ctx.modalAbierto && _ctx.modalAbierto.nodoId === "server" && _ctx.modalAbierto.reabrir) _ctx.modalAbierto.reabrir();
}
// Helper unico para mezclar + renderizar + conservar ancla/scroll cuando llegan novedades del chat
function pintarChatSiCambio(primera){
  if(!chatPendiente()) return;
  var pego = primera || seguirAlFinal();
  mezclar(); render();
  if(primera) irDonde();
  else if(pego) alFinal();
  else restaurarVistas();
}
function lanPoner(x){
  var antes = lan.base;
  lan.base = x ? x.url : null;
  lan.via = x ? (x.via || "lan") : "buzón";
  if(lan.base) lan.fallas = 0;
  // los etag del endpoint y los de github no se mezclan
  if(antes !== lan.base){
    etagCom = null; etagWid = null; etagIssue = null; _ctx.etagChat = {}; _ctx.etagEstado = null; _ctx.chatTabUltFetch = {};
    Object.keys(_ctx.vuelos).forEach(function(k){ if(_ctx.vuelos[k]) _ctx.vuelos[k].etag = null; });
    lan.sinGithub = false;
  }
  if(antes !== lan.base){ novedadesParar(); nov.seq = null; nov.fseq = null; nov.sello = null; }
  if(lan.base) novedadesArrancar();
  pintarVia();
  if(lan.base && antes !== lan.base) clonPendFlush().then(clonesPedir, clonesPedir);
  if(lan.base && antes !== lan.base){
    try{ colaReanudar(); }catch(x){}
    // Solo bajar chat/widgets extra si NO hay ya una sincronizacion en vuelo (evita triple-fetch de arranque)
    if(!lanStub && ctx.token && !syncEnVuelo){
      if(typeof cargarChat === "function"){
        _ctx.chatUlt = Date.now();
        var pintarTrasLan = function(){ pintarChatSiCambio(false); };
        cargarChat(pintarTrasLan).then(function(){
          pintarTrasLan();
          if(!vueloDe(temaActivo())) vueloHidratarSiFalta();
        }).catch(function(e){ fallaRed("chat", e); });
      }
      if(typeof cargarWidgets === "function"){
        widUlt = 0;
        cargarWidgets().catch(function(e){
          if(errRed(e) || sinRed()) fallaRed("widgets", e);
        });
      }
    }
  }
  if(lan.base && antes !== lan.base && lista){
    try{ reintentarImagenesRotas(true); }catch(x){}
    try{ cargarVideos(lista); }catch(x){}
  }
  if(antes !== lan.base) notificarStream("lan");
}
function probarLan(){
  if(!ctx.token && !lanStub) return Promise.resolve(null);
  if(lan.probando) return lan.probando;
  lan.ult = Date.now();
  var cands = lanCandidatos(), i = 0;
  function sig(){
    if(i >= cands.length){ lanPoner(null); return null; }
    var c = cands[i++];
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    return new Promise(function(ok, mal){
      var t = setTimeout(function(){ if(ctl) ctl.abort(); mal(new Error("timeout")); }, c.ms || LAN_PROBE_MS);
      lanFetch(c.url + "/ping", {headers: {"authorization": "Bearer " + ctx.token}, cache: "no-store",
                                 signal: ctl ? ctl.signal : undefined})
        .then(function(r){ clearTimeout(t); ok(r); }, function(e){ clearTimeout(t); mal(e); });
    }).then(function(r){
      if(!r || !r.ok) throw new Error("http " + (r && r.status));
      return r.json();
    }).then(function(j){
      if(!j || !j.ok) throw new Error("no");
      lanPoner({url: c.url, via: j.via === "local" ? "lan" : (j.via || c.via)});
      return lan.base;
    }).catch(function(){ return sig(); });
  }
  lan.probando = sig().then(function(v){ lan.probando = null; return v; },
                            function(){ lan.probando = null; return null; });
  return lan.probando;
}
// [extraido a web/modulos/chat.js]
// ---------- audio en curso: el daemon no reinicia mientras grabo o sube (facundo, 2026-09-14) ----------
// un reinicio del daemon a mitad de un audio te come el mensaje (y el microfono queda abierto del otro lado).
// mientras el micro esta abierto (`grabando`) o el m4a viaja (`subiendo`) se avisa al endpoint de la lan y se
// renueva cada OCUPADO_RENUEVA ms: si el navegador se cierra, el flag vence solo en el server (nunca frena mas
// que su tope). sin endpoint lan (solo buzon) no hay por donde avisar: el reinicio no espera.
var OCUPADO_RENUEVA = 10000, ocupadoTimers = {};
function pingOcupado(que, on){
  if(!lan.base || (!ctx.token && !lanStub)) return Promise.resolve(false);
  return lanFetch(lan.base + "/ping?ocupado=" + encodeURIComponent(que) + "&on=" + (on ? "1" : "0"),
                  {headers: {"authorization": "Bearer " + ctx.token}, cache: "no-store", keepalive: true})
    .then(function(r){ return !!(r && r.ok); }, function(){ return false; });
}
function marcarOcupado(que, on){
  if(ocupadoTimers[que]){ clearInterval(ocupadoTimers[que]); delete ocupadoTimers[que]; }
  if(on) ocupadoTimers[que] = setInterval(function(){ pingOcupado(que, true); }, OCUPADO_RENUEVA);
  if(on && !lan.base) return probarLan().then(function(){ return pingOcupado(que, true); });
  return pingOcupado(que, on);
}

function lanRuta(metodo, ruta){
  var pre = "/repos/" + REPO + "/";
  if(ruta.indexOf(pre) !== 0) return false;
  var resto = ruta.slice(pre.length);
  if(metodo === "GET") return /^(contents\/|issues\/\d+(\/comments)?(\?|$))/.test(resto);
  return metodo === "POST" && resto === "issues/" + ctx.ISSUE + "/comments";
}
function lidNuevo(){ return "w" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function apiLan(metodo, ruta, cuerpo, etag, accept){
  var h = {"authorization": "Bearer " + ctx.token, "accept": accept || "application/vnd.github+json"};
  var url = lan.base + ruta, opts = {method: metodo, headers: h, cache: "no-store"}, lid = null;
  function caido(motivo){ var e = new Error("lan: " + motivo); e.lanCaido = true; e.lid = lid; return e; }
  if(metodo === "POST"){
    lid = lidNuevo();
    lidsPropios[lid] = true;   // {chat-celu-instantaneo}: el aviso del server no lo repinta en este board
    url = lan.base + "/msg";
    h["content-type"] = "application/json";
    opts.body = JSON.stringify({body: cuerpo.body, lid: lid});
  }
  if(etag) h["if-none-match"] = etag;
  var ctl = typeof AbortController !== "undefined" ? new AbortController() : null, tmo = null;
  if(ctl){ opts.signal = ctl.signal; tmo = setTimeout(function(){ ctl.abort(); }, LAN_FETCH_MS); }
  return lanFetch(url, opts).then(function(r){
    if(tmo) clearTimeout(tmo);
    if(r.status === 304) return {status: 304};
    // modo minimo (orden 1096): el server vive pero github no contesta. no es la lan caida: "nada nuevo" y se
    // sigue por el endpoint (widgets, charla y envio no dependen de github)
    if(r.status === 503 && r.headers && r.headers.get && r.headers.get("x-claudio-sin-github")){
      if(!lan.sinGithub){ lan.sinGithub = true; pintarVia(); }
      return {status: 304, sinGithub: true};
    }
    if(lan.sinGithub && r.ok && metodo === "GET" && /\/issues\//.test(ruta)){ lan.sinGithub = false; pintarVia(); }
    // 2026-12-21: un 404 (ej. chat/estado-*.json sin vuelo o pestaña nueva) es respuesta valida del
    // server LAN vivo (que ya proxiea a GitHub lo no-local): NUNCA desconectar la LAN ni matar /chat/novedades.
    if(r.status === 404) throw new Error("http 404");
    if(!r.ok) throw caido("http " + r.status);
    return r.json().then(function(j){
      if(lid && j && j.lid) lanMsgs[j.lid] = true;
      return {status: r.status, json: j, etag: r.headers && r.headers.get ? r.headers.get("etag") : null, viaLan: true};
    });
  }, function(e){ if(tmo) clearTimeout(tmo); throw caido((e && e.message) || "sin respuesta"); });
}
// Espera a que el endpoint LAN/Tailscale/nube resuelva antes de caer a GitHub (cuando `respaldo_github`
// esta activo las imagenes y audios nuevos viven en el server, no en el buzon). Comparte `lan.probando`
// si ya hay un probe en vuelo y nunca bloquea sin token ni `lanStub`.
function esperarLanAdjunto(forzar){
  if(lan.base) return Promise.resolve(lan.base);
  if(!ctx.token && !lanStub) return Promise.resolve(null);
  if(lan.probando) return lan.probando.catch(function(){ return null; });
  if(forzar || !lan.ult || (Date.now() - lan.ult) > LAN_CADA_VIEJA){
    return probarLan().catch(function(){ return null; });
  }
  return Promise.resolve(null);
}
// bytes de `img/...`, `audio/...` o `video/...`: del endpoint si esta (esperando `probarLan` al arrancar),
// si no (o si no lo tiene) del buzon
function bajarBlob(repo){
  var qs = "";
  var qidx = (repo || "").indexOf("?");
  var rutaRepo = repo || "";
  if(qidx >= 0){
    qs = rutaRepo.substring(qidx);
    rutaRepo = rutaRepo.substring(0, qidx);
  }
  function github(lanErr, sinLan){
    if(!ctx.token){
      if(lanErr && lanErr.transitorio) return Promise.reject(lanErr);
      return Promise.reject(new Error("401"));
    }
    var ruta = API + "/repos/" + REPO + "/contents/" + rutaRepo.split("/").map(encodeURIComponent).join("/");
    return fetch(ruta, {headers: {"authorization": "Bearer " + ctx.token, "accept": "application/vnd.github.raw"}})
      .then(function(r){
        if(!r.ok){
          var e = new Error("http " + r.status);
          if(lanErr && lanErr.transitorio && r.status === 404){
            e = new Error(lanErr.message || ("http " + r.status));
            e.transitorio = true;
          } else if(sinLan && r.status === 404){
            e.sinLan = true;
          }
          throw e;
        }
        return r.blob();
      });
  }
  function fetchLanConTimeout(url){
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null, tmo = null;
    var opts = {headers: {"authorization": "Bearer " + ctx.token}, cache: "no-store"};
    if(ctl){ opts.signal = ctl.signal; tmo = setTimeout(function(){ ctl.abort(); }, LAN_FETCH_MS); }
    return lanFetch(url, opts).then(function(r){
      if(tmo) clearTimeout(tmo);
      if(!r.ok){
        var err = new Error("http " + r.status);
        if(r.status >= 500 || r.status === 429 || r.status === 408) err.transitorio = true;
        throw err;
      }
      return r.blob();
    }, function(e){
      if(tmo) clearTimeout(tmo);
      var err = (e instanceof Error) ? e : new Error(String(e || "sin respuesta"));
      err.transitorio = true;
      throw err;
    });
  }
  var esVid = /^video\//.test(rutaRepo);
  if(esVid){
    return esperarLanAdjunto(false).then(function(){
      if(!lan.base) throw new Error("hace falta conexión LAN para ver el video");
      return fetchLanConTimeout(lan.base + "/" + rutaRepo.split("/").map(encodeURIComponent).join("/") + qs);
    });
  }
  if(!/^(img|audio)\//.test(rutaRepo)) return github(null, false);
  return esperarLanAdjunto(false).then(function(){
    if(!lan.base) return github(null, true);
    return fetchLanConTimeout(lan.base + "/" + rutaRepo.split("/").map(encodeURIComponent).join("/") + qs)
      .catch(function(lanErr){ return github(lanErr, false); });
  });
}

// `recetas/prueba_web_tabs` enchufa aca un POST falso para probar el envio sin tocar github.
// en produccion es null y esta linea no hace nada.
var apiStub = null;
function api(metodo, ruta, cuerpo, etag, accept, _forzarGithub){
  if(!_forzarGithub && lan.base && lanRuta(metodo, ruta)){
    return apiLan(metodo, ruta, cuerpo, etag, accept).catch(function(e){
      if(!e || !e.lanCaido) throw e;
      lan.fallas = (lan.fallas || 0) + 1;
      // 2026-12-21: un unico error transitorio cae al buzon para ESTA llamada sin tumbar /chat/novedades ni borrar ETags;
      // a la 2da falla seguida (o en tests con lanStub) si desconecta LAN.
      if(lanStub || lan.fallas >= 2) lanPoner(null);
      if(e.lid && cuerpo && cuerpo.body) cuerpo = {body: cuerpo.body + "\n<!--lan:" + e.lid + "-->"};
      return api(metodo, ruta, cuerpo, null, accept, true);
    });
  }
  if(apiStub) return apiStub(metodo, ruta, cuerpo, etag, accept);
  if(!ctx.token) return Promise.reject(new Error("401"));
  if(Date.now() < ctx.frenoHasta && metodo === "GET"){
    return Promise.reject(new Error("freno"));   // el poll no insiste; mandar un mensaje si
  }
  var h = {
    "authorization": "Bearer " + ctx.token,
    "accept": accept || "application/vnd.github+json"
  };
  if(cuerpo) h["content-type"] = "application/json";
  if(etag) h["if-none-match"] = etag;
  return fetch(API + ruta, {
    method: metodo, headers: h,
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    cache: "no-store"
  }).then(function(r){
    redVolvio();   // 4214: una respuesta de github = la red volvio
    if(r.status === 304) return {status:304};
    if(r.status === 401 || r.status === 403 || r.status === 429){
      return r.json().catch(function(){ return {}; }).then(function(j){
        var msg = (j && j.message) || ("http " + r.status);
        if(r.status === 401){
          pedirToken("token rechazado por github (401): " + msg);
          throw new Error("401");
        }
        // el issue del buzón se llenó (2500 comments): releo `buzon.json` y repito el pedido al nuevo
        if(/more than 2500 comments/i.test(msg) && ruta.indexOf("/issues/" + ctx.ISSUE) >= 0){
          var viejo = ctx.ISSUE;
          return cargarIssue(true).then(function(cambio){
            if(cambio) return api(metodo, ruta.replace("/issues/" + viejo, "/issues/" + ctx.ISSUE), cuerpo, null, accept);
            throw new Error("el buzón se llenó (2500 comentarios) y el daemon todavía no abrió el nuevo: probá en un minuto");
          });
        }
        // 403 puede ser rate limit (frena) o falta de permisos (el token no sirve para este repo)
        var lim = limiteGithub(r.status, r.headers, msg);
        if(lim){
          frenar(lim.seg + 5, r.status + " " + (lim.secundario ? "límite secundario" : "sin cuota"),
                 metodo === "POST" && /\/comments$/.test(ruta), !lim.secundario);
          throw new Error("freno");
        }
        pedirToken("el token no tiene permiso sobre " + REPO + " (403): " + msg);
        throw new Error("401");
      });
    }
    if(!r.ok){
      if(r.status === 404 && ruta.indexOf("/issues/" + ctx.ISSUE) >= 0){   // issue borrado o rotado: releo buzon.json
        var viejo404 = ctx.ISSUE;
        return cargarIssue(true).then(function(cambio){
          if(cambio) return api(metodo, ruta.replace("/issues/" + viejo404, "/issues/" + ctx.ISSUE), cuerpo, null, accept);
          throw new Error("http 404 issue " + ctx.ISSUE);
        });
      }
      return r.json().catch(function(){ return {}; }).then(function(j){
        throw new Error("http " + r.status + ((j && j.message) ? " " + j.message : ""));
      });
    }
    return r.json().then(function(j){ return {status:r.status, json:j, etag:r.headers.get("etag")}; });
  });
}

// ---------- estado (body del issue) ----------
// el header ya no pinta nada del daemon (facundo, 2026-09-11): vivo/caido esta en el widget `agent`.
// esto solo deja el boton pausa/segui al dia.
function pintarEstado(body){
  var m = body && body.match(/```json\s*([\s\S]*?)```/);
  if(!m) return;
  var e;
  try{ e = JSON.parse(m[1]); }catch(x){ return; }
  enPausa = !!e.pausa;
  // el boton de pausa vive en el widget `agent` (la fila `#rapidos` se saco, 2026-09-11)
  var bp = $("btn-pausa");
  if(bp){ bp.textContent = enPausa ? "segui" : "pausa"; bp.dataset.cmd = enPausa ? "segui" : "pausa"; }
}
function esc(s){ return U.esc(s); }

// [extraido a web/modulos/chat.js]
function tick(){
  if(Date.now() - lan.ult > (colaVieja() ? LAN_CADA_VIEJA : LAN_CADA)) probarLan();   // lan primero: cada 60 s se vuelve a probar el endpoint (15 s con la cola sin sync, 3816)
  vaciarSalida();   // lo que github freno sale solo apenas levanta el freno
  cargarIssue(false);   // cada 5 min: si el daemon rotó el issue del buzón, el próximo tick ya va al nuevo
  Promise.all([cargarEstado(), cargarComentarios(false)])
    .catch(function(e){ fallaRed("estado", e); });   // 4214: nunca en el chat
  if(!vueloDe(temaActivo())) vueloHidratarSiFalta();
  novedadesArrancar();   // {chat-celu-instantaneo}: si la pagina arranco oculta o el aviso se corto, el tick lo reabre (no hace nada si ya corre)
  // los widgets y las pestañas van a 30 s a la vista y 120 s en background (facundo, 2026-09-13):
  // el daemon publica `widgets.json` cada 60 s (`widgets_web`), pedir cada 10 s traia el mismo archivo.
  // al abrir o volver al foco se sincroniza aparte, asi que el celu no ve datos viejos por esto.
  var cada = document.hidden ? 120000 : 30000;
  var cadaChat = (lan.base && nov.on) ? cada : (hayVuelos() ? 5000 : (!document.hidden && !nov.on ? Math.min(cada, 10000) : cada));   // con push LAN vivo (/chat/novedades + fdesde), las filas llegan al instante sin pollear todas las pestañas cada 5 s
  if(Date.now() - widUlt > cada){
    cargarWidgets().catch(function(e){
      if(errRed(e) || sinRed()) fallaRed("widgets", e);   // 4218: sin red la caja no dice `Failed to fetch` en rojo
      else if(ruidoso(e)) pintarWidgets(null, e.message);
    });
  }
  // 1666: la confirmacion de las votaciones va aparte y mas seguido (es un archivo de 10 KB con etag)
  if(!lan.base && Date.now() - _ctx.votJsonUlt > (document.hidden ? 120000 : 20000)){
    cargarVotaciones().catch(function(e){ fallaRed("votaciones", e); });
  }
  // las pestañas van al mismo ritmo: si las cambiaste en el celu, el desktop las ve en <= 30 s
  if(ctx.tabsSync && Date.now() - ctx.tabsUlt > cada){
    cargarTabs().catch(function(e){ fallaRed("pestañas", e); });
  }
  // y el historial tambien: el daemon republica `chat/<tema>.json` cuando termina de renderizar el
  // audio de una respuesta, asi que el `[▶]` aparece a los pocos segundos sin volver al foco.
  // con etag esto es un 304 y no gasta rate limit; solo repinta si `recibirChat` trajo algo.
  if(ctx.token && Date.now() - _ctx.chatUlt > cadaChat){
    _ctx.chatUlt = Date.now();
    var pintarTickChat = function(){ pintarChatSiCambio(false); };
    cargarChat(pintarTickChat).then(pintarTickChat).catch(function(e){ fallaRed("chat", e); });
  }
}

// ---------- sincronizacion al abrir y al volver al foco (facundo, 2026-09-11 / 2026-10-20) ----------
// 3988/3989 {eliminar-cartel-sync-y-acelerar}: refresco silencioso e inmediato, sin cartel
// `sincronizando…` ni atenuacion de opacidad. la pestaña activa se pinta apenas llega su charla sin esperar
// al indice ni al resto de los endpoints.
var sincronizando = false, syncUlt = 0, syncEnVuelo = null;
function pintarSync(estado, texto){
  var n = $("sync");
  if(!n) return;
  sincronizando = estado === "sync";
  document.body.classList.toggle("sincronizando", sincronizando);
  n.classList.toggle("oculta", !estado);
  n.classList.toggle("off", estado === "off");
  n.hidden = true;
  n.style.display = "none";
  if(estado) n.textContent = texto || "sincronizando…";
}
// una sola sincronizacion a la vez; las que llegan encima se cuelgan de la que ya esta en vuelo
function sincronizar(primera){
  if(!ctx.token) return Promise.resolve();
  if(syncEnVuelo) return syncEnVuelo;
  syncUlt = Date.now();
  pintarSync(null);
  if(primera || Date.now() - lan.ult > LAN_CADA) probarLan();   // no frena la sync: si contesta, lo que sigue va por ahi
  widUlt = 0; ctx.tabsUlt = 0; _ctx.votJsonUlt = 0; _ctx.chatUlt = Date.now();   // que el tick no las saltee (ni repita el chat)
  function pintarSiCambio(){ pintarChatSiCambio(primera); }
  function suave(p){
    return p.catch(function(e){ if(e && e.message === "401") throw e; });
  }
  var pIssue = issueEnVuelo || Promise.resolve(false);
  syncEnVuelo = Promise.all([
    suave(pIssue.then(function(){ return cargarEstado(); })),
    // el historial completo de cada pestaña (activa primero y sin esperar al indice) y la franja reciente de comentarios
    suave(cargarChat(pintarSiCambio).then(pintarSiCambio)),
    suave(pIssue.then(function(){ return cargarComentarios(!!primera).then(pintarSiCambio); })),
    cargarWidgets().catch(function(e){
      if(e && e.message === "401") throw e;
      if(errRed(e) || sinRed()) fallaRed("widgets", e);   // 4218: idem, callado y contado
      else if(ruidoso(e)) pintarWidgets(null, e.message);
    }),
    (lan.base && !primera) ? Promise.resolve() : cargarVotaciones().catch(function(){}),
    (lan.base || ctx.clonStub) ? clonesPedir().catch(function(){}) : Promise.resolve(),
    suave(cargarTabs()),
    ctx.cfgMotor ? Promise.resolve(ctx.cfgMotor) : cargarCfgMotor().catch(function(){})
  ]).then(function(){
    asegurarPestanasEnCurso();
    if(chatPendiente() || primera){ mezclar(); render(); }
    if(primera) irDonde(); else restaurarVistas();
    if(lan.base){ try{ reintentarImagenesRotas(); }catch(x){} }
    pintarSync(null);
  }).catch(function(e){
    pintarSync(null);
    if(e && e.message === "401") throw e;
    if(ruidoso(e)) throw e;
  }).then(function(){ syncEnVuelo = null; }, function(e){ syncEnVuelo = null; throw e; });
  return syncEnVuelo;
}
// volver al foco: sincroniza ya. con un piso corto para que alt-tab no dispare una bajada por segundo.
function alVolver(){
  if(document.hidden || !ctx.token) return;
  novedadesArrancar();   // {chat-celu-instantaneo}: de vuelta del segundo plano el aviso del server se reengancha
  colaReanudar();   // 3814 {cola-sin-desfase}: la cola se confirma ya, sin esperar el golpe de 2 s ni un backoff viejo
  if(lan.base){ try{ reintentarImagenesRotas(); }catch(x){} }
  if(selTxViva()){ ctx.selTxSync = true; return; }   // 1622: volver al foco no le apaga la seleccion a facundo
  if(Date.now() - syncUlt < 1200) return;
  if(lan.base && ticAlgunaVisible()) ticketsFresco("foco");   // al volver al foco refresca CX/MVP/QA directo desde Jira
  if(_ctx.red.caida){ redProbar(); return; }   // 4214: con la red caida se vuelve a probar la lan primero
  sincronizar(false).catch(function(e){ fallaRed("sync", e); });
}

function reprogramar(){
  if(timer) clearInterval(timer);
  if(!ctx.token) return;
  // con un mensaje en vuelo los comentarios van cada 3 s: la respuesta aparece apenas sale
  // {chat-render-instantaneo}: en background con un mensaje en vuelo tambien va rapido (5 s), asi la respuesta ya
  // esta bajada cuando facundo vuelve; sin vuelo, 30 s como siempre
  var ms = document.hidden ? (hayVuelos() ? 5000 : 30000) : (hayVuelos() ? 3000 : 5000);
  if(Date.now() < ctx.frenoHasta) ms = Math.min(Math.max(ctx.frenoHasta - Date.now() + 500, ms), 60000);
  timer = setInterval(tick, ms);
}
// cerrar la pestaña / cambiar de ventana / bloquear el telefono no puede perder las pestañas ni lo escrito:
// se vuelca el cache y el layout pendiente y el PUT sale en el acto con `keepalive`
function soltarBorrador(){
  guardarCacheYa();
  if(!ctx.aplicando && firmaLayout(layoutActual()) !== ctx.layoutFirma){
    ctx.layoutTs = Math.max(Date.now(), ctx.layoutTs + 1);
    guardarCache();
    ctx.tabsPendiente = ctx.tabsPendiente || 1;
  }
  guardarBorrador(ctx.temaCaja || temaActivo(), txt.value, true);
  guardarVista(true);
  guardarPosicion();   // 1770: el pixel exacto para este dispositivo
  if(ctx.tabsPendiente){ clearTimeout(ctx.tabsPendiente); ctx.tabsPendiente = null; ponerTabs(false); }
}

// ---------- auto actualizacion ----------
// el daemon reescribe version.json en cada publish (bump_web). la pagina lo mira cada 60 s y si
// cambio se recarga sola con ?v=<version>, asi pages no puede devolver el html viejo del cache.
// la referencia es la version EMBEBIDA en este html (meta agente-web-version), no el primer fetch:
// si pages me sirvio un html viejo del cache, version.json ya viene nuevo y hay que recargar igual.
var verEmbebida = (document.querySelector('meta[name="agente-web-version"]') || {}).content || null;
var verWeb = null;
// ---------- que cambio, en vez de recargar todo (1793) ----------
// `partesVistas` son los hashes que estoy mostrando. si lo nuevo difiere SOLO en pedazos que se saben
// repintar (el css, o el modulo de un widget ya migrado y cargado), se hace eso y se vuelve true: nadie
// recarga, el chat ni se entera. cualquier otra cosa (el shell, un modulo que no cargo, un json sin
// `partes`) devuelve false y sigue el reload de siempre.
var partesVistas = null, partesUlt = null;
function partePintable(parte){
  if(parte === "css") return true;
  if(parte.indexOf("widget:") !== 0) return false;
  var clave = parte.slice(7);
  return _ctx.MODULOS.indexOf(clave) >= 0 && !!_ctx.mods[clave];
}
function partesDistintas(a, b){
  var ks = {}, out = [];
  Object.keys(a || {}).forEach(function(k){ ks[k] = 1; });
  Object.keys(b || {}).forEach(function(k){ ks[k] = 1; });
  Object.keys(ks).forEach(function(k){ if((a || {})[k] !== (b || {})[k]) out.push(k); });
  return out.sort();
}
function aplicarPartes(j){
  if(!j.partes || !partesVistas) return false;
  var dif = partesDistintas(partesVistas, j.partes);
  if(!dif.length || !dif.every(partePintable)) return false;
  partesUlt = dif;
  dif.forEach(function(parte){
    if(parte === "css") swapCss(j.version);
    else repintarMod(parte.slice(7), j.version);
  });
  partesVistas = j.partes;
  verEmbebida = j.version;        // ya estoy mostrando lo de esta version: no recargar en el proximo chequeo
  return true;
}
function mirarVersion(){
  return fetch("version.json?_=" + Date.now(), {cache: "no-store"})
    .then(function(r){ return r.ok ? r.json() : null; })
    .then(function(j){
      if(!j || !j.version) return;
      var v = j.version + "/" + (j.ts || "");
      // 1793: `version.json` ya no es un numero solo, trae el hash de cada pedazo (`partes`). la base es el
      // primer json que coincide con el html que cargue: desde ahi se sabe QUE cambio, no solo que cambio algo.
      if(j.partes && !partesVistas && j.version === verEmbebida) partesVistas = j.partes;
      var cambio = (verEmbebida && j.version !== verEmbebida) || (verWeb !== null && v !== verWeb);
      verWeb = v;
      if(!cambio) return;
      if(aplicarPartes(j)) return;    // cambio solo el css y/o un widget ya migrado: se repinta eso y listo
      // ya recargue por esta version (?v= en la url) y el html sigue viniendo viejo: no entro en loop
      if(new URLSearchParams(location.search).get("v") === j.version){ verEmbebida = j.version; return; }
      if(ctx.grabador) return;              // grabando un audio: la recarga espera al proximo chequeo
      // estas escribiendo algo que todavia no quedo guardado: espera. si ya es el borrador de la pestaña (va en
      // el cache y vuelve al recargar) se recarga igual (1372: un borrador viejo dejaba la mac en la version vieja)
      if(txt.value.trim() && txt.value !== borradorDe(temaActivo())){ return; }
      var q = new URLSearchParams(location.search);
      q.set("v", j.version);
      // 1770: donde estabas, guardado ANTES del cartel (que puede mover el scroll) y de la recarga
      guardarVista(true); guardarPosicion();
      sistema("version " + j.version + " publicada, recargando...");
      setTimeout(function(){ guardarVista(true); guardarPosicion(); location.replace(location.pathname + "?" + q.toString()); }, 500);
    })
    .catch(function(){});
}
// sube al repo del buzon con el mismo token. fetch propio (no `api()`): un 403 de escritura no tiene
// que desloguear a facundo del chat, igual que en `ponerTabs`.
var fotoStub = null;     // `prueba_web_tabs` lo enchufa para probar la subida sin tocar github
function subirBuzon(ruta, b64, mensaje, bytes){
  if(fotoStub) return Promise.resolve(fotoStub(ruta, b64, bytes)).then(function(){ return ruta; });
  var esVid = /^video\//.test(ruta);
  // lan primero: los bytes crudos al endpoint (el daemon la sube al buzon despues, sin que esto espere; video queda en LAN)
  if(lan.base && bytes && /^(img|audio|video)\//.test(ruta)){
    var ctlLan = (!lanStub && typeof AbortController !== "undefined") ? new AbortController() : null;
    var tmoMs = esVid ? ctx.LAN_VIDEO_MS : LAN_FETCH_MS;
    var tmoLan = ctlLan ? setTimeout(function(){ try{ ctlLan.abort(); }catch(x){} }, tmoMs) : null;
    return lanFetch(lan.base + "/subir?ruta=" + encodeURIComponent(ruta), {method: "POST", cache: "no-store",
        headers: {"authorization": "Bearer " + ctx.token, "content-type": "application/octet-stream"}, body: bytes,
        signal: ctlLan ? ctlLan.signal : undefined})
      .then(function(r){ if(tmoLan) clearTimeout(tmoLan); if(!r.ok) throw new Error("http " + r.status); return ruta; })
      .catch(function(err){
        if(tmoLan) clearTimeout(tmoLan);
        if(esVid) throw new Error("no pude subir el video al server (" + ((err && err.message) || "sin LAN") + ")");
        lan.fallas = (lan.fallas || 0) + 1;
        if(lanStub || lan.fallas >= 2) lanPoner(null);
        return ghEscribir(function(){ return ghPutArchivo(ruta, b64, mensaje, 0, null); });
      });
  }
  if(esVid) return Promise.reject(new Error("hace falta conexión LAN con el server para subir videos"));
  return ghEscribir(function(){ return ghPutArchivo(ruta, b64, mensaje, 0, null); });
}
// 3816 {foto-409-sync-cola} (facundo, 2026-10-16: "no pude subir la foto: http 409 is at 8288580... but expected 3c91"):
// el 409 de la contents api NO es un sha del archivo (una foto nueva no lleva sha): es github diciendo que el branch
// del buzon se movio entre que se armo el commit y que se aplico, porque el daemon (`recetas/buzon.py`, 3131
// {x-buzon-409}), las pestañas (`ponerTabs`) y esta misma subida escriben sobre el mismo branch a la vez, aunque sean
// archivos distintos. el daemon ya lo resolvia (una escritura por vez, estado releido justo antes de cada PUT, reintento);
// la web no: tiraba el error en la cara al primer intento. ahora (1) las escrituras de esta pagina van de a una
// (`ghEscribir`), y (2) ante un 409 se relee el archivo (`ghLeerSha`) y se reintenta con espera creciente y sin
// mostrar nada: solo falla despues de GH_PUT_REINTENTOS. si al releer resulta que el archivo ya esta (`img/` y
// `audio/` se nombran por el hash de su contenido: ya esta = es el mismo archivo), no se vuelve a escribir.
var GH_PUT_REINTENTOS = 5, GH_PUT_ESPERA_MS = 500;
var ghSerie = Promise.resolve();       // la cola de escrituras a github de esta pagina (nunca rechaza)
function ghEscribir(fn){
  var p = ghSerie.then(fn);
  ghSerie = p.then(function(){}, function(){});
  return p;
}
function ghPausa(ms){ return new Promise(function(res){ setTimeout(res, ms); }); }
// espera creciente con un poco de azar: dos escritores que chocaron no vuelven a chocar al mismo instante
function ghEspera(intento){ return GH_PUT_ESPERA_MS * Math.pow(2, intento) + Math.floor(Math.random() * GH_PUT_ESPERA_MS / 2); }
// el estado actual del archivo en el buzon: {existe, sha}; `existe: null` = no se pudo leer (se reintenta igual)
function ghLeerSha(ruta){
  var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  var tmo = ctl ? setTimeout(function(){ try{ ctl.abort(); }catch(x){} }, 30000) : null;
  return fetch(API + "/repos/" + REPO + "/contents/" + ruta, {
    cache: "no-store", headers: {"authorization": "Bearer " + ctx.token, "accept": "application/vnd.github+json"},
    signal: ctl ? ctl.signal : undefined
  }).then(function(r){
    if(tmo) clearTimeout(tmo);
    if(r.status === 404) return {existe: false, sha: null};
    if(!r.ok) return {existe: null, sha: null};
    return r.json().then(function(j){ return {existe: true, sha: (j && j.sha) || null}; });
  }, function(){ if(tmo) clearTimeout(tmo); return {existe: null, sha: null}; });
}
function ghPutArchivo(ruta, b64, mensaje, intento, sha){
  var cuerpo = {message: mensaje + " " + DISPOSITIVO, content: b64};
  if(sha) cuerpo.sha = sha;
  var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  var tmo = ctl ? setTimeout(function(){ try{ ctl.abort(); }catch(x){} }, 30000) : null;
  return fetch(API + "/repos/" + REPO + "/contents/" + ruta, {
    method: "PUT", cache: "no-store",
    headers: {"authorization": "Bearer " + ctx.token, "accept": "application/vnd.github+json",
              "content-type": "application/json"},
    body: JSON.stringify(cuerpo),
    signal: ctl ? ctl.signal : undefined
  }).then(function(r){
    if(tmo) clearTimeout(tmo);
    if(r.ok || r.status === 422) return ruta;     // 422 = ya existe con ese hash: es el mismo archivo
    if(r.status === 409 && intento < GH_PUT_REINTENTOS){
      return ghPausa(ghEspera(intento)).then(function(){ return ghLeerSha(ruta); }).then(function(est){
        if(est.existe && /^(img|audio)\//.test(ruta)) return ruta;   // ya subida (por mi PUT que si entro o por otro): mismo hash
        return ghPutArchivo(ruta, b64, mensaje, intento + 1, est.existe ? est.sha : null);
      });
    }
    return r.text().then(function(t){ throw new Error("http " + r.status + " " + t.slice(0, 80)); });
  }, function(e){
    if(tmo) clearTimeout(tmo);
    throw e;
  });
}

// ---------- token ----------
function pedirToken(msg){
  if(timer) clearInterval(timer);
  timer = null;
  ctx.token = null;
  ctx.frenoHasta = 0; ctx.avisoFreno = 0;
  try{ localStorage.removeItem("agente_token"); }catch(x){}
  login.style.display = "flex";
  document.body.classList.add("sinlogin");
  $("login-err").textContent = msg || "";
}
// login por clave (provisorio): clave.json trae el token cifrado (PBKDF2 + AES-GCM, lo publica recetas/web_clave.sh)
function b64a(s){ return U.b64a(s); }
function entrarConClave(){
  var c = $("clave").value;
  if(!c) return;
  $("login-err").textContent = "descifrando...";
  fetch("clave.json?v=" + Date.now(), {cache:"no-store"}).then(function(r){
    if(!r.ok) throw new Error("no hay clave.json publicado (correr recetas/web_clave.sh)");
    return r.json();
  }).then(function(j){
    var enc = new TextEncoder();
    return crypto.subtle.importKey("raw", enc.encode(c), "PBKDF2", false, ["deriveKey"]).then(function(base){
      return crypto.subtle.deriveKey({name:"PBKDF2", salt:b64a(j.salt), iterations:j.it||300000, hash:"SHA-256"}, base,
                                     {name:"AES-GCM", length:256}, false, ["decrypt"]);
    }).then(function(key){
      return crypto.subtle.decrypt({name:"AES-GCM", iv:b64a(j.iv)}, key, b64a(j.ct));
    });
  }).then(function(buf){
    $("clave").value = "";
    arrancar(new TextDecoder().decode(buf).trim());
  }).catch(function(e){
    $("login-err").textContent = (e && /decrypt|operation/i.test(e.message)) ? "clave incorrecta" : ("error: " + e.message);
  });
}
function _candidatosRescate(){
  var listaC = [], vistosC = {};
  function sumar(c){
    if(!c || !c.url) return;
    var u = String(c.url).replace(/\/+$/, "");
    if(!u || vistosC[u]) return;
    vistosC[u] = 1;
    listaC.push({via: c.via || "lan", url: u, ms: c.ms || (c.via === "nube" ? NUBE_PROBE_MS : 2000)});
  }
  if(location.protocol === "http:" && location.origin && location.origin !== "null"){
    sumar({via: "lan", url: location.origin, ms: 2000});
  }
  lanCandidatos().forEach(sumar);
  return listaC;
}
function canjearRescate(codRaw, fallbackToken){
  var cod = String(codRaw || "").replace(/[\s`]+/g, "").toUpperCase();
  var errEl = $("login-err"), btn = $("entrar-rescate"), inp = $("rescate-cod");
  if(!cod){
    if(errEl) errEl.textContent = "ingresá el código de rescate";
    return Promise.resolve(false);
  }
  if(btn) btn.disabled = true;
  if(errEl) errEl.textContent = "validando código...";
  var cands = _candidatosRescate(), idx = 0, ultimoErr = null;
  function intentar(){
    if(idx >= cands.length){
      if(btn) btn.disabled = false;
      if(fallbackToken){
        arrancar(fallbackToken);
        return false;
      }
      if(errEl) errEl.textContent = ultimoErr || "no pude conectar con el server para validar el código";
      return false;
    }
    var c = cands[idx++];
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var tmo = null;
    return new Promise(function(ok, mal){
      if(ctl) tmo = setTimeout(function(){ try{ ctl.abort(); }catch(x){} mal(new Error("timeout")); }, Math.max(c.ms || 2500, 2500));
      lanFetch(c.url + "/rescate/canjear", {
        method: "POST",
        cache: "no-store",
        headers: {"authorization": "Rescate " + cod, "content-type": "application/json"},
        body: JSON.stringify({codigo: cod}),
        signal: ctl ? ctl.signal : undefined
      }).then(function(r){ if(tmo) clearTimeout(tmo); ok(r); }, function(e){ if(tmo) clearTimeout(tmo); mal(e); });
    }).then(function(r){
      return r.json().catch(function(){ return null; }).then(function(j){
        if(r.ok && j && j.ok && j.token){
          if(btn) btn.disabled = false;
          if(inp) inp.value = "";
          if(errEl) errEl.textContent = "";
          lanPoner({url: c.url, via: j.via === "local" ? "lan" : (j.via || c.via)});
          arrancar(j.token);
          return true;
        }
        // Respuesta explícita del server de rescate (código inválido, vencido o bloqueado): cortar ya sin gastar intentos en otro host
        if((r.status === 400 || r.status === 401 || r.status === 429) && j && j.ok === false && j.error){
          if(btn) btn.disabled = false;
          if(errEl) errEl.textContent = j.error;
          if(fallbackToken && !ctx.token) pedirToken(j.error);
          return false;
        }
        ultimoErr = (j && j.error) ? j.error : ("http " + r.status);
        return intentar();
      });
    }).catch(function(e){
      ultimoErr = (e && e.message) ? e.message : "sin respuesta";
      return intentar();
    });
  }
  return intentar();
}
function entrarConRescate(){
  var inp = $("rescate-cod");
  if(!inp) return Promise.resolve(false);
  return canjearRescate(inp.value);
}
// settings del board (se abre desde el menu de persona, 1166): push y los widgets ocultos con la `x` del header.
// `salir` y `reinicia` viven en el menu de persona, cada uno con su confirmacion en rojo.
function modalBoard(){
  var ocultas = ctx.clavesW.filter(ocultoW);
  var m = {titulo: "settings · board", tema: "flos", board: true, acciones: [],
           cuerpo: '<span class="g">de este dispositivo.</span>\n\n<span class="g">widgets ocultos:</span> ' +
                   (ocultas.length ? '<span class="c">' + ocultas.map(esc).join(" · ") + "</span>"
                                   : '<span class="g">ninguno (la × del header de cada widget lo oculta)</span>')};
  // push al celu (1163): vivia en el widget `avisos`, que se saco; los avisos van por la tira de notificaciones.
  // ios pide permiso solo dentro de un toque: la accion llama directo a activarPush
  m.acciones.push(["notificaciones: " + pushTexto(), function(){
    var r = activarPush();
    (r && r.then ? r : Promise.resolve()).then(function(){ if(_ctx.modalAbierto && _ctx.modalAbierto.board) pintarModal(modalBoard()); });
  }, false]);
  m.acciones.push(["tema del board: " + _ctx.temaActual + " (alternar)", function(){ alternarTema(); if(_ctx.modalAbierto && _ctx.modalAbierto.board) pintarModal(modalBoard()); }, false]);
  ocultas.forEach(function(c){
    m.acciones.push(["mostrar " + c, function(){ guardarWset(c, "oculto", false); pintarModal(modalBoard()); }, false]);
  });
  m.acciones.push(["cerrar", cerrarModal, true]);
  return m;
}
function modalReinicia(){
  return {titulo: "reinicia · daemon", tema: "flos", board: true, acciones: [
            ["sí, reiniciar", function(){ actuar("flos", "reinicia", true); }, false, "confirmar"],
            ["cancelar", cerrarModal, true]],
          cuerpo: '<span class="g">reinicio diferido: espera a que no quede ninguna tarea corriendo. no gasta tokens.</span>'};
}
function modalSalir(){
  return {titulo: "salir", tema: "flos", board: true, acciones: [
            ["borrar token?", function(){ cerrarModal(); pedirToken("token borrado de este teléfono."); }, false, "confirmar"],
            ["cancelar", cerrarModal, true]],
          cuerpo: '<span class="g">borra el token de este dispositivo. para volver a entrar hace falta la clave.</span>'};
}

    function init() {
// el token no viaja nunca por la url (queda en el historial, en los logs y en el share sheet).
// si vino igual, lo uso una vez, lo guardo en localStorage y limpio la barra de direcciones.
function _consumirRescateHash(){
  var hashParams = new URLSearchParams((location.hash || "").replace(/^#/, ""));
  var rc = hashParams.get("rescate") || qs.get("rescate");
  if(!rc) return null;
  qs.delete("rescate");
  var limpiaR = location.pathname + (qs.toString() ? "?" + qs.toString() : "");
  try{ history.replaceState(null, "", limpiaR); }catch(x){ location.replace(limpiaR); }
  return rc.trim();
}
(function(){
  var rc = _consumirRescateHash();
  if(rc) rescatePendiente = rc;
  var hashParams = new URLSearchParams((location.hash || "").replace(/^#/, ""));
  var t = qs.get("token") || qs.get("t") || hashParams.get("token");
  if(!t) return;
  urlSucia = t.trim();
  try{ localStorage.setItem("agente_token", urlSucia); }catch(x){}
  qs.delete("token"); qs.delete("t");
  var limpia = location.pathname + (qs.toString() ? "?" + qs.toString() : "");
  try{ history.replaceState(null, "", limpia); }catch(x){ location.replace(limpia); }
})();
window.addEventListener("hashchange", function(){
  var rc = _consumirRescateHash();
  if(rc) canjearRescate(rc, ctx.token);
});
window.addEventListener("focus", alVolver);
window.addEventListener("pageshow", alVolver);
document.addEventListener("visibilitychange", function(){
  reprogramar();
  if(document.hidden){
    novedadesParar();   // en segundo plano el navegador congela el fetch: se corta limpio y se reabre al volver
    soltarBorrador();   // publica el borrador y la vista antes de irse
  } else {
    ctx.etagTabs = null;
    alVolver();
    mirarVersion();
    Promise.resolve(ctx.tabsLecturaEnVuelo || syncEnVuelo).then(function(){ pushVisto(); }, function(){ pushVisto(); });
  }
});
window.addEventListener("blur", function(){
  if(!ctx.aplicando && firmaLayout(layoutActual()) !== ctx.layoutFirma) guardarLayout();
  if(ctx.tabsPendiente){ clearTimeout(ctx.tabsPendiente); ctx.tabsPendiente = null; ponerTabs(false); }
});
window.addEventListener("pagehide", soltarBorrador);
window.addEventListener("beforeunload", soltarBorrador);
mirarVersion();
setInterval(mirarVersion, 60000);
    }

    function initPost() {
$("entrar").addEventListener("click", function(){
  var t = $("tok").value.trim();
  if(t){ $("tok").value = ""; arrancar(t); }
});
$("tok").addEventListener("keydown", function(e){ if(e.key === "Enter") $("entrar").click(); });
$("entrar-clave").addEventListener("click", entrarConClave);
$("clave").addEventListener("keydown", function(e){ if(e.key === "Enter") entrarConClave(); });
if($("entrar-rescate")) $("entrar-rescate").addEventListener("click", entrarConRescate);
if($("rescate-cod")) $("rescate-cod").addEventListener("keydown", function(e){ if(e.key === "Enter") entrarConRescate(); });
    }

    var _mod = {
      init: init,
      initPost: initPost,
      alVolver: alVolver,
      api: api,
      apiLan: apiLan,
      bajarBlob: bajarBlob,
      canjearRescate: canjearRescate,
      cargarIssue: cargarIssue,
      entrarConRescate: entrarConRescate,
      esc: esc,
      esperarLanAdjunto: esperarLanAdjunto,
      frenar: frenar,
      ghEscribir: ghEscribir,
      lanAnuncio: lanAnuncio,
      lanFetch: lanFetch,
      lidNuevo: lidNuevo,
      limiteGithub: limiteGithub,
      marcarOcupado: marcarOcupado,
      modalBoard: modalBoard,
      modalReinicia: modalReinicia,
      modalSalir: modalSalir,
      pedirToken: pedirToken,
      pintarChatSiCambio: pintarChatSiCambio,
      pintarEstado: pintarEstado,
      probarLan: probarLan,
      reprogramar: reprogramar,
      sincronizar: sincronizar,
      subirBuzon: subirBuzon,
      viaTexto: viaTexto,
      agente: {
        tick: tick
,
        salidaEstado: function(){ return salida.map(function(m){ return {texto: m.texto, tema: m.tema}; }); }
,
        mirarVersion: mirarVersion
,
        nodos: function(){ return ((widDatos || {}).nodos || {}).nodos || []; }
,
        limiteGithub: limiteGithub
,
        frenar: frenar
,
        salida: function(){ return salida.slice(); }
,
        freno: function(v){ if(v !== undefined) ctx.frenoHasta = v; return ctx.frenoHasta; }
,
        apiStub: function(fn){ apiStub = fn; }
,
        etagWid: function(){ return etagWid; }
,
        soltarBorrador: soltarBorrador
,
        sync: function(){ return {sincronizando: sincronizando, texto: $("sync").textContent,
                            visible: !$("sync").classList.contains("oculta"),
                            off: $("sync").classList.contains("off")}; }
,
        pintarSync: pintarSync
,
        sincronizar: sincronizar
,
        alVolver: alVolver
,
        stubFoto: function(f){ fotoStub = f || null; }
,
        ghEspera: function(ms){ if(ms !== undefined) GH_PUT_ESPERA_MS = ms; return {espera: GH_PUT_ESPERA_MS, reintentos: GH_PUT_REINTENTOS}; }
,
        lanCadas: function(){ return {vieja: LAN_CADA_VIEJA, normal: LAN_CADA}; }
,
        ponerToken: function(t){ ctx.token = t || null; }
,
        marcarOcupado: marcarOcupado
,
        pingOcupado: pingOcupado
,
        ocupadoTimers: function(){ return Object.keys(ocupadoTimers); }
,
        stubApi: function(f){ apiStub = f || null; }
,
        stubLan: function(f){ lanStub = f || null; }
,
        probarLan: probarLan
,
        lanPoner: lanPoner
,
        lanCandidatos: lanCandidatos
,
        novedades: function(){ return {seq: nov.seq, sello: nov.sello, on: nov.on, falla: nov.falla, apagadoHasta: nov.apagadoHasta, error: nov.error || null}; }
,
        sinGithub: function(){ return !!lan.sinGithub; }
,
        lan: function(){ return {base: lan.base, via: lan.via, texto: viaTexto(), cartel: !!$("via")}; }
,
        subirBuzon: subirBuzon
,
        bajarBlob: bajarBlob
,
        widDatos: function(){ return widDatos; }
,
        widDatosPoner: function(d){ widDatos = d; }
,
        partes: function(){ return {vistas: partesVistas, ult: partesUlt}; }
,
        ponerPartes: function(p){ partesVistas = p || null; }
,
        partesDistintas: partesDistintas
,
        partePintable: partePintable
,
        aplicarPartes: aplicarPartes
,
        lanBase: function(){ return lan.base; }
,
        canjearRescate: canjearRescate
,
        entrarConRescate: entrarConRescate

      }
    };
    Object.defineProperties(_mod, {
      RE_LAN_MARCA: { get: function(){ return RE_LAN_MARCA; }, set: function(val){ RE_LAN_MARCA = val; }, enumerable: true },
      apiStub: { get: function(){ return apiStub; }, set: function(val){ apiStub = val; }, enumerable: true },
      etagCom: { get: function(){ return etagCom; }, set: function(val){ etagCom = val; }, enumerable: true },
      etagIssue: { get: function(){ return etagIssue; }, set: function(val){ etagIssue = val; }, enumerable: true },
      etagWid: { get: function(){ return etagWid; }, set: function(val){ etagWid = val; }, enumerable: true },
      fotoStub: { get: function(){ return fotoStub; }, set: function(val){ fotoStub = val; }, enumerable: true },
      frenoMotivo: { get: function(){ return frenoMotivo; }, set: function(val){ frenoMotivo = val; }, enumerable: true },
      frenoPrimario: { get: function(){ return frenoPrimario; }, set: function(val){ frenoPrimario = val; }, enumerable: true },
      horas: { get: function(){ return horas; }, set: function(val){ horas = val; }, enumerable: true },
      lan: { get: function(){ return lan; }, set: function(val){ lan = val; }, enumerable: true },
      lanMsgs: { get: function(){ return lanMsgs; }, set: function(val){ lanMsgs = val; }, enumerable: true },
      lanStub: { get: function(){ return lanStub; }, set: function(val){ lanStub = val; }, enumerable: true },
      lidsPropios: { get: function(){ return lidsPropios; }, set: function(val){ lidsPropios = val; }, enumerable: true },
      nov: { get: function(){ return nov; }, set: function(val){ nov = val; }, enumerable: true },
      rescatePendiente: { get: function(){ return rescatePendiente; }, set: function(val){ rescatePendiente = val; }, enumerable: true },
      salida: { get: function(){ return salida; }, set: function(val){ salida = val; }, enumerable: true },
      ultimoIso: { get: function(){ return ultimoIso; }, set: function(val){ ultimoIso = val; }, enumerable: true },
      urlSucia: { get: function(){ return urlSucia; }, set: function(val){ urlSucia = val; }, enumerable: true },
      verEmbebida: { get: function(){ return verEmbebida; }, set: function(val){ verEmbebida = val; }, enumerable: true },
      verWeb: { get: function(){ return verWeb; }, set: function(val){ verWeb = val; }, enumerable: true },
      widDatos: { get: function(){ return widDatos; }, set: function(val){ widDatos = val; }, enumerable: true },
      widUlt: { get: function(){ return widUlt; }, set: function(val){ widUlt = val; }, enumerable: true }
    });
    return _mod;
  }

  root.FlosApiRed = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
