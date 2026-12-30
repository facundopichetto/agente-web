// Notificaciones Web Push (iPhone/PWA) y modal de notificacion encima del chat (notimodal) (Ola 3 modularizacion).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosPushModal y recibe sus dependencias del shell via crear(ctx).
(function (root) {
  "use strict";

  function crear(ctx) {
    var _ctx = ctx;
    var $ = ctx.$, AUTO = ctx.AUTO, DISPOSITIVO = ctx.DISPOSITIVO, U = ctx.U, hist = ctx.hist;
    var _swIniciar = ctx._swIniciar, abrirTab = ctx.abrirTab, alEnviar = ctx.alEnviar, cajaCod = ctx.cajaCod, cajasDe = ctx.cajasDe, capaMostrar = ctx.capaMostrar;
    var capaOcultar = ctx.capaOcultar, cargarChatTema = ctx.cargarChatTema, citaCaja = ctx.citaCaja, citaNoti = ctx.citaNoti, draftsDe = ctx.draftsDe, empezarGrabacion = ctx.empezarGrabacion;
    var esCajaOrden = ctx.esCajaOrden, esStandalone = ctx.esStandalone, esTema = ctx.esTema, esc = ctx.esc, fecha = ctx.fecha, hhmmDe = ctx.hhmmDe;
    var horaNoti = ctx.horaNoti, mandar = ctx.mandar, marcaEscupir = ctx.marcaEscupir, marcaLetra = ctx.marcaLetra, marcaOrden = ctx.marcaOrden, marcarLeidos = ctx.marcarLeidos;
    var moldeBoton = ctx.moldeBoton, nodoDrafts = ctx.nodoDrafts, normTema = ctx.normTema, opcionesDe = ctx.opcionesDe, ordenCajaLinea = ctx.ordenCajaLinea, pad2 = ctx.pad2;
    var pegadoAbajo = ctx.pegadoAbajo, playerAudio = ctx.playerAudio, publicarTabs = ctx.publicarTabs, repintarWidgets = ctx.repintarWidgets, resaltar = ctx.resaltar, selAbrirCol = ctx.selAbrirCol;
    var selMirar = ctx.selMirar, sha12 = ctx.sha12, sistema = ctx.sistema, subirBuzon = ctx.subirBuzon, temaActivo = ctx.temaActivo, temaNoti = ctx.temaNoti;
    var terminarGrabacion = ctx.terminarGrabacion, textoAb64 = ctx.textoAb64, tituloNoti = ctx.tituloNoti, unaLinea = ctx.unaLinea, verPanel = ctx.verPanel, votAbrirPendiente = ctx.votAbrirPendiente;
    var votCargar = ctx.votCargar;


// ---------- notificaciones push al iphone (facundo, 2026-09-12) ----------
// ios 16.4+ solo manda push a la pwa agregada a inicio y solo pide permiso dentro de un toque. la
// suscripcion se publica en el buzon como `push/<hash>.json` (una por dispositivo) y el daemon manda con
// `recetas/push.py`. el badge lo pone el sw con el numero del payload; al abrir o volver al foco se
// limpia y `push_leido` viaja en `tabs.json` para que el daemon arranque de 0. detalle en README.md.
var swReg = null, pushSub = null, pushLeido = 0;
var PUSH_LEIDO_MIN = 60000;     // como mucho una publicacion de `push_leido` por minuto
var pushStub = null;            // `prueba_web_tabs` lo enchufa para simular un navegador con push
function esIOS(){
  return /iPhone|iPad|iPod/.test(navigator.userAgent) ||
         (navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1);
}
function pushSoportado(){
  if(pushStub) return !!pushStub.soportado;
  return !!(window.isSecureContext && location.protocol !== "file:" && "serviceWorker" in navigator &&
            "PushManager" in window && "Notification" in window);
}
// "activas" | "apagadas" | "bloqueadas" | "sin_pwa" (safari sin agregar a inicio) | "sin_soporte"
function pushEstado(){
  if(!pushSoportado()) return esIOS() && !esStandalone() ? "sin_pwa" : "sin_soporte";
  var perm = pushStub ? pushStub.perm : Notification.permission;
  if(perm === "denied") return "bloqueadas";
  return perm === "granted" && pushSub ? "activas" : "apagadas";
}
function pushTexto(){
  return {activas: "activas en este dispositivo", apagadas: "activar",
          bloqueadas: "bloqueadas (ajustes > notificaciones > flaudio board)",
          sin_pwa: "agregá a inicio para activar", sin_soporte: "este navegador no tiene push"}[pushEstado()];
}
function b64uABytes(s){ return U.b64uABytes(s); }
function mismaClave(sub, clave){
  try{
    var a = new Uint8Array(sub.options.applicationServerKey), b = b64uABytes(clave);
    if(a.length !== b.length) return false;
    for(var i = 0; i < a.length; i++) if(a[i] !== b[i]) return false;
    return true;
  }catch(x){ return true; }      // sin `options` (safari viejo) no se puede comparar: se deja
}
// la suscripcion al buzon, una sola vez por endpoint (localStorage recuerda el hash ya publicado)
function publicarSub(s){
  var j = s.toJSON ? s.toJSON() : s;
  return sha12(new TextEncoder().encode(j.endpoint)).then(function(h){
    try{ if(localStorage.getItem("agente_push_pub") === h) return h; }catch(x){}
    var cuerpo = {endpoint: j.endpoint, keys: j.keys, dispositivo: DISPOSITIVO,
                  ua: navigator.userAgent.slice(0, 160), ts: Date.now()};
    return subirBuzon("push/" + h + ".json", textoAb64(JSON.stringify(cuerpo)), "push").then(function(){
      try{ localStorage.setItem("agente_push_pub", h); }catch(x){}
      return h;
    });
  });
}
function iniciarPush(){
  if(!pushSoportado() || pushStub) return;
  _swIniciar(function(reg){
    swReg = reg;
    return reg.pushManager.getSubscription().then(function(s){ pushSub = s || null; });
  }, function(d){
    if(d.tipo === "push") pushVisto(false);
  });
}
// el boton: pedir permiso (dentro del toque), suscribirse con la clave vapid y publicar
function activarPush(){
  var e = pushEstado();
  if(e === "sin_pwa"){
    sistema("las notificaciones en iphone andan solo con el board agregado a inicio: en safari, compartir > " +
            "agregar a inicio, abrilo desde el ícono y tocá de nuevo [activar notificaciones].");
    return Promise.resolve(e);
  }
  if(e === "sin_soporte"){ sistema("este navegador no soporta notificaciones push.", "error"); return Promise.resolve(e); }
  if(e === "activas"){ sistema("las notificaciones ya están activas en este dispositivo."); return Promise.resolve(e); }
  var clave = ((ctx.widDatos || {}).push || {}).publica;
  if(!clave){
    sistema("todavía no llegó la clave del server (widgets.json): probá de nuevo en un minuto.", "error");
    return Promise.resolve("sin_clave");
  }
  var S = pushStub || {
    permiso: function(){ return Notification.requestPermission(); },
    registro: function(){ return navigator.serviceWorker.register("sw.js").then(function(){ return navigator.serviceWorker.ready; }); }
  };
  return Promise.resolve(S.permiso()).then(function(p){
    if(p !== "granted") throw new Error(p === "denied" ? "las bloqueaste: se destraban en ajustes > notificaciones > flaudio board"
                                                       : "no diste permiso");
    return S.registro();
  }).then(function(reg){
    swReg = reg;
    return reg.pushManager.getSubscription().then(function(s){
      if(s && !mismaClave(s, clave)) return s.unsubscribe().then(function(){ return null; });
      return s;
    }).then(function(s){
      return s || reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64uABytes(clave)});
    });
  }).then(function(s){
    pushSub = s;
    try{ localStorage.removeItem("agente_push_pub"); }catch(x){}   // suscripcion nueva: se publica si o si
    return publicarSub(s);
  }).then(function(){
    sistema("notificaciones activas en este dispositivo: te llegan los avisos y las respuestas, con el número en el ícono.");
    repintarWidgets();
    return "activas";
  }).catch(function(x){
    sistema("no pude activar las notificaciones: " + ((x && x.message) || x), "error");
    return "error";
  });
}
// facundo esta mirando el board: badge en 0 y `push_leido` al buzon (una vez por minuto)
function pushVisto(ya){
  try{ if(navigator.clearAppBadge) navigator.clearAppBadge().catch(function(){}); }catch(x){}
  if(!pushSub) return false;
  var ahora = Date.now();
  if(!ya && ahora - pushLeido < PUSH_LEIDO_MIN) return false;
  pushLeido = ahora;
  publicarTabs();
  return true;
}
// tocar la notificacion: el sw abre `./?tema=x` o le avisa a la ventana abierta
function irTemaPush(tema){
  if(!tema || !esTema(normTema(tema))) return false;
  abrirTab(tema);
  try{ verPanel("chat"); }catch(x){}
  return true;
}

// ---------- tocar una push: modal encima del chat, sin mover la pestaña (facundo, 2026-09-14, notimodal 1350) ----------
// "cuando toco una notificacion no me lleves a una pestaña que esta con cualquier otra cosa: un modal tamaño chat, por
// arriba del chat y de las pestañas, con el titulo centrado a la altura de las pestañas". el sw manda {tipo: "noti", id,
// tema, ts, titulo, cuerpo} o abre `?noti=<json>`. el detalle se busca por id: aviso de `notificaciones` (el id de
// `w_notificaciones`, `push.ref_aviso`) o fila del chat (`tarea-<n>`); si no esta, queda el texto de la push.
// contestar (cajas, texto o voz) va al tema de la notificacion con la cita y no toca la pestaña, la caja ni el scroll;
// cerrar deja todo exactamente como estaba.
var notiPush = null, notiVuelta = null, notiClave = "", audioDestino = null, notiHabla = null, mandarAparte = false;
function buscarNotiPush(p){
  p = p || {};
  var id = String(p.id || ""), tema = p.tema && esTema(normTema(p.tema)) ? normTema(p.tema) : null;
  var ns = Array.isArray((ctx.widDatos || {}).notificaciones) ? ctx.widDatos.notificaciones : [], n = null;
  if(id && !/^tarea-/.test(id)){
    ns.forEach(function(x){
      if(x && x.id && (x.id === id || String(x.id).indexOf(id + "-") === 0) && (!n || (+x.ts || 0) >= (+n.ts || 0))) n = x;
    });
  }
  if(n) return {noti: n, texto: n.texto || "", tema: tema || temaNoti(n), fecha: horaNoti(n)};
  var mt = /^tarea-(\d+)$/.exec(id), m = null;
  (tema ? [tema] : Object.keys(ctx.msgsHist)).forEach(function(t){
    (ctx.msgsHist[t] || []).forEach(function(x){
      if(x.clase !== "agente") return;
      if(mt){ if(String(x.tarea) === mt[1]) m = x; return; }
      // sin id (push vieja o un `abrir` de un sw viejo): la ultima respuesta del tema, cerca de la hora de la push
      if(!id && tema && (!p.ts || Math.abs((fecha(x.iso) || 0) - p.ts) < 15 * 60000)) m = x;
    });
  });
  if(m) return {m: m, texto: m.texto || "", tema: m.tema || tema || "flos", fecha: hhmmDe(m)};
  var d = p.ts ? new Date(+p.ts) : null;
  return {texto: [p.cuerpo].filter(Boolean).join("\n") || p.titulo || "(la notificación no trajo texto)",
          tema: tema || "flos", fecha: d ? pad2(d.getHours()) + ":" + pad2(d.getMinutes()) : ""};
}
function claveNotiCtx(c){ return (c.noti ? "n:" + c.noti.id : c.m ? "m:" + c.m.id : "p") + "|" + (c.texto || "").length; }
function citaNotiPush(c){
  if(c.m) return citaCaja(c.m);
  if(c.noti) return citaNoti(c.noti);
  return "> aviso " + (c.fecha || "") + ": " + unaLinea(c.texto, _ctx.ESC_CHARS) + "\n\n";
}
function estadoNotiPush(t){ var e = $("nmestado"); if(e) e.textContent = t || ""; }
// el modal ocupa el area del chat: desde la barra de pestañas hasta abajo. en el celu con los widgets a la vista
// (#panel-chat oculto) toma el cuerpo entero
function posNotiModal(){
  var el = $("notimodal");
  if(!el || el.classList.contains("oculta")) return;
  var pc = $("panel-chat").getBoundingClientRect(), tb = $("tabs").getBoundingClientRect();
  var hayChat = pc.width > 40 && pc.height > 80, r = hayChat ? pc : $("cuerpo").getBoundingClientRect();
  if(r.width < 40 || r.height < 80) r = {left: 0, top: 0, width: window.innerWidth, bottom: window.innerHeight};   // todavia en el login
  // 2080 {diseno} punto 4: la push abierta ya no arranca arriba de las pestañas (las tapaba junto con el
  // titulo): empieza justo abajo de la barra de pestañas y ocupa lo que queda del area del chat.
  var top = hayChat && tb.height ? tb.bottom : r.top;
  el.style.left = Math.round(r.left) + "px"; el.style.top = Math.round(top) + "px";
  el.style.width = Math.round(r.width) + "px"; el.style.height = Math.max(160, Math.round(r.bottom - top)) + "px";
  $("nmtit").style.height = Math.max(26, Math.round(tb.height || 0)) + "px";
}
function leibleNoti(t){
  return String(t || "").replace(/```[\s\S]*?```/g, " ").replace(/https?:\/\/\S+/g, "link")
    .replace(/[`*_#>|]/g, " ").replace(/\s+/g, " ").trim().slice(0, 1500);
}
function pararHablaNoti(){
  if(notiHabla){ try{ speechSynthesis.cancel(); }catch(e){} }
  notiHabla = null;
  var b = $("nmoir") && $("nmoir").querySelector(".nmhabla");
  if(b) b.textContent = "[▶] escuchar";
}
function pintarOirNoti(c, leer){
  var o = $("nmoir");
  if(ctx.sonando && ctx.sonando.__parar && o.contains(ctx.sonando)) ctx.sonando.__parar();
  pararHablaNoti();
  o.innerHTML = "";
  if(c.m && c.m.audio){                 // la respuesta ya tiene su m4a (`recetas/audio_respuesta`): ese mismo
    o.appendChild(playerAudio(c.m.audio, "escuchar"));   // 2044: el reproductor completo, no el `escuchar` chico
    return;
  }
  if(!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;   // un aviso no tiene m4a: la voz del equipo
  var b = document.createElement("button");
  b.type = "button"; b.className = "nmhabla"; b.textContent = "[▶] escuchar";
  b.addEventListener("click", function(){
    if(notiHabla){ pararHablaNoti(); return; }
    var u = new SpeechSynthesisUtterance(leibleNoti(leer));
    u.lang = "es-AR";
    var vs = (speechSynthesis.getVoices && speechSynthesis.getVoices()) || [];
    u.voice = vs.filter(function(v){ return /^es/i.test(v.lang); })[0] || null;
    u.onend = u.onerror = function(){ if(notiHabla === u) pararHablaNoti(); };
    notiHabla = u;
    b.textContent = "[■] parar";
    try{ speechSynthesis.cancel(); speechSynthesis.speak(u); }catch(e){ pararHablaNoti(); }
  });
  o.appendChild(b);
}
function pintarNotiPush(){
  var p = notiPush;
  if(!p) return;
  var c = buscarNotiPush(p);
  p.ctx = c; notiClave = claveNotiCtx(c);
  $("nmtitulo").textContent = unaLinea(p.titulo || (c.noti ? tituloNoti(c.noti) : "") ||
                                       (c.m ? "flaudio · " + c.tema : "aviso"), 90);
  var o = c.m ? cajasDe(c.m) : opcionesDe(c.texto);
  var dr = draftsDe(o.lista.length && o.cuerpo !== null ? (o.despues ? o.antes : o.cuerpo) : c.texto, o.lista, c.m ? c.m.pregunta : null);
  var cu = $("nmcuerpo");
  cu.innerHTML = "";
  if(dr.bloques.length && dr.partes && dr.partes.length){
    dr.partes.forEach(function(pt){
      if(pt.tipo === "draft"){
        cu.appendChild(nodoDrafts(pt.bloques));
      } else if(String(pt.texto || "").trim()){
        var txp = document.createElement("div");
        txp.className = "nmtexto";
        txp.innerHTML = resaltar(pt.texto);
        cu.appendChild(txp);
      }
    });
  } else {
    var tx = document.createElement("div");
    tx.className = "nmtexto";
    var tieneDespNm = Boolean(dr.bloques.length && dr.despues);
    tx.innerHTML = resaltar(tieneDespNm ? (dr.antes || "") : dr.cuerpo);   // el mismo render del chat: negritas, `code`, tablas y links
    if(!tieneDespNm || String(dr.antes || "").trim()) cu.appendChild(tx);
    if(dr.bloques.length) cu.appendChild(nodoDrafts(dr.bloques));
    if(tieneDespNm){
      var txd = document.createElement("div");
      txd.className = "nmtexto";
      txd.innerHTML = resaltar(dr.despues);
      cu.appendChild(txd);
    }
  }
  if(o.lista.length){
    var w = document.createElement("div");
    w.className = "nmopc";
    o.lista.forEach(function(op){
      var b = moldeBoton({tipo: "term", letra: o.lista.length > 1 ? op.letra : "", txt: op.texto, clase: "nmop"});
      b.dataset.letra = op.letra;
      if(o.lista.length > 1) b.dataset.varias = "1";   // 2026-10-15 (orden 3752): `orden A`, `orden B`
      // 2026-10-06 (harness2 {cajas}): la caja `orden` se ve igual que en el chat y manda la orden directa a la cola
      var cod = (op.orden || op.escupir) && c.m ? cajaCod(c.m, op.letra) : null;
      var ord = esCajaOrden(op) ? ordenCajaLinea(c.m, op, c.tema) : null;
      if(op.orden) marcaOrden(b);
      else if(op.escupir) marcaEscupir(b);
      else marcaLetra(b);
      b.addEventListener("click", function(){
        if(b.classList.contains("sel")) return;
        b.classList.add("sel", "confirmando");
        var resNoti = responderNotiPush(ord || cod || op.cmd || (op.letra + ": " + op.texto), !!(ord || cod || op.cmd));
        if(!resNoti){
          b.classList.remove("sel", "confirmando");
          return;
        }
        alEnviar(resNoti, function(ok, r){
          b.classList.remove("confirmando");
          if(!ok){
            b.classList.remove("sel");
            estadoNotiPush("no salió: " + ((r && r.motivo) || "error"));
          }
        });
      });
      w.appendChild(b);
    });
    cu.appendChild(w);
    if(o.despues){   // 3752: la comparacion, abajo de las cajas tambien en el modal
      var dpm = document.createElement("div");
      dpm.className = "nmtexto";
      dpm.innerHTML = resaltar(o.despues);
      cu.appendChild(dpm);
    }
  }
  var meta = document.createElement("div");
  meta.className = "nmmeta";
  meta.innerHTML = '<span class="g">' + esc(c.fecha || "") + '</span> <span class="g">tema</span> <span class="c">' + esc(c.tema) + "</span>";
  cu.appendChild(meta);
  pintarOirNoti(c, dr.cuerpo + (o.lista.length ? ". " + o.lista.map(function(x){ return "opción " + x.letra + ": " + x.texto; }).join(". ") : ""));
}
function refrescarNotiPush(){
  if(!notiPush || ctx.grabador || audioDestino || notiHabla) return;
  if(claveNotiCtx(buscarNotiPush(notiPush)) !== notiClave) pintarNotiPush();
}
function abrirNotiPush(p){
  p = p || {};
  // 2026-12-25 (facundo): accion directa "No era necesaria" desde el Service Worker
  if(p.accion === "no_necesaria"){
    var c0 = buscarNotiPush(p);
    if(typeof ctx.notiInnecesaria === "function"){
      ctx.notiInnecesaria({
        id: p.id || (c0.noti ? c0.noti.id : ""),
        ref: p.id || (c0.noti ? c0.noti.id : ""),
        texto: c0.texto || p.cuerpo || p.titulo || "",
        titulo: p.titulo || "",
        tema: c0.tema || p.tema || "flos",
        canal: "sw_action"
      });
    }
    try{ pushVisto(true); }catch(x){}
    return true;
  }
  // 1397: push `votar` (`recetas/push_votar.py`, id `votar-<coleccion>`): abre esa votacion en vez del modal de la noti
  if(p.id && /^votar-/.test(String(p.id))){
    var vc = String(p.id).slice(6);
    try{ delete _ctx.sel.ignorada[vc]; }catch(x){}
    // 1788: tocar el push es un toque de facundo, asi que abre esa votacion (nada se abre sin que la toque)
    if(vc === "animaciones") votCargar().then(votAbrirPendiente);
    else selMirar().then(function(){ selAbrirCol(vc); });
    try{ pushVisto(true); }catch(x){}
    return true;
  }
  if(!notiVuelta){
    notiVuelta = {tema: temaActivo(), scroll: hist.scrollTop, abajo: pegadoAbajo(), alto: hist.scrollHeight,
                  widgets: document.body.classList.contains("ver-widgets")};
  }
  notiPush = {id: p.id || null, tema: p.tema || null, ts: p.ts || null, titulo: p.titulo || "", cuerpo: p.cuerpo || ""};
  $("nmtxt").value = "";
  estadoNotiPush("");
  capaMostrar("notimodal");
  pintarNotiPush();
  posNotiModal();
  var c = notiPush.ctx;
  // la fila de la tarea puede no estar bajada (tema sin abrir) o ser mas nueva que lo bajado
  if(!c.noti && !c.m && ctx.token && c.tema && c.tema !== AUTO) cargarChatTema(c.tema).catch(function(){});
  try{ pushVisto(true); }catch(x){}
  return true;
}
function responderNotiPush(texto, crudo){
  texto = String(texto || "").trim();
  var p = notiPush;
  if(!p || !texto) return false;
  if(ctx.enviando){ estadoNotiPush("hay un mensaje saliendo: probá en un segundo"); return false; }
  var c = p.ctx || buscarNotiPush(p);
  var prom;
  mandarAparte = true;
  try{ prom = mandar(crudo ? texto : citaNotiPush(c) + texto, c.tema, crudo); }
  finally{ mandarAparte = false; }
  if(c.noti) marcarLeidos([c.noti.id]);
  estadoNotiPush("mandado a " + c.tema);
  return prom || true;
}
function cerrarNotiPush(){
  if(!notiPush) return false;
  var c = notiPush.ctx, v = notiVuelta;
  if(ctx.grabador && audioDestino) terminarGrabacion(false);
  audioDestino = null;
  var o = $("nmoir");
  if(ctx.sonando && ctx.sonando.__parar && o.contains(ctx.sonando)) ctx.sonando.__parar();
  pararHablaNoti();
  o.innerHTML = "";
  notiPush = null; notiVuelta = null;
  capaOcultar("notimodal");
  if(c && c.noti) marcarLeidos([c.noti.id]);
  // el modal nunca cambia la pestaña: si igual cambio (llego tabs.json en el arranque en frio) no se pisa
  if(v && temaActivo() === v.tema && v.alto > 0){
    if(document.body.classList.contains("ver-widgets") !== v.widgets){
      document.body.classList.toggle("ver-widgets", v.widgets);
      $("ver-chat").classList.toggle("on", !v.widgets);
      $("ver-widgets").classList.toggle("on", v.widgets);
    }
    var volver = function(){
      if(v.abajo) hist.scrollTop = hist.scrollHeight; else hist.scrollTop = v.scroll;
      try{ hist.dispatchEvent(new Event("scroll")); }catch(x){}
    };
    volver();
    requestAnimationFrame(volver);
  }
  return true;
}

    function init() {
$("nmcerrar").addEventListener("click", cerrarNotiPush);
if($("nmnoera")){
  $("nmnoera").addEventListener("click", function(){
    var p = notiPush;
    if(!p) return;
    var c = p.ctx || buscarNotiPush(p);
    var nota = ($("nmtxt") && $("nmtxt").value) ? String($("nmtxt").value).trim() : "";
    if(typeof ctx.notiInnecesaria === "function"){
      ctx.notiInnecesaria({
        id: p.id || (c.noti ? c.noti.id : ""),
        ref: p.id || (c.noti ? c.noti.id : ""),
        texto: c.texto || p.cuerpo || p.titulo || "",
        titulo: p.titulo || "",
        tema: c.tema || p.tema || "flos",
        nota: nota,
        canal: "notimodal"
      });
    }
    if($("nmtxt")) $("nmtxt").value = "";
    cerrarNotiPush();
  });
}
$("nmmandar").addEventListener("click", function(){
  var t = $("nmtxt");
  if(responderNotiPush(t.value)) t.value = ""; else t.focus();
});
window.addEventListener("resize", posNotiModal);
if(window.visualViewport) visualViewport.addEventListener("resize", posNotiModal);
// voz: mantener apretado graba con el micro de siempre (abre al grabar, se para al soltar, 1372) y soltar manda al tema de la notificacion
(function(){
  var b = $("nmgrabar"), apretado = false;
  b.addEventListener("pointerdown", function(e){
    e.preventDefault();
    if(!notiPush || ctx.grabador || ctx.subiendoAudio) return;
    apretado = true;
    if(b.setPointerCapture && e.pointerId != null){ try{ b.setPointerCapture(e.pointerId); }catch(err){} }
    var c = notiPush.ctx || buscarNotiPush(notiPush);
    audioDestino = {tema: c.tema, cita: citaNotiPush(c), noti: c.noti ? c.noti.id : null};
    pararHablaNoti();
    b.classList.add("grabando");
    estadoNotiPush("grabando...");
    // caso 41: `sigue` le dice al micro si el dedo sigue ahi cuando termina de abrir (el cartel de permiso de
    // ios corta el toque); si no, no graba nada y se avisa que vuelva a apretar
    empezarGrabacion(function(){ return apretado; }).then(function(ok){
      if(ok === ctx.SUELTO_ANTES){ audioDestino = null; b.classList.remove("grabando"); estadoNotiPush("el micro ya está: mantené apretado de nuevo"); return; }
      if(!ok){ audioDestino = null; b.classList.remove("grabando"); estadoNotiPush("no pude usar el micro"); return; }
      if(!apretado) terminarGrabacion(false);   // se solto antes de que el micro terminara de abrir
    });
  });
  function soltar(enviar){
    return function(e){
      if(!apretado) return;
      apretado = false;
      if(e && e.cancelable) e.preventDefault();
      b.classList.remove("grabando");
      if(!ctx.grabador){ if(!ctx.abriendoMicro) audioDestino = null; return; }
      estadoNotiPush(enviar ? "subiendo el audio..." : "");
      terminarGrabacion(enviar);
    };
  }
  b.addEventListener("pointerup", soltar(true));
  b.addEventListener("pointercancel", soltar(false));
  b.addEventListener("pointerleave", soltar(false));
  b.addEventListener("contextmenu", function(e){ e.preventDefault(); });
  // caso 41: el release que no vuelve al boton. la voz del modal se MANDA al soltar, asi que un corte que no es
  // el dedo (pantalla tapada, toque cancelado) descarta: nada sale solo
  document.addEventListener("pointerup", function(e){ if(apretado) soltar(true)(null); }, true);
  document.addEventListener("pointercancel", function(e){ if(apretado) soltar(false)(null); }, true);
  document.addEventListener("visibilitychange", function(){
    if(document.visibilityState === "hidden" && apretado){ soltar(false)(null); estadoNotiPush("se cortó la grabación"); }
  });
})();
    }

    var _mod = {
      init: init,
      abrirNotiPush: abrirNotiPush,
      activarPush: activarPush,
      cerrarNotiPush: cerrarNotiPush,
      estadoNotiPush: estadoNotiPush,
      iniciarPush: iniciarPush,
      pushTexto: pushTexto,
      pushVisto: pushVisto,
      refrescarNotiPush: refrescarNotiPush,
      agente: {
        pushEstado: pushEstado
,
        pushTexto: pushTexto
,
        activarPush: activarPush
,
        pushVisto: pushVisto
,
        irTemaPush: irTemaPush
,
        pushSoportado: pushSoportado
,
        stubPush: function(s){ pushStub = s; }
,
        ponerPushSub: function(s){ pushSub = s; }
,
        pushLeido: function(){ return pushLeido; }
,
        abrirNotiPush: abrirNotiPush
,
        cerrarNotiPush: cerrarNotiPush
,
        responderNotiPush: responderNotiPush
,
        notiModal: function(){
    var el = $("notimodal"), r = el.getBoundingClientRect(), pc = $("panel-chat").getBoundingClientRect(),
        tb = $("tabs").getBoundingClientRect(), ti = $("nmtitulo").getBoundingClientRect(), bar = $("nmtit").getBoundingClientRect();
    function rr(x){ return {l: Math.round(x.left), t: Math.round(x.top), w: Math.round(x.width), h: Math.round(x.height)}; }
    return {abierto: !el.classList.contains("oculta") && r.height > 0, rect: rr(r), chat: rr(pc), tabs: rr(tb),
            titulo: $("nmtitulo").textContent, tituloRect: rr(ti), barra: rr(bar),
            texto: ($("nmcuerpo").querySelector(".nmtexto") || {}).textContent || "",
            drafts: $("nmcuerpo").querySelectorAll(".draft").length,
            cajas: [].map.call($("nmcuerpo").querySelectorAll(".nmop"), function(b){ return {letra: b.dataset.letra, sel: b.classList.contains("sel")}; }),
            oir: ($("nmoir").querySelector("button") || {}).className || "", micro: !!$("nmgrabar").offsetHeight,
            noera: !!($("nmnoera") && $("nmnoera").offsetHeight),
            estado: $("nmestado").textContent, tema: notiPush && notiPush.ctx ? notiPush.ctx.tema : null,
            activo: temaActivo(), scroll: hist.scrollTop};
  }
,
        audioDestino: function(d){ audioDestino = d || null; }

      }
    };
    Object.defineProperties(_mod, {
      audioDestino: { get: function(){ return audioDestino; }, set: function(val){ audioDestino = val; }, enumerable: true },
      mandarAparte: { get: function(){ return mandarAparte; }, set: function(val){ mandarAparte = val; }, enumerable: true },
      notiPush: { get: function(){ return notiPush; }, set: function(val){ notiPush = val; }, enumerable: true },
      pushLeido: { get: function(){ return pushLeido; }, set: function(val){ pushLeido = val; }, enumerable: true }
    });
    return _mod;
  }

  root.FlosPushModal = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
