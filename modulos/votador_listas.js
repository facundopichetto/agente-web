// Home de listas de instatinder, sub-vista de una lista, buscador de perfiles, drag-to-reorder y acciones masivas (Ola 1.5b, orden 7443).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosVotadorListas y es instanciado por web/modulos/votador.js.
(function (root) {
  "use strict";

  function crear(ctx, vt) {
    var $ = ctx.$, REPO = ctx.REPO, lan = ctx.lan;
    var abrirTab = ctx.abrirTab, api = ctx.api, bajarImagen = ctx.bajarImagen, capaMostrar = ctx.capaMostrar;
    var capaOcultar = ctx.capaOcultar, docsPedir = ctx.docsPedir, guardarBorrador = ctx.guardarBorrador;
    var lanFetch = ctx.lanFetch, mandar = ctx.mandar, modalMolde = ctx.modalMolde, moldeBoton = ctx.moldeBoton;
    var ponerCaja = ctx.ponerCaja, temaActivo = ctx.temaActivo, txt = ctx.txt;
    var vistaEs = ctx.vistaEs, vistaPoner = ctx.vistaPoner;

    var sel = vt.sel;
    var votLan = function(r){ return vt.anim.votLan(r); };
    var votPendiente = function(){ return vt.anim.votPendiente(); };
    var votAbrirPendiente = function(){ return vt.anim.votAbrirPendiente(); };

    var LIS_LISTAS_CUATRO = vt.movs.LIS_LISTAS_CUATRO;
    var LIS_LISTAS_CINCO = vt.movs.LIS_LISTAS_CINCO;
    var lisMinBotones = function(l){ return vt.movs.lisMinBotones ? vt.movs.lisMinBotones(l) : (LIS_LISTAS_CUATRO.indexOf(l) >= 0 ? 4 : 0); };
    var FILA_CACHE_TOPE = vt.movs.FILA_CACHE_TOPE;
    var cacheClave = function(c, l){ return vt.movs.cacheClave(c, l); };
    var cacheTraer = function(c, l){ return vt.movs.cacheTraer(c, l); };
    var cacheGuardar = function(e, l){ return vt.movs.cacheGuardar(e, l); };
    var cacheTiene = function(c, l){ return vt.movs.cacheTiene(c, l); };
    var cacheOlvidar = function(c, l){ return vt.movs.cacheOlvidar(c, l); };
    var pieGuardar = function(c, l, o){ return vt.movs.pieGuardar(c, l, o); };
    var pieTraer = function(c, l){ return vt.movs.pieTraer(c, l); };
    var selUrl = function(b, c){ return vt.movs.selUrl(b, c); };
    var selLeer = function(s, d){ return vt.movs.selLeer(s, d); };
    var selEscribir = function(s, v){ return vt.movs.selEscribir(s, v); };
    var selPedir = function(c, a){ return vt.movs.selPedir(c, a); };
    var selFresco = function(c){ return vt.movs.selFresco(c); };
    var selFallo = function(c){ return vt.movs.selFallo(c); };
    var selSinFila = function(c){ return vt.movs.selSinFila(c); };
    var selPendientes = function(){ return vt.movs.selPendientes(); };
    var salioSet = function(c, l){ return vt.movs.salioSet(c, l); };
    var tjListaCircular = function(l){ return vt.movs.tjListaCircular(l); };
    var normalizarBotonesFollow = function(bs){ return vt.movs.normalizarBotonesFollow(bs); };
    var movVista = function(d){ return vt.movs.movVista(d); };
    var movGente = function(f, g){ return vt.movs.movGente(f, g); };
    var movPersona = function(p){ return vt.movs.movPersona(p); };
    var movDe = function(id){ return vt.movs.movDe(id); };
    var movSacar = function(id){ return vt.movs.movSacar(id); };
    var filaFaltan = function(a){ return vt.movs.filaFaltan(a); };

    var lisXVer = function(h){ return vt.vistas.lisXVer(h); };
    var selModoLista = function(l){ return vt.vistas.selModoLista(l); };
    var selBoton = function(){ return vt.vistas.selBoton(); };
    var selCerrar = function(){ return vt.vistas.selCerrar(); };
    var selAbrirCol = function(c){ return vt.vistas.selAbrirCol(c); };
    var stAnillo = function(fo, p){ return vt.vistas.stAnillo(fo, p); };
    var stAbrir = function(p){ return vt.vistas.stAbrir(p); };

    var tjProc = function(c){ return vt.tjProc(c); };
    var tjBufferearFoto = function(f){ return vt.tjBufferearFoto(f); };
    var tjFilaFiltrada = function(e, f){ return vt.tjFilaFiltrada(e, f); };
    var tjFull = function(){ return vt.tjFull(); };
    var tjIr = function(id){ return vt.tjIr(id); };
    var tjPantalla = function(){ return vt.tjPantalla(); };
    var tjPintar = function(){ return vt.tjPintar(); };
    var tjSubirLocales = function(e){ return vt.tjSubirLocales(e); };

// ---------- 1879 {listas}: sub-vistas `listas` (home) y `una` ----------
var LIS_ARCH = "listas.json", LIS_TTL = 120000;
var LIS_LS = "agente_listas", LIS_REFRESCO = 60000;
var LIS_AVISO = "no pude actualizar: esto es lo último que bajó";
var lis = {sub: "listas", datos: null, ts: 0, bajando: null, etag: null, scroll: 0, origen: null,
           una: null, unaScroll: 0, refT: null, aviso: "", piso: null};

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
    var minB = lisMinBotones(f.clave);
    if(minB > 0 && Array.isArray(f.botones) && f.botones.length < minB && typeof lisBotonesPorLista === "function"){
      var bsDef = lisBotonesPorLista(f.clave);
      if(bsDef && bsDef.length) f.botones = bsDef;
    }
    if(f.clave === "ignorada"){
      if(!Array.isArray(f.botones_seguida) || f.botones_seguida.length < 7) f.botones_seguida = lisBotonesIgnorada(true);
      if(!Array.isArray(f.botones_no_seguida) || f.botones_no_seguida.length < 5) f.botones_no_seguida = lisBotonesIgnorada(false);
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
    if(j && j.d && j.d.listas){ lis.datos = limpiarListasSinDms(j.d); lis.ts = 0; lis.cacheTs = j.ts || 0; }
  }catch(x){}
  return lis.datos;
}
function lisCacheGuardar(d){
  lis.cacheTs = Date.now();
  try{ localStorage.setItem(LIS_LS, JSON.stringify({ts: lis.cacheTs, d: limpiarListasSinDms(d)})); }catch(x){}
}
var tinderPreTs = {}, tinderPreVuelo = {};
function lisFirmaFila(x){
  if(!x) return "";
  var n = x.n !== undefined ? x.n : x.total;
  var ids = (!x.grande && Array.isArray(x.gente))
    ? x.gente.map(function(p){ return p && p.id !== undefined ? String(p.id) : ""; }).join(",")
    : "";
  return String(n === undefined ? "" : n) + "|" + ids;
}
function lisCacheDesfasado(x){
  if(!x || !x.proceso || !x.clave) return false;
  var enEsta = !!(sel.actual && sel.actual.coleccion === x.proceso && String(sel.filtro || "") === String(x.clave));
  if(enEsta) return false;
  var n = typeof x.votables === "number" ? x.votables : (typeof x.n === "number" ? x.n : 0);
  var cs = cacheTraer(x.proceso, x.clave);
  if(n === 0) return cs.length > 0;
  if(!x.grande && Array.isArray(x.gente) && cs.length){
    var vivos = {}, fuera = salioSet(x.proceso, x.clave);
    x.gente.forEach(function(p){ if(p && p.id !== undefined) vivos[String(p.id)] = true; });
    var enCache = {};
    for(var i = 0; i < cs.length; i++){
      var cid = cs[i] && cs[i].id !== undefined ? String(cs[i].id) : "";
      if(!cid) continue;
      enCache[cid] = true;
      var mOut = movDe(cid);
      if(!vivos[cid] && !(mOut && String(mOut.destino || "") === String(x.clave))) return true;
    }
    for(var j = 0; j < x.gente.length; j++){
      var pid = x.gente[j] && x.gente[j].id !== undefined ? String(x.gente[j].id) : "";
      if(pid && !enCache[pid] && !fuera[pid] && !movDe(pid)) return true;
    }
  }
  return false;
}
function tinderPrecargarLista(f, forzar){
  if(!f || !f.proceso || !f.clave) return Promise.resolve(false);
  var col = f.proceso, lista = f.clave, k = cacheClave(col, lista);
  var ahora = Date.now(), prev = tinderPreTs[k], firma = lisFirmaFila(f);
  var n = typeof f.votables === "number" ? f.votables : (typeof f.n === "number" ? f.n : 0);
  if(!forzar && prev && ahora - prev.ts < LIS_TTL && prev.n === n && prev.firma === firma && cacheTraer(col, lista).length > 0){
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
        if(!enEsta && Array.isArray(j.candidatas)){
          if(j.candidatas.length) cacheGuardar({coleccion: col, continua: true, candidatas: j.candidatas}, lista);
          else cacheOlvidar(col, lista);
        }
        if(!ctx.lanStub && !ctx.apiStub){
          (j.candidatas || []).slice(0, 4).forEach(function(c){
            var fo = c && c.fotos && c.fotos[0];
            if(fo) tjBufferearFoto(fo);
          });
        }
        tinderPreTs[k] = {ts: Date.now(), n: n, firma: firma};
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
    if(f.proceso && f.clave){
      if(n > 0){
        cola.push(f);
      } else {
        var enEsta = !!(sel.actual && sel.actual.coleccion === f.proceso && String(sel.filtro || "") === String(f.clave));
        if(!enEsta){
          delete tinderPreTs[cacheClave(f.proceso, f.clave)];
          cacheOlvidar(f.proceso, f.clave);
        }
      }
    }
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
        lis.datos.listas.forEach(function(x){ if(x && x.clave) prevMap[x.clave] = lisFirmaFila(x); });
      }
      var nuevo = limpiarListasSinDms(r.json);
      nuevo.listas.forEach(function(x){
        if(!x || !x.clave) return;
        var xf = lisFirmaFila(x);
        var cambio = (prevMap[x.clave] !== undefined && prevMap[x.clave] !== xf) || lisCacheDesfasado(x);
        if(cambio){
          if(x.proceso){
            delete tinderPreTs[cacheClave(x.proceso, x.clave)];
            var enEsta = !!(sel.actual && sel.actual.coleccion === x.proceso && String(sel.filtro || "") === String(x.clave));
            if(!enEsta) cacheOlvidar(x.proceso, x.clave);
          } else {
            delete vt.movs.filaCache[x.clave];
          }
        }
      });
      lis.datos = nuevo; lis.ts = Date.now(); lisCacheGuardar(lis.datos);
      if(!ctx.lanStub && !ctx.apiStub) setTimeout(function(){ tinderPrecargarListas(nuevo); }, 0);
    }
    lis.aviso = "";
    return lis.datos;
  }).catch(function(){ lis.aviso = LIS_AVISO; return lis.datos; })
    .then(function(d){ lis.bajando = null; return d; });
  return lis.bajando;
}
function lisRefrescar(){
  lisRefrescoParar();
  lis.refT = setInterval(function(){
    if(!vistaEs("tinder") || sel.actual || (lis.sub !== "listas" && lis.sub !== "una")) return lisRefrescoParar();
    if(document.hidden) return;
    lisBajar(true).then(function(){
      if(lis.sub === "listas") lisPintar();
      else if(lis.sub === "una") lisUnaPintar();
    });
  }, LIS_REFRESCO);
}
function lisRefrescoParar(){
  if(lis.refT){ clearInterval(lis.refT); lis.refT = null; }
}
function lisAbrir(fresco){
  lis.sub = "listas";
  vistaPoner("tinder");
  capaMostrar("selmodal");
  return lisPoner("listas", fresco);
}
function lisPoner(cual, fresco){
  lis.sub = cual === "listas" ? "listas" : "votar";
  setTimeout(tjFull, 0);
  if(lis.sub === "listas") lis.una = null;
  if(lis.sub === "votar"){
    $("sellistas").classList.add("oculta");
    $("selmodal").classList.remove("sintit");
    if(sel.actual){ selModoLista(false); tjPintar(); }
    else return tinderHome();
    return true;
  }
  $("selmodal").classList.add("pantalla", "home");
  var pie0 = document.querySelector("#selmodal .selpie");
  if(pie0) pie0.classList.add("oculta");
  $("sellista").classList.add("oculta");
  $("seltarjeta").classList.add("oculta");
  $("selacciones").classList.add("oculta"); $("selextras").classList.add("oculta");
  $("selficha").classList.add("oculta");
  $("selnota").classList.add("oculta");
  $("selback").classList.add("oculta");
  $("seltxt").classList.add("oculta");
  var b = document.querySelector("#selmodal .selbtns");
  if(b) b.classList.add("oculta");
  $("sellistas").classList.remove("oculta");
  $("selmodal").classList.add("sintit");
  $("seltitulo").textContent = "";
  $("selcuenta").textContent = "";
  lisXVer(false);
  lisPintar();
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
  var padre = caja.parentElement || cont;
  if(!cont || !padre) return;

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
      padre.insertBefore(ph, caja);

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

    var cs = [].filter.call(padre.children, function(c){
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
          if(ph.nextSibling !== cs[i]) padre.insertBefore(ph, cs[i]);
          insertado = true;
          break;
        }
      }
    } else {
      for(var i = 0; i < cs.length; i++){
        var r = cs[i].getBoundingClientRect();
        if(ev.clientY < r.top || (ev.clientY <= r.bottom && ev.clientX < r.left + r.width / 2)){
          if(ph.nextSibling !== cs[i]) padre.insertBefore(ph, cs[i]);
          insertado = true;
          break;
        }
      }
    }
    if(!insertado && cs.length){
      if(ph.previousSibling !== cs[cs.length - 1]){
        padre.insertBefore(ph, cs[cs.length - 1].nextSibling);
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
      padre.insertBefore(caja, ph);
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

var LIS_ABC_CLAVES = ["activar", "limbo", "limbo2"];
var LIS_LIMBO_CLAVES = ["limbo_a", "limbo_b"];
var LIS_CF_CLAVES = ["activa", "activar", "limbo", "limbo_a"];
function lisGrupoDe(f){
  if(!f) return "";
  if(f.grupo === "abc" || f.grupo === "limbo") return f.grupo;
  var k = f.lista || f.clave || "";
  if(LIS_ABC_CLAVES.indexOf(k) >= 0) return "abc";
  if(LIS_LIMBO_CLAVES.indexOf(k) >= 0) return "limbo";
  return "";
}
function lisBloqueParalelo(abcListas, limboListas){
  var par = document.createElement("div");
  par.className = "lispar";
  par.setAttribute("data-bloque", "abc-limbo");
  var colAbc = document.createElement("div");
  colAbc.className = "liscol liscol-abc";
  colAbc.setAttribute("data-grupo", "abc");
  var cabAbc = document.createElement("div");
  cabAbc.className = "lisgrupo-cab";
  var titAbc = document.createElement("span");
  titAbc.className = "lisgrupo-tit";
  titAbc.textContent = "A · B · C";
  cabAbc.appendChild(titAbc);
  if(lisFresco()){
    var sumAbc = abcListas.reduce(function(s, x){ return s + (typeof x.n === "number" ? x.n : 0); }, 0);
    var nAbc = document.createElement("span"); nAbc.className = "lisgrupo-n"; nAbc.textContent = String(sumAbc);
    cabAbc.appendChild(nAbc);
  }
  colAbc.appendChild(cabAbc);
  abcListas.forEach(function(x){ colAbc.appendChild(lisCaja(x)); });

  var colLimbo = document.createElement("div");
  colLimbo.className = "liscol lisgrupo-limbo";
  colLimbo.setAttribute("data-grupo", "limbo");
  var cabLimbo = document.createElement("div");
  cabLimbo.className = "lisgrupo-cab";
  var titLimbo = document.createElement("span");
  titLimbo.className = "lisgrupo-tit";
  titLimbo.textContent = "limbo";
  cabLimbo.appendChild(titLimbo);
  if(lisFresco()){
    var sumLimbo = limboListas.reduce(function(s, x){ return s + (typeof x.n === "number" ? x.n : 0); }, 0);
    var nLimbo = document.createElement("span"); nLimbo.className = "lisgrupo-n"; nLimbo.textContent = String(sumLimbo);
    cabLimbo.appendChild(nLimbo);
  }
  colLimbo.appendChild(cabLimbo);
  limboListas.forEach(function(x){ colLimbo.appendChild(lisCaja(x)); });

  par.appendChild(colAbc);
  par.appendChild(colLimbo);
  return par;
}

// 7443: renderizado en DocumentFragment para minimizar reflows en listas largas
function lisPintar(){
  if(lisArrActivo) return;
  var c = $("sellistas"), d = movVista(lisCacheLeer()), prev = c.scrollTop;
  c.textContent = "";
  c.classList.remove("una");
  if(!d || !d.listas || !d.listas.length){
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
  var frag = document.createDocumentFragment();
  if(lis.aviso){
    var av = lisLinea("lisaviso", lis.aviso);
    if(av) frag.appendChild(av);
  }
  frag.appendChild(lisArroba());
  var abcListas = d.listas.filter(function(f){ return lisGrupoDe(f) === "abc"; });
  var limboListas = d.listas.filter(function(f){ return lisGrupoDe(f) === "limbo"; });
  var usarBloquePar = abcListas.length > 0 && limboListas.length > 0;
  var bloquePuesto = false;
  d.listas.forEach(function(f){
    var gr = usarBloquePar ? lisGrupoDe(f) : "";
    if(gr === "abc" || gr === "limbo"){
      if(!bloquePuesto){
        frag.appendChild(lisBloqueParalelo(abcListas, limboListas));
        bloquePuesto = true;
      }
      return;
    }
    frag.appendChild(lisCaja(f));
  });
  c.appendChild(frag);
  var y = lis.scroll || prev;
  lis.scroll = 0;
  if(y) try{ c.scrollTop = y; }catch(x){}
}

// ---------- 2224 {follow} + 6632 {buscador-perfil-instatinder} ----------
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
function lisVotables(f){
  if(!f) return null;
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
var LIS_NUM_VIEJO = 300000;
function lisFresco(){
  if(!lis.cacheTs) return !!lis.ts;
  return Date.now() - lis.cacheTs < LIS_NUM_VIEJO;
}
function lisNum(f){
  if(!f || typeof f.n !== "number") return null;
  return lisFresco() ? f.n : null;
}
function lisCaja(f){
  var caja = document.createElement("div"); caja.className = "liscaja";
  caja.setAttribute("data-lista", f.clave);
  if(LIS_CF_CLAVES.indexOf(f.lista || f.clave) >= 0) caja.classList.add("lis-cf");
  var gr = lisGrupoDe(f);
  if(gr) caja.setAttribute("data-grupo", gr);
  if(f.virtual){ caja.classList.add("virt"); caja.setAttribute("data-virtual", "1"); }
  var h = document.createElement("div"); h.className = "listit";
  var t = document.createElement("span"); t.className = "lisnom"; t.textContent = f.titulo || f.clave;
  h.appendChild(t);
  var num = lisNum(f);
  if(num !== null){
    var n = document.createElement("span"); n.className = "lisn"; n.textContent = String(num);
    h.appendChild(n);
  }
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
    if(ev.target !== caja) return;
    if(ev.key !== "Enter" && ev.key !== " " && ev.key !== "Spacebar") return;
    ev.preventDefault(); abrirCaja();
  });
  var pq = document.createElement("div"); pq.className = "lisporque"; pq.textContent = f.porque || "";
  caja.appendChild(pq);
  if(f.aviso && f.aviso.motivo){
    var ln1 = lisLinea("lisnota", f.aviso.motivo);
    if(ln1) caja.appendChild(ln1);
  } else if(f.n && lisVotables(f) === 0){
    var ln2 = lisLinea("lisnota", "sin tarjetas para votar ahora: el toque abre su gente");
    if(ln2) caja.appendChild(ln2);
  }
  if((f.masivo || []).length) caja.appendChild(lisMasivos(f));
  if(f.grande){
    var g = document.createElement("div"); g.className = "lisgrande";
    g.textContent = "son " + f.n + ": demasiados para nombrarlos acá";
    caja.appendChild(g);
    return caja;
  }
  var gente = f.gente || [];
  if(gente.length){
    var tira = document.createElement("div"); tira.className = "listira";
    var fragT = document.createDocumentFragment();
    gente.forEach(function(p){ fragT.appendChild(lisFila(p, f)); });
    tira.appendChild(fragT);
    caja.appendChild(tira);
  }
  return caja;
}
function lisFila(p, f){
  var fila = document.createElement("div"); fila.className = "lisfila lischip";
  fila.setAttribute("data-persona", p.id);
  fila.classList.add("toca");
  fila.setAttribute("role", "button");
  fila.setAttribute("tabindex", "0");
  fila.setAttribute("title", "@" + p.cuenta + ": votarla en `" + ((f || {}).titulo || (f || {}).clave || "") + "`");
  var abrir = function(ev){
    if(ev && ev.stopPropagation) ev.stopPropagation();
    if(fila.__story && !(ev && ev.target && ev.target.closest && ev.target.closest(".liscuenta"))) return stAbrir(p);
    if(!f) return lisCartita(p);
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
var LIS_PROCESO_DEFAULT = "ig-embudo";
function lisCartita(p){
  if(!p) return false;
  p = movPersona(p);
  var f = lisCompletarFilaBotones(lisFilaDe(p), p);
  if(!f.proceso) f = Object.assign({}, f, {proceso: LIS_PROCESO_DEFAULT});
  if(lis.una && f && lis.una.clave === f.clave && Array.isArray(lis.una.gente) && lis.una.gente.length > 1){
    var resto = lis.una.gente.filter(function(x){ return x && String(x.id) !== String(p.id); });
    for(var i = resto.length - 1; i >= 0; i--) tjInyectarPersona(f.proceso, movPersona(resto[i]), f);
  }
  return lisVotar(f, p, "una");
}

// ---------- 2095 {instatinder}: sub-vista `una`, UNA lista con SU gente ----------
var LIS_UNA_MAX = 120;
function lisEntrar(f, fresco){
  if(!f) return false;
  try{ lis.scroll = $("sellistas").scrollTop; }catch(x){ lis.scroll = 0; }
  lis.sub = "una";
  var piso = lis.piso && lis.piso.clave === f.clave ? lis.piso.motivo : null;
  lis.piso = null;
  lis.una = {clave: f.clave, f: f, gente: (f.gente || []).slice(), n: f.n, entera: !f.grande, bajando: false,
             piso: piso, fallo: false};
  lisModoUna();
  lisUnaPintar();
  lisUnaBajar(f.clave);
  lisBajar(true).then(function(){ if(lis.sub === "una") lisUnaPintar(); });
  lisRefrescar();
  tjFull();
  selBoton();
  return true;
}
function lisModoUna(){
  $("selmodal").classList.add("pantalla", "home");
  $("selmodal").classList.remove("sintit");
  var pie = document.querySelector("#selmodal .selpie");
  if(pie) pie.classList.add("oculta");
  $("sellista").classList.add("oculta");
  $("seltarjeta").classList.add("oculta");
  $("selacciones").classList.add("oculta"); $("selextras").classList.add("oculta");
  $("selficha").classList.add("oculta");
  $("selnota").classList.add("oculta");
  $("seltxt").classList.add("oculta");
  var b = document.querySelector("#selmodal .selbtns");
  if(b) b.classList.add("oculta");
  $("sellistas").classList.remove("oculta");
  var bk = $("selback");
  bk.classList.remove("oculta"); bk.classList.remove("apagado");
  lisXVer(true);
  capaMostrar("selmodal");
  vistaPoner("tinder");
}
function lisUnaFila(){
  var u = lis.una;
  if(!u) return null;
  var d = lisCacheLeer();
  var f = (((movVista(d) || {}).listas) || []).filter(function(x){ return x.clave === u.clave; })[0];
  return f || u.f;
}
function lisPisoTexto(motivo, hayGente, n){
  if(motivo === "error")
    return hayGente ? "no se pudo leer la lista: te muestro lo último que bajó" : "no se pudo leer la lista";
  if(motivo === "sinvia")
    return (n ? "son " + n + ", pero las" : "las") + " listas de instagram las tiene el server de casa" +
           (lan.base && lan.via !== "lan" ? " y estás hablando por `" + lan.via + "`" : "") +
           ": desde acá no se puede votar";
  if(hayGente) return "no hay nadie para votar en esta lista hoy: te muestro su gente";
  return n ? "no hay nadie para votar en esta lista hoy" : "no hay nadie en esta lista hoy";
}
function lisUnaPintar(){
  var c = $("sellistas"), u = lis.una, f = lisUnaFila();
  if(!u || !f) return false;
  c.textContent = "";
  c.classList.add("una");
  $("seltitulo").textContent = f.titulo || f.clave;
  var numU = lisNum(f);
  $("selcuenta").textContent = numU === null ? "" : String(numU);
  var cab = document.createElement("div"); cab.className = "lisunacab";
  if(lis.aviso){ var lAv = lisLinea("lisaviso", lis.aviso); if(lAv) cab.appendChild(lAv); }
  var gente = movGente(f, u.gente || []);
  var piso = u.piso ? lisPisoTexto(u.piso, gente.length > 0, f.n || 0) : "";
  if(piso){ var lPi = lisLinea("lispiso", piso); if(lPi) cab.appendChild(lPi); }
  if(f.porque){ var lPq = lisLinea("lisporque", f.porque); if(lPq) cab.appendChild(lPq); }
  var avSuper = (u.aviso && u.aviso.motivo ? u.aviso : (f.aviso && f.aviso.motivo ? f.aviso : null));
  if(avSuper){ var lSu = lisLinea("lisnota", avSuper.motivo); if(lSu) cab.appendChild(lSu); }
  if(f.proceso && (f.n || !avSuper)){
    var vb = moldeBoton({tipo: "caja", clase: "lisvotar", txt: "votar esta lista", accion: function(){ lisVotar(f, null); }});
    vb.setAttribute("data-proceso", f.proceso);
    vb.setAttribute("title", "abrir el votador con la gente de `" + (f.titulo || f.clave) + "`");
    cab.appendChild(vb);
  }
  c.appendChild(cab);
  if(!gente.length){
    if(u.bajando) c.appendChild(lisLinea("lisvacio", "buscando la gente de la lista…"));
    else if(!(avSuper && !f.n) && !piso)
      c.appendChild(lisLinea("lisvacio",
                             u.fallo ? (f.proceso && selSinFila(f.proceso) ? lisPisoTexto("sinvia", false, f.n || 0)
                                                                          : "no se pudo leer la lista") :
                             (f.n ? "son " + f.n + ": no pude traer la lista entera (sin lan)" :
                              "no hay nadie en esta lista hoy")));
    return true;
  }
  var tira = document.createElement("div"); tira.className = "listira lisunatira";
  var fragU = document.createDocumentFragment();
  gente.forEach(function(p){ fragU.appendChild(lisFila(p, f)); });
  tira.appendChild(fragU);
  c.appendChild(tira);
  if((f.n || 0) > gente.length) c.appendChild(lisLinea("lisgrande", "son " + f.n + ": te muestro " + gente.length));
  var y = lis.unaScroll || 0; lis.unaScroll = 0;
  if(y) try{ c.scrollTop = y; }catch(x){}
  return true;
}
function lisUnaBajar(clave){
  var u = lis.una;
  if(!u || u.clave !== clave) return Promise.resolve(false);
  u.bajando = true;
  return api("GET", "/repos/" + REPO + "/contents/listas/" + encodeURIComponent(clave) + ".json", null, null,
             "application/vnd.github.raw+json").then(function(r){
    var j = r && r.json;
    if(!j || !j.gente){ if(lis.una && lis.una.clave === clave) lis.una.fallo = true; }
    if(!j || !j.gente || !lis.una || lis.una.clave !== clave) return false;
    lis.una.gente = (j.gente || []).map(limpiarPersonaSinDms); lis.una.entera = !!j.entera; lis.una.bajando = false; lis.una.fallo = false;
    lis.una.aviso = j.aviso || null;
    if(lis.sub === "una") lisUnaPintar();
    return true;
  }).catch(function(){
    if(lis.una && lis.una.clave === clave) lis.una.fallo = true;
    return false;
  }).then(function(r){
    if(lis.una && lis.una.clave === clave){
      lis.una.bajando = false;
      if(lis.sub === "una" && !lis.una.gente.length) lisUnaPintar();
    }
    return r;
  });
}
function lisAHome(){
  lis.una = null;
  return lisAbrir();
}
function lisTocar(f){
  if(!f) return false;
  if(!f.n && f.aviso) return lisEntrar(f);
  if(!f.proceso) return lisEntrar(f);
  return lisVotar(f, null, "home");
}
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
    lo_sigo: typeof p.lo_sigo === "boolean" ? p.lo_sigo : (typeof fch.lo_sigo === "boolean" ? fch.lo_sigo : undefined),
    estado: p.estado || fch.estado || "",
    botones: (Array.isArray(p.botones) && p.botones.length) ? p.botones.slice() : null,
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
      lo_sigo: typeof c.lo_sigo === "boolean" ? c.lo_sigo : existente.lo_sigo,
      estado: c.estado || existente.estado || "",
      botones: c.botones || existente.botones || null,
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
    if(f && f.botones){
      e.botones = f.botones; e.extras = f.extras || []; e.mover = f.mover || null;
      if(f.botones_seguida) e.botones_seguida = f.botones_seguida;
      if(f.botones_no_seguida) e.botones_no_seguida = f.botones_no_seguida;
    }
    sel.abiertas = (sel.abiertas || []).concat([e]);
  } else if(f && f.botones){
    e.botones = f.botones; e.extras = f.extras || []; e.mover = f.mover || null;
    if(f.botones_seguida) e.botones_seguida = f.botones_seguida;
    if(f.botones_no_seguida) e.botones_no_seguida = f.botones_no_seguida;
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
    vt.movs.filaCache[kCache] = csCache;
    var mCache = selLeer("cache", {});
    mCache[kCache] = csCache.slice(0, FILA_CACHE_TOPE);
    selEscribir("cache", mCache);
  }
  return c;
}
function lisVotar(f, p, desde){
  try{ lis.scroll = $("sellistas").scrollTop; }catch(x){ lis.scroll = 0; }
  if(f){
    var minB = lisMinBotones(f.clave);
    if(minB > 0 && Array.isArray(f.botones) && f.botones.length < minB && typeof lisBotonesPorLista === "function"){
      var bsDef = lisBotonesPorLista(f.clave);
      if(bsDef && bsDef.length) f = Object.assign({}, f, {botones: bsDef, extras: []});
    } else if(Array.isArray(f.extras) && f.extras.length){
      f = Object.assign({}, f, {extras: []});
    }
    if(f.clave === "ignorada"){
      f = Object.assign({}, f, {
        botones_seguida: (Array.isArray(f.botones_seguida) && f.botones_seguida.length >= 7) ? f.botones_seguida : lisBotonesIgnorada(true),
        botones_no_seguida: (Array.isArray(f.botones_no_seguida) && f.botones_no_seguida.length >= 5) ? f.botones_no_seguida : lisBotonesIgnorada(false)
      });
    }
  }
  var col = f && f.proceso;
  lis.origen = col ? {col: col, lista: f ? f.clave : "", scroll: lis.unaScroll || lis.scroll,
                      desde: desde === "home" ? "home" : "una"} : null;
  if(!col) return p ? lisCartita(p) : false;
  var carta = function(){ lis.origen = null; return lisEntrar(f); };
  if(col && f && f.botones && f.botones.length) pieGuardar(col, f.clave, f);
  if(p && col) tjInyectarPersona(col, p, f);
  return tinderAbrirCol(col, p && p.id, carta, f ? f.clave : "", f ? (f.titulo || f.clave) : "");
}

// ---------- botones por lista y buscador por cuenta ----------
var LIS_BOTONES_CANDIDATA = [
  {q: "ignorar", tipo: "bajar", texto: "ignore"},
  {q: "maybe", tipo: "maybe", texto: "move to maybe"},
  {q: "queda", tipo: "subir", texto: "move up to interested"},
  {q: "follow_ya", tipo: "follow", texto: "follow"}
];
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
var LIS_BOTONES_INTERESAN = [
  {q: "ignorar", tipo: "no", texto: "ignore"},
  {q: "bajar", tipo: "bajar", texto: "move down to maybe"},
  {q: "igual", tipo: "igual", texto: "keep in interested"},
  {q: "subir", tipo: "subir", texto: "follow"}
];
var LIS_BOTONES_FOLLOW_REQUEST_SENT = [
  {q: "bajar", tipo: "bajar", texto: "ignore"},
  {q: "igual", tipo: "igual", texto: "keep in follow request sent"},
  {q: "cortar", tipo: "no", texto: "cancel request + ignore"},
  {q: "a_activar", tipo: "subir", texto: "move up to A"}
];
var LIS_BOTONES_FOLLOWING = [
  {q: "bajar", tipo: "bajar", texto: "ignore"},
  {q: "cortar", tipo: "no", texto: "unfollow + ignore"},
  {q: "igual", tipo: "igual", texto: "keep in following"},
  {q: "a_activar", tipo: "subir", texto: "move up to A"}
];
var LIS_BOTONES_ACTIVA = [
  {q: "a_activar", tipo: "bajar", texto: "demote to A"},
  {q: "igual", tipo: "igual", texto: "keep in active"},
  {q: "a_limbo_a", tipo: "mover", texto: "limbo a", grupo: "limbo"},
  {q: "a_limbo_b", tipo: "mover", texto: "limbo b", grupo: "limbo"}
];
var LIS_BOTONES_ACTIVAR = [
  {q: "a_limbo", tipo: "bajar", texto: "demote to B"},
  {q: "igual", tipo: "igual", texto: "keep in A"},
  {q: "a_active", tipo: "subir", texto: "promote to active"},
  {q: "a_limbo_a", tipo: "mover", texto: "limbo a", grupo: "limbo"},
  {q: "a_limbo_b", tipo: "mover", texto: "limbo b", grupo: "limbo"}
];
var LIS_BOTONES_LIMBO = [
  {q: "ignorar_unfollow", tipo: "no", texto: "unfollow + ignore"},
  {q: "bajar", tipo: "bajar", texto: "ignore"},
  {q: "a_limbo2", tipo: "bajar", texto: "demote to C"},
  {q: "igual", tipo: "igual", texto: "keep in B"},
  {q: "a_activar", tipo: "subir", texto: "promote to A"},
  {q: "a_limbo_a", tipo: "mover", texto: "limbo a", grupo: "limbo"},
  {q: "a_limbo_b", tipo: "mover", texto: "limbo b", grupo: "limbo"}
];
var LIS_BOTONES_LIMBO2 = [
  {q: "ignorar_unfollow", tipo: "no", texto: "unfollow + ignore"},
  {q: "bajar", tipo: "bajar", texto: "ignore"},
  {q: "igual", tipo: "igual", texto: "keep in C"},
  {q: "a_limbo", tipo: "subir", texto: "promote to B"},
  {q: "a_limbo_a", tipo: "mover", texto: "limbo a", grupo: "limbo"},
  {q: "a_limbo_b", tipo: "mover", texto: "limbo b", grupo: "limbo"}
];
var LIS_BOTONES_NEW = [
  {q: "ignorar_unfollow", tipo: "no", texto: "unfollow + ignore"},
  {q: "bajar", tipo: "bajar", texto: "ignore"},
  {q: "a_limbo", tipo: "bajar", texto: "demote to B"},
  {q: "igual", tipo: "igual", texto: "keep in new"},
  {q: "a_activar", tipo: "subir", texto: "promote to A"},
  {q: "a_limbo_a", tipo: "mover", texto: "limbo a", grupo: "limbo"},
  {q: "a_limbo_b", tipo: "mover", texto: "limbo b", grupo: "limbo"}
];
var LIS_BOTONES_LIMBO_A = [
  {q: "ignorar_unfollow", tipo: "no", texto: "unfollow + ignore"},
  {q: "bajar", tipo: "bajar", texto: "ignore"},
  {q: "a_limbo_b", tipo: "bajar", texto: "move to limbo b"},
  {q: "igual", tipo: "igual", texto: "keep in limbo a"},
  {q: "a_activar", tipo: "subir", texto: "move to A"},
  {q: "a_active", tipo: "subir", texto: "promote to active"}
];
var LIS_BOTONES_LIMBO_B = [
  {q: "ignorar_unfollow", tipo: "no", texto: "unfollow + ignore"},
  {q: "bajar", tipo: "bajar", texto: "ignore"},
  {q: "igual", tipo: "igual", texto: "keep in limbo b"},
  {q: "a_limbo_a", tipo: "subir", texto: "move to limbo a"},
  {q: "a_activar", tipo: "subir", texto: "move to A"},
  {q: "a_active", tipo: "subir", texto: "promote to active"}
];
var LIS_BOTONES_IGNORADA_NO_SEGUIDA = [
  {q: "igual", tipo: "igual", texto: "keep in ignored"},
  {q: "mover_candidata", tipo: "subir", texto: "candidates"},
  {q: "mover_maybe", tipo: "maybe", texto: "maybe"},
  {q: "mover_interesan", tipo: "subir", texto: "interested"},
  {q: "follow_ya", tipo: "follow", texto: "follow"}
];
var LIS_BOTONES_IGNORADA_SEGUIDA = [
  {q: "igual", tipo: "igual", texto: "keep in ignored"},
  {q: "mover_limbo2", tipo: "subir", texto: "C"},
  {q: "mover_limbo", tipo: "subir", texto: "B"},
  {q: "mover_activar", tipo: "subir", texto: "A"},
  {q: "unfollow_ignorar", tipo: "no", texto: "unfollow"},
  {q: "mover_limbo_a", tipo: "mover", texto: "limbo a", grupo: "limbo"},
  {q: "mover_limbo_b", tipo: "mover", texto: "limbo b", grupo: "limbo"}
];
var LIS_BOTONES_IGNORADA = LIS_BOTONES_IGNORADA_NO_SEGUIDA;
function lisBotonesIgnorada(seguida){
  return (seguida ? LIS_BOTONES_IGNORADA_SEGUIDA : LIS_BOTONES_IGNORADA_NO_SEGUIDA).slice();
}
var LIS_PROCESOS_LISTA = {
  candidata: "ig-embudo",
  super: "ig-embudo",
  candidatais: "ig-embudo",
  interesan: "ig-seguir",
  maybe: "ig-maybe",
  new: "ig-maybe",
  limbo: "ig-maybe",
  limbo2: "ig-maybe",
  limbo_a: "ig-arrepentir",
  limbo_b: "ig-arrepentir",
  follow_request_sent: "ig-arrepentir",
  following: "ig-arrepentir",
  activar: "ig-arrepentir",
  following_not_followers: "ig-arrepentir",
  etiquetar_genero: "ig-genero"
};
function lisBotonesPorLista(clave, seguida){
  var base = String(clave || "").split(":")[0];
  if(base === "ignorada" || base === "ignored") return lisBotonesIgnorada(!!seguida);
  if(base === "ignorada_seguida") return lisBotonesIgnorada(true);
  if(base === "activa" || base === "active") return LIS_BOTONES_ACTIVA.slice();
  if(base === "activar") return LIS_BOTONES_ACTIVAR.slice();
  if(base === "limbo") return LIS_BOTONES_LIMBO.slice();
  if(base === "limbo2") return LIS_BOTONES_LIMBO2.slice();
  if(base === "limbo_a") return LIS_BOTONES_LIMBO_A.slice();
  if(base === "limbo_b") return LIS_BOTONES_LIMBO_B.slice();
  if(base === "new") return LIS_BOTONES_NEW.slice();
  if(base === "maybe") return LIS_BOTONES_MAYBE.slice();
  if(base === "interesan") return LIS_BOTONES_INTERESAN.slice();
  if(base === "follow_request_sent") return LIS_BOTONES_FOLLOW_REQUEST_SENT.slice();
  if(base === "following") return LIS_BOTONES_FOLLOWING.slice();
  if(base === "super") return LIS_BOTONES_SUPER.slice();
  if(base === "candidata" || base === "candidatais") return LIS_BOTONES_CANDIDATA.slice();
  return null;
}
function lisCompletarFilaBotones(f, p){
  if(!f) return f;
  var fila = Object.assign({}, f);
  var cl = fila.clave || fila.lista || "";
  if(!fila.proceso && cl && LIS_PROCESOS_LISTA[cl]) fila.proceso = LIS_PROCESOS_LISTA[cl];
  var pi = fila.proceso ? pieTraer(fila.proceso, cl) : null;
  var minB = lisMinBotones(cl);
  var faltaMin = minB > 0 && fila.botones && fila.botones.length < minB;
  if(!fila.botones || !fila.botones.length || faltaMin){
    if(pi && pi.botones && pi.botones.length && !(minB > 0 && pi.botones.length < minB)){
      fila.botones = pi.botones;
      if(!fila.mover) fila.mover = pi.mover || null;
      if(pi.botones_seguida && !fila.botones_seguida) fila.botones_seguida = pi.botones_seguida;
      if(pi.botones_no_seguida && !fila.botones_no_seguida) fila.botones_no_seguida = pi.botones_no_seguida;
    } else {
      fila.botones = lisBotonesPorLista(cl, !!(p && p.lo_sigo)) || LIS_BOTONES_CANDIDATA.slice();
    }
  }
  if(cl === "ignorada"){
    fila.botones_seguida = normalizarBotonesFollow((Array.isArray(fila.botones_seguida) && fila.botones_seguida.length >= 7) ? fila.botones_seguida : lisBotonesIgnorada(true));
    fila.botones_no_seguida = normalizarBotonesFollow((Array.isArray(fila.botones_no_seguida) && fila.botones_no_seguida.length >= 5) ? fila.botones_no_seguida : lisBotonesIgnorada(false));
    if(p && typeof p.lo_sigo === "boolean"){
      fila.botones = p.lo_sigo ? fila.botones_seguida : fila.botones_no_seguida;
    }
  }
  fila.botones = normalizarBotonesFollow(fila.botones);
  fila.extras = [];
  return fila;
}
function lisAbrirHallada(f, p){
  if(!f || !p) return false;
  var fila = lisCompletarFilaBotones(f, p);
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
function filaDeLista(col, lista){
  lista = lista || null;
  var de = sel.filaDe[col] || null;
  if(de && de !== lista) return false;
  var e = (sel.abiertas || []).filter(function(a){ return a.coleccion === col; })[0];
  if(!e) return false;
  if(lista && !de && !e.lista && e.circular === false && tjListaCircular(lista)) return false;
  return tjFilaFiltrada(e, lista).length > 0;
}
function lisEnFila(col, id){
  var e = (sel.abiertas || []).filter(function(a){ return a.coleccion === col; })[0];
  var cands = (e && e.candidatas) || [];
  if(cands.some(function(c){ return String(c.id) === String(id); })) return true;
  return cacheTraer(col, sel.filtro).some(function(c){ return String(c.id) === String(id); });
}

// ---------- modales de accion, masivos y confirmacion ----------
var lisModal = null, lisCmdModal = null;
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
function lisHablar(p){
  var a = p.accion || {};
  return lisEscribir(a.chat || ("sobre @" + p.cuenta + ":"), true);
}
function lisMasivos(f){
  var tira = document.createElement("div"); tira.className = "lismasivos";
  (f.masivo || []).forEach(function(mo){
    var b = document.createElement("button");
    b.type = "button";
    b.className = "lismas lisx-" + (mo.tipo || "mover");
    b.textContent = mo.texto + " a los " + (mo.n || 0);
    b.title = "a toda la lista `" + (f.titulo || f.clave) + "`";
    b.addEventListener("click", function(ev){
      ev.stopPropagation(); ev.preventDefault();
      lisMasivoModal(f, mo);
    });
    tira.appendChild(b);
  });
  return tira;
}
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
function lisFicha(p){ return lisCartita(p); }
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
  return m.abrir({titulo: p.nombre || p.cuenta, cuenta: "@" + p.cuenta, cuerpo: cu, botones: [
    {txt: "dale", clase: "lisdale", accion: function(mm){
      if(a.comando) (ctx.accMandarFn || mandar)(a.comando, "personal", true);
      mm.cerrar();
    }}]});
}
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

// ---------- navegacion de la vista `tinder` ----------
function votItems(){
  var por = {}, out = [], tot = sel.totales || {};
  sel.abiertas.forEach(function(a){ por[a.coleccion] = a; });
  vt.TJ_PROC_ORDEN.forEach(function(col){
    var a = por[col], t = typeof tot[col] === "number" ? tot[col] : (a && typeof a.total_sin_votar === "number" ? a.total_sin_votar : null);
    var n = t !== null ? t : (a ? (a.continua ? filaFaltan(a) : 1) : 0);
    out.push({col: col, nombre: tjProc(col).nombre, n: n, hay: !!a && n > 0 && (!a.continua || filaFaltan(a) > 0)});
  });
  var otras = selPendientes().filter(function(a){ return vt.TJ_PROC_ORDEN.indexOf(a.coleccion) < 0; });
  otras = otras.filter(function(a){ return sel.ignorada[a.coleccion] !== a.abrir_ts; })
    .concat(otras.filter(function(a){ return sel.ignorada[a.coleccion] === a.abrir_ts; }));
  otras.forEach(function(a){
    var n = a.continua ? filaFaltan(a) : 1;
    out.push({col: a.coleccion, nombre: a.titulo || a.coleccion, n: n, hay: n > 0});
  });
  if(votPendiente()) out.push({col: "animaciones", nombre: "animaciones del spinner", n: 1, hay: true});
  return out;
}
function tinderHome(fresco){
  lis.origen = null;
  lis.una = null;
  sel.filtro = null; sel.filtroTitulo = null;
  return lisAbrir(fresco);
}
function votMenuAbrir(){
  if(sel.actual) return false;
  return tinderHome();
}
function selArranca(col){
  return sel.abiertas.some(function(a){ return a.coleccion === col && a.arranque; });
}
function tinderAbrirCol(col, desde, falla, lista, titulo){
  var ok, filtro0 = sel.filtro, titulo0 = sel.filtroTitulo;
  var atras = function(){ sel.filtro = filtro0; sel.filtroTitulo = titulo0; };
  var porque = function(){
    var d0 = lisCacheLeer();
    var f0 = lista ? (((movVista(d0) || {}).listas) || []).filter(function(x){ return x.clave === lista; })[0] : null;
    var cero = !!f0 && !f0.n;
    lis.piso = {clave: lista || null,
                motivo: (selFallo(col) && !cero) ? "error" : (lista && selSinFila(col) ? "sinvia" : "vacia")};
  };
  var quedaAlgo = function(){
    if(!sel.actual) return false;
    if(!lista) return true;
    return sel.actual.coleccion === col && tjFilaFiltrada(sel.actual, lista).length > 0;
  };
  sel.filtro = lista || null;
  sel.filtroTitulo = lista ? (titulo || lista) : null;
  var pedirFila = function(){
    selPedir(col, selArranca(col)).then(function(){
      if(desde && !lisEnFila(col, desde)){ atras(); return falla ? falla() : lisVolver(); }
      if(!selAbrirCol(col) && !quedaAlgo()){ atras(); porque(); (falla || lisVolver)(); }
      else tjIr(desde);
    });
    return true;
  };
  if(!cacheTiene(col, sel.filtro) && (selArranca(col) || !filaDeLista(col, sel.filtro))){
    return pedirFila();
  }
  if(col === "animaciones"){
    ok = votAbrirPendiente();
  } else {
    ok = selAbrirCol(col);
    if(!ok && sel.filtro){
      cacheOlvidar(col, sel.filtro);
      return pedirFila();
    }
  }
  if(!ok && !quedaAlgo()){ atras(); porque(); (falla || lisVolver)(); }
  else if(ok){ lis.piso = null; tjIr(desde); selFresco(col); }
  return ok;
}
function tinderSalir(){
  if(sel.actual && !$("selmodal").classList.contains("pantalla")){
    lis.sub = "listas"; return;
  }
  if(sel.actual && tjPantalla() && sel.actual.continua) tjSubirLocales(sel.actual);
  if(sel.actual) sel.ignorada[sel.actual.coleccion] = sel.actual.abrir_ts;
  sel.actual = null;
  selModoLista(true);
  lis.sub = "listas";
  lis.una = null; sel.filtro = null; sel.filtroTitulo = null;
  lisRefrescoParar();
  capaOcultar("selmodal");
  tjFull();
}

    return {
      LIS_AVISO: LIS_AVISO,
      LIS_LS: LIS_LS,
      limpiarListasSinDms: limpiarListasSinDms,
      limpiarTextoSinDms: limpiarTextoSinDms,
      lis: lis,
      lisAHome: lisAHome,
      lisAbrir: lisAbrir,
      lisAbrirCuenta: lisAbrirCuenta,
      lisAccionModal: lisAccionModal,
      lisAccionar: lisAccionar,
      lisBotonesIgnorada: lisBotonesIgnorada,
      lisBotonesPorLista: lisBotonesPorLista,
      lisCacheGuardar: lisCacheGuardar,
      lisCacheLeer: lisCacheLeer,
      lisCartita: lisCartita,
      lisEnFila: lisEnFila,
      lisEntrar: lisEntrar,
      lisFicha: lisFicha,
      lisFresco: lisFresco,
      lisLinea: lisLinea,
      lisNum: lisNum,
      lisPintar: lisPintar,
      lisPisoTexto: lisPisoTexto,
      lisPoner: lisPoner,
      lisTocar: lisTocar,
      lisUnaPintar: lisUnaPintar,
      lisVolver: lisVolver,
      lisVotables: lisVotables,
      lisVotar: lisVotar,
      resetEstado: function(){ tinderPreTs = {}; tinderPreVuelo = {}; lis.aviso = ""; },
      selArranca: selArranca,
      tinderAbrirCol: tinderAbrirCol,
      tinderHome: tinderHome,
      tinderPrecargarFondo: tinderPrecargarFondo,
      tinderPrecargarLista: tinderPrecargarLista,
      tinderPrecargarListas: tinderPrecargarListas,
      tinderSalir: tinderSalir,
      tjInyectarPersona: tjInyectarPersona,
      votItems: votItems,
      votMenuAbrir: votMenuAbrir
    };
  }

  root.FlosVotadorListas = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
