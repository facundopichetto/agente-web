// Fachada y motor de tarjetas del votador (Ola 1.5b modularizacion, orden 7443).
// Delega en: votador_anim.js (FlosVotadorAnim), votador_movs.js (FlosVotadorMovs),
// votador_vistas.js (FlosVotadorVistas) y votador_listas.js (FlosVotadorListas).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosVotador y recibe sus dependencias del shell via crear(ctx).
(function (root) {
  "use strict";

  function crear(ctx) {
    var $ = ctx.$, imgUrls = ctx.imgUrls, lan = ctx.lan;
    var ajustarAlto = ctx.ajustarAlto, bajarImagen = ctx.bajarImagen, capaMostrar = ctx.capaMostrar;
    var capaTope = ctx.capaTope, lanFetch = ctx.lanFetch, lidNuevo = ctx.lidNuevo, moldeBoton = ctx.moldeBoton;
    var probarLan = ctx.probarLan, srcBuzon = ctx.srcBuzon, verImagen = ctx.verImagen;
    var vistaEs = ctx.vistaEs, vistaPoner = ctx.vistaPoner;

    var sel = {abiertas: [], actual: null, tj: 0, subiendo: null, otra: false, timer: null, ignorada: {},
               wid: null, widFresco: null, fuente: null, filaDe: {}};

    var TJ_PROCS = {
      "ig-embudo": {nombre: "candidates", botones: [
        {q: "ignorar", tipo: "bajar", aria: "ignore"},
        {q: "maybe", tipo: "maybe", aria: "move to maybe"},
        {q: "queda", tipo: "subir", aria: "move up to interested"}]},
      "ig-seguir": {nombre: "start following", botones: [
        {q: "bajar", tipo: "bajar", aria: "move down to maybe"},
        {q: "igual", tipo: "igual", aria: "keep in interested"},
        {q: "subir", tipo: "subir", aria: "follow"}]},
      "ig-dejar": {nombre: "unfollow", botones: [
        {q: "bajar", tipo: "bajar", aria: "unfollow + move down to maybe"},
        {q: "igual", tipo: "igual", aria: "leave as is"},
        {q: "ignorar", tipo: "no", aria: "ignore, you keep following her"}]},
      "ig-arrepentir": {nombre: "second thoughts", botones: [
        {q: "bajar", tipo: "bajar", aria: "ignore"},
        {q: "igual", tipo: "igual", aria: "leave as is"},
        {q: "cortar", tipo: "no", aria: "unfollow + ignore"}]},
      "ig-maybe": {nombre: "maybe", botones: [
        {q: "bajar", tipo: "bajar", aria: "ignore"},
        {q: "igual", tipo: "igual", aria: "keep in maybe"},
        {q: "subir", tipo: "subir", aria: "move up to interested"}]},
      "ig-genero": {nombre: "gender tagging", botones: [
        {q: "etq_mujer", tipo: "mujer", aria: "woman"},
        {q: "etq_nose", tipo: "nose", aria: "not sure"},
        {q: "etq_varon", tipo: "varon", aria: "man"}]}
    };
    var TJ_PROC_ORDEN = ["ig-embudo", "ig-seguir", "ig-dejar", "ig-maybe", "ig-arrepentir"];
    function tjProc(col){ return TJ_PROCS[col] || TJ_PROCS["ig-embudo"]; }

    var TJ_SVG = {
      bajar: '<svg viewBox="0 0 20 20" width="23" height="23" aria-hidden="true" focusable="false">' +
        '<path d="M10 3.2v12M4.6 10.4 10 15.8l5.4-5.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      subir: '<svg viewBox="0 0 20 20" width="23" height="23" aria-hidden="true" focusable="false">' +
        '<path d="M10 16.8v-12M4.6 9.6 10 4.2l5.4 5.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      no: '<svg viewBox="0 0 20 20" width="23" height="23" aria-hidden="true" focusable="false">' +
        '<path d="M5 5l10 10M15 5 5 15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
      follow: '<svg viewBox="0 0 20 20" width="23" height="23" aria-hidden="true" focusable="false">' +
        '<path d="M10 4.2v11.6M4.2 10h11.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
      mover: '<svg viewBox="0 0 20 20" width="23" height="23" aria-hidden="true" focusable="false">' +
        '<path d="M3.5 10h12M10.4 4.6 15.8 10l-5.4 5.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      mujer: '<svg viewBox="0 0 20 20" width="23" height="23" aria-hidden="true" focusable="false">' +
        '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10" cy="7.4" r="4.1"/>' +
        '<path d="M10 11.5v5.6M7.3 14.6h5.4"/></g></svg>',
      varon: '<svg viewBox="0 0 20 20" width="23" height="23" aria-hidden="true" focusable="false">' +
        '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
        '<circle cx="8.4" cy="11.6" r="4.1"/><path d="M11.6 8.4 16.5 3.5M12.2 3.5h4.3v4.3"/></g></svg>'
    };

    var vt = {
      sel: sel,
      TJ_PROC_ORDEN: TJ_PROC_ORDEN,
      tjProc: tjProc,
      tjActual: function(){ return tjActual(); },
      tjPantalla: function(){ return tjPantalla(); },
      tjPintar: function(){ return tjPintar(); },
      tjContar: function(){ return tjContar(); },
      tjIng: function(e){ return tjIng(e); },
      tjEsSuper: function(){ return tjEsSuper(); },
      tjEnFiltro: function(c){ return tjEnFiltro(c); },
      tjOrdenSuper: function(cs){ return tjOrdenSuper(cs); },
      tjFilaFiltrada: function(e, f){ return tjFilaFiltrada(e, f); },
      tjAbrir: function(e){ return tjAbrir(e); },
      tjIr: function(id){ return tjIr(id); },
      tjHist: function(e){ return tjHist(e); },
      tjEnviarVoto: function(e, h){ return tjEnviarVoto(e, h); },
      tjFull: function(){ return tjFull(); },
      tjSubirLocales: function(e){ return tjSubirLocales(e); },
      tjBufferearFoto: function(f){ return tjBufferearFoto(f); },
      tjAplicarCuentaFresca: function(j){ return tjAplicarCuentaFresca(j); }
    };

    var anim = vt.anim = root.FlosVotadorAnim.crear(ctx, vt);
    var movs = vt.movs = root.FlosVotadorMovs.crear(ctx, vt);
    var vistas = vt.vistas = root.FlosVotadorVistas.crear(ctx, vt);
    var listas = vt.listas = root.FlosVotadorListas.crear(ctx, vt);

    // Atajos locales a los submodulos
    var votLan = anim.votLan;
    var SEL_FLUSH_MIN = movs.SEL_FLUSH_MIN, SEL_PEDIR_MS = movs.SEL_PEDIR_MS;
    var selLeer = movs.selLeer, selEscribir = movs.selEscribir;
    var selPedir = movs.selPedir, selEsperar = movs.selEsperar, selListaDe = movs.selListaDe;
    var selSubir = movs.selSubir, selSubirPronto = movs.selSubirPronto, selIrse = movs.selIrse;
    var cacheTraer = movs.cacheTraer, cacheGuardar = movs.cacheGuardar, pieTraer = movs.pieTraer;
    var salioSet = movs.salioSet, filaVotadas = movs.filaVotadas, filaMarcar = movs.filaMarcar;
    var tjSirve = movs.tjSirve, tjEsCircular = movs.tjEsCircular, tjSigueEnLista = movs.tjSigueEnLista;
    var tjEsperaTexto = movs.tjEsperaTexto, tjEsperaRefrescar = movs.tjEsperaRefrescar;
    var normalizarBotonesFollow = movs.normalizarBotonesFollow;
    var movDe = movs.movDe, movPoner = movs.movPoner, movSacar = movs.movSacar, movEnviados = movs.movEnviados, movVista = movs.movVista;
    var gracPintar = movs.gracPintar;
    var lisXVer = vistas.lisXVer, selModoLista = vistas.selModoLista, selSalir = vistas.selSalir, selBoton = vistas.selBoton;
    var selCerrar = vistas.selCerrar, selAceptar = vistas.selAceptar, selEnviarTexto = vistas.selEnviarTexto;
    var selEnviar = vistas.selEnviar, selX = vistas.selX, selTxtCrecer = vistas.selTxtCrecer;
    var lis = listas.lis, lisCacheLeer = listas.lisCacheLeer, lisAHome = listas.lisAHome, limpiarTextoSinDms = listas.limpiarTextoSinDms;
    var votMenuAbrir = listas.votMenuAbrir;

    var TJ_TOQUE_MS = 350, TJ_BACK_MS = 120;

// ---------- botones, ficha y teclado de la tarjeta ----------
function tjEsIgnorada(e, c){
  var l = sel.filtro || (e && e.lista) || (c && c.lista) || "";
  return l === "ignorada" || l === "ignored" || l === "ignorada_seguida";
}
function tjEsSeguida(c){
  if(!c) return false;
  var m = c.id ? movDe(c.id) : null;
  if(m && m.accion === "unfollow") return false;
  if(m && m.accion === "follow") return true;
  if(typeof c.lo_sigo === "boolean") return c.lo_sigo;
  var est = String(c.estado || "").toLowerCase();
  if(/la segu[ií]s|se siguen|you follow|mutual|following/.test(est) && !/not following|no la segu/.test(est)) return true;
  var traza = String((c.ficha && c.ficha.trazabilidad) || "").toLowerCase();
  if(/no te sigue|la segu[ií]s de siempre/.test(traza) && !/te dej[oó] de seguir/.test(traza)) return true;
  return false;
}
function tjEsBotonLimbo(b){
  if(!b) return false;
  if(b.grupo === "limbo") return true;
  return b.q === "a_limbo_a" || b.q === "a_limbo_b" || b.q === "mover_limbo_a" || b.q === "mover_limbo_b";
}
function tjBotonesSpec(e){
  var c = tjActual(), bsRaw = e && e.botones;
  if(tjEsIgnorada(e, c)){
    var fnIgn = listas.lisBotonesIgnorada;
    if(c){
      var seg = tjEsSeguida(c);
      var minSeg = seg ? 7 : 5;
      if(Array.isArray(c.botones) && c.botones.length >= minSeg && (typeof c.lo_sigo !== "boolean" || c.lo_sigo === seg)){
        bsRaw = c.botones;
      } else if(seg){
        bsRaw = (e && Array.isArray(e.botones_seguida) && e.botones_seguida.length >= 5) ? e.botones_seguida : fnIgn(true);
      } else {
        bsRaw = (e && Array.isArray(e.botones_no_seguida) && e.botones_no_seguida.length >= 5) ? e.botones_no_seguida : fnIgn(false);
      }
    } else if(!Array.isArray(bsRaw) || bsRaw.length < 5){
      bsRaw = fnIgn(false);
    }
  }
  var s = normalizarBotonesFollow(bsRaw);
  var enLimbo = (sel.filtro === "limbo_a" || sel.filtro === "limbo_b" || (e && (e.lista === "limbo_a" || e.lista === "limbo_b")));
  if(s && s.length) return s.map(function(b){
    var gr = b.grupo || (!enLimbo && tjEsBotonLimbo(b) ? "limbo" : "");
    return {q: b.q, tipo: b.tipo || b.q, texto: b.texto || "", aria: b.texto || b.aria || b.q, grupo: gr};
  });
  return tjProc(e && e.coleccion).botones.map(function(b){ return {q: b.q, tipo: b.tipo, texto: "", aria: b.aria, grupo: ""}; });
}
var TJ_TECLAS = ["a", "s", "d", "f", "g", "h", "j"];
function tjTeclaDe(idx, n){
  if(n === 2) return idx === 0 ? "a" : "s";
  return TJ_TECLAS[idx] || "";
}
function tjCrearBtn(b, idx, total){
  var el = moldeBoton({tipo: b.tipo, aria: b.aria, clase: "tjbtn " + b.q});
  var tecla = tjTeclaDe(idx, total);
  el.setAttribute("data-q", b.q);
  if(b.grupo) el.setAttribute("data-grupo", b.grupo);
  if(b.q === "a_limbo_a" || b.q === "mover_limbo_a") el.classList.add("tjlimbo-a");
  if(b.q === "a_limbo_b" || b.q === "mover_limbo_b") el.classList.add("tjlimbo-b");
  if(tecla){
    el.setAttribute("data-tecla", tecla);
    el.title = (b.aria || b.texto || b.q) + " [" + tecla + "]";
  }
  var glf = document.createElement("span"); glf.className = "tjglf";
  if(TJ_SVG[b.tipo]) glf.innerHTML = TJ_SVG[b.tipo]; else glf.textContent = el.textContent;
  el.textContent = ""; el.appendChild(glf);
  if(b.texto){
    var t = document.createElement("span"); t.className = "tjtxt"; t.textContent = b.texto;
    el.appendChild(t);
  }
  if(tecla){
    var tk = document.createElement("span"); tk.className = "tjtecla"; tk.textContent = "[" + tecla + "]";
    el.appendChild(tk);
  }
  return el;
}
function tjBotones(e){
  var caja = $("selacciones"), bs = tjBotonesSpec(e);
  var firma = (e && e.coleccion || "") + "|" + bs.map(function(b){ return b.q + ":" + b.texto + ":" + (b.grupo || ""); }).join("|");
  if(caja.getAttribute("data-firma") === firma) return caja;
  caja.setAttribute("data-firma", firma);
  caja.setAttribute("data-col", e && e.coleccion || "");
  caja.style.setProperty("--tjcols", bs.length || 3);
  caja.setAttribute("data-n", bs.length);
  caja.textContent = "";
  var ppal = bs.filter(function(b){ return b.grupo !== "limbo"; });
  var limboBs = bs.filter(function(b){ return b.grupo === "limbo"; });
  var frag = document.createDocumentFragment();
  if(limboBs.length){
    caja.classList.add("tjconlimbo");
    caja.setAttribute("data-limbo", String(limboBs.length));
    caja.style.setProperty("--tjppal", ppal.length || 1);
    caja.style.setProperty("--tjlimbo", limboBs.length);
    var gPpal = document.createElement("div"); gPpal.className = "tjgrupo-ppal";
    ppal.forEach(function(b, i){ gPpal.appendChild(tjCrearBtn(b, i, bs.length)); });
    var gLimbo = document.createElement("div"); gLimbo.className = "tjgrupo-limbo"; gLimbo.setAttribute("data-grupo", "limbo");
    var etq = document.createElement("span"); etq.className = "tjgrupo-etq"; etq.textContent = "limbo";
    var gBtns = document.createElement("div"); gBtns.className = "tjgrupo-btns";
    limboBs.forEach(function(b, i){ gBtns.appendChild(tjCrearBtn(b, ppal.length + i, bs.length)); });
    gLimbo.appendChild(etq); gLimbo.appendChild(gBtns);
    frag.appendChild(gPpal);
    frag.appendChild(gLimbo);
  } else {
    caja.classList.remove("tjconlimbo");
    caja.removeAttribute("data-limbo");
    bs.forEach(function(b, idx){ frag.appendChild(tjCrearBtn(b, idx, bs.length)); });
  }
  caja.appendChild(frag);
  return caja;
}
function tjExtrasSpec(e){ return []; }
function tjChipsSpec(c, e){
  var sup = tjEsSuper(), out = [], ing = tjIng(e);
  if(!c) return out;
  if(c.privada){ if(!sup) out.push({texto: ing ? "private" : "privada", cls: "priv"}); }
  else out.push({texto: ing ? "public" : "pública", cls: "pub", href: c.link});
  (c.etiquetas || []).forEach(function(x){ out.push({texto: x, cls: "tag"}); });
  if(c.estado && !(sup && c.vinculo === "ninguno")) out.push({texto: c.estado, cls: "est"});
  return out;
}
var RE_HTTPS = /^https:\/\//;
var RE_HTTP_SCH = /^https?:/i;
var RE_HTTP_DATA = /^(https?:|data:)/i;
var RE_IG_COL = /^ig-/;
var RE_ARROBAS = /^@+/;
function _tjMismo(t){ return String(t || "").trim().toLowerCase(); }
function _tjStopProp(ev){ ev.stopPropagation(); }
function _tjLinkEx(el, href){
  el.href = href; el.target = "_blank"; el.rel = "noopener";
  el.addEventListener("click", _tjStopProp);
}
var TJ_REINTENTOS = [1000, 3000];
var TJ_BUFFER_TOPE = 32;   // 7494: cota ajustada de bitmaps decodificados (6 precargadas + 2 atras + margen)
var tjPre = {};
var tjBuffer = {};
function _tjSoltarImg(im){
  if(!im) return;
  im.onload = im.onerror = null;
  im.removeAttribute("src");
}
function _tjGuardarBuffer(clave, url, img, listo){
  var prev = tjBuffer[clave];
  if(prev && prev.img && prev.img !== img) _tjSoltarImg(prev.img);
  tjBuffer[clave] = {url: url, img: img, listo: !!listo};
}
function _tjLimpiarBuffer(){
  var ks = Object.keys(tjBuffer);
  for(var i = 0; i < ks.length; i++){
    var en = tjBuffer[ks[i]];
    if(en && en.img) _tjSoltarImg(en.img);
  }
  tjBuffer = {};
  tjPre = {};
  tjFotoPedida = {};
  tjFotoMotivo = {};
}
function tjPodarBuffer(){
  var ks = Object.keys(tjBuffer);
  if(ks.length <= TJ_BUFFER_TOPE) return;
  var act = tjActual(), activas = {};
  if(act && act.fotos) act.fotos.forEach(function(u){ activas[u] = true; });
  var sobran = ks.length - TJ_BUFFER_TOPE;
  for(var i = 0; i < ks.length && sobran > 0; i++){
    var k = ks[i];
    if(activas[k]) continue;
    var en = tjBuffer[k];
    if(en && en.img) _tjSoltarImg(en.img);
    delete tjBuffer[k];
    delete tjPre[k];
    sobran--;
  }
}
function _tjCargarImg(f, limpiarPre){
  bajarImagen(f).then(function(url){
    var im = new Image();
    _tjGuardarBuffer(f, url, im, false);
    tjPodarBuffer();
    im.onload = function(){
      im.onload = im.onerror = null;
      if(tjBuffer[f]) tjBuffer[f].listo = true;
    };
    im.onerror = function(){
      _tjSoltarImg(im);
      delete tjBuffer[f];
      if(limpiarPre) delete tjPre[f];
    };
    im.src = url;
    if(im.complete && im.naturalWidth > 0){
      im.onload = im.onerror = null;
      if(tjBuffer[f]) tjBuffer[f].listo = true;
    }
  }).catch(function(){
    delete tjBuffer[f];
    if(limpiarPre) delete tjPre[f];
  });
}
function tjBufferearFoto(f){
  if(!f || (tjBuffer[f] && tjBuffer[f].listo)) return false;
  _tjCargarImg(f, false);
  return true;
}
function tjPrecargar(e, i){
  var pedidas = [];
  if(!e || !e.candidatas) return pedidas;
  for(var k = i + 1; k <= i + 2 && k < e.candidatas.length; k++){
    var candK = e.candidatas[k];
    var f = candK && candK.fotos && candK.fotos[0];
    if(!f || tjPre[f]) continue;
    tjPre[f] = true; pedidas.push(f);
    _tjCargarImg(f, true);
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
function _tjPonerFoto(c, r, rutaLimpia, rutaOrig){
  var prev = c.fotos || [], out = [r];
  for(var i = 0; i < prev.length; i++){
    var x = prev[i], xl = (x || "").split("?")[0];
    if(xl !== rutaLimpia && x !== rutaOrig && x !== r && !RE_HTTP_SCH.test(x)) out.push(x);
  }
  c.fotos = out;
}
function _tjRepintarSiActual(c){
  var a = tjActual();
  if(a && String(a.id) === String(c.id)) tjPintar();
}
function _tjContarHist(e){
  if(!e) return 0;
  var hs = sel.tjHistorial || [], col = e.coleccion, n = 0;
  for(var i = 0; i < hs.length; i++) if(hs[i].col === col) n++;
  return n;
}
function _tjHayEnviado(e){
  if(!e) return false;
  var en = sel.tjEnviados || [], col = e.coleccion, ses = sel.sesion || "";
  for(var i = 0; i < en.length; i++) if(en[i].col === col && en[i].ses === ses) return true;
  return false;
}
function _tjRegistroVoto(h){
  return {id: lidNuevo(), tipo: "tarjeta", ts: h.ts || Date.now(), candidata_id: h.c.id, cuenta: h.c.cuenta || "",
          decision: h.q, texto: h.txt || "", sesion: sel.sesion || ""};
}
function _tjRegistroDeshacer(c){
  return {id: lidNuevo(), tipo: "deshacer", ts: Date.now(), candidata_id: c.id, cuenta: c.cuenta || "", texto: "",
          sesion: sel.sesion || ""};
}
function _tjEncolarPend(col, r, conLista){
  var pend = selLeer("pend", []);
  pend.push(conLista ? {col: col, lista: selListaDe(col), r: r} : {col: col, r: r});
  selEscribir("pend", pend);
}
function _tjSacarSesionVoto(id){
  var sv = sel.sesionVotos;
  if(sv && sv.indexOf(id) >= 0) sel.sesionVotos = sv.filter(function(x){ return x !== id; });
}
function _tjCerrarFin(e, r){
  _tjEncolarPend(e.coleccion, r, false);
  sel.actual = null;
  selModoLista(true);
  selSalir();
  selBoton();
  selSubir();
}
function _tjUrlCacheada(foto){
  var buf = tjBuffer[foto];
  return (buf && buf.listo) ? buf.url : (imgUrls[foto] || imgUrls[srcBuzon(foto)] || (RE_HTTP_DATA.test(foto) ? foto : null));
}
function _tjSoltarFotos(fs){
  if(!fs) return;
  if(fs.__fnPintar){ fs.removeEventListener("scroll", fs.__fnPintar); fs.__fnPintar = null; }
  var imgs = fs.getElementsByTagName("img");
  for(var i = 0; i < imgs.length; i++) _tjSoltarImg(imgs[i]);
}
function _tjPintarMotivo(txt){
  var wrap = document.createElement("div"); wrap.className = "tjmot";
  var s = String(txt || "").trim();
  if(!s) return wrap;
  var partes = s.split(/\s*·\s*/), scores = [], notas = [];
  var reScore = /^([a-zA-Z\u00c0-\u017f_ ]{2,20}?)\s+(\d+(?:\.\d+)?\/\d+(?:\.\d+)?)(?::\s*(.*))?$/;
  for(var i = 0; i < partes.length; i++){
    var seg = partes[i].trim();
    if(!seg) continue;
    var m = seg.match(reScore);
    if(m){
      scores.push({k: m[1].trim(), v: m[2].trim()});
      if(m[3] && m[3].trim()) notas.push(m[3].trim());
    } else {
      notas.push(seg);
    }
  }
  if(scores.length >= 2){
    wrap.classList.add("tjmot-scores");
    var fila = document.createElement("div"); fila.className = "tjscores";
    for(var j = 0; j < scores.length; j++){
      var item = document.createElement("span"); item.className = "tjscore";
      var kEl = document.createElement("span"); kEl.className = "tjscore-k"; kEl.textContent = scores[j].k;
      var vEl = document.createElement("span"); vEl.className = "tjscore-v"; vEl.textContent = scores[j].v;
      item.appendChild(kEl); item.appendChild(vEl);
      fila.appendChild(item);
    }
    wrap.appendChild(fila);
    if(notas.length){
      var notaEl = document.createElement("div"); notaEl.className = "tjmot-nota";
      notaEl.textContent = notas.join(" · ");
      wrap.appendChild(notaEl);
    }
  } else {
    wrap.textContent = s;
  }
  return wrap;
}
function tjFicha(e, c, chips){
  var caja = $("selficha");
  caja.textContent = "";
  if(!c) return caja;
  var frag = document.createDocumentFragment();
  function linea(txt, cls){
    if(!txt) return null;
    var x = document.createElement("div"); x.className = cls; x.textContent = txt; frag.appendChild(x); return x;
  }
  var fila = document.createElement("div"); fila.className = "tjfila";
  var esLink = c.link && RE_HTTPS.test(c.link);
  if(c.cuenta){
    var k = document.createElement(esLink ? "a" : "span");
    k.className = "tjfcta"; k.textContent = "@" + c.cuenta;
    if(esLink) _tjLinkEx(k, c.link);
    fila.appendChild(k);
  }
  var nom = String(c.titulo || "").trim();
  if(nom && nom.toLowerCase() !== String(c.cuenta || "").trim().toLowerCase()){
    var n = document.createElement("span"); n.className = "tjfnom"; n.textContent = nom;
    fila.appendChild(n);
  }
  frag.appendChild(fila);
  var ch = document.createElement("div"); ch.className = "tjfchips";
  (chips || tjChipsSpec(c, e)).forEach(function(b){
    var x = document.createElement("span"); x.className = "tjfchip " + (b.cls || ""); x.textContent = b.texto; ch.appendChild(x);
  });
  frag.appendChild(ch);
  if((c.datos || []).length) linea(c.datos.join(" · "), "tjfdatos");
  var detLimpio = limpiarTextoSinDms(c.detalle);
  if(detLimpio && _tjMismo(detLimpio) !== _tjMismo(c.titulo) && _tjMismo(detLimpio) !== _tjMismo(c.cuenta)) linea(detLimpio, "tjfdet");
  linea(c.bio, "tjfbio");
  linea(c.motivo, "tjfmot");
  linea(c.desde ? (tjIng(e) ? "since " : "desde ") + c.desde + (c.lista ? " · " + c.lista : "") : "", "tjfdesde");
  (c.historial || []).forEach(function(h){ linea(h, "tjfhist"); });
  caja.appendChild(frag);
  return caja;
}
function tjIng(e){
  e = e || sel.actual;
  return RE_IG_COL.test(String((e && e.coleccion) || ""));
}
function tjProcQs(e){ return tjBotonesSpec(e).map(function(b){ return b.q; }); }
function tjTodasQs(e){
  return tjProcQs(e).concat(tjExtrasSpec(e).map(function(b){ return b.q; }));
}
function tjEnCampo(a){
  return !!(a && (a.tagName === "TEXTAREA" || a.tagName === "INPUT" || a.isContentEditable));
}
function tjEnCampoVotador(a){
  var m = $("selmodal");
  return tjEnCampo(a) && !!(m && m.contains(a));
}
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
function tjFocoAsegurar(){
  var m = $("selmodal");
  if(!m || m.classList.contains("oculta")) return false;
  var a = tjFocoReal();
  if(a && m.contains(a)) return true;
  if(a && tjEnCampo(a)) return true;
  try{ m.focus({preventScroll: true}); }catch(x){ try{ m.focus(); }catch(y){} }
  return document.activeElement === m;
}
function tjMover(d){
  var e = sel.actual;
  if(!e || !e.candidatas || !e.candidatas.length) return false;
  var i = sel.tj + (d > 0 ? 1 : -1);
  if(i < 0 || i >= e.candidatas.length) return false;
  sel.tj = i;
  $("selestado").textContent = "";
  tjPintar();
  tjPrecargar(e, i);
  return true;
}
function tjTecla(ev){
  if(ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.altKey) return;
  if(!sel.actual || !tjActual() || !vistaEs("tinder")) return;
  var m = $("selmodal"), acc = $("selacciones");
  if(!m || m.classList.contains("oculta") || !acc || acc.classList.contains("oculta")) return;
  var tope = capaTope();
  if(!tope || tope.nombre !== "seleccion") return;
  var a = tjFocoReal();
  if(tjEnCampoVotador(a)) return;
  if(ev.key === "Backspace"){
    if(tjEnCampo(a)) return;
    ev.preventDefault();
    tjAtras();
    return;
  }
  if(ev.key === "ArrowRight" || ev.key === "ArrowLeft"){
    ev.preventDefault();
    tjMover(ev.key === "ArrowRight" ? 1 : -1);
    return;
  }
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
  var el = $("selcuenta");
  var txt = e.continua ? "" : (c ? (sel.tj + 1) + (tjIng(e) ? " of " : " de ") + e.candidatas.length
                                 : (tjIng(e) ? "done" : "listo"));
  if(el.textContent !== txt) el.textContent = txt;
}

// ---------- filtro, apertura y render de tarjetas ----------
var SUPER_LISTA = "super";
var VIRT_LISTAS = [SUPER_LISTA, "candidatais"];
function tjEsSuper(){ return VIRT_LISTAS.indexOf(String(sel.filtro || "")) >= 0; }
var VIRT_CONJ = movs.VIRT_CONJ;
function tjEsConj(){ return VIRT_CONJ.indexOf(String(sel.filtro || "")) >= 0; }
function tjEnFiltro(c){
  if(!sel.filtro) return true;
  var m = c && c.id ? movDe(c.id) : null;
  if(m && m.accion === "unfollow" && (sel.filtro === "following" || sel.filtro === "follow_request_sent" || sel.filtro === "ignorada" || tjEsConj())) return false;
  if(tjEsSuper()) return !!(c && c.sup);
  if(tjEsConj()){
    if(!c) return false;
    if(c.virt && c.virt.length) return c.virt.indexOf(String(sel.filtro)) >= 0;
    return String(c.lista || "") === "following";
  }
  var l = (m && m.destino) || (c && c.lista);
  return !l || String(l) === String(sel.filtro);
}
function tjOrdenSuper(cs){
  if(!tjEsSuper()) return cs;
  return cs.slice().sort(function(a, b){
    return ((a.sup || {}).puesto || 9999) - ((b.sup || {}).puesto || 9999);
  });
}
function tjFilaFiltrada(e, filtro){
  if(!e || !e.candidatas) return [];
  var prev = sel.filtro, cs;
  sel.filtro = filtro || null;
  try{
    var circ = tjEsCircular(e, sel.filtro);
    var v = e.continua && !circ ? filaVotadas(e.coleccion) : {};
    var fuera = salioSet(e.coleccion, sel.filtro);
    var sirve = function(c){ return !v[c.id] && !fuera[c.id] && tjSirve(c) && tjEnFiltro(c); };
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
  lisXVer(true);
  var circ = tjEsCircular(e, sel.filtro);
  e = Object.assign({}, e, {candidatas: tjFilaFiltrada(e, sel.filtro)});
  if(circ) e.circular = true;
  if(sel.filtro && String(e.lista || "") !== String(sel.filtro)){
    var pi = pieTraer(e.coleccion, sel.filtro);
    if(pi){
      e.botones = pi.botones; e.extras = pi.extras; e.mover = pi.mover; e.lista = sel.filtro;
      if(pi.botones_seguida) e.botones_seguida = pi.botones_seguida;
      if(pi.botones_no_seguida) e.botones_no_seguida = pi.botones_no_seguida;
    }
    else { delete e.botones; delete e.extras; delete e.mover; delete e.botones_seguida; delete e.botones_no_seguida; }
  }
  if(!e.candidatas.length) return false;
  if(sel.actual && sel.actual.continua) tjSubirLocales(sel.actual);
  if(e.continua) e.mas = typeof e.pendientes === "number" && e.pendientes > e.candidatas.length;
  sel.tjUlt = 0; sel.tjAtrasUlt = 0;
  sel.actual = e; sel.tj = 0; sel.tjVotos = 0; sel.tjFallidas = []; sel.esperaDesde = 0;
  sel.sesion = lidNuevo(); sel.sesionVotos = [];
  delete tjVotandoYa[e.coleccion];
  selModoLista(false);
  $("seltitulo").textContent = sel.filtroTitulo || e.titulo || e.coleccion;
  $("seltxt").value = ""; $("selestado").textContent = "";
  tjPintar();
  cacheGuardar(e);
  vistaPoner("tinder");
  capaMostrar("selmodal");
  return true;
}
function tjIdxCandidata(e, id){
  var cs = e && e.candidatas;
  if(!cs || !cs.length) return -1;
  var sid = String(id);
  for(var i = 0; i < cs.length; i++) if(String(cs[i].id) === sid) return i;
  return -1;
}
function tjReinsertar(e, c){
  var k = tjIdxCandidata(e, c.id);
  if(k < 0){
    k = Math.min(sel.tj, e.candidatas.length);
    e.candidatas.splice(k, 0, c);
  }
  return k;
}
function tjIr(id){
  var e = sel.actual;
  if(!id) return true;
  if(!e || !e.candidatas || !e.candidatas.length) return false;
  var i = tjIdxCandidata(e, id);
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
function tjPantalla(){ return $("selmodal").classList.contains("pantalla"); }
function tjFull(){
  var t = $("seltarjeta");
  var on = !!(vistaEs("tinder") && sel.actual && tjActual() && tjPantalla()
              && !$("selmodal").classList.contains("oculta")
              && !$("selacciones").classList.contains("oculta")
              && t && !t.classList.contains("oculta"));
  document.body.classList.toggle("tjfull", on);
  return on;
}
var tjFotoPedida = {}, tjFotoMotivo = {}, TJ_FOTO_MAP_TOPE = 300;
function tjPodarMapa(obj, tope){
  var ks = Object.keys(obj);
  if(ks.length <= tope) return;
  for(var i = 0, sobran = ks.length - tope; i < sobran; i++) delete obj[ks[i]];
}
function tjPedirFoto(c, esHD){
  if(!c || !c.id) return false;
  var k = c.id + (esHD ? ":hd" : "");
  if(tjFotoPedida[k]) return false;
  tjFotoPedida[k] = true;
  tjPodarMapa(tjFotoPedida, TJ_FOTO_MAP_TOPE);
  votLan().then(function(base){
    if(!base) throw new Error("sin lan");
    var q = esHD ? "?hd=1" : "";
    var fotoId = String(c.id || "").replace(RE_ARROBAS, "") || String(c.cuenta || "").replace(RE_ARROBAS, "");
    return lanFetch(base + "/ig/foto/" + encodeURIComponent(fotoId) + q, {method: "GET", cache: "no-store",
      headers: {"authorization": "Bearer " + ctx.token}})
      .then(function(r){ if(!r || !r.ok) throw new Error("http " + (r && r.status)); return r.json(); });
  }).then(function(j){
    if(!j) return;
    if(j.ok && j.ruta){
      var rutaLimpia = j.ruta.split("?")[0];
      c.foto_pendiente = false; c.sin_foto = false;
      delete tjFotoMotivo[c.id]; delete c.foto_vencida;
      if(esHD && j.de === "disco_hd" && ((tjBuffer[rutaLimpia] && tjBuffer[rutaLimpia].listo) || imgUrls[rutaLimpia])){
        return;
      }
      var r = (esHD && j.de === "disco_hd") ? rutaLimpia : (rutaLimpia + "?t=" + Date.now());
      if(r !== rutaLimpia){
        delete imgUrls[j.ruta];
        delete imgUrls[rutaLimpia];
      }
      if(esHD){
        bajarImagen(r).then(function(u){
          var imMem = new Image(), aplicado = false;
          var aplicar = function(){
            if(aplicado) return;
            aplicado = true;
            imMem.onload = imMem.onerror = null;
            imgUrls[rutaLimpia] = imgUrls[r] = u;
            _tjGuardarBuffer(rutaLimpia, u, imMem, true);
            if(r !== rutaLimpia) _tjGuardarBuffer(r, u, imMem, true);
            tjPodarBuffer();
            _tjPonerFoto(c, r, rutaLimpia, j.ruta);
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
            _tjSoltarImg(imMem);
            _tjRepintarSiActual(c);
          };
          imMem.src = u;
          if(imMem.complete && imMem.naturalWidth > 0) aplicar();
        }).catch(function(){
          _tjRepintarSiActual(c);
        });
      } else {
        _tjPonerFoto(c, r, rutaLimpia, j.ruta);
        _tjCargarImg(r, false);
        _tjRepintarSiActual(c);
      }
    } else {
      if(j.motivo){ tjFotoMotivo[c.id] = j.motivo; tjPodarMapa(tjFotoMotivo, TJ_FOTO_MAP_TOPE); }
      if(!c.fotos || !c.fotos.length){
        c.foto_pendiente = false; c.sin_foto = true;
      }
      _tjRepintarSiActual(c);
    }
  }).catch(function(){
    delete tjFotoPedida[k];
    if(c.foto_vencida){
      tjFotoPedida[k] = true;
      c.foto_pendiente = false; c.sin_foto = true;
      _tjRepintarSiActual(c);
    }
  });
  return true;
}
function tjBajarFoto(id, foto, pp, principal, alFallar){
  var intento = 0;
  var vencida = RE_HTTP_SCH.test(foto);
  var ses = sel.sesion;
  function viva(){ return sel.sesion === ses && tjActual() && tjActual().id === id; }
  function bajar(){
    bajarImagen(foto).then(function(url){
      if(!viva()) return;
      var im = document.createElement("img"); im.alt = "";
      im.onload = function(){
        im.onload = im.onerror = null;
        pp.__url = url;
        pp.__foto = foto;
        pp.classList.add("confoto");
        var viejo = pp.querySelector("img");
        if(viejo && viejo !== im && viejo.parentNode === pp){
          viejo.src = url;
          im.src = "";
        } else if(!viejo || viejo === im){
          if(im.parentNode !== pp) pp.appendChild(im);
        }
      };
      im.onerror = function(){
        if(im.parentNode === pp) pp.removeChild(im);
        _tjSoltarImg(im);
        if(!pp.querySelector("img")) pp.classList.remove("confoto");
        pp.__url = null;
        if(!viva()) return;
        fallo(vencida);
      };
      im.src = url;
      var viejo = pp.querySelector("img");
      if(!viejo){
        pp.appendChild(im);
        pp.classList.add("confoto");
      }
    }).catch(function(){
      if(!viva()) return;
      fallo(false);
    });
  }
  function fallo(sinReintento){
    if(sinReintento || intento >= TJ_REINTENTOS.length){
      if(alFallar) return alFallar(pp, foto, sinReintento);
      return principal ? tjSinFoto(id, sinReintento) : null;
    }
    setTimeout(function(){
      if(!viva()) return;
      (lan.base ? Promise.resolve() : probarLan()).then(bajar, bajar);
    }, TJ_REINTENTOS[intento++]);
  }
  bajar();
}
function tjNota(){
  var n = $("selnota"), cl = sel.filtro, txt = "";
  if(cl){
    var d = lisCacheLeer();
    var ls = ((movVista(d) || {}).listas) || [], f = null;
    for(var i = 0; i < ls.length; i++) if(ls[i].clave === cl){ f = ls[i]; break; }
    if(f && f.foto && f.foto.vieja && f.aviso && f.aviso.motivo) txt = f.aviso.motivo;
  }
  if(n.textContent !== txt) n.textContent = txt;
  n.classList.toggle("oculta", !txt);
}
function tjPintar(){
  var e = sel.actual, c = tjActual(), t = $("seltarjeta");
  var mismoCandidato = c && e && sel.sesion &&
                       t.getAttribute("data-candidata") === String(c.id) &&
                       t.getAttribute("data-coleccion") === String(e.coleccion || "") &&
                       t.getAttribute("data-sesion") === String(sel.sesion);
  var fsViejo = mismoCandidato ? t.querySelector(".tjfotos") : null;
  if(!mismoCandidato){
    _tjSoltarFotos(t.querySelector(".tjfotos"));
    t.textContent = "";
  } else {
    var viejoInfo = t.querySelector(".tjinfo");
    if(viejoInfo && viejoInfo.parentNode === t) t.removeChild(viejoInfo);
    var viejoFnum = t.querySelector(".tjfnum");
    if(viejoFnum && viejoFnum.parentNode === t) t.removeChild(viejoFnum);
  }
  var selTxt = $("seltxt");
  selTxt.classList.add("oculta");
  if(selTxt.value) selTxt.value = "";
  tjContar();
  var ing = tjIng(e), nv = _tjContarHist(e);
  var atras = nv > 0 || !!lis.origen || _tjHayEnviado(e), bk = $("selback");
  var accionesEl = tjBotones(e);
  var _se = $("selextras");
  if(_se && (!_se.classList.contains("oculta") || _se.childNodes.length || _se.getAttribute("data-firma"))){
    _se.setAttribute("data-firma", ""); _se.textContent = ""; _se.classList.add("oculta");
  }
  accionesEl.classList.toggle("oculta", !c);
  $("selficha").classList.toggle("oculta", !c);
  tjFull();
  tjNota();
  gracPintar();
  var visBtn = c ? "" : "hidden", accCh = accionesEl.children;
  for(var bi0 = 0; bi0 < accCh.length; bi0++){
    var bEl = accCh[bi0];
    if(bEl.classList.contains("tjbtn") && bEl.style.visibility !== visBtn) bEl.style.visibility = visBtn;
  }
  var cerrarEl = $("selcerrar");
  var cerrarTxt = (ing ? "send" : "enviar") + (nv ? " (" + nv + ")" : "");
  if(cerrarEl.textContent !== cerrarTxt) cerrarEl.textContent = cerrarTxt;
  var cerrarDisp = (e.continua && tjPantalla()) ? "none" : "";
  if(cerrarEl.style.display !== cerrarDisp) cerrarEl.style.display = cerrarDisp;
  bk.classList.remove("oculta");
  bk.classList.toggle("apagado", !atras);
  if(c) tjFocoAsegurar();
  if(bk.disabled !== !atras) bk.disabled = !atras;
  if(!c && e && e.circular && sel.tj > 0 && (e.candidatas || []).length){
    sel.tj = 0;
    return tjPintar();
  }
  if(!c && e && e.continua){
    t.removeAttribute("data-candidata");
    t.removeAttribute("data-coleccion");
    t.removeAttribute("data-sesion");
    var w = document.createElement("div"); w.className = "tjdet " + (e.agotada ? "tjcierre" : "tjespera");
    if(e.agotada) sel.esperaDesde = 0;
    else if(!sel.esperaDesde) sel.esperaDesde = Date.now();
    w.textContent = tjEsperaTexto(e);
    t.appendChild(w);
    if(!e.agotada){ tjEsperaRefrescar(e); selEsperar(e.coleccion); }
    return;
  }
  if(!c){ tjFin(); return; }
  t.setAttribute("data-candidata", c.id);
  if(e && e.coleccion) t.setAttribute("data-coleccion", e.coleccion);
  if(sel.sesion) t.setAttribute("data-sesion", sel.sesion);
  var fs = fsViejo;
  var ppUrl = c.privada ? "" : (c.link && RE_HTTPS.test(c.link) ? c.link : (c.cuenta ? "https://instagram.com/" + c.cuenta : ""));
  var rawFotos = c.fotos || [], hayVacia = false;
  for(var fi0 = 0; fi0 < rawFotos.length; fi0++){ if(!rawFotos[fi0]){ hayVacia = true; break; } }
  var fotos = hayVacia ? rawFotos.filter(Boolean) : rawFotos;
  var cuadros = fotos.length ? fotos : ((c.foto_pendiente || c.sin_foto) ? [""] : []);
  var pp = null, fn = null, fnPintar = null;
  function cuadroRoto(x, foto, vencida){
    if(x.parentNode === fs) fs.removeChild(x);
    c.fotos = (c.fotos || []).filter(function(f){ return f !== foto; });
    var vivos = fs.querySelectorAll(".tjppal").length;
    if(vivos <= 1){
      fs.classList.remove("tjcarr");
      if(fs.__fnPintar){ fs.removeEventListener("scroll", fs.__fnPintar); fs.__fnPintar = null; }
      if(fn && fn.parentNode) fn.parentNode.removeChild(fn);
      fn = null;
    } else if(fnPintar) fnPintar();
    if(!vivos) tjSinFoto(c.id, vencida);
  }
  var ppExist = fs ? fs.querySelector(".tjppal") : null;
  var mismoTipoEl = !!(ppExist && ((ppExist.tagName === "A") === !!ppUrl));
  var reusarFoto = !!(fs && fotos.length > 0 && !c.sin_foto && mismoTipoEl);
  if(reusarFoto){
    pp = fs.querySelector(".tjppal");
    if(pp){
      var fotoNueva = cuadros[0] || "";
      if(fotoNueva && pp.__foto !== fotoNueva){
        pp.__foto = fotoNueva;
        var cachedNueva = _tjUrlCacheada(fotoNueva);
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
    if(fs){ _tjSoltarFotos(fs); if(fs.parentNode === t) t.removeChild(fs); }
    fs = document.createElement("div"); fs.className = "tjfotos";
    if(cuadros.length > 1) fs.classList.add("tjcarr");
    cuadros.forEach(function(foto, i){
      var x = document.createElement(ppUrl ? "a" : "div"); x.className = "tjppal";
      if(ppUrl){ x.href = ppUrl; x.target = "_blank"; x.rel = "noopener"; }
      if(!tjPantalla() && typeof c.ratio === "number" && c.ratio > 0.2 && c.ratio < 5) x.style.paddingBottom = (100 / c.ratio).toFixed(2) + "%";
      var ini = document.createElement("span"); ini.className = "tjini";
      var letra = document.createElement("span"); letra.className = "tjinil";
      letra.textContent = (String(c.titulo || c.cuenta || "?").trim().charAt(0) || "?").toUpperCase();
      if(c.sin_foto && !foto && c.cuenta){ letra.className = "tjinil tjinia"; letra.textContent = "@" + c.cuenta; }
      ini.appendChild(letra); x.appendChild(ini);
      x.setAttribute("role", "button");
      x.setAttribute("aria-label", c.privada ? "agrandar la foto" : "abrir el perfil");
      x.addEventListener("click", ppUrl ? _tjStopProp : function(ev){
        ev.stopPropagation();
        if(x.__url) verImagen(x.__url, c.titulo || c.cuenta || "");
      });
      fs.appendChild(x);
      if(foto){
        x.__foto = foto;
        var cachedUrl = _tjUrlCacheada(foto);
        if(cachedUrl){
          var im = document.createElement("img"); im.alt = "";
          im.src = cachedUrl;
          x.__url = cachedUrl;
          im.onerror = function(){
            if(im.parentNode === x) x.removeChild(im);
            _tjSoltarImg(im);
            x.classList.remove("confoto"); x.__url = null;
            cuadroRoto(x, foto, RE_HTTP_SCH.test(foto));
          };
          x.appendChild(im);
          x.classList.add("confoto");
        } else {
          tjBajarFoto(c.id, foto, x, i === 0, cuadroRoto);
        }
      }
      if(!i) pp = x;
    });
    if(cuadros.length) t.appendChild(fs);
  }
  var info = document.createElement("div"); info.className = "tjinfo";
  if(fs && fs.__fnPintar){ fs.removeEventListener("scroll", fs.__fnPintar); fs.__fnPintar = null; }
  if(fotos.length > 1){
    fn = document.createElement("div"); fn.className = "tjfnum";
    var ultK = -1, ultN = -1;
    fnPintar = function(){
      var an = fs.clientWidth || 1, n = fs.children.length || 1;
      var k = Math.min(n, Math.round(fs.scrollLeft / an) + 1);
      if(fn && (k !== ultK || n !== ultN)){
        ultK = k; ultN = n;
        fn.textContent = (ing ? "photo " + k + " of " : "foto " + k + " de ") + n;
      }
    };
    fnPintar(); fs.__fnPintar = fnPintar; fs.addEventListener("scroll", fnPintar, {passive: true});
    info.appendChild(fn);
  }
  if(c.sin_foto){
    var sf = document.createElement("div"); sf.className = "tjfotopend tjsinfoto";
    sf.textContent = (ing ? "no profile photo" : "sin foto de perfil") + (tjFotoMotivo[c.id] ? " · " + tjFotoMotivo[c.id] : "");
    info.appendChild(sf);
  } else if(c.foto_pendiente){
    var fp = document.createElement("div"); fp.className = "tjfotopend";
    fp.textContent = tjFotoMotivo[c.id] || (ing ? "loading photo…" : "bajando la foto…");
    info.appendChild(fp);
    tjPedirFoto(c);
  }
  tjPrecargar(e, sel.tj);
  var nom = document.createElement("div"); nom.className = "tjnom";
  var nomTxt = document.createElement("span"); nomTxt.className = "tjnomtxt"; nomTxt.textContent = c.titulo || c.id;
  nom.appendChild(nomTxt);
  if(c.cuenta){
    var lk = c.link && RE_HTTPS.test(c.link), k = document.createElement(lk ? "a" : "span");
    k.className = "tjcta"; k.textContent = "@" + c.cuenta;
    if(lk) _tjLinkEx(k, c.link);
    nom.appendChild(k);
  }
  info.appendChild(nom);
  var est = document.createElement("div"); est.className = "tjestado";
  function chip(txt, cls, href){
    var lk = href && RE_HTTPS.test(href), x = document.createElement(lk ? "a" : "span");
    x.className = "tjchip " + (cls || ""); x.textContent = txt;
    if(lk) _tjLinkEx(x, href);
    est.appendChild(x); return x;
  }
  var chipsC = tjChipsSpec(c, e);
  for(var ci0 = 0; ci0 < chipsC.length; ci0++) chip(chipsC[ci0].texto, chipsC[ci0].cls, chipsC[ci0].href || "");
  info.appendChild(est);
  if((c.datos || []).length){
    var ds = document.createElement("div"); ds.className = "tjdatos";
    c.datos.forEach(function(s){
      var y = document.createElement("span"); y.textContent = s;
      var low = String(s || "").trim().toLowerCase();
      if(/^(?:no\s+reactions|sin\s+reacciones)$/.test(low)) y.className = "tjdat-tenue";
      else if(/^(?:reacted|reaccion[o\u00f3])$/.test(low)) y.className = "tjdat-ok";
      ds.appendChild(y);
    });
    info.appendChild(ds);
  }
  function renglon(txt, cls){ var x = document.createElement("div"); x.className = cls; x.textContent = txt; info.appendChild(x); }
  if(c.detalle && _tjMismo(c.detalle) !== _tjMismo(c.titulo) && _tjMismo(c.detalle) !== _tjMismo(c.cuenta)) renglon(c.detalle, "tjdet");
  var bio = document.createElement("div"); bio.className = "tjbio"; bio.textContent = c.bio || ""; info.appendChild(bio);
  if(c.motivo) info.appendChild(_tjPintarMotivo(c.motivo));
  if(c.desde) renglon((ing ? "since " : "desde ") + c.desde + (c.lista ? " · " + c.lista : ""), "tjdesde");
  if((c.historial || []).length){
    var hs = document.createElement("div"); hs.className = "tjhist";
    c.historial.forEach(function(x){ var y = document.createElement("div"); y.textContent = x; hs.appendChild(y); });
    info.appendChild(hs);
  }
  t.appendChild(info);
  tjFicha(e, c, chipsC);
  if(!mismoCandidato){ t.scrollTop = 0; info.scrollTop = 0; }
  if(listas && typeof listas.lisRefrescarTarjetaSiToca === "function") listas.lisRefrescarTarjetaSiToca(c, e);
  tjPedirMas(e);
}
function tjAplicarCuentaFresca(j){
  if(!j || !j.ok || !j.fila || !j.persona) return false;
  var e = sel.actual, c = tjActual();
  if(!e || !c) return false;
  var p = listas.limpiarPersonaSinDms ? listas.limpiarPersonaSinDms(j.persona) : j.persona;
  var pId = String(p.id || "");
  var pCu = String(p.cuenta || "").replace(/^@/, "").toLowerCase();
  var cCu = String(c.cuenta || "").replace(/^@/, "").toLowerCase();
  if(String(c.id) !== pId && (!pCu || cCu !== pCu)) return false;
  var fila = listas.lisCompletarFilaBotones ? listas.lisCompletarFilaBotones(j.fila, p) : j.fila;
  var nueva = listas.tjDePersona ? listas.tjDePersona(p, fila) : null;
  if(!nueva) return false;
  var fotoRaw = (nueva.fotos && nueva.fotos[0]) || nueva.foto || "";
  var fotoBase = fotoRaw ? fotoRaw.split("?")[0] : "";
  var fotoTs = Number(j.foto_ts || p.foto_ts || 0);
  var bust = !!(fotoBase && (j.foto_actualizada || (fotoTs && c._fotoTs && fotoTs !== c._fotoTs)));
  var fotoFinal = fotoBase ? (bust ? (fotoBase + "?t=" + (fotoTs || Date.now())) : fotoRaw) : "";
  if(bust){
    delete imgUrls[fotoBase];
    delete imgUrls[fotoRaw];
    delete tjBuffer[fotoBase];
    delete tjBuffer[fotoRaw];
    delete tjPre[fotoBase];
  }
  c.id = nueva.id;
  c.titulo = nueva.titulo;
  c.nombre = nueva.nombre;
  c.cuenta = nueva.cuenta;
  c.privada = nueva.privada;
  c.lo_sigo = nueva.lo_sigo;
  c.estado = nueva.estado;
  c.datos = nueva.datos;
  c.bio = nueva.bio;
  c.detalle = nueva.detalle;
  c.desde = nueva.desde;
  c.historial = nueva.historial;
  c.lista = nueva.lista;
  c.botones = nueva.botones;
  c.link = nueva.link;
  c._frescaTs = Date.now();
  if(fotoTs) c._fotoTs = fotoTs;
  if(fotoFinal){
    c.foto = fotoFinal;
    c.fotos = [fotoFinal];
    c.sin_foto = false;
    c.foto_pendiente = false;
  }
  var listaNueva = fila.clave || fila.lista || "";
  var cambioLista = !!(listaNueva && String(sel.filtro || "") !== String(listaNueva));
  if(cambioLista){
    var colAntes = e.coleccion, listaAntes = sel.filtro;
    sel.filtro = listaNueva;
    sel.filtroTitulo = fila.titulo || listaNueva;
    var titEl = $("seltitulo"); if(titEl) titEl.textContent = sel.filtroTitulo;
    e.lista = listaNueva;
    if(fila.proceso && fila.proceso !== e.coleccion) e.coleccion = fila.proceso;
    e.candidatas = [c];
    sel.tj = 0;
    if(colAntes && listaAntes && movs.cacheSacarDe) movs.cacheSacarDe(colAntes, listaAntes, c.id);
    if(listas.lisBajar) listas.lisBajar(true).catch(function(){});
  }
  if(Array.isArray(fila.botones) && fila.botones.length){
    e.botones = fila.botones;
    e.extras = [];
    if(fila.mover) e.mover = fila.mover;
    if(fila.botones_seguida) e.botones_seguida = fila.botones_seguida;
    if(fila.botones_no_seguida) e.botones_no_seguida = fila.botones_no_seguida;
    if(movs.pieGuardar) movs.pieGuardar(e.coleccion, listaNueva || sel.filtro, fila);
  }
  cacheGuardar(e, listaNueva || sel.filtro);
  tjPintar();
  if(cambioLista && movs.selFresco) movs.selFresco(e.coleccion);
  if(j.cambio_lista && j.cambio_lista.de && j.cambio_lista.a){
    var stEl = $("selestado");
    if(stEl) stEl.textContent = "@" + (c.cuenta || c.id) + " · " + j.cambio_lista.de + " → " + (fila.titulo || j.cambio_lista.a);
  }
  return true;
}
var tjPedirUlt = {};
function tjPedirMas(e, forzar){
  if(!e || !e.continua || !lan.base || e.agotada) return false;
  if(!sel.tj && !sel.tjVotos && !forzar) return false;
  if(!forzar && (e.candidatas || []).length - sel.tj > (e.umbral || SEL_FLUSH_MIN)) return false;
  if(tjPedirUlt[e.coleccion] && Date.now() - tjPedirUlt[e.coleccion] < SEL_PEDIR_MS) return false;
  tjPedirUlt[e.coleccion] = Date.now();
  selPedir(e.coleccion);
  return true;
}
function tjDecidir(q){
  var e = sel.actual, c = tjActual();
  if(!e || !c || tjTodasQs(e).indexOf(q) < 0) return false;
  return tjVoto(e, c, q, "");
}
function tjVoto(e, c, q, txt){
  if(Date.now() - (sel.tjUlt || 0) < TJ_TOQUE_MS) return false;
  sel.tjUlt = Date.now();
  var bq = null, bNorm = tjBotonesSpec(e);
  if(bNorm && bNorm.length){
    for(var bi = 0; bi < bNorm.length; bi++) if(bNorm[bi].q === q){ bq = bNorm[bi]; break; }
  }
  if(!bq){
    var pbs = tjProc(e.coleccion).botones;
    for(var pi = 0; pi < pbs.length; pi++) if(pbs[pi].q === q){ bq = pbs[pi]; break; }
  }
  $("selestado").textContent = ((bq && (bq.texto || bq.aria)) || q) + " @" + (c.cuenta || c.id);
  var hs = sel.tjHistorial = sel.tjHistorial || [], i = -1;
  for(var k0 = hs.length - 1; k0 >= 0; k0--){
    if(hs[k0].col === e.coleccion && hs[k0].c && hs[k0].c.id === c.id){ i = k0; break; }
  }
  if(i >= 0) hs.splice(i, 1);
  var ahoraV = Date.now();
  hs.push({col: e.coleccion, c: c, q: q, txt: txt || "", ts: ahoraV});
  sel.tjVotos = _tjContarHist(e);
  tjSubirViejos(e);
  movPoner(e, c, q);
  if(!tjSigueEnLista(e, q)){
    salioSet(e.coleccion, sel.filtro)[c.id] = true;
    var k = tjIdxCandidata(e, c.id);
    if(k >= 0){
      e.candidatas.splice(k, 1);
      if(k < sel.tj) sel.tj -= 1;
      cacheGuardar(e);
      if(!e.candidatas.length && (sel.filtro === "ignorada" || sel.filtro === "activa")) tjSubirLocales(e);
      tjPintar();
      tjVotando(e);
      return true;
    }
  }
  if(!e.continua){
    _tjEncolarPend(e.coleccion, _tjRegistroVoto({c: c, q: q, txt: txt || "", ts: ahoraV}), false);
    (sel.sesionVotos = sel.sesionVotos || []).push(c.id);
    selSubirPronto();
  }
  sel.tj += 1;
  tjPintar();
  tjVotando(e);
  return true;
}
function tjVotando(e){
  if(!e || tjVotandoYa[e.coleccion]) return false;
  tjVotandoYa[e.coleccion] = true;
  return tjPedirMas(e, true);
}
var tjVotandoYa = {};
var TJ_VENTANA = 2, tjVentanaExplicita = false;
function tjEnviarVoto(e, h){
  var r = _tjRegistroVoto(h);
  _tjEncolarPend(e.coleccion, r, true);
  filaMarcar(e.coleccion, h.c.id);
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
  var sobran = _tjContarHist(e) - TJ_VENTANA;
  if(sobran <= 0) return 0;
  var hs = sel.tjHistorial || [], col = e.coleccion, salir = [], queda = [];
  for(var i = 0; i < hs.length; i++){
    if(hs[i].col === col && salir.length < sobran) salir.push(hs[i]);
    else queda.push(hs[i]);
  }
  sel.tjHistorial = queda;
  for(var j = 0; j < salir.length; j++) tjEnviarVoto(e, salir[j]);
  return salir.length;
}
function tjDeshacerEnviado(e){
  var en = sel.tjEnviados || [], i = en.length - 1;
  while(i >= 0 && !(en[i].col === e.coleccion && en[i].ses === (sel.sesion || ""))) i--;
  if(i < 0) return false;
  var h = en.splice(i, 1)[0], c = h.c;
  var accion = (e.colas || {})[h.q] || "";
  var salio = accion && (Date.now() - h.ts) > Math.max(0, e.gracia_ms || 0);
  _tjEncolarPend(e.coleccion, _tjRegistroDeshacer(c), true);
  var f = selLeer("fila", {}); if(f[e.coleccion]){ delete f[e.coleccion][c.id]; selEscribir("fila", f); }
  _tjSacarSesionVoto(c.id);
  delete salioSet(e.coleccion, sel.filtro)[c.id];
  movSacar(c.id);
  sel.tj = tjReinsertar(e, c);
  sel.tjVotos = _tjContarHist(e);
  $("selestado").textContent = salio
    ? "back @" + (c.cuenta || c.id) + ": el " + accion + " ya pudo haber salido, programo el contrario"
    : "back @" + (c.cuenta || c.id) + ": " + (accion ? accion + " cancelado" : "deshecho");
  selSubirPronto();
  tjPintar();
  return true;
}
function tjRegistros(e){
  return tjHist(e).map(_tjRegistroVoto);
}
function tjSubirLocales(e){
  if(!e || !e.continua) return 0;
  var hist = tjHist(e);
  if(!hist.length) return 0;
  var regs = hist.map(_tjRegistroVoto);
  var pend = selLeer("pend", []), li = selListaDe(e.coleccion);
  var sesV = sel.sesionVotos = sel.sesionVotos || [];
  for(var i = 0; i < regs.length; i++){
    pend.push({col: e.coleccion, lista: li, r: regs[i]});
    filaMarcar(e.coleccion, hist[i].c.id);
    sesV.push(regs[i].candidata_id);
  }
  selEscribir("pend", pend);
  sel.tjHistorial = (sel.tjHistorial || []).filter(function(h){ return h.col !== e.coleccion; });
  movEnviados(e.coleccion, sel.sesion || "");
  selSubir();
  return regs.length;
}
function tjHist(e){
  return e ? (sel.tjHistorial || []).filter(function(h){ return h.col === e.coleccion; }) : [];
}
function tjAtras(){
  var e = sel.actual, hs = sel.tjHistorial || [], i = hs.length - 1;
  if(!e) return false;
  while(i >= 0 && hs[i].col !== e.coleccion) i--;
  if(i < 0){
    if(e.continua && _tjHayEnviado(e)){
      if(Date.now() - (sel.tjAtrasUlt || 0) < TJ_BACK_MS) return false;
      sel.tjAtrasUlt = Date.now();
      return tjDeshacerEnviado(e);
    }
    if(!lis.origen) return false;
    if(Date.now() - (sel.tjAtrasUlt || 0) < TJ_BACK_MS) return false;
    sel.tjAtrasUlt = Date.now();
    selCerrar();
    return true;
  }
  if(Date.now() - (sel.tjAtrasUlt || 0) < TJ_BACK_MS) return false;
  sel.tjAtrasUlt = Date.now();
  var h = hs.splice(i, 1)[0], c = h.c;
  delete salioSet(e.coleccion, sel.filtro)[c.id];
  movSacar(c.id);
  if(!e.continua){
    _tjEncolarPend(e.coleccion, _tjRegistroDeshacer(c), false);
    _tjSacarSesionVoto(c.id);
    selSubirPronto();
  }
  sel.tj = tjReinsertar(e, c);
  sel.tjVotos = _tjContarHist(e);
  $("selestado").textContent = "back @" + (c.cuenta || c.id);
  tjPintar();
  return true;
}
function tjSinFoto(id, vencida){
  var e = sel.actual;
  if(!e || !e.candidatas) return;
  sel.tjFallidas = (sel.tjFallidas || []).concat([id]);
  var idx = tjIdxCandidata(e, id);
  if(idx < 0) return;
  var c = e.candidatas[idx];
  c.fotos = []; c.foto_pendiente = false; c.sin_foto = true;
  if(vencida && !tjFotoPedida[id]){ c.foto_pendiente = true; c.sin_foto = false; c.foto_vencida = true; }
  tjPintar();
}
function tjSinFotos(e){
  try{ (window.__cierres = window.__cierres || []).push("tjSinFotos " + new Error().stack.split("\n").slice(1,4).join(" | ")); }catch(x){}
  sel.ignorada[e.coleccion] = e.abrir_ts;
  _tjCerrarFin(e, {id: lidNuevo(), tipo: "sin_fotos", ts: Date.now(), fallidas: (sel.tjFallidas || []).length, marcadas: [], texto: ""});
}
function tjFin(){
  try{ (window.__cierres = window.__cierres || []).push("tjFin col=" + (sel.actual && sel.actual.coleccion) + " cont=" + (sel.actual && sel.actual.continua) + " n=" + (sel.actual && sel.actual.candidatas.length) + " tj=" + sel.tj + " votos=" + sel.tjVotos); }catch(x){}
  var e = sel.actual;
  if(!e) return;
  if(!sel.tjVotos) return tjSinFotos(e);
  tjSubirLocales(e);
  var hs = selLeer("hechas", {}); hs[e.coleccion] = e.abrir_ts; selEscribir("hechas", hs);
  _tjCerrarFin(e, {id: lidNuevo(), tipo: "aceptar", fin: true, ts: Date.now(), marcadas: [], texto: ""});
}

// ---------- swipe horizontal de tarjetas ----------
var TJ_SW_UMBRAL = 0.18, TJ_SW_MIN = 44, TJ_SW_MAX = 120, TJ_SW_SLOP = 10, TJ_SW_RATIO = 1.5;
var tjSw = null, tjSwUlt = 0;
function tjSwGuard(){
  if(!sel.actual || !tjActual()) return false;
  if(!vistaEs("tinder") || $("selmodal").classList.contains("oculta")) return false;
  if($("selacciones").classList.contains("oculta")) return false;
  var tope = capaTope();
  return !!tope && tope.nombre === "seleccion";
}
function tjSwPoner(dx){
  var t = $("seltarjeta");
  t.classList.toggle("tjsw", !!dx);
  t.style.transform = dx ? "translateX(" + dx + "px)" : "";
}
function tjSwSoltar(dx, ancho, ok, dy){
  var u = Math.max(TJ_SW_MIN, Math.min(ancho * TJ_SW_UMBRAL, TJ_SW_MAX));
  var d = ok && Math.abs(dx) >= u && Math.abs(dx) > Math.abs(dy || 0) ? (dx > 0 ? -1 : 1) : 0;
  tjSwPoner(0);
  if(d) tjMover(d);
  return !!d;
}

    function init() {
      Array.prototype.forEach.call(document.querySelectorAll("#votar .vtesta"), function(b){
        b.addEventListener("click", function(){ anim.votElegir(+b.dataset.lado); });
      });
      Array.prototype.forEach.call(document.querySelectorAll("#animmenu .ambtn[data-tipo]"), function(b){
        b.addEventListener("click", function(){
          if(b.dataset.tipo !== "nota") return anim.animGusto(b.dataset.tipo);
          $("amnota").classList.remove("oculta");
          try{ $("amtxt").focus(); }catch(x){}
        });
      });
      $("amguardar").addEventListener("click", function(){ anim.animGusto("nota", $("amtxt").value); });
      $("amcerrar").addEventListener("click", anim.animMenuCerrar);
      $("animmenu").addEventListener("click", function(ev){ if(ev.target === $("animmenu")) anim.animMenuCerrar(); });
      $("vtbasta").addEventListener("click", anim.votBasta);
      $("vtmandar").addEventListener("click", anim.votMandarTexto);
      $("vtcerrar").addEventListener("click", anim.votCerrar);
      window.addEventListener("pagehide", selIrse);
      document.addEventListener("visibilitychange", function(){ if(document.hidden) selIrse(); });
      $("ver-votar").addEventListener("click", votMenuAbrir);
      $("selaceptar").addEventListener("click", selAceptar);
      $("selmandar").addEventListener("click", selEnviarTexto);
      $("selcerrar").addEventListener("click", selEnviar);
      var selTxtEl = $("seltxt"), selTxtT1 = 0, selTxtT2 = 0;
      function _limpiarSelTxtTimers(){
        if(selTxtT1){ clearTimeout(selTxtT1); selTxtT1 = 0; }
        if(selTxtT2){ clearTimeout(selTxtT2); selTxtT2 = 0; }
      }
      selTxtEl.addEventListener("input", selTxtCrecer);
      selTxtEl.addEventListener("blur", _limpiarSelTxtTimers);
      selTxtEl.addEventListener("focus", function(){
        _limpiarSelTxtTimers();
        function ver(){ ajustarAlto(); selTxtCrecer(); try { selTxtEl.scrollIntoView({block: "nearest"}); } catch(_){} }
        ver(); selTxtT1 = setTimeout(ver, 150); selTxtT2 = setTimeout(ver, 400);
      });
      $("selacciones").addEventListener("click", function(ev){
        var b = ev.target.closest && ev.target.closest(".tjbtn[data-q]");
        if(b) tjDecidir(b.getAttribute("data-q"));
      });
      $("selextras").addEventListener("click", function(ev){
        var b = ev.target.closest && ev.target.closest(".tjxbtn[data-q]");
        if(b) tjDecidir(b.getAttribute("data-q"));
      });
      var stEl = $("seltarjeta");
      stEl.addEventListener("touchstart", function(e){
        tjSw = null;
        if(e.touches.length !== 1 || !tjSwGuard()) return;
        if(e.target && e.target.closest && e.target.closest(".tjfotos.tjcarr")) return;
        tjSw = {x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, dy: 0, lado: false,
                ancho: stEl.offsetWidth || 1, top: stEl.scrollTop};
      }, {passive: true});
      stEl.addEventListener("touchmove", function(e){
        var s = tjSw, p = e.touches[0];
        if(!s || !p) return;
        var dx = p.clientX - s.x, dy = p.clientY - s.y;
        if(!s.lado){
          if(e.cancelable === false || stEl.scrollTop !== s.top){ tjSw = null; return; }
          var ady = Math.abs(dy), adx = Math.abs(dx);
          if(adx < TJ_SW_SLOP && ady < TJ_SW_SLOP) return;
          if(adx < ady * TJ_SW_RATIO){ tjSw = null; return; }
          s.lado = true;
        }
        e.preventDefault();
        s.dx = dx; s.dy = dy;
        tjSwPoner(dx);
      }, {passive: false});
      ["touchend", "touchcancel"].forEach(function(ev){
        stEl.addEventListener(ev, function(){
          var s = tjSw; tjSw = null;
          if(!s || !s.lado) return;
          tjSwUlt = Date.now();
          tjSwSoltar(s.dx, s.ancho, ev === "touchend", s.dy);
        }, {passive: true});
      });
      stEl.addEventListener("click", function(e){
        if(Date.now() - tjSwUlt < 400){ e.stopPropagation(); e.preventDefault(); }
      }, true);
      $("selback").addEventListener("click", function(){ if(lis.sub === "una") return lisAHome(); tjAtras(); });
      $("selx").addEventListener("click", selX);
      $("vtx").addEventListener("click", function(){ anim.votCerrar(); });
      window.addEventListener("keydown", function(ev){
        if(ev.defaultPrevented || (ev.target && ev.target.id === "lisarrinp")) return;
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
      animGusto: anim.animGusto,
      animMenuCerrar: anim.animMenuCerrar,
      animPoner: anim.animPoner,
      animSpinner: anim.animSpinner,
      lisAbrirCuenta: listas.lisAbrirCuenta,
      selAbrirCol: vistas.selAbrirCol,
      selArrancar: movs.selArrancar,
      selBoton: vistas.selBoton,
      selBuzon: movs.selBuzon,
      selCerrar: vistas.selCerrar,
      selDesdeWidgets: movs.selDesdeWidgets,
      selMirar: movs.selMirar,
      selPedir: movs.selPedir,
      tinderSalir: listas.tinderSalir,
      tjFocoAsegurar: tjFocoAsegurar,
      tjFull: tjFull,
      votAbrirPendiente: anim.votAbrirPendiente,
      votArrancar: anim.votArrancar,
      votCargar: anim.votCargar,
      votCerrar: anim.votCerrar,
      votEscribir: anim.votEscribir,
      votLan: anim.votLan,
      votLeer: anim.votLeer,
      votacionAbrir: vistas.votacionAbrir,
      votacionSalir: vistas.votacionSalir,
      agente: {
      votArrancar: anim.votArrancar,
      votCargar: anim.votCargar,
      votPendiente: anim.votPendiente,
      votAbrirPendiente: anim.votAbrirPendiente,
      votSubir: anim.votSubir,
      votRecibir: anim.votRecibir,
      votAbrir: anim.votAbrir,
      votElegir: anim.votElegir,
      votBasta: anim.votBasta,
      votMandarTexto: anim.votMandarTexto,
      votCerrar: anim.votCerrar,
      selArrancar: movs.selArrancar,
      selMirar: movs.selMirar,
      selSubir: movs.selSubir,
      selAbrir: vistas.selAbrir,
      selAceptar: vistas.selAceptar,
      selEsTarjetas: vistas.selEsTarjetas,
      tjPintarCon: function(e, i){ sel.actual = e; sel.tj = i || 0; if(!i){ sel.tjVotos = 0; sel.tjFallidas = []; } tjPintar(); return sel.tj; },
      tjIndice: function(){ return sel.tj; },
      tjAtras: tjAtras,
      tjPedirMas: tjPedirMas,
      tjRegistros: tjRegistros,
      movVista: movs.movVista,
      movGente: movs.movGente,
      movPersona: movs.movPersona,
      movTodos: movs.movTodos,
      movPoner: movs.movPoner,
      movSacar: movs.movSacar,
      movEnviados: movs.movEnviados,
      movTirar: movs.movTirar,
      movPodar: movs.movPodar,
      movDe: movs.movDe,
      movReset: movs.movReset,
      gracPend: movs.gracPend,
      gracPintar: movs.gracPintar,
      gracDeshacer: movs.gracDeshacer,
      tjFila: function(){ return ((sel.actual || {}).candidatas || []).map(function(c){ return c.id; }); },
      tjFotos: function(){ var c = tjActual(); return c ? (c.fotos || []).slice() : null; },
      tjHistorial: function(){ var hs = tjVentanaExplicita ? (sel.tjHistorial || []) : ((sel.tjEnviados || []).filter(function(h){ return !sel.sesion || h.ses === sel.sesion; }).concat(sel.tjHistorial || [])); return hs.map(function(h){ return h.col + ":" + h.c.id + ":" + h.q; }); },
      tjFlushOculto: function(){ return movs.tjFlushOculto(); },
      tjVentana: function(n){ TJ_VENTANA = n; tjVentanaExplicita = n < 50; },
      tjEnviados: function(){ return (sel.tjEnviados || []).map(function(h){ return h.col + ":" + h.c.id + ":" + h.q; }); },
      filaFaltan: movs.filaFaltan,
      filaSumar: movs.filaSumar,
      tjToqueMs: function(ms){ TJ_TOQUE_MS = ms; TJ_BACK_MS = ms ? Math.min(ms, 120) : 0; },
      tjBackMs: function(ms){ if(ms !== undefined) TJ_BACK_MS = ms; return TJ_BACK_MS; },
      selCancelar: vistas.selCancelar,
      selX: vistas.selX,
      selSesion: function(){ return sel.sesion || null; },
      filaAplicar: movs.filaAplicar,
      tjResumen: movs.tjResumen,
      selTrasSubir: movs.selTrasSubir,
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
      tinderPrecargarLista: listas.tinderPrecargarLista,
      tinderPrecargarListas: listas.tinderPrecargarListas,
      tinderPrecargarFondo: listas.tinderPrecargarFondo,
      tjEstado: function(){ return {votos: sel.tjVotos || 0, fallidas: sel.tjFallidas || [], n: sel.actual ? sel.actual.candidatas.length : null,
        fila: sel.actual ? sel.actual.candidatas.map(function(c){ return c.id; }) : []}; },
      selEnviarTexto: vistas.selEnviarTexto,
      selCerrar: vistas.selCerrar,
      selEnviar: vistas.selEnviar,
      tjTecla: tjTecla,
      selPoner: movs.selPoner,
      selVotar: vistas.selVotar,
      selAbrirCol: vistas.selAbrirCol,
      selArranca: listas.selArranca,
      selPedir: movs.selPedir,
      selBoton: vistas.selBoton,
      selPendientes: movs.selPendientes,
      lisAbrir: listas.lisAbrir,
      lisPoner: listas.lisPoner,
      lisPintar: listas.lisPintar,
      lisAccionModal: listas.lisAccionModal,
      lisFicha: listas.lisFicha,
      lisAccionar: listas.lisAccionar,
      stAbrir: vistas.stAbrir,
      stIr: vistas.stIr,
      stAtras: vistas.stAtras,
      stEstado: vistas.stEstado,
      stDatos: vistas.stDatos,
      tjMover: tjMover,
      tjVisible: tjVisible,
      tjFocoReal: tjFocoReal,
      tjFocoAsegurar: tjFocoAsegurar,
      lisVotar: listas.lisVotar,
      lisEnFila: listas.lisEnFila,
      tjIr: tjIr,
      lisEntrar: listas.lisEntrar,
      lisAHome: listas.lisAHome,
      lisVolver: listas.lisVolver,
      lisUnaPintar: listas.lisUnaPintar,
      lisTocar: listas.lisTocar,
      tjSwGuard: tjSwGuard,
      lisVotables: listas.lisVotables,
      lisNum: listas.lisNum,
      tjFilaFiltrada: tjFilaFiltrada,
      tjSwipe: function(dx, ancho){ if(!tjSwGuard()) return false; return tjSwSoltar(dx, ancho || ($("seltarjeta").offsetWidth || 1), true); },
      lisUna: function(){ return lis.una ? {clave: lis.una.clave, n: lis.una.n, gente: (lis.una.gente || []).length} : null; },
      lisCache: function(){ try{ return JSON.parse(localStorage.getItem(listas.LIS_LS) || "null"); }catch(x){ return null; } },
      selFresco: movs.selFresco,
      lisAviso: function(v){ if(v !== undefined) lis.aviso = v || ""; return lis.aviso || ""; },
      lisCacheTs: function(v){ if(v !== undefined) lis.cacheTs = v; return lis.cacheTs || 0; },
      lisFresco: listas.lisFresco,
      filaCachePoner: movs.filaCachePoner,
      filaCacheVer: movs.filaCacheVer,
      lisOlvidar: function(){ lis.datos = null; lis.ts = 0; try{ localStorage.removeItem(listas.LIS_LS); }catch(x){} },
      selFiltro: function(){ return {lista: sel.filtro || null, titulo: sel.filtroTitulo || null}; },
      lisPiso: function(){ return lis.piso ? {clave: lis.piso.clave, motivo: lis.piso.motivo} :
                              (lis.una && lis.una.piso ? {clave: lis.una.clave, motivo: lis.una.piso} : null); },
      selSinFila: movs.selSinFila,
      lisPisoTexto: listas.lisPisoTexto,
      virtRanking: movs.virtRanking,
      lisOrigen: function(){ return lis.origen; },
      lisScroll: function(){ return lis.scroll; },
      lisSub: function(){ return lis.sub; },
      lisDatos: function(d){ if(d){ lis.datos = listas.limpiarListasSinDms(d); lis.ts = lis.cacheTs = Date.now(); lis.aviso = ""; } return lis.datos; },
      votItems: listas.votItems,
      votMenuAbrir: listas.votMenuAbrir,
      tinderAbrirCol: listas.tinderAbrirCol,
      tjInyectarPersona: listas.tjInyectarPersona,
      lisAbrirCuenta: listas.lisAbrirCuenta,
      lisLimpiarUsuario: listas.lisLimpiarUsuario,
      lisDispararRefrescoAuto: listas.lisDispararRefrescoAuto,
      lisRefrescoEstado: listas.lisRefrescoEstado,
      lisBuscarPedir: listas.lisBuscarPedir,
      tjAplicarCuentaFresca: tjAplicarCuentaFresca,
      tinderHome: listas.tinderHome,
      tinderSalir: listas.tinderSalir,
      tjProcQs: tjProcQs,
      TJ_PROCS: TJ_PROCS,
      tinderFuera: function(){ listas.tinderSalir(); if(vistaEs("tinder")) ctx.vistaVolver(); },
      tinderEnHome: function(){ return vistaEs("tinder") && lis.sub === "listas" && !sel.actual
        && !$("sellistas").classList.contains("oculta"); },
      votacionAbrir: vistas.votacionAbrir,
      votacionHay: vistas.votacionHay,
      votacionPend: vistas.votacionPend,
      tinderSub: function(){ return vistaEs("tinder") ? lis.sub : null; },
      tjBotones: function(col){ return tjBotones({coleccion: col}); },
      selDesdeWidgets: movs.selDesdeWidgets,
      selLimpiar: movs.selLimpiar,
      votCerrada: anim.votCerrada,
      widFrescoMs: movs.WID_FRESCO_MS,
      selSubirPronto: movs.selSubirPronto,
      selJuntarMs: movs.SEL_JUNTAR_MS,
      selSembrarPend: function(ps){ selEscribir("pend", ps || []); },
      votSembrar: anim.votSembrar,
      selPutStub: movs.selPutStub,
      selEstado: function(){ return {abierto: !!sel.actual, col: sel.actual && sel.actual.coleccion, pend: selLeer("pend", []), fuente: sel.fuente,
        n: sel.actual ? (sel.actual.candidatas || []).length : 0,
        marcadas: vistas.selMarcadas(), abiertas: sel.abiertas.map(function(a){ return a.coleccion; })}; },
      selFlushMin: function(){ return SEL_FLUSH_MIN; },
      selReset: function(){ sel.actual = null; sel.sesion = null; sel.abiertas = []; sel.ignorada = {}; sel.filaDe = {}; sel.tjHistorial = []; sel.tjEnviados = []; sel.agotadas = []; sel.totales = {}; tjVotandoYa = {}; tjVentanaExplicita = false;
        _tjLimpiarBuffer();
        movs.resetEstado(); listas.resetEstado();
        var _st = $("seltarjeta"); if(_st){ _tjSoltarFotos(_st.querySelector(".tjfotos")); _st.removeAttribute("data-candidata"); _st.removeAttribute("data-coleccion"); _st.removeAttribute("data-sesion"); _st.textContent = ""; }
        ["pend", "hechas", "fila", "cache"].forEach(function(s){ try{ localStorage.removeItem("agente_sel_" + s); }catch(x){} });
        try{ localStorage.removeItem(movs.MOV_LS); }catch(x){} },
      selFila: function(){ return selLeer("fila", {}); },
      animRanking: anim.animRanking,
      animSpinner: anim.animSpinner,
      animSinVer: anim.animSinVer,
      animValida: anim.animValida,
      animRotable: anim.animRotable,
      animGus: anim.animGus,
      animMenuAbrir: anim.animMenuAbrir,
      animMenuCerrar: anim.animMenuCerrar,
      animPoner: anim.animPoner,
      animIdx: anim.animIdx,
      animColor: anim.animColor,
      animGusto: anim.animGusto,
      animGustosSubir: anim.animGustosSubir,
      animPeso: anim.animPeso,
      animPintar: anim.animPintar,
      amEstado: anim.amEstado,
      amReset: anim.amReset,
      votEstado: anim.votEstado,
      votReset: anim.votReset
      }
    };
    Object.defineProperties(_mod, {
      VOT_COL: { get: function(){ return anim.VOT_COL; }, set: function(v){ anim.VOT_COL = v; }, enumerable: true },
      animEls: { get: function(){ return anim.animEls; }, set: function(v){ anim.animEls = v; }, enumerable: true },
      sel: { get: function(){ return sel; }, set: function(v){ sel = v; }, enumerable: true }
    });
    return _mod;
  }

  root.FlosVotador = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
