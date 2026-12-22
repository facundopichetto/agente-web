// Vistas del votador: seleccion con checkboxes, vista `votar`, cierre/cancelacion y visor de stories (Ola 1.5b, orden 7443).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosVotadorVistas y es instanciado por web/modulos/votador.js.
(function (root) {
  "use strict";

  function crear(ctx, vt) {
    var $ = ctx.$, REPO = ctx.REPO;
    var api = ctx.api, bajarImagen = ctx.bajarImagen, capaMostrar = ctx.capaMostrar, capaOcultar = ctx.capaOcultar;
    var fmtTiempo = ctx.fmtTiempo, lidNuevo = ctx.lidNuevo, mandar = ctx.mandar, modalMolde = ctx.modalMolde;
    var vistaEs = ctx.vistaEs, vistaPoner = ctx.vistaPoner, vistaVolver = ctx.vistaVolver, vvActual = ctx.vvActual;

    var sel = vt.sel;
    var animBraille = function(a){ return vt.anim.animBraille(a); };
    var animValida = function(a){ return vt.anim.animValida(a); };
    var animPoner = function(el, a, t0){ return vt.anim.animPoner(el, a, t0); };
    var animSacar = function(el){ return vt.anim.animSacar(el); };
    var votPendiente = function(){ return vt.anim.votPendiente(); };
    var votAbrirPendiente = function(){ return vt.anim.votAbrirPendiente(); };
    var selLeer = function(s, d){ return vt.movs.selLeer(s, d); };
    var selEscribir = function(s, v){ return vt.movs.selEscribir(s, v); };
    var selSubir = function(){ return vt.movs.selSubir(); };
    var selPendientes = function(){ return vt.movs.selPendientes(); };
    var movTirar = function(c, s){ return vt.movs.movTirar(c, s); };
    var cacheTraer = function(c, l){ return vt.movs.cacheTraer(c, l); };
    var pieTraer = function(c, l){ return vt.movs.pieTraer(c, l); };
    var tjListaCircular = function(l){ return vt.movs.tjListaCircular(l); };
    var tjAbrir = function(e){ return vt.tjAbrir(e); };
    var tjPantalla = function(){ return vt.tjPantalla(); };
    var tjFull = function(){ return vt.tjFull(); };
    var tjSubirLocales = function(e){ return vt.tjSubirLocales(e); };
    var lisAHome = function(){ return vt.listas.lisAHome(); };
    var lisVolver = function(){ return vt.listas.lisVolver(); };
    var lisPintar = function(){ return vt.listas.lisPintar(); };
    var lisUnaPintar = function(){ return vt.listas.lisUnaPintar(); };
    var tinderHome = function(f){ return vt.listas.tinderHome(f); };
    var votItems = function(){ return vt.listas.votItems(); };

// ---------- seleccion con checkboxes (orden 1388) ----------
var SOLO_TARJETAS = ["ig-embudo"];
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
  if(c){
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
function selEsTarjetas(e){
  if(!e) return false;
  if(e.modo) return e.modo === "tarjetas";
  return (e.candidatas || []).some(function(c){ return c.fotos || c.privada !== undefined || c.etiquetas; });
}
function selModoLista(lista){
  $("selmodal").classList.toggle("pantalla", !lista);
  $("selmodal").classList.remove("home");
  $("selmodal").classList.remove("sintit");
  $("sellistas").classList.add("oculta");
  lisXVer(true);
  var pie = document.querySelector("#selmodal .selpie");
  if(pie) pie.classList.remove("oculta");
  vt.listas.lis.sub = "votar";
  $("sellista").classList.toggle("oculta", !lista);
  $("seltarjeta").classList.toggle("oculta", lista);
  $("selacciones").classList.toggle("oculta", lista);
  $("selextras").classList.toggle("oculta", lista);
  if(lista) $("selnota").classList.add("oculta");
  $("selback").classList.toggle("oculta", lista);
  $("seltxt").classList.toggle("oculta", !lista);
  var b = document.querySelector("#selmodal .selbtns");
  if(b) b.classList.toggle("oculta", !lista);
}
function selAbrir(e){
  if(!e || !e.candidatas || !e.candidatas.length) return false;
  if(SOLO_TARJETAS.indexOf(e.coleccion) >= 0 && e.modo !== "tarjetas"){ console.warn("seleccion " + e.coleccion + ": modo checkbox desactivado"); return false; }
  if(selEsTarjetas(e)) return tjAbrir(e);
  sel.actual = e;
  selModoLista(true);
  $("seltitulo").textContent = e.titulo || e.coleccion;
  var ls = $("sellista");
  ls.textContent = "";
  var frag = document.createDocumentFragment(), animsPend = [];
  e.candidatas.forEach(function(c){
    var l = document.createElement("label"), i = document.createElement("input"), t = document.createElement("span");
    l.className = "selitem"; t.className = "seltxt";
    i.type = "checkbox"; i.value = c.id; i.checked = !!c.premarcada;
    i.addEventListener("change", selCuenta);
    [["selnom", c.titulo || c.id], ["seldet", c.detalle], ["selmot", c.motivo]].forEach(function(p){
      if(!p[1]) return;
      var s = document.createElement("span"); s.className = p[0]; s.textContent = p[1]; t.appendChild(s);
      if(p[0] === "selnom" && c.cuenta){
        var k = document.createElement("span"); k.className = "selcta"; k.textContent = "@" + c.cuenta; s.appendChild(k);
      }
    });
    l.appendChild(i);
    if(c.foto && /^img\//.test(c.foto)){
      var f = document.createElement("span");
      f.className = "selfoto"; f.textContent = (c.titulo || c.id).charAt(0).toUpperCase();
      l.appendChild(f);
      (function(fEl){
        bajarImagen(c.foto).then(function(url){
          var im = document.createElement("img"); im.alt = ""; im.src = url; fEl.textContent = ""; fEl.appendChild(im);
        }).catch(function(){});
      })(f);
    }
    var an = c.anim && animBraille({id: "sel-" + c.id, frames: c.anim.frames, intervalo: c.anim.intervalo,
                                    colores: c.anim.colores, ritmo: c.anim.ritmo});
    if(an && animValida(an)){
      var w = document.createElement("span"), s = document.createElement("span");
      w.className = "selanim"; w.appendChild(s); l.appendChild(w); l.appendChild(t); frag.appendChild(l);
      animsPend.push([s, an]);
    } else { l.appendChild(t); frag.appendChild(l); }
    if(c.link && /^https:\/\//.test(c.link)){
      var a = document.createElement("a");
      a.className = "sellink"; a.href = c.link; a.target = "_blank"; a.rel = "noopener"; a.textContent = "ver";
      a.addEventListener("click", function(ev){ ev.stopPropagation(); });
      l.appendChild(a);
    }
  });
  ls.appendChild(frag);
  animsPend.forEach(function(p){ animPoner(p[0], p[1]); });
  $("seltxt").value = ""; $("selestado").textContent = "";
  $("seltxt").placeholder = "algo para sumar (va al chat de " + (e.tema || "flos") + ")";
  selCuenta();
  vistaPoner("votar");
  capaMostrar("selmodal");
  ls.scrollTop = 0;
  return true;
}

// ---------- cierre, cancelacion, aceptar y vista `votar` ----------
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
  movTirar(e.coleccion, ses);
  sel.ignorada[e.coleccion] = e.abrir_ts;
  sel.actual = null; sel.sesion = null; sel.sesionVotos = [];
  selModoLista(true);
  if(vistaEs("tinder")){ vt.listas.lis.origen = null; tinderHome(); } else selSalir();
  tjFull();
  selBoton();
  selSubir();
  return true;
}
function selX(){
  if(sel.actual && tjPantalla() && sel.actual.continua){
    tjSubirLocales(sel.actual);
    sel.ignorada[sel.actual.coleccion] = sel.actual.abrir_ts;
    sel.actual = null; sel.sesion = null; sel.sesionVotos = []; sel.tjEnviados = [];
    selModoLista(true);
    if(vistaEs("tinder")){ vt.listas.lis.origen = null; tinderHome(); } else selSalir();
    tjFull(); selBoton(); selSubir();
    return true;
  }
  if(sel.actual) return tjPantalla() ? selCancelar() : (selCerrar(), true);
  if(vistaEs("tinder") && vt.listas.lis.sub === "una") return lisAHome();
  vt.listas.lis.sub = "listas";
  capaOcultar("selmodal");
  vistaVolver();
  selBoton();
  return true;
}
function lisXVer(hay){
  var x = $("selx");
  if(!x) return false;
  x.classList.toggle("oculta", !hay);
  return hay;
}
function selCerrar(){
  try{ (window.__cierres = window.__cierres || []).push("selCerrar " + new Error().stack.split("\n").slice(1,4).join(" | ")); }catch(x){}
  var tj = vistaEs("tinder"), sub = vt.listas.lis.sub;
  if(sel.actual && tjPantalla()) tjSubirLocales(sel.actual);
  if(sel.actual) sel.ignorada[sel.actual.coleccion] = sel.actual.abrir_ts;
  sel.actual = null; sel.sesion = null; sel.sesionVotos = []; sel.tjEnviados = [];
  selModoLista(true);
  if(tj && sub !== "listas" && sub !== "una"){ lisVolver(); tjFull(); selBoton(); return; }
  if(tj && sub === "una"){ lisAHome(); tjFull(); selBoton(); return; }
  capaOcultar("selmodal");
  if(tj || (vistaEs("votar") && !votacionHay())) vistaVolver();
  tjFull();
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
  selSalir();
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
function selSalir(){
  if(vistaEs("tinder")) return lisVolver();
  capaOcultar("selmodal");
  if(vistaEs("votar") && !votacionHay()) vistaVolver();
  return false;
}
function selVotar(){
  if(sel.actual) return false;
  vt.listas.lis.origen = null;
  var p = selPendientes(), e = p.filter(function(a){ return sel.ignorada[a.coleccion] !== a.abrir_ts; })[0] || p[0];
  if(!e) return votAbrirPendiente();
  delete sel.ignorada[e.coleccion];
  var ok = selAbrir(e);
  selBoton();
  return ok;
}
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
function selEnviar(){
  if(!sel.actual) return selCerrar();
  var x = $("seltxt");
  if(!x.classList.contains("oculta") && x.value.trim()) selEnviarTexto();
  if(tjPantalla()) tjSubirLocales(sel.actual);
  selCerrar();
  return true;
}
function selTxtCrecer(){
  var x = $("seltxt");
  x.style.height = "auto";
  x.style.height = Math.min(x.scrollHeight + 2, Math.round((vvActual() ? vvActual().height : innerHeight) * 0.4)) + "px";
  if(document.activeElement === x) x.scrollTop = x.scrollHeight;
}
function selBoton(){
  var lis = vt.listas.lis;
  if(vistaEs("tinder") && !sel.actual && lis.sub !== "listas" && lis.sub !== "una"){ vistaVolver(); return; }
  if(vistaEs("votar") && !votacionHay()){ vistaVolver(); return; }
  var n = votItems().reduce(function(s, x){ return s + (x.n || 0); }, 0), b = $("ver-votar");
  b.title = n ? "instatinder: " + n + " en las listas" : "instatinder: nada por ahora";
  b.classList.toggle("apagado", !n);
  b.classList.toggle("oculta", vistaEs("tinder") || !!sel.actual || !$("votar").classList.contains("oculta"));
  if(vistaEs("tinder") && lis.sub === "listas" && !sel.actual) lisPintar();
  else if(vistaEs("tinder") && lis.sub === "una" && !sel.actual) lisUnaPintar();
  votacionBoton();
}

// ---------- 1933 {instatinder}: la vista `votar` ----------
function votacionPend(){
  var p = selPendientes().filter(function(a){ return !selEsTarjetas(a); });
  return p.filter(function(a){ return sel.ignorada[a.coleccion] !== a.abrir_ts; })
    .concat(p.filter(function(a){ return sel.ignorada[a.coleccion] === a.abrir_ts; }));
}
function votacionHay(){ return votPendiente() || vt.anim.votAbierto || votacionPend().length > 0 || (!!sel.actual && !tjPantalla()); }
function votacionBoton(){
  var b = $("ver-votacion");
  if(!b) return;
  var hay = votacionHay();
  b.title = hay ? "votar" : "votar: nada por ahora";
  b.classList.toggle("oculta", !hay || vistaEs("votar"));
}
function votacionAbrir(){
  var e = votacionPend()[0];
  if(sel.actual && !tjPantalla()){ vistaPoner("votar"); capaMostrar("selmodal"); return true; }
  if(vt.anim.votAbierto){ vistaPoner("votar"); capaMostrar("votar"); return true; }
  if(e){ delete sel.ignorada[e.coleccion]; var ok = selAbrir(e); selBoton(); return ok; }
  return votAbrirPendiente();
}
function votacionSalir(){
  if(vt.anim.votAbierto){ vt.anim.votAbierto = false; capaOcultar("votar"); animSacar($("votar")); }
  if(sel.actual && !tjPantalla()){
    sel.ignorada[sel.actual.coleccion] = sel.actual.abrir_ts;
    sel.actual = null;
    capaOcultar("selmodal");
  }
}

// ---------- 2081 {stories}: anillo de story y visor adentro del board ----------
var ST_POLL = 2000, ST_TOPE = 20;
var st = {modal: null, pk: null, cuenta: "", i: 0, datos: null, pedido: 0, timer: null, cu: null, msg: "",
          video: null, reloj: null};
function stAnillo(fo, p){
  var s = p && p.story;
  if(!fo || !s || (s.tipo !== "normal" && s.tipo !== "close")) return false;
  fo.classList.add("staro", s.tipo === "close" ? "staro-close" : "staro-normal");
  if(s.visto) fo.classList.add("stvisto");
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
  if(st.video){ try { st.video.pause(); } catch(e){} st.video = null; }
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
    var dura = "video" + (it.dura ? " de " + fmtTiempo(it.dura) : "");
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
  var reloj = setTimeout(function(){ if(vd.readyState < 2) caer("el video no arrancó"); }, 8000);
  vd.addEventListener("loadeddata", function(){ clearTimeout(reloj); if(im.parentNode) im.classList.add("oculta"); });
  st.video = vd; st.reloj = reloj;
  if(it.foto) bajarImagen(it.foto).then(function(url){ vd.poster = url; }).catch(function(){});
  var bajar = function(){
    if(st.video !== vd || cayo) return;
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

    return {
      lisXVer: lisXVer,
      selAbrir: selAbrir,
      selAbrirCol: selAbrirCol,
      selAceptar: selAceptar,
      selBoton: selBoton,
      selCancelar: selCancelar,
      selCerrar: selCerrar,
      selCuenta: selCuenta,
      selEncolar: selEncolar,
      selEnviar: selEnviar,
      selEnviarTexto: selEnviarTexto,
      selEsTarjetas: selEsTarjetas,
      selMarcadas: selMarcadas,
      selModoLista: selModoLista,
      selSalir: selSalir,
      selTxtCrecer: selTxtCrecer,
      selVotar: selVotar,
      selX: selX,
      stAbrir: stAbrir,
      stAnillo: stAnillo,
      stAtras: stAtras,
      stDatos: function(d){ if(d){ stParar(); st.datos = d; st.i = 0; st.msg = ""; stPintar(); } return st.datos; },
      stEstado: function(){ return {pk: st.pk, cuenta: st.cuenta, i: st.i, n: ((st.datos || {}).items || []).length, video: !!st.video,
        pedido: st.pedido, abierto: !!(st.modal && st.modal.abierto)}; },
      stIr: stIr,
      votacionAbrir: votacionAbrir,
      votacionBoton: votacionBoton,
      votacionHay: votacionHay,
      votacionPend: votacionPend,
      votacionSalir: votacionSalir
    };
  }

  root.FlosVotadorVistas = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
