// Vistas enteras extra: home, podcast (guion, notas, hilo, audios) y docs (Ola 3 modularizacion).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosVistasExtra y recibe sus dependencias del shell via crear(ctx).
(function (root) {
  "use strict";

  function crear(ctx) {
    var _ctx = ctx;
    var $ = ctx.$;
    var bytesAb64 = ctx.bytesAb64, empezarGrabacion = ctx.empezarGrabacion, fmtTiempo = ctx.fmtTiempo, lanFetch = ctx.lanFetch, lidNuevo = ctx.lidNuevo, modalMolde = ctx.modalMolde;
    var moldeBoton = ctx.moldeBoton, nombreAudio = ctx.nombreAudio, reproductor = ctx.reproductor, selBuzon = ctx.selBuzon, sha12 = ctx.sha12, subirBuzon = ctx.subirBuzon;
    var terminarGrabacion = ctx.terminarGrabacion, vistaPoner = ctx.vistaPoner, vistaVolver = ctx.vistaVolver, votLan = ctx.votLan;


// [extraido a web/modulos/widgets.js]
// ---------- 1922 {vistatinder}: la vista `podcast`, con la MISMA estructura que `tinder` ----------
// facundo (2026-09-17): "MISMA IDEA, NO ME PONGAS EL WIDGET DE MIERDA, HACEME UNA VISTA PARA EL PODCAST, POR AHORA
// IGUAL A LA OTRA PERO CON EL DISENIO DE ESTO". o sea: reemplaza lo que dejo la 1875 (el html del widget metido
// adentro de la vista). dos sub-vistas como el tinder: `home` (los episodios como cajas tocables) y el detalle de un
// episodio (su player), con el `←` volviendo al home. el widget `podcast` de la vista `widgets` no se toca.
// nada se calcula ni se redacta aca: los episodios salen tal cual de `widgets_json.w_podcast` (`widDatos.podcast`).
var pod = {ep: null, audios: [], enviando: null};   // 1939: los audios que todavia no salieron viven aca
function podEps(){ return ((ctx.widDatos || {}).podcast || {}).episodios || []; }
function podId(e){ return String(e.id || e.titulo || e.fecha || ""); }
// 1939: la hora la arma el server (`act hh:mm am/pm`, `recetas/hora.py`); la web no arma ninguna
function podCuando(e){
  return [String(e.fecha || "").slice(5), e.act || ""].filter(Boolean).join(" · ");
}
function podAbrirEp(id){
  if(pod.ep !== (id || null)) pod.audios = [];
  pod.ep = id || null;
  return podVistaPintar();
}
// ---------- 2008 {ahorro} paso 10: la vista `home` ----------
// una vista de SOLO LECTURA: una fila por frente (la cola, las ordenes que esperan el `dale`, instagram, el
// podcast, la plata de hoy, las reglas), con la linea que dice como viene y el numero que importa. cada fila
// lleva a SU vista. todo lo que dice lo arma el server (`recetas/home_board.py`, widget `home`): la web no
// calcula ni redacta nada, ni una hora (1843). molde de `docs/componentes-web.md` (`moldeBoton`).
function homePintar(){
  var el = $("homevista");
  if(!el) return "";
  var h = (ctx.widDatos || {}).home || {}, filas = h.filas || [];
  el.textContent = "";
  $("homecuenta").textContent = h.hora || "";
  if(!filas.length){
    var v = document.createElement("div"); v.className = "homevacio";
    v.textContent = "todavía no llegó el estado del server";
    el.appendChild(v);
    return el.innerHTML;
  }
  filas.forEach(function(f){
    var b = moldeBoton({tipo: "caja"});
    b.className += " homefila est-" + (f.estado || "ok");
    b.setAttribute("data-clave", f.clave || "");
    var t = document.createElement("span"); t.className = "hometit"; t.textContent = f.titulo || "";
    var l = document.createElement("span"); l.className = "homelin"; l.textContent = f.linea || "";
    b.appendChild(t); b.appendChild(l);
    if(f.n) { var n = document.createElement("span"); n.className = "homen"; n.textContent = f.n; b.appendChild(n); }
    b.addEventListener("click", function(){ vistaPoner(f.vista || "widgets"); });
    el.appendChild(b);
  });
  return el.innerHTML;
}
// 2026-10-06 (harness2 {cajas}): los borradores de la 2008 paso 4 (el widget del home) se fueron: la orden que propone el
// chat sale como una caja `orden` en su respuesta (`marcaOrden`) y tocarla es el ok.
function podVistaPintar(){
  var el = $("podvista");
  if(!el) return "";
  var p = (ctx.widDatos || {}).podcast || {}, eps = podEps();
  var ep = pod.ep ? eps.filter(function(e){ return podId(e) === pod.ep; })[0] : null;
  if(pod.ep && !ep) pod.ep = null;
  el.textContent = "";
  $("podback").classList.toggle("oculta", !ep);
  $("podtitulo").textContent = ep ? (ep.titulo || "episodio") : "podcast";
  $("podcuenta").textContent = ep ? podCuando(ep) : (eps.length ? eps.length + " episodios" : "");
  if(ep) podDetalle(el, ep); else podHome(el, p, eps);
  return el.innerHTML;
}
// 1939 {vistapodcast} (facundo, 2026-09-17): el `home` es una tarjeta CUADRADA por episodio, que ocupa todo el
// alto en el celu. el episodio es tematico (un tema por episodio) y algunos estan programados: esos van como una
// tarjeta mas, sin audio, con la hora a la que sale. todo lo que dice la tarjeta lo arma el server
// (`widgets_json.w_podcast`): el titulo, la fecha, el `act hh:mm am/pm` y cuantas voces. la web no arma ninguna hora.
function podHome(el, p, eps){
  if(p.pausa){
    var pa = document.createElement("div"); pa.className = "podpausa"; pa.textContent = p.pausa;
    el.appendChild(pa);
  }
  var grilla = document.createElement("div"); grilla.className = "podgrilla";
  el.appendChild(grilla);
  if(!eps.length && !(p.programados || []).length){
    var v = document.createElement("div"); v.className = "podvacio"; v.textContent = "todavía no hay episodios";
    grilla.appendChild(v);
  }
  (p.programados || []).forEach(function(x){
    var c = document.createElement("div");
    c.className = "podcard podprog";
    c.setAttribute("data-prog", x.titulo || "");
    c.appendChild(podTapa(x.titulo || "", [x.cuando || "programado", x.tema || ""]));
    grilla.appendChild(c);
  });
  eps.forEach(function(e){
    var id = podId(e);
    var c = moldeBoton({tipo: "caja", clase: "podcard", accion: function(){ podAbrirEp(id); }});
    c.setAttribute("data-ep", id);
    var nv = (e.voces || []).length;
    var pie = [podCuando(e), nv + (nv === 1 ? " voz" : " voces")];
    if(e.min) pie.splice(1, 0, e.min + " min");
    c.appendChild(podTapa(e.titulo || id, pie, e));
    grilla.appendChild(c);
  });
  if(p.web){
    var a = document.createElement("a");
    a.className = "podweb"; a.href = p.web; a.target = "_blank"; a.rel = "noopener";
    a.textContent = "la web del podcast";
    el.appendChild(a);
  }
}
// la cara de la tarjeta: el tema arriba, lo que ya sabe el server abajo, y el aviso de lo que quedo abierto
function podTapa(titulo, pie, e){
  var caja = document.createElement("span"); caja.className = "podtapa";
  var t = document.createElement("span"); t.className = "podnom"; t.textContent = titulo;
  caja.appendChild(t);
  var h = (e && e.hilo) || {};
  if(h.esperando || (h.notas || []).filter(podNotaPend).length){
    var m = document.createElement("span"); m.className = "podmarca";
    var ns = (h.notas || []).filter(podNotaPend).length;
    m.textContent = [h.esperando ? "te debo una respuesta" : "", ns ? ns + (ns === 1 ? " nota" : " notas") : ""]
      .filter(Boolean).join(" · ");
    caja.appendChild(m);
  }
  var d = document.createElement("span"); d.className = "poddet";
  d.textContent = pie.filter(Boolean).join(" · ");
  caja.appendChild(d);
  return caja;
}
function podNotaPend(n){ return (n || {}).estado === "pendiente"; }
// el detalle: el audio con el `[▶]` de texto de la 1650 (nunca los controles nativos), el texto entero del guion
// (que es lo que se puede anotar), el hilo del ida y vuelta con flaudio y la fila de audios que todavia no salieron
function podDetalle(el, e){
  (e.voces || []).forEach(function(v){
    var f = document.createElement("div"); f.className = "podvoz";
    var n = document.createElement("span"); n.className = "podnom"; n.textContent = v.voz;
    var b = podPlay(v);
    var d = document.createElement("span"); d.className = "dur"; d.textContent = v.min ? v.min + " min" : "";
    var a = document.createElement("a");
    a.className = "podbajar"; a.href = v.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = "abrir aparte";
    [b, n, d, a].forEach(function(x){ f.appendChild(x); });
    el.appendChild(f);
  });
  if(!(e.voces || []).length){
    var x = document.createElement("div"); x.className = "podvacio"; x.textContent = "este episodio no tiene audio";
    el.appendChild(x);
  }
  podGuion(el, e);
  podHilo(el, e);
  podResponder(el, e);
}
// ---------- el guion leible, y las notas pegadas a un parrafo o a una palabra ----------
// el texto sale del server ya partido en parrafos con id estable (`podcast.guion_parrafos`): `c2p3` es el tercer
// parrafo del segundo capitulo, y una nota anclada ahi sigue apuntando al mismo lado aunque se re-renderice.
var podGuiones = {};      // el guion de un episodio viejo, pedido por la lan (los nuevos ya vienen en el json)
function podParrafos(e){
  var g = (e.guion && e.guion.length) ? e.guion : podGuiones[podId(e)];
  return g || null;
}
function podGuion(el, e){
  var caja = document.createElement("div"); caja.id = "podguion"; caja.className = "podguion";
  el.appendChild(caja);
  var g = podParrafos(e);
  if(!g){
    var esp = document.createElement("div"); esp.className = "podvacio"; esp.textContent = "buscando el texto…";
    caja.appendChild(esp);
    podTraerGuion(podId(e));
    return;
  }
  var notas = ((e.hilo || {}).notas) || [];
  g.forEach(function(x){
    var n = document.createElement(x.tipo === "cap" ? "h4" : "p");
    n.className = x.tipo === "cap" ? "podcap" : "podp";
    n.setAttribute("data-p", x.id);
    n.textContent = x.texto;
    if(x.tipo === "p") n.addEventListener("click", function(){ podNotaAbrir(e, x); });
    caja.appendChild(n);
    notas.filter(function(t){ return t.p === x.id; }).forEach(function(t){
      caja.appendChild(podNotaNodo(t));
    });
  });
}
function podNotaNodo(t){
  var d = document.createElement("div");
  d.className = "podnota" + (t.estado === "pendiente" ? " pendiente" : "");
  d.setAttribute("data-nota", t.id);
  d.textContent = (t.pron ? "pronunciación: " : "nota: ") + t.texto +
                  (t.cita ? " (" + t.cita + ")" : "") +
                  (t.estado === "pendiente" ? " · te la muestro para que la confirmes" : " · " + t.estado);
  return d;
}
// el guion de un episodio viejo no viaja en `widgets.json` (son ~25 kb cada uno): se pide por la lan
function podTraerGuion(id){
  if(podGuiones[id] || podGuiones["..." + id]) return Promise.resolve(null);
  podGuiones["..." + id] = true;
  return votLan().then(function(base){
    if(!base) throw new Error("sin lan");
    return lanFetch(base + "/podcast/" + encodeURIComponent(id), {cache: "no-store",
                    headers: {"authorization": "Bearer " + ctx.token}});
  }).then(function(r){
    if(!r || !r.ok) throw new Error("http " + (r && r.status));
    return r.json();
  }).then(function(j){
    podGuiones[id] = (j && j.guion) || [];
    if(pod.ep === id) podVistaPintar();
    return podGuiones[id];
  }).catch(function(){
    podGuiones[id] = [];
    if(pod.ep === id) podVistaPintar();
    return null;
  });
}
// tocar un parrafo (o una palabra, si hay algo seleccionado) deja una nota anclada ahi. una nota de pronunciacion
// NO se aplica sola al diccionario del tts: queda pendiente y se le muestra a facundo para que la confirme.
var podNotaM = null, podNotaPron = false;
function podSeleccion(){
  try{ return String((window.getSelection && window.getSelection().toString()) || "").trim().slice(0, 60); }
  catch(x){ return ""; }
}
function podNotaAbrir(e, par){
  var cita = podSeleccion();
  if(!podNotaM) podNotaM = modalMolde({id: "podnotamodal", z: 44, sinServer: true});
  podNotaPron = false;
  var cu = document.createElement("div");
  var f = document.createElement("div"); f.className = "rmfrase";
  f.textContent = cita || par.texto;
  cu.appendChild(f);
  var ta = document.createElement("textarea");
  ta.id = "podnotatxt";
  ta.placeholder = cita ? "qué querés decir de «" + cita + "»" : "una nota sobre este párrafo";
  ta.setAttribute("autocomplete", "off"); ta.setAttribute("autocapitalize", "off"); ta.setAttribute("spellcheck", "false");
  cu.appendChild(ta);
  var pron = moldeBoton({tipo: "caja", clase: "podpron", accion: function(){
    podNotaPron = !podNotaPron;
    pron.classList.toggle("on", podNotaPron);
    pron.textContent = (podNotaPron ? "✓ " : "") + "es de pronunciación";
  }});
  pron.textContent = "es de pronunciación";
  cu.appendChild(pron);
  return podNotaM.abrir({titulo: "una nota acá", cuenta: par.id, cuerpo: cu, botones: [
    {tipo: "term", txt: "guardar la nota", principal: true, accion: function(m){
      var t = String(ta.value || "").trim();
      if(!t){ m.estado("escribí la nota primero"); return; }
      podMandar(podId(e), [{id: lidNuevo(), ep: podId(e), tipo: "nota", p: par.id, cita: cita,
                            texto: t, pron: podNotaPron, ts: Date.now()}]).then(function(){
        m.estado("anotada"); setTimeout(function(){ m.cerrar(false); }, 600);
      }, function(err){ m.estado("no salió: " + (err && err.message || err)); });
    }}]});
}
// ---------- el hilo del episodio: la charla asincronica, en el tema del episodio y no en el chat ----------
function podHilo(el, e){
  var h = e.hilo || {}, ms = h.mensajes || [];
  if(!ms.length) return;
  var caja = document.createElement("div"); caja.id = "podhilo"; caja.className = "podhilo";
  el.appendChild(caja);
  ms.forEach(function(m){
    var d = document.createElement("div");
    d.className = "podmsg " + (m.quien === "flaudio" ? "de-flaudio" : "de-facundo");
    d.setAttribute("data-quien", m.quien);
    var q = document.createElement("span"); q.className = "podquien";
    q.textContent = (m.quien === "flaudio" ? "flaudio" : "vos") + " · " + (m.hora || "");
    d.appendChild(q);
    (m.audios || []).forEach(function(a){
      var f = document.createElement("span"); f.className = "podaudio";
      f.appendChild(reproductor(a.ruta, "escuchar lo que dejaste"));
      var s = document.createElement("span"); s.className = "dur"; s.textContent = a.dur || "";
      f.appendChild(s);
      d.appendChild(f);
    });
    if(m.texto){ var t = document.createElement("div"); t.className = "podtexto"; t.textContent = m.texto; d.appendChild(t); }
    if(m.proximo){ var pr = document.createElement("div"); pr.className = "podprox";
                   pr.textContent = "en el próximo episodio: " + m.proximo; d.appendChild(pr); }
    (m.acciones || []).forEach(function(a){
      var x = document.createElement("div"); x.className = "podaccion"; x.textContent = a;
      d.appendChild(x);
    });
    caja.appendChild(d);
  });
  if(h.esperando){
    var esp = document.createElement("div"); esp.className = "podespera";
    esp.textContent = "te contesto acá mismo, sin apuro";
    caja.appendChild(esp);
  }
}
// ---------- dejar varios audios, borrables uno por uno, y recien al `enviar` salen ----------
var podGrabando = false;
function podResponder(el, e){
  var caja = document.createElement("div"); caja.id = "podresp"; caja.className = "podresp";
  el.appendChild(caja);
  var fila = document.createElement("div"); fila.className = "podpend"; fila.id = "podpend";
  pod.audios.forEach(function(a, i){
    var f = document.createElement("span"); f.className = "podaud"; f.setAttribute("data-i", String(i));
    var b = document.createElement("button");
    b.type = "button"; b.className = "play"; b.textContent = "[▶]"; b.title = "escuchar";
    b.addEventListener("click", function(){ podOir(a, b); });
    var s = document.createElement("span"); s.className = "dur"; s.textContent = fmtTiempo(Math.round(a.ms / 1000));
    var x = moldeBoton({tipo: "no", txt: "×", aria: "borrar este audio", clase: "podx",
                        accion: function(){ podBorrar(i); }});
    [b, s, x].forEach(function(y){ f.appendChild(y); });
    fila.appendChild(f);
  });
  caja.appendChild(fila);
  var ta = document.createElement("textarea");
  ta.id = "podtxt"; ta.placeholder = "o escribilo (opcional)";
  ta.setAttribute("autocomplete", "off"); ta.setAttribute("autocapitalize", "off"); ta.setAttribute("spellcheck", "false");
  caja.appendChild(ta);
  var pie = document.createElement("div"); pie.className = "podpie";
  var gr = document.createElement("button");
  gr.id = "podgrab"; gr.type = "button"; gr.className = "ico";
  gr.title = "mantené apretado para dejar un audio"; gr.setAttribute("aria-label", "dejar un audio");
  gr.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg>';
  podApretar(gr);
  pie.appendChild(gr);
  var est = document.createElement("span"); est.id = "podestado"; est.className = "mestado";
  est.setAttribute("aria-live", "polite");
  pie.appendChild(est);
  var env = moldeBoton({tipo: "verde", txt: "enviar", clase: "selenviar", accion: function(){ podEnviar(); }});
  env.id = "podenviar";
  pie.appendChild(env);
  caja.appendChild(pie);
}
function podEstado(t){ var n = $("podestado"); if(n) n.textContent = t || ""; }
// tap and hold, igual que el micro del chat (1372): cada audio abre y cierra su micro
function podApretar(b){
  var apretado = false;
  b.addEventListener("pointerdown", function(ev){
    ev.preventDefault();
    if(b.setPointerCapture && ev.pointerId != null){ try{ b.setPointerCapture(ev.pointerId); }catch(x){} }
    podGrabando = true; apretado = true;
    b.classList.add("grabando");
    // caso 41: si el dedo se levanto mientras el micro abria (cartel de permiso de ios) no se graba nada
    empezarGrabacion(function(){ return apretado; }).then(function(ok){
      if(!ok){ podGrabando = false; b.classList.remove("grabando"); }
    });
  });
  function soltar(mandar){
    return function(ev){
      if(ev && ev.cancelable) ev.preventDefault();
      if(!apretado && !podGrabando && !ctx.grabador) return;
      apretado = false;
      b.classList.remove("grabando");
      if(!ctx.grabador){ if(!ctx.abriendoMicro) podGrabando = false; return; }
      terminarGrabacion(mandar !== false);
    };
  }
  b.addEventListener("pointerup", soltar(true));
  b.addEventListener("pointercancel", soltar(false));
  b.addEventListener("pointerleave", soltar(false));
  // caso 41: el release que no vuelve al boton (el audio del podcast queda en la fila, no se manda solo)
  document.addEventListener("pointerup", function(){ if(apretado) soltar(true)(null); }, true);
  document.addEventListener("pointercancel", function(){ if(apretado) soltar(false)(null); }, true);
  document.addEventListener("visibilitychange", function(){
    if(document.visibilityState === "hidden" && apretado) soltar(true)(null);
  });
}
function podSumarAudio(blob, mime, ms, dicho){
  pod.audios.push({blob: blob, mime: mime || blob.type || "audio/webm", ms: ms || 0,
                   texto: (dicho && (dicho.texto || (typeof dicho === "string" ? dicho : ""))) || ""});
  podVistaPintar();
  podEstado(pod.audios.length + (pod.audios.length === 1 ? " audio, lo mandás cuando quieras" : " audios sin enviar"));
  return null;
}
function podBorrar(i){
  pod.audios.splice(i, 1);
  podVistaPintar();
  podEstado("borrado");
  return pod.audios.length;
}
var podSon = null;
function podOir(a, b){
  if(podSon){ try{ podSon.pause(); }catch(x){} podSon = null; }
  try{
    var u = URL.createObjectURL(a.blob);
    podSon = new Audio(u);
    b.textContent = "[■]";
    podSon.addEventListener("ended", function(){ b.textContent = "[▶]"; URL.revokeObjectURL(u); });
    podSon.play();
  }catch(x){ b.textContent = "[x]"; }
}
// el `enviar`: recien aca salen. cada audio se sube al mismo lugar que los del chat (`audio/<hash>.<ext>`, por la
// lan y solo de respaldo al buzon) y despues va UN registro con todos, que el server suma al hilo del episodio.
function podEnviar(){
  var ep = pod.ep;
  if(!ep) return Promise.resolve(false);
  var ta = $("podtxt"), texto = String((ta && ta.value) || "").trim();
  if(!pod.audios.length && !texto){ podEstado("dejá un audio o escribí algo"); return Promise.resolve(false); }
  if(pod.enviando) return pod.enviando;
  podEstado("enviando…");
  var subidos = [], dichos = [];
  pod.enviando = pod.audios.reduce(function(pr, a){
    return pr.then(function(){
      return podSubirAudio(a).then(function(ruta){
        if(ruta) subidos.push({ruta: ruta, seg: Math.round(a.ms / 100) / 10});
        if(a.texto) dichos.push(a.texto);
      });
    });
  }, Promise.resolve()).then(function(){
    var cuerpo = [texto].concat(dichos).filter(Boolean).join("\n");
    return podMandar(ep, [{id: lidNuevo(), ep: ep, tipo: subidos.length ? "audios" : "texto",
                           audios: subidos, texto: cuerpo, ts: Date.now()}]);
  }).then(function(){
    pod.audios = [];
    if(ta) ta.value = "";
    podVistaPintar();                      // primero se repinta (el pie es nuevo) y recien despues se escribe el estado
    podEstado("enviado, te contesto acá");
    return true;
  }).catch(function(e){
    podEstado("no salió: " + (e && e.message || e));
    return false;
  }).then(function(r){ pod.enviando = null; return r; });
  return pod.enviando;
}
function podSubirAudio(a){
  return a.blob.arrayBuffer().then(function(buf){
    return sha12(buf).then(function(h){
      var ruta = nombreAudio(h, a.mime);
      return subirBuzon(ruta, bytesAb64(new Uint8Array(buf)), "audio", new Uint8Array(buf)).then(function(){
        ctx.audioUrls[ruta] = URL.createObjectURL(a.blob);    // ya lo tengo: no lo bajo para reproducirlo
        return ruta;
      });
    });
  });
}
// lan primero (`POST /podcast/<ep>`); sin lan, al buzon como cualquier registro (`seleccion-web/podcast-hilo--<id>.json`),
// que el daemon levanta con el mismo dedup por id
function podMandar(ep, regs){
  var eco = function(){ podEcoLocal(ep, regs); };
  return votLan().then(function(base){
    if(!base) throw new Error("sin lan");
    return lanFetch(base + "/podcast/" + encodeURIComponent(ep), {method: "POST", cache: "no-store",
      headers: {"authorization": "Bearer " + ctx.token, "content-type": "application/json"},
      body: JSON.stringify({registros: regs})});
  }).then(function(r){
    if(!r || !r.ok) throw new Error("http " + (r && r.status));
    eco(); return true;
  }, function(){
    return selBuzon("podcast-hilo", regs).then(function(){ eco(); return true; });
  });
}
// lo enviado se ve ya, sin esperar los 60 s del `widgets.json` (el server lo va a mandar igual en el proximo)
function podEcoLocal(ep, regs){
  var e = podEps().filter(function(x){ return podId(x) === ep; })[0];
  if(!e) return false;
  e.hilo = e.hilo || {mensajes: [], notas: [], esperando: 0};
  regs.forEach(function(r){
    if(r.tipo === "nota"){
      e.hilo.notas = (e.hilo.notas || []).concat([{id: r.id, p: r.p, cita: r.cita, texto: r.texto,
                                                   pron: !!r.pron, estado: "pendiente", hora: ""}]);
    }else{
      e.hilo.mensajes = (e.hilo.mensajes || []).concat([{id: r.id, quien: "facundo", hora: "recién",
                                                         texto: r.texto || "", audios: r.audios || []}]);
      e.hilo.esperando = (e.hilo.esperando || 0) + 1;
    }
  });
  podVistaPintar();
  return true;
}
// el mismo boton de texto que los audios del chat (`reproductor`), pero con la url de pages directa
function podPlay(v){
  var b = document.createElement("button");
  b.type = "button"; b.className = "play"; b.textContent = "[▶]";
  b.title = "escuchar " + v.voz;
  b.setAttribute("data-voz", v.voz);
  var au = null;
  function parar(){
    if(au) au.pause();
    b.textContent = "[▶]"; b.classList.remove("sonando");
    if(ctx.sonando === b) ctx.sonando = null;
  }
  b.__parar = parar;
  b.addEventListener("click", function(){
    if(ctx.sonando && ctx.sonando !== b && ctx.sonando.__parar) ctx.sonando.__parar();
    if(au && !au.paused){ parar(); return; }
    if(!au){
      au = new Audio(v.url);
      au.addEventListener("ended", parar);
      au.addEventListener("error", function(){ b.textContent = "[x]"; b.title = "no se pudo reproducir"; });
    }
    ctx.sonando = b;
    b.classList.add("sonando"); b.textContent = "[■]";
    var pr = au.play();
    if(pr && pr.catch) pr.catch(function(){ b.textContent = "[x]"; });
  });
  return b;
}

// ---------- 1676 {vista}: la vista `docs` (facundo, 2026-09-22) ----------
// "agregar al board una vista nueva `docs` que muestre los informes en markdown que el agente escribe dentro de
// `~/.claudio/<tema>/`, leible desde el celu y desde la mac". todo lo pesado es del server
// (`recetas/docs_vista.py`, `GET /docs`, `GET /docs/<id>`, `POST /docs/<id>`): indexar, renderizar el markdown a
// html y guardar lo que facundo tilda. la web pide, pinta y manda el toque; no parsea markdown ni escribe nunca un
// `.md`. cada fila de una tabla trae su tilde (`lo bajé`) y su nota, y eso vive en un `.estado.json` al lado.
// 2143 {cache}: lo ultimo que llego queda en localStorage y pinta el primer frame, pero entrar a la vista o abrir
// un informe SIEMPRE pide fresco; si el pedido falla queda lo cacheado CON aviso, nunca una pantalla en blanco.
// 1691 {vista} (facundo, 2026-09-22): "deberia poder ordenarse por fecha y agruparse O NO por tema". los dos
// controles viven arriba del indice y se recuerdan entre visitas en el localStorage del board, como el resto de
// las preferencias de vista (`agente_vista`). el server manda las dos vistas del mismo indice (`temas` agrupado y
// `docs` plano): ordenar o desagrupar NO vuelve a pedir nada.
var docs = {idx: null, doc: null, q: "", solapa: "docs", aviso: "", cargando: false, agrupar: true, orden: "fecha"};
var DOCS_LS = "agente_docs";
var DOCS_PREF_LS = "agente_docs_pref";
function docsPrefLeer(){
  try{
    var d = JSON.parse(localStorage.getItem(DOCS_PREF_LS) || "{}");
    if(typeof d.agrupar === "boolean") docs.agrupar = d.agrupar;
    if(d.orden === "titulo" || d.orden === "fecha") docs.orden = d.orden;
  }catch(x){}
  return {agrupar: docs.agrupar, orden: docs.orden};
}
function docsPrefGuardar(){
  try{ localStorage.setItem(DOCS_PREF_LS, JSON.stringify({agrupar: !!docs.agrupar, orden: docs.orden})); }catch(x){}
}
function docsAgrupar(si){ docs.agrupar = !!si; docsPrefGuardar(); docsPintar(); return docs.agrupar; }
function docsOrden(cual){ docs.orden = cual === "titulo" ? "titulo" : "fecha"; docsPrefGuardar(); docsPintar(); return docs.orden; }
function docsCacheLeer(k){
  try{ var d = JSON.parse(localStorage.getItem(DOCS_LS) || "{}"); return d[k] || null; }catch(x){ return null; }
}
function docsCacheGuardar(k, v){
  try{
    var d = JSON.parse(localStorage.getItem(DOCS_LS) || "{}");
    d[k] = v;
    var ks = Object.keys(d);
    if(ks.length > 12) ks.slice(0, ks.length - 12).forEach(function(x){ if(x !== "idx") delete d[x]; });
    localStorage.setItem(DOCS_LS, JSON.stringify(d));
  }catch(x){}
}
function docsPedir(ruta, opts){
  var oBase = opts || {};
  var metodo = String(oBase.method || "GET").toUpperCase();
  function intentar(reintento){
    var buscar = (reintento && typeof ctx.probarLan === "function") ? ctx.probarLan() : votLan();
    return buscar.then(function(base){
      if(!base) throw new Error("sin lan");
      var o = Object.assign({}, oBase);
      o.cache = "no-store";
      o.headers = Object.assign({"authorization": "Bearer " + ctx.token}, oBase.headers || {});
      return lanFetch(base + ruta, o);
    }).then(function(r){
      if(!r || !r.ok){
        var st = r && r.status;
        var e = new Error("http " + st);
        e.status = st;
        throw e;
      }
      return r.json();
    }).catch(function(e){
      var transitorio = !e || !e.status || e.status === 502 || e.status === 503 || e.status === 504 || e.message === "sin lan";
      if(!reintento && metodo === "GET" && transitorio){
        return new Promise(function(ok){ setTimeout(ok, 500); }).then(function(){ return intentar(true); });
      }
      throw e;
    });
  }
  return intentar(false);
}
// el indice: siempre fresco del server, con lo cacheado pintado mientras llega
function docsCargarIndice(){
  var cache = docsCacheLeer("idx:" + docs.solapa);
  if(!docs.idx && cache){ docs.idx = cache; docs.aviso = ""; docsPintar(); }
  docs.cargando = true;
  return docsPedir("/docs" + (docs.solapa === "archivados" ? "?archivados=1" : "")).then(function(j){
    docs.idx = j; docs.aviso = ""; docs.cargando = false;
    docsCacheGuardar("idx:" + docs.solapa, j);
    docsPintar();
    return j;
  }).catch(function(e){
    docs.cargando = false;
    docs.aviso = "no llegué al server (" + (e && e.message || e) + ")" + (docs.idx ? ": esto es lo último que tenía" : "");
    docsPintar();
    return null;
  });
}
function docsAbrir(id){
  var cache = docsCacheLeer("doc:" + id);
  docs.doc = cache && cache.id === id ? cache : {id: id, titulo: "", html: "", filas: [], cargando: true};
  docs.aviso = "";
  docsPintar();
  return docsPedir("/docs/" + encodeURIComponent(id)).then(function(j){
    if(!j || j.error) throw new Error(j && j.error || "no existe");
    docs.doc = j; docs.aviso = "";
    docsCacheGuardar("doc:" + id, j);
    docsPintar();
    return j;
  }).catch(function(e){
    docs.aviso = "no llegué al server (" + (e && e.message || e) + ")" + (docs.doc && docs.doc.html ? ": esto es lo último que tenía" : "");
    if(docs.doc) docs.doc.cargando = false;
    docsPintar();
    return null;
  });
}
function docsCerrarDoc(){ docs.doc = null; docs.aviso = ""; docsPintar(); return docsCargarIndice(); }
function docsSolapa(cual){
  docs.solapa = cual === "archivados" ? "archivados" : "docs";
  docs.doc = null; docs.idx = null;
  docsPintar();
  return docsCargarIndice();
}
// tildar una fila, dejarle una nota o archivar el informe: el server contesta el doc entero ya repintado
function docsMandar(cuerpo){
  var id = (docs.doc || {}).id;
  if(!id) return Promise.resolve(null);
  return docsPedir("/docs/" + encodeURIComponent(id), {method: "POST",
      headers: {"content-type": "application/json"}, body: JSON.stringify(cuerpo)}).then(function(j){
    if(!j || j.error) throw new Error(j && j.error || "no se pudo");
    docs.doc = j; docs.aviso = "";
    docsCacheGuardar("doc:" + id, j);
    docsPintar();
    return j;
  }).catch(function(e){
    docs.aviso = "no se pudo guardar (" + (e && e.message || e) + ")";
    docsPintar();
    return null;
  });
}
function docsTilde(fila, valor, ref){ return docsMandar({fila: fila, tilde: !!valor, ref: ref || ""}); }
function docsNota(fila, texto){ return docsMandar({fila: fila, nota: String(texto == null ? "" : texto)}); }
function docsArchivar(si){
  return docsMandar({archivar: !!si}).then(function(j){
    if(j) docsCacheGuardar("idx:" + docs.solapa, null);
    return j;
  });
}
var docsNotaM = null;
function docsNotaAbrir(fila, ref, nota){
  if(!docsNotaM) docsNotaM = modalMolde({id: "docsnotamodal", z: 44, sinServer: true});
  var cu = document.createElement("div");
  var f = document.createElement("div"); f.className = "rmfrase"; f.textContent = ref || fila;
  cu.appendChild(f);
  var ta = document.createElement("textarea");
  ta.id = "docsnotatxt"; ta.value = nota || "";
  ta.placeholder = "una nota corta sobre esta fila";
  ta.setAttribute("autocomplete", "off"); ta.setAttribute("autocapitalize", "off"); ta.setAttribute("spellcheck", "false");
  cu.appendChild(ta);
  return docsNotaM.abrir({titulo: "una nota acá", cuenta: fila, cuerpo: cu, botones: [
    {tipo: "term", txt: "guardar la nota", principal: true, accion: function(m){
      docsNota(fila, ta.value).then(function(j){
        if(j){ m.estado("anotada"); setTimeout(function(){ m.cerrar(false); }, 500); }
        else m.estado("no salió");
      });
    }},
    {tipo: "term", txt: "borrar la nota", accion: function(m){
      docsNota(fila, "").then(function(){ m.cerrar(false); });
    }}]});
}
// ---------- pintado ----------
var docsIxNodo = null, docsIxFirma = "", docsIxScroll = 0;
function docsPintar(){
  var el = $("docsvista");
  if(!el) return "";
  el.textContent = "";
  var hay = !!docs.doc;
  // el indice y el informe son SIEMPRE dos paneles en el dom: en el celu se ve uno solo (sub-vistas separadas,
  // como hoy) y en desktop el css los pone lado a lado, el indice fijo a la izquierda y el doc con el ancho que sobra
  el.classList.toggle("condoc", hay);
  $("docsback").classList.toggle("oculta", !hay);
  $("docstitulo").textContent = hay ? (docs.doc.titulo || "informe") : "docs";
  $("docscuenta").textContent = hay ? ((docs.doc.tema || "") + (docs.doc.fecha ? " · " + docs.doc.fecha : ""))
                                    : (docs.idx ? docs.idx.total + (docs.idx.total === 1 ? " informe" : " informes") : "");
  if(docs.aviso){
    var a = document.createElement("div"); a.className = "dvaviso"; a.textContent = docs.aviso;
    el.appendChild(a);
  }
  var sp = document.createElement("div"); sp.className = "dvsplit"; sp.id = "docssplit";
  el.appendChild(sp);
  // el indice se rearma SOLO si cambio algo suyo (solapa, orden, agrupar, busqueda o el indice del server): asi
  // tildar una fila no vuelve a dibujar los 480 informes ni le mueve el scroll a facundo
  var firma = [docs.solapa, docs.orden, docs.agrupar ? 1 : 0,
               (docs.idx || {}).ts, (docs.idx || {}).total, docs.idx ? 1 : 0].join("|");
  var ix;
  if(docsIxNodo && docsIxFirma === firma){
    ix = docsIxNodo;
    sp.appendChild(ix);
  }else{
    ix = document.createElement("div"); ix.className = "dvindice"; ix.id = "docsindice";
    sp.appendChild(ix);          // `docsPintarIndice` busca `#docslista` por id: el panel va al dom ANTES de pintarlo
    docsPintarIndice(ix);
    docsIxNodo = ix; docsIxFirma = firma; docsIxScroll = 0;
  }
  ix.scrollTop = docsIxScroll;
  ix.onscroll = function(){ docsIxScroll = ix.scrollTop; };
  var dd = document.createElement("div"); dd.className = "dvdoc"; dd.id = "docsdoc";
  sp.appendChild(dd);
  if(hay) docsPintarDoc(dd);
  return el.innerHTML;
}
function docsPintarIndice(el){
  // las dos solapas, con el molde de la campana (2022): la puesta en verde
  var sol = document.createElement("div"); sol.className = "dvsol";
  [["docs", "docs"], ["archivados", "archivados" + (docs.idx && docs.idx.archivados ? " (" + docs.idx.archivados + ")" : "")]]
    .forEach(function(x){
      var b = document.createElement("button");
      b.type = "button"; b.className = "dvsolb" + (docs.solapa === x[0] ? " on" : "");
      b.setAttribute("data-solapa", x[0]); b.textContent = x[1];
      b.addEventListener("click", function(){ docsSolapa(x[0]); });
      sol.appendChild(b);
    });
  el.appendChild(sol);
  var bus = document.createElement("input");
  bus.id = "docsq"; bus.className = "dvq"; bus.type = "search"; bus.value = docs.q;
  bus.placeholder = "buscar por título";
  bus.setAttribute("autocomplete", "off"); bus.setAttribute("autocapitalize", "off"); bus.setAttribute("spellcheck", "false");
  bus.addEventListener("input", function(){ docs.q = bus.value; docsPintarLista(); });
  el.appendChild(bus);
  // 1691: agrupar por tema si/no, y el orden. lo elegido se recuerda y no pide nada al server
  var ctl = document.createElement("div"); ctl.className = "dvctl";
  var g = document.createElement("button");
  g.type = "button"; g.id = "docsagrupar"; g.className = "dvctlb" + (docs.agrupar ? " on" : "");
  g.setAttribute("data-agrupar", docs.agrupar ? "1" : "0");
  g.setAttribute("aria-pressed", docs.agrupar ? "true" : "false");
  g.textContent = "agrupar por tema";
  g.addEventListener("click", function(){ docsAgrupar(!docs.agrupar); });
  ctl.appendChild(g);
  // el orden viaja junto: si la fila no entra, corta ENTRE el toggle y el orden, nunca entre `fecha` y `titulo`
  var gr = document.createElement("span"); gr.className = "dvctlo";
  var sep = document.createElement("span"); sep.className = "dvctlr"; sep.textContent = "orden";
  gr.appendChild(sep);
  [["fecha", "fecha"], ["titulo", "t\u00edtulo"]].forEach(function(x){
    var b = document.createElement("button");
    b.type = "button"; b.className = "dvctlb" + (docs.orden === x[0] ? " on" : "");
    b.setAttribute("data-orden", x[0]);
    b.setAttribute("aria-pressed", docs.orden === x[0] ? "true" : "false");
    b.textContent = x[1];
    b.addEventListener("click", function(){ docsOrden(x[0]); });
    gr.appendChild(b);
  });
  ctl.appendChild(gr);
  el.appendChild(ctl);
  var lista = document.createElement("div"); lista.id = "docslista"; lista.className = "dvlista";
  el.appendChild(lista);
  docsPintarLista();
}
// la lista plana la manda el server (`indice().docs`); un indice viejo cacheado sin ella se aplana aca
function docsPlano(){
  var idx = docs.idx || {};
  if(idx.docs && idx.docs.length) return idx.docs.slice();
  var out = [];
  (idx.temas || []).forEach(function(t){ (t.docs || []).forEach(function(d){ out.push(d); }); });
  return out;
}
function docsOrdenar(ds){
  var l = ds.slice();
  if(docs.orden === "titulo") l.sort(function(a, b){
    var x = (a.titulo || a.archivo || ""), y = (b.titulo || b.archivo || "");
    return x.localeCompare(y, "es", {sensitivity: "base"}) || (b.mtime || 0) - (a.mtime || 0);
  });
  else l.sort(function(a, b){ return (b.mtime || 0) - (a.mtime || 0); });
  return l;
}
// agrupado si = un grupo por tema, como siempre (el orden de los grupos lo da el primero de la lista ya ordenada);
// agrupado no = UNA sola lista, con el tema como etiqueta chica en cada fila
function docsFiltrados(){
  var q = String(docs.q || "").trim().toLowerCase();
  var plano = docsOrdenar(docsPlano().filter(function(d){
    return !q || (d.titulo || "").toLowerCase().indexOf(q) >= 0 || (d.archivo || "").toLowerCase().indexOf(q) >= 0 ||
           (d.tema || "").toLowerCase().indexOf(q) >= 0;
  }));
  if(!docs.agrupar) return plano.length ? [{tema: "", docs: plano, plano: true}] : [];
  var orden = [], por = {};
  plano.forEach(function(d){
    if(!por[d.tema]){ por[d.tema] = []; orden.push(d.tema); }
    por[d.tema].push(d);
  });
  return orden.map(function(t){ return {tema: t, docs: por[t]}; });
}
function docsPintarLista(){
  var el = $("docslista");
  if(!el) return "";
  el.textContent = "";
  var temas = docsFiltrados();
  if(!temas.length){
    var v = document.createElement("div"); v.className = "dvvacio";
    v.textContent = docs.idx ? (docs.q ? "ningún informe con ese título" :
                    (docs.solapa === "archivados" ? "no archivaste ninguno todavía" : "todavía no hay informes"))
                  : "pidiéndole el índice al server…";
    el.appendChild(v);
    return el.innerHTML;
  }
  temas.forEach(function(t){
    if(!t.plano){
      var h = document.createElement("div"); h.className = "dvtema";
      h.textContent = t.tema;
      var n = document.createElement("span"); n.className = "dvteman"; n.textContent = t.docs.length;
      h.appendChild(n);
      el.appendChild(h);
    }
    t.docs.forEach(function(d){
      var b = moldeBoton({tipo: "caja"});
      b.className += " dvfila";
      b.setAttribute("data-doc", d.id);
      if(t.plano){
        var tg = document.createElement("span"); tg.className = "dvtag";
        tg.setAttribute("data-tema", d.tema); tg.textContent = d.tema;
        b.appendChild(tg);
      }
      var ti = document.createElement("span"); ti.className = "dvtit"; ti.textContent = d.titulo || d.archivo;
      var fe = document.createElement("span"); fe.className = "dvfecha"; fe.textContent = d.fecha || "";
      b.appendChild(ti); b.appendChild(fe);
      if(d.tildes){ var c = document.createElement("span"); c.className = "dvtildes"; c.textContent = "✓ " + d.tildes; b.appendChild(c); }
      if(d.notas){ var nn = document.createElement("span"); nn.className = "dvnotasn"; nn.textContent = "✎ " + d.notas; b.appendChild(nn); }
      b.addEventListener("click", function(){ docsAbrir(d.id); });
      el.appendChild(b);
    });
  });
  return el.innerHTML;
}
function docsPintarDoc(el){
  var d = docs.doc || {};
  var pie = document.createElement("div"); pie.className = "dvbarra";
  var meta = document.createElement("span"); meta.className = "dvmeta";
  meta.textContent = (d.rel || "") + (d.tildes ? " · " + d.tildes + " tildadas" : "") +
                     (d.archivado ? " · archivado " + (d.archivado_hora || "") : "");
  pie.appendChild(meta);
  var arch = moldeBoton({tipo: "term", txt: d.archivado ? "desarchivar" : "archivar",
                         accion: function(){ docsArchivar(!d.archivado); }});
  arch.className += " dvarch";
  pie.appendChild(arch);
  el.appendChild(pie);
  var cuerpo = document.createElement("div"); cuerpo.className = "dvmd"; cuerpo.id = "docsmd";
  if(d.cargando && !d.html) cuerpo.textContent = "abriendo el informe…";
  else cuerpo.innerHTML = d.html || "";   // html renderizado POR EL SERVER (docs_vista.render), nunca markdown acá
  el.appendChild(cuerpo);
}

    function init() {

// [extraido a web/modulos/chat.js]
// [extraido a web/modulos/votador.js]
$("podx").addEventListener("click", function(){ podAbrirEp(null); vistaVolver(); });
docsPrefLeer();
// un solo listener delegado para los tildes y las notas de todas las filas
$("docsvista").addEventListener("click", function(e){
  var t = e.target.closest(".dvtilde");
  if(t){
    var fila = t.getAttribute("data-tilde"), tr = t.closest("tr");
    var puesto = t.getAttribute("aria-pressed") === "true";
    // se pinta en el acto y despues se confirma con lo que conteste el server
    t.setAttribute("aria-pressed", puesto ? "false" : "true");
    t.classList.toggle("puesto", !puesto);
    t.textContent = puesto ? "" : "✓";
    if(tr) tr.classList.toggle("dvok", !puesto);
    docsTilde(fila, !puesto, tr ? (tr.cells[1] ? tr.cells[1].textContent : "") : "");
    return;
  }
  var n = e.target.closest(".dvnota");
  if(n){
    var f2 = n.getAttribute("data-nota"), tr2 = n.closest("tr");
    docsNotaAbrir(f2, tr2 && tr2.cells[1] ? tr2.cells[1].textContent : f2, n.classList.contains("tiene") ? n.textContent : "");
  }
});
$("ver-docs").addEventListener("click", function(){ vistaPoner("docs"); });
$("docsx").addEventListener("click", function(){ docs.doc = null; vistaVolver(); });
$("docsback").addEventListener("click", function(){ if(docs.doc) docsCerrarDoc(); else vistaVolver(); });
    }

    function initPost() {
// 1922 {vistatinder}: el `←` de la vista `podcast` vuelve a su `home`, igual que el del tinder
$("podback").addEventListener("click", function(){ podAbrirEp(null); });
    }

    var _mod = {
      init: init,
      initPost: initPost,
      docsCargarIndice: docsCargarIndice,
      docsCerrarDoc: docsCerrarDoc,
      docsPedir: docsPedir,
      docsPintar: docsPintar,
      homePintar: homePintar,
      podAbrirEp: podAbrirEp,
      podSumarAudio: podSumarAudio,
      podVistaPintar: podVistaPintar,
      agente: {
        docsPintar: docsPintar
,
        docsCargarIndice: docsCargarIndice
,
        docsAbrir: docsAbrir
,
        docsCerrarDoc: docsCerrarDoc
,
        docsSolapa: docsSolapa
,
        docsTilde: docsTilde
,
        docsNota: docsNota
,
        docsArchivar: docsArchivar
,
        docsAgrupar: docsAgrupar
,
        docsOrden: docsOrden
,
        docsPref: docsPrefLeer
,
        docsFiltrados: docsFiltrados
,
        docsBuscar: function(q){ docs.q = q; docsPintarLista(); return docsFiltrados(); }
,
        docsEstado: function(){ return {solapa: docs.solapa, q: docs.q, aviso: docs.aviso,
    agrupar: !!docs.agrupar, orden: docs.orden,
    doc: docs.doc ? {id: docs.doc.id, titulo: docs.doc.titulo, tildes: docs.doc.tildes, archivado: !!docs.doc.archivado} : null,
    total: (docs.idx || {}).total, archivados: (docs.idx || {}).archivados}; }
,
        podVista: function(){ return {ep: pod.ep, eps: podEps().length,
    cajas: [].map.call(document.querySelectorAll("#podvista [data-ep]"), function(b){ return b.getAttribute("data-ep"); }),
    titulo: $("podtitulo").textContent, cuenta: $("podcuenta").textContent,
    back: !$("podback").classList.contains("oculta"),
    players: [].map.call(document.querySelectorAll("#podvista .podvoz .play"), function(b){ return b.getAttribute("data-voz"); }),
    // 1939 {vistapodcast}: las tarjetas del `home`, el guion leible, las notas ancladas, el hilo y la fila de audios
    cuadradas: [].map.call(document.querySelectorAll("#podvista .podcard"), function(c){
      var r = c.getBoundingClientRect();
      return {ep: c.getAttribute("data-ep") || c.getAttribute("data-prog"), an: Math.round(r.width), al: Math.round(r.height)}; }),
    prog: [].map.call(document.querySelectorAll("#podvista [data-prog]"), function(c){ return c.getAttribute("data-prog"); }),
    parrafos: [].map.call(document.querySelectorAll("#podvista .podp"), function(x){ return x.getAttribute("data-p"); }),
    caps: document.querySelectorAll("#podvista .podcap").length,
    notas: [].map.call(document.querySelectorAll("#podvista .podnota"), function(x){ return x.textContent; }),
    hilo: [].map.call(document.querySelectorAll("#podvista .podmsg"), function(x){ return x.getAttribute("data-quien"); }),
    pend: [].map.call(document.querySelectorAll("#podvista .podaud"), function(x){ return x.querySelector(".dur").textContent; }),
    enviar: !!document.getElementById("podenviar"), grabar: !!document.getElementById("podgrab"),
    estado: (document.getElementById("podestado") || {}).textContent || "",
    nativo: document.querySelectorAll("#podvista audio").length}; }
,
        podAbrirEp: podAbrirEp
,
        podHomePoner: function(){ pod.ep = null; pod.audios = []; return podVistaPintar(); }
,
        podAudio: function(seg){ return podSumarAudio(new Blob(["x"], {type: "audio/webm"}), "audio/webm", (seg || 1) * 1000, null); }
,
        podBorrar: podBorrar
,
        podEnviar: podEnviar
,
        podNota: function(pid){
    var e = podEps().filter(function(x){ return podId(x) === pod.ep; })[0];
    var g = (e && podParrafos(e)) || [];
    var par = g.filter(function(x){ return x.id === pid; })[0];
    return par ? podNotaAbrir(e, par) : false; }
,
        podVistaPintar: podVistaPintar

      }
    };
    Object.defineProperties(_mod, {
      docs: { get: function(){ return docs; }, set: function(val){ docs = val; }, enumerable: true },
      pod: { get: function(){ return pod; }, set: function(val){ pod = val; }, enumerable: true },
      podGrabando: { get: function(){ return podGrabando; }, set: function(val){ podGrabando = val; }, enumerable: true }
    });
    return _mod;
  }

  root.FlosVistasExtra = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
