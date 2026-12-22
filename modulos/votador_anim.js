// Votador por pares, animaciones del spinner y menu de gustos (Ola 1.5b, orden 7443).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosVotadorAnim y es instanciado por web/modulos/votador.js.
(function (root) {
  "use strict";

  function crear(ctx, vt) {
    var $ = ctx.$, lan = ctx.lan;
    var capaMostrar = ctx.capaMostrar, capaOcultar = ctx.capaOcultar, lanFetch = ctx.lanFetch;
    var lidNuevo = ctx.lidNuevo, mandar = ctx.mandar, probarLan = ctx.probarLan;
    var vistaEs = ctx.vistaEs, vistaPoner = ctx.vistaPoner, vistaVolver = ctx.vistaVolver;

    var selBoton = function(){ return vt.vistas.selBoton(); };
    var votacionHay = function(){ return vt.vistas.votacionHay(); };
    var selBuzon = function(col, regs){ return vt.movs.selBuzon(col, regs); };

// ---------- votador por pares y animaciones del spinner (orden 1373) ----------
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
function animColor(a, ms){ return a.colores && a.colores.length === a.frames.length ? a.colores[animIdx(a, ms)] : ""; }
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
  el.dataset.medida = a.frames[0];
  animEls = animEls.filter(function(x){ return x.el !== el; });
  var x = {el: el, a: a, t0: t0 || Date.now()};
  animEls.push(x);
  animPintar(el, animCuadro(a, Date.now() - x.t0), animColor(a, Date.now() - x.t0));
  if(!animTimer) animTimer = setInterval(animTick, ANIM_TICK);
}
function animSacar(dentro){
  animEls = animEls.filter(function(x){ return !dentro.contains(x.el); });
  if(!animEls.length && animTimer){ clearInterval(animTimer); animTimer = null; }
}
// 7443: poda nodos desconectados y evita mutar DOM a 25fps cuando la pestana esta oculta
function animTick(){
  animEls = animEls.filter(function(x){ return x.el.isConnected; });
  if(!animEls.length){ clearInterval(animTimer); animTimer = null; return; }
  if(document.hidden) return;
  var ahora = Date.now();
  animEls.forEach(function(x){
    animPintar(x.el, animCuadro(x.a, ahora - x.t0), animColor(x.a, ahora - x.t0));
  });
}
function votLeer(s, def){
  try{ var v = localStorage.getItem("agente_votos_" + VOT_COL + "_" + s); return v === null ? def : JSON.parse(v); }catch(x){ return def; }
}
function votEscribir(s, v){ try{ localStorage.setItem("agente_votos_" + VOT_COL + "_" + s, JSON.stringify(v)); }catch(x){} }
function votMs(ts){ ts = Number(ts) || 0; return ts > 1e11 ? ts : ts * 1000; }
function votCerrada(){
  votEscribir("pend", []);
  votEscribir("basta", false);
  if(votAbierto && $("vtfin").classList.contains("oculta")) votCerrar();
}
function votRecibir(e, fuente){
  if(!e || !e.items) return false;
  var its = e.items.filter(function(a){ return animValida(a) && animRotable(a); }).map(animBraille);
  if(!its.length) return false;
  anims.items = its;
  if(e.votos) anims.votos = e.votos;
  if(e.gustos) anims.gustos = animGusServer(e.gustos);
  fuente = fuente || "server";
  if(typeof e.abierta === "boolean" && fuente === "server"){
    anims.abierta = e.abierta;
    if(e.abierta === false) votCerrada();
  }
  anims.fuente = fuente;
  votEscribir("cache", {items: anims.items, votos: anims.votos, gustos: anims.gustos});
  return true;
}
var ANIM_TOPE = 4;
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
  if(!Array.isArray(loc)) loc = [];
  loc.forEach(function(r){
    if(!r || !r.id || !r.anim || ids[r.id]) return;
    viva.push(r);
    p[r.anim] = (p[r.anim] || 0) + (+r.d || 0);
  });
  if(viva.length !== loc.length) votEscribir("gustos_loc", viva);
  return {puntaje: p};
}
function animPeso(id, g){ return Math.max(1, 1 + ((g || animGus()).puntaje[id] || 0)); }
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
function animSpinner(azar){
  var g = animGus(), pool = anims.items, tot = 0;
  if(!pool.length) return null;
  pool.forEach(function(a){ tot += animPeso(a.id, g); });
  var x = (azar === undefined ? Math.random() : azar) * tot;
  for(var i = 0; i < pool.length; i++){ x -= animPeso(pool[i].id, g); if(x < 0) return pool[i]; }
  return pool[pool.length - 1];
}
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
  vistaPoner("votar");
  capaMostrar("votar");
  votPintar();
  selBoton();
  return true;
}
function votCerrar(){
  votAbierto = false;
  capaOcultar("votar");
  animSacar($("votar"));
  if(vistaEs("votar") && !votacionHay()) vistaVolver();
  selBoton();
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
function votLan(reintentos){
  if(lan.base) return Promise.resolve(lan.base);
  var n = reintentos === undefined ? 1 : reintentos;
  return probarLan().then(function(b){
    if(b || n <= 0) return b || null;
    return votLan(n - 1);
  });
}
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
function votCargar(){
  var c = votLeer("cache", null);
  if(!anims.items.length && c) votRecibir(c, "cache");
  return votSubir().then(function(ok){
    if(ok || anims.items.length) return ok;
    return fetch("animaciones.json?v=" + Date.now(), {cache: "no-store"}).then(function(r){ return r.json(); })
      .then(function(j){ votRecibir({items: j.animaciones}, "pages"); return false; }, function(){ return false; });
  });
}
var votAuto = false;
function votPendiente(){ return anims.abierta === true && !votAbierto && !votLeer("basta", false); }
function votAbrirPendiente(){
  if(!votPendiente()) return false;
  votAuto = true;
  return votAbrir();
}
function votArrancar(){
  return votCargar().then(function(){
    selBoton();
    animGustosSubir();
    if(!votCadaTimer) votCadaTimer = setInterval(function(){
      if(votAbierto || votLeer("pend", []).length || votLeer("basta", false)) votSubir();
      if(votLeer("gustos_pend", []).length) animGustosSubir();
    }, VOT_CADA);
  });
}

// ---------- 1453: tocar el spinner abre un menu chico ----------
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
          function(){ return selBuzon("animaciones-gustos", pend).then(function(){ sacar(); return true; }); })
    .catch(function(){ return false; })
    .then(function(ok){ amSubiendo = null; return ok; });
  return amSubiendo;
}

    var api = {
      amEstado: function(){ return {abierto: !$("animmenu").classList.contains("oculta"), anim: amAnim && amAnim.id,
                                 pend: votLeer("gustos_pend", []), loc: votLeer("gustos_loc", null), gustos: anims.gustos,
                                 estado: $("amestado").textContent}; },
      amReset: function(){ ["gustos_pend", "gustos_loc"].forEach(function(s){ try{ localStorage.removeItem("agente_votos_" + VOT_COL + "_" + s); }catch(x){} }); },
      animBraille: animBraille,
      animColor: animColor,
      animGus: animGus,
      animGusServer: animGusServer,
      animGusto: animGusto,
      animGustosSubir: animGustosSubir,
      animIdx: animIdx,
      animMenuAbrir: animMenuAbrir,
      animMenuCerrar: animMenuCerrar,
      animPeso: animPeso,
      animPintar: animPintar,
      animPoner: animPoner,
      animRanking: animRanking,
      animRotable: animRotable,
      animSacar: animSacar,
      animSinVer: animSinVer,
      animSpinner: animSpinner,
      animValida: animValida,
      votAbrir: votAbrir,
      votAbrirPendiente: votAbrirPendiente,
      votArrancar: votArrancar,
      votBasta: votBasta,
      votCargar: votCargar,
      votCerrada: votCerrada,
      votCerrar: votCerrar,
      votElegir: votElegir,
      votEscribir: votEscribir,
      votEstado: function(){ return {abierto: votAbierto, par: votPar ? [votPar[0].id, votPar[1].id] : null, pend: votLeer("pend", []),
                                 basta: votLeer("basta", false), items: anims.items.length, votos: votTodos().length,
                                 abierta: anims.abierta, fuente: anims.fuente, animados: animEls.length, timer: !!animTimer,
                                 giro: animEls.some(function(x){ return x.el === document.querySelector("#vuelo .giro"); })}; },
      votLan: votLan,
      votLeer: votLeer,
      votMandarTexto: votMandarTexto,
      votPendiente: votPendiente,
      votRecibir: votRecibir,
      votReset: function(){ anims = {items: [], votos: [], abierta: null, fuente: null, gustos: {puntaje: {}, ids: []}}; votPar = null; votUlt = 0; votAuto = false;
                        ["pend", "basta", "cache"].forEach(function(s){ try{ localStorage.removeItem("agente_votos_" + VOT_COL + "_" + s); }catch(x){} }); },
      votSembrar: function(o){ Object.keys(o || {}).forEach(function(k){ votEscribir(k, o[k]); }); },
      votSubir: votSubir
    };
    Object.defineProperties(api, {
      VOT_COL: { get: function(){ return VOT_COL; }, set: function(v){ VOT_COL = v; }, enumerable: true },
      animEls: { get: function(){ return animEls; }, set: function(v){ animEls = v; }, enumerable: true },
      anims: { get: function(){ return anims; }, set: function(v){ anims = v; }, enumerable: true },
      votAbierto: { get: function(){ return votAbierto; }, set: function(v){ votAbierto = v; }, enumerable: true }
    });
    return api;
  }

  root.FlosVotadorAnim = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
