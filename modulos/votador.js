// Votador por pares, animaciones spinner, seleccion, gracia e instatinder (Ola 2 modularizacion, orden 7362).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosVotador y recibe sus dependencias del shell via crear(ctx).
(function (root) {
  "use strict";

  function crear(ctx) {
    // Constantes y referencias inmutables del shell
    var $ = ctx.$, API = ctx.API, REPO = ctx.REPO, imgUrls = ctx.imgUrls, lan = ctx.lan, txt = ctx.txt;
    // Funciones compartidas del shell y modulos hermanos
    var abrirTab = ctx.abrirTab, ajustarAlto = ctx.ajustarAlto, api = ctx.api, bajarImagen = ctx.bajarImagen, capaMostrar = ctx.capaMostrar, capaOcultar = ctx.capaOcultar;
    var capaTope = ctx.capaTope, docsPedir = ctx.docsPedir, fecha = ctx.fecha, fmtTiempo = ctx.fmtTiempo, guardarBorrador = ctx.guardarBorrador, lanFetch = ctx.lanFetch;
    var lidNuevo = ctx.lidNuevo, mandar = ctx.mandar, modalMolde = ctx.modalMolde, moldeBoton = ctx.moldeBoton, ponerCaja = ctx.ponerCaja, probarLan = ctx.probarLan;
    var srcBuzon = ctx.srcBuzon, tecladoFisico = ctx.tecladoFisico, temaActivo = ctx.temaActivo, textoAb64 = ctx.textoAb64, verImagen = ctx.verImagen, vistaEs = ctx.vistaEs;
    var vistaPoner = ctx.vistaPoner, vistaVolver = ctx.vistaVolver, vvActual = ctx.vvActual;

// ---------- votador por pares y animaciones del spinner (facundo, 2026-09-14, orden 1373) ----------
// la ruedita de `estado-chat` se cambia por animaciones de caracteres (`animaciones.json`: una linea por cuadro, todos
// del mismo ancho). facundo las elige de a pares: dos corriendo en vivo, `esta` debajo de cada una y `basta`. cada
// voto sale al endpoint de la lan (`/votos/<coleccion>`, `recetas/votador.py`) y, sin red, queda en localStorage hasta
// que vuelve (id por voto: nunca cuenta dos veces). elo igual al de python; el spinner sale al azar entre las de
// arriba. `basta` cierra y abre una caja: lo que escribe va al chat de tools como mensaje normal. las nuevas las hace
// opus en el server cuando quedan 2 sin ver (`recetas/animaciones.py`) y llegan con el proximo GET.
var VOT_COL = "animaciones", VOT_TOP = 3, ELO_BASE = 1000, ELO_K = 32, ANIM_TICK = 40, VOT_CADA = 30000, VOT_REPE_MS = 200;
var anims = {items: [], votos: [], abierta: null, fuente: null, gustos: {puntaje: {}, ids: []}};
var votPar = null, votAbierto = false, votSubiendo = null, votOtra = false, votCadaTimer = null, votUlt = 0;
var animEls = [], animTimer = null;
function animLargo(s){ return Array.from(String(s)).length; }
function animValida(a){
  if(!a || !a.id || !a.frames || a.frames.length < 2) return false;
  var n = animLargo(a.frames[0]);
  return n > 0 && a.frames.every(function(f){ return typeof f === "string" && animLargo(f) === n; });
}
// 1670: `ritmo` opcional, un ms por cuadro (acelera, frena, pausa). sin `ritmo` el pulso es `intervalo` parejo.
// los cortes acumulados se calculan una vez por animacion y se cachean por id + cantidad de cuadros.
var animDurs = {};
function animDur(a){
  var k = a.id + ":" + a.frames.length, d = animDurs[k];
  if(d) return d;
  var r = (a.ritmo && a.ritmo.length === a.frames.length) ? a.ritmo : null, iv = a.intervalo || 120, t = 0, ac = [];
  for(var i = 0; i < a.frames.length; i++){ t += Math.max(1, r ? r[i] : iv); ac.push(t); }
  d = animDurs[k] = {ac: ac, tot: t};
  return d;
}
function animIdx(a, ms){
  var d = animDur(a), t = Math.max(0, ms) % d.tot;
  for(var i = 0; i < d.ac.length; i++) if(t < d.ac[i]) return i;
  return d.ac.length - 1;
}
function animCuadro(a, ms){ return a.frames[animIdx(a, ms)]; }
// 1397: color por cuadro (`colores`, uno por cuadro, #rrggbb); sin colores hereda el del texto
// 1670: un cuadro puede traer una lista de colores, uno por caracter (las de 3 y 4 multicolor de verdad)
function animColor(a, ms){ return a.colores && a.colores.length === a.frames.length ? a.colores[animIdx(a, ms)] : ""; }
// pinta el cuadro: color plano en el `span`, o un `<i>` por caracter cuando el cuadro trae color por caracter
function animPintar(el, cuadro, co){
  var chs = Array.isArray(co) ? Array.from(cuadro) : null;
  if(!chs){
    if(el.firstElementChild) el.textContent = "";
    if(el.textContent !== cuadro) el.textContent = cuadro;
    el.style.color = co || "";
    return;
  }
  if(el.childElementCount !== chs.length){
    el.textContent = "";
    for(var j = 0; j < chs.length; j++) el.appendChild(document.createElement("i"));
  }
  el.style.color = "";
  for(var i = 0; i < chs.length; i++){
    var n = el.children[i], c = co[i] || "";
    if(n.textContent !== chs[i]) n.textContent = chs[i];
    if(n.style.color !== c) n.style.color = c;
  }
}
function animPoner(el, a, t0){
  if(!el || !a) return;
  el.classList.add("anim");
  el.dataset.anim = a.id;
  el.dataset.medida = a.frames[0];   // todos los cuadros tienen el mismo largo: el ancho no salta
  animEls = animEls.filter(function(x){ return x.el !== el; });
  var x = {el: el, a: a, t0: t0 || Date.now()};
  animEls.push(x);
  animPintar(el, animCuadro(a, Date.now() - x.t0), animColor(a, Date.now() - x.t0));
  if(!animTimer) animTimer = setInterval(animTick, ANIM_TICK);
}
function animSacar(dentro){ animEls = animEls.filter(function(x){ return !dentro.contains(x.el); }); }
function animTick(){
  var ahora = Date.now();
  animEls = animEls.filter(function(x){ return x.el.isConnected; });
  animEls.forEach(function(x){
    // `animPintar` compara contra el dom antes de escribir: nunca se saltea un cuadro aunque algo de afuera
    // (el render de `#vuelo`) haya pisado el texto
    animPintar(x.el, animCuadro(x.a, ahora - x.t0), animColor(x.a, ahora - x.t0));
  });
  if(!animEls.length){ clearInterval(animTimer); animTimer = null; }
}
function votLeer(s, def){
  try{ var v = localStorage.getItem("agente_votos_" + VOT_COL + "_" + s); return v === null ? def : JSON.parse(v); }catch(x){ return def; }
}
function votEscribir(s, v){ try{ localStorage.setItem("agente_votos_" + VOT_COL + "_" + s, JSON.stringify(v)); }catch(x){} }
function votMs(ts){ ts = Number(ts) || 0; return ts > 1e11 ? ts : ts * 1000; }
// 1441 (facundo, 2026-09-15: el ipad abria el modal viejo): el server confirmo que la votacion esta cerrada, asi que
// lo guardado en este equipo se tira (`basta` y los votos que nunca subieron) y el modal, si estaba abierto, se cierra.
// nada de esto la puede reabrir despues: `votAbrirPendiente` pide `abierta === true` (solo lo dice el server) y un toque de facundo.
function votCerrada(){
  votEscribir("pend", []);
  votEscribir("basta", false);
  // si acabas de tocar `basta` estas escribiendo en la caja de `vtfin`: eso no se cierra solo
  if(votAbierto && $("vtfin").classList.contains("oculta")) votCerrar();
}
function votRecibir(e, fuente){
  if(!e || !e.items) return false;
  // 1453: solo las marcadas de cada largo hasta 4 (`origen: largo-N`); la cache vieja y las iniciales no entran
  var its = e.items.filter(function(a){ return animValida(a) && animRotable(a); }).map(animBraille);
  if(!its.length) return false;
  anims.items = its;
  if(e.votos) anims.votos = e.votos;
  if(e.gustos) anims.gustos = animGusServer(e.gustos);
  // 1442: `abierta` solo la cree si viene del server; la cache y el `animaciones.json` de pages no la confirman
  fuente = fuente || "server";
  // 1442: `abierta` solo del server. 1441: y un `false` del server borra lo que quedo guardado aca (el `basta` y los
  // votos pendientes de un modal viejo), asi ni el cache ni una recarga lo pueden resucitar.
  if(typeof e.abierta === "boolean" && fuente === "server"){
    anims.abierta = e.abierta;
    if(e.abierta === false) votCerrada();
  }
  anims.fuente = fuente;
  votEscribir("cache", {items: anims.items, votos: anims.votos, gustos: anims.gustos});
  return true;
}
var ANIM_TOPE = 4;
// 1453: en las de braille el espacio mide menos que el punto braille (`lluvia-braille-4` saltaba): va el braille vacio
function animBraille(a){
  if(!a.frames.some(function(f){ return /[⠁-⣿]/.test(f); })) return a;
  var b = {}; Object.keys(a).forEach(function(k){ b[k] = a[k]; });
  b.frames = a.frames.map(function(f){ return f.replace(/ /g, "⠀"); });
  return b;
}
function animRotable(a){
  var m = /^largo-([1-9])$/.exec(a && a.origen || ""), n = animLargo(a.frames[0]);
  return !!m && +m[1] === n && n <= ANIM_TOPE;
}
// gustos del toque (1682): un `puntaje` por animacion (mas de esto +1, menos de esto -1). el server manda
// `puntaje` e `ids` (los toques que ya recibio); los de este equipo (`gustos_loc`) se suman mientras el server
// no los tenga y se sueltan solos cuando aparecen en `ids`. un `mas`/`no` viejo (widgets.json de antes) se traduce.
function animGusServer(g){
  g = g || {};
  var p = {};
  Object.keys(g.puntaje || {}).forEach(function(id){ p[id] = +g.puntaje[id] || 0; });
  Object.keys(g.mas || {}).forEach(function(id){ p[id] = (p[id] || 0) + (+g.mas[id] || 0); });
  (g.no || []).forEach(function(id){ p[id] = (p[id] || 0) - 1; });
  return {puntaje: p, ids: g.ids || []};
}
function animGus(){
  var p = {}, srv = anims.gustos || {}, ids = {};
  Object.keys(srv.puntaje || {}).forEach(function(id){ p[id] = +srv.puntaje[id] || 0; });
  (srv.ids || []).forEach(function(id){ ids[id] = true; });
  var loc = votLeer("gustos_loc", []), viva = [];
  if(!Array.isArray(loc)) loc = [];   // el formato viejo ({mas, no}) no se puede sumar sin repetir: se descarta
  loc.forEach(function(r){
    if(!r || !r.id || !r.anim || ids[r.id]) return;
    viva.push(r);
    p[r.anim] = (p[r.anim] || 0) + (+r.d || 0);
  });
  if(viva.length !== loc.length) votEscribir("gustos_loc", viva);
  return {puntaje: p};
}
function animPeso(id, g){ return Math.max(1, 1 + ((g || animGus()).puntaje[id] || 0)); }
// los del server + los que todavia no subieron, sin repetir id, por fecha
function votTodos(){
  var ids = {}, out = [];
  anims.votos.concat(votLeer("pend", [])).forEach(function(v){
    if(!v || !v.g || !v.p || (v.id && ids[v.id])) return;
    if(v.id) ids[v.id] = true;
    out.push({g: v.g, p: v.p, ts: votMs(v.ts), id: v.id});
  });
  return out.sort(function(a, b){ return a.ts - b.ts; });
}
function animRanking(){
  var r = {}, g = {}, p = {};
  anims.items.forEach(function(a){ r[a.id] = ELO_BASE; });
  votTodos().forEach(function(v){
    var rg = r[v.g] === undefined ? ELO_BASE : r[v.g], rp = r[v.p] === undefined ? ELO_BASE : r[v.p];
    var d = ELO_K * (1 - 1 / (1 + Math.pow(10, (rp - rg) / 400)));
    r[v.g] = rg + d; r[v.p] = rp - d;
    g[v.g] = (g[v.g] || 0) + 1; p[v.p] = (p[v.p] || 0) + 1;
  });
  return anims.items.map(function(a, i){ return {id: a.id, a: a, elo: r[a.id], gano: g[a.id] || 0, perdio: p[a.id] || 0, i: i}; })
    .sort(function(x, y){ return (y.elo - x.elo) || (y.gano - x.gano) || (x.i - y.i); });
}
function animSinVer(){
  var vistos = {};
  votTodos().forEach(function(v){ vistos[v.g] = true; vistos[v.p] = true; });
  return anims.items.filter(function(a){ return !vistos[a.id]; });
}
// el spinner (1453/1682): al azar entre todas las de la rotacion, cada una con peso max(1, 1 + puntaje):
// nada se saca, la que bajo sale menos
function animSpinner(azar){
  var g = animGus(), pool = anims.items, tot = 0;
  if(!pool.length) return null;
  pool.forEach(function(a){ tot += animPeso(a.id, g); });
  var x = (azar === undefined ? Math.random() : azar) * tot;
  for(var i = 0; i < pool.length; i++){ x -= animPeso(pool[i].id, g); if(x < 0) return pool[i]; }
  return pool[pool.length - 1];
}
// el par siguiente, igual que `votador.par`: dos sin ver; uno sin ver contra el mejor; si no, dos de elo cercano
function votElegirPar(azar){
  azar = azar || Math.random;
  var sv = animSinVer(), rk = animRanking(), par = null;
  var antes = votPar ? [votPar[0].id, votPar[1].id].sort().join("|") : "";
  if(sv.length >= 2){
    var i = Math.floor(azar() * sv.length), j = Math.floor(azar() * (sv.length - 1));
    if(j >= i) j++;
    par = [sv[i], sv[j]];
  } else if(sv.length === 1 && rk.length >= 2){
    par = [sv[0], rk.filter(function(x){ return x.id !== sv[0].id; })[0].a];
  } else if(rk.length >= 2){
    for(var k = 0; k < 6; k++){
      var n = Math.floor(azar() * (rk.length - 1));
      par = [rk[n].a, rk[n + 1].a];
      if(rk.length === 2 || [par[0].id, par[1].id].sort().join("|") !== antes) break;
    }
  }
  if(par && azar() < 0.5) par = [par[1], par[0]];
  return par;
}
function votPintar(){
  votPar = votElegirPar();
  if(!votPar){ $("vtcuenta").textContent = "no hay animaciones para votar"; return; }
  var lados = $("votar").querySelectorAll(".vtlado"), t0 = Date.now();
  [0, 1].forEach(function(k){
    var a = votPar[k], l = lados[k];
    animPoner(l.querySelector(".vtanim .anim"), a, t0);
    animPoner(l.querySelector(".vtchico .anim"), a, t0);
    l.querySelector(".vtnom").textContent = a.nombre || a.id;
    l.dataset.id = a.id;
  });
  var n = votTodos().length;
  $("vtcuenta").textContent = n + (n === 1 ? " voto" : " votos") + " · " + animSinVer().length + " sin ver";
}
function votAbrir(){
  if(anims.items.length < 2) return false;
  votAbierto = true;
  $("vtpar").classList.remove("oculta"); $("vtbasta").classList.remove("oculta"); $("vtfin").classList.add("oculta");
  $("vtestado").textContent = "";
  vistaPoner("votar");   // 1933 {instatinder}: las animaciones tambien son la vista `votar`
  capaMostrar("votar");
  votPintar();
  selBoton();   // 1788: abierto el votador, el boton ya no lo cuenta
  return true;
}
function votCerrar(){
  votAbierto = false;
  capaOcultar("votar");
  animSacar($("votar"));
  if(vistaEs("votar") && !votacionHay()) vistaVolver();   // 1933 {instatinder}: el votador de animaciones es la vista `votar`
  selBoton();   // 1788: cerrado sin votar, el boton vuelve a decir que esta esperando
}
function votElegir(k){
  if(!votAbierto || !votPar || Date.now() - votUlt < VOT_REPE_MS) return false;
  votUlt = Date.now();
  var pend = votLeer("pend", []);
  pend.push({g: votPar[k].id, p: votPar[1 - k].id, ts: Date.now(), id: lidNuevo()});
  votEscribir("pend", pend);
  votPintar();
  votSubir();
  return true;
}
function votBasta(){
  votEscribir("basta", true);
  anims.abierta = false;
  $("vtpar").classList.add("oculta"); $("vtbasta").classList.add("oculta"); $("vtfin").classList.remove("oculta");
  animSacar($("votar"));
  try{ $("vttxt").focus(); }catch(x){}
  votSubir();
}
function votMandarTexto(){
  var t = $("vttxt").value.trim();
  if(t){
    if(ctx.enviando){ $("vtestado").textContent = "hay un mensaje saliendo: probá en un segundo"; return false; }
    ctx.mandarAparte = true;
    try{ mandar(t, "flos"); }
    finally{ ctx.mandarAparte = false; }
    $("vttxt").value = "";
  }
  votCerrar();
  return true;
}
// 2038 {sinlan}: el endpoint se vuelve a probar EN EL MOMENTO, sin esperar los 60 s de `LAN_CADA`, y una
// segunda vez si la primera vuelve vacia (la sonda en vuelo puede ser de antes de que volviera la red).
function votLan(reintentos){
  if(lan.base) return Promise.resolve(lan.base);
  var n = reintentos === undefined ? 1 : reintentos;
  return probarLan().then(function(b){
    if(b || n <= 0) return b || null;
    return votLan(n - 1);
  });
}
// sube lo pendiente (votos y `basta`) y trae el estado del server; sin nada pendiente es un GET
function votSubir(){
  if(votSubiendo){ votOtra = true; return votSubiendo; }
  var pend = votLeer("pend", []), basta = votLeer("basta", false), post = pend.length > 0 || !!basta;
  votSubiendo = votLan().then(function(base){
    if(!base) throw new Error("sin lan");
    var opts = {method: post ? "POST" : "GET", cache: "no-store", headers: {"authorization": "Bearer " + ctx.token}};
    if(post){ opts.headers["content-type"] = "application/json"; opts.body = JSON.stringify({votos: pend, basta: !!basta}); }
    return lanFetch(base + "/votos/" + VOT_COL, opts);
  }).then(function(r){
    if(!r || !r.ok) throw new Error("http " + (r && r.status));
    return r.json();
  }).then(function(j){
    var subidos = {};
    pend.forEach(function(v){ subidos[v.id] = true; });
    votEscribir("pend", votLeer("pend", []).filter(function(v){ return !subidos[v.id]; }));
    if(basta) votEscribir("basta", false);
    votRecibir(j, "server");
    return true;
  }).catch(function(){ return false; }).then(function(ok){
    votSubiendo = null;
    if(votOtra){ votOtra = false; return votSubir(); }
    return ok;
  });
  return votSubiendo;
}
// server (lan) > lo ultimo guardado > el `animaciones.json` de pages
function votCargar(){
  var c = votLeer("cache", null);
  if(!anims.items.length && c) votRecibir(c, "cache");
  return votSubir().then(function(ok){
    if(ok || anims.items.length) return ok;
    return fetch("animaciones.json?v=" + Date.now(), {cache: "no-store"}).then(function(r){ return r.json(); })
      .then(function(j){ votRecibir({items: j.animaciones}, "pages"); return false; }, function(){ return false; });
  });
}
// 1788 (facundo, 2026-09-16): el votador tampoco se abre solo. `votPendiente()` dice si el server confirma una
// votacion de animaciones esperando (y no tocaste `basta` aca): con eso el boton `votar` la cuenta y la abre
// `votAbrirPendiente()`, que solo corre desde un toque de facundo (el boton o el push `votar`).
// 1442: sin lan `abierta` quedaba en null y `!== false` abria un modal que el server ya habia cerrado (ipad)
var votAuto = false;
function votPendiente(){ return anims.abierta === true && !votAbierto && !votLeer("basta", false); }
function votAbrirPendiente(){
  if(!votPendiente()) return false;
  votAuto = true;
  return votAbrir();
}
function votArrancar(){
  return votCargar().then(function(){
    selBoton();   // 1788: el votador confirmado prende el boton `votar`, no el modal
    animGustosSubir();
    if(!votCadaTimer) votCadaTimer = setInterval(function(){
      if(votAbierto || votLeer("pend", []).length || votLeer("basta", false)) votSubir();
      if(votLeer("gustos_pend", []).length) animGustosSubir();
    }, VOT_CADA);
  });
}
// ---------- 1453: tocar el spinner abre un menu chico, no el votador ni ninguna votacion ----------
// `mas de esto` suma 1 al puntaje, `menos de esto` resta 1 (sigue rotando, sale menos), `...` guarda una nota. todo queda en el server
// (`POST /votos/animaciones {gustos}`) o, sin lan, en el buzon (`seleccion-web/animaciones-gustos--<id>.json`)
var amAnim = null, amTimer = null, amSubiendo = null;
function animMenuAbrir(a){
  a = a || (ctx.vuelo && ctx.vuelo.anim);
  if(!a) return false;
  if(amTimer){ clearTimeout(amTimer); amTimer = null; }
  amAnim = a;
  animPoner($("amanim"), a);
  $("amnom").textContent = a.nombre || a.id;
  $("amnota").classList.add("oculta"); $("amtxt").value = ""; $("amestado").textContent = "";
  capaMostrar("animmenu");
  return true;
}
function animMenuCerrar(){
  if(amTimer){ clearTimeout(amTimer); amTimer = null; }
  amAnim = null;
  capaOcultar("animmenu");
  animSacar($("animmenu"));
}
function animGusto(tipo, texto){
  var a = amAnim;
  if(!a || ["mas", "menos", "nota"].indexOf(tipo) < 0) return false;
  texto = String(texto || "").trim();
  if(tipo === "nota" && !texto){ $("amestado").textContent = "escribí algo primero"; return false; }
  var pend = votLeer("gustos_pend", []);
  pend.push({id: lidNuevo(), tipo: tipo, anim: a.id, texto: texto, ts: Date.now()});
  votEscribir("gustos_pend", pend);
  if(tipo !== "nota"){
    var loc = votLeer("gustos_loc", []);
    if(!Array.isArray(loc)) loc = [];
    loc.push({id: pend[pend.length - 1].id, anim: a.id, d: tipo === "mas" ? 1 : -1});
    votEscribir("gustos_loc", loc.slice(-200));
  }
  $("amestado").textContent = tipo === "mas" ? "anotado: sale más seguido" : tipo === "menos" ? "anotado: sale menos seguido" : "nota guardada";
  animGustosSubir();
  amTimer = setTimeout(animMenuCerrar, 1200);
  return true;
}
function animGustosSubir(){
  if(amSubiendo) return amSubiendo;
  var pend = votLeer("gustos_pend", []);
  if(!pend.length) return Promise.resolve(true);
  function sacar(){
    var ids = {};
    pend.forEach(function(r){ ids[r.id] = true; });
    votEscribir("gustos_pend", votLeer("gustos_pend", []).filter(function(r){ return !ids[r.id]; }));
  }
  amSubiendo = votLan().then(function(base){
    if(!base) throw new Error("sin lan");
    return lanFetch(base + "/votos/" + VOT_COL, {method: "POST", cache: "no-store", body: JSON.stringify({gustos: pend}),
                    headers: {"authorization": "Bearer " + ctx.token, "content-type": "application/json"}});
  }).then(function(r){
    if(!r || !r.ok) throw new Error("http " + (r && r.status));
    return r.json();
  }).then(function(j){ sacar(); votRecibir(j, "server"); return true; },
          function(){ return selBuzon("animaciones-gustos", pend).then(function(){ sacar(); return true; }); })   // respaldo: el buzon
    .catch(function(){ return false; })
    .then(function(ok){ amSubiendo = null; return ok; });
  return amSubiendo;
}
// correccion de facundo (12:25): `esc` cierra sin guardar nada, tambien con el foco en el campo de `...` (lo hace escTope)

// ---------- seleccion con checkboxes (facundo, 2026-09-15, orden 1388) ----------
// modal generico para elegir de una coleccion (`recetas/seleccion.py`): un checkbox por candidata (premarcadas segun
// `premarcada`), texto libre, `aceptar` y `enviar texto`. la web mira `GET /seleccion` al entrar, cada 30 s y al
// volver a la app; si hay una abierta que no acepto en este dispositivo, prende el boton `votar` (1788: nunca abre
// el modal sola: lo abre facundo tocando `votar` o el push). cada registro (con id) sale
// por `POST /seleccion/<coleccion>` y, sin red, queda en localStorage hasta que vuelve: el server no lo cuenta dos
// veces. 1674: un voto nunca llega al chat a nombre de facundo (solo un `texto` tipeado); al cerrar la tanda el server deja
// un resumen de flaudio. `cerrar` solo la esconde
// hasta recargar; `aceptar` la cierra para todos.
var SEL_CADA = 30000;
var sel = {abiertas: [], actual: null, tj: 0, subiendo: null, otra: false, timer: null, ignorada: {}, wid: null, widFresco: null, fuente: null,
           // 2325 {votador}: de que LISTA se bajo la fila que hay cargada de cada proceso (`null` = el proceso
           // entero, que es lo que sirve el poll). sin esto, la fila de `following` se abria como si fuera la de
           // `following not followers` (misma coleccion, mismo slot) y el votador salia con la gente y el pie de
           // la otra lista.
           filaDe: {}};
function selLeer(s, def){
  try{ var v = localStorage.getItem("agente_sel_" + s); return v === null ? def : JSON.parse(v); }catch(x){ return def; }
}
function selEscribir(s, v){ try{ localStorage.setItem("agente_sel_" + s, JSON.stringify(v)); }catch(x){} }
function selUrl(base, col){ return base + "/seleccion" + (col ? "/" + encodeURIComponent(col) : ""); }
function selMarcadas(){
  return [].filter.call(document.querySelectorAll("#sellista input"), function(i){ return i.checked; })
    .map(function(i){ return i.value; });
}
function selCuenta(){
  var n = selMarcadas().length, t = sel.actual ? sel.actual.candidatas.length : 0;
  $("selcuenta").textContent = n + " de " + t;
  [].forEach.call(document.querySelectorAll("#sellista .selitem"), function(l){
    l.classList.toggle("on", l.querySelector("input").checked);
  });
  var e = sel.actual, c = e && e.contador, ac = e && e.accion;
  $("selcont").classList.toggle("oculta", !c);
  if(c){   // 1394: el contador baja en vivo al marcar
    var q = c.actual - n;
    $("selcont").textContent = "";
    [["selnum", String(q)], ["", (c.etiqueta ? c.etiqueta + " " : "") + "(hoy " + c.actual + ") · meta " + c.meta +
      (q > c.meta ? " · faltan " + (q - c.meta) : q === c.meta ? " · justo" : " · " + (c.meta - q) + " de más")]].forEach(function(p){
      var s = document.createElement("span"); if(p[0]) s.className = p[0]; s.textContent = p[1]; $("selcont").appendChild(s);
    });
    $("selcont").classList.toggle("llego", q <= c.meta);
  }
  $("selaceptar").textContent = ac ? (ac.boton || "aceptar") + " " + n + (ac.dry ? " (dry)" : "") : "aceptar";
}
function selAbrir(e){
  if(!e || !e.candidatas || !e.candidatas.length) return false;
  // 1495: `ig-embudo` solo va de a una tarjeta. si el server no dice `modo: tarjetas`, no se abre nada (nunca la lista)
  if(SOLO_TARJETAS.indexOf(e.coleccion) >= 0 && e.modo !== "tarjetas"){ console.warn("seleccion " + e.coleccion + ": modo checkbox desactivado"); return false; }
  if(selEsTarjetas(e)) return tjAbrir(e);   // 1440: de a una, con foto
  sel.actual = e;
  selModoLista(true);
  $("seltitulo").textContent = e.titulo || e.coleccion;
  var ls = $("sellista");
  ls.textContent = "";
  e.candidatas.forEach(function(c){
    var l = document.createElement("label"), i = document.createElement("input"), t = document.createElement("span");
    l.className = "selitem"; t.className = "seltxt";
    i.type = "checkbox"; i.value = c.id; i.checked = !!c.premarcada;
    i.addEventListener("change", selCuenta);
    [["selnom", c.titulo || c.id], ["seldet", c.detalle], ["selmot", c.motivo]].forEach(function(p){
      if(!p[1]) return;
      var s = document.createElement("span"); s.className = p[0]; s.textContent = p[1]; t.appendChild(s);
      if(p[0] === "selnom" && c.cuenta){   // 1404: `@cuenta` al lado del nombre
        var k = document.createElement("span"); k.className = "selcta"; k.textContent = "@" + c.cuenta; s.appendChild(k);
      }
    });
    l.appendChild(i);
    if(c.foto && /^img\//.test(c.foto)){   // 1404: foto chica redonda, bajada por la lan con auth (nunca del cdn de ig)
      var f = document.createElement("span");
      f.className = "selfoto"; f.textContent = (c.titulo || c.id).charAt(0).toUpperCase();
      l.appendChild(f);
      (function(f){
        bajarImagen(c.foto).then(function(url){
          var im = document.createElement("img"); im.alt = ""; im.src = url; f.textContent = ""; f.appendChild(im);
        }).catch(function(){});   // sin foto queda la inicial
      })(f);
    }
    // 1670: el renglon previsualiza tal cual va a salir en el spinner: tambien el `ritmo`, y el espacio de las de
    // braille va como braille vacio (`animBraille`), si no el ancho del renglon salta cuadro a cuadro
    var an = c.anim && animBraille({id: "sel-" + c.id, frames: c.anim.frames, intervalo: c.anim.intervalo,
                                    colores: c.anim.colores, ritmo: c.anim.ritmo});
    if(an && animValida(an)){   // 1398: la animacion corriendo en el renglon
      var w = document.createElement("span"), s = document.createElement("span");
      w.className = "selanim"; w.appendChild(s); l.appendChild(w); l.appendChild(t); ls.appendChild(l);
      animPoner(s, an);
    } else { l.appendChild(t); ls.appendChild(l); }
    if(c.link && /^https:\/\//.test(c.link)){   // 1394: link al perfil, abre aparte y no marca el renglon
      var a = document.createElement("a");
      a.className = "sellink"; a.href = c.link; a.target = "_blank"; a.rel = "noopener"; a.textContent = "ver";
      a.addEventListener("click", function(ev){ ev.stopPropagation(); });
      l.appendChild(a);
    }
  });
  $("seltxt").value = ""; $("selestado").textContent = "";
  $("seltxt").placeholder = "algo para sumar (va al chat de " + (e.tema || "flos") + ")";
  selCuenta();
  vistaPoner("votar");   // 1933 {instatinder}: la lista de checkboxes es la vista `votar`, no un modal sobre el chat
  capaMostrar("selmodal");
  ls.scrollTop = 0;
  return true;
}
// ---------- 1440: modo tarjetas (facundo, 2026-09-15, por audio) ----------
// "nada de modales grandes ni grilla": una candidata por tarjeta, foto de perfil siempre (y 3 del feed si el perfil
// es publico), arriba el estado (te sigue / la seguis / ninguno / hay charla previa) y la marca publica/privada, y
// 1657: tres glifos de voto, `✕` (no va: a ignoradas para siempre), `-_-` (maybe: a la lista `maybe`) y `🔥` (queda: a la lista
// corta), y el back `←` aparte arriba. sin `escribir`. cada toque manda SU registro (`tipo: "tarjeta"`), asi que cerrar el
// modal a la mitad no pierde ninguna decision; cuando no queda ninguna, un `aceptar` cierra la tanda y el server
// arma y abre la siguiente (`recetas/ig_embudo.py`).
// el modo viene del server (`modo: "tarjetas"`), pero un server viejo que todavia no recargo la receta no lo manda:
// si las candidatas traen los campos de la tarjeta (`fotos`, `privada`, `etiquetas`), es de a una igual.
var SOLO_TARJETAS = ["ig-embudo"];   // 1495: mismas que `seleccion.SOLO_TARJETAS`
function selEsTarjetas(e){
  if(!e) return false;
  if(e.modo) return e.modo === "tarjetas";
  return (e.candidatas || []).some(function(c){ return c.fotos || c.privada !== undefined || c.etiquetas; });
}
function selModoLista(lista){
  // 1874 (facundo, 2026-09-17): el votador (modo tarjetas) es una vista entera; la lista de checkboxes sigue
  // siendo el modal de siempre. lo unico que cambia es la clase: el molde (`.capa`, `esc`, la pila) es el mismo
  $("selmodal").classList.toggle("pantalla", !lista);
  $("selmodal").classList.remove("home");          // 2078 {home}: la clase `home` quedo sin uso (1922)
  $("selmodal").classList.remove("sintit");        // 2087: fuera de la home la cabecera vuelve a su renglon
  $("sellistas").classList.add("oculta");          // 1879 {listas}: el votador apaga la home de la vista
  lisXVer(true);   // {home} paso 5: fuera de la home del tinder la `✕` esta siempre (la escondio `lisPoner`)
  var pie = document.querySelector("#selmodal .selpie");
  if(pie) pie.classList.remove("oculta");
  lis.sub = "votar";
  $("sellista").classList.toggle("oculta", !lista);
  $("seltarjeta").classList.toggle("oculta", lista);
  $("selacciones").classList.toggle("oculta", lista);
  $("selextras").classList.toggle("oculta", lista);   // 2247: los chicos son de la tarjeta, no de la lista de checkboxes
  if(lista) $("selnota").classList.add("oculta");   // 2170: la nota de la foto vieja es del votador de una lista
  $("selback").classList.toggle("oculta", lista);   // 1657: el back es de las tarjetas, no de la lista de checkboxes
  $("seltxt").classList.toggle("oculta", !lista);   // 1561: en tarjetas no hay campo de texto
  var b = document.querySelector("#selmodal .selbtns");
  if(b) b.classList.toggle("oculta", !lista);
}
// ---------- 1567: fila continua (facundo, 2026-09-15, `votarcontinuo`) ----------
// la coleccion `continua` no es una tanda: el server manda las pendientes (hasta 30) y cada 30 s las nuevas se suman
// al final de la fila que se esta votando (`filaSumar`), sin mover la tarjeta a la vista. sin pendientes el modal
// queda abierto esperando (`al día`) y nunca manda `fin`. el boton `votar` cuenta tarjetas, no colecciones. un dato
// que no confirmo el server (widgets.json viejo) solo puede sacar tarjetas, nunca sumar.
var TJ_TOQUE_MS = 350;   // 1567: dos toques en menos de esto son un voto (si no, el segundo votaba la tarjeta siguiente)
// 2002 {back} (facundo, 2026-09-18): "tocar ahi vaya inmediatamente a la carta anterior y se quede ahi. dos clicks
// seguidos no deberian tirar dos atras seguidos. tiene que haber un espacio para el back, la idea es ir a la
// anterior, y si estoy en la anterior y quiero ir 2 atras, puedo tambien". o sea: el back tiene su PROPIA ventana
// anti-rebote, cortita, y solo contra el doble disparo del MISMO toque (pointer + click). dos toques separados van
// dos tarjetas atras, y asi hasta el principio de la sesion. la ventana de los votos (`TJ_TOQUE_MS`, 350 ms) ya no
// lo frena, y un back tampoco frena al voto que viene despues: son dos relojes distintos.
var TJ_BACK_MS = 120;
// correccion de facundo 18:12: la votada sale de la fila tambien en el `localStorage` (`agente_sel_fila`), asi cerrar
// y reabrir (o recargar) no la vuelve a mostrar aunque el server tarde en sacarla. se olvida a los 7 dias.
var FILA_RECUERDA_MS = 7 * 86400000;
// 2277 {foto} (facundo, 2026-09-23: "entro a interesan y no me deja votar y si toco en la unica tarjeta, me salta el
// modal viejo"): la falta de foto NO saca a nadie de la fila. `interesan` tenia una sola persona y todavia sin foto
// bajada: la fila quedaba en cero, el votador no abria y el toque caia al plan B, que es `lisCartita` (el modal
// viejo). la tarjeta entra igual, con el cuadrito vacio y el aviso de que la foto se esta bajando (`foto_pendiente`,
// que manda el server). lo unico que sigue siendo obligatorio es la persona (`id`)
function tjSirve(c){ return !!(c && c.id); }
// 2137 {votolocal}, correccion de facundo (11:55 am): lo que ya se bajo se GUARDA en memoria del browser POR LISTA
// (tambien la virtual `super candidatas`) mientras el board este abierto: volver atras, cerrar con la `✕` y reabrir
// la misma lista, o cambiar de lista y volver, reusa lo bajado y no vuelve a pedir nada que ya se tenga. nada se
// descarta mientras la vista viva (se va con el reload, como todo lo de memoria).
var filaCache = {};
// 2140 {listaentera} (correccion de facundo, 12:10 pm): el votador de una lista sirve la lista de HOY. un voto que
// manda a la persona a OTRA lista la saca de la fila en el momento (local, sin esperar al server); uno que la deja
// donde esta la mantiene y vuelve a aparecer en la vuelta siguiente (la fila de una lista es circular). `salidos`
// son los que saco un voto de esta carga: ningun refresco los vuelve a meter (el `←` los devuelve).
var salidos = {};
function salioClave(col, lista){ return (lista || "") + "|" + col; }
function salioSet(col, lista){ var k = salioClave(col, lista); return (salidos[k] = salidos[k] || {}); }
var LISTAS_NO_CIRC = ["candidata", "etiquetar_genero", "super", "super_candidatas", "candidatais"];
function tjListaCircular(lista){
  var l = String(lista || "");
  return !!l && LISTAS_NO_CIRC.indexOf(l) < 0;
}
function tjEsCircular(e, filtro){
  if(!e) return false;
  var l = filtro === undefined ? sel.filtro : filtro;
  if(l && String(e.lista || "") === String(l) && typeof e.circular === "boolean") return e.circular;
  if(typeof e.circular !== "boolean") return false;
  if(l && !e.lista) return tjListaCircular(l);
  return !!e.circular;
}
var TJ_DESTINOS_EXTRA = {
  follow_ya: "follow_request_sent",
  ignorar: "ignorada",
  unfollow_ignorar: "ignorada",
  ignorar_unfollow: "ignorada",
  cancelar_ignorar: "ignorada",
  a_activar: "activar",
  a_active: "activa",
  a_limbo: "limbo",
  a_limbo2: "limbo2",
  a_candidatas: "candidata",
  mover_interesan: "interesan",
  mover_limbo: "limbo",
  mover_new: "new",
  mover_maybe: "maybe",
  mover_activar: "activar",
  mover_activa: "activa",
  mover_ignorada: "ignorada",
  mover_limbo2: "limbo2",
  mover_following: "following",
  mover_follow_request_sent: "follow_request_sent",
  mover_candidata: "candidata"
};
var TJ_COLAS_EXTRA = {
  follow_ya: "follow",
  unfollow_ignorar: "unfollow",
  ignorar_unfollow: "unfollow",
  cancelar_ignorar: "unfollow"
};
function tjDestinoDe(e, q){
  if(e && e.destinos && Object.prototype.hasOwnProperty.call(e.destinos, q)) return e.destinos[q];
  if(Object.prototype.hasOwnProperty.call(TJ_DESTINOS_EXTRA, q)) return TJ_DESTINOS_EXTRA[q];
  var col = (e && e.coleccion) || "";
  if(col === "ig-seguir"){
    if(q === "subir") return "follow_request_sent";
    if(q === "bajar") return "maybe";
  } else if(col === "ig-maybe"){
    if(q === "subir") return "interesan";
    if(q === "bajar") return "ignorada";
  } else if(col === "ig-embudo"){
    if(q === "queda") return "interesan";
    if(q === "maybe") return "maybe";
    if(q === "ignorar") return "ignorada";
  } else if(col === "ig-arrepentir"){
    if(q === "bajar" || q === "cortar") return "ignorada";
  }
  return null;
}
function tjColaDe(e, q){
  if(e && e.colas && Object.prototype.hasOwnProperty.call(e.colas, q)) return e.colas[q] || "";
  if(Object.prototype.hasOwnProperty.call(TJ_COLAS_EXTRA, q)) return TJ_COLAS_EXTRA[q];
  var col = (e && e.coleccion) || "";
  if(col === "ig-seguir" && q === "subir") return "follow";
  if(col === "ig-arrepentir" && q === "cortar") return "unfollow";
  if(col === "ig-dejar" && q === "bajar") return "unfollow";
  return "";
}
// el voto `q` deja a la persona en la lista que se esta votando? `destinos` lo manda el server (`seleccion.destinos_col`)
function tjSigueEnLista(e, q){
  if(!e || !sel.filtro || !tjEsCircular(e, sel.filtro)) return true;
  if(q === "igual") return true;
  var d = tjDestinoDe(e, q);
  if(!d) return q !== "bajar" && q !== "cortar" && q !== "ignorar" && q !== "subir" && q !== "follow_ya";
  return String(d) === String(sel.filtro);
}
// ---------- {gracia} (facundo, 2026-09-20): la capa local de movimientos, encima de `listas.json` ----------
// facundo, textual: "las listas no se actualizan luego de votar en el instatinder. se tiene que poder hacer en el
// front independientemente de lo que pase en el back. sobre todo si es algo ENTRE LISTAS sin accion follow /
// unfollow (...) si puse a alguien en following y me arrepiento, mi click de arrepentir es antes de que se dispare".
// el voto vive en el browser hasta el `enviar` (2137) y `listas.json` lo arma el server cada 10 min, asi que entre
// una cosa y la otra facundo veia SIEMPRE el estado viejo: los cuadrados de la home con el numero de antes y la
// persona que acababa de mover todavia en su lista vieja. esta capa es lo que ve mientras el server se entera:
// cada voto anota de que lista sale la persona y a cual entra (`destinos`, que manda el server: la web no deduce
// ninguna lista) y el movimiento se REAPLICA sobre cada `listas.json` que baja (el refresco de la 2095 y el pedido
// fresco de la 2143), asi ningun json viejo la devuelve a la lista de antes. un movimiento se limpia solo cuando el
// json que llega ya la muestra en la lista destino, o cuando ese json es posterior al `enviar` que lo archivo.
var MOV_LS = "agente_ig_mov", MOV_VIVE_MS = 7 * 86400000;
var movs = null;
function movLeer(){
  if(movs) return movs;
  movs = {};
  try{
    var j = JSON.parse(localStorage.getItem(MOV_LS) || "null"), ahora = Date.now();
    if(j) Object.keys(j).forEach(function(k){ if(ahora - (j[k].ts || 0) < MOV_VIVE_MS) movs[k] = j[k]; });
  }catch(x){}
  return movs;
}
function movGuardar(){
  try{ localStorage.setItem(MOV_LS, JSON.stringify(movLeer())); }catch(x){}
}
function movTodos(){ var m = movLeer(); return Object.keys(m).map(function(k){ return m[k]; }); }
function movDe(id){ return movLeer()[String(id)] || null; }
// el voto acaba de pasar: la persona se mueve YA. `destino` (y si el voto dispara follow/unfollow) lo dijo el server
function movPoner(e, c, q){
  var destino = tjDestinoDe(e, q), accion = tjColaDe(e, q);
  var desde = c.lista || sel.filtro || "";
  if(!destino || (String(destino) === String(desde) && !accion)) return null;   // `igual`: no se mueve de lista ni dispara accion, no hay nada que pintar
  var gracia = accion ? Math.max(0, e.gracia_ms || 0) : 0;   // {gracia}: solo lo que toca instagram tiene ventana
  var m = {id: String(c.id), cuenta: c.cuenta || "", nombre: c.nombre || c.cuenta || "", foto: (c.fotos || [])[0] || "",
           col: e.coleccion, q: q, desde: String(desde || ""), destino: String(destino), accion: accion,
           ts: Date.now(), hasta: Date.now() + gracia, enviado: 0, ses: sel.sesion || ""};
  movLeer()[m.id] = m; movGuardar();
  cacheSacarDe(m.col, m.desde, m.id);
  if(m.accion === "unfollow"){
    cacheSacarDe(m.col, "following", m.id);
    cacheSacarDe(m.col, "following_not_followers", m.id);
  }
  gracPintar();
  return m;
}
function movSacar(id){
  var m = movLeer();
  if(!m[String(id)]) return false;
  delete m[String(id)]; movGuardar(); gracPintar();
  return true;
}
// el `enviar` (o cerrar el votador, que tambien manda): desde ahora el server sabe. cualquier `listas.json` armado
// DESPUES de este momento ya trae el movimiento aplicado, asi que ese json es el que limpia la capa local.
function movEnviados(col, ses){
  var m = movLeer(), n = 0;
  Object.keys(m).forEach(function(k){
    if(m[k].col !== col || m[k].enviado) return;
    if(ses && m[k].ses && m[k].ses !== ses) return;
    m[k].enviado = Date.now(); n++;
  });
  if(n) movGuardar();
  return n;
}
// la `✕` (2002): lo de esta sesion no paso nunca (lo local no salio, y lo ya subido lo revierte el `cancelar`)
function movTirar(col, ses){
  var m = movLeer(), n = 0;
  Object.keys(m).forEach(function(k){
    if(m[k].col !== col || (ses && m[k].ses !== ses)) return;
    delete m[k]; n++;
  });
  if(n){ movGuardar(); gracPintar(); }
  return n;
}
function movTs(d){
  var t = d && d.ts ? Date.parse(d.ts) : 0;
  return t > 0 ? t : 0;
}
// el json que acaba de llegar confirma un movimiento? (la persona ya esta en la lista destino, o el json se armo
// despues del `enviar` que lo archivo). recien ahi el movimiento local se va: hasta entonces se reaplica.
function movPodar(d){
  if(!d || !d.listas) return 0;
  var m = movLeer(), ts = movTs(d), n = 0, enDestino = {};
  d.listas.forEach(function(f){
    (f.gente || []).forEach(function(p){ (enDestino[String(p.id)] = enDestino[String(p.id)] || {})[f.clave] = true; });
  });
  Object.keys(m).forEach(function(k){
    var x = m[k], ed = enDestino[k] || {};
    var confirmado = x.desde !== x.destino ? !!ed[x.destino] : (x.accion === "unfollow" && !ed.following && !ed.following_not_followers);
    if(confirmado || (x.enviado && ts && ts > x.enviado)){
      cacheSacarDe(x.col, x.desde, k);
      if(x.accion === "unfollow"){
        cacheSacarDe(x.col, "following", k);
        cacheSacarDe(x.col, "following_not_followers", k);
      }
      delete m[k]; n++;
    }
  });
  if(n){
    d.listas.forEach(function(f){
      if(!f || f.grande || !f.proceso || !f.clave || !Array.isArray(f.gente)) return;
      var vivos = {};
      f.gente.forEach(function(p){ if(p && p.id !== undefined) vivos[String(p.id)] = true; });
      Object.keys(m).forEach(function(k){ if(m[k] && m[k].destino === f.clave) vivos[k] = true; });
      cachePodarVivos(f.proceso, f.clave, vivos);
    });
    movGuardar(); gracPintar();
  }
  return n;
}
// `listas.json` con los movimientos locales encima: los conteos de cada cuadrado de la home y la gente de cada lista
function movVista(d){
  if(!d || !d.listas) return d;
  movPodar(d);
  var ms = movTodos();
  if(!ms.length) return d;
  var out = {}, k;
  for(k in d) if(Object.prototype.hasOwnProperty.call(d, k)) out[k] = d[k];
  out.listas = d.listas.map(function(f){
    var g = {}, kk;
    for(kk in f) if(Object.prototype.hasOwnProperty.call(f, kk)) g[kk] = f[kk];
    g.gente = movGente(f, f.gente || []);
    // {home} paso 1: la lista que vino SIN numero sigue sin numero (un `0` inventado es el numero erroneo)
    if(typeof f.n === "number") g.n = Math.max(0, f.n + movDelta(f));
    return g;
  });
  return out;
}
// 2026 {vista} (facundo, 2026-09-25: "toco en `following not followers` y [...] una vista con la misma lista
// maximizada y sin contenido"): hay DOS clases de lista virtual y la regla de abajo es de UNA sola. en un RANKING
// (`super candidatas`, `candidatAIs`, 2134) la gente sale de `candidata`, asi que la que se movio de lista ya no
// esta ahi. en una virtual de CONJUNTO (`following not followers`, 1957) los miembros son `following` MAS las
// `ignorada` que facundo sigue: votar a alguien a `ignorada` NO la saca de la lista. tratar a las dos igual sacaba
// de `following not followers` a toda persona votada en los ultimos 7 dias (los `movs` viven ese tiempo), o sea
// justo la gente que facundo acababa de mirar: con 200 votos encima la lista de 566 quedaba pelada.
function virtRanking(f){ return !!(f && f.virtual) && VIRT_CONJ.indexOf(String((f || {}).clave || "")) < 0; }
// 3794 {compara-seguidos}: un voto que dispara `unfollow` SI saca a la cuenta de `following_not_followers`
function movSacaDeConj(f, m){
  return !!(f && m && m.accion === "unfollow" && VIRT_CONJ.indexOf(String((f || {}).clave || "")) >= 0);
}
// cuanto cambia el numero de una lista por lo que facundo acaba de votar
function movDelta(f){
  var n = 0, tiene = {};
  (f.gente || []).forEach(function(p){ tiene[String(p.id)] = true; });
  movTodos().forEach(function(m){
    if(m.destino === f.clave && m.desde !== f.clave){ if(!tiene[m.id]) n += 1; return; }
    if(m.desde === f.clave && m.destino !== f.clave){ n -= 1; return; }
    // 2134 {supervirtual}: una lista virtual de RANKING no es un destino de nadie, pero su gente sale del
    // embudo: la que se movio de lista ya no esta ahi. solo se descuenta si de verdad venia en el json
    // 2026 {vista}: en una virtual de CONJUNTO no (`virtRanking`), salvo que el voto dispare unfollow (3794)
    if((virtRanking(f) || movSacaDeConj(f, m)) && tiene[m.id]) n -= 1;
  });
  return n;
}
function movGente(f, gente){
  var fuera = {}, dentro = [];
  movTodos().forEach(function(m){
    if(m.destino === f.clave && m.desde !== f.clave) dentro.push(m);
    else if((m.desde === f.clave && m.destino !== f.clave) || virtRanking(f) || movSacaDeConj(f, m)) fuera[m.id] = true;   // 2026/3794
  });
  var g = gente.filter(function(p){ return !fuera[String(p.id)]; });
  dentro.forEach(function(m){
    if(g.some(function(p){ return String(p.id) === m.id; })) return;
    g.unshift({id: m.id, cuenta: m.cuenta, nombre: m.nombre, foto: m.foto, lista: f.clave,
               titulo_lista: f.titulo || f.clave, porque: "la acabás de votar", movida: true});
  });
  return g;
}
// la cartita (1948) de una persona que facundo acaba de mover: su lista es la nueva, no la que dice el json viejo
function movPersona(p){
  var m = p ? movDe(p.id) : null;
  if(!m) return p;
  var f = ((lisCacheLeer() || {}).listas || []).filter(function(x){ return x.clave === m.destino; })[0];
  var q = {}, k;
  for(k in p) if(Object.prototype.hasOwnProperty.call(p, k)) q[k] = p[k];
  q.lista = m.destino;
  q.titulo_lista = (f && f.titulo) || m.destino;
  if(q.ficha){
    var fi = {}, kk;
    for(kk in q.ficha) if(Object.prototype.hasOwnProperty.call(q.ficha, kk)) fi[kk] = q.ficha[kk];
    fi.titulo_lista = q.titulo_lista;
    q.ficha = fi;
  }
  return q;
}
// ---------- {gracia}: los 60 segundos del voto que dispara follow o unfollow ----------
// facundo (OPCION A, 2026-09-20): "60 segundos de gracia con `deshacer` a la vista, y pasado eso el follow entra a
// la cola con su ritmo normal". el pase de lista es INSTANTANEO igual (arriba); lo que espera es la accion de
// instagram. la cuenta arranca en el voto, no en el `enviar`, y sigue del lado del server (`no_antes` de la 2150)
// si facundo cierra el board o manda antes de que venza: asi el arrepentimiento no se pierde por cerrar.
// la duracion no esta hardcodeada: la manda el server en `gracia_ms` (`gracia_accion_segundos` de `ig-cola.json`).
var grac = {t: null};
function gracPend(){
  var ahora = Date.now();
  return movTodos().filter(function(m){ return m.accion && m.hasta > ahora; })
                   .sort(function(a, b){ return b.ts - a.ts; });
}
function gracPintar(){
  var c = $("selgracia");
  if(!c) return false;
  var ps = gracPend();
  c.textContent = "";
  c.classList.toggle("oculta", !ps.length || !tjPantalla());
  if(!ps.length) return gracReloj(false);
  var m = ps[0], seg = Math.max(0, Math.ceil((m.hasta - Date.now()) / 1000));
  // caso 25: el chip de gracia solo existe en el instatinder (follow / unfollow), asi que se lee en ingles
  var b = moldeBoton({tipo: "caja", clase: "gracchip", txt: "undo " + (m.accion === "unfollow" ? "unfollow" : "follow") +
                      " @" + (m.cuenta || m.id) + " · " + seg + "s",
                      accion: function(){ gracDeshacer(m.id); }});
  b.setAttribute("title", "not sent yet: " + seg + " s to change your mind");
  c.appendChild(b);
  if(ps.length > 1) c.appendChild(lisLinea("gracmas", "and " + (ps.length - 1) + " more waiting"));
  gracReloj(true);
  return true;
}
function gracReloj(prender){
  if(prender && !grac.t){ grac.t = setInterval(gracPintar, 1000); return true; }
  if(!prender && grac.t){ clearInterval(grac.t); grac.t = null; }
  return false;
}
// el `deshacer` de la ventana: si el voto todavia no salio, se borra en el browser y la persona vuelve a la fila;
// si ya salio (facundo mando y siguio votando), va el mismo registro `deshacer` del `←` (1640), que en el server
// la devuelve a su lista y saca de `ig_cola` el follow/unfollow mientras siga `pendiente`.
function gracDeshacer(id){
  var m = movDe(id);
  if(!m) return false;
  var e = sel.actual;
  if(m.enviado){
    var rd = {id: lidNuevo(), tipo: "deshacer", ts: Date.now(), candidata_id: m.id, cuenta: m.cuenta, texto: "",
              sesion: m.ses || sel.sesion || ""};
    var pd = selLeer("pend", []); pd.push({col: m.col, r: rd}); selEscribir("pend", pd);
    sel.sesionVotos = (sel.sesionVotos || []).filter(function(x){ return x !== m.id; });
    selSubirPronto();
  }else{
    var hs = sel.tjHistorial || [], i = -1, h = null;
    hs.forEach(function(x, k){ if(x.col === m.col && x.c && String(x.c.id) === m.id) i = k; });
    if(i >= 0) h = hs.splice(i, 1)[0];
    delete salioSet(m.col, m.desde)[m.id];
    if(h && e && e.coleccion === m.col){
      if(!e.candidatas.some(function(x){ return String(x.id) === m.id; })) e.candidatas.push(h.c);
      sel.tjVotos = tjHist(e).length;
      cacheGuardar(e);
    }
  }
  movSacar(m.id);
  $("selestado").textContent = "deshecho @" + (m.cuenta || m.id);
  if(e) tjPintar();
  if(lis.sub === "listas") lisPintar(); else if(lis.sub === "una") lisUnaPintar();
  return true;
}
var FILA_CACHE_TOPE = 150;
function cacheClave(col, lista){ return (lista || "") + "|" + col; }
function cacheGuardar(e, lista){
  if(!e || !e.continua) return false;
  var l = lista === undefined ? sel.filtro : lista;
  var k = cacheClave(e.coleccion, l), fuera = salioSet(e.coleccion, l);
  var cs = (e.candidatas || []).filter(function(c){ return c && !fuera[c.id]; });
  filaCache[k] = cs;
  var m = selLeer("cache", {});
  m[k] = cs.slice(0, FILA_CACHE_TOPE);
  selEscribir("cache", m);
  return true;
}
function cacheTraer(col, lista){
  var k = cacheClave(col, lista);
  if(!filaCache[k]){
    var m = selLeer("cache", {});
    if(Array.isArray(m[k])) filaCache[k] = m[k];
  }
  return (filaCache[k] || []).slice();
}
function cacheTiene(col, lista){
  var cs = cacheTraer(col, lista);
  if(!cs.length) return false;
  var e = (sel.abiertas || []).filter(function(a){ return a.coleccion === col; })[0] ||
          {coleccion: col, continua: true, circular: tjListaCircular(lista), lista: lista || null, candidatas: cs};
  return tjFilaFiltrada(e, lista).length > 0;
}
// 2143 {cache} (facundo, 2026-09-19: "vote las 38 de super candidatas y veo la lista de `interesan` igual que
// antes"): la cache (esta, la de `listas.json` en el equipo y la fila que dejo el poll) PINTA el primer frame,
// pero nunca decide lo que facundo termina viendo. abrir CUALQUIER lista dispara siempre el pedido fresco al
// server y repinta con lo que vuelve; si ese pedido falla, queda lo cacheado y se avisa, nunca una lista en
// blanco. vale igual despues de un reinicio del daemon, que es lo que disparo el sintoma.
function cacheOlvidar(col, lista){
  var k = cacheClave(col, lista === undefined ? sel.filtro : lista);
  delete filaCache[k];
  var m = selLeer("cache", {});
  if(k in m){ delete m[k]; selEscribir("cache", m); }
}
function cacheSacarDe(col, lista, id){
  if(!col || !lista || id === undefined || id === null) return false;
  var k = cacheClave(col, lista), sid = String(id), cambio = false;
  if(Array.isArray(filaCache[k])){
    var antes = filaCache[k].length;
    filaCache[k] = filaCache[k].filter(function(c){ return c && String(c.id) !== sid; });
    if(filaCache[k].length !== antes) cambio = true;
  }
  var m = selLeer("cache", {});
  if(Array.isArray(m[k])){
    var n0 = m[k].length;
    m[k] = m[k].filter(function(c){ return c && String(c.id) !== sid; });
    if(m[k].length !== n0){ selEscribir("cache", m); cambio = true; }
  }
  return cambio;
}
function cachePodarVivos(col, lista, vivos){
  if(!col || !lista || !vivos) return false;
  var k = cacheClave(col, lista), cambio = false;
  if(Array.isArray(filaCache[k])){
    var a0 = filaCache[k].length;
    filaCache[k] = filaCache[k].filter(function(c){ return c && !!vivos[String(c.id)]; });
    if(filaCache[k].length !== a0) cambio = true;
  }
  var m = selLeer("cache", {});
  if(Array.isArray(m[k])){
    var n0 = m[k].length;
    m[k] = m[k].filter(function(c){ return c && !!vivos[String(c.id)]; });
    if(m[k].length !== n0){ selEscribir("cache", m); cambio = true; }
  }
  return cambio;
}
function filaMarcar(col, id){
  var f = selLeer("fila", {}), ahora = Date.now(), m = f[col] = f[col] || {};
  m[id] = ahora;
  Object.keys(m).forEach(function(k){ if(ahora - m[k] > FILA_RECUERDA_MS) delete m[k]; });
  selEscribir("fila", f);
}
function filaVotadas(col){
  var o = Object.assign({}, selLeer("fila", {})[col] || {});
  selLeer("pend", []).forEach(function(p){   // 1640: en orden; un `deshacer` sin subir borra el voto de atras
    if(!p || p.col !== col || !p.r || !p.r.candidata_id) return;
    if(p.r.tipo === "deshacer") delete o[p.r.candidata_id]; else o[p.r.candidata_id] = true;
  });
  return o;
}
function filaFaltan(e){
  var v = filaVotadas(e.coleccion), ya = 0, cs = e.candidatas || [];
  cs.forEach(function(c){ if(v[c.id]) ya++; });
  return Math.max(0, (typeof e.pendientes === "number" ? e.pendientes : cs.length) - ya);
}
// 2137 {votolocal} (facundo, 2026-09-19: "cada vez que toco un boton en el modal hay algo en el server, entonces
// si yo toco back vuelvo hasta que lo que hice antes en el server responde"): el lote que llega SOLO se apendea al
// final. no saca ninguna tarjeta ya cargada, no reordena las de antes de la posicion ni la de adelante, y nunca
// toca `sel.tj`. por eso el `←` ya no puede saltar solo: no hay ninguna respuesta en vuelo que pueda mover la fila
// (eso era el bug de la 2073 y la 2112, y el parche de la proteccion por tarjeta se fue con el: ya no hace falta).
// los votos de la tirada son LOCALES (`sel.tjHistorial`) hasta el `enviar`, asi que una tarjeta votada sigue en la
// fila, se puede volver a ella y cambiarle el voto.
function filaSumar(e, soloSacar){
  var a = sel.actual;
  if(!a || !a.continua) return false;
  var circ = tjEsCircular(e, sel.filtro) || tjEsCircular(a, sel.filtro);
  var v = circ ? {} : filaVotadas(a.coleccion), fall = sel.tjFallidas || [], cur = tjActual(), antesAg = a.agotada;
  var antesVacia = tjVaciaClave(a);   // caso 40: si cambio el motivo de la fila vacia, se repinta
  var fuera = salioSet(a.coleccion, sel.filtro);   // 2140: lo que saco un voto de esta carga no vuelve por un refresco
  var ya = {};
  a.candidatas.forEach(function(c){ ya[c.id] = true; });
  if(!soloSacar){
    var nuevas = [];
    (e.candidatas || []).forEach(function(c){
      // lo ya votado y SUBIDO en otra tirada (`filaVotadas`) no vuelve; lo de esta tirada sigue en la fila
      if(ya[c.id] || v[c.id] || fuera[c.id] || fall.indexOf(c.id) >= 0) return;
      // 2095 paso 5: lo que repone el server entra solo si es de la lista abierta (`tjEnFiltro`)
      if(!tjSirve(c) || !tjEnFiltro(c)) return;   // 2277 {foto}
      ya[c.id] = true; nuevas.push(c);
    });
    if(tjEsSuper() && nuevas.length){
      var cab = a.candidatas.slice(0, sel.tj + 1);
      var cola = tjOrdenSuper(a.candidatas.slice(sel.tj + 1).concat(nuevas));
      a.candidatas = cab.concat(cola);
    } else {
      a.candidatas = a.candidatas.concat(tjOrdenSuper(nuevas));   // 2134: la virtual apendea por puntaje
    }
    a.pendientes = e.pendientes;
    a.mas = typeof e.pendientes === "number" && e.pendientes > (e.candidatas || []).length;
    if(typeof e.agotada === "boolean") a.agotada = e.agotada;   // 1794: lo dice el server, nunca se infiere
    if(typeof e.circular === "boolean" && (!sel.filtro || selMismaLista(e))) a.circular = e.circular;   // 2140
    else if(circ) a.circular = true;
    if(e.destinos) a.destinos = e.destinos;
    if(e.resumen) a.resumen = e.resumen;
    // caso 40: el server dice POR QUE la fila vino vacia (`{estado, motivo}`); una respuesta con tarjetas lo borra
    if("vacia" in e) a.vacia = e.vacia || null;
  }
  if(a.candidatas.length > sel.tj){ a.agotada = false; a.vacia = null; }   // 1794: entro algo: la sesion sigue
  cacheGuardar(a);   // 2137 correccion 11:55: lo bajado queda guardado por lista mientras la vista viva
  var nuevo = tjActual();
  if(!cur || !nuevo || cur.id !== nuevo.id || !!antesAg !== !!a.agotada || antesVacia !== tjVaciaClave(a)) tjPintar(); else tjContar();
  return true;
}
// caso 40: la "firma" del motivo de fila vacia, para saber si hay que repintar
function tjVaciaClave(a){ return a && a.vacia ? (a.vacia.estado || "") + "|" + (a.vacia.motivo || "") : ""; }
// 1794: el resumen de la sesion de voto continuo (un solo `votaste N` por sesion, el mismo que deja flaudio en el
// chat). con el texto del server se usa ese (sin el `[tema]`); si no, lo que se voto en esta pagina.
function tjResumen(e){
  if(e && e.resumen) return String(e.resumen).replace(/^\[[^\]]*\]\s*/, "");
  var c = {ignorar: 0, maybe: 0, queda: 0}, hs = [], vistos = {};
  var todos = (e ? (sel.tjEnviados || []).filter(function(h){ return h.col === e.coleccion && (!sel.sesion || h.ses === sel.sesion); }) : []).concat(tjHist(e));
  todos.forEach(function(h){
    var id = h && h.c && h.c.id;
    if(id && vistos[id] !== undefined) hs[vistos[id]] = h;
    else { if(id) vistos[id] = hs.length; hs.push(h); }
  });
  hs.forEach(function(h){ if(c.hasOwnProperty(h.q)) c[h.q]++; });
  // 2405 {tarjeta} paso 3: en el instatinder tambien esta frase va en ingles (la de verdad la redacta el server,
  // `e.resumen`; esta es la red de abajo de cuando no la manda)
  if(tjIng(e)) return "you voted " + hs.length + ": " + c.queda + " interested, " + c.maybe + " maybe, " + c.ignorar + " ignored";
  return "votaste " + hs.length + ": " + c.queda + " quedan (interesan), " + c.maybe + " maybe, " + c.ignorar + " no van";
}
// 1794: el estado de UNA fila por lan (`GET /seleccion/<col>`): trae `agotada` y el lote que `ejecutar` repuso
// (`ig_ritmo.repone`: la web no inventa ningun numero, pide y pinta lo que el server ya armo)
var SEL_PEDIR_MS = 2500, selPedirT = null;
// 1975 {arranque}: `arranque` = lo pidio facundo ABRIENDO el proceso. va al server como `?arranque=1` (el que rearma
// desde el principio descarta su fila y la vuelve a armar con el orden de ahora) y borra la memoria local de lo
// votado de ESA coleccion, que si no escondia 7 dias a la que el server acaba de volver a servir
// 1605 {piso} (facundo, 2026-09-21, orden 1607): el pedido de la fila que NO volvio (sin lan, http o json roto)
// queda anotado por coleccion. es la unica diferencia entre "no hay nadie en esta lista hoy" y "no se pudo leer la
// lista": las dos dejan al votador sin abrir, pero no son lo mismo y facundo tiene que poder distinguirlas.
var selFallos = {}, SEL_FALLO_MS = 60000;
function selFallo(col){ var t = selFallos[col]; return !!t && Date.now() - t < SEL_FALLO_MS; }
// 2026 {vista} (facundo, 2026-09-25: "toco en `following not followers` y espero poder votar. sin embargo entro a
// una vista con la misma lista maximizada y sin contenido"): la TERCERA razon por la que el votador de una lista
// no abre, y la unica que dejaba la pantalla MINTIENDO. la via por la que habla el board no siempre es el server
// que tiene el embudo: por la nube (`claudio-nube`, 1668) el pedido de la fila CONTESTA 200, pero con la seleccion
// VACIA de ese nodo (`modo: checkbox`, `continua: null`, `abierta: false`), porque las listas de instagram viven
// solo en el server de casa (`daemon.local_json` no las sirve en un nodo remoto). el board lo leia como "no hay
// nadie para votar en esta lista hoy" sobre una lista que en la home dice 566. no es la lista: es la via.
// se mide por la RESPUESTA, nunca por el nombre de la via: por tailscale contesta el server de casa y anda igual.
var selSinFilas = {};
function selSinFila(col){ return !!selSinFilas[col]; }
// 2174 {cuentas} paso 1: el pie de cada lista, guardado POR LISTA (y en el equipo, asi sobrevive a un reload).
// la segunda causa del `follow` que desaparecia: al abrir una lista con la fila ya cacheada, `sel.actual` sale de
// lo ultimo que dejo el poll del PROCESO (`sel.abiertas`), que viene con el pie de 3 botones; el pie de la lista
// recien llegaba con la respuesta siguiente. ahora la apertura usa el pie que esa lista ya mostro.
var LIS_LISTAS_CUATRO = ["candidata", "candidatais", "super", "maybe", "interesan", "follow_request_sent", "following", "limbo2", "ignorada"];
function normalizarBotonesFollow(bs){
  if(!Array.isArray(bs)) return bs;
  return bs.map(function(b){
    if(!b) return b;
    var out = Object.assign({}, b);
    if(out.texto === "follow + move to follow request sent") out.texto = "follow";
    if(out.aria === "follow + move to follow request sent") out.aria = "follow";
    return out;
  });
}
function pieClave(col, lista){ return (lista || "") + "|" + col; }
function pieGuardar(col, lista, j){
  if(!j || !j.botones || !j.botones.length) return;
  var m = selLeer("pie", {});
  m[pieClave(col, lista)] = {botones: normalizarBotonesFollow(j.botones), extras: [], mover: j.mover || null};
  selEscribir("pie", m);
}
function pieTraer(col, lista){
  var p = selLeer("pie", {})[pieClave(col, lista)] || null;
  if(p){
    if(LIS_LISTAS_CUATRO.indexOf(lista) >= 0 && Array.isArray(p.botones) && p.botones.length < 4 && typeof lisBotonesPorLista === "function"){
      var bsDef = lisBotonesPorLista(lista);
      if(bsDef && bsDef.length) p.botones = bsDef;
    }
    p.botones = normalizarBotonesFollow(p.botones);
    p.extras = [];
  }
  return p;
}
// 2174 {cuentas} paso 1: que lista esta abierta para esta coleccion. con el votador a la vista es `sel.filtro`;
// si ya se cerro, la ultima que sirvio esa fila (`sel.filaDe`), asi los votos que se suben despues viajan igual
// con su lista. `""`/null = el proceso entero, que es una respuesta valida solo para el proceso entero.
function selListaDe(col){
  if(sel.actual && sel.actual.coleccion === col) return sel.filtro || null;
  return sel.filaDe[col] || null;
}
// si esta respuesta es de la lista que hoy esta abierta. una respuesta sin `lista` es del PROCESO: solo sirve
// cuando no hay ninguna lista abierta (un server viejo que no manda la clave se trata igual, y no pisa nada).
function selMismaLista(j){
  if(!sel.filtro) return true;   // sin lista abierta se vota el PROCESO entero: sirve lo que mande el server
  return String((j && j.lista) || "") === String(sel.filtro);
}
function selPedir(col, arranque){
  if(arranque){
    var f = selLeer("fila", {});
    if(f[col]){ delete f[col]; selEscribir("fila", f); }
  }
  return votLan().then(function(base){
    if(!base){ selFallos[col] = Date.now(); return false; }   // 1605 {piso}: sin lan no se pudo leer nada
    // 2095 paso 5: con una lista abierta, el server manda SOLO la gente de esa lista (`?lista=`)
    var qs = (arranque ? "?arranque=1" : "") + (sel.filtro ? (arranque ? "&" : "?") + "lista=" + encodeURIComponent(sel.filtro) : "");
    // 2137 {votolocal}: las de la tirada que ya voto y todavia no mando van como `saltear`, si no el server sirve
    // siempre las mismas 30 primeras (ningun voto llego todavia) y el votador se queda sin tarjetas
    var enCol = !!(sel.actual && sel.actual.coleccion === col && (!sel.filtro || String(sel.actual.lista || "") === String(sel.filtro)));
    var circ = tjListaCircular(sel.filtro);
    var sal = [];
    if(!arranque){
      (sel.tjHistorial || []).forEach(function(h){
        if(h.col === col && h.c && (!circ || !tjSigueEnLista(sel.actual || {circular: true, destinos: {}}, h.q)) && sal.indexOf(h.c.id) < 0)
          sal.push(h.c.id);
      });
      if(enCol){
        // 2137 correccion 11:55: tampoco se vuelve a pedir lo que ya esta bajado (la fila de ahora y la cache de la lista)
        cacheTraer(col, sel.filtro).concat(sel.actual.candidatas || [])
          .forEach(function(c){ if(c && sal.indexOf(c.id) < 0) sal.push(c.id); });
      }
    }
    if(sal.length) qs += (qs ? "&" : "?") + "saltear=" + encodeURIComponent(sal.slice(-400).join(","));
    return lanFetch(selUrl(base, col) + qs, {method: "GET", cache: "no-store", headers: {"authorization": "Bearer " + ctx.token}})
      .then(function(r){ if(!r || !r.ok) throw new Error("http " + (r && r.status)); return r.json(); })
      .then(function(j){ delete selFallos[col]; return filaAplicar(col, j); });   // 1605 {piso}: contesto
  }).catch(function(){ selFallos[col] = Date.now(); return false; });   // 1605 {piso}
}
function filaAplicar(col, j){
  if(!j || j.coleccion !== col) return false;
  if(!sel.filtro || selMismaLista(j)) sel.filaDe[col] = (j && j.lista) || sel.filtro || null;   // 2325 {votador}: esta fila es la de ESTA lista, no la del proceso
  // 2026 {vista}: contesto, pero no con una fila de tarjetas: ese server no tiene esta coleccion (ver `selSinFila`)
  if(j.continua) delete selSinFilas[col]; else selSinFilas[col] = Date.now();
  var i = -1;
  sel.abiertas.forEach(function(a, k){ if(a.coleccion === col) i = k; });
  var vaciaSaltear = !!(j.vacia && j.vacia.estado === "sin_enviar");
  if(j.abierta){
    if(i >= 0){
      if((j.candidatas && j.candidatas.length) || !(sel.abiertas[i].candidatas && sel.abiertas[i].candidatas.length))
        sel.abiertas[i] = j;
    } else sel.abiertas.push(j);
  } else if(i >= 0 && !j.lista && !vaciaSaltear) sel.abiertas.splice(i, 1);
  // 2051 {votador}: el pie, el renglon chico y el cuadro de mudanza son de la LISTA abierta, no del proceso. el
  // pedido sale con `?lista=` (`selPedir`, `selFresco`), asi que lo que vuelve es el pie de ESA lista: si el
  // votador ya esta abierto en esta coleccion, su `sel.actual` lo adopta. sin esto se quedaba con el pie del poll
  // del proceso (`abiertas`, que viene sin lista) y una lista mostraba el pie de otra: `activate` decia `dejar
  // donde está` en vez de `dejar en activate` y `super candidatas` pintaba tres botones en vez de cuatro.
  var act = sel.actual, cambio = false;
  // 2174 {cuentas} paso 1: el board NUNCA adopta un pie que no diga de que lista es. antes alcanzaba con que la
  // respuesta fuera de la misma coleccion, y por ahi entraban las tres causas del `follow` que desaparecia en
  // `super candidatas`: la respuesta del POST de `enviar` (que iba sin lista), el poll que salio con OTRA lista
  // abierta y llego tarde (race), y cualquier respuesta del proceso entero. las tres traen el pie de 3 botones.
  pieGuardar(col, j.lista || null, j);   // el pie se guarda bajo la lista que DICE la respuesta, venga cuando venga
  if(act && act.coleccion === col && act !== j && selMismaLista(j)){
    ["botones", "extras", "mover"].forEach(function(k){
      if(!j[k] || !j[k].length) return;   // y un pie vacio tampoco pisa a uno que ya esta pintado
      if(JSON.stringify(act[k] || null) !== JSON.stringify(j[k])){ act[k] = j[k]; cambio = true; }
    });
  }
  if(cambio && tjPantalla()) tjPintar();   // el pie cambio: se repinta ya, no en el voto siguiente
  var soloSacar = !!(tjEsSuper() && j.lista && !selMismaLista(j));
  var ok = sel.actual && sel.actual.coleccion === col && sel.actual.continua ? filaSumar(j, soloSacar) : false;
  selBoton();
  return ok;
}
// 2143 {cache}: el pedido de APERTURA de una lista. a diferencia de `selPedir` no manda `saltear` (queremos lo que
// el server tiene HOY en esa lista, no lo que a la cache le falta) y lo que vuelve REEMPLAZA la fila en vez de
// apendearse. si no hay lan o el server no contesta, no se toca nada: queda lo cacheado y el pie lo dice.
function selFresco(col){
  var lista = sel.filtro || null;
  return votLan().then(function(base){
    if(!base) throw new Error("sin lan");
    var qs = lista ? "?lista=" + encodeURIComponent(lista) : "";
    return lanFetch(selUrl(base, col) + qs, {method: "GET", cache: "no-store", headers: {"authorization": "Bearer " + ctx.token}})
      .then(function(r){ if(!r || !r.ok) throw new Error("http " + (r && r.status)); return r.json(); })
      .then(function(j){ lis.aviso = ""; return filaFresca(col, lista, j); });
  }).catch(function(){
    // punto 3: nunca una lista en blanco. lo cacheado sigue en pantalla y el pie avisa que es lo ultimo que bajo
    if(sel.actual && sel.actual.coleccion === col && tjPantalla())
      $("selestado").textContent = "no pude actualizar: ves lo último que bajó";
    lis.aviso = LIS_AVISO;
    return false;
  });
}
// lo que vuelve del pedido de apertura: la fila pasa a ser la del server (lo que salio de la lista se va, lo que
// entro aparece). solo reemplaza si todavia no se voto nada en esta tirada: con votos locales encima (el `←` de la
// 2137) una respuesta no puede mover la fila, asi que ahi se comporta como cualquier lote y solo apendea.
function filaFresca(col, lista, j){
  if(!j || j.coleccion !== col) return false;
  filaAplicar(col, j);   // el estado de las abiertas se actualiza igual (`selBoton`, el dropdown)
  var a = sel.actual;
  if(!a || a.coleccion !== col || !a.continua || (sel.filtro || null) !== (lista || null)) return false;
  var votando = (sel.tjHistorial || []).some(function(h){ return h.col === col; }) || sel.tj > 0;
  if(votando) return false;   // `filaAplicar` ya apendeo lo que faltaba (2137)
  var prevPorId = {};
  (a.candidatas || []).forEach(function(x){ if(x && x.id) prevPorId[x.id] = x; });
  var circ = tjEsCircular(j, lista) || tjEsCircular(a, lista);
  var v = circ ? {} : filaVotadas(col);
  var fuera = salioSet(col, lista), fall = sel.tjFallidas || [], ya = {}, cs = [];
  (j.candidatas || []).forEach(function(c){
    if(ya[c.id] || v[c.id] || fuera[c.id] || fall.indexOf(c.id) >= 0) return;
    if(!tjSirve(c) || !tjEnFiltro(c)) return;   // 2277 {foto}
    var ant = prevPorId[c.id];
    if(ant && ant.__hdSolicitada){
      c.__hdSolicitada = true;
      if(ant.fotos && ant.fotos.length && (!c.fotos || !c.fotos.length || /\?t=/.test(ant.fotos[0]))) c.fotos = ant.fotos;
    }
    ya[c.id] = true; cs.push(c);
  });
  if(!cs.length) return false;   // el server no tiene nada que mostrar: queda lo cacheado (punto 3)
  var cur = tjActual();
  if(cur && cur._inyectada && !cs.some(function(x){ return String(x.id) === String(cur.id); })) cs.unshift(cur);
  cacheOlvidar(col, lista);      // lo viejo de esa lista no vuelve a colarse por la cache
  a.candidatas = tjOrdenSuper(cs);
  a.pendientes = j.pendientes;
  a.mas = typeof j.pendientes === "number" && j.pendientes > (a.candidatas || []).length;
  if(typeof j.agotada === "boolean") a.agotada = j.agotada;
  if(typeof j.circular === "boolean" && (!lista || selMismaLista(j))) a.circular = j.circular;
  else if(circ) a.circular = true;
  if(j.destinos) a.destinos = j.destinos;
  if(j.resumen) a.resumen = j.resumen;
  if("vacia" in j) a.vacia = j.vacia || null;   // caso 40
  sel.tj = 0;
  cacheGuardar(a, lista);
  var mantenerCur = cur && (!tjEsSuper() || cur._inyectada);
  if(!(mantenerCur && tjIr(cur.id))) tjPintar();   // la tarjeta que estaba a la vista sigue siendo la primera si esta
  return true;
}
// sin tarjeta a la vista y sin `agotada`: pide el lote cada SEL_PEDIR_MS hasta que entre o el server diga que no hay mas
// caso 40 (facundo: "lista vacía debe explicar con claridad el motivo en pantalla en lugar de quedar muda o rota"):
// antes el poll se cortaba solo sin lan (`if(lan.base)`) y la pantalla quedaba en "no hay más por ahora" para
// siempre, sin decir si era la lista, la lan o el server. ahora sigue pidiendo mientras el votador este abierto
// (asi se recupera cuando la lan vuelve), y despues de CADA pedido vuelve a escribir el renglon de espera con lo
// que sabe: el motivo del server (`vacia`), que el server no contesto (`selFallo`), que esta via no tiene las
// listas (`selSinFila`) o que no hay lan. `sel.esperaDesde` dice hace cuanto se espera.
var SEL_ESPERA_LARGA_MS = 20000;   // despues de esto el renglon tambien dice hace cuanto espera
function selEsperar(col){
  if(selPedirT) return;
  if(!sel.esperaDesde) sel.esperaDesde = Date.now();
  selPedirT = setTimeout(function(){
    selPedirT = null;
    var e = sel.actual;
    if(!e || e.coleccion !== col || tjActual() || e.agotada) return;
    selPedir(col).then(function(hubo){
      var a = sel.actual;
      if(!a || a.coleccion !== col || tjActual()) return;
      if(a.agotada){ tjPintar(); return; }   // el server cerro la lista: el cierre con el resumen
      tjEsperaRefrescar(a);
      selEsperar(col);
    });
  }, SEL_PEDIR_MS);
}
// caso 40: el renglon de la fila vacia, con el motivo mas preciso que se tenga. en castellano o en ingles segun la
// lista (`tjIng`). el texto del server (`vacia.motivo`) viene en castellano; para la lista en ingles se traduce por
// `estado` y se deja el motivo del server como segunda parte cuando aporta algo (la cantidad, por ejemplo).
function tjEsperaTexto(e){
  var ing = tjIng(e), col = e.coleccion, v = e.vacia || null, partes = [];
  if(e.agotada) return (ing ? "no one left · " : "no quedan candidatas · ") + tjResumen(e);
  if(v && v.estado === "sin_enviar")
    partes.push(ing ? "you voted all " + (v.n || "") + " loaded cards: tap send and I'll bring the rest" : v.motivo);
  else if(v && v.estado === "esperando")
    partes.push(ing ? "waiting for data from instagram: " + String(v.motivo || "").replace(/^esperando datos:\s*/, "") : v.motivo);
  else if(v && v.estado === "sin_lista")
    partes.push(ing ? "nobody from this list in the queue today" : v.motivo);
  else if(v && v.estado === "trabada")
    partes.push(ing ? "the queue is empty and the server couldn't refill it (noted in log.md)" : v.motivo);
  else if(v && v.motivo) partes.push(v.motivo);
  // sin motivo del server, la frase de siempre; lo de la via (lan, server, nodo sin listas) va despues, siempre
  if(!partes.length) partes.push(ing ? "nothing more for now: new ones come in at the end by themselves" : "no hay más por ahora: las nuevas entran solas al final");
  if(selSinFila(col)) partes.push(ing ? "this route has no instagram lists (home server only)" : "esta vía no tiene las listas de instagram: solo el server de casa las sirve");
  else if(!lan.base) partes.push(ing ? "no lan: waiting for widgets.json" : "sin lan: espero lo que traiga widgets.json");
  else if(selFallo(col)) partes.push(ing ? "the server isn't answering, I retry every 2.5 s" : "el server no me contesta: reintento cada 2,5 s");
  var desde = sel.esperaDesde ? Date.now() - sel.esperaDesde : 0;
  if(desde > SEL_ESPERA_LARGA_MS && !(v && v.estado === "sin_enviar"))
    partes.push(ing ? "waiting for " + fmtTiempo(Math.round(desde / 1000)) : "espero hace " + fmtTiempo(Math.round(desde / 1000)));
  return partes.join(" · ");
}
function tjEsperaRefrescar(e){
  var w = document.querySelector("#seltarjeta .tjespera");
  if(!w) return;
  w.textContent = tjEsperaTexto(e);
  w.classList.toggle("tjaviso", !!(selFallo(e.coleccion) || selSinFila(e.coleccion) || !lan.base || (e.vacia && e.vacia.estado === "trabada")));
}
// 1794: la respuesta del POST de los votos ya es el estado de la fila, y el lote que repone `ejecutar` (proceso aparte)
// llega un par de segundos despues: se vuelve a pedir a los 2 y a los 6 s
function selTrasSubir(col, j){
  if(!j || !j.continua) return;
  filaAplicar(col, j);
  [2000, 6000].forEach(function(ms){ setTimeout(function(){ if(sel.actual && sel.actual.coleccion === col) selPedir(col); }, ms); }); 
}
// ---------- 1801: los tres procesos del votador (facundo, 2026-09-16) ----------
// cada coleccion tiene su fila continua, su titulo (lo manda el server) y su fila de botones. `q` es la decision que
// viaja al server (la receta la traduce a una lista y, si corresponde, a un follow/unfollow programado en `ig_cola`);
// `tipo` es el glifo del molde. candidatas conserva sus decisiones de siempre (`ignorar`/`maybe`/`queda`) con los
// glifos nuevos: el server no cambio de vocabulario, cambio la cara de los botones.
var TJ_PROCS = {
  // caso 25 (2026-10-11): el nombre del proceso y el aria de cada boton se LEEN (el lector de pantalla, el title),
  // asi que van en ingles como el resto del instatinder; `q` y `tipo` no cambian
  "ig-embudo": {nombre: "candidates", botones: [
    {q: "ignorar", tipo: "bajar", aria: "ignore"},
    {q: "maybe", tipo: "maybe", aria: "move to maybe"},
    {q: "queda", tipo: "subir", aria: "move up to interested"}]},
  "ig-seguir": {nombre: "start following", botones: [
    {q: "bajar", tipo: "bajar", aria: "move down to maybe"},
    {q: "igual", tipo: "igual", aria: "keep in interested"},
    {q: "subir", tipo: "subir", aria: "follow"}]},
  // 2247 {botones}: el tercero (`3 minimo para TODAS`), la `✕` roja: la ignoro sin dejar de seguirla
  "ig-dejar": {nombre: "unfollow", botones: [
    {q: "bajar", tipo: "bajar", aria: "unfollow + move down to maybe"},
    {q: "igual", tipo: "igual", aria: "leave as is"},
    {q: "ignorar", tipo: "no", aria: "ignore, you keep following her"}]},
  // 1872 {maybe}: el cuarto proceso, la lista `maybe` (lo que junta el `-_-` de candidatas y el `↓` de empezar a seguir)
  // 1928 {arrepenti} (reemplaza la 1873): el quinto proceso es `activa` + `follow` y ya no deshace ningun voto.
  // 2019 {solicitudes}: `follow` son dos listas, `follow_request_sent` y `following` (mas `activar`); la cartita de
  // `follow request sent` trae la accion `cancelar solicitud e ignorar` (`ig cancelar @x`), armada por el server.
  // los DOS de los costados sacan gente, asi que el de la derecha no es la flecha verde que sube: es la `✕` roja
  // del corte (`unfollow + ignorar`: la manda a `ignorada` y ademas programa el unfollow en la cola, 2092
  // {franja}, con el ritmo unico
  // de todo lo de instagram, no de madrugada). el que no mueve a nadie, al medio
  "ig-arrepentir": {nombre: "second thoughts", botones: [
    {q: "bajar", tipo: "bajar", aria: "ignore"},
    {q: "igual", tipo: "igual", aria: "leave as is"},
    {q: "cortar", tipo: "no", aria: "unfollow + ignore"}]},
  "ig-maybe": {nombre: "maybe", botones: [
    {q: "bajar", tipo: "bajar", aria: "ignore"},
    {q: "igual", tipo: "igual", aria: "keep in maybe"},
    {q: "subir", tipo: "subir", aria: "move up to interested"}]},
  // 2182 {foto}: la tanda de etiquetado de genero. no es un escalon del embudo: sus tres votos no mueven a nadie
  // de lista y no tocan instagram, solo guardan la etiqueta de facundo. el que no decide va en el medio, como en
  // todas las listas, asi el teclado (izquierda / espacio / derecha) vota siempre con la misma mano.
  "ig-genero": {nombre: "gender tagging", botones: [
    {q: "etq_mujer", tipo: "mujer", aria: "woman"},
    {q: "etq_nose", tipo: "nose", aria: "not sure"},
    {q: "etq_varon", tipo: "varon", aria: "man"}]}
};
var TJ_PROC_ORDEN = ["ig-embudo", "ig-seguir", "ig-dejar", "ig-maybe", "ig-arrepentir"];
function tjProc(col){ return TJ_PROCS[col] || TJ_PROCS["ig-embudo"]; }
// 1883 {teclado}: las flechas `↓` y `↑` son lo UNICO que no es ascii en la fila de votos, y en el iphone no se
// veian (dependian de la fuente y del `transform:scale` del span de la 1841, que en safari puede dejar el glifo en
// negro sobre negro). van como svg de 18 px con `currentColor`: no las pinta ninguna fuente, no las escala ningun
// transform y se ven igual en los tres tamaños. `=` y `-_-` son ascii y siguen siendo texto.
var TJ_SVG = {
  bajar: '<svg viewBox="0 0 20 20" width="23" height="23" aria-hidden="true" focusable="false">' +
    '<path d="M10 3.2v12M4.6 10.4 10 15.8l5.4-5.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  subir: '<svg viewBox="0 0 20 20" width="23" height="23" aria-hidden="true" focusable="false">' +
    '<path d="M10 16.8v-12M4.6 9.6 10 4.2l5.4 5.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  // 1928 {arrepenti}: la `✕` del corte, por el mismo motivo que las flechas: ninguna fuente la dibuja igual en los
  // tres tamaños (el iphone es el que falla). el color sigue siendo del molde (`.bglifo.b-no`, rojo)
  no: '<svg viewBox="0 0 20 20" width="23" height="23" aria-hidden="true" focusable="false">' +
    '<path d="M5 5l10 10M15 5 5 15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  // 2051 {votador}: el `+` del cuarto grande de `super candidatas`, svg como los otros tres (1883: el iphone no
  // dibuja igual un glifo de fuente en los tres tamaños)
  follow: '<svg viewBox="0 0 20 20" width="23" height="23" aria-hidden="true" focusable="false">' +
    '<path d="M10 4.2v11.6M4.2 10h11.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  // 2182 {foto}: venus y marte como svg, por el mismo motivo que las flechas (1883): en el iphone un `♀` de fuente
  // sale distinto en cada tamaño y en safari puede quedar negro sobre negro. el `?` de `no sé` es ascii y va texto.
  mujer: '<svg viewBox="0 0 20 20" width="23" height="23" aria-hidden="true" focusable="false">' +
    '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10" cy="7.4" r="4.1"/>' +
    '<path d="M10 11.5v5.6M7.3 14.6h5.4"/></g></svg>',
  varon: '<svg viewBox="0 0 20 20" width="23" height="23" aria-hidden="true" focusable="false">' +
    '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="8.4" cy="11.6" r="4.1"/><path d="M11.6 8.4 16.5 3.5M12.2 3.5h4.3v4.3"/></g></svg>'
};
// 1812 {botones}: las frases de arriba son la RED DE ABAJO y dicen la accion completa igual que el server
// (el pie de verdad sale de `personal/botones-listas.json`: `following` vota `unfollow + ignorar` / `ignorar`
// / `dejar en following`, y el boton que no mueve a nadie dice `dejar en <lista>`).
// 1883: el orden, el glifo y la frase de cada boton los manda el server (`seleccion.BOTONES_COL`, que viaja en
// `botones` del json de la votacion): la web no redacta ninguna. `TJ_PROCS` queda como red de abajo para un json
// viejo o una coleccion que el server todavia no describe.
function tjBotonesSpec(e){
  var s = normalizarBotonesFollow(e && e.botones);
  if(s && s.length) return s.map(function(b){ return {q: b.q, tipo: b.tipo || b.q, texto: b.texto || "", aria: b.texto || b.aria || b.q}; });
  return tjProc(e && e.coleccion).botones.map(function(b){ return {q: b.q, tipo: b.tipo, texto: "", aria: b.aria}; });
}
var TJ_TECLAS = ["a", "s", "d", "f", "g"];
function tjTeclaDe(idx, n){
  if(n === 2) return idx === 0 ? "a" : "s";
  return TJ_TECLAS[idx] || "";
}
// la fila de abajo, armada con `moldeBoton` (nunca html fijo: todos los botones son grandes en el pie)
// 6730 {sin-boton-chico-nunca}: el boton chico arriba del votador no existe mas en ninguna lista; toda accion
// de una lista es un boton grande en el pie, con la accion completa escrita (`.tjtxt`) y la tecla visible (`.tjtecla`).
function tjBotones(e){
  var caja = $("selacciones"), bs = tjBotonesSpec(e);
  // la firma lleva las frases: la fila se rearma sola cuando el server las manda (antes cacheaba solo por coleccion)
  var firma = (e && e.coleccion || "") + "|" + bs.map(function(b){ return b.q + ":" + b.texto; }).join("|");
  if(caja.getAttribute("data-firma") === firma) return caja;
  caja.setAttribute("data-firma", firma);
  caja.setAttribute("data-col", e && e.coleccion || "");
  // 2051 {votador} paso 2 (facundo, 2026-09-25): `super candidatas` tiene CUATRO grandes al pie, no tres. cuantos
  // son lo dice el server (el pie de la lista, `personal/botones-listas.json`), y el css los reparte con esta
  // variable: nada de un numero fijo en la hoja de estilos ni de una lista cableada en el html
  caja.style.setProperty("--tjcols", bs.length || 3);
  caja.setAttribute("data-n", bs.length);
  caja.textContent = "";
  bs.forEach(function(b, idx){
    var el = moldeBoton({tipo: b.tipo, aria: b.aria, clase: "tjbtn " + b.q});
    var tecla = tjTeclaDe(idx, bs.length);
    el.setAttribute("data-q", b.q);
    if(tecla){
      el.setAttribute("data-tecla", tecla);
      el.title = (b.aria || b.texto || b.q) + " [" + tecla + "]";
    }
    // 1841/1883: el glifo va en un span propio (`.tjglf`); las flechas entran como svg, el resto como texto
    var glf = document.createElement("span"); glf.className = "tjglf";
    if(TJ_SVG[b.tipo]) glf.innerHTML = TJ_SVG[b.tipo]; else glf.textContent = el.textContent;
    el.textContent = ""; el.appendChild(glf);
    // 1883 (facundo: "en todos los dispositivos tiene que decir que hace el boton"): la frase abajo del glifo
    if(b.texto){
      var t = document.createElement("span"); t.className = "tjtxt"; t.textContent = b.texto;
      if(bs.length >= 4) t.style.cssText = "font-size:11px;line-height:1.15";
      el.appendChild(t);
    }
    if(tecla){
      var tk = document.createElement("span"); tk.className = "tjtecla"; tk.textContent = "[" + tecla + "]";
      tk.style.cssText = "font-size:11px;color:var(--gris);opacity:.8;line-height:1";
      el.appendChild(tk);
    }
    caja.appendChild(el);
  });
  return caja;
}
// 6730 {sin-boton-chico-nunca}: el concepto de boton chico arriba del votador (`#selextras`) fue eliminado de raiz.
// Toda accion de una lista es un boton grande en el pie (`#selacciones`). Estas funciones devuelven siempre vacio
// y mantienen `#selextras` oculto para que ninguna lista nueva ni payload viejo vuelva a pintar botones chicos.
function tjExtrasSpec(e){ return []; }
function tjExtraCentro(e){ return null; }
function tjExtras(e){
  var caja = $("selextras");
  if(caja){
    caja.setAttribute("data-firma", "");
    caja.textContent = "";
    caja.classList.add("oculta");
  }
  return caja;
}
// 2051 {votador} paso 4: la franja de la persona que vive arriba de los votos grandes (solo celu, por css).
// 2051 {votador} paso 4 (facundo, 2026-09-25: "en mobile de `super` no se ve el arroba: poner info de la persona
// donde estaban esos botones chicos") + 2120 {persona} (facundo, 2026-09-26: "esos botones del medio no los quiero
// ver. ahi deberia aparecer toda la info que tengas de la persona"): la franja del celu es la FICHA ENTERA de la
// persona, con todo lo que el server ya manda en la tarjeta: arroba y nombre, los chips (privada / publica, las
// etiquetas, `te sigue`), seguidores / seguidos / en comun / reacciones (`datos`), la bio COMPLETA sin cortar,
// el puntaje y el puesto de `super candidatas` si los trae (en cualquier lista, no solo en `super`), el motivo,
// desde cuando y en que lista, y el historial de listas y votos. no calcula ni redacta nada nuevo, y sin tarjeta
// a la vista no se pinta. en compu el css la esconde (ahi la misma info esta al lado de la foto).
// 2405 {tarjeta} pasos 2 y 3 (facundo, 2026-09-28: "super candidatas no tiene que decir `no se siguen` porque es
// obvio que ahi estan las que no nos seguimos. solo si es pública que lo diga en verde, privada nada y listo" +
// "usá el ingles [...] PARA TODO"): los chips de la tarjeta y de la ficha salen de UN solo lugar, asi los dos
// dicen lo mismo. `public` en verde siempre; `private` no se pinta en las listas virtuales de ranking (ahi el
// dato importa menos que la foto) y el vinculo `not connected` tampoco (en `super candidatas` es la definicion de
// la lista). las etiquetas y el vinculo los redacta el server (`ig_embudo`): aca no se traduce ni se inventa nada.
function tjChipsSpec(c, e){
  var sup = tjEsSuper(), out = [], ing = tjIng(e);
  if(!c) return out;
  if(c.privada){ if(!sup) out.push({texto: ing ? "private" : "privada", cls: "priv"}); }
  else out.push({texto: ing ? "public" : "pública", cls: "pub", href: c.link});
  (c.etiquetas || []).forEach(function(x){ out.push({texto: x, cls: "tag"}); });
  // el vinculo: el server manda `vinculo` (`ninguno` / `mutual` / `te_sigue` / `la_seguis`) al lado del texto
  if(c.estado && !(sup && c.vinculo === "ninguno")) out.push({texto: c.estado, cls: "est"});
  return out;
}
function tjFicha(e, c){
  var caja = $("selficha");
  caja.textContent = "";
  if(!c) return caja;
  function linea(txt, cls){
    if(!txt) return null;
    var x = document.createElement("div"); x.className = cls; x.textContent = txt; caja.appendChild(x); return x;
  }
  var fila = document.createElement("div"); fila.className = "tjfila";
  var esLink = c.link && /^https:\/\//.test(c.link);
  if(c.cuenta){
    var k = document.createElement(esLink ? "a" : "span");
    k.className = "tjfcta"; k.textContent = "@" + c.cuenta;
    if(esLink){ k.href = c.link; k.target = "_blank"; k.rel = "noopener";
      k.addEventListener("click", function(ev){ ev.stopPropagation(); }); }
    fila.appendChild(k);
  }
  var nom = String(c.titulo || "").trim();
  if(nom && nom.toLowerCase() !== String(c.cuenta || "").trim().toLowerCase()){
    var n = document.createElement("span"); n.className = "tjfnom"; n.textContent = nom;
    fila.appendChild(n);
  }
  caja.appendChild(fila);
  // los chips: los mismos de la tarjeta (`private` / `public`, las etiquetas y el estado, que es donde el server
  // dice `follows you`). 2405 {tarjeta} pasos 2 y 3: en ingles, y en `super candidatas` la privada no lleva chip
  // ninguno y el vinculo `not connected` tampoco (ahi es obvio: por eso estan en esa lista)
  var ch = document.createElement("div"); ch.className = "tjfchips";
  tjChipsSpec(c, e).forEach(function(b){
    var x = document.createElement("span"); x.className = "tjfchip " + (b.cls || ""); x.textContent = b.texto; ch.appendChild(x);
  });
  caja.appendChild(ch);
  if((c.datos || []).length) linea(c.datos.join(" · "), "tjfdatos");
  var mismo = function(t){ return String(t || "").trim().toLowerCase(); };
  var detLimpio = limpiarTextoSinDms(c.detalle);
  if(detLimpio && mismo(detLimpio) !== mismo(c.titulo) && mismo(detLimpio) !== mismo(c.cuenta)) linea(detLimpio, "tjfdet");
  linea(c.bio, "tjfbio");   // completa: la caja envuelve y scrollea, nunca un `…`
  // 2405 {tarjeta} paso 4 (facundo, 2026-09-28: "no pongas puntaje ni numero, no me importa a mi. eso es para vos,
  // vos mostrame info de la persona"): el puntaje y el puesto de `super candidatas` NO se pintan mas, ni aca ni en
  // la tarjeta, y no se reemplazan con nada: la ficha queda mas corta y la foto se lleva ese espacio. el ranking
  // sigue existiendo del lado del server (es el que ordena la fila), solo que facundo no lo ve.
  linea(c.motivo, "tjfmot");
  linea(c.desde ? (tjIng(e) ? "since " : "desde ") + c.desde + (c.lista ? " · " + c.lista : "") : "", "tjfdesde");
  (c.historial || []).forEach(function(h){ linea(h, "tjfhist"); });
  return caja;
}
// 2405 {tarjeta} paso 3 (facundo, 2026-09-28: "usá el ingles [...] PARA TODO. insta tinder en ingles"): el
// instatinder se lee entero en ingles. las OTRAS votaciones del board (la vista `votar`, la tanda de tarjetas de
// un tema) siguen en castellano, asi que cada palabra que la web escribe en el votador pasa por aca. la marca es
// la COLECCION (`ig-embudo`, `ig-seguir`, `ig-dejar`, ...), no la vista: una votacion que no es de instagram
// abierta desde la vista `tinder` sigue leyendose en castellano, y una de instagram se lee en ingles venga de
// donde venga (el push, el chip de una persona).
function tjIng(e){
  e = e || sel.actual;
  return /^ig-/.test(String((e && e.coleccion) || ""));
}
function tjProcQs(e){ return tjBotonesSpec(e).map(function(b){ return b.q; }); }
// todas las decisiones que se pueden votar en esta tarjeta: los 3 del pie y los chicos de la lista (2247). 2120
// {persona}: el cuadro de mudanza de la {cambios} ya no existe, asi que un `mover_*` que el server siga mandando
// no es votable desde aca (la cartita conserva sus mudanzas en la lista de acciones, con su caja `dale`)
function tjTodasQs(e){
  return tjProcQs(e).concat(tjExtrasSpec(e).map(function(b){ return b.q; }));
}
// 1883 {teclado} + 1893 {mapa}, con las teclas de la 2079 {votador}: votar sin tocar la pantalla. los votos son
// `a` / `s` / `d` POR POSICION, como se ven al pie, y las flechas `←` / `→` ya no votan: navegan la fila (`tjMover`).
// lo de abajo queda como estaba para el resto (`tjQMedio`, el backspace de la 1905 y los guards de foco):
// `←` el boton de la izquierda (baja de lista), `→` el de la derecha (sube) y `↓` (o la barra) el del MEDIO, el
// que no mueve a nadie: `-_-` maybe en candidatas y `=` en el resto. un proceso de dos botones no tiene hueco en el
// medio: en `dejar de seguir` (dos botones) la que no mueve a nadie es la `=`, y esa vota `↓` (`tjQMedio`). 1928
// {arrepenti}: `me arrepentí` ya tiene tres, con la `=` en el medio como todos.
// `backspace` es el `←` de la cabecera (`#selback`, deshacer el ultimo voto): con el back gris no hace nada, y
// nunca borra texto ni vuelve atras en el browser (`preventDefault()` salvo que el foco sea del campo de escribir).
// `esc` sigue cerrando por la pila y el `←` de la cabecera sigue siendo el deshacer, nunca un voto.
function tjQMedio(e){
  var bs = tjBotonesSpec(e), q = null;
  bs.forEach(function(b){ if(q === null && (b.tipo === "maybe" || b.tipo === "igual" || b.q === "maybe" || b.q === "igual")) q = b.q; });
  return q !== null ? q : (bs.length > 2 ? bs[1].q : null);
}
// 1905 (facundo, 2026-09-17, corrigiendo la 1893): el foco importa DOS veces y distinto.
// `tjEnCampo` = hay un campo con el foco en cualquier parte de la pagina (el del chat incluido): ahi `backspace`
// es del campo (borra texto) y nunca deshace un voto ni se le hace `preventDefault`, que fue justo el bug que
// rompio el chat del board. `tjEnCampoVotador` = el campo es el del votador (`#seltxt`): ahi la tecla es entera del
// campo y no vota nada. con el foco en el campo del CHAT las flechas y la barra si votan: la vista `tinder` tapa el
// chat (1875) y el foco se queda abajo, que era lo que se comia todos los votos.
function tjEnCampo(a){
  return !!(a && (a.tagName === "TEXTAREA" || a.tagName === "INPUT" || a.isContentEditable));
}
function tjEnCampoVotador(a){
  var m = $("selmodal");
  return tjEnCampo(a) && !!(m && m.contains(a));
}
// caso 24 (2026-10-11 {foco-invisible}): los guards de arriba miraban `document.activeElement` a secas, y un campo
// puede quedarse con el foco DESPUES de esconderse (el `#txt` del chat cuando la vista `tinder` lo tapa, el `#seltxt`
// cuando una votacion de lista pasa a tarjetas, el input de renombrar pestaña): chrome no siempre lo suelta y safari
// nunca. con eso `tjEnCampoVotador` devolvia "escribiendo" y `tjEnCampo` "campo del chat" por un campo que facundo
// no veia, y flechas, `a`/`s`/`d` y `backspace` morian en silencio. un campo que no se ve no es un campo con foco:
// se le saca el foco y la tecla sigue su camino normal. lo que SI se ve no cambia (la 1905 queda igual).
function tjVisible(el){
  if(!el || el === document.body || el === document.documentElement || !el.isConnected) return false;
  if(el.closest && el.closest(".oculta")) return false;
  var cs = getComputedStyle(el);
  if(cs.display === "none" || cs.visibility === "hidden") return false;
  return el.getClientRects().length > 0;
}
function tjFocoReal(){
  var a = document.activeElement;
  if(!a || a === document.body) return null;
  if(tjVisible(a)) return a;
  try{ a.blur(); }catch(x){}
  return null;
}
// cada tarjeta pintada deja el teclado con un dueño a la vista: si el foco quedo en algo escondido se suelta, y si
// no lo tiene nadie (o lo tenia un boton que `tjPintar` acaba de reemplazar) lo toma el modal (`tabindex="-1"`,
// sin outline), que no abre teclado en el celu y deja pasar las teclas a `tjTecla`. un campo VISIBLE con foco, el
// del votador o cualquier otro, no se toca: la 1905 sigue mandando ahi.
function tjFocoAsegurar(){
  var m = $("selmodal");
  if(!m || m.classList.contains("oculta")) return false;
  var a = tjFocoReal();
  if(a && m.contains(a)) return true;
  if(a && tjEnCampo(a)) return true;   // escribiendo en un campo que se ve: el foco es suyo
  try{ m.focus({preventScroll: true}); }catch(x){ try{ m.focus(); }catch(y){} }
  return document.activeElement === m;
}
// 2079 {votador} (facundo, 2026-09-18, por audio: "la vista de tarjetas quiero que se pueda ir a la izquierda y a la
// derecha sin necesariamente emitir una accion en esa tarjeta, no quiero tener que salir de eso"): mueve el cursor de
// la fila SIN votar. `+1` es la tarjeta de la derecha (la siguiente), `-1` la de la izquierda (la anterior). no manda
// ningun registro, no toca `sel.tjHistorial` ni `sel.sesionVotos` (eso es del voto y del back de la 2002), no sale del
// votador y en la ultima NO dispara el `fin` de la tanda: en los bordes no hace nada.
function tjMover(d){
  var e = sel.actual;
  if(!e || !e.candidatas || !e.candidatas.length) return false;
  var i = sel.tj + (d > 0 ? 1 : -1);
  if(i < 0 || i >= e.candidatas.length) return false;
  sel.tj = i;
  $("selestado").textContent = "";   // navegar no deja rastro de voto en el pie
  tjPintar();
  tjPrecargar(e, i);   // 1772: la foto de las que siguen baja mientras facundo mira esta
  return true;
}
function tjTecla(ev){
  if(ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.altKey) return;
  var a = tjFocoReal();   // caso 24: un campo escondido con foco no cuenta (y se lo suelta)
  if(tjEnCampoVotador(a)) return;   // escribiendo en el votador: ni vota ni deshace
  // los guards van ANTES de tocar la tecla: fuera del votador (otra vista, el modal cerrado, un modal arriba) la
  // tecla es del navegador y del input, como siempre
  if(!sel.actual || !tjActual() || $("selacciones").classList.contains("oculta")) return;
  if(!vistaEs("tinder") || $("selmodal").classList.contains("oculta")) return;
  var tope = capaTope();
  if(!tope || tope.nombre !== "seleccion") return;   // hay un modal arriba (detalle de listas, visor): no se vota
  if(ev.key === "Backspace"){
    if(tjEnCampo(a)) return;   // el campo del chat: backspace borra lo escrito, no deshace el voto
    ev.preventDefault();       // adentro del votador backspace nunca navega hacia atras en el browser
    tjAtras();                 // lo mismo que tocar `#selback`: con el back gris, nada
    return;
  }
  // 2079 {votador}: las flechas NAVEGAN y ya no votan (reemplaza esa parte de la 1883 {teclado}), y los tres votos
  // son `a` / `s` / `d`, en el mismo orden en que se ven los botones al pie: `a` el de la izquierda, `s` el del medio
  // y `d` el de la derecha. un proceso de dos botones no tiene medio: ahi `s` vota el que no mueve a nadie (`=`,
  // `tjQMedio`). `backspace` sigue siendo el deshacer (1905) y `esc` sigue cerrando por la pila.
  if(ev.key === "ArrowRight" || ev.key === "ArrowLeft"){
    ev.preventDefault();
    tjMover(ev.key === "ArrowRight" ? 1 : -1);
    return;
  }
  // 6730 {sin-boton-chico-nunca}: ya no existe boton chico con ArrowUp; todos los botones del pie votan por tecla
  // posicionada (`a` / `s` / `d` / `f` / `g`). En listas de 2 botones (`active`), `a` vota el primero y `s` (o `d`) el segundo.
  var qs = tjProcQs(sel.actual), k = String(ev.key || "").toLowerCase(), q = null;
  var idxK = TJ_TECLAS.indexOf(k);
  if(qs.length === 2){
    if(k === "a") q = qs[0];
    else if(k === "s" || k === "d") q = qs[1];
    else return;
  } else if(idxK >= 0 && idxK < qs.length){
    q = qs[idxK];
  } else return;
  ev.preventDefault();
  if(q) tjDecidir(q);
}
function tjContar(){
  var e = sel.actual, c = tjActual();
  if(!e) return;
  // 1836 (facundo, 2026-09-17: "tampoco me pongas cuantas quedan"): la fila continua no cuenta nada en el modal
  if(e.continua){
    $("selcuenta").textContent = "";
  } else $("selcuenta").textContent = c ? (sel.tj + 1) + (tjIng(e) ? " of " : " de ") + e.candidatas.length
                                       : (tjIng(e) ? "done" : "listo");
}
// 2095 paso 5: esta tarjeta es de la lista que facundo abrio? sin filtro puesto, todas lo son. una tarjeta vieja
// que el server manda sin `lista` no se tira (un server que todavia no la manda no puede dejar el votador vacio).
// 2134 {supervirtual}: `super candidatas` no es una lista del embudo, es el ranking de `ig_super` usado como
// filtro: su gente sigue siendo `candidata`. la tarjeta que entra es la que trae puntaje (`sup`), lo pone el server.
var SUPER_LISTA = "super";
// 1642 {paquete}: ahora son DOS listas virtuales (`super candidatas` y `candidatAIs`), las dos calculadas sobre
// `candidata` por `ig_candidatais` y las dos servidas con `sup` en la tarjeta: el votador las trata igual.
var VIRT_LISTAS = [SUPER_LISTA, "candidatais"];
function tjEsSuper(){ return VIRT_LISTAS.indexOf(String(sel.filtro || "")) >= 0; }
// 1957 {fnf}: la OTRA clase de lista virtual, la de conjunto (`following not followers` = `following` + las
// `ignorada` que facundo sigue). no es un ranking: el server marca cada tarjeta con las virtuales a las que
// pertenece (`c.virt`), asi que aca no se deduce nada. una tarjeta vieja que todavia viene sin `virt` no se tira si
// su lista es `following` (la mitad de la virtual): un server sin actualizar no puede dejar el votador vacio.
var VIRT_CONJ = ["following_not_followers"];
function tjEsConj(){ return VIRT_CONJ.indexOf(String(sel.filtro || "")) >= 0; }
function tjEnFiltro(c){
  if(!sel.filtro) return true;
  var m = c && c.id ? movDe(c.id) : null;
  if(m && m.accion === "unfollow" && (sel.filtro === "following" || sel.filtro === "follow_request_sent" || tjEsConj())) return false;
  if(tjEsSuper()) return !!(c && c.sup);
  if(tjEsConj()){
    if(!c) return false;
    if(c.virt && c.virt.length) return c.virt.indexOf(String(sel.filtro)) >= 0;
    return String(c.lista || "") === "following";
  }
  var l = (m && m.destino) || (c && c.lista);
  return !l || String(l) === String(sel.filtro);
}
// 2134 paso 4: en la lista virtual la fila va por puntaje descendente (el `puesto` lo calcula el server)
function tjOrdenSuper(cs){
  if(!tjEsSuper()) return cs;
  return cs.slice().sort(function(a, b){
    return ((a.sup || {}).puesto || 9999) - ((b.sup || {}).puesto || 9999);
  });
}
// 1605 {vista} paso 3: la fila EXACTA que va a ver el votador de esa coleccion con ese filtro de lista puesto.
// salio de adentro de `tjAbrir` para que haya UN solo lugar donde se decide que tarjetas hay: el que abre el
// votador y el que cuenta para la caja de la home son el mismo codigo, asi que la caja no puede prometer tarjetas
// que la apertura despues no tiene (que es de donde salia el toque que no abria nada).
// 1495: la tarjeta sin foto de perfil no se muestra (el server ya las saca; esto es la red de abajo)
// 2140: en una lista entera lo votado ANTES vuelve a la fila (es miembro de la lista hoy); lo unico que no
// vuelve es lo que un voto de esta carga saco de la lista
function tjFilaFiltrada(e, filtro){
  if(!e || !e.candidatas) return [];
  var prev = sel.filtro, cs;
  sel.filtro = filtro || null;   // `tjEnFiltro`, `salioSet`, `cacheTraer` y `tjOrdenSuper` leen el filtro de `sel`
  try{
    var circ = tjEsCircular(e, sel.filtro);
    var v = e.continua && !circ ? filaVotadas(e.coleccion) : {};   // 1567: lo votado aca que el server no saco
    var fuera = salioSet(e.coleccion, sel.filtro);
    var sirve = function(c){ return !v[c.id] && !fuera[c.id] && tjSirve(c) && tjEnFiltro(c); };
    // 2137 correccion 11:55: primero lo que ya estaba bajado de ESA lista (en su orden), despues lo que trae el server
    cs = (e.continua ? cacheTraer(e.coleccion, sel.filtro) : []).filter(sirve);
    var ya = {};
    cs.forEach(function(c){ ya[c.id] = true; });
    if(!cs.length || !tjEsSuper() || String(e.lista || "") === String(sel.filtro)){
      e.candidatas.forEach(function(c){ if(!ya[c.id] && sirve(c)){ ya[c.id] = true; cs.push(c); } });
    }
    cs = tjOrdenSuper(cs);
  } finally { sel.filtro = prev; }
  return cs;
}
function tjAbrir(e){
  lisXVer(true);   // {home} paso 5: el votador siempre tiene su `✕` (2002 {back}: cierra sin enviar)
  var circ = tjEsCircular(e, sel.filtro);
  e = Object.assign({}, e, {candidatas: tjFilaFiltrada(e, sel.filtro)});
  if(circ) e.circular = true;
  // 2174 {cuentas} paso 1: si lo que se abre trae el pie de OTRA lista (o el del proceso entero, que es lo que
  // deja el poll en `sel.abiertas`), se usa el que esa lista ya mostro. asi `super candidatas` abre siempre con
  // sus cuatro grandes, tambien cuando la fila salio de la cache y todavia no volvio ningun pedido con `?lista=`.
  if(sel.filtro && String(e.lista || "") !== String(sel.filtro)){
    var pi = pieTraer(e.coleccion, sel.filtro);
    if(pi){ e.botones = pi.botones; e.extras = pi.extras; e.mover = pi.mover; e.lista = sel.filtro; }
    else { delete e.botones; delete e.extras; delete e.mover; }
  }
  if(!e.candidatas.length) return false;
  if(sel.actual && sel.actual.continua) tjSubirLocales(sel.actual);
  if(e.continua) e.mas = typeof e.pendientes === "number" && e.pendientes > e.candidatas.length;
  sel.tjUlt = 0; sel.tjAtrasUlt = 0;   // 1567: el freno del doble toque es de esta apertura (si no, se come el primer toque de la siguiente)
  sel.actual = e; sel.tj = 0; sel.tjVotos = 0; sel.tjFallidas = []; sel.esperaDesde = 0;   // 1524: decisiones reales de esta apertura (caso 40: y el reloj de espera)
  // 2002 {back}: cada apertura del modal es una SESION con su id. va en cada voto que sube, y es lo que la `✕`
  // manda al server para deshacer exactamente los de ESTA apertura (ni los de una anterior ni los de otra coleccion)
  sel.sesion = lidNuevo(); sel.sesionVotos = [];
  delete tjVotandoYa[e.coleccion];   // {home} paso 3: cada apertura vuelve a tener su primer voto
  selModoLista(false);
  // 2095 paso 5: con filtro, arriba va el nombre de la LISTA que se esta votando (es lo que facundo toco), no el
  // del proceso, que puede juntar tres listas
  $("seltitulo").textContent = sel.filtroTitulo || e.titulo || e.coleccion;
  $("seltxt").value = ""; $("selestado").textContent = "";
  tjPintar();
  cacheGuardar(e);
  vistaPoner("tinder");   // 1875: el votador es una vista entera, no un modal encima del chat
  capaMostrar("selmodal");
  return true;
}
// 2078 {home}: arrancar la fila por la persona que facundo toco en la lista. la fila NO se recorta: rota (lo que
// estaba antes queda al final), asi el resto de la lista sigue estando y `filaSumar` (1836) sigue sumando al final.
// devuelve false si esa persona no esta en la fila cargada: ahi el toque abre su cartita en vez del votador.
function tjIr(id){
  var e = sel.actual;
  if(!id) return true;
  if(!e || !e.candidatas || !e.candidatas.length) return false;
  var i = -1;
  e.candidatas.forEach(function(c, k){ if(i < 0 && String(c.id) === String(id)) i = k; });
  if(i < 0) return false;
  if(i > 0) e.candidatas = e.candidatas.slice(i).concat(e.candidatas.slice(0, i));
  sel.tj = 0; sel.tjVotos = 0; sel.tjFallidas = [];
  tjPintar();
  return true;
}
function tjActual(){
  var e = sel.actual;
  return e && e.candidatas && sel.tj < e.candidatas.length ? e.candidatas[sel.tj] : null;
}
// 1874: la vista entera la pone `selModoLista` (modo tarjetas); lo que cambia es la clase del modal
function tjPantalla(){ return $("selmodal").classList.contains("pantalla"); }
// 2405 {tarjeta} paso 1 (facundo, 2026-09-28: "la tarjeta para votar tiene que ser full screen, es decir arriba a
// la derecha la X y a la izq la flecha. no tengo que poder ir al menu desde la tarjeta, primero la X para ir al
// home del instatinder y ahi si"): con una tarjeta A LA VISTA la barra de iconos del board (hamburguesa, campana,
// chat, grilla) se esconde por css (`body.tjfull`), asi que arriba quedan SOLO los dos controles de la cabecera
// del votador: el `←` a la izquierda y la `✕` a la derecha. es la tarjeta y nada mas: en la home del instatinder,
// en la grilla de una lista y cuando la fila se quedo sin tarjetas la barra vuelve sola. no es una vista nueva ni
// una capa nueva: solo una clase en el `body`, asi que `esc`, la pila de capas y el back siguen igual.
function tjFull(){
  // "hay una tarjeta a la vista" es lo MISMO que mira el teclado (`tjTecla`): la vista, el modal abierto a
  // pantalla completa, la fila de votos pintada y una candidata bajo el cursor. la home del instatinder y la
  // grilla de una lista comparten el modal y la clase `pantalla`, asi que mirar solo `sel.actual` las daba por
  // tarjeta y les escondia la barra.
  var t = $("seltarjeta");
  var on = !!(vistaEs("tinder") && sel.actual && tjActual() && tjPantalla()
              && !$("selmodal").classList.contains("oculta")
              && !$("selacciones").classList.contains("oculta")
              && t && !t.classList.contains("oculta"));
  document.body.classList.toggle("tjfull", on);
  return on;
}
// 1524 (2026-09-15 16:20): en el iphone no bajo ninguna y el `catch` avanzaba en cadena hasta mandar `fin`. ahora
// se reintenta (probando la lan de nuevo) y si igual no baja la tarjeta SE SACA de la tanda, sin votar (eso solo lo
// hace la foto PRINCIPAL: 1580 {fotoancha}, una foto de mas abajo del carrusel que no baja no saca a nadie).
// 2174 {cuentas} paso 2: la foto de una tarjeta que se abrio sin ella. una sola vez por persona y por carga
// (`tjFotoPedida`), y lo que contesta el server se guarda para pintarlo (`tjFotoMotivo`): o la foto entra en la
// tarjeta y se repinta, o queda el motivo en castellano (la lectura frenada, la cuenta sin foto de perfil).
var tjFotoPedida = {}, tjFotoMotivo = {};
function tjPedirFoto(c, esHD){
  if(!c || !c.id) return false;
  var k = c.id + (esHD ? ":hd" : "");
  if(tjFotoPedida[k]) return false;
  tjFotoPedida[k] = true;
  votLan().then(function(base){
    if(!base) throw new Error("sin lan");
    var q = esHD ? "?hd=1" : "";
    var fotoId = String(c.id || "").replace(/^@+/, "") || String(c.cuenta || "").replace(/^@+/, "");
    return lanFetch(base + "/ig/foto/" + encodeURIComponent(fotoId) + q, {method: "GET", cache: "no-store",
      headers: {"authorization": "Bearer " + ctx.token}})
      .then(function(r){ if(!r || !r.ok) throw new Error("http " + (r && r.status)); return r.json(); });
  }).then(function(j){
    if(!j) return;
    if(j.ok && j.ruta){
      var rutaLimpia = j.ruta.split("?")[0];
      c.foto_pendiente = false; c.sin_foto = false;
      delete tjFotoMotivo[c.id]; delete c.foto_vencida;   // caso #29: la fresca reemplaza a la vencida
      if(esHD && j.de === "disco_hd" && ((tjBuffer[rutaLimpia] && tjBuffer[rutaLimpia].listo) || imgUrls[rutaLimpia])){
        return;
      }
      var r = (esHD && j.de === "disco_hd") ? rutaLimpia : (rutaLimpia + "?t=" + Date.now());
      if(r !== rutaLimpia){
        delete imgUrls[j.ruta];
        delete imgUrls[rutaLimpia];
      }
      if(esHD){
        // 3598 {precargar-servidor}: swap progresivo sin parpadeo.
        // Carga la HD en un objeto en memoria y recién cuando está lista reemplaza
        // el src sobre el mismo elemento, sin recrear el nodo ni alterar el contenedor.
        bajarImagen(r).then(function(u){
          var imMem = new Image();
          var aplicar = function(){
            imgUrls[rutaLimpia] = imgUrls[r] = u;
            tjBuffer[rutaLimpia] = tjBuffer[r] = {url: u, img: imMem, listo: true};
            c.fotos = [r].concat((c.fotos || []).filter(function(x){
              var xl = (x || "").split("?")[0];
              return xl !== rutaLimpia && x !== j.ruta && x !== r && !/^https?:/i.test(x);
            }));
            var a = tjActual();
            if(a && String(a.id) === String(c.id)){
              var t = $("seltarjeta");
              var fs = t && t.querySelector(".tjfotos");
              var pp = fs && fs.querySelector(".tjppal");
              var img = pp && pp.querySelector("img");
              if(img){
                img.src = u;
                pp.__url = u;
                pp.__foto = r;
              } else {
                tjPintar();
              }
            }
          };
          imMem.onload = aplicar;
          imMem.onerror = function(){
            var a = tjActual();
            if(a && String(a.id) === String(c.id)) tjPintar();
          };
          imMem.src = u;
          if(imMem.complete && imMem.naturalWidth > 0) aplicar();
        }).catch(function(){
          var a = tjActual();
          if(a && String(a.id) === String(c.id)) tjPintar();
        });
      } else {
        c.fotos = [r].concat((c.fotos || []).filter(function(x){
          var xl = (x || "").split("?")[0];
          return xl !== rutaLimpia && x !== j.ruta && x !== r && !/^https?:/i.test(x);
        }));
        bajarImagen(r).then(function(u){ var im = new Image(); im.src = u; }).catch(function(){});
        var a = tjActual();
        if(a && String(a.id) === String(c.id)) tjPintar();
      }
    } else {
      // 2249 {foto}: el server ya contesto que no la tiene: deja de decir "bajando" para siempre y pasa al cuadro
      // con el arroba, que es lo que deja votar la tarjeta igual
      if(j.motivo) tjFotoMotivo[c.id] = j.motivo;
      if(!c.fotos || !c.fotos.length){
        c.foto_pendiente = false; c.sin_foto = true;
      }
      var a = tjActual();
      if(a && String(a.id) === String(c.id)) tjPintar();
    }
  }).catch(function(){
    // sin lan no se puede PEDIR, pero la cola del server la puede estar bajando igual: el cartel no cambia
    delete tjFotoPedida[k];
    // caso #29: salvo que el pedido haya salido de una url vencida: ahi nadie la esta bajando por atras, y la
    // tarjeta pasa al @arroba (se vota igual) en vez de quedarse en `bajando la foto…` para siempre
    if(c.foto_vencida){
      tjFotoPedida[k] = true;   // no se vuelve a pedir en esta carga
      c.foto_pendiente = false; c.sin_foto = true;
      var a = tjActual();
      if(a && String(a.id) === String(c.id)) tjPintar();
    }
  });
  return true;
}
function tjBajarFoto(id, foto, pp, principal, alFallar){
  var intento = 0;
  // caso #29 {carruselroto} (2026-10-11): una url `https:` (la firma temporal de la cdn de instagram) `bajarImagen`
  // la devuelve tal cual, sin bajar nada: si la firma vencio el que falla es el `<img>` y hasta hoy nadie lo
  // escuchaba. el cuadro quedaba con `.confoto` (la inicial escondida), una imagen rota de alto cero y vivo
  // adentro del carrusel: contaba en `foto k de N` y seguia capturando el swipe. ahora el `error` del `<img>` es
  // una bajada fallida mas; una https rota es firma vencida (reintentar la misma url no la revive) y `alFallar`
  // (que pone `tjPintar`) saca ESE cuadro del carrusel en vez de dejarlo muerto.
  var vencida = /^https?:/i.test(foto);
  // 1729 {votador}: la bajada es de ESTA apertura. mirar solo el id no alcanza: entrar al votador por el chip de
  // una persona, salir y volver a entrar reabre a la MISMA, y el reintento de la apertura anterior la sacaba de la
  // fila nueva (`tjSacar`) como si su foto no hubiera bajado nunca. `sel.sesion` (2002) cambia en cada apertura.
  var ses = sel.sesion;
  function viva(){ return sel.sesion === ses && tjActual() && tjActual().id === id; }
  function bajar(){
    bajarImagen(foto).then(function(url){
      if(!viva()) return;
      var im = document.createElement("img"); im.alt = "";
      // 1772: la foto entra en el contenedor que ya mide lo final (css): nada de cambiar el tamaño en `onload`,
      // que era lo que hacia saltar la tarjeta de chica a grande (1642/1677 quedan atras)
      // caso #29: la imagen que el browser no puede mostrar (firma vencida, 403/404 de la cdn, blob corrupto) se
      // saca del cuadro y el placeholder con la inicial vuelve mientras se decide (`fallo`); el `__url` del visor
      // recien cuando la foto cargo de verdad, asi la privada no agranda una imagen rota
      im.addEventListener("load", function(){
        pp.__url = url;
        pp.__foto = foto;
        pp.classList.add("confoto");
        var viejo = pp.querySelector("img");
        if(viejo && viejo !== im && viejo.parentNode === pp){
          viejo.src = url;
        } else if(!viejo || viejo === im){
          if(im.parentNode !== pp) pp.appendChild(im);
        }
      });
      im.addEventListener("error", function(){
        if(im.parentNode === pp) pp.removeChild(im);
        if(!pp.querySelector("img")) pp.classList.remove("confoto");
        pp.__url = null;
        if(!viva()) return;
        fallo(vencida);
      });
      im.src = url;
      // 3566 {sinparpadeo}: si todavia no hay imagen cargada, agregamos im;
      // si ya hay una visible, se mantiene en pantalla hasta que la nueva termine de cargar
      var viejo = pp.querySelector("img");
      if(!viejo){
        pp.appendChild(im);
        pp.classList.add("confoto");   // 1580: la foto tapa la inicial del placeholder
      }
    }).catch(function(){
      if(!viva()) return;
      fallo(false);
    });
  }
  function fallo(sinReintento){
    // 2249 {foto} (facundo, 2026-09-28): la foto que no baja ya NO saca la tarjeta de la fila (1524). se queda,
    // con el arroba grande y el renglon `sin foto de perfil`, y se vota como cualquier otra: una tanda no se
    // puede trabar para siempre por una foto que instagram no da (las 8 de `etiquetar género`).
    // caso #29: con `alFallar` el cuadro se saca del carrusel (y recien sin ningun cuadro vivo cae a `tjSinFoto`,
    // que si la url estaba vencida le pide al server una fresca); sin callback, lo de siempre
    if(sinReintento || intento >= TJ_REINTENTOS.length){
      if(alFallar) return alFallar(pp, foto, sinReintento);
      return principal ? tjSinFoto(id, sinReintento) : null;
    }
    setTimeout(function(){
      (lan.base ? Promise.resolve() : probarLan()).then(bajar, bajar);
    }, TJ_REINTENTOS[intento++]);
  }
  bajar();
}
// 2170 {foto-2} paso 1: el renglon chico de arriba de las tarjetas. solo aparece cuando la lista que se esta
// votando se calcula con una foto de seguidos vieja (`foto.vieja` de su fila en la home) y el texto es el que
// redacta el server (`aviso.motivo`, con la fecha y hora de la foto en 12 h). ningun otro aviso se pinta aca: los
// demas motivos son de una lista VACIA y esos se leen en su vista (`lisUnaPintar`).
function tjNota(){
  var n = $("selnota"), cl = sel.filtro, txt = "";
  if(cl){
    var d = lisCacheLeer();
    var f = (((movVista(d) || {}).listas) || []).filter(function(x){ return x.clave === cl; })[0];
    if(f && f.foto && f.foto.vieja && f.aviso && f.aviso.motivo) txt = f.aviso.motivo;
  }
  n.textContent = txt;
  n.classList.toggle("oculta", !txt);
}
function tjPintar(){
  var e = sel.actual, c = tjActual(), t = $("seltarjeta");
  // 3566 {sinparpadeo}: si la cuenta no cambio en la misma sesion y coleccion, reutilizar el contenedor e imagen existente
  var mismoCandidato = c && e && sel.sesion &&
                       t.getAttribute("data-candidata") === String(c.id) &&
                       t.getAttribute("data-coleccion") === String(e.coleccion || "") &&
                       t.getAttribute("data-sesion") === String(sel.sesion);
  var fsViejo = mismoCandidato ? t.querySelector(".tjfotos") : null;
  if(!mismoCandidato){
    t.textContent = "";
  } else {
    var viejoInfo = t.querySelector(".tjinfo");
    if(viejoInfo && viejoInfo.parentNode === t) t.removeChild(viejoInfo);
    var viejoFnum = t.querySelector(".tjfnum");
    if(viejoFnum && viejoFnum.parentNode === t) t.removeChild(viejoFnum);
  }
  $("seltxt").classList.add("oculta"); $("seltxt").value = "";
  tjContar();
  // 1657: la fila de abajo son SOLO los tres votos (`✕` `-_-` `🔥`) y se ve con tarjeta a la vista. el back (`←`)
  // vive arriba a la izquierda: siempre visible en tarjetas, apagado en gris cuando no hay nada que deshacer.
  // 2078 {home} paso 4: el back grande vuelve a la tarjeta anterior (2002) y, cuando no queda ninguna por deshacer,
  // a la LISTA de la que salio el votador. solo queda gris si el votador no salio de una lista (el push, un icono)
  var atras = tjHist(e).length > 0 || !!lis.origen || (sel.tjEnviados || []).some(function(x){ return x.col === e.coleccion && x.ses === (sel.sesion || ""); }), bk = $("selback");
  tjBotones(e);   // 1801: los botones son los del proceso de esta coleccion
  tjExtras(e);    // 2247: y los chicos de arriba, los de ESTA lista
  $("selacciones").classList.toggle("oculta", !c);
  $("selextras").classList.toggle("oculta", !c || !tjExtrasSpec(e).length);
  $("selficha").classList.toggle("oculta", !c);   // 2051 paso 4 + 2120 {persona}: la ficha entera (el css la muestra solo en el celu)
  // 2405 {tarjeta} paso 1: con tarjeta a la vista, la barra de iconos del board se va. 3056: DESPUES de destapar
  // `#selacciones`, que `tjFull()` pide visible: llamado antes, la primera tarjeta dejaba la barra a la vista
  tjFull();
  tjNota();   // 2170 {foto-2} paso 1: el renglon chico de la foto vieja, arriba de las tarjetas
  gracPintar();   // {gracia}: el `deshacer` con su contador vive mientras la ventana corre
  [].forEach.call(document.querySelectorAll("#selacciones .tjbtn"), function(b){
    b.style.visibility = c ? "" : "hidden";
  });
  // 2137 {votolocal}: el pie dice cuantos votos hay esperando el `enviar` (nada sale hasta tocarlo)
  var nv = tjHist(e).length;
  // 2405 {tarjeta} pasos 3 y 6: en ingles, y el `send` ya no comparte renglon con el `ignore @...`: el pie es
  // un boton solo, ancho, abajo de todo (el css), con el aviso del voto arriba
  $("selcerrar").textContent = (tjIng(e) ? "send" : "enviar") + (nv ? " (" + nv + ")" : "");
  $("selcerrar").style.display = (e.continua && tjPantalla()) ? "none" : "";   // {enviar}: el votador continuo no tiene `enviar`
  bk.classList.remove("oculta");   // en tarjetas el back se ve siempre; `selModoLista` lo esconde en la lista
  bk.classList.toggle("apagado", !atras);
  if(c) tjFocoAsegurar();   // caso 24: con tarjeta a la vista el teclado siempre tiene un dueño visible
  bk.disabled = !atras;
  // 2140 {listaentera}: la fila de una lista es CIRCULAR: si se acabo la vuelta y sigue habiendo gente en la lista,
  // vuelve a empezar en vez de quedarse sin tarjetas (una lista mas chica que el lote da la vuelta sola)
  if(!c && e && e.circular && sel.tj > 0 && (e.candidatas || []).length){
    sel.tj = 0;
    return tjPintar();
  }
  if(!c && e && e.continua){   // 1567: la fila no termina: espera a que entren mas
    // 1794 (voto continuo): al votar la ultima de la vista el modal NO se cierra: si el server ya dijo `agotada` (no
    // queda ninguna candidata) muestra el cierre con el resumen de la sesion; si no, espera el lote siguiente y lo
    // pide por lan cada `SEL_PEDIR_MS` (sin lan lo trae `widgets.json`). el back `←` sigue vivo: vuelve a la anterior.
    t.removeAttribute("data-candidata");
    t.removeAttribute("data-coleccion");
    t.removeAttribute("data-sesion");
    var w = document.createElement("div"); w.className = "tjdet " + (e.agotada ? "tjcierre" : "tjespera");
    // caso 40: el renglon dice POR QUE no hay tarjeta (el motivo del server, la lan, el server que no contesta),
    // nunca solo "no hay más por ahora"; `selEsperar` lo va refrescando con cada pedido
    if(e.agotada) sel.esperaDesde = 0;
    else if(!sel.esperaDesde) sel.esperaDesde = Date.now();
    w.textContent = tjEsperaTexto(e);
    t.appendChild(w);
    if(!e.agotada){ tjEsperaRefrescar(e); selEsperar(e.coleccion); }
    return;
  }
  if(!c){ tjFin(); return; }
  t.setAttribute("data-candidata", c.id);   // 1495: la tarjeta a la vista, la que firma el voto
  if(e && e.coleccion) t.setAttribute("data-coleccion", e.coleccion);
  if(sel.sesion) t.setAttribute("data-sesion", sel.sesion);
  // 1495: la foto de perfil arriba y grande. si no baja, la tarjeta no se muestra: se salta sin votar
  var fs = fsViejo;
  // 1791 (facundo, 2026-09-16): en la pwa del ipad `window.open` abria safari aparte y facundo tenia que cerrarlo a mano
  // para volver al board; un `<a target="_blank">` de verdad (el mismo envoltorio que el `@cuenta`) abre el in-app
  // browser y al volver cae directo en el board. la privada sigue siendo un `div`: su foto va al visor, no al perfil
  var ppUrl = c.privada ? "" : (c.link && /^https:\/\//.test(c.link) ? c.link : (c.cuenta ? "https://instagram.com/" + c.cuenta : ""));
  // 1580 {fotoancha}: si la candidata trae varias fotos se caminan de a UNA a ancho completo (swipe horizontal con
  // snap), nunca la tira chica de miniaturas. sin ninguna foto igual se pinta el cuadro, con la inicial adentro:
  // asi la tarjeta no queda con un hueco negro del alto de la foto (facundo, 2026-09-20, por captura)
  // {fotoancha2} (facundo, 2026-09-21): la que NO TRAE NINGUNA foto (el caso de `@_solabdala`) no pinta el cuadro:
  // la tarjeta arranca directo con el nombre y los datos, sin un bloque vacio del alto de una foto. el placeholder
  // con la inicial de la 1580 se queda para la foto que existe y todavia no bajo (o que no baja), que es otra cosa.
  // 2277 {foto}: la que esta ESPERANDO la foto (`foto_pendiente`) si pinta el cuadro, con la inicial adentro: es
  // exactamente el caso de la 1580 (la foto existe y todavia no bajo), no el de `@_solabdala` (no tiene ninguna)
  // 2249 {foto} (facundo, 2026-09-28: "le bajo la foto a esas 8 y si instagram no la da, la tarjeta sale igual
  // con el arroba grande y un aviso de que no hay foto, asi podes votarlas"): la que NO tiene foto y no espera
  // ninguna (`sin_foto`) tambien pinta el cuadro, pero con el @arroba adentro en vez de la inicial. es lo unico
  // que se puede mirar de esa persona, y sin el cuadro la tarjeta quedaba sin nada donde va la foto.
  var fotos = (c.fotos || []).filter(Boolean);
  var cuadros = fotos.length ? fotos : ((c.foto_pendiente || c.sin_foto) ? [""] : []);
  var pp = null, fn = null, fnPintar = null;
  // caso #29 {carruselroto}: la foto que no se puede mostrar (firma de la cdn vencida, bajada que no sale ni
  // reintentando) SACA su cuadro del carrusel: las que quedan se siguen caminando de a una, el `foto k de N` cuenta
  // las vivas, y con una sola (o ninguna) la clase `tjcarr` se va, asi el swipe de la tarjeta vuelve a ser de la
  // fila. la url rota tambien se va de `c.fotos`: un repintado o la precarga no la vuelven a pedir. recien cuando
  // no queda NINGUN cuadro vivo la tarjeta pasa por `tjSinFoto`, que con una url vencida pide una fresca al server.
  function cuadroRoto(x, foto, vencida){
    if(x.parentNode === fs) fs.removeChild(x);
    c.fotos = (c.fotos || []).filter(function(f){ return f !== foto; });
    var vivos = fs.querySelectorAll(".tjppal").length;
    if(vivos <= 1){
      fs.classList.remove("tjcarr");
      if(fn && fn.parentNode) fn.parentNode.removeChild(fn);
      fn = null;
    } else if(fnPintar) fnPintar();
    if(!vivos) tjSinFoto(c.id, vencida);
  }
  var reusarFoto = fs && fotos.length > 0 && !c.sin_foto && fs.querySelector(".tjppal");
  if(reusarFoto){
    pp = fs.querySelector(".tjppal");
    if(pp){
      var fotoNueva = cuadros[0] || "";
      if(fotoNueva && pp.__foto !== fotoNueva){
        pp.__foto = fotoNueva;
        var bufNueva = tjBuffer[fotoNueva];
        var cachedNueva = (bufNueva && bufNueva.listo) ? bufNueva.url : (imgUrls[fotoNueva] || imgUrls[srcBuzon(fotoNueva)] || (/^(https?:|data:)/i.test(fotoNueva) ? fotoNueva : null));
        var imExistente = pp.querySelector("img");
        if(cachedNueva){
          if(imExistente){
            imExistente.src = cachedNueva;
          } else {
            var nImg = document.createElement("img");
            nImg.alt = "";
            nImg.src = cachedNueva;
            pp.appendChild(nImg);
            pp.classList.add("confoto");
          }
          pp.__url = cachedNueva;
        } else {
          tjBajarFoto(c.id, fotoNueva, pp, true, cuadroRoto);
        }
      }
    }
  } else {
    if(fs && fs.parentNode === t) t.removeChild(fs);
    fs = document.createElement("div"); fs.className = "tjfotos";
    if(cuadros.length > 1) fs.classList.add("tjcarr");
    cuadros.forEach(function(foto, i){
      var x = document.createElement(ppUrl ? "a" : "div"); x.className = "tjppal";
      if(ppUrl){ x.href = ppUrl; x.target = "_blank"; x.rel = "noopener"; }
      // 1772: el alto sale del css (cuadrado); si la candidata trae `ratio` (ancho/alto) el placeholder ya nace con ese.
      // 1874: en la vista entera el cuadro lo mide la grilla y la foto entra con `contain`, asi que no lleva `ratio`
      // 1580 {fotoancha}: en el celu el cuadro es 4:5 fijo a ancho completo (css), tampoco lleva `ratio`
      if(!tjPantalla() && typeof c.ratio === "number" && c.ratio > 0.2 && c.ratio < 5) x.style.paddingBottom = (100 / c.ratio).toFixed(2) + "%";
      var ini = document.createElement("span"); ini.className = "tjini";
      var letra = document.createElement("span"); letra.className = "tjinil";
      letra.textContent = (String(c.titulo || c.cuenta || "?").trim().charAt(0) || "?").toUpperCase();
      // 2249 {foto}: sin foto (y sin ninguna en camino) el cuadro lleva el @arroba grande y centrado, no la inicial
      if(c.sin_foto && !foto && c.cuenta){ letra.className = "tjinil tjinia"; letra.textContent = "@" + c.cuenta; }
      ini.appendChild(letra); x.appendChild(ini);
      // 1665 (facundo): tocar la foto. cuenta publica -> el perfil de instagram en otra pestaña; privada (donde el perfil
      // no muestra nada) -> la foto a pantalla completa en el visor, que ya cierra con esc, la ✕ y el fondo
      x.setAttribute("role", "button");
      x.setAttribute("aria-label", c.privada ? "agrandar la foto" : "abrir el perfil");
      x.addEventListener("click", function(ev){
        ev.stopPropagation();   // tocar la foto nunca vota ni avanza la tarjeta
        if(ppUrl) return;       // 1791: el `<a>` navega solo (in-app browser), nada de `window.open`
        if(x.__url) verImagen(x.__url, c.titulo || c.cuenta || "");
      });
      fs.appendChild(x);
      if(foto){
        x.__foto = foto;
        var buf = tjBuffer[foto];
        var cachedUrl = (buf && buf.listo) ? buf.url : (imgUrls[foto] || imgUrls[srcBuzon(foto)] || (/^(https?:|data:)/i.test(foto) ? foto : null));
        if(cachedUrl){
          var im = document.createElement("img"); im.alt = "";
          im.src = cachedUrl;
          x.__url = cachedUrl;
          im.addEventListener("error", function(){
            if(im.parentNode === x) x.removeChild(im);
            x.classList.remove("confoto"); x.__url = null;
            cuadroRoto(x, foto, /^https?:/i.test(foto));
          });
          x.appendChild(im);
          x.classList.add("confoto");
        } else {
          tjBajarFoto(c.id, foto, x, i === 0, cuadroRoto);   // caso #29: el cuadro roto se saca, no se deja muerto
        }
      }
      if(!i) pp = x;
    });
    if(cuadros.length) t.appendChild(fs);   // {fotoancha2}: sin foto (y sin foto en camino) no hay bloque (ni hueco)
  }
  // 1874: todo lo que no es la foto vive en UN bloque (`.tjinfo`): abajo de la foto en mobile, al lado en wide
  var info = document.createElement("div"); info.className = "tjinfo"; t.appendChild(info);
  if(fotos.length > 1){   // 1580: en que foto va, en el bloque de datos (la foto no lleva nada encima)
    fn = document.createElement("div"); fn.className = "tjfnum";
    fnPintar = function(){
      // caso #29: cuenta los cuadros VIVOS del carrusel, no las fotos con las que nacio la tarjeta
      var an = fs.clientWidth || 1, n = fs.querySelectorAll(".tjppal").length || 1;
      var k = Math.min(n, Math.round(fs.scrollLeft / an) + 1);
      if(fn) fn.textContent = (tjIng(e) ? "photo " + k + " of " : "foto " + k + " de ") + n;
    };
    fnPintar(); fs.addEventListener("scroll", fnPintar, {passive: true});
    info.appendChild(fn);
  }
  // 2277 {foto}: la que entro a la fila sin foto bajada lo DICE en la tarjeta, arriba de todo: sin esto la tarjeta
  // se ve igual a una cuenta que no tiene foto de perfil y no se entiende por que falta. la lectura que la trae ya
  // esta al frente de la cola (`ig_embudo.alimentar`): el cartel se va solo en cuanto la foto llega
  if(c.sin_foto){
    // 2249 {foto}: el renglon chico que dice por que el cuadro tiene el arroba y no una cara. con lo que haya
    // contestado el server (`/ig/foto/<pk>`: la lectura frenada, la cuenta sin foto de perfil) atras.
    var sf = document.createElement("div"); sf.className = "tjfotopend tjsinfoto";
    sf.textContent = (tjIng(e) ? "no profile photo" : "sin foto de perfil") + (tjFotoMotivo[c.id] ? " · " + tjFotoMotivo[c.id] : "");
    info.appendChild(sf);
  } else if(c.foto_pendiente){
    var fp = document.createElement("div"); fp.className = "tjfotopend";
    // 2174 {cuentas} paso 2 (facundo, 2026-09-27: "no entiendo como no puedas capturarla [...] en el momento que
    // abro la tarjeta"): la tarjeta sin foto la PIDE ahora mismo (`GET /ig/foto/<pk>`, el server la baja del cdn
    // con la url guardada y solo le lee el perfil si hace falta y la lectura no esta frenada). mientras tanto
    // dice que la esta pidiendo, y lo que vuelve manda: con la foto se repinta, y si instagram freno las lecturas
    // el cartel lo DICE con la hora en vez de prometer una bajada que no esta pasando.
    fp.textContent = tjFotoMotivo[c.id] || (tjIng(e) ? "loading photo…" : "bajando la foto…");
    info.appendChild(fp);
    tjPedirFoto(c);
  }
  tjPrecargar(e, sel.tj);   // 1772: las dos tarjetas siguientes bajan mientras vota esta
  var nom = document.createElement("div"); nom.className = "tjnom"; nom.textContent = c.titulo || c.id;
  if(c.cuenta){   // 1515: el @cuenta es link al perfil (solo https), abre aparte y no vota ni avanza la tarjeta
    var lk = c.link && /^https:\/\//.test(c.link), k = document.createElement(lk ? "a" : "span");
    k.className = "tjcta"; k.textContent = "@" + c.cuenta;
    if(lk){ k.href = c.link; k.target = "_blank"; k.rel = "noopener"; k.addEventListener("click", function(ev){ ev.stopPropagation(); }); }
    nom.appendChild(k);
  }
  info.appendChild(nom);
  var est = document.createElement("div"); est.className = "tjestado";
  // 1677: el chip `pública` se comporta como el `@cuenta`: link al perfil (solo https), abre aparte y no vota ni
  // avanza la tarjeta; `privada` (y las etiquetas) siguen siendo texto
  function chip(txt, cls, href){
    var lk = href && /^https:\/\//.test(href), x = document.createElement(lk ? "a" : "span");
    x.className = "tjchip " + (cls || ""); x.textContent = txt;
    if(lk){ x.href = href; x.target = "_blank"; x.rel = "noopener"; x.addEventListener("click", function(ev){ ev.stopPropagation(); }); }
    est.appendChild(x); return x;
  }
  // 2405 {tarjeta} pasos 2 y 3: los mismos chips que la ficha (`tjChipsSpec`), en ingles y sin el `not connected`
  // de `super candidatas`. el vinculo pasa a ser un chip mas: antes era texto suelto al lado
  tjChipsSpec(c, e).forEach(function(b){ chip(b.texto, b.cls, b.href || ""); });
  info.appendChild(est);
  // 1642: lo que el embudo ya sabe (seguidores, en comun, reacciones), la bio y el motivo; la linea igual al nombre no va
  if((c.datos || []).length){
    var ds = document.createElement("div"); ds.className = "tjdatos";
    c.datos.forEach(function(s){ var y = document.createElement("span"); y.textContent = s; ds.appendChild(y); });
    info.appendChild(ds);
  }
  function renglon(txt, cls){ var x = document.createElement("div"); x.className = cls; x.textContent = txt; info.appendChild(x); }
  var mismo = function(s){ return String(s || "").trim().toLowerCase(); };
  if(c.detalle && mismo(c.detalle) !== mismo(c.titulo) && mismo(c.detalle) !== mismo(c.cuenta)) renglon(c.detalle, "tjdet");
  // 1665: la bio tiene su renglon siempre, vacio mientras no haya dato (lo llena la lectura de perfiles); `following`
  // entra solo en `datos` cuando existe
  var bio = document.createElement("div"); bio.className = "tjbio"; bio.textContent = c.bio || ""; info.appendChild(bio);
  // 2405 {tarjeta} paso 4 (facundo, 2026-09-28: "no pongas puntaje ni número, no me importa a mi. eso es para vos,
  // vos mostrame info de la persona"): el renglon `puntaje 58.1 de 100 · #89` y el de sub-puntajes se fueron de la
  // tarjeta, y NO se reemplazan por nada (facundo, opcion B: "el puntaje simplemente se va y no lo reemplazo con
  // nada: la tarjeta queda más corta y la foto más grande"). el `sup` sigue viajando en la tarjeta y el ranking
  // sigue ordenando la fila del lado del server: lo unico que cambia es que facundo no lo ve.
  if(c.motivo) renglon(c.motivo, "tjmot");
  if(c.desde) renglon((tjIng(e) ? "since " : "desde ") + c.desde + (c.lista ? " · " + c.lista : ""), "tjdesde");
  if((c.historial || []).length){   // 1665: de donde salio, cada voto y cada mudanza, lo mas nuevo abajo
    var hs = document.createElement("div"); hs.className = "tjhist";
    c.historial.forEach(function(x){ var y = document.createElement("div"); y.textContent = x; hs.appendChild(y); });
    info.appendChild(hs);
  }
  tjFicha(e, c);   // 2051 paso 4 + 2120 {persona}: y su espejo entero, el que queda a la vista arriba de los votos en el celu
  if(!mismoCandidato){ t.scrollTop = 0; info.scrollTop = 0; }
  tjPedirMas(e);   // 2137 paso 4: quedan pocas adelante -> se pide el lote siguiente (GET), y entra al final
}
// 2137 {votolocal} paso 4: la paginacion la dispara el AVANCE EN LA FILA (la posicion del indice, la mueva un voto,
// el dedo (2113) o las flechas (2079)), nunca un voto: es un `GET` que pide el lote y lo apendea (`filaSumar`), y
// nunca un POST que escriba nada. sin lan no se pide: ahi la fila la suma `widgets.json`.
var tjPedirUlt = {};
// {home} paso 3 (facundo, 2026-09-22: "no importa si no toco en `votar` cuando ya vote 5 veces, es porque estoy
// votando: ahi ya ponete a cargar la lista"): `forzar` saltea el umbral (no el anti-rebote de `SEL_PEDIR_MS`). lo
// manda el PRIMER voto de la tirada: desde ese momento el server ya esta armando lo que sigue, no cuando faltan 30.
function tjPedirMas(e, forzar){
  if(!e || !e.continua || !lan.base || e.agotada) return false;
  if(!sel.tj && !sel.tjVotos && !forzar) return false;   // recien abierta: la fila es la que acaba de pedir `tjAbrir`, no se pide dos veces
  // 2137 correccion 11:55 (facundo): el umbral lo pone el, en `personal/ig-cola.json` (`votador.umbral`, 30 hoy),
  // y viaja en la fila; el lote (`votador.lote`, 100) lo arma el server. nada de numeros fijos en el html
  if(!forzar && (e.candidatas || []).length - sel.tj > (e.umbral || SEL_FLUSH_MIN)) return false;
  if(tjPedirUlt[e.coleccion] && Date.now() - tjPedirUlt[e.coleccion] < SEL_PEDIR_MS) return false;
  tjPedirUlt[e.coleccion] = Date.now();
  selPedir(e.coleccion);
  return true;
}
// 1495: cada voto firma la tarjeta a la vista (`candidata_id` y `cuenta`). el server rechaza el que no los trae.
function tjDecidir(q){
  var e = sel.actual, c = tjActual();
  // 1657, 1801: solo las decisiones del proceso que se esta votando (el server rechaza las de otro proceso igual)
  if(!e || !c || tjTodasQs(e).indexOf(q) < 0) return false;   // 2247: los 3 del pie + los chicos de la lista
  return tjVoto(e, c, q, "");
}
// 2137 {votolocal}: el voto NO sale al server. queda en `sel.tjHistorial` (la tirada, en memoria del browser) y
// recien el `enviar` los manda todos juntos. votar la misma tarjeta otra vez PISA su voto, no agrega otro: por eso
// facundo puede volver con el `←` o con el dedo (2113) y cambiar lo que puso.
function tjVoto(e, c, q, txt){
  if(Date.now() - (sel.tjUlt || 0) < TJ_TOQUE_MS) return false;   // 1567: el doble toque cuenta una vez
  sel.tjUlt = Date.now();
  // 1657, 1801: el nombre de la decision sale del boton que se voto. 1797 {botones}: primero el que manda el
  // SERVER para esta lista (`ignorar`, `unfollow + ignorar`...), que es el unico que sabe a donde va cada voto;
  // `TJ_PROCS` queda de red de abajo para un json viejo o una coleccion que el server todavia no describe.
  var bq = tjBotonesSpec(e).filter(function(x){ return x.q === q; })[0] ||
           tjProc(e.coleccion).botones.filter(function(x){ return x.q === q; })[0];
  // 2247: si el voto salio de un boton CHICO, la frase es la del extra (el server la manda en `extras`)
  var xq = tjExtrasSpec(e).filter(function(x){ return x.q === q; })[0];
  $("selestado").textContent = ((xq && xq.texto) || (bq && bq.aria) || q) + " @" + (c.cuenta || c.id);
  var hs = sel.tjHistorial = sel.tjHistorial || [], i = -1;
  hs.forEach(function(h, k){ if(h.col === e.coleccion && h.c && h.c.id === c.id) i = k; });
  if(i >= 0) hs.splice(i, 1);   // votada de nuevo: su voto viejo se va y el nuevo queda ULTIMO (el `←` deshace lo ultimo que hiciste)
  hs.push({col: e.coleccion, c: c, q: q, txt: txt || "", ts: Date.now()});   // 1640: lo que el back deshace
  sel.tjVotos = tjHist(e).length;   // 1524: sin ninguna decision real, `tjFin` no manda `fin`
  tjSubirViejos(e);   // {enviar}: en el votador de la fila continua solo quedan locales los ultimos TJ_VENTANA
  // {gracia}: la persona cambia de lista EN EL MOMENTO, en la home, en la lista abierta y en su cartita, sin
  // esperar al server; si el voto dispara follow o unfollow, arranca ahi la ventana de 60 s con su `deshacer`
  movPoner(e, c, q);
  // 2140: el voto que la manda a otra lista la saca de la fila YA (local); el que la deja donde esta la mantiene
  if(!tjSigueEnLista(e, q)){
    salioSet(e.coleccion, sel.filtro)[c.id] = true;
    var k = -1;
    e.candidatas.forEach(function(x, j){ if(x.id === c.id && k < 0) k = j; });
    if(k >= 0){
      e.candidatas.splice(k, 1);
      if(k < sel.tj) sel.tj -= 1;
      cacheGuardar(e);
      tjPintar();
      tjVotando(e);
      return true;   // la siguiente ya ocupa este lugar: el indice no se mueve
    }
  }
  // la tirada local es la de la fila CONTINUA (el votador de instagram, el de la 2137). una tanda vieja de tarjetas
  // (no continua, 1440) sigue subiendo cada voto al toque: ahi no hay fila que el server pueda reordenar.
  if(!e.continua){
    var r = {id: lidNuevo(), tipo: "tarjeta", ts: Date.now(), candidata_id: c.id, cuenta: c.cuenta || "", decision: q,
             texto: txt || "", sesion: sel.sesion || ""};
    var pend = selLeer("pend", []); pend.push({col: e.coleccion, r: r}); selEscribir("pend", pend);
    (sel.sesionVotos = sel.sesionVotos || []).push(c.id);   // 2002 {back}: lo que la `✕` devuelve a la vista
    selSubirPronto();
  }
  sel.tj += 1;
  tjPintar();   // 2137 paso 4: el lote siguiente lo pide el avance de la fila (`tjPedirMas`), nunca el voto
  tjVotando(e);
  return true;
}
// {home} paso 3: empezar a votar YA es la señal de que hace falta mas fila. el primer voto de la tirada pide el
// lote siguiente sin esperar al umbral (sigue siendo un `GET` que apendea al final, nunca un POST: la tirada sigue
// siendo local hasta el `enviar`, 2137 {votolocal}).
function tjVotando(e){
  if(!e || tjVotandoYa[e.coleccion]) return false;
  tjVotandoYa[e.coleccion] = true;
  return tjPedirMas(e, true);
}
var tjVotandoYa = {};
// {enviar} (facundo, 2026-10-13: "que se vaya enviando solo 2 votos para atras"): sin boton `enviar`. los ultimos
// TJ_VENTANA votos de la fila quedan locales (el `←` los deshace sin red); el que queda mas viejo sale al votar el
// siguiente, y el resto sale al cerrar (`tjSubirLocales`). lo ya enviado se recuerda en `sel.tjEnviados` para que un
// `←` mas atras mande el `deshacer` al server (cancela el follow/unfollow pendiente o programa la inversa).
var TJ_VENTANA = 2, tjVentanaExplicita = false;
function tjEnviarVoto(e, h){
  var r = {id: lidNuevo(), tipo: "tarjeta", ts: h.ts || Date.now(), candidata_id: h.c.id, cuenta: h.c.cuenta || "",
           decision: h.q, texto: h.txt || "", sesion: sel.sesion || ""};
  var pend = selLeer("pend", []); pend.push({col: e.coleccion, lista: selListaDe(e.coleccion), r: r}); selEscribir("pend", pend);
  filaMarcar(e.coleccion, h.c.id);   // ya votada: no vuelve a la fila
  (sel.sesionVotos = sel.sesionVotos || []).push(h.c.id);
  var en = sel.tjEnviados = sel.tjEnviados || [];
  en.push({col: e.coleccion, c: h.c, q: h.q, txt: h.txt || "", ts: r.ts, enviado: Date.now(), ses: sel.sesion || ""});
  if(en.length > 50) en.shift();
  movEnviados(e.coleccion, sel.sesion || "");
  selSubirPronto();
  return r;
}
function tjSubirViejos(e){
  if(!e || !e.continua) return 0;
  var n = 0;
  while(tjHist(e).length > TJ_VENTANA){
    var h = tjHist(e)[0];
    sel.tjHistorial = (sel.tjHistorial || []).filter(function(x){ return x !== h; });
    tjEnviarVoto(e, h); n++;
  }
  return n;
}
// el `←` mas atras de la ventana: el voto ya salio. manda el `deshacer` y avisa si el follow/unfollow pudo haber salido
function tjDeshacerEnviado(e){
  var en = sel.tjEnviados || [], i = en.length - 1;
  while(i >= 0 && !(en[i].col === e.coleccion && en[i].ses === (sel.sesion || ""))) i--;
  if(i < 0) return false;
  var h = en.splice(i, 1)[0], c = h.c, k = -1;
  var accion = (e.colas || {})[h.q] || "";
  var salio = accion && (Date.now() - h.ts) > Math.max(0, e.gracia_ms || 0);
  var rd = {id: lidNuevo(), tipo: "deshacer", ts: Date.now(), candidata_id: c.id, cuenta: c.cuenta || "", texto: "", sesion: sel.sesion || ""};
  var pd = selLeer("pend", []); pd.push({col: e.coleccion, lista: selListaDe(e.coleccion), r: rd}); selEscribir("pend", pd);
  var f = selLeer("fila", {}); if(f[e.coleccion]){ delete f[e.coleccion][c.id]; selEscribir("fila", f); }
  sel.sesionVotos = (sel.sesionVotos || []).filter(function(x){ return x !== c.id; });
  delete salioSet(e.coleccion, sel.filtro)[c.id];
  movSacar(c.id);
  e.candidatas.forEach(function(x, j){ if(x.id === c.id && k < 0) k = j; });
  if(k < 0){ e.candidatas.splice(Math.min(sel.tj, e.candidatas.length), 0, c); k = Math.min(sel.tj, e.candidatas.length - 1); }
  sel.tj = k;
  sel.tjVotos = tjHist(e).length;
  $("selestado").textContent = salio
    ? "back @" + (c.cuenta || c.id) + ": el " + accion + " ya pudo haber salido, programo el contrario"
    : "back @" + (c.cuenta || c.id) + ": " + (accion ? accion + " cancelado" : "deshecho");
  selSubirPronto();
  tjPintar();
  return true;
}
// 2137 {votolocal}: lo votado en esta tirada y todavia sin mandar, listo para el POST del `enviar`. si una tarjeta
// se voto, se volvio y se voto de nuevo, vale el ultimo (en `tjHistorial` hay una sola entrada por persona).
function tjRegistros(e){
  return tjHist(e).map(function(h){
    // {gracia}: el `ts` es el del VOTO, no el del `enviar`: de ahi cuenta el server los 60 s de `no_antes`
    return {id: lidNuevo(), tipo: "tarjeta", ts: h.ts || Date.now(), candidata_id: h.c.id, cuenta: h.c.cuenta || "",
            decision: h.q, texto: h.txt || "", sesion: sel.sesion || ""};
  });
}
// el `enviar`: los votos de la tirada salen TODOS juntos y recien ahi se mueve el embudo. devuelve cuantos mando
function tjSubirLocales(e){
  if(!e || !e.continua) return 0;   // la tanda vieja de tarjetas sube cada voto al toque, no tiene tirada
  var regs = tjRegistros(e);
  if(!regs.length) return 0;
  var pend = selLeer("pend", []), li = selListaDe(e.coleccion);
  regs.forEach(function(r){ pend.push({col: e.coleccion, lista: li, r: r}); });
  selEscribir("pend", pend);
  if(e.continua) tjHist(e).forEach(function(h){ filaMarcar(e.coleccion, h.c.id); });   // ya votada: no vuelve a la fila
  sel.tjHistorial = (sel.tjHistorial || []).filter(function(h){ return h.col !== e.coleccion; });
  sel.sesionVotos = (sel.sesionVotos || []).concat(regs.map(function(r){ return r.candidata_id; }));
  movEnviados(e.coleccion, sel.sesion || "");   // {gracia}: lo aplica el server; la capa local se limpia con su json
  selSubir();
  return regs.length;
}
// 1640 (facundo, 2026-09-15: "agregá un back por si quiero cambiar mi voto"), 1657: la flecha `←` de la cabecera
// (nunca el `-_-`, que es maybe) deshace el ultimo
// voto de esta coleccion en esta carga de la pagina: manda un registro `deshacer` (el server vuelve la persona a
// `candidata` y la tarjeta a la fila, sin push) y la tarjeta vuelve a la vista. se puede tocar varias veces seguidas.
function tjHist(e){
  return e ? (sel.tjHistorial || []).filter(function(h){ return h.col === e.coleccion; }) : [];
}
function tjAtras(){
  var e = sel.actual, hs = sel.tjHistorial || [], i = hs.length - 1;
  if(!e) return false;
  while(i >= 0 && hs[i].col !== e.coleccion) i--;
  // 2078 {home} paso 4: sin nada que deshacer, el back vuelve a la lista de la que salio el votador (misma posicion
  // de scroll). la anti-rebote de la 2002 vale igual: dos disparos del mismo toque no vuelven dos veces
  if(i < 0){
    if(e.continua && (sel.tjEnviados || []).some(function(x){ return x.col === e.coleccion && x.ses === (sel.sesion || ""); })){
      if(Date.now() - (sel.tjAtrasUlt || 0) < TJ_BACK_MS) return false;
      sel.tjAtrasUlt = Date.now();
      return tjDeshacerEnviado(e);   // {enviar}: mas atras de la ventana el voto ya salio: `deshacer` al server
    }
    if(!lis.origen) return false;
    if(Date.now() - (sel.tjAtrasUlt || 0) < TJ_BACK_MS) return false;
    sel.tjAtrasUlt = Date.now();
    selCerrar();   // 1922/2078: cerrar el votador vuelve a la home de la vista, que son las listas
    return true;
  }
  // 2002 {back}: SOLO el doble disparo del mismo toque (120 ms); dos toques de facundo son dos tarjetas atras
  if(Date.now() - (sel.tjAtrasUlt || 0) < TJ_BACK_MS) return false;
  sel.tjAtrasUlt = Date.now();
  // 2137 {votolocal}: el back es enteramente local. saca el ultimo voto de la tirada y deja la vista EN esa tarjeta,
  // que nunca salio de la fila: no hay `deshacer` que mandar, ni respuesta del server que pueda volver a moverla.
  var h = hs.splice(i, 1)[0], c = h.c, k = -1;
  delete salioSet(e.coleccion, sel.filtro)[c.id];   // 2140: deshecho el voto, vuelve a ser de la lista
  movSacar(c.id);   // {gracia}: y vuelve a la lista de antes en la home (y se cae su ventana de gracia)
  if(!e.continua){   // 1640: el voto de una tanda vieja ya salio: el back lo deshace en el server
    var rd = {id: lidNuevo(), tipo: "deshacer", ts: Date.now(), candidata_id: c.id, cuenta: c.cuenta || "", texto: "",
              sesion: sel.sesion || ""};
    var pd = selLeer("pend", []); pd.push({col: e.coleccion, r: rd}); selEscribir("pend", pd);
    sel.sesionVotos = (sel.sesionVotos || []).filter(function(x){ return x !== c.id; });
    selSubirPronto();
  }
  e.candidatas.forEach(function(x, j){ if(x.id === c.id && k < 0) k = j; });
  if(k < 0){ e.candidatas.splice(Math.min(sel.tj, e.candidatas.length), 0, c); k = Math.min(sel.tj, e.candidatas.length - 1); }
  sel.tj = k;
  sel.tjVotos = tjHist(e).length;
  $("selestado").textContent = "back @" + (c.cuenta || c.id);
  tjPintar();
  return true;
}
var TJ_REINTENTOS = [1000, 3000];   // 1524: ms antes de cada reintento de una foto que no bajo
var tjPre = {};   // 1772: fotos ya pedidas para las tarjetas siguientes (src -> true), asi no se piden dos veces
var tjBuffer = {}; // doble buffer en memoria con imagenes precargadas y decodificadas
function tjBufferearFoto(f){
  if(!f || (tjBuffer[f] && tjBuffer[f].listo)) return false;
  bajarImagen(f).then(function(url){
    var im = new Image();
    tjBuffer[f] = {url: url, img: im, listo: false};
    im.addEventListener("load", function(){
      if(tjBuffer[f]) tjBuffer[f].listo = true;
    });
    im.addEventListener("error", function(){
      delete tjBuffer[f];
    });
    im.src = url;
    if(im.complete && im.naturalWidth > 0){
      tjBuffer[f].listo = true;
    }
  }).catch(function(){
    delete tjBuffer[f];
  });
  return true;
}
function tjPrecargar(e, i){
  // 1772 (facundo, 2026-09-16) + {fila-mobile-2} (facundo, 2026-10-12): doble buffer con precarga de las
  // siguientes fotos en el votador para transiciones instantaneas y sin parpadeo
  var pedidas = [];
  if(!e || !e.candidatas) return pedidas;
  for(var k = i + 1; k <= i + 2 && k < e.candidatas.length; k++){
    var candK = e.candidatas[k];
    var f = candK && candK.fotos && candK.fotos[0];
    if(!f || tjPre[f]) continue;
    tjPre[f] = true; pedidas.push(f);
    (function(f){
      bajarImagen(f).then(function(url){
        var im = new Image();
        tjBuffer[f] = {url: url, img: im, listo: false};
        im.addEventListener("load", function(){
          if(tjBuffer[f]) tjBuffer[f].listo = true;
        });
        im.addEventListener("error", function(){
          delete tjBuffer[f];
          delete tjPre[f];
        });
        im.src = url;
        if(im.complete && im.naturalWidth > 0){
          tjBuffer[f].listo = true;
        }
      }).catch(function(){
        delete tjPre[f];
        delete tjBuffer[f];
      });
    })(f);
  }
  if(!ctx.lanStub && !ctx.apiStub){
    for(var m = i + 3; m <= i + 6 && m < e.candidatas.length; m++){
      var cm = e.candidatas[m];
      var fm = cm && cm.fotos && cm.fotos[0];
      if(fm) tjBufferearFoto(fm);
    }
  }
  return pedidas;
}
function tjSinFoto(id, vencida){
  // 2249 {foto}: la foto no bajo ni reintentando. hasta la 1524 la tarjeta SALIA de la apertura sin votar (y una
  // tanda entera sin fotos se cerraba con `tjSinFotos`); ahora se queda y se pinta con el @arroba grande y el
  // renglon `sin foto de perfil`, asi facundo la vota igual y la fila nunca queda trabada.
  var e = sel.actual;
  if(!e || !e.candidatas) return;
  sel.tjFallidas = (sel.tjFallidas || []).concat([id]);
  var c = null;
  e.candidatas.forEach(function(x){ if(String(x.id) === String(id)) c = x; });
  if(!c) return;
  c.fotos = []; c.foto_pendiente = false; c.sin_foto = true;
  // caso #29 {carruselroto}: si lo que murio fue una url `https:` de la cdn (firma vencida) la foto EXISTE, solo
  // que esa copia caduco: antes de rendirse al @arroba la tarjeta queda como `foto_pendiente` y `tjPintar` le pide
  // la fresca al server (`/ig/foto/<pk>`, `ig_fotos.una`: disco, url guardada o relectura del perfil). una sola
  // vez por persona (`tjFotoPedida`): si la fresca tambien se rompe, o no hay lan, cae al @arroba y se vota igual.
  if(vencida && !tjFotoPedida[id]){ c.foto_pendiente = true; c.sin_foto = false; c.foto_vencida = true; }
  tjPintar();
}
function tjSinFotos(e){
  try{ (window.__cierres = window.__cierres || []).push("tjSinFotos " + new Error().stack.split("\n").slice(1,4).join(" | ")); }catch(x){}
  // 1524: ninguna decision real en esta apertura (no bajo ninguna foto): se cierra sin `fin`, la tanda sigue abierta
  // en el server y no se reabre en esta carga. el registro `sin_fotos` no se guarda: el server lo deja en `log.md`.
  sel.ignorada[e.coleccion] = e.abrir_ts;
  var r = {id: lidNuevo(), tipo: "sin_fotos", ts: Date.now(), fallidas: (sel.tjFallidas || []).length, marcadas: [], texto: ""};
  var pend = selLeer("pend", []); pend.push({col: e.coleccion, r: r}); selEscribir("pend", pend);
  sel.actual = null;
  selModoLista(true);
  selSalir();   // 1922: vuelve al `home` de la vista tinder (antes salia de la vista)
  selBoton();
  selSubir();
}
function tjFin(){
  try{ (window.__cierres = window.__cierres || []).push("tjFin col=" + (sel.actual && sel.actual.coleccion) + " cont=" + (sel.actual && sel.actual.continua) + " n=" + (sel.actual && sel.actual.candidatas.length) + " tj=" + sel.tj + " votos=" + sel.tjVotos); }catch(x){}
  // la tanda entera decidida: un `aceptar` la cierra y el server arma y abre la siguiente
  var e = sel.actual;
  if(!e) return;
  if(!sel.tjVotos) return tjSinFotos(e);   // 1524: `fin` solo si hubo al menos un `tjVoto` en esta apertura
  tjSubirLocales(e);   // 2137 {votolocal}: la tanda entera decidida manda sus votos junto con el `fin`
  var hs = selLeer("hechas", {}); hs[e.coleccion] = e.abrir_ts; selEscribir("hechas", hs);
  // `fin`: le dice al server que este `aceptar` es el del modal de tarjetas (una tanda entera decidida) y no el
  // de una pagina vieja que todavia pinta la lista de checkboxes. solo este cierra la tanda.
  var r = {id: lidNuevo(), tipo: "aceptar", fin: true, ts: Date.now(), marcadas: [], texto: ""};
  var pend = selLeer("pend", []); pend.push({col: e.coleccion, r: r}); selEscribir("pend", pend);
  sel.actual = null;
  selModoLista(true);
  selSalir();   // 1922: terminar la tanda vuelve al `home`, no cierra la vista
  selBoton();
  selSubir();
}
// 2002 {back} (facundo, 2026-09-18): la `✕` del votador es "cerrar ese modal sin enviar los votos actuales", y
// "los votos subidos al server, depende. si se hicieron en el contexto del modal que esta abierto, si, deshacerlos".
// o sea un rollback por SESION, no solo descartar lo que no salio todavia: (1) lo pendiente de esta sesion no sube
// nunca, (2) las tarjetas votadas vuelven a verse en el equipo y (3) un registro `cancelar` con el id de la sesion
// le dice al server que deshaga los que ya aplico (cada persona vuelve a su lista y el follow/unfollow que ese voto
// haya programado en `ig_cola` se cancela mientras siga `pendiente`). nada de una sesion anterior ni de otra
// coleccion se toca. no manda `fin` ni `aceptar`: la fila queda como estaba.
// 2137 {votolocal}: lo de esta tirada ni siquiera salio (los votos viven en `sel.tjHistorial`), asi que la `✕`
// los tira y listo. lo de abajo queda como red para lo ya subido de esta sesion (un `enviar` y seguir votando).
function selCancelar(){
  var e = sel.actual, ses = sel.sesion || "";
  if(!e) return false;
  var pend = selLeer("pend", []).filter(function(p){ return !(p.col === e.coleccion && p.r && p.r.sesion === ses); });
  var f = selLeer("fila", {});
  if(f[e.coleccion]){
    (sel.sesionVotos || []).forEach(function(id){ delete f[e.coleccion][id]; });
    selEscribir("fila", f);
  }
  if(ses && (sel.sesionVotos || []).length){
    pend.push({col: e.coleccion, r: {id: lidNuevo(), tipo: "cancelar", ts: Date.now(), sesion: ses, texto: "", marcadas: []}});
  }
  selEscribir("pend", pend);
  sel.tjHistorial = (sel.tjHistorial || []).filter(function(h){ return h.col !== e.coleccion; });
  movTirar(e.coleccion, ses);   // {gracia}: los movimientos locales de esta sesion se van con ella
  sel.ignorada[e.coleccion] = e.abrir_ts;
  sel.actual = null; sel.sesion = null; sel.sesionVotos = [];
  selModoLista(true);
  // 2405 {tarjeta} paso 1: la `✕` de la tarjeta lleva SIEMPRE al home del instatinder (facundo: "primero la X
  // para ir al home del instatinder y ahi si [aparece el menu]"), nunca a la grilla de la que salio el votador:
  // volver ahi sigue siendo el `←`. fuera de la vista `tinder` no cambia nada.
  if(vistaEs("tinder")){ lis.origen = null; tinderHome(); } else selSalir();
  tjFull();
  selBoton();
  selSubir();
  return true;
}
// la `✕` de la cabecera del votador. con tarjetas a la vista es el rollback de arriba (2002 {back}: cierra sin
// enviar y deshace los votos de esa sesion); en la lista de checkboxes es cerrar sin mandar nada.
// {home} paso 5 (facundo, 2026-09-22: "la `✕` de una lista cierra SOLO esa lista y vuelve a la home del tinder,
// nunca cierra el tinder entero"): parado en UNA lista (la grilla de gente), la `✕` es volver a la home de la
// vista, igual que el back grande. la vista `tinder` no se cierra con la `✕` de una lista: se cierra desde su home
// (con `esc` o tocando otro icono de la barra), y ahi la `✕` directamente no se pinta (`lisXVer`).
function selX(){
  // {enviar}: en el votador continuo la `✕` ya no descarta: manda los 1 o 2 votos que quedan y vuelve a la home
  if(sel.actual && tjPantalla() && sel.actual.continua){
    tjSubirLocales(sel.actual);
    sel.ignorada[sel.actual.coleccion] = sel.actual.abrir_ts;
    sel.actual = null; sel.sesion = null; sel.sesionVotos = []; sel.tjEnviados = [];
    selModoLista(true);
    if(vistaEs("tinder")){ lis.origen = null; tinderHome(); } else selSalir();
    tjFull(); selBoton(); selSubir();
    return true;
  }
  if(sel.actual) return tjPantalla() ? selCancelar() : (selCerrar(), true);
  if(vistaEs("tinder") && lis.sub === "una") return lisAHome();
  lis.sub = "listas";
  capaOcultar("selmodal");
  vistaVolver();
  selBoton();
  return true;
}
// {home} paso 5: la `✕` se pinta en TODO lo que es "una lista" (la grilla de gente y el votador) y NO se pinta en
// la home del tinder, que es de donde se sale por la barra de iconos: ahi no hay nada que cerrar.
function lisXVer(hay){
  var x = $("selx");
  if(!x) return false;
  x.classList.toggle("oculta", !hay);
  return hay;
}
function selCerrar(){
  try{ (window.__cierres = window.__cierres || []).push("selCerrar " + new Error().stack.split("\n").slice(1,4).join(" | ")); }catch(x){}
  var tj = vistaEs("tinder"), sub = lis.sub;
  // 2137 {votolocal}: salir del votador por cualquier otro camino (el `←` de la primera, `esc`, otro icono de la
  // barra) MANDA lo votado: lo unico que tira la tirada es la `✕` (`selCancelar`), que es lo que pidio la 2002.
  // asi ningun voto se pierde en silencio por cerrar, que es lo que pasaria ahora que nada sale al toque.
  if(sel.actual && tjPantalla()) tjSubirLocales(sel.actual);
  if(sel.actual) sel.ignorada[sel.actual.coleccion] = sel.actual.abrir_ts;
  // 7315: igual que `selX`, limpiar la sesion y `tjEnviados` al cerrar el votador para no filtrar votos de una sesion cerrada
  sel.actual = null; sel.sesion = null; sel.sesionVotos = []; sel.tjEnviados = [];
  selModoLista(true);   // 1440: la proxima puede ser una de checkboxes
  // 1922 {vistatinder} + 2078 {home}: `esc` o el `enviar` de una votacion vuelven a la home de la vista, que son
  // las listas; la vista se cierra recien con el segundo `esc` (desde las listas) o tocando otro icono de la barra
  // 2095 paso 5: volver es volver a la LISTA de la que salio el votador (la sub-vista `una`); sin origen, la home
  if(tj && sub !== "listas" && sub !== "una"){ lisVolver(); tjFull(); selBoton(); return; }
  // {home} paso 5: parado en UNA lista, `esc` cierra esa lista (vuelve a la home del tinder), no la vista entera:
  // es el mismo gesto que la `✕` y que el back grande. la vista se cierra desde su home
  if(tj && sub === "una"){ lisAHome(); tjFull(); selBoton(); return; }
  capaOcultar("selmodal");
  if(tj || (vistaEs("votar") && !votacionHay())) vistaVolver();   // 1875: sale de la vista; 1933: tambien `votar`
  tjFull();   // 2405 {tarjeta} paso 1
  selBoton();
}
function selEncolar(tipo){
  var e = sel.actual;
  if(!e) return null;
  var r = {id: lidNuevo(), tipo: tipo, ts: Date.now(), marcadas: selMarcadas(), texto: $("seltxt").value.trim()};
  var pend = selLeer("pend", []);
  pend.push({col: e.coleccion, r: r});
  selEscribir("pend", pend);
  return r;
}
function selAceptar(){
  var e = sel.actual;
  if(!e || !selEncolar("aceptar")) return false;
  var h = selLeer("hechas", {}); h[e.coleccion] = e.abrir_ts; selEscribir("hechas", h);
  sel.actual = null;
  selSalir();   // 1922: en la vista tinder vuelve al `home`; en el modal de checkboxes lo cierra
  selBoton();
  selSubir();
  return true;
}
function selEnviarTexto(){
  if(!sel.actual) return false;
  if(!$("seltxt").value.trim()){ $("selestado").textContent = "escribí algo primero"; return false; }
  selEncolar("texto");
  $("seltxt").value = "";
  $("selestado").textContent = "texto enviado";
  selSubir();
  return true;
}
// 1407: sin lan (desde pages el celu solo llega por el https de tailscale) cada registro va al buzon como
// `seleccion-web/<col>--<id>.json` y el daemon lo levanta (`script_votos_buzon`, dedup por id). 422 = ya estaba.
var SEL_BUZON_DIR = "seleccion-web", selPutStub = null;
// 1666 (facundo desde el iphone, 2026-09-15: "toco votar y no pasa nada"): la tanda entera va en UN archivo
// (`{registros: [...]}`), no uno por voto. con 52 tarjetas eran 52 PUT de aca + 52 DELETE del daemon, y entre los
// dos llenaban las 400 escrituras por hora del buzon: despues de eso el server no podia publicar la confirmacion
// y el modal no abria mas. un solo registro sigue subiendo suelto (formato viejo, el daemon acepta los dos).
function selBuzon(col, regs){
  if(!regs.length) return Promise.resolve();
  var id = regs[regs.length - 1].id;
  var ruta = "/repos/" + REPO + "/contents/" + SEL_BUZON_DIR + "/" + encodeURIComponent(col + "--" + id + ".json");
  var cuerpo = regs.length === 1 ? regs[0] : {registros: regs};
  var o = {method: "PUT", cache: "no-store", keepalive: true,
           headers: {"authorization": "Bearer " + ctx.token, "accept": "application/vnd.github+json", "content-type": "application/json"},
           body: JSON.stringify({message: "seleccion " + col, content: textoAb64(JSON.stringify(cuerpo))})};
  // fetch propio y no `api()`: un 403 de escritura no desloguea
  return (selPutStub ? Promise.resolve(selPutStub(ruta, o)) : fetch(API + ruta, o)).then(function(r){
    if(!r || (!r.ok && r.status !== 422)) throw new Error("buzón " + (r && r.status));
  });
}
// 1666: los votos de tarjetas se juntan SEL_JUNTAR_MS antes de subir (facundo vota una tarjeta por segundo: sin
// esto es una escritura del buzon por voto). lo que cierra una tanda (`aceptar`, `fin`) sigue subiendo al toque.
var SEL_JUNTAR_MS = 3000, selJuntar = null;
// 1836 (facundo, 2026-09-17): esto era un debounce (cada voto reiniciaba los 3 s), asi que votando mas rapido que uno
// cada 3 s NO se subia nada hasta que parara, el server no se enteraba y la fila local se quedaba sin tarjetas ("con 20
// te quedas corto"). ahora es un throttle: el primer voto arma los 3 s y los que siguen se suman a esa misma subida.
function selSubirPronto(){
  if(selJuntar) return;
  selJuntar = setTimeout(function(){ selJuntar = null; selSubir(); }, SEL_JUNTAR_MS);
}
// 1836: el piso de tarjetas por delante. 2137 {votolocal}: ya no dispara ninguna subida (los votos salen solo con
// el `enviar`): es el gatillo del `GET` del lote siguiente (`tjPedirMas`), que llega y se apendea al final.
var SEL_FLUSH_MIN = 12;
function selSubirYa(){   // cerrar la pagina o irse a background no espera a los 3 s
  if(!selJuntar) return;
  clearTimeout(selJuntar); selJuntar = null;
  selSubir();
}
// {destrabar-flush} (facundo, 2026-10-14: "las ultimas 2 o 3 votaciones se pierden al cerrar"): los ultimos
// TJ_VENTANA votos del votador continuo viven solo en `sel.tjHistorial` (memoria). cerrar la pestaña o mandar la app a
// background no pasaba por `selX`/`selCerrar`, asi que esos votos nunca llegaban a `pend` y se perdian. ahora al irse
// (`pagehide`, pagina oculta) pasan por `tjEnviarVoto` (quedan en `pend`, localStorage, y en `sel.tjEnviados` para que
// el `←` al volver mande el `deshacer`) y la subida sale ya, con `keepalive`.
function tjFlushOculto(){
  var e = sel.actual, n = 0;
  if(!e || !e.continua) return 0;
  tjHist(e).slice().forEach(function(h){
    sel.tjHistorial = (sel.tjHistorial || []).filter(function(x){ return x !== h; });
    tjEnviarVoto(e, h); n++;
  });
  if(n) selSubir();
  return n;
}
function selIrse(){ tjFlushOculto(); selSubirYa(); }
// sube lo pendiente, una coleccion por POST a la lan (o al buzon si no hay); lo que el server rechaza (400/404) se descarta
function selSubir(){
  if(selJuntar){ clearTimeout(selJuntar); selJuntar = null; }   // 1666: lo que junto sale en esta misma subida
  if(sel.subiendo){ sel.otra = true; return sel.subiendo; }
  var pend = selLeer("pend", []);
  if(!pend.length) return Promise.resolve(true);
  var cols = [];
  pend.forEach(function(p){ if(cols.indexOf(p.col) < 0) cols.push(p.col); });
  // 2174 {cuentas} paso 1: la lista de cada coleccion se mira AHORA. el `enviar` cierra el votador antes de que la
  // respuesta vuelva, asi que preguntarla despues daba `null` y la respuesta volvia con el pie del proceso.
  var lisPost = {};
  cols.forEach(function(c){
    var pl = pend.filter(function(p){ return p.col === c && p.lista; }).slice(-1)[0];
    lisPost[c] = selListaDe(c) || (pl && pl.lista) || null;
  });
  sel.subiendo = votLan().then(function(base){
    return cols.reduce(function(pr, col){
      return pr.then(function(){
        var regs = pend.filter(function(p){ return p.col === col; }).map(function(p){ return p.r; });
        // 2174 {cuentas} paso 1: el POST viaja SIEMPRE con la lista de la tirada. la respuesta del server es el
        // estado de la fila y el board lo adopta: sin la lista volvia el pie del PROCESO (3 botones) y en
        // `super candidatas` el cuarto grande (`follow`) desaparecia hasta el poll siguiente.
        var liPost = lisPost[col] || null;
        var viaLan = !base ? Promise.reject(new Error("sin lan")) : lanFetch(selUrl(base, col) + (liPost ? "?lista=" + encodeURIComponent(liPost) : ""), {method: "POST", cache: "no-store", keepalive: true,
          headers: {"authorization": "Bearer " + ctx.token, "content-type": "application/json"},
          body: JSON.stringify({registros: regs, lista: liPost})
        }).then(function(r){
          if(!r || (!r.ok && r.status !== 400 && r.status !== 404)) throw new Error("http " + (r && r.status));
          if(r.ok && typeof r.json === "function") return r.json().then(function(j){ selTrasSubir(col, j); }, function(){});
        });
        return viaLan.catch(function(){ return selBuzon(col, regs); }).then(function(){
          var ids = {};
          regs.forEach(function(x){ ids[x.id] = true; });
          selEscribir("pend", selLeer("pend", []).filter(function(p){ return !ids[p.r.id]; }));
        });
      });
    }, Promise.resolve()).then(function(){ return true; });
  }).catch(function(){ return false; }).then(function(ok){
    sel.subiendo = null;
    if(sel.otra){ sel.otra = false; return selSubir(); }
    return ok;
  });
  return sel.subiendo;
}
// 1407: las abiertas sin votar en este dispositivo, la mas vieja primero (la que ya estaba lista)
function selPendientes(){
  var h = selLeer("hechas", {});
  // 1567: una fila continua esta pendiente mientras le quede alguna tarjeta sin votar en este dispositivo
  return sel.abiertas.filter(function(a){ return a.continua ? filaFaltan(a) > 0 : h[a.coleccion] !== a.abrir_ts; })
    .sort(function(a, b){ return (a.abrir_ts || 0) - (b.abrir_ts || 0); });
}
function selBoton(){
  // 1875: la vista `tinder` vive mientras hay algo que votar. si el votador se fue por un camino que no pasa por
  // `selCerrar` (un reset, una coleccion que el server cerro), la vista se sale sola y el fueguito vuelve a la barra.
  // no se cicla: `vistaVolver` deja `vistaOn` en otra vista antes de repintar.
  // 1879 {listas}: la otra sub-vista de esta vista no necesita ninguna votacion abierta: ahi la vista se queda
  // 1922 {vistatinder} + 2078 {home}: la home (`listas`) vive sin ninguna votacion abierta: solo se sale si la
  // vista no esta ni en las listas ni en una tarjeta
  if(vistaEs("tinder") && !sel.actual && lis.sub !== "listas" && lis.sub !== "una"){ vistaVolver(); return; }
  // 1933 {instatinder}: la vista `votar` vive mientras haya una votacion puntual abierta o esperando
  if(vistaEs("votar") && !votacionHay()){ vistaVolver(); return; }
  // 1567/1788: como nada se abre solo, el boton es lo unico que avisa que hay algo esperando; tambien cuenta el
  // votador de animaciones (una votacion mas) para que facundo pueda abrirlo el mismo desde el board.
  // 1836 (facundo, 2026-09-17): el fueguito va PELADO, sin badge: el numero vive solo adentro del dropdown y es el
  // total de la lista. el glifo queda gris (`apagado`) solo si los tres procesos estan en cero (y no hay otra
  // votacion); se esconde nada mas mientras el modal esta abierto.
  var n = votItems().reduce(function(s, x){ return s + (x.n || 0); }, 0), b = $("ver-votar");
  b.title = n ? "instatinder: " + n + " en las listas" : "instatinder: nada por ahora";   // 1933
  b.classList.toggle("apagado", !n);
  // 1875: el icono de la vista activa no se pinta (el fueguito ES el icono de la vista `tinder`)
  b.classList.toggle("oculta", vistaEs("tinder") || !!sel.actual || !$("votar").classList.contains("oculta"));
  // 2078 {home}: con las listas a la vista, lo que se repinta cuando el server manda otra cosa son las listas
  if(vistaEs("tinder") && lis.sub === "listas" && !sel.actual) lisPintar();
  else if(vistaEs("tinder") && lis.sub === "una" && !sel.actual) lisUnaPintar();   // 2095
  votacionBoton();   // 1933 {instatinder}: el icono fucsia de las votaciones puntuales
}
// ---------- 1933 {instatinder}: la vista `votar`, las votaciones puntuales que NO son instagram ----------
// (checkboxes: animaciones del spinner, una tanda). el icono va aparte del fueguito y en fucsia porque es un voto a
// pedido: se ve solo si hay algo esperando, y como cualquier icono de la barra no se pinta en su propia vista (1875).
function votacionPend(){
  var p = selPendientes().filter(function(a){ return !selEsTarjetas(a); });
  // 2078 {home}: la que cerraste en esta carga (`sel.ignorada`) baja al final, igual que hacia el dropdown de la
  // 1801: tocar el icono otra vez abre la que NO cerraste, no la misma de nuevo
  return p.filter(function(a){ return sel.ignorada[a.coleccion] !== a.abrir_ts; })
    .concat(p.filter(function(a){ return sel.ignorada[a.coleccion] === a.abrir_ts; }));
}
function votacionHay(){ return votPendiente() || votAbierto || votacionPend().length > 0 || (!!sel.actual && !tjPantalla()); }
function votacionBoton(){
  var b = $("ver-votacion");
  if(!b) return;
  var hay = votacionHay();
  b.title = hay ? "votar" : "votar: nada por ahora";
  b.classList.toggle("oculta", !hay || vistaEs("votar"));
}
// tocar el icono: entra a la vista y abre lo que haya (la vista la ponen `selAbrir` / `votAbrir`)
function votacionAbrir(){
  var e = votacionPend()[0];
  if(sel.actual && !tjPantalla()){ vistaPoner("votar"); capaMostrar("selmodal"); return true; }
  if(votAbierto){ vistaPoner("votar"); capaMostrar("votar"); return true; }
  if(e){ delete sel.ignorada[e.coleccion]; var ok = selAbrir(e); selBoton(); return ok; }
  return votAbrirPendiente();
}
// salir de la vista `votar` por la barra de iconos: la votacion se cierra sin votar (nada se pierde: cada toque ya
// subio su registro) y al volver el icono avisa que sigue esperando
function votacionSalir(){
  if(votAbierto){ votAbierto = false; capaOcultar("votar"); animSacar($("votar")); }
  if(sel.actual && !tjPantalla()){
    sel.ignorada[sel.actual.coleccion] = sel.actual.abrir_ts;
    sel.actual = null;
    capaOcultar("selmodal");
  }
}
// ---------- 1879 {listas}: la vista `tinder` son DOS sub-vistas, `votar` y `listas` ----------
// facundo (2026-09-17): "agrega un boton en la view votar que sea ver listas. como dos sub views dentro de votar y
// eso. las listas demasiado grandes, no pongas quienes son, sino por que estan ahi y cuantos son. el resto de las
// listas, la info que se tenga, si se puede fotito chica mejor, por que estan ahi, y si hay alguna accion recomendada
// [...] clickear en la accion deberia aparecer un modal con algo para ejecutar la accion o algo para hablar de eso".
// la web NO calcula ni redacta nada: el json entero lo arma el server sin modelo (`recetas/ig_listas.py`, script del
// daemon cada 10 min) cruzando embudo, fotos, cola de instagram, calendar y `personal/ESTADO.md`.
// el molde no se toca: la caja es la misma `.selcaja` a pantalla completa de la 1874 y el modal de la accion es
// `modalMolde` + `moldeBoton`.
// 2078 {home}: esto es la HOME de la vista (se entra directo aca, sin pasar por ningun selector) y es de donde
// sale el votador: tocar una fila lo abre arrancando por esa persona (`lisVotar`), tocar el titulo de una lista lo
// abre desde el principio, y la cartita de la 1948 se abre con su propio boton `ficha`.
var LIS_ARCH = "listas.json", LIS_TTL = 120000;
// 2095 {instatinder} paso 1 (facundo, 2026-09-18: "saca el mensaje `todavia no cargaron las listas`. no puede haber
// algo medio precargado? no puede quedar la ultima vez que vi algo y refrescar?"): las listas que bajaron ALGUNA
// vez quedan en el equipo (`localStorage`), asi que la vista abre pintada con lo ultimo que vio facundo y el
// refresco entra por atras, sin cartel y sin pantalla vacia. paso 4: con la vista abierta se refresca sola cada
// `LIS_REFRESCO`, y cada vez que se entra a la home o a una lista se pide fresco.
var LIS_LS = "agente_listas", LIS_REFRESCO = 60000;
// 2143 {cache}: lo que se ve cuando el pedido fresco no sale (sin lan, el daemon reiniciando). la vista NUNCA queda
// en blanco por eso: se pinta lo cacheado con esta linea arriba, que se va sola apenas entra un json de verdad
var LIS_AVISO = "no pude actualizar: esto es lo último que bajó";
var lis = {sub: "listas", datos: null, ts: 0, bajando: null, etag: null, scroll: 0, origen: null,
           una: null, unaScroll: 0, refT: null, aviso: "",
           piso: null};   // 1605 {piso}: por que el ultimo toque no abrio el votador (`vacia` / `error`)
function limpiarTextoSinDms(s){
  var t = String(s || "");
  if(/charla previa|por dm|podcast-concretar|ig\s*·\s*charla/i.test(t)) return "";
  return t;
}
function limpiarPersonaSinDms(p){
  if(!p || typeof p !== "object") return p;
  if(p.porque) p.porque = limpiarTextoSinDms(p.porque);
  if(Array.isArray(p.acciones)) p.acciones = p.acciones.filter(function(a){ return a && a.clave !== "dm" && a.tipo !== "draft"; });
  if(p.ficha && typeof p.ficha === "object"){
    p.ficha.dm = "";
    if(p.ficha.porque) p.ficha.porque = limpiarTextoSinDms(p.ficha.porque);
    if(Array.isArray(p.ficha.chips)) p.ficha.chips = p.ficha.chips.filter(function(c){ return !/dm|podcast-concretar|charla previa/i.test(String(c || "")); });
  }
  return p;
}
function limpiarListasSinDms(d){
  if(!d || !Array.isArray(d.listas)) return d;
  d.listas.forEach(function(f){
    if(!f) return;
    if(LIS_LISTAS_CUATRO.indexOf(f.clave) >= 0 && Array.isArray(f.botones) && f.botones.length < 4 && typeof lisBotonesPorLista === "function"){
      var bsDef = lisBotonesPorLista(f.clave);
      if(bsDef && bsDef.length) f.botones = bsDef;
    }
    if(Array.isArray(f.extras) && f.extras.length) f.extras = [];
    if(Array.isArray(f.gente)) f.gente.forEach(limpiarPersonaSinDms);
  });
  return d;
}
function lisCacheLeer(){
  if(lis.datos) return lis.datos;
  try{
    var j = JSON.parse(localStorage.getItem(LIS_LS) || "null");
    // `ts: 0`: el cache nunca frena un refresco. `cacheTs` (paso 1) es CUANDO se bajo lo que se esta pintando:
    // un numero de hace horas es un numero erroneo, y facundo prefiere no ver ninguno
    if(j && j.d && j.d.listas){ lis.datos = limpiarListasSinDms(j.d); lis.ts = 0; lis.cacheTs = j.ts || 0; }
  }catch(x){}
  return lis.datos;
}
function lisCacheGuardar(d){
  lis.cacheTs = Date.now();
  try{ localStorage.setItem(LIS_LS, JSON.stringify({ts: lis.cacheTs, d: limpiarListasSinDms(d)})); }catch(x){}
}
var tinderPreTs = {}, tinderPreVuelo = {};
function tinderPrecargarLista(f, forzar){
  if(!f || !f.proceso || !f.clave) return Promise.resolve(false);
  var col = f.proceso, lista = f.clave, k = cacheClave(col, lista);
  var ahora = Date.now(), prev = tinderPreTs[k];
  var n = typeof f.votables === "number" ? f.votables : (typeof f.n === "number" ? f.n : 0);
  if(!forzar && prev && ahora - prev.ts < LIS_TTL && prev.n === n && cacheTraer(col, lista).length > 0){
    return Promise.resolve(true);
  }
  if(tinderPreVuelo[k]) return tinderPreVuelo[k];
  if(f.botones && f.botones.length) pieGuardar(col, lista, f);
  tinderPreVuelo[k] = votLan().then(function(base){
    if(!base) return false;
    var qs = "?lista=" + encodeURIComponent(lista);
    return lanFetch(selUrl(base, col) + qs, {method: "GET", cache: "no-store", headers: {"authorization": "Bearer " + ctx.token}})
      .then(function(r){ if(!r || !r.ok) throw new Error("http " + (r && r.status)); return r.json(); })
      .then(function(j){
        if(!j || j.coleccion !== col) return false;
        pieGuardar(col, lista, j);
        var enEsta = !!(sel.actual && sel.actual.coleccion === col && String(sel.filtro || "") === String(lista));
        if(!enEsta && Array.isArray(j.candidatas) && j.candidatas.length){
          cacheGuardar({coleccion: col, continua: true, candidatas: j.candidatas}, lista);
        }
        if(!ctx.lanStub && !ctx.apiStub){
          (j.candidatas || []).slice(0, 4).forEach(function(c){
            var fo = c && c.fotos && c.fotos[0];
            if(fo) tjBufferearFoto(fo);
          });
        }
        tinderPreTs[k] = {ts: Date.now(), n: n};
        return true;
      });
  }).catch(function(){ return false; }).then(function(ok){
    delete tinderPreVuelo[k];
    return ok;
  });
  return tinderPreVuelo[k];
}
function tinderPrecargarListas(d){
  if(!d || !Array.isArray(d.listas)) return Promise.resolve(false);
  var cola = [];
  d.listas.forEach(function(f){
    if(!f) return;
    if(!ctx.lanStub && !ctx.apiStub && Array.isArray(f.gente)){
      f.gente.slice(0, 6).forEach(function(p){ if(p && p.foto) tjBufferearFoto(p.foto); });
    }
    var n = typeof f.votables === "number" ? f.votables : (typeof f.n === "number" ? f.n : 0);
    if(f.proceso && f.clave && n > 0) cola.push(f);
  });
  return cola.reduce(function(pr, f){
    return pr.then(function(){ return tinderPrecargarLista(f, false); });
  }, Promise.resolve(true));
}
function tinderPrecargarFondo(forzar){
  if((ctx.lanStub || ctx.apiStub) && forzar !== "test") return Promise.resolve(false);
  if(!ctx.lanStub && !ctx.apiStub){
    (sel.abiertas || []).forEach(function(a){
      if(!a || !Array.isArray(a.candidatas)) return;
      a.candidatas.slice(0, 4).forEach(function(c){
        var fo = c && c.fotos && c.fotos[0];
        if(fo) tjBufferearFoto(fo);
      });
    });
  }
  return lisBajar(!!forzar && forzar !== "test").then(function(d){
    return tinderPrecargarListas(d || lisCacheLeer());
  }).catch(function(){ return false; });
}
function lisBajar(fresco){
  lisCacheLeer();
  if(!fresco && lis.datos && lis.ts && Date.now() - lis.ts < LIS_TTL) return Promise.resolve(lis.datos);
  if(lis.bajando) return Promise.resolve(lis.bajando);
  lis.bajando = api("GET", "/repos/" + REPO + "/contents/" + LIS_ARCH, null, null,
                    "application/vnd.github.raw+json").then(function(r){
    if(r.json && r.json.listas){
      var prevMap = {};
      if(lis.datos && Array.isArray(lis.datos.listas)){
        lis.datos.listas.forEach(function(x){ if(x && x.clave) prevMap[x.clave] = x.n !== undefined ? x.n : x.total; });
      }
      var nuevo = limpiarListasSinDms(r.json);
      nuevo.listas.forEach(function(x){
        var xn = x && (x.n !== undefined ? x.n : x.total);
        if(x && x.clave && prevMap[x.clave] !== undefined && prevMap[x.clave] !== xn){
          if(x.proceso) delete tinderPreTs[cacheClave(x.proceso, x.clave)];
          else delete filaCache[x.clave];
        }
      });
      lis.datos = nuevo; lis.ts = Date.now(); lisCacheGuardar(lis.datos);
      if(!ctx.lanStub && !ctx.apiStub) setTimeout(function(){ tinderPrecargarListas(nuevo); }, 0);
    }
    lis.aviso = "";   // 2143: contesto el server (aunque sea un 304): lo que se ve es de ahora
    return lis.datos;
  }).catch(function(){ lis.aviso = LIS_AVISO; return lis.datos; })   // 2143: queda lo cacheado, con el aviso
    .then(function(d){ lis.bajando = null; return d; });
  return lis.bajando;
}
// paso 4: mientras la vista esta a la vista, las listas se mantienen solas (una pasada por minuto, la misma que
// deja el server con su script de 10 min: pedir mas seguido no trae nada nuevo)
function lisRefrescar(){
  lisRefrescoParar();
  lis.refT = setInterval(function(){
    if(!vistaEs("tinder") || sel.actual || (lis.sub !== "listas" && lis.sub !== "una")) return lisRefrescoParar();
    lisBajar(true).then(function(){
      if(lis.sub === "listas") lisPintar();
      else if(lis.sub === "una") lisUnaPintar();
    });
  }, LIS_REFRESCO);
}
function lisRefrescoParar(){
  if(lis.refT){ clearInterval(lis.refT); lis.refT = null; }
}
// entrar a la home de la vista: la vista `tinder` entera, sin votacion abierta (no hace falta ninguna)
function lisAbrir(fresco){
  lis.sub = "listas";   // antes de entrar a la vista: `selBoton` saca del tinder si la home no esta puesta
  vistaPoner("tinder");
  capaMostrar("selmodal");
  return lisPoner("listas", fresco);
}
function lisPoner(cual, fresco){
  lis.sub = cual === "listas" ? "listas" : "votar";
  setTimeout(tjFull, 0);   // 2405 {tarjeta} paso 1: fuera de la tarjeta la barra de iconos vuelve sola
  if(lis.sub === "listas") lis.una = null;   // 2095: la home no es ninguna lista abierta
  if(lis.sub === "votar"){
    $("sellistas").classList.add("oculta");
    $("selmodal").classList.remove("sintit");   // 2087: el renglon de titulo vuelve fuera de la home
    if(sel.actual){ selModoLista(false); tjPintar(); }
    else return tinderHome();   // 1922/2078: sin votacion abierta, la vista vuelve a su home (las listas)
    return true;
  }
  // modo listas: la caja a pantalla completa, sin tarjeta, sin votos y sin campo de texto
  $("selmodal").classList.add("pantalla", "home");   // 2078 {home}: la home de la vista son las listas
  // 2035 {columnas}: en `listas` no hay nada que enviar, asi que el pie con el boton verde `enviar` NO se pinta
  // (igual que en el `home`); la salida es el back grande y la `✕` de la 2002
  var pie0 = document.querySelector("#selmodal .selpie");
  if(pie0) pie0.classList.add("oculta");
  $("sellista").classList.add("oculta");
  $("seltarjeta").classList.add("oculta");
  $("selacciones").classList.add("oculta"); $("selextras").classList.add("oculta");   // 2247
  $("selficha").classList.add("oculta");   // 2051 paso 4
  $("selnota").classList.add("oculta");    // 2170 {foto-2}: la nota vive en el votador
  $("selback").classList.add("oculta");
  $("seltxt").classList.add("oculta");
  var b = document.querySelector("#selmodal .selbtns");
  if(b) b.classList.add("oculta");
  $("sellistas").classList.remove("oculta");
  // 2087 {resume-3} (facundo, 2026-09-18: "saca el titulo, dejame solo la cruz arriba, pero que no tenga su propia
  // linea"): la home de la vista no tiene NINGUN renglon de titulo (se fue el titulo de la 1933 y
  // con el la cuenta de al lado). la cabecera queda como una capa encima del area de las listas y de ella se ve
  // solo la `✕`, arriba a la derecha, con el molde de la 2002 intacto (back grande a la izquierda, oculto en la home)
  $("selmodal").classList.add("sintit");
  $("seltitulo").textContent = "";
  $("selcuenta").textContent = "";
  lisXVer(false);   // {home} paso 5: la home del tinder no lleva `✕`
  lisPintar();
  // paso 4: entrar a la home SIEMPRE pide fresco (el cache ya esta pintado abajo) y deja el refresco corriendo
  lisBajar(true).then(function(){ if(lis.sub === "listas") lisPintar(); });
  lisRefrescar();
  return true;
}
var lisArrActivo = null, lisArrUlt = 0;
function lisGuardarOrdenDOM(){
  var c = $("sellistas");
  if(!c) return;
  var cajas = c.querySelectorAll(".liscaja[data-lista]");
  var orden = [];
  cajas.forEach(function(el){
    var k = el.getAttribute("data-lista");
    if(k && orden.indexOf(k) === -1) orden.push(k);
  });
  if(orden.length){
    try{ localStorage.setItem("claudio_orden_listas", JSON.stringify(orden)); }catch(x){}
    docsPedir("/ig/orden_listas", {
      method: "POST",
      headers: {"content-type": "application/json"},
      body: JSON.stringify({orden: orden})
    }).catch(function(){});
  }
}

function iniciarArrastreCaja(caja, e, f){
  if(e.button !== undefined && e.button !== 0) return;
  if(!e.target || !e.target.closest || !e.target.closest(".lishandle")) return;

  var x0 = e.clientX, y0 = e.clientY;
  var dx = 0, dy = 0;
  var arrastrando = false;
  var ph = null;
  var cont = $("sellistas");
  if(!cont) return;

  function onPointerMove(ev){
    var dist = Math.hypot(ev.clientX - x0, ev.clientY - y0);
    if(!arrastrando){
      if(dist < 4) return;
      arrastrando = true;
      lisArrActivo = caja;
      if(window.getSelection) try{ window.getSelection().removeAllRanges(); }catch(x){}
      var r = caja.getBoundingClientRect();
      dx = x0 - r.left;
      dy = y0 - r.top;
      ph = document.createElement("div");
      ph.className = "liscaja fantasma";
      ph.style.width = r.width + "px";
      ph.style.height = r.height + "px";
      cont.insertBefore(ph, caja);

      caja.classList.add("arrastrando");
      caja.style.position = "fixed";
      caja.style.width = r.width + "px";
      caja.style.height = r.height + "px";
      caja.style.left = (ev.clientX - dx) + "px";
      caja.style.top = (ev.clientY - dy) + "px";
      caja.style.zIndex = "1000";
      caja.style.pointerEvents = "none";
      document.body.classList.add("arrastrando-liscaja");
    }

    ev.preventDefault();
    caja.style.left = (ev.clientX - dx) + "px";
    caja.style.top = (ev.clientY - dy) + "px";

    var contRect = cont.getBoundingClientRect();
    if(ev.clientY < contRect.top + 40){
      cont.scrollTop -= 8;
    } else if(ev.clientY > contRect.bottom - 40){
      cont.scrollTop += 8;
    }

    var cs = [].filter.call(cont.children, function(c){
      return c !== caja && c !== ph && c.classList && c.classList.contains("liscaja") && c.dataset && c.dataset.lista;
    });
    var insertado = false;
    var esUnaCol = false;
    if(cs.length >= 2){
      var r0 = cs[0].getBoundingClientRect();
      var r1 = cs[1].getBoundingClientRect();
      if(Math.abs(r0.left - r1.left) < 15){
        esUnaCol = true;
      }
    } else {
      esUnaCol = true;
    }

    if(esUnaCol){
      for(var i = 0; i < cs.length; i++){
        var r = cs[i].getBoundingClientRect();
        if(ev.clientY < r.top + r.height / 2){
          if(ph.nextSibling !== cs[i]){
            cont.insertBefore(ph, cs[i]);
          }
          insertado = true;
          break;
        }
      }
    } else {
      for(var i = 0; i < cs.length; i++){
        var r = cs[i].getBoundingClientRect();
        if(ev.clientY < r.top || (ev.clientY <= r.bottom && ev.clientX < r.left + r.width / 2)){
          if(ph.nextSibling !== cs[i]){
            cont.insertBefore(ph, cs[i]);
          }
          insertado = true;
          break;
        }
      }
    }
    if(!insertado && cs.length){
      if(ph.previousSibling !== cs[cs.length - 1]){
        cont.insertBefore(ph, cs[cs.length - 1].nextSibling);
      }
    }
  }

  function onPointerUp(ev){
    document.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerup", onPointerUp);
    document.removeEventListener("pointercancel", onPointerUp);
    document.body.classList.remove("arrastrando-liscaja");

    if(arrastrando && ph){
      lisArrUlt = Date.now();
      caja.classList.remove("arrastrando");
      caja.removeAttribute("style");
      cont.insertBefore(caja, ph);
      ph.remove();
      lisGuardarOrdenDOM();
      setTimeout(function(){ lisArrActivo = null; }, 150);
    } else {
      lisArrActivo = null;
    }
  }

  document.addEventListener("pointermove", onPointerMove, {passive: false});
  document.addEventListener("pointerup", onPointerUp);
  document.addEventListener("pointercancel", onPointerUp);
}

function lisPintar(){
  if(lisArrActivo) return;
  var c = $("sellistas"), d = movVista(lisCacheLeer()), prev = c.scrollTop;   // {gracia}: con lo recien votado
  c.textContent = "";
  c.classList.remove("una");
  if(!d || !d.listas || !d.listas.length){
    // 2095 paso 1: se fue el cartel `todavía no bajaron las listas`. sin cache (la primera vez en este equipo) no
    // hay nada que mostrar todavia: queda la linea de actividad, que se va sola cuando entra el primer json
    var v = document.createElement("div"); v.className = "lisvacio";
    v.textContent = "bajando las listas…";
    c.appendChild(v);
    return;
  }
  var ordG = null;
  try{
    var s = localStorage.getItem("claudio_orden_listas");
    if(s) ordG = JSON.parse(s);
  }catch(x){}
  if(!ordG && d.orden_listas && Array.isArray(d.orden_listas)) ordG = d.orden_listas;
  if(ordG && Array.isArray(ordG)){
    var mapa = {};
    d.listas.forEach(function(f){ mapa[f.clave] = f; });
    var ordenadas = [];
    ordG.forEach(function(k){ if(mapa[k]){ ordenadas.push(mapa[k]); delete mapa[k]; } });
    d.listas.forEach(function(f){ if(mapa[f.clave]) ordenadas.push(f); });
    d.listas = ordenadas;
  }
  if(lis.aviso) c.appendChild(lisLinea("lisaviso", lis.aviso));   // 2143: nunca una lista en blanco, pero se avisa
  c.appendChild(lisArroba());   // 2224 {follow}: el campo `@` con el boton `follow`, arriba de las listas
  d.listas.forEach(function(f){ c.appendChild(lisCaja(f)); });
  // 2078 {home} paso 4: volver del votador cae en la MISMA posicion de scroll de la que salio (`lis.scroll`, de un
  // solo uso); un repintado de rutina (el poll de `selBoton`) no mueve el scroll de donde esta
  var y = lis.scroll || prev;
  lis.scroll = 0;
  if(y) try{ c.scrollTop = y; }catch(x){}
}
// ---------- 2224 {follow} + 6632 {buscador-perfil-instatinder}: buscador de usuario en la home de `instatinder` ----------
// al ingresar una cuenta (`@usuario`, `usuario` o link al perfil) abre su ficha de perfil en el votador con las
// acciones correspondientes a la lista a la que pertenece, o con las acciones de `candidata` si no figura en ninguna.
var lisArr = {texto: "", cl: "", valor: "", mandando: false};
function lisLimpiarUsuario(raw){
  var s = String(raw || "").trim();
  var m = s.match(/(?:https?:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9._]{1,30})(?:[/?#]|$)/i);
  if(m) return m[1].toLowerCase();
  var u = s.replace(/^@+/, "").trim().toLowerCase();
  return /^[a-z0-9._]{1,30}$/.test(u) ? u : "";
}
function lisArroba(){
  var w = document.createElement("div"); w.className = "lisarroba";
  var fila = document.createElement("div"); fila.className = "lisarrfila";
  var at = document.createElement("span"); at.className = "lisarrat"; at.textContent = "@";
  var inp = document.createElement("input"); inp.type = "text"; inp.className = "lisarrinp"; inp.id = "lisarrinp";
  inp.placeholder = "usuario de instagram"; inp.autocomplete = "off"; inp.autocapitalize = "none"; inp.spellcheck = false;
  inp.value = lisArr.valor; inp.setAttribute("aria-label", "usuario de instagram para abrir su perfil");
  inp.addEventListener("input", function(){ lisArr.valor = inp.value; });
  inp.addEventListener("keydown", function(e){
    if(e.key === "Enter" && !e.isComposing && e.keyCode !== 229){ e.preventDefault(); lisArrMandar(); }
  });
  var b = document.createElement("button"); b.type = "button"; b.className = "lisarrbtn"; b.textContent = "abrir";
  b.title = "abrir el perfil de ese usuario con las acciones de su lista (o de candidata si no está en ninguna)";
  b.disabled = !!lisArr.mandando;
  b.addEventListener("click", lisArrMandar);
  fila.appendChild(at); fila.appendChild(inp); fila.appendChild(b);
  w.appendChild(fila);
  var m = document.createElement("div"); m.className = "lisarrmsg" + (lisArr.cl ? " " + lisArr.cl : ""); m.id = "lisarrmsg";
  m.textContent = lisArr.texto;
  w.appendChild(m);
  return w;
}
function lisArrPintar(texto, cl){
  lisArr.texto = texto || ""; lisArr.cl = cl || "";
  var m = $("lisarrmsg"); if(m){ m.textContent = lisArr.texto; m.className = "lisarrmsg" + (cl ? " " + cl : ""); }
  var b = document.querySelector("#sellistas .lisarrbtn"); if(b) b.disabled = !!lisArr.mandando;
}
function lisArrMandar(){
  var raw = String(lisArr.valor || "").trim();
  if(!raw){ lisArrPintar("escribí el arroba primero", "lisarrmal"); return Promise.resolve(false); }
  var u = lisLimpiarUsuario(raw);
  if(!u){ lisArrPintar("`" + raw + "` no es un usuario de instagram", "lisarrmal"); return Promise.resolve(false); }
  if(lisArr.mandando) return Promise.resolve(false);
  lisArr.mandando = true;
  lisArrPintar("abriendo @" + u + "…", "");
  return lisAbrirCuenta(u).then(function(ok){
    lisArr.mandando = false;
    if(ok){
      lisArr.valor = "";
      var i = $("lisarrinp"); if(i) i.value = "";
      lisArrPintar("", "");
    } else {
      lisArrPintar("no se pudo abrir @" + u, "lisarrmal");
    }
    return ok;
  }).catch(function(e){
    lisArr.mandando = false;
    lisArrPintar("no se pudo abrir @" + u + (e && e.message ? " (" + e.message + ")" : ""), "lisarrmal");
    return false;
  });
}
// 1605 {vista} paso 3: cuantas tarjetas tiene AHORA el votador de esa lista, con el mismo codigo que la apertura
// (`tjFilaFiltrada`). devuelve `null` = "no se sabe": ahi manda el numero del server, que es el de la lista entera.
// no se sabe cuando la lista no se vota (`activa`, `ignorada`: su numero es la gente), cuando el server todavia no
// sirvio la fila de ese proceso, y cuando la fila se vuelve a pedir al abrir (`arranque`, `dejar de seguir`: la
// 1975 arma la fila recien ahi, asi que lo que hay cargado no dice nada).
// la EXCEPCION del guardian: `super candidatas` es una lista VIRTUAL y su caja sigue diciendo el total del ranking
// (1959/2134), nunca el tamaño de la tanda que bajo el proceso.
function lisVotables(f){
  if(!f) return null;
  // 1625 {votador}: la lista VIRTUAL (`super candidatas`) no tiene fila propia en el cliente (su filtro es el
  // ranking, que vive en el server), asi que el server manda `votables` ya contado. sin eso la caja decia `1999` y
  // el toque abria el votador en blanco
  if(f.virtual) return (typeof f.votables === "number") ? f.votables : null;
  if(!f.proceso) return null;
  if(selArranca(f.proceso) && !cacheTiene(f.proceso, f.clave)) return null;
  var e = (sel.abiertas || []).filter(function(a){ return a.coleccion === f.proceso; })[0];
  if(!e) return null;
  var n = tjFilaFiltrada(e, f.clave).length;
  if(!n && !cacheTiene(f.proceso, f.clave) && String(e.lista || "") !== String(f.clave) &&
     ((typeof e.pendientes === "number" && e.pendientes > (e.candidatas || []).length) ||
      (e.circular === false && tjListaCircular(f.clave) && f.proceso !== "ig-embudo"))) return null;
  return n;
}
// el numero del renglon de arriba de la caja. el server manda (es el total de la lista, que es lo que el votador
// continuo recorre: la fila rota y pide mas, 2140), con UNA correccion: si la fila de esa lista esta cargada y no
// tiene una sola tarjeta para votar, la caja no puede seguir diciendo un numero que el votador no va a mostrar.
// {home} paso 1 (facundo, 2026-09-22: "las listas tienen que mostrar el numero automaticamente! para mostrar un
// numero erroneo prefiero no muestres nada"): `null` = no se sabe, y entonces la caja sale SIN numero.
// el numero es SIEMPRE el que calcula el server (`ig_listas.armar`, cero tokens, cuenta la gente de esa lista en
// `embudo.json`); aca no se deduce ni se corrige nada. dos razones para no mostrarlo:
//   - el json no trae `n` (una lista nueva, un json a medias)
//   - lo que se esta pintando ya esta VIEJO: es la cache del equipo (la primera pintada, antes de que vuelva el
//     pedido) o el server hace rato que no contesta (`LIS_NUM_VIEJO` = 5 refrescos seguidos sin respuesta)
// lo que se fue: la "correccion" de la 1605, que pintaba `0` cuando la FILA del votador no tenia tarjetas. una
// lista con 149 personas y la fila sin cargar decia `0`, que es exactamente el numero erroneo de arriba. el dato
// sigue estando: la nota "sin tarjetas para votar ahora" de abajo de la caja, que ahora es la unica que lo dice.
// lo que NO decide esto es `lis.aviso`: un pedido que no volvio hace 10 segundos no vuelve viejo al numero que ya
// estaba (para eso esta el renglon de la 2143 arriba de las cajas, que dice que es lo ultimo que bajo).
var LIS_NUM_VIEJO = 300000;   // ms: mas viejo que esto, lo que se esta viendo no dice numeros
function lisFresco(){
  if(!lis.cacheTs) return !!lis.ts;                // sin marca, solo si lo que hay entro en esta sesion
  return Date.now() - lis.cacheTs < LIS_NUM_VIEJO;
}
function lisNum(f){
  if(!f || typeof f.n !== "number") return null;
  return lisFresco() ? f.n : null;
}
function lisCaja(f){
  var caja = document.createElement("div"); caja.className = "liscaja";
  caja.setAttribute("data-lista", f.clave);
  // 2134 {supervirtual}: la lista VIRTUAL (`super candidatas`) es una tarjeta mas de la home, con el mismo molde
  // de la 2087 y la 2035; el amarillo del nombre es lo unico que la distingue (su gente no se movio del embudo)
  if(f.virtual){ caja.classList.add("virt"); caja.setAttribute("data-virtual", "1"); }
  var h = document.createElement("div"); h.className = "listit";
  var t = document.createElement("span"); t.className = "lisnom"; t.textContent = f.titulo || f.clave;
  h.appendChild(t);
  var num = lisNum(f);   // {home} paso 1: o el numero del server, o NINGUN numero
  if(num !== null){
    var n = document.createElement("span"); n.className = "lisn"; n.textContent = String(num);
    h.appendChild(n);
  }
  // 3560 {drag-handle} (facundo, 2026-10-12): iconito de agarradera en la barra de titulo. solo se arrastra desde aca,
  // el resto de la caja queda libre para scrollear en el celular sin mover listas
  var handle = document.createElement("span");
  handle.className = "lishandle";
  handle.setAttribute("role", "button");
  handle.setAttribute("tabindex", "0");
  handle.setAttribute("aria-label", "arrastrar para reordenar " + (f.titulo || f.clave));
  handle.setAttribute("title", "arrastrar para reordenar");
  handle.innerHTML = '<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false">' +
    '<circle cx="7" cy="5" r="1.5"/><circle cx="13" cy="5" r="1.5"/>' +
    '<circle cx="7" cy="10" r="1.5"/><circle cx="13" cy="10" r="1.5"/>' +
    '<circle cx="7" cy="15" r="1.5"/><circle cx="13" cy="15" r="1.5"/></svg>';
  handle.addEventListener("pointerdown", function(e){
    e.stopPropagation();
    iniciarArrastreCaja(caja, e, f);
  });
  handle.addEventListener("click", function(e){
    e.stopPropagation();
  });
  h.appendChild(handle);
  caja.appendChild(h);
  // 2095 {instatinder} pasos 5, 6 y 7 (facundo, 2026-09-18: "toco following y lo primero que veo es una que es de
  // `follow request sent`, asi que aca hay algo mal"): tocar una lista YA NO abre el votador de su proceso. varias
  // listas comparten proceso (`following`, `follow request sent` y `activar` son las tres `me arrepentí`), asi que
  // abrir el proceso mostraba gente de OTRA lista, y una lista sin fila abierta caia en `selVotar` (el votador de
  // otro proceso: tocar `candidata` abria `dejar de seguir`). ahora tocar una lista abre SU PROPIA LISTA (la
  // sub-vista `una`, con su gente y nada mas) y de ahi sale el votador, filtrado a esa lista. asi TODAS las listas
  // se abren, tambien las que no se votan (`activa`, `ignorada`), que es de donde se saca gente del ignore (paso 6).
  // 2113 {listavotador} paso 1 (facundo, 2026-09-19: "el votador de la lista no es continuo! tiene que poder mover
  // de derecha a izquierda y enviar o cancelar si toco en votar la lista. la vista que hay ahora esta ok si toco en
  // una persona en particular"): el toque en la LISTA vuelve a abrir el votador continuo, pero con lo que arreglo la
  // 2095 intacto: la fila va FILTRADA a esa lista (`f.clave`), nunca la del proceso entero. la sub-vista `una` (la
  // grilla de gente) sigue existiendo y es el plan B: la lista que no se vota (`activa`, `ignorada`, sin `proceso`)
  // y la que todavia no tiene fila armada abren su gente, y desde ahi cada persona entra al votador de esa lista
  // parada en ella (1729 {votador}; su cartita queda de plan B).
  if(true){
    // 2087 {resume-3} (facundo, 2026-09-18: "quiero poder tocar en cualquier lugar del cuadrado, no solo el
    // titulo"): el `toca` y el click pasan del renglon `h` al CUADRADO ENTERO, asi el titulo, el `lisporque`, el
    // `lisgrande` y el fondo abren el mismo votador. lo de adentro que tiene su propia accion (un chip, la `ficha`,
    // el anillo de story) corta la burbuja
    caja.classList.add("toca");
    caja.setAttribute("role", "button");
    caja.setAttribute("tabindex", "0");
    caja.setAttribute("title", "abrir `" + (f.titulo || f.clave) + "`");
    if(f.proceso) caja.setAttribute("data-proceso", f.proceso);
    var abrirCaja = function(ev){
      if(ev && ev.target && ev.target.closest && ev.target.closest(".lishandle")) return;
      if(lisArrActivo || (Date.now() - lisArrUlt < 250)) return;
      lisTocar(f);
    };
    caja.addEventListener("click", abrirCaja);
    caja.addEventListener("keydown", function(ev){
      if(ev.target !== caja) return;   // el enter de un chip es del chip
      if(ev.key !== "Enter" && ev.key !== " " && ev.key !== "Spacebar") return;
      ev.preventDefault(); abrirCaja();
    });
  }
  var pq = document.createElement("div"); pq.className = "lisporque"; pq.textContent = f.porque || "";
  caja.appendChild(pq);
  // 2244 {superranking} paso 2: una lista que quedo vacia por algo que se puede arreglar lo DICE en su tarjeta
  // (nunca vacia y callada). la frase y el numero los redacta el server (`ig_super.por_que_vacia`)
  if(f.aviso && f.aviso.motivo) caja.appendChild(lisLinea("lisnota", f.aviso.motivo));
  // 1605 {vista} paso 3: la lista que tiene gente pero ninguna tarjeta lista para votar tampoco se queda callada.
  // {home} paso 1: el numero de arriba ya NO dice `0` (ese era el numero erroneo), asi que este renglon es el
  // unico que lo cuenta: hay gente, no hay tarjetas, y el toque igual abre algo (su gente), que es el piso
  else if(f.n && lisVotables(f) === 0)
    caja.appendChild(lisLinea("lisnota", "sin tarjetas para votar ahora: el toque abre su gente"));
  // 2247 {botones} paso 3 (facundo, 2026-09-19: "no es lo mismo votar toda la lista que votar una tarjeta
  // individualmente"): abajo del `por que` va lo que se puede aplicar a la LISTA ENTERA. el toque en el cuadrado
  // sigue abriendo el votador (2113): estos chips cortan la burbuja, como el resto de lo que tiene accion propia.
  // nada se escribe aca: abren el modal de siempre, con el comando exacto a la vista y UNA caja verde `dale`.
  if((f.masivo || []).length) caja.appendChild(lisMasivos(f));
  // una lista grande NO nombra a nadie: por que estan ahi y cuantos son, y nada mas (facundo)
  if(f.grande){
    var g = document.createElement("div"); g.className = "lisgrande";
    g.textContent = "son " + f.n + ": demasiados para nombrarlos acá";
    caja.appendChild(g);
    return caja;
  }
  // 2035 {columnas}: la gente de una lista chica va como una TIRA de fotitos redondas con el `@` abajo, no una
  // fila por persona; 1729 {votador}: tocar una entra al votador de esta lista parado en ella
  var gente = f.gente || [];
  if(gente.length){
    var tira = document.createElement("div"); tira.className = "listira";
    gente.forEach(function(p){ tira.appendChild(lisFila(p, f)); });
    caja.appendChild(tira);
  }
  return caja;
}
function lisFila(p, f){
  var fila = document.createElement("div"); fila.className = "lisfila lischip";
  fila.setAttribute("data-persona", p.id);
  // 1729 {votador} (facundo, 2026-09-22): el chip de una persona ENTRA AL VOTADOR de su lista, parado en ELLA.
  // reemplaza el toque de la 2095 paso 7 (que abria su cartita) sin duplicar un solo handler ni un solo boton:
  // el unico camino al votador sigue siendo `lisVotar`, el mismo que usan el toque en la lista (2113) y el boton
  // `votar esta lista` (2095 paso 5), asi que el filtro por lista, el origen del back y el plan B son los de
  // siempre. `p` se le pasa para que `tjIr` arranque la fila en esa persona (2078: la fila rota, no se recorta).
  // la CARTITA no se fue: `lisVotar` la abre igual cuando esa lista no se vota (`activa`, `ignorada`, sin
  // `proceso`) o cuando la persona no esta en la fila de hoy (1605 {piso}: el toque nunca queda en la nada).
  fila.classList.add("toca");
  fila.setAttribute("role", "button");
  fila.setAttribute("tabindex", "0");
  fila.setAttribute("title", "@" + p.cuenta + ": votarla en `" + ((f || {}).titulo || (f || {}).clave || "") + "`");
  var abrir = function(ev){
    if(ev && ev.stopPropagation) ev.stopPropagation();   // 2087: el cuadrado entero abre la lista
    // caso 36 {stories} (2026-10-11): un chip CON anillo de story abre la story, no el votador. el aro de la 2081
    // era solo la foto (56 px con 3 px de aro): el toque que caia en el borde del chip (los 4 px de cada lado, el
    // `gap` y el margen de la cuenta) burbujeaba a este handler y abria el votador de la lista. ahora el chip entero
    // es la zona del aro mientras haya story viva: el votador de esa persona queda en su `@cuenta` (abajo) y en la
    // lista misma (2113). `fila.__story` lo deja `stAnillo` y se apaga si el repintado saca el aro.
    if(fila.__story && !(ev && ev.target && ev.target.closest && ev.target.closest(".liscuenta"))) return stAbrir(p);
    // sin la fila de la lista no hay votador posible: queda su cartita, como antes
    if(!f) return lisCartita(p);
    // el back: desde la grilla de gente (`una`) se vuelve a esa grilla, desde la home se vuelve a la home (2113)
    return lisVotar(f, p, lis.sub === "una" ? "una" : "home");
  };
  fila.addEventListener("click", abrir);
  fila.addEventListener("keydown", function(ev){
    if(ev.key !== "Enter" && ev.key !== " " && ev.key !== "Spacebar") return;
    ev.preventDefault(); abrir(ev);
  });
  var fo = document.createElement("div"); fo.className = "lisfoto";
  if(p.foto) bajarImagen(p.foto).then(function(url){
    var im = document.createElement("img"); im.alt = ""; im.src = url; fo.appendChild(im);
  }).catch(function(){});
  // 2081 {stories}: el anillo (solo si el server mando `story`, o sea solo `activar` y `activa`). tocarlo abre la
  // story adentro del board y corta la burbuja. caso 36: el chip ENTERO pasa a ser la zona del aro (ver `abrir`):
  // solo el `@cuenta` sigue siendo el votador, y el `title` del chip lo dice
  if(stAnillo(fo, p)){
    fila.__story = true;
    fila.classList.add("lischip-story");
    fila.setAttribute("title", "ver la story de @" + p.cuenta + " (la cuenta de abajo la vota)");
  }
  fila.appendChild(fo);
  var cu = document.createElement("span"); cu.className = "liscuenta"; cu.textContent = "@" + p.cuenta;
  if(fila.__story) cu.setAttribute("title", "@" + p.cuenta + ": votarla en `" + ((f || {}).titulo || (f || {}).clave || "") + "`");
  fila.appendChild(cu);
  return fila;
}
function lisFilaDe(p){
  if(!p) return null;
  var cl = p.lista || (p.ficha && p.ficha.titulo_lista) || "";
  var d = lisCacheLeer();
  var filas = ((d || {}).listas) || [];
  for(var i = 0; i < filas.length; i++){
    if(filas[i].clave === cl || (cl && filas[i].titulo === cl)) return filas[i];
    var gente = filas[i].gente || [];
    for(var j = 0; j < gente.length; j++){
      if(String(gente[j].id) === String(p.id) || (p.cuenta && gente[j].cuenta === p.cuenta)) return filas[i];
    }
  }
  var colDef = (typeof LIS_PROCESOS_LISTA === "object" && LIS_PROCESOS_LISTA[cl]) || "ig-embudo";
  return cl ? {clave: cl, lista: cl, titulo: cl, proceso: colDef} : {clave: "candidata", lista: "candidata", titulo: "candidata", proceso: "ig-embudo"};
}
// caso 21 {votador} (2026-10-11): VOTADOR UNICO. tocar una persona entra SIEMPRE al votador de su lista, parado en
// ella (1729). la cartita de la 1948 (`lisFicha`, el modal lateral con la ficha y sus acciones) y el modal de la
// frase de accion (`lisAccionModal`) ya no se abren desde aca: el parche anterior derivaba a `lisVotar` pero dejaba
// `if(p.ficha && p.acciones) return lisFicha(p)` adelante, y como el server manda `ficha` + `acciones` para TODA
// persona (`ig_listas.ficha` / `.acciones`), en la practica seguia abriendo la ficha vieja. ademas una lista sin
// `proceso` (`activa`, `ignorada`) hacia `lisVotar` -> `lisCartita` -> `lisVotar`... sin fin: ahora esa lista se vota
// con el proceso del embudo y el pie sale de `tjBotonesSpec` (los botones de la lista si el server los mando, si
// no la red de abajo de `TJ_PROCS`). `movPersona` sigue primero ({gracia}: la lista NUEVA, no la del json viejo).
var LIS_PROCESO_DEFAULT = "ig-embudo";
function lisCartita(p){
  if(!p) return false;
  p = movPersona(p);   // {gracia}: la ficha dice la lista NUEVA, no la que trae el json viejo del server
  var f = lisCompletarFilaBotones(lisFilaDe(p));
  // una lista que el server no vota (sin `proceso`) se vota igual: copia, nunca se toca la fila cacheada
  if(!f.proceso) f = Object.assign({}, f, {proceso: LIS_PROCESO_DEFAULT});
  return lisVotar(f, p, "una");
}
// ---------- 2095 {instatinder} pasos 5, 6 y 7: la sub-vista `una`, UNA lista con SU gente ----------
// la home (2078) sigue siendo la grilla de listas; tocar una entra ACA: el titulo de la lista arriba, su gente en
// la misma grilla de chips de la 2035 (1729 {votador}: tocar una entra al votador de esta lista, parado en
// ella) y, si la lista se vota, el boton
// `votar esta lista`, que abre el votador FILTRADO a esta lista (nunca la fila entera del proceso, que mezcla
// varias). la gente entera de una lista grande no viaja en `listas.json` (serian megas de fichas): la trae la lan
// en el momento (`listas/<clave>.json`, cero tokens). sin lan queda lo que ya vino en el json.
var LIS_UNA_MAX = 120;
function lisEntrar(f, fresco){
  if(!f) return false;
  try{ lis.scroll = $("sellistas").scrollTop; }catch(x){ lis.scroll = 0; }
  lis.sub = "una";
  // 1605 {piso}: el motivo que dejo `tinderAbrirCol` es de ESTA lista y de este toque (entrar a otra no lo arrastra)
  var piso = lis.piso && lis.piso.clave === f.clave ? lis.piso.motivo : null;
  lis.piso = null;
  lis.una = {clave: f.clave, f: f, gente: (f.gente || []).slice(), n: f.n, entera: !f.grande, bajando: false,
             piso: piso, fallo: false};
  lisModoUna();
  lisUnaPintar();
  lisUnaBajar(f.clave);
  // 2143: abrir una lista pide fresco (lo cacheado ya esta pintado): los conteos y el `porque` se repintan con lo
  // que conteste el server, sin que facundo tenga que hacer un refresco duro
  lisBajar(true).then(function(){ if(lis.sub === "una") lisUnaPintar(); });
  lisRefrescar();
  tjFull();   // 2405 {tarjeta} paso 1: la grilla de una lista NO es la tarjeta: la barra de iconos se ve
  selBoton();
  return true;
}
// el molde de la home, con UNA diferencia: la cabecera vuelve a su renglon (el titulo dice en que lista estas) y
// el back grande de la 2002 esta a la vista, para volver a la grilla de listas
function lisModoUna(){
  $("selmodal").classList.add("pantalla", "home");
  $("selmodal").classList.remove("sintit");
  var pie = document.querySelector("#selmodal .selpie");
  if(pie) pie.classList.add("oculta");
  $("sellista").classList.add("oculta");
  $("seltarjeta").classList.add("oculta");
  $("selacciones").classList.add("oculta"); $("selextras").classList.add("oculta");   // 2247
  $("selficha").classList.add("oculta");   // 2051 paso 4
  $("selnota").classList.add("oculta");    // 2170 {foto-2}: la nota vive en el votador
  $("seltxt").classList.add("oculta");
  var b = document.querySelector("#selmodal .selbtns");
  if(b) b.classList.add("oculta");
  $("sellistas").classList.remove("oculta");
  var bk = $("selback");
  bk.classList.remove("oculta"); bk.classList.remove("apagado");
  lisXVer(true);   // {home} paso 5: adentro de una lista si hay `✕`, y cierra ESA lista
  capaMostrar("selmodal");
  vistaPoner("tinder");
}
function lisUnaFila(){
  var u = lis.una;
  if(!u) return null;
  var d = lisCacheLeer();
  // la fila fresca del json (el refresco de atras pudo cambiar el numero); si no esta mas, la ultima que se vio
  var f = (((movVista(d) || {}).listas) || []).filter(function(x){ return x.clave === u.clave; })[0];
  return f || u.f;
}
// 1605 {piso} (facundo, 2026-09-21, orden 1607: "tocar una lista NUNCA puede dejar la pantalla vacia o cerrada").
// las dos razones por las que el votador de una lista no abre se leen distinto, y ninguna de las dos es una
// pantalla en negro: `vacia` = el server contesto y no hay una sola tarjeta para votar, `error` = el pedido no
// volvio (sin lan, http o json roto). si ademas hay gente cargada, la linea dice que es lo que se esta viendo.
function lisPisoTexto(motivo, hayGente, n){
  if(motivo === "error")
    return hayGente ? "no se pudo leer la lista: te muestro lo último que bajó" : "no se pudo leer la lista";
  // 2026 {vista}: la lista TIENE gente; el que contesto es otro server. nunca decir que no hay nadie cuando el
  // numero de la home dice que hay: lo que falta es la via, y la pantalla lo dice con el numero real adelante
  if(motivo === "sinvia")
    return (n ? "son " + n + ", pero las" : "las") + " listas de instagram las tiene el server de casa" +
           (lan.base && lan.via !== "lan" ? " y estás hablando por `" + lan.via + "`" : "") +
           ": desde acá no se puede votar";
  if(hayGente) return "no hay nadie para votar en esta lista hoy: te muestro su gente";
  // la lista que el server dice que tiene gente (`n`) no esta vacia: lo que no hay es nada para votar AHORA
  return n ? "no hay nadie para votar en esta lista hoy" : "no hay nadie en esta lista hoy";
}
function lisUnaPintar(){
  var c = $("sellistas"), u = lis.una, f = lisUnaFila();
  if(!u || !f) return false;
  c.textContent = "";
  c.classList.add("una");
  $("seltitulo").textContent = f.titulo || f.clave;
  var numU = lisNum(f);   // {home} paso 1: adentro de la lista, el mismo criterio que en la home
  $("selcuenta").textContent = numU === null ? "" : String(numU);
  var cab = document.createElement("div"); cab.className = "lisunacab";
  if(lis.aviso) cab.appendChild(lisLinea("lisaviso", lis.aviso));   // 2143
  // 1605 {piso}: el toque que no pudo abrir el votador termina ACA, y lo primero que se lee es que paso. la vista
  // sigue abierta, con su back y su `✕`: el piso es que facundo nunca se quede mirando una pantalla muda.
  var gente = movGente(f, u.gente || []);   // {gracia}: la que facundo acaba de mover ya no esta (o ya esta)
  var piso = u.piso ? lisPisoTexto(u.piso, gente.length > 0, f.n || 0) : "";
  if(piso) cab.appendChild(lisLinea("lispiso", piso));
  if(f.porque) cab.appendChild(lisLinea("lisporque", f.porque));
  // 2244 {superranking} paso 2: el motivo de una lista vacia, tambien adentro (y con el numero de lecturas)
  var avSuper = (u.aviso && u.aviso.motivo ? u.aviso : (f.aviso && f.aviso.motivo ? f.aviso : null));
  if(avSuper) cab.appendChild(lisLinea("lisnota", avSuper.motivo));
  // 2095 paso 5: el votador sale de ACA, y abre la fila de ESTA lista (`f.clave`), no la del proceso entero
  if(f.proceso && (f.n || !avSuper)){
    var vb = moldeBoton({tipo: "caja", clase: "lisvotar", txt: "votar esta lista", accion: function(){ lisVotar(f, null); }});
    vb.setAttribute("data-proceso", f.proceso);
    vb.setAttribute("title", "abrir el votador con la gente de `" + (f.titulo || f.clave) + "`");
    cab.appendChild(vb);
  }
  c.appendChild(cab);
  if(!gente.length){
    // sin gente todavia: la trae la lan. una lista grande sin lan se queda con lo que diga el server
    // 2244: si ya se dijo POR QUE esta vacia, no se repite un "no hay nadie acá" que no aporta nada
    // 1605 {piso}: y la linea del piso, que ya esta arriba, tampoco se repite. la lectura que no volvio
    // (`u.fallo`: 404 del buzon, json sin `gente`, red caida) dice eso y no "no hay nadie", que seria mentira
    if(u.bajando) c.appendChild(lisLinea("lisvacio", "buscando la gente de la lista…"));
    else if(!(avSuper && !f.n) && !piso)
      // 2026 {vista}: la gente de una lista grande la sirve el server de casa (`listas/<clave>.json`); por la nube
      // eso es un 404 y la lista quedaba muda. si la fila de su proceso tambien vino sin tarjetas, es la via
      c.appendChild(lisLinea("lisvacio",
                             u.fallo ? (f.proceso && selSinFila(f.proceso) ? lisPisoTexto("sinvia", false, f.n || 0)
                                                                          : "no se pudo leer la lista") :
                             (f.n ? "son " + f.n + ": no pude traer la lista entera (sin lan)" :
                              "no hay nadie en esta lista hoy")));
    return true;
  }
  var tira = document.createElement("div"); tira.className = "listira lisunatira";
  gente.forEach(function(p){ tira.appendChild(lisFila(p, f)); });
  c.appendChild(tira);
  if((f.n || 0) > gente.length) c.appendChild(lisLinea("lisgrande", "son " + f.n + ": te muestro " + gente.length));
  var y = lis.unaScroll || 0; lis.unaScroll = 0;
  if(y) try{ c.scrollTop = y; }catch(x){}
  return true;
}
// la gente entera de una lista, por la lan (`listas/<clave>.json`, lo arma `ig_listas.una`, cero tokens). el buzon
// no la tiene: ahi el 404 deja lo que ya habia, sin cartel de error
function lisUnaBajar(clave){
  var u = lis.una;
  if(!u || u.clave !== clave) return Promise.resolve(false);
  u.bajando = true;
  return api("GET", "/repos/" + REPO + "/contents/listas/" + encodeURIComponent(clave) + ".json", null, null,
             "application/vnd.github.raw+json").then(function(r){
    var j = r && r.json;
    // 1605 {piso}: el 404 del buzon y el json sin `gente` tampoco trajeron la lista: la vista lo dice, no inventa
    // un "no hay nadie" que seria mentira
    if(!j || !j.gente){ if(lis.una && lis.una.clave === clave) lis.una.fallo = true; }
    if(!j || !j.gente || !lis.una || lis.una.clave !== clave) return false;
    lis.una.gente = (j.gente || []).map(limpiarPersonaSinDms); lis.una.entera = !!j.entera; lis.una.bajando = false; lis.una.fallo = false;
    lis.una.aviso = j.aviso || null;   // 2244: el motivo de la lista vacia, fresco del server
    if(lis.sub === "una") lisUnaPintar();
    return true;
  }).catch(function(){
    if(lis.una && lis.una.clave === clave) lis.una.fallo = true;   // 1605 {piso}
    return false;
  }).then(function(r){
    if(lis.una && lis.una.clave === clave){
      lis.una.bajando = false;
      if(lis.sub === "una" && !lis.una.gente.length) lisUnaPintar();
    }
    return r;
  });
}
// volver de una lista a la grilla de listas (el back grande de la 2002 y el `esc`)
function lisAHome(){
  lis.una = null;
  return lisAbrir();
}
// 2113 {listavotador} paso 1: el toque en una lista de la home. lo que facundo quiere ver es el TINDER de esa
// lista; la grilla de gente queda como plan B de la lista que no se vota o que todavia no tiene fila armada.
// `lisVotar` es el unico camino al votador (pone el filtro de la 2095 y el origen del back), asi que este toque
// no duplica nada: le pasa `desde: "home"` para que el `←` sin nada que deshacer vuelva a la home, no a la grilla.
function lisTocar(f){
  if(!f) return false;
  // 2244: una lista vacia con aviso abre SU vista (donde esta el motivo entero), nunca un votador sin tarjetas
  if(!f.n && f.aviso) return lisEntrar(f);
  if(!f.proceso) return lisEntrar(f);   // `activa`, `ignorada`: no se votan, se miran (paso 5)
  return lisVotar(f, null, "home");
}
// volver del votador: a la lista de la que salio (paso 5), y si no salio de ninguna, a la home
// 2113: si el votador salio del toque en la home (no de la grilla de gente), volver es volver a la home
function lisVolver(){
  var o = lis.origen;
  if(o && o.desde === "home"){ lis.origen = null; return tinderHome(); }
  if(o && o.lista){
    var d = lisCacheLeer(), f = ((d || {}).listas || []).filter(function(x){ return x.clave === o.lista; })[0];
    lis.origen = null;
    if(f){ lis.unaScroll = o.scroll || 0; return lisEntrar(f); }
  }
  return tinderHome();
}
function tjDePersona(p, f){
  if(!p) return null;
  var fch = p.ficha || {};
  var foto = p.foto || fch.foto || ((p.fotos || [])[0] || "");
  var bio = p.bio || fch.bio || "";
  var lista = (f && f.clave) || p.lista || fch.lista || "";
  var sup = p.sup || fch.sup || (f && f.clave === "super_candidatas" ? {puesto: 0} : null);
  var virt = p.virt || fch.virt || (f && f.clave ? [f.clave] : []);
  var fotos = (p.fotos && p.fotos.length) ? p.fotos.slice() : (foto ? [foto] : []);
  var sinFoto = !fotos.length && !!(p.sin_foto || fch.sin_foto);
  return {
    id: String(p.id),
    titulo: p.nombre || p.titulo || p.cuenta || fch.nombre || fch.cuenta || String(p.id),
    cuenta: p.cuenta || fch.cuenta || "",
    nombre: p.nombre || fch.nombre || "",
    foto: foto,
    fotos: fotos,
    sin_foto: sinFoto,
    foto_pendiente: !fotos.length && !sinFoto,
    _inyectada: true,
    privada: !!(fch.privada || p.privada),
    datos: (p.datos && p.datos.length) ? p.datos : (fch.datos || []),
    bio: bio,
    detalle: limpiarTextoSinDms(p.porque || p.detalle || fch.porque || ""),
    desde: p.desde || fch.desde || "",
    historial: (fch.historial && fch.historial.length) ? fch.historial : (p.historial || []),
    lista: lista,
    sup: sup,
    virt: virt,
    link: p.link || fch.link || (p.cuenta ? ("https://www.instagram.com/" + p.cuenta.replace(/^@/, "") + "/") : "")
  };
}
function tjInyectarPersona(col, p, f){
  if(!col || !p) return null;
  var listaClave = (f && f.clave) || sel.filtro || "";
  if(f && f.botones && f.botones.length) pieGuardar(col, listaClave, f);
  var c = tjDePersona(p, f);
  if(!c) return null;
  var prevCache = cacheTraer(col, listaClave);
  var existente = prevCache.filter(function(x){ return x && String(x.id) === String(c.id); })[0];
  var e = (sel.abiertas || []).filter(function(a){ return a.coleccion === col; })[0];
  if(!existente && e && e.candidatas){
    existente = e.candidatas.filter(function(x){ return x && String(x.id) === String(c.id); })[0];
  }
  if(existente){
    var fotosMerge = (c.fotos && c.fotos.length) ? c.fotos : (existente.fotos || []);
    var sinFotoMerge = !fotosMerge.length && !!(c.sin_foto || existente.sin_foto);
    var pFch = p.ficha || {};
    c = Object.assign({}, existente, c, {
      fotos: fotosMerge,
      foto: c.foto || existente.foto || (fotosMerge[0] || ""),
      sin_foto: sinFotoMerge,
      foto_pendiente: !fotosMerge.length && !sinFotoMerge,
      titulo: (p.nombre || p.titulo || pFch.nombre) ? c.titulo : (existente.titulo || c.titulo),
      datos: (c.datos && c.datos.length) ? c.datos : (existente.datos || []),
      bio: c.bio || existente.bio || "",
      historial: (c.historial && c.historial.length) ? c.historial : (existente.historial || []),
      _inyectada: true
    });
  }
  if(!e){
    e = {
      coleccion: col,
      titulo: (f && (f.proceso_titulo || f.titulo)) || col,
      modo: "tarjetas",
      continua: true,
      circular: tjListaCircular(listaClave),
      lista: listaClave || null,
      abierta: true,
      candidatas: [],
      pendientes: 1
    };
    if(f && f.botones){ e.botones = f.botones; e.extras = f.extras || []; e.mover = f.mover || null; }
    sel.abiertas = (sel.abiertas || []).concat([e]);
  } else if(f && f.botones){
    e.botones = f.botones; e.extras = f.extras || []; e.mover = f.mover || null;
    if(listaClave) e.lista = listaClave;
  }
  if(listaClave) delete salioSet(col, listaClave)[c.id];
  var fv = selLeer("fila", {});
  if(fv[col] && fv[col][c.id]){ delete fv[col][c.id]; selEscribir("fila", fv); }
  var mv = movDe(c.id);
  if(mv && mv.enviado && listaClave && String(mv.destino || "") !== String(listaClave)) movSacar(c.id);
  var yaEnFila = (e.candidatas || []).some(function(x){ return x && String(x.id) === String(c.id); });
  e.candidatas = yaEnFila
    ? (e.candidatas || []).map(function(x){ return (x && String(x.id) === String(c.id)) ? c : x; })
    : [c].concat((e.candidatas || []).filter(function(x){ return x && String(x.id) !== String(c.id); }));
  var yaEnCache = prevCache.some(function(x){ return x && String(x.id) === String(c.id); });
  var kCache = cacheClave(col, listaClave), fuera = salioSet(col, listaClave);
  if(!yaEnFila || yaEnCache){
    var csCache = (yaEnCache
      ? prevCache.map(function(x){ return (x && String(x.id) === String(c.id)) ? c : x; })
      : [c].concat(prevCache.filter(function(x){ return x && String(x.id) !== String(c.id); }))
    ).filter(function(x){ return x && !fuera[x.id]; });
    filaCache[kCache] = csCache;
    var mCache = selLeer("cache", {});
    mCache[kCache] = csCache.slice(0, FILA_CACHE_TOPE);
    selEscribir("cache", mCache);
  }
  return c;
}
// `desde` (2113): `"home"` si el votador lo abrio el toque en la tarjeta de la lista, `"una"` (el default) si lo
// abrio el boton `votar esta lista` de la grilla de gente. es lo que decide a donde vuelve el back del final.
function lisVotar(f, p, desde){
  try{ lis.scroll = $("sellistas").scrollTop; }catch(x){ lis.scroll = 0; }
  if(f){
    if(LIS_LISTAS_CUATRO.indexOf(f.clave) >= 0 && Array.isArray(f.botones) && f.botones.length < 4 && typeof lisBotonesPorLista === "function"){
      var bsDef = lisBotonesPorLista(f.clave);
      if(bsDef && bsDef.length) f = Object.assign({}, f, {botones: bsDef, extras: []});
    } else if(Array.isArray(f.extras) && f.extras.length){
      f = Object.assign({}, f, {extras: []});
    }
  }
  var col = f && f.proceso;
  // paso 4: de donde salio el votador, para que el back grande vuelva a ESA lista en la misma posicion de scroll
  lis.origen = col ? {col: col, lista: f ? f.clave : "", scroll: lis.unaScroll || lis.scroll,
                      desde: desde === "home" ? "home" : "una"} : null;
  // caso 21: una lista sin `proceso` con una persona tocada vuelve por `lisCartita`, que le pone el proceso del
  // embudo y entra de nuevo aca CON `col` (no cicla); sin persona no hay nada que votar
  if(!col) return p ? lisCartita(p) : false;
  // si el votador no puede abrirse en ella, el toque no deja un origen colgado: nunca abre la ficha vieja
  var carta = function(){ lis.origen = null; return lisEntrar(f); };
  // 3713: guardar los botones de la lista tambien al tocar el cuadrado de la lista (`p == null`), para que el
  // primer frame de cache tenga siempre los 4 botones de `following` antes de que vuelva el pedido fresco
  if(col && f && f.botones && f.botones.length) pieGuardar(col, f.clave, f);
  // 3528 {forzar-votador}: tocar cualquier chip individual inyecta a la persona al frente de la fila y
  // abre el votador de su lista con los botones correspondientes a ese grupo, destrabando la votacion
  if(p && col) tjInyectarPersona(col, p, f);
  // 2095 paso 5: el votador se abre FILTRADO a esta lista (`f.clave`): la fila del proceso mezcla varias
  return tinderAbrirCol(col, p && p.id, carta, f ? f.clave : "", f ? (f.titulo || f.clave) : "");
}
// 6730 {sin-boton-chico-nunca} + 6736 {follow-simple-y-mueve-solo}: todas las acciones de una lista viven en el pie como botones grandes y el follow dice solo `follow`.
var LIS_BOTONES_CANDIDATA = [
  {q: "ignorar", tipo: "bajar", texto: "ignore"},
  {q: "maybe", tipo: "maybe", texto: "move to maybe"},
  {q: "queda", tipo: "subir", texto: "move up to interested"},
  {q: "follow_ya", tipo: "follow", texto: "follow"}
];
var LIS_EXTRAS_CANDIDATA = [];
var LIS_BOTONES_SUPER = [
  {q: "ignorar", tipo: "bajar", texto: "ignore"},
  {q: "maybe", tipo: "maybe", texto: "maybe"},
  {q: "queda", tipo: "subir", texto: "interested"},
  {q: "follow_ya", tipo: "follow", texto: "follow"}
];
var LIS_BOTONES_MAYBE = [
  {q: "bajar", tipo: "bajar", texto: "ignore"},
  {q: "igual", tipo: "igual", texto: "keep in maybe"},
  {q: "subir", tipo: "subir", texto: "move up to interested"},
  {q: "follow_ya", tipo: "follow", texto: "follow"}
];
var LIS_EXTRAS_MAYBE = [];
var LIS_BOTONES_INTERESAN = [
  {q: "ignorar", tipo: "no", texto: "ignore"},
  {q: "bajar", tipo: "bajar", texto: "move down to maybe"},
  {q: "igual", tipo: "igual", texto: "keep in interested"},
  {q: "subir", tipo: "subir", texto: "follow"}
];
var LIS_EXTRAS_INTERESAN = [];
var LIS_BOTONES_FOLLOW_REQUEST_SENT = [
  {q: "bajar", tipo: "bajar", texto: "ignore"},
  {q: "igual", tipo: "igual", texto: "keep in follow request sent"},
  {q: "cortar", tipo: "no", texto: "cancel request + ignore"},
  {q: "a_activar", tipo: "subir", texto: "move up to activate"}
];
var LIS_BOTONES_FOLLOWING = [
  {q: "bajar", tipo: "bajar", texto: "ignore"},
  {q: "cortar", tipo: "no", texto: "unfollow + ignore"},
  {q: "igual", tipo: "igual", texto: "keep in following"},
  {q: "a_activar", tipo: "subir", texto: "move up to activate"}
];
var LIS_BOTONES_IGNORADA = [
  {q: "igual", tipo: "igual", texto: "keep in ignored"},
  {q: "mover_maybe", tipo: "maybe", texto: "move to maybe"},
  {q: "mover_interesan", tipo: "subir", texto: "move up to interested"},
  {q: "mover_candidata", tipo: "subir", texto: "move up to candidates"}
];
var LIS_EXTRAS_IGNORADA = [];
var LIS_PROCESOS_LISTA = {
  candidata: "ig-embudo",
  super: "ig-embudo",
  candidatais: "ig-embudo",
  interesan: "ig-seguir",
  maybe: "ig-maybe",
  new: "ig-maybe",
  limbo: "ig-maybe",
  limbo2: "ig-maybe",
  follow_request_sent: "ig-arrepentir",
  following: "ig-arrepentir",
  activar: "ig-arrepentir",
  following_not_followers: "ig-arrepentir",
  etiquetar_genero: "ig-genero"
};
function lisBotonesPorLista(clave){
  if(clave === "ignorada") return LIS_BOTONES_IGNORADA.slice();
  if(clave === "maybe") return LIS_BOTONES_MAYBE.slice();
  if(clave === "interesan") return LIS_BOTONES_INTERESAN.slice();
  if(clave === "follow_request_sent") return LIS_BOTONES_FOLLOW_REQUEST_SENT.slice();
  if(clave === "following") return LIS_BOTONES_FOLLOWING.slice();
  if(clave === "super") return LIS_BOTONES_SUPER.slice();
  if(clave === "candidata" || clave === "candidatais") return LIS_BOTONES_CANDIDATA.slice();
  return null;
}
function lisExtrasPorLista(clave){
  return [];
}
function lisCompletarFilaBotones(f){
  if(!f) return f;
  var fila = Object.assign({}, f);
  var cl = fila.clave || fila.lista || "";
  if(!fila.proceso && cl && LIS_PROCESOS_LISTA[cl]) fila.proceso = LIS_PROCESOS_LISTA[cl];
  var pi = fila.proceso ? pieTraer(fila.proceso, cl) : null;
  var faltaCuatro = LIS_LISTAS_CUATRO.indexOf(cl) >= 0 && fila.botones && fila.botones.length < 4;
  if(!fila.botones || !fila.botones.length || faltaCuatro){
    if(pi && pi.botones && pi.botones.length && !(LIS_LISTAS_CUATRO.indexOf(cl) >= 0 && pi.botones.length < 4)){
      fila.botones = pi.botones;
      if(!fila.mover) fila.mover = pi.mover || null;
    } else {
      fila.botones = lisBotonesPorLista(cl) || LIS_BOTONES_CANDIDATA.slice();
    }
  }
  fila.botones = normalizarBotonesFollow(fila.botones);
  fila.extras = [];
  return fila;
}
function lisAbrirHallada(f, p){
  if(!f || !p) return false;
  var fila = lisCompletarFilaBotones(f);
  if(!fila.proceso) fila.proceso = LIS_PROCESOS_LISTA[fila.clave] || "ig-embudo";
  return lisVotar(fila, p, "home");
}
function lisBuscarEnCache(cu, d){
  var filas = (((d || {}).listas) || []), hallada = null;
  filas.forEach(function(f){
    if(hallada || f.virtual || !f.proceso) return;
    var cs = cacheTraer(f.proceso, f.clave);
    for(var i = 0; i < cs.length; i++){
      if(cs[i] && String(cs[i].cuenta || "").replace(/^@/, "").toLowerCase() === cu){
        hallada = {f: f, p: cs[i]};
        break;
      }
    }
  });
  return hallada;
}
function lisAbrirCandidataFallback(cu, d){
  var enCache = lisBuscarEnCache(cu, d);
  if(enCache) return lisAbrirHallada(enCache.f, enCache.p);
  var filas = (((d || {}).listas) || []);
  var fBase = filas.filter(function(x){ return x && x.clave === "candidata"; })[0] || {};
  var pi = pieTraer("ig-embudo", "candidata");
  var fCand = Object.assign({
    clave: "candidata",
    lista: "candidata",
    sub: "",
    titulo: "candidates",
    proceso: "ig-embudo",
    proceso_titulo: "candidatas"
  }, fBase, {
    proceso: fBase.proceso || "ig-embudo",
    botones: (fBase.botones && fBase.botones.length >= 4) ? fBase.botones : ((pi && pi.botones && pi.botones.length >= 4) ? pi.botones : LIS_BOTONES_CANDIDATA.slice()),
    extras: []
  });
  var pq = fCand.porque || "follows one of the source accounts and was in no list: still to be voted in the tinder";
  var link = "https://www.instagram.com/" + cu + "/";
  var pCand = {
    id: "@" + cu,
    cuenta: cu,
    nombre: cu,
    foto: "",
    datos: [],
    porque: pq,
    lista: "candidata",
    sub: "",
    link: link,
    ficha: {
      id: "@" + cu,
      cuenta: cu,
      nombre: cu,
      foto: "",
      chips: ["pública"],
      datos: [],
      bio: "",
      porque: pq,
      lista: "candidata",
      sub: "",
      titulo_lista: fCand.titulo || "candidates",
      historial: [],
      link: link
    }
  };
  return lisAbrirHallada(fCand, pCand);
}
// {votador} (facundo, 2026-10-11, caja A) + 6632 {buscador-perfil-instatinder} (2026-11-23): el buscador de la home
// y el arroba de un widget (`IG FOLLOW`) abren el votador de SU lista, parado en esa persona y con los botones de esa
// lista, o con los botones de `candidata` si no figura en ninguna. primero se busca en las listas que el board ya
// tiene (cero pedidos); si no esta (las listas grandes no mandan su gente, o es una cuenta nueva), el server la ubica
// (`listas/@<arroba>.json`, `ig_listas.de_cuenta`), y si no hay lan cae al fallback de `candidata`.
function lisAbrirCuenta(cuenta){
  var cu = lisLimpiarUsuario(cuenta);
  if(!cu) return Promise.resolve(false);
  var d = movVista(lisCacheLeer()), hallada = null;
  (((d || {}).listas) || []).forEach(function(f){
    if(hallada || f.virtual) return;
    (f.gente || []).forEach(function(p){
      if(!hallada && String(p.cuenta || "").replace(/^@/, "").toLowerCase() === cu) hallada = {f: f, p: p};
    });
  });
  if(hallada) return Promise.resolve(lisAbrirHallada(hallada.f, hallada.p));
  var pedir = function(){
    return api("GET", "/repos/" + REPO + "/contents/listas/" + encodeURIComponent("@" + cu) + ".json", null, null,
               "application/vnd.github.raw+json");
  };
  return (!lan.base && !ctx.apiStub ? votLan().catch(function(){}) : Promise.resolve()).then(pedir).then(function(r){
    var j = r && r.json;
    if(j && j.ok && j.fila && j.persona){
      if(j.nueva) lisBajar(true).then(function(){ if(lis.sub === "listas") lisPintar(); });
      return lisAbrirHallada(j.fila, limpiarPersonaSinDms(j.persona));
    }
    return lisAbrirCandidataFallback(cu, d);
  }).catch(function(){
    return lisAbrirCandidataFallback(cu, d);
  });
}
// 2325 {votador}: hay al menos UNA tarjeta de esa lista en la fila que ya esta cargada para el proceso? es lo que
// decide si el votador puede abrirse con lo que hay o si primero hay que pedirle al server la fila de la lista.
// mide con el mismo filtro que usa la apertura (`tjFilaFiltrada`), asi que nunca dice que si sobre algo que
// `tjAbrir` despues descarta.
function filaDeLista(col, lista){
  lista = lista || null;
  var de = sel.filaDe[col] || null;
  if(de && de !== lista) return false;   // esa fila se bajo para OTRA lista del mismo proceso: no es la de esta
  var e = (sel.abiertas || []).filter(function(a){ return a.coleccion === col; })[0];
  if(!e) return false;
  // 3713: la fila del proceso (`e.circular === false, !e.lista`) excluye a quienes ya se votaron (`igual`), asi que
  // para una lista circular (`following`) puede traer solo 1 de las 6 o ninguna: si no se bajo todavia para esa
  // lista (`!de && !e.lista`), se le pide al server `?lista=<clave>` para traer la lista circular completa
  if(lista && !de && !e.lista && e.circular === false && tjListaCircular(lista)) return false;
  return tjFilaFiltrada(e, lista).length > 0;
}
// esta esa persona en la fila que el server tiene abierta para ese proceso? (2277 {foto}: la foto ya no cuenta,
// el server sirve igual a quien la esta esperando, asi que el toque nunca cae a la cartita vieja por eso)
function lisEnFila(col, id){
  var e = (sel.abiertas || []).filter(function(a){ return a.coleccion === col; })[0];
  var cands = (e && e.candidatas) || [];
  if(cands.some(function(c){ return String(c.id) === String(id); })) return true;
  return cacheTraer(col, sel.filtro).some(function(c){ return String(c.id) === String(id); });
}
// el modal de la accion: el molde de siempre (`modalMolde` + `moldeBoton`), nunca un diseño nuevo. lo de lectura
// sale directo; lo que toca afuera (instagram) muestra el comando exacto y UNA caja verde `dale`, sin caja `no`
var lisModal = null;
function lisAccionModal(p){
  var a = p.accion || {};
  if(!lisModal) lisModal = modalMolde({id: "lismodal", z: 44, sinServer: true});
  var cu = document.createElement("div"); cu.className = "lisdet";
  var fr = document.createElement("div"); fr.className = "lisdetacc"; fr.textContent = a.texto || "";
  cu.appendChild(fr);
  var dt = document.createElement("div"); dt.className = "lisdatos";
  dt.textContent = (p.datos || []).join(" · ");
  cu.appendChild(dt);
  if(a.comando){
    var pre = document.createElement("pre"); pre.className = "liscmd"; pre.textContent = a.comando;
    cu.appendChild(pre);
  }
  // 1791: nada de `window.open` en la pwa; el perfil es un `<a target="_blank">` de verdad (in-app browser)
  if(p.link){
    var lk = document.createElement("a");
    lk.className = "lisperfil"; lk.href = p.link; lk.target = "_blank"; lk.rel = "noopener";
    lk.textContent = "ver el perfil";
    cu.appendChild(lk);
  }
  var bs = [];
  if(a.comando && a.confirma === "dale")
    bs.push({txt: "dale", clase: "lisdale", accion: function(m){
      (ctx.accMandarFn || mandar)(a.comando, "personal", true);
      m.cerrar();
      m.estado("");
    }});
  bs.push({txt: "hablar de esto en el chat", clase: "lishablar", accion: function(m){
    m.cerrar();
    lisHablar(p);
  }});
  return lisModal.abrir({titulo: p.nombre || p.cuenta, cuenta: "@" + p.cuenta, cuerpo: cu, botones: bs});
}
// "hablar de esto": deja el chat en `personal` con el contexto de esa persona ya escrito. no manda nada
function lisHablar(p){
  var a = p.accion || {};
  selCerrar();
  if(temaActivo() !== "personal") abrirTab("personal");
  ponerCaja((a.chat || ("sobre @" + p.cuenta + ": ")) + " ");
  guardarBorrador(temaActivo(), txt.value, true);
  vistaPoner("chat");
  try{ txt.focus(); }catch(x){}
}

// ---------- 2081 {stories}: el anillo de story y el visor adentro del board (facundo, 2026-09-18) ----------
// "solo para las cuentas de `activar` y `activa` [...] degrade clasico si es story normal, verde solido si es close
// friends [...] tocar el anillo abre la story DENTRO del board, a pantalla completa". quien tiene story y de que
// tipo lo dice el SERVER (`ig_listas` -> campo `story`, que sale de la bandeja de `recetas/ig_stories.py`): la web
// no sabe pedirle nada a instagram. y NADA se baja ni se abre hasta que facundo toca el aro: recien ahi sale el
// comando `ig story @cuenta` y el visor espera el json que deja el server.
var ST_POLL = 2000, ST_TOPE = 20;
var st = {modal: null, pk: null, cuenta: "", i: 0, datos: null, pedido: 0, timer: null, cu: null, msg: "",
          video: null, reloj: null};   // caso 37: el `<video>` del cuadro que se esta viendo, para frenarlo al cambiar
function stAnillo(fo, p){
  var s = p && p.story;
  if(!fo || !s || (s.tipo !== "normal" && s.tipo !== "close")) return false;
  fo.classList.add("staro", s.tipo === "close" ? "staro-close" : "staro-normal");
  if(s.visto) fo.classList.add("stvisto");   // ya la viste: el aro queda apagado, como en instagram
  fo.setAttribute("role", "button");
  fo.setAttribute("tabindex", "0");
  fo.setAttribute("data-story", s.tipo);
  fo.setAttribute("aria-label", "ver la story de @" + p.cuenta);
  fo.setAttribute("title", (s.tipo === "close" ? "story de close friends" : "story") + " de @" + p.cuenta);
  var abrir = function(ev){ if(ev && ev.stopPropagation) ev.stopPropagation(); stAbrir(p); };
  fo.addEventListener("click", abrir);
  fo.addEventListener("keydown", function(ev){
    if(ev.key !== "Enter" && ev.key !== " " && ev.key !== "Spacebar") return;
    ev.preventDefault(); abrir(ev);
  });
  return true;
}
// el molde de siempre a pantalla completa (1874) con las dos esquinas de la 2002: el back grande a la izquierda
// (un cuadro atras, y en el primero cierra) y la `✕` a la derecha, que cierra el visor
function stMolde(){
  if(st.modal) return st.modal;
  st.modal = modalMolde({id: "stvisor", z: 47, sinServer: true, alCerrar: function(){ stParar(); }});
  st.modal.el.classList.add("pantalla");
  var caja = st.modal.el.querySelector(".mcaja");
  if(caja) caja.classList.add("selcaja");
  var h = st.modal.el.querySelector(".mhead");
  if(h && !h.querySelector(".stback")){
    var b = document.createElement("button");
    b.className = "stback bglifo mesquina b-atras"; b.type = "button";
    b.setAttribute("aria-label", "back"); b.setAttribute("title", "back");
    b.innerHTML = '<span class="mglf">←</span>';
    b.addEventListener("click", function(){ stAtras(); });
    h.insertBefore(b, h.firstChild);
  }
  return st.modal;
}
function stParar(){
  if(st.timer){ clearTimeout(st.timer); st.timer = null; }
  // caso 37: un video que quedo sonando detras de otro cuadro o del visor cerrado, no
  if(st.reloj){ clearTimeout(st.reloj); st.reloj = null; }
  if(st.video){ try { st.video.pause(); st.video.removeAttribute("src"); st.video.load(); } catch(e){} st.video = null; }
}
function stAtras(){
  if(st.datos && st.i > 0){ st.i--; stPintar(); return true; }
  stParar();
  if(st.modal) st.modal.cerrar();
  return true;
}
function stIr(paso){
  if(!st.datos) return false;
  var n = st.i + paso;
  if(n < 0) return stAtras();
  if(n >= (st.datos.items || []).length) return false;
  st.i = n; stPintar();
  return true;
}
// el toque en el aro: ACA (y solo acá) se abre la story de verdad. el comando lo atiende el daemon sin modelo y
// deja el json donde el visor lo espera; el visto queda a nombre de facundo, que es lo que él aceptó
function stAbrir(p){
  var m = stMolde();
  stParar();
  st.pk = String(p.id); st.cuenta = String(p.cuenta || ""); st.i = 0; st.datos = null;
  st.pedido = Date.now() / 1000;
  st.msg = "abriendo la story de @" + st.cuenta + "...";
  st.cu = document.createElement("div"); st.cu.className = "stvis";
  (ctx.accMandarFn || mandar)("ig story @" + st.cuenta, "personal", true);
  stEsperar(0);
  var r = m.abrir({titulo: "@" + st.cuenta, cuenta: "", cuerpo: st.cu, botones: [
    {tipo: "term", txt: "anterior", clase: "stprev", accion: function(){ stIr(-1); }},
    {tipo: "term", txt: "siguiente", clase: "stnext", accion: function(){ stIr(1); }}]});
  stPintar();
  return r;
}
function stEsperar(n){
  stParar();
  st.timer = setTimeout(function(){
    st.timer = null;
    // el visor cerrado no sigue preguntando: lo que abrio facundo ya esta guardado del lado del server
    if(!st.modal || !st.modal.abierto || st.datos) return;
    api("GET", "/repos/" + REPO + "/contents/stories/" + st.pk + ".json", null, null,
        "application/vnd.github.raw+json").then(function(r){
      var d = r && r.json;
      if(d && d.items && d.items.length && Number(d.ts || 0) >= st.pedido - 2){
        stParar(); st.datos = d; st.i = 0; st.msg = ""; stPintar(); return;
      }
      throw new Error("todavía no");
    }).catch(function(){
      if(n + 1 >= ST_TOPE){ st.msg = "no pude abrir la story: probá de nuevo en un rato"; stPintar(); return; }
      stEsperar(n + 1);
    });
  }, ST_POLL);
}
function stPintar(){
  var cu = st.cu;
  if(!cu) return false;
  if(st.video){ try { st.video.pause(); } catch(e){} st.video = null; }   // caso 37: otro cuadro, el video anterior se calla
  if(st.reloj){ clearTimeout(st.reloj); st.reloj = null; }
  cu.textContent = "";
  var m = st.modal, items = (st.datos || {}).items || [], it = items[st.i];
  if(m) m.el.querySelector(".mcuenta").textContent = items.length
    ? (st.i + 1) + "/" + items.length + (it && it.hora ? " · " + it.hora : "")
    : ((st.datos || {}).tipo === "close" ? "close friends" : "");
  if(!it){
    var v = document.createElement("div"); v.className = "stmsg"; v.textContent = st.msg || "";
    cu.appendChild(v);
  } else {
    var fo = document.createElement("div"); fo.className = "stfoto";
    var im = document.createElement("img"); im.alt = "";
    fo.appendChild(im);
    if(it.foto) bajarImagen(it.foto).then(function(url){ im.src = url; }).catch(function(){});
    cu.appendChild(fo);
    var pie = document.createElement("div"); pie.className = "stpie";
    // 2095: la duracion la arma `fmtTiempo` (una sola tabla js/py, `chat_estado.fmt_tiempo`), nunca un ` s` a mano
    var dura = "video" + (it.dura ? " de " + fmtTiempo(it.dura) : "");
    // caso 37 {stories} (2026-10-11): el video se reproduce ACA, adentro del board. el server ya lo dejo en H.264
    // (`ig_stories._video_listo`: si vino en HEVC lo recodifico), asi que el `<video>` html5 lo toca en cualquier
    // navegador. la tapa queda de `poster` y, si igual el navegador no puede (`error` o `canplay` que no llega),
    // se vuelve a la tapa y el pie lo dice: nunca un cuadro negro y mudo.
    if(it.tipo === "video" && it.video){
      var vd = stVideo(it, fo, im, pie, dura);
      fo.insertBefore(vd, im); fo.classList.add("stconvideo");
      pie.appendChild(stLinea("stvideo", dura));
    } else if(it.tipo === "video"){
      pie.appendChild(stLinea("stvideo", dura + " · solo la tapa: el video no se pudo bajar"));
    }
    if(it.texto) pie.appendChild(stLinea("sttexto", it.texto));
    if(pie.childNodes.length) cu.appendChild(pie);
  }
  if(m){
    var prev = m.el.querySelector(".stprev"), next = m.el.querySelector(".stnext");
    if(prev) prev.disabled = !items.length;
    if(next) next.disabled = st.i + 1 >= items.length;
  }
  return true;
}
function stLinea(clase, txt){
  var d = document.createElement("div"); d.className = clase; d.textContent = txt;
  return d;
}
// caso 37: el `<video>` de un cuadro. arranca solo (el toque en el aro ya fue el gesto de facundo, asi que el
// navegador deja el sonido); si el autoplay con sonido rebota, arranca mudo y el pie avisa que se toca para oirlo.
// `playsinline` para que ios no se lo lleve a pantalla completa fuera del board. cuando falla, `stVideoCae`.
function stVideo(it, fo, im, pie, dura){
  var vd = document.createElement("video");
  vd.className = "stvid"; vd.controls = true; vd.autoplay = true; vd.preload = "auto";
  vd.setAttribute("playsinline", ""); vd.setAttribute("webkit-playsinline", "");
  vd.setAttribute("data-codec", it.codec || "");
  var cayo = false;
  var caer = function(motivo){
    if(cayo) return; cayo = true;
    stVideoCae(vd, fo, pie, dura, motivo);
  };
  vd.addEventListener("error", function(){ caer("el navegador no reproduce este video"); });
  // una fuente que carga pero no decodifica (hevc en un navegador sin hevc) no siempre tira `error`: si en
  // 8 s no llego `loadeddata`, es lo mismo que un error. el MISMO reloj manda sobre la bajada del mp4: el json
  // de la story llega antes de que el server termine de copiar el mp4 (es mas grande que la tapa), asi que un
  // rebote de `bajarImagen` no es "no hay video", se reintenta cada 1 s y recien al vencer el reloj se cae a la tapa
  var reloj = setTimeout(function(){ if(vd.readyState < 2) caer("el video no arrancó"); }, 8000);
  vd.addEventListener("loadeddata", function(){ clearTimeout(reloj); if(im.parentNode) im.classList.add("oculta"); });
  st.video = vd; st.reloj = reloj;
  if(it.foto) bajarImagen(it.foto).then(function(url){ vd.poster = url; }).catch(function(){});
  var bajar = function(){
    if(st.video !== vd || cayo) return;   // ya se paso de cuadro o ya cayo: no toca un visor que no es el suyo
    bajarImagen(it.video).then(function(url){
      if(st.video !== vd || cayo) return;
      vd.src = url;
      var p = vd.play();
      if(p && p.catch) p.catch(function(){
        vd.muted = true;
        var p2 = vd.play();
        if(p2 && p2.catch) p2.catch(function(){});
        pie.insertBefore(stLinea("stmudo", "tocá el video para escucharlo"), pie.firstChild);
        vd.addEventListener("volumechange", function(){
          var m = pie.querySelector(".stmudo"); if(!vd.muted && m) m.remove();
        });
      });
    }).catch(function(){ setTimeout(bajar, 1000); });
  };
  bajar();
  return vd;
}
function stVideoCae(vd, fo, pie, dura, motivo){
  try { vd.pause(); } catch(e){}
  vd.removeAttribute("src"); vd.classList.add("oculta");
  var im = fo.querySelector("img"); if(im) im.classList.remove("oculta");
  fo.classList.remove("stconvideo"); fo.classList.add("stsinvideo");
  var l = pie.querySelector(".stvideo");
  if(l) l.textContent = dura + " · " + motivo + ": se ve la tapa";
}

// ---------- 1948 {cartita}: la cartita de una persona (facundo, 2026-09-17) ----------
// "hacer que cada persona de una lista sea tocable y abra SU cartita completa, y que toda persona tenga acciones".
// la ficha es la MISMA tarjeta del votador (foto grande con `object-fit:contain`, chips, datos, bio, por que esta,
// `te dejo de seguir` e historial) y la arma ENTERA el server (`ig_listas.ficha`): aca no se calcula
// ni se redacta nada, ni una hora. el molde no cambia: `.capa` + `.mcaja` + la `.selcaja` de la 1874 a pantalla
// completa, `moldeBoton` en cada accion y `esc` por la pila de capas (arriba del votador, asi el teclado no vota).
// caso 21 {votador} (2026-10-11): la cartita de arriba NO existe mas como vista: `lisFicha` queda solo como alias
// (lo exporta `__agente` y lo llamaban pruebas y widgets viejos) y entra al votador por `lisCartita`. el molde
// `#lisficha`, `lisFicMolde` y `lisAccBoton` se fueron con ella; las acciones de una persona son los botones del
// pie, los extras y el `mover` del votador, que ya manda el server por lista (2247 {botones}).
var lisCmdModal = null;
// 2247 paso 3: la tira de acciones de lista entera, y su modal de confirmacion.
function lisMasivos(f){
  var tira = document.createElement("div"); tira.className = "lismasivos";
  (f.masivo || []).forEach(function(mo){
    var b = document.createElement("button");
    b.type = "button";
    b.className = "lismas lisx-" + (mo.tipo || "mover");
    b.textContent = mo.texto + " a los " + (mo.n || 0);
    b.title = "a toda la lista `" + (f.titulo || f.clave) + "`";
    b.addEventListener("click", function(ev){
      ev.stopPropagation(); ev.preventDefault();   // el cuadrado abre el votador; esto no
      lisMasivoModal(f, mo);
    });
    tira.appendChild(b);
  });
  return tira;
}
// el mismo molde de `lisAccionModal`: que va a pasar, a cuantas, el comando exacto y UNA caja verde `dale`.
// sin tocar la caja no se escribe nada (no hay caja `no`: no tocarla es no confirmar).
function lisMasivoModal(f, mo){
  if(!lisModal) lisModal = modalMolde({id: "lismodal", z: 44, sinServer: true});
  var cu = document.createElement("div"); cu.className = "lisdet";
  var fr = document.createElement("div"); fr.className = "lisdetacc";
  fr.textContent = mo.texto + " · " + (mo.n || 0) + " personas de `" + (f.titulo || f.clave) + "`";
  cu.appendChild(fr);
  if(mo.porque) cu.appendChild(lisLinea("lisdatos", mo.porque));
  if((mo.ejemplos || []).length) cu.appendChild(lisLinea("lisdatos", "por ejemplo: " + mo.ejemplos.join(", ")));
  if(mo.salteadas) cu.appendChild(lisLinea("lisdatos", mo.salteadas + " ya tienen la acción en la cola: no se encolan de nuevo"));
  cu.appendChild(lisLinea("lisdatos", "sale con el ritmo de siempre: pausas de 2 a 5 min y tope de 60 por día"));
  var pre = document.createElement("pre"); pre.className = "liscmd"; pre.textContent = mo.comando;
  cu.appendChild(pre);
  return lisModal.abrir({titulo: f.titulo || f.clave, cuenta: "", cuerpo: cu, botones: [
    {txt: "dale", clase: "lisdale", accion: function(m){
      (ctx.accMandarFn || mandar)(mo.comando, "personal", true);
      m.cerrar(); m.estado("");
    }}]});
}
function lisLinea(clase, txt){
  if(!txt) return null;
  var d = document.createElement("div"); d.className = clase; d.textContent = txt;
  return d;
}
function lisFicha(p){ return lisCartita(p); }   // caso 21: alias, nunca un modal
// `lisAccionar` / `lisConfirmar` quedan: son el molde de confirmacion (`#liscmd`) que reusa
// `lisMasivoModal`, y lo exporta `__agente`
// lo de lectura sale directo; lo que escribe estado o toca instagram pide UNA caja verde `dale`, sin caja `no`
function lisAccionar(p, a){
  if(!a || a.tipo === "draft" || a.clave === "dm") return false;
  if(a.confirma === "dale") return lisConfirmar(p, a);
  if(a.tipo === "chat"){ lisEscribir(a.chat || ("sobre @" + p.cuenta + ": "), true); return true; }
  return false;
}
function lisCmdMolde(){
  if(!lisCmdModal) lisCmdModal = modalMolde({id: "liscmd", z: 46, sinServer: true});
  return lisCmdModal;
}
function lisConfirmar(p, a){
  var m = lisCmdMolde();
  var cu = document.createElement("div"); cu.className = "lisdet";
  cu.appendChild(lisLinea("lisdetacc", a.texto));
  if(a.comando){
    var pre = document.createElement("pre"); pre.className = "liscmd"; pre.textContent = a.comando;
    cu.appendChild(pre);
  }
  // UNA sola caja verde: no tocarla es no confirmar (2026-09-16), por eso no hay caja `no`
  return m.abrir({titulo: p.nombre || p.cuenta, cuenta: "@" + p.cuenta, cuerpo: cu, botones: [
    {txt: "dale", clase: "lisdale", accion: function(mm){
      if(a.comando) (ctx.accMandarFn || mandar)(a.comando, "personal", true);
      mm.cerrar();
    }}]});
}
// deja el texto escrito en la pestaña `personal` SIN mandar nada; `irse` cierra el votador y va al chat
// (caso 21: ya no hay cartita que cerrar, `selCerrar` cierra el votador)
function lisEscribir(texto, irse){
  if(temaActivo() !== "personal") abrirTab("personal");
  ponerCaja(String(texto || "") + " ");
  guardarBorrador(temaActivo(), txt.value, true);
  if(!irse) return true;
  if(lisCmdModal) lisCmdModal.cerrar();
  selCerrar();
  vistaPoner("chat");
  try{ txt.focus(); }catch(x){}
  return true;
}

// ---------- 1801: el dropdown del fueguito (facundo, 2026-09-16) ----------
// "el fueguito `votar` de la cabecera deja de abrir el modal directo: abre un dropdown con tres items, cada uno con su
// numero, y recien al elegir uno se abre el modal". los tres items estan siempre (en gris los que no tienen nada); si
// el votador de animaciones esta confirmado, se suma abajo como un cuarto.
// 1836 (facundo, 2026-09-17): el numero de cada proceso es `totales[col]` del server (el TOTAL de la lista sin votar
// en el embudo, contado sin red y sin modelo), nunca el buffer ni lo que queda en la fila cargada; sin ese dato (un
// server viejo) cae a lo cargado. con total `0` el item queda gris y no clickeable. el item es clickeable solo si
// ademas hay una fila abierta con tarjetas listas (si la lista tiene gente pero la cola todavia no leyo a nadie, el
// numero se ve y el item espera en gris).
function votItems(){
  var por = {}, out = [], tot = sel.totales || {};
  sel.abiertas.forEach(function(a){ por[a.coleccion] = a; });
  TJ_PROC_ORDEN.forEach(function(col){
    var a = por[col], t = typeof tot[col] === "number" ? tot[col] : (a && typeof a.total_sin_votar === "number" ? a.total_sin_votar : null);
    var n = t !== null ? t : (a ? (a.continua ? filaFaltan(a) : 1) : 0);
    out.push({col: col, nombre: tjProc(col).nombre, n: n, hay: !!a && n > 0 && (!a.continua || filaFaltan(a) > 0)});
  });
  // cualquier otra seleccion abierta (checkboxes, animaciones de una tanda) tambien se abre de aca, en el orden de
  // siempre: la mas vieja primero (`selPendientes`), y solo si le falta algo por votar en este dispositivo
  var otras = selPendientes().filter(function(a){ return TJ_PROC_ORDEN.indexOf(a.coleccion) < 0; });
  // la que cerraste en esta carga (`sel.ignorada`) baja al final: arriba queda la que todavia no miraste
  otras = otras.filter(function(a){ return sel.ignorada[a.coleccion] !== a.abrir_ts; })
    .concat(otras.filter(function(a){ return sel.ignorada[a.coleccion] === a.abrir_ts; }));
  otras.forEach(function(a){
    var n = a.continua ? filaFaltan(a) : 1;
    out.push({col: a.coleccion, nombre: a.titulo || a.coleccion, n: n, hay: n > 0});
  });
  if(votPendiente()) out.push({col: "animaciones", nombre: "animaciones del spinner", n: 1, hay: true});
  // 2078 {home}: ya no hay un item `ver listas` (las listas son la home de la vista, no una opcion de un menu)
  return out;
}
// ---------- 2078 {home}: la home de la vista es `listas`, y el votador se abre TOCANDO (facundo, 2026-09-18) ----------
// facundo eligio la C: "la home ES listas (entras directo a las listas relevantes) y votar se dispara tocando
// cualquier fila". o sea: se fue el `home` de seis cajas de la 1922 (el viejo dropdown de la 1801) y se fue el
// boton `instatinder` / `listas` de la 1879: la vista tiene DOS sub-vistas (`lis.sub`), `listas` (la home, la 1879
// con la grilla de la 2035) y `votar` (las tarjetas de la 1874/1883), y del primero al segundo se pasa tocando una
// fila (esa persona primero) o el titulo de una lista (desde el principio). volver es volver a la lista, en la
// misma posicion de scroll.
// el nombre `tinderHome` queda: sigue siendo "la home de la vista", lo que cambio es que la home son las listas.
function tinderHome(fresco){
  lis.origen = null;   // ya estamos en la lista: el proximo votador dira de donde sale
  lis.una = null;      // 2095: la home es la grilla de listas, no una lista abierta
  sel.filtro = null; sel.filtroTitulo = null;
  return lisAbrir(fresco);
}
// el fueguito: entra DIRECTO a la vista `tinder`, en su home, que son las listas (2078; 1922 abria el selector)
function votMenuAbrir(){
  if(sel.actual) return false;
  return tinderHome();
}
// abrir el votador de un proceso: recien aca se ve una tarjeta. el titulo de arriba lo manda el server
// (`candidatas` / `dejar de seguir` / ...). si esa fila no tiene nada listo, la vista se queda en las listas
// 1975 {arranque}: lo dice el server (`arranque` de la fila abierta), la web no tiene una lista de procesos propia
function selArranca(col){
  return sel.abiertas.some(function(a){ return a.coleccion === col && a.arranque; });
}
// 2078 {home}: `desde` es el id de la persona tocada en la lista: la fila se rota para que sea la PRIMERA y el
// resto queda atras (nadie se pierde). sin `desde`, arranca donde arranca el proceso.
// 1605 {vista} pasos 1 y 2 (facundo, 2026-09-21: "tocar `super candidatas` me deja sin nada en pantalla"): esta
// funcion ponia `lis.sub = "votar"` ACA, antes de saber si la fila filtrada tenia una sola tarjeta. con eso puesto
// y `sel.actual` todavia en null, el guard de `selBoton` (`vistaEs("tinder") && !sel.actual && lis.sub !== "listas"
// && lis.sub !== "una"`) lee un votador abierto que no existe y saca a facundo de la vista; peor: lo hace ANTES del
// plan B (`selAbrirCol` llama a `selBoton` adentro, y el camino del `arranque` lo hace en el poll de los 2 s), asi
// que el plan B de abajo ya se encontraba con `vistaEs("tinder")` en false y no corria. resultado: pantalla vacia.
// el arreglo es el orden: `lis.sub` NO se toca aca; lo pone `selModoLista(false)`, adentro de `tjAbrir`, que corre
// recien DESPUES del `if(!e.candidatas.length) return false`. o sea: primero se arma la fila, y solo si trae al
// menos una tarjeta se entra al votador. el guard de la 1875 queda intacto (sigue sacando de la vista cuando el
// server cierra una coleccion con el votador abierto): lo que cambia es que durante la apertura la sub-vista sigue
// siendo la que facundo esta mirando (`listas` o `una`), que es la verdad.
function tinderAbrirCol(col, desde, falla, lista, titulo){
  var ok, filtro0 = sel.filtro, titulo0 = sel.filtroTitulo;
  // 1605 paso 2: si la fila no abre, el filtro no queda colgado sobre una lista que nadie esta votando
  var atras = function(){ sel.filtro = filtro0; sel.filtroTitulo = titulo0; };
  // 1605 {piso}: POR QUE no abrio el votador, para que la vista que se queda lo diga en una linea en vez de dejar
  // la pantalla muda: `error` = el pedido de la fila no volvio (`selFallo`), `vacia` = volvio y no hay ninguna
  // tarjeta de esa lista. lo lee `lisEntrar` (la gente de esa misma lista); el plan B de una persona tocada abre
  // su cartita, que ya explica sola, asi que ahi no se escribe nada.
  // 2026 {vista}: y `sinvia` = contesto un server que no tiene las listas de instagram (la nube). solo se mira con
  // una lista puesta: sin `lista` esto no es el votador del instatinder (`animaciones`) y ahi `checkbox` es lo normal
  var porque = function(){
    // 2170 {foto-2} paso 2: si la home ya dijo que esa lista tiene CERO, el motivo es que no hay nadie, aunque el
    // pedido fresco de su fila no haya vuelto: decir "no se pudo leer la lista" cuando el server ya contesto que
    // esta vacia es contar otra cosa. (desde la 2325 ese pedido se hace siempre, y con eso el caso 2 de la 1605
    // empezo a leerse como un error de lectura.)
    var d0 = lisCacheLeer();
    var f0 = lista ? (((movVista(d0) || {}).listas) || []).filter(function(x){ return x.clave === lista; })[0] : null;
    var cero = !!f0 && !f0.n;
    lis.piso = {clave: lista || null,
                motivo: (selFallo(col) && !cero) ? "error" : (lista && selSinFila(col) ? "sinvia" : "vacia")};
  };
  // 2170 {foto-2} paso 2 (facundo, 2026-09-27: "una lista vacia abre diciendo el motivo"): el plan B corria solo
  // con `!sel.actual`, asi que si quedaba un votador abierto de OTRA lista, la lista vacia no abria nada y en
  // pantalla seguian el pie y las tarjetas de la lista anterior: justo lo que no se puede ver. ahora lo que queda
  // en pantalla solo cuenta si es el votador de ESTA lista (`sel.filtro` ya es `lista`): un votador de otra lista
  // no vale como "algo a la vista" y el toque cae a la vista de la lista, que dice el motivo. no se cierra la
  // votacion de al lado a mano (eso mandaria los votos locales): `lisEntrar` -> `lisModoUna` la tapa entera.
  var quedaAlgo = function(){
    if(!sel.actual) return false;
    if(!lista) return true;   // lo que no es una lista del instatinder (animaciones, un push) sigue como antes
    return sel.actual.coleccion === col && tjFilaFiltrada(sel.actual, lista).length > 0;
  };
  // 2095 paso 5: de que lista es la fila que se va a ver. lo pone el toque en la lista y lo respetan `tjAbrir` (la
  // apertura) y `filaSumar` (todo lo que el server manda despues): en el votador de `following` no entra nunca
  // nadie de `follow request sent`, aunque el server sirva las dos en la misma coleccion.
  sel.filtro = lista || null;
  sel.filtroTitulo = lista ? (titulo || lista) : null;
  var pedirFila = function(){
    selPedir(col, selArranca(col)).then(function(){
      // la fila recien pedida puede no traer a la persona tocada (la 1960 exige `seguidores`, la 1495 foto): ahi no
      // se abre el votador en otra persona, se cae al plan B del toque (su cartita)
      if(desde && !lisEnFila(col, desde)){ atras(); return falla ? falla() : lisVolver(); }
      // 2113: sin fila para esa lista el plan B es el `falla` del toque (la grilla de gente, la cartita), y solo
      // sin plan B se vuelve de donde salio: el toque en la lista nunca rebota a la home con las manos vacias
      // 1605 paso 2: el plan B ya no pide `vistaEs("tinder")`. pedirlo era lo que lo dejaba sin correr justo
      // cuando mas hacia falta (el guard acababa de sacar de la vista); ademas `lisEntrar` / `lisCartita` /
      // `lisVolver` vuelven a poner la vista, asi que el peor caso es volver a entrar, nunca quedarse afuera.
      if(!selAbrirCol(col) && !quedaAlgo()){ atras(); porque(); (falla || lisVolver)(); }
      else tjIr(desde);
    });
    return true;
  };
  // 1975 {arranque}: en `dejar de seguir` la primera tarjeta tiene que ser la de menos seguidores de la lista
  // ENTERA, asi que la fila se pide de nuevo antes de pintar nada; sin lan se abre con lo que ya hay
  // 2137 correccion 11:55: con lo de esa lista ya bajado, reabrirla NO vuelve a pedir el primer lote: se abre con
  // la cache (el `arranque` de la 1975 es para armar la fila la primera vez, no para volver a bajar lo mismo)
  // 2325 {votador} (facundo, 2026-09-24: "toco en las listas y no puedo votar [...] es mas creo que ninguna lista
  // vota"): la fila que deja el poll es la del PROCESO, no la de la lista, y varias listas comparten proceso. si
  // esa fila no trae ni una tarjeta de la lista tocada (el poll de `ig-arrepentir` servia `follow request sent`,
  // no `following`), abrir con lo que hay es abrir cero tarjetas: el votador no abria y el toque caia al plan B.
  // ahora, cuando la fila cargada no sirve para ESA lista, se le pide al server la suya (`?lista=<clave>`, que ya
  // sabe servirla) antes de decidir nada. lo que ya esta bajado sigue abriendo igual de rapido y sin pedir nada.
  if(!cacheTiene(col, sel.filtro) && (selArranca(col) || !filaDeLista(col, sel.filtro))){
    return pedirFila();
  }
  // 1933 {instatinder}: lo que no es instagram (animaciones, una tanda de checkboxes) no vive en esta vista:
  // se abre en la vista `votar`, la del icono fucsia, y la pone `votAbrir` / `selAbrir`
  if(col === "animaciones"){
    ok = votAbrirPendiente();
  } else {
    ok = selAbrirCol(col);
    if(!ok && sel.filtro){
      cacheOlvidar(col, sel.filtro);
      return pedirFila();
    }
  }
  // 2095 paso 5: si la fila de esa lista no tiene a nadie cargado todavia, se vuelve a la LISTA (de donde salio el
  // toque), nunca a otro proceso (eso era el bug) ni a la home. 2113: si el toque trajo su plan B, ese manda
  // 1605 paso 2: sin `vistaEs("tinder")` (ver arriba): el toque en una lista SIEMPRE termina en algo a la vista
  if(!ok && !quedaAlgo()){ atras(); porque(); (falla || lisVolver)(); }
  else if(ok){ lis.piso = null; tjIr(desde); selFresco(col); }   // 2143: lo cacheado pinto el primer frame, el server manda
  return ok;
}
// salir de una votacion (terminar la tanda, `enviar`, `esc`): vuelve al `home`, no cierra la vista (1922)
function selSalir(){
  if(vistaEs("tinder")) return lisVolver();
  capaOcultar("selmodal");
  // 1933 {instatinder}: la vista `votar` se deja solo si no queda nada abierto ni esperando (el votador de
  // animaciones puede estar debajo de una seleccion: cerrar la de arriba no cierra la vista)
  if(vistaEs("votar") && !votacionHay()) vistaVolver();
  return false;
}
// salir de la vista `tinder` por la barra de iconos: se cierra su caja y al volver arranca en `home`
function tinderSalir(){
  // una votacion de checkboxes no es de esta vista (1874): se queda abierta como el modal de siempre
  if(sel.actual && !$("selmodal").classList.contains("pantalla")){
    lis.sub = "listas"; return;
  }
  // 3713: igual que `selCerrar`, salir de `tinder` por la barra de iconos manda los ultimos `TJ_VENTANA` votos
  if(sel.actual && tjPantalla() && sel.actual.continua) tjSubirLocales(sel.actual);
  if(sel.actual) sel.ignorada[sel.actual.coleccion] = sel.actual.abrir_ts;
  sel.actual = null;
  selModoLista(true);
  lis.sub = "listas";
  lis.una = null; sel.filtro = null; sel.filtroTitulo = null;   // 2095
  lisRefrescoParar();
  capaOcultar("selmodal");
  tjFull();   // 2405 {tarjeta} paso 1: saliendo de la vista, la barra de iconos vuelve
}
// 1788: SIEMPRE lo toca facundo (el boton `votar` o el push). abre la primera que no cerraste; si cerraste todas,
// vuelve a la primera; si no queda ninguna seleccion, abre el votador de animaciones que el server confirmo.
// 1801: ya no lo llama el fueguito (eso abre `votMenu`), pero sigue siendo el camino del push sin coleccion
function selVotar(){
  if(sel.actual) return false;
  lis.origen = null;   // 2078 {home}: este camino (el push, `votar`) no sale de ninguna lista
  var p = selPendientes(), e = p.filter(function(a){ return sel.ignorada[a.coleccion] !== a.abrir_ts; })[0] || p[0];
  if(!e) return votAbrirPendiente();
  delete sel.ignorada[e.coleccion];
  var ok = selAbrir(e);
  selBoton();
  return ok;
}
// 1788: el push `votar-<col>` abre ESA votacion (es un toque de facundo), nunca otra
// 2095 paso 5 (el bug de `candidata` -> `dejar de seguir`): si esa coleccion no tiene fila abierta, NO se abre otra
// en su lugar. el `selVotar()` de antes abria "la primera pendiente", que es de otro proceso y de otra lista: el
// que pide una coleccion puntual (el push `votar-<col>`, el boton de una lista) se queda sin votador y sigue su
// plan B (la lista, la cartita), nunca con gente que no pidio.
function selAbrirCol(col){
  var e = sel.abiertas.filter(function(a){ return a.coleccion === col; })[0];
  if(!e && sel.filtro){
    var cac = cacheTraer(col, sel.filtro);
    if(cac.length){
      var pie = pieTraer(col, sel.filtro) || {};
      e = {coleccion: col, titulo: sel.filtroTitulo || col, modo: "tarjetas", continua: true,
           circular: tjListaCircular(sel.filtro), lista: sel.filtro, abierta: true,
           candidatas: cac.slice(), pendientes: cac.length,
           botones: pie.botones || null, extras: pie.extras || [], mover: pie.mover || null};
      sel.abiertas.push(e);
    }
  }
  if(!e) return false;
  try{ delete sel.ignorada[col]; }catch(x){}
  var ok = selAbrir(e);
  selBoton();
  return ok;
}
// 1441: lo que quedo guardado en el equipo de un modal viejo (un `aceptar` sin marcar nada, o el `basta`) no sube a
// una votacion que el server ya cerro: se tira. lo que tiene marcadas o texto es algo que facundo eligio de verdad y
// se sigue mandando aunque llegue tarde. misma regla que `seleccion.sumar` del server.
function selLimpiar(){
  var abierta = {};
  sel.abiertas.forEach(function(a){ abierta[a.coleccion] = true; });
  var pend = selLeer("pend", []);
  var q = pend.filter(function(p){
    var r = p && p.r || {};
    return abierta[p.col] || (r.marcadas || []).length > 0 || String(r.texto || "").trim() !== "";
  });
  if(q.length !== pend.length) selEscribir("pend", q);
  return pend.length - q.length;
}
// guarda las abiertas que confirmo el server y repinta el boton `votar`; nunca abre un modal (1788).
// 1441: `auto = false` (widgets.json viejo) solo cierra y repinta el boton: con datos que no se confirmaron contra
// el server no se toca nada.
function selPoner(abiertas, fuente, auto){
  sel.abiertas = abiertas || [];
  sel.fuente = fuente;
  sel.filaDe = {};   // 2325 {votador}: lo que trae el poll es la fila del PROCESO, de ninguna lista en particular
  if(auto !== false) selLimpiar();
  if(sel.actual){
    var fresca = sel.abiertas.filter(function(a){ return a.coleccion === sel.actual.coleccion; })[0];
    // 1567: la fila que se esta votando suma al final lo nuevo (solo con dato confirmado) y saca lo que ya no va
    if(sel.actual.continua){
      var agot = auto !== false && !fresca && (sel.agotadas || []).indexOf(sel.actual.coleccion) >= 0;   // 1794
      var soloSacar = !agot && (auto === false || !fresca || !!(tjEsSuper() && String(fresca.lista || "") !== String(sel.filtro || "")));
      filaSumar(fresca || {coleccion: sel.actual.coleccion, candidatas: [], pendientes: 0, agotada: agot}, soloSacar);
    }
    else if(!fresca) selCerrar();   // la cerraron en otro lado
  }
  // 1788 (facundo, 2026-09-16: "no abras mas automaticamente el modal, tengo que yo tocar en votar"): ninguna
  // votacion se abre sola. lo que llega del server solo prende el boton `votar`; el modal lo abre facundo.
  selBoton();
  return true;
}
// 1441 (facundo, 2026-09-15, el modal viejo en el ipad): sin lan todo esto sale de `widgets.json`, que lo publica el
// daemon cada 60 s. si el daemon dejo de publicar, ese json sigue diciendo `abierta: true` de algo que el server ya
// cerro. asi que un widgets.json de mas de WID_FRESCO_MS **solo puede cerrar**, nunca abrir un modal.
var WID_FRESCO_MS = 900000;
// 1666: la misma lectura sirve para `widgets.json` y para `votaciones.json` (el archivo chico que el daemon
// publica aparte, con carril propio en el buzon). el mas viejo de los dos NO pisa al mas nuevo: si no,
// un `widgets.json` de hace 10 min borraba la confirmacion fresca que acababa de llegar.
var selTs = 0;
function selDesdeWidgets(j){
  var vt = j && j.votaciones;
  if(!vt || !vt.abiertas) return false;
  var t0 = fecha(j && j.ts), fresco = !!t0 && Date.now() - t0 < WID_FRESCO_MS;
  if(t0 && t0 < selTs) return false;
  if(t0) selTs = t0;
  // 1442: sin lan, el estado del votador de animaciones sale de aca (lo arma el server): cierra el que quedo abierto
  if(typeof vt.anim_abierta === "boolean" && !lan.base){
    if(!vt.anim_abierta){ anims.abierta = false; votCerrada(); }
    else if(fresco){ anims.abierta = true; selBoton(); }   // 1788: prende `votar`, no abre el modal
  }
  if(vt.anim_gustos && !lan.base) anims.gustos = animGusServer(vt.anim_gustos);   // 1453/1682
  sel.wid = vt.abiertas; sel.widFresco = fresco;
  if(!lan.base && fresco){ sel.agotadas = vt.agotadas || []; sel.totales = vt.totales || {}; }   // 1794, 1836
  return lan.base ? false : selPoner(sel.wid, "buzón", fresco);
}
// trae las abiertas de la lan; sin lan, las del ultimo `widgets.json` (`votaciones`, 1407)
function selMirar(){
  return votLan().then(function(base){
    if(!base) throw new Error("sin lan");
    return lanFetch(selUrl(base), {method: "GET", cache: "no-store", headers: {"authorization": "Bearer " + ctx.token}})
      .then(function(r){ if(!r || !r.ok) throw new Error("http " + (r && r.status)); return r.json(); })
      .then(function(j){
        sel.agotadas = (j && j.agotadas) || []; sel.totales = (j && j.totales) || {};
        var ok = selPoner((j && j.abiertas) || [], "lan");
        if(!ctx.lanStub && !ctx.apiStub) setTimeout(function(){ tinderPrecargarFondo(); }, 0);
        return ok;
      });
  }).catch(function(){ return sel.wid ? selPoner(sel.wid, "buzón", sel.widFresco !== false) : false; });
}
function selArrancar(){
  var tick = function(){ return selSubir().then(selMirar); };
  if(!sel.timer){
    sel.timer = setInterval(function(){ if(!document.hidden) tick(); }, SEL_CADA);
    document.addEventListener("visibilitychange", function(){ if(!document.hidden) tick(); });
  }
  return tick();
}
// 1922 {vistatinder}: el fueguito entra DIRECTO a la vista `tinder`, a su `home` (el dropdown flotante se fue)
// 1883: `enviar` = manda lo que este escrito (si hay algo) y cierra; sin texto es el `cerrar` de siempre
function selEnviar(){
  if(!sel.actual) return selCerrar();
  var x = $("seltxt");
  if(!x.classList.contains("oculta") && x.value.trim()) selEnviarTexto();
  // 2137 {votolocal}: en el votador el `enviar` es lo UNICO que escribe: manda todos los votos de la tirada juntos
  // y recien ahi se mueve el embudo. sin ningun voto, es el `cerrar` de siempre.
  if(tjPantalla()) tjSubirLocales(sel.actual);
  selCerrar();
  return true;
}
// 1533 (facundo, desde el iphone): "el texto que escribí no lo puedo leer". el campo crece con lo escrito (tope 40% del
// alto visible, despues scrollea) y al abrir el teclado se remide el viewport y se lo trae a la vista con los botones
function selTxtCrecer(){
  var x = $("seltxt");
  x.style.height = "auto";
  x.style.height = Math.min(x.scrollHeight + 2, Math.round((vvActual() ? vvActual().height : innerHeight) * 0.4)) + "px";
  if(document.activeElement === x) x.scrollTop = x.scrollHeight;
}
// 1561, 1657: los tres glifos de voto de la tarjeta (`✕` no va, `-_-` maybe, `🔥` queda), uno por decision
// 1801: la fila se rearma por proceso, asi que el listener es delegado (uno solo, para siempre)
// de paso: los botones CHICOS de la 2247 nunca tuvieron listener (se votaban solo con la flecha de ARRIBA del
// teclado, o sea nunca en el celu, que es donde facundo vota). el mismo delegado los arregla.
// ---------- 2113 {listavotador} paso 2: el swipe del votador (facundo, 2026-09-19) ----------
// "tiene que poder mover de derecha a izquierda". el dedo de costado hace lo MISMO que las flechas de la 2079
// (`tjMover`): camina la fila sin votar y sin dejar rastro en el pie. de derecha a izquierda es la siguiente, de
// izquierda a derecha la anterior; en los bordes la tarjeta vuelve sola a su lugar. el voto sigue siendo lo de
// siempre (los tres botones del pie y `a`/`s`/`d`), asi que la gramatica de la 1657 no la toca nadie: un gesto
// largo y ambiguo no puede mandar a nadie a `ignorada`.
// el umbral es el 18% del ancho, pero acotado a una franja de dedo: nunca menos de 44 px (un roce no cuenta) ni
// mas de 120 px (en el desktop la vista va al 100% del ancho, y pedir 230 px de arrastre no es un swipe)
// caso #23 (2026-10-11 {swipe-scroll}): el gesto se decide UNA sola vez, apenas el dedo sale de la franja muerta
// (`TJ_SW_SLOP`): o es claramente de costado (el swipe) o es de la tarjeta (scroll), y lo que es de la tarjeta no
// se vuelve a mirar. antes el handler "esperaba" mientras el gesto era ambiguo, el browser arrancaba a scrollear,
// y si el pulgar derivaba 40 px de costado a mitad del scroll el swipe se lo robaba y cambiaba de perfil.
var TJ_SW_UMBRAL = 0.18, TJ_SW_MIN = 44, TJ_SW_MAX = 120, TJ_SW_SLOP = 10, TJ_SW_RATIO = 1.5;
var tjSw = null, tjSwUlt = 0;
function tjSwGuard(){
  if(!sel.actual || !tjActual()) return false;
  if(!vistaEs("tinder") || $("selmodal").classList.contains("oculta")) return false;
  if($("selacciones").classList.contains("oculta")) return false;   // modo lista / sin tarjeta: no hay fila que caminar
  var tope = capaTope();
  return !!tope && tope.nombre === "seleccion";   // un modal arriba (cartita, story): el gesto es de el
}
function tjSwPoner(dx){
  var t = $("seltarjeta");
  t.classList.toggle("tjsw", !!dx);
  t.style.transform = dx ? "translateX(" + dx + "px)" : "";
}
function tjSwSoltar(dx, ancho, ok, dy){
  var u = Math.max(TJ_SW_MIN, Math.min(ancho * TJ_SW_UMBRAL, TJ_SW_MAX));
  // caso 23: al soltar, el costado tiene que seguir ganandole al vertical. un gesto que arranco de costado y
  // termino en diagonal (mas alto que ancho) no cambia de perfil: la tarjeta vuelve sola a su lugar.
  var d = ok && Math.abs(dx) >= u && Math.abs(dx) > Math.abs(dy || 0) ? (dx > 0 ? -1 : 1) : 0;
  tjSwPoner(0);
  if(d) tjMover(d);   // izquierda = la siguiente; en el borde `tjMover` no hace nada y la tarjeta ya volvio
  return !!d;
}
// el click que viene atras de un swipe no es un toque: no abre el perfil ni la story de la tarjeta
// 1657: el back (`←`) esta aparte, en la cabecera del modal, y deshace el ultimo voto
// 2078: sin nada que deshacer, vuelve a la lista; 2095: en la sub-vista `una` el back grande vuelve a la home
// 2002 {back}: la `✕` arriba a la derecha, en los tres modales que no salen del molde `modalMolde`
// 1883 {teclado}: las flechas votan (`tjTecla`) y enter manda. va en `keydown` de la ventana, en captura no: `esc`
// lo sigue atendiendo la pila de capas y shift+enter dentro del campo sigue siendo un salto de linea.

    function init() {
Array.prototype.forEach.call(document.querySelectorAll("#votar .vtesta"), function(b){
  b.addEventListener("click", function(){ votElegir(+b.dataset.lado); });
});
Array.prototype.forEach.call(document.querySelectorAll("#animmenu .ambtn[data-tipo]"), function(b){
  b.addEventListener("click", function(){
    if(b.dataset.tipo !== "nota") return animGusto(b.dataset.tipo);
    $("amnota").classList.remove("oculta");
    try{ $("amtxt").focus(); }catch(x){}
  });
});
$("amguardar").addEventListener("click", function(){ animGusto("nota", $("amtxt").value); });
$("amcerrar").addEventListener("click", animMenuCerrar);
$("animmenu").addEventListener("click", function(ev){ if(ev.target === $("animmenu")) animMenuCerrar(); });
$("vtbasta").addEventListener("click", votBasta);
$("vtmandar").addEventListener("click", votMandarTexto);
$("vtcerrar").addEventListener("click", votCerrar);
window.addEventListener("pagehide", selIrse);
document.addEventListener("visibilitychange", function(){ if(document.hidden) selIrse(); });
$("ver-votar").addEventListener("click", votMenuAbrir);
$("selaceptar").addEventListener("click", selAceptar);
$("selmandar").addEventListener("click", selEnviarTexto);
$("selcerrar").addEventListener("click", selEnviar);
$("seltxt").addEventListener("input", selTxtCrecer);
$("seltxt").addEventListener("focus", function(){
  function ver(){ ajustarAlto(); selTxtCrecer(); try { $("seltxt").scrollIntoView({block: "nearest"}); } catch(_){} }
  ver(); setTimeout(ver, 150); setTimeout(ver, 400);
});
$("selacciones").addEventListener("click", function(ev){
  var b = ev.target.closest && ev.target.closest(".tjbtn[data-q]");
  if(b) tjDecidir(b.getAttribute("data-q"));   // 1657: en esta fila solo hay votos
});
$("selextras").addEventListener("click", function(ev){
  var b = ev.target.closest && ev.target.closest(".tjxbtn[data-q]");
  if(b) tjDecidir(b.getAttribute("data-q"));
});
$("seltarjeta").addEventListener("touchstart", function(e){
  tjSw = null;
  if(e.touches.length !== 1 || !tjSwGuard()) return;
  // 1580 {fotoancha}: si hay varias fotos, el dedo de costado ADENTRO del carrusel camina las fotos, no la fila
  if(e.target && e.target.closest && e.target.closest(".tjfotos.tjcarr")) return;
  // la foto grande ES un `<a>` al perfil (1665/1791) y ocupa casi toda la tarjeta: si el link se quedara con el
  // gesto no habria de donde agarrarla. el swipe arranca en cualquier parte y lo que cuida al link es el click de
  // abajo, que se come el que viene atras del gesto (un swipe no abre instagram)
  // caso 23: `top` guarda donde estaba el scroll de la tarjeta; si se movio, el gesto ya es scroll y no swipe
  tjSw = {x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, dy: 0, lado: false,
          ancho: $("seltarjeta").offsetWidth || 1, top: $("seltarjeta").scrollTop};
}, {passive: true});
$("seltarjeta").addEventListener("touchmove", function(e){
  var s = tjSw, p = e.touches[0];
  if(!s || !p) return;
  var dx = p.clientX - s.x, dy = p.clientY - s.y;
  if(!s.lado){
    // caso 23: si el browser ya se quedo con el gesto (empezo a scrollear la tarjeta, el `touchmove` deja de ser
    // cancelable o el `scrollTop` se movio), es scroll y se suelta para siempre: ningun `preventDefault` tardio
    // lo frenaria y el swipe terminaria cambiando de perfil arriba de un scroll
    if(e.cancelable === false || $("seltarjeta").scrollTop !== s.top){ tjSw = null; return; }
    var ady = Math.abs(dy), adx = Math.abs(dx);
    if(adx < TJ_SW_SLOP && ady < TJ_SW_SLOP) return;   // todavia dentro de la franja muerta: nada que decidir
    // 2286 {celu}: llegar a 10 px de costado no alcanza para quedarse con el gesto. el pulgar que arranca a
    // scrollear sale siempre un poco en diagonal (dx 11, dy 8 y el swipe se comia el scroll de la tarjeta, que
    // en el celu es casi toda foto): el costado tiene que GANARLE claro al vertical.
    // caso 23: y si no le gana, el gesto es de la tarjeta DESDE YA, no "se espera": antes el handler seguia
    // mirando, el browser scrolleaba mientras tanto, y una deriva de costado a mitad del scroll lo volvia swipe.
    if(adx < ady * TJ_SW_RATIO){ tjSw = null; return; }   // vertical o diagonal: era el scroll de la tarjeta
    s.lado = true;
  }
  e.preventDefault();   // agarrado de costado, el dedo mueve la tarjeta y ya no scrollea
  s.dx = dx; s.dy = dy;
  tjSwPoner(dx);
}, {passive: false});
["touchend", "touchcancel"].forEach(function(ev){
  $("seltarjeta").addEventListener(ev, function(){
    var s = tjSw; tjSw = null;
    if(!s || !s.lado) return;
    tjSwUlt = Date.now();
    tjSwSoltar(s.dx, s.ancho, ev === "touchend", s.dy);
  }, {passive: true});
});
$("seltarjeta").addEventListener("click", function(e){
  if(Date.now() - tjSwUlt < 400){ e.stopPropagation(); e.preventDefault(); }
}, true);
$("selback").addEventListener("click", function(){ if(lis.sub === "una") return lisAHome(); tjAtras(); });
$("selx").addEventListener("click", selX);
$("vtx").addEventListener("click", function(){ votCerrar(); });
window.addEventListener("keydown", function(ev){
  if(ev.key === "Enter" && !ev.shiftKey && sel.actual && !$("selmodal").classList.contains("oculta")){
    var tope = capaTope();
    if(tope && tope.nombre === "seleccion"){ ev.preventDefault(); selEnviar(); }
    return;
  }
  tjTecla(ev);
});
    }

    var _mod = {
      init: init,
      animGusto: animGusto,
      animMenuCerrar: animMenuCerrar,
      animPoner: animPoner,
      animSpinner: animSpinner,
      lisAbrirCuenta: lisAbrirCuenta,
      selAbrirCol: selAbrirCol,
      selArrancar: selArrancar,
      selBoton: selBoton,
      selBuzon: selBuzon,
      selCerrar: selCerrar,
      selDesdeWidgets: selDesdeWidgets,
      selMirar: selMirar,
      selPedir: selPedir,
      tinderSalir: tinderSalir,
      tjFocoAsegurar: tjFocoAsegurar,
      tjFull: tjFull,
      votAbrirPendiente: votAbrirPendiente,
      votArrancar: votArrancar,
      votCargar: votCargar,
      votCerrar: votCerrar,
      votEscribir: votEscribir,
      votLan: votLan,
      votLeer: votLeer,
      votacionAbrir: votacionAbrir,
      votacionSalir: votacionSalir,
      agente: {
      votArrancar: votArrancar,
      votCargar: votCargar,
      votPendiente: votPendiente,
      votAbrirPendiente: votAbrirPendiente,
      votSubir: votSubir,
      votRecibir: votRecibir,
      votAbrir: votAbrir,
      votElegir: votElegir,
      votBasta: votBasta,
      votMandarTexto: votMandarTexto,
      votCerrar: votCerrar,
      selArrancar: selArrancar,
      selMirar: selMirar,
      selSubir: selSubir,
      selAbrir: selAbrir,
      selAceptar: selAceptar,
      selEsTarjetas: selEsTarjetas,
      tjPintarCon: function(e, i){ sel.actual = e; sel.tj = i || 0; if(!i){ sel.tjVotos = 0; sel.tjFallidas = []; } tjPintar(); return sel.tj; },
      tjIndice: function(){ return sel.tj; },
      tjAtras: tjAtras,
      tjPedirMas: tjPedirMas,
      tjRegistros: tjRegistros,
      movVista: movVista,
      movGente: movGente,
      movPersona: movPersona,
      movTodos: movTodos,
      movPoner: movPoner,
      movSacar: movSacar,
      movEnviados: movEnviados,
      movTirar: movTirar,
      movPodar: movPodar,
      movDe: movDe,
      movReset: function(){ movs = {}; try{ localStorage.removeItem(MOV_LS); }catch(x){} return true; },
      gracPend: gracPend,
      gracPintar: gracPintar,
      gracDeshacer: gracDeshacer,
      tjFila: function(){ return ((sel.actual || {}).candidatas || []).map(function(c){ return c.id; }); },
      tjFotos: function(){ var c = tjActual(); return c ? (c.fotos || []).slice() : null; },
      tjHistorial: function(){ var hs = tjVentanaExplicita ? (sel.tjHistorial || []) : ((sel.tjEnviados || []).filter(function(h){ return !sel.sesion || h.ses === sel.sesion; }).concat(sel.tjHistorial || [])); return hs.map(function(h){ return h.col + ":" + h.c.id + ":" + h.q; }); },
      tjFlushOculto: function(){ return tjFlushOculto(); },
      tjVentana: function(n){ TJ_VENTANA = n; tjVentanaExplicita = n < 50; },
      tjEnviados: function(){ return (sel.tjEnviados || []).map(function(h){ return h.col + ":" + h.c.id + ":" + h.q; }); },
      filaFaltan: filaFaltan,
      filaSumar: filaSumar,
      tjToqueMs: function(ms){ TJ_TOQUE_MS = ms; TJ_BACK_MS = ms ? Math.min(ms, 120) : 0; },
      tjBackMs: function(ms){ if(ms !== undefined) TJ_BACK_MS = ms; return TJ_BACK_MS; },
      selCancelar: selCancelar,
      selX: selX,
      selSesion: function(){ return sel.sesion || null; },
      filaAplicar: filaAplicar,
      tjResumen: tjResumen,
      selTrasSubir: selTrasSubir,
      selAgotadas: function(a){ sel.agotadas = a || []; },
      selTotales: function(t){ sel.totales = t || {}; },
      tjVista: function(){ var t = $("seltarjeta"), m = $("selmodal"); return {abierto: !!sel.actual && !m.classList.contains("oculta"),
    candidata: t.getAttribute("data-candidata"), espera: !!t.querySelector(".tjespera"), cierre: !!t.querySelector(".tjcierre"),
    texto: t.textContent, agotada: !!(sel.actual && sel.actual.agotada),
    pantalla: m.classList.contains("pantalla")}; },
      tjAbrir: tjAbrir,
      tjReintentos: function(a){ TJ_REINTENTOS = a; },
      tjPrecargar: tjPrecargar,
      tjBufferearFoto: tjBufferearFoto,
      tjPrecargadas: function(){ return Object.keys(tjPre); },
      tinderPrecargarLista: tinderPrecargarLista,
      tinderPrecargarListas: tinderPrecargarListas,
      tinderPrecargarFondo: tinderPrecargarFondo,
      tjEstado: function(){ return {votos: sel.tjVotos || 0, fallidas: sel.tjFallidas || [], n: sel.actual ? sel.actual.candidatas.length : null,
    // 2134 {supervirtual}: los ids de la fila a la vista, en su orden (la lista virtual va por puntaje)
    fila: sel.actual ? sel.actual.candidatas.map(function(c){ return c.id; }) : []}; },
      selEnviarTexto: selEnviarTexto,
      selCerrar: selCerrar,
      selEnviar: selEnviar,
      tjTecla: tjTecla,
      selPoner: selPoner,
      selVotar: selVotar,
      selAbrirCol: selAbrirCol,
      selArranca: selArranca,
      selPedir: selPedir,
      selBoton: selBoton,
      selPendientes: selPendientes,
      lisAbrir: lisAbrir,
      lisPoner: lisPoner,
      lisPintar: lisPintar,
      lisAccionModal: lisAccionModal,
      lisFicha: lisFicha,
      lisAccionar: lisAccionar,
      stAbrir: stAbrir,
      stIr: stIr,
      stAtras: stAtras,
      stEstado: function(){ return {pk: st.pk, cuenta: st.cuenta, i: st.i, n: ((st.datos || {}).items || []).length, video: !!st.video,
    pedido: st.pedido, abierto: !!(st.modal && st.modal.abierto)}; },
      stDatos: function(d){ if(d){ stParar(); st.datos = d; st.i = 0; st.msg = ""; stPintar(); } return st.datos; },
      tjMover: tjMover,
      tjVisible: tjVisible,
      tjFocoReal: tjFocoReal,
      tjFocoAsegurar: tjFocoAsegurar,
      lisVotar: lisVotar,
      lisEnFila: lisEnFila,
      tjIr: tjIr,
      lisEntrar: lisEntrar,
      lisAHome: lisAHome,
      lisVolver: lisVolver,
      lisUnaPintar: lisUnaPintar,
      lisTocar: lisTocar,
      tjSwGuard: tjSwGuard,
      lisVotables: lisVotables,
      lisNum: lisNum,
      tjFilaFiltrada: tjFilaFiltrada,
      tjSwipe: function(dx, ancho){ if(!tjSwGuard()) return false; return tjSwSoltar(dx, ancho || ($("seltarjeta").offsetWidth || 1), true); },
      lisUna: function(){ return lis.una ? {clave: lis.una.clave, n: lis.una.n, gente: (lis.una.gente || []).length} : null; },
      lisCache: function(){ try{ return JSON.parse(localStorage.getItem(LIS_LS) || "null"); }catch(x){ return null; } },
      selFresco: selFresco,
      lisAviso: function(v){ if(v !== undefined) lis.aviso = v || ""; return lis.aviso || ""; },
      lisCacheTs: function(v){ if(v !== undefined) lis.cacheTs = v; return lis.cacheTs || 0; },
      lisFresco: lisFresco,
      filaCachePoner: function(col, lista, cs){
    var k = cacheClave(col, lista), s = (cs || []).slice();
    filaCache[k] = s;
    var m = selLeer("cache", {}); m[k] = s.slice(0, FILA_CACHE_TOPE); selEscribir("cache", m);
  },
      filaCacheVer: function(col, lista){ return cacheTraer(col, lista).map(function(c){ return c.id; }); },
      lisOlvidar: function(){ lis.datos = null; lis.ts = 0; try{ localStorage.removeItem(LIS_LS); }catch(x){} },
      selFiltro: function(){ return {lista: sel.filtro || null, titulo: sel.filtroTitulo || null}; },
      lisPiso: function(){ return lis.piso ? {clave: lis.piso.clave, motivo: lis.piso.motivo} :
                              (lis.una && lis.una.piso ? {clave: lis.una.clave, motivo: lis.una.piso} : null); },
      selSinFila: selSinFila,
      lisPisoTexto: lisPisoTexto,
      virtRanking: virtRanking,
      lisOrigen: function(){ return lis.origen; },
      lisScroll: function(){ return lis.scroll; },
      lisSub: function(){ return lis.sub; },
      lisDatos: function(d){ if(d){ lis.datos = limpiarListasSinDms(d); lis.ts = lis.cacheTs = Date.now(); lis.aviso = ""; } return lis.datos; },
      votItems: votItems,
      votMenuAbrir: votMenuAbrir,
      tinderAbrirCol: tinderAbrirCol,
      tjInyectarPersona: tjInyectarPersona,
      lisAbrirCuenta: lisAbrirCuenta,
      tinderHome: tinderHome,
      tinderSalir: tinderSalir,
      tjProcQs: tjProcQs,
      TJ_PROCS: TJ_PROCS,
      tinderFuera: function(){ tinderSalir(); if(vistaEs("tinder")) vistaVolver(); },
      tinderEnHome: function(){ return vistaEs("tinder") && lis.sub === "listas" && !sel.actual
    && !$("sellistas").classList.contains("oculta"); },
      votacionAbrir: votacionAbrir,
      votacionHay: votacionHay,
      votacionPend: votacionPend,
      tinderSub: function(){ return vistaEs("tinder") ? lis.sub : null; },
      tjBotones: function(col){ return tjBotones({coleccion: col}); },
      selDesdeWidgets: selDesdeWidgets,
      selLimpiar: selLimpiar,
      votCerrada: votCerrada,
      widFrescoMs: WID_FRESCO_MS,
      selSubirPronto: selSubirPronto,
      selJuntarMs: SEL_JUNTAR_MS,
      selSembrarPend: function(ps){ selEscribir("pend", ps || []); },
      votSembrar: function(o){ Object.keys(o || {}).forEach(function(k){ votEscribir(k, o[k]); }); },
      selPutStub: function(f){ selPutStub = f; },
      selEstado: function(){ return {abierto: !!sel.actual, col: sel.actual && sel.actual.coleccion, pend: selLeer("pend", []), fuente: sel.fuente,
                                 n: sel.actual ? (sel.actual.candidatas || []).length : 0,   // 2325 {votador}: cuantas tarjetas quedaron en la fila abierta
                                 marcadas: selMarcadas(), abiertas: sel.abiertas.map(function(a){ return a.coleccion; })}; },
      selFlushMin: function(){ return SEL_FLUSH_MIN; },
      selReset: function(){ sel.actual = null; sel.sesion = null; sel.abiertas = []; sel.ignorada = {}; sel.filaDe = {}; sel.tjHistorial = []; sel.tjEnviados = []; selTs = 0; sel.agotadas = []; sel.totales = {}; filaCache = {}; tinderPreTs = {}; tinderPreVuelo = {}; salidos = {}; tjVotandoYa = {}; tjVentanaExplicita = false; lis.aviso = "";
                        var _st = $("seltarjeta"); if(_st){ _st.removeAttribute("data-candidata"); _st.removeAttribute("data-coleccion"); _st.removeAttribute("data-sesion"); _st.textContent = ""; }
                        ["pend", "hechas", "fila", "cache"].forEach(function(s){ try{ localStorage.removeItem("agente_sel_" + s); }catch(x){} });
                        movs = {}; try{ localStorage.removeItem(MOV_LS); }catch(x){} },
      selFila: function(){ return selLeer("fila", {}); },
      animRanking: animRanking,
      animSpinner: animSpinner,
      animSinVer: animSinVer,
      animValida: animValida,
      animRotable: animRotable,
      animGus: animGus,
      animMenuAbrir: animMenuAbrir,
      animMenuCerrar: animMenuCerrar,
      animPoner: animPoner,
      animIdx: animIdx,
      animColor: animColor,
      animGusto: animGusto,
      animGustosSubir: animGustosSubir,
      animPeso: animPeso,
      animPintar: animPintar,
      amEstado: function(){ return {abierto: !$("animmenu").classList.contains("oculta"), anim: amAnim && amAnim.id,
                                 pend: votLeer("gustos_pend", []), loc: votLeer("gustos_loc", null), gustos: anims.gustos,
                                 estado: $("amestado").textContent}; },
      amReset: function(){ ["gustos_pend", "gustos_loc"].forEach(function(s){ try{ localStorage.removeItem("agente_votos_" + VOT_COL + "_" + s); }catch(x){} }); },
      votEstado: function(){ return {abierto: votAbierto, par: votPar ? [votPar[0].id, votPar[1].id] : null, pend: votLeer("pend", []),
                                 basta: votLeer("basta", false), items: anims.items.length, votos: votTodos().length,
                                 abierta: anims.abierta, fuente: anims.fuente, animados: animEls.length, timer: !!animTimer,
                                 giro: animEls.some(function(x){ return x.el === document.querySelector("#vuelo .giro"); })}; },
      votReset: function(){ anims = {items: [], votos: [], abierta: null, fuente: null, gustos: {puntaje: {}, ids: []}}; votPar = null; votUlt = 0; votAuto = false;
                        ["pend", "basta", "cache"].forEach(function(s){ try{ localStorage.removeItem("agente_votos_" + VOT_COL + "_" + s); }catch(x){} }); }
      }
    };
    Object.defineProperties(_mod, {
      VOT_COL: { get: function(){ return VOT_COL; }, set: function(v){ VOT_COL = v; }, enumerable: true },
      animEls: { get: function(){ return animEls; }, set: function(v){ animEls = v; }, enumerable: true },
      sel: { get: function(){ return sel; }, set: function(v){ sel = v; }, enumerable: true }
    });
    return _mod;
  }

  root.FlosVotador = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
