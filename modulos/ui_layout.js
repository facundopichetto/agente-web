// Molde de modales/overlays, layout mobile/split, settings y orden de widgets, scroll/ancla/viewport, resaltar markdown, menu contextual, copiar, vistas y hamburguesa (Ola 3 modularizacion).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosUiLayout y recibe sus dependencias del shell via crear(ctx).
(function (root) {
  "use strict";

  function crear(ctx) {
    var _ctx = ctx;
    var $ = ctx.$, ANCLA_SS = ctx.ANCLA_SS, AUTO = ctx.AUTO, E = ctx.E, QUIEN_F = ctx.QUIEN_F, TEMAS = ctx.TEMAS, U = ctx.U, VISTAS_TODAS = ctx.VISTAS_TODAS;
    var VISTA_SOLAS = ctx.VISTA_SOLAS, _estadoBase = ctx._estadoBase, alfinal = ctx.alfinal, borradores = ctx.borradores, hist = ctx.hist, lista = ctx.lista, perf = ctx.perf, txt = ctx.txt;
    var vistaAnclas = ctx.vistaAnclas;
    var _hidratarCancelar = ctx._hidratarCancelar, _invalidarDedIdx = ctx._invalidarDedIdx, abajo = ctx.abajo, abrirModal = ctx.abrirModal, abrirTab = ctx.abrirTab, alFinal = ctx.alFinal;
    var alVolver = ctx.alVolver, alternarTema = ctx.alternarTema, anclasSS = ctx.anclasSS, animMenuCerrar = ctx.animMenuCerrar, audModo = ctx.audModo, audPintar = ctx.audPintar;
    var cargarWidgets = ctx.cargarWidgets, cerrarCampana = ctx.cerrarCampana, cerrarDd = ctx.cerrarDd, cerrarModal = ctx.cerrarModal, cerrarNotiPush = ctx.cerrarNotiPush, cerrarTab = ctx.cerrarTab;
    var clavesVista = ctx.clavesVista, conAudios = ctx.conAudios, conImagenes = ctx.conImagenes, conVideos = ctx.conVideos, corto = ctx.corto, cuentasConocidas = ctx.cuentasConocidas;
    var cvSoltar = ctx.cvSoltar, dd = ctx.dd, diaBA = ctx.diaBA, dispActual = ctx.dispActual, docsCargarIndice = ctx.docsCargarIndice, docsCerrarDoc = ctx.docsCerrarDoc;
    var docsPintar = ctx.docsPintar, enviarMensaje = ctx.enviarMensaje, esClon = ctx.esClon, esc = ctx.esc, estadosConocidos = ctx.estadosConocidos, etiquetaDia = ctx.etiquetaDia;
    var fuentesQueVer = ctx.fuentesQueVer, guardarBorrador = ctx.guardarBorrador, guardarCache = ctx.guardarCache, homePintar = ctx.homePintar, mandar = ctx.mandar, mandarGrabacionYa = ctx.mandarGrabacionYa;
    var normTema = ctx.normTema, pad2 = ctx.pad2, pintarWidgets = ctx.pintarWidgets, podAbrirEp = ctx.podAbrirEp, podVistaPintar = ctx.podVistaPintar, ponerCaja = ctx.ponerCaja;
    var publicarTabs = ctx.publicarTabs, radioVista = ctx.radioVista, render = ctx.render, renderYa = ctx.renderYa, seguirAlFinal = ctx.seguirAlFinal, selBoton = ctx.selBoton;
    var selCerrar = ctx.selCerrar, selTxViva = ctx.selTxViva, selloMsg = ctx.selloMsg, sepDias = ctx.sepDias, subioAManoPoner = ctx.subioAManoPoner, subioAManoSoltar = ctx.subioAManoSoltar;
    var tabEditar = ctx.tabEditar, tecladoFisico = ctx.tecladoFisico, temaActivo = ctx.temaActivo, temasPropuestas = ctx.temasPropuestas, ticEsCaja = ctx.ticEsCaja, tinderSalir = ctx.tinderSalir;
    var tjFocoAsegurar = ctx.tjFocoAsegurar, tjFull = ctx.tjFull, tocarMal = ctx.tocarMal, visibleTab = ctx.visibleTab, votCerrar = ctx.votCerrar, votLeer = ctx.votLeer;
    var votacionAbrir = ctx.votacionAbrir, votacionSalir = ctx.votacionSalir, vueloTerminar = ctx.vueloTerminar;

// ---------- molde de modales y overlays (facundo, 2026-09-15, orden 1558) ----------
// "guardá la idea de los modales para reusar": todo modal, votacion u overlay del board pasa por aca.
// - `capaRegistrar({nombre, el, abierta?, cerrar, z?})` lo suma a la pila que usa `esc` (`capaTope`): gana el z-index
//   mas alto y, empatados, el registrado primero. esc = cerrar sin mandar nada (1455).
// - `capaMostrar(id[, fondo])` / `capaOcultar(id[, fondo])` prenden y apagan con `.oculta`, un solo lugar.
// - `moldeBoton({tipo, txt, letra, principal, clase, aria, accion})`: `term` a/b/c, `no`/`queda` glifos sin
//   borde (1556, 1561: sin maybe ni si), `verde`/`rojo` accion con borde. #modal, notimodal y `modalMolde` arman sus botones con esto.
// - `modalMolde({id, z, confirmar, sinServer, alCerrar})` arma uno nuevo con las reglas de facundo de fabrica: abre solo
//   si `confirmar(datos)` (el server, ahora) dice que si (1441), esc y `cerrar` cierran sin mandar, texto hasta
//   --texto-max. receta completa en `docs/componentes-web.md`.
var CAPAS = [], capaSeq = 0;
function capaRegistrar(c){
  CAPAS = CAPAS.filter(function(x){ return x.nombre !== c.nombre; });
  c.orden = capaSeq++;
  CAPAS.push(c);
  return c;
}
function capaAbierta(c){
  if(c.abierta) return !!c.abierta();
  var el = document.getElementById(c.el);
  return !!el && !el.classList.contains("oculta");
}
function capaZ(c){
  var el = c.el && document.getElementById(c.el), z = el ? parseInt(getComputedStyle(el).zIndex, 10) : NaN;
  return isNaN(z) ? (c.z || 0) : z;
}
function capaTope(){
  return CAPAS.filter(capaAbierta).sort(function(a, b){ return capaZ(b) - capaZ(a) || a.orden - b.orden; })[0] || null;
}
// 3056: mostrar u ocultar el votador es el ULTIMO paso de abrir una tarjeta (despues de pintarla y de poner la vista
// `tinder`), asi que la clase de la 2405 {tarjeta} paso 1 se reevalua aca: si no, la primera tarjeta dejaba la barra
function capaMostrar(id, fondo){ $(id).classList.remove("oculta"); if(fondo) $(fondo).classList.remove("oculta"); capaOptico($(id));
  if(id === "selmodal"){ tjFull(); tjFocoAsegurar(); } }   // caso 24: recien visible, el modal toma el foco si nadie a la vista lo tiene
// 1642 (facundo, 2026-09-15 18:55): centro optico solo si sobra lugar. la caja sube al 45% (`.optico`) si deja al
// menos 5% libre arriba y abajo, o sea si mide hasta el 80% del alto; si no, centro real y nunca se corta arriba.
// se recalcula cuando cambia el alto de la caja (otra tarjeta) o de la pantalla
var CAPA_OPTICO_MAX = E.CAPA_OPTICO_MAX, capaRO = window.ResizeObserver ? new ResizeObserver(function(es){
  es.forEach(function(e){ capaOptico(e.target.classList.contains("capa") ? e.target : e.target.parentElement); });
}) : null;
function capaOptico(capa){
  if(!capa || !capa.classList || !capa.classList.contains("capa")) return;
  var caja = capa.firstElementChild;
  if(!caja) return;
  if(capa.classList.contains("pantalla")){ capa.classList.remove("optico"); return; }   // 1874: la caja mide todo el alto
  if(capaRO && !capa.__optico){ capa.__optico = true; capaRO.observe(capa); capaRO.observe(caja); }
  var H = capa.clientHeight, h = caja.getBoundingClientRect().height;
  capa.classList.toggle("optico", H > 0 && h > 0 && h <= H * CAPA_OPTICO_MAX);
}
function capaOcultar(id, fondo){ $(id).classList.add("oculta"); if(fondo) $(fondo).classList.add("oculta");
  if(id === "selmodal") tjFull(); }
// 1657 (facundo, 2026-09-15): `-_-` es maybe y va en la fila de votos; `←` es el back y va en otro contexto
// 1801 (facundo, 2026-09-16): los tres procesos del votador votan con la misma gramatica: flecha roja hacia abajo a
// 1657 / 1801 / 2002 / 2051 / 2182: glifos y svg base definidos en web/modulos/estado.js
var GLIFOS = E.GLIFOS;
var SVG_X = E.SVG_X;
function moldeBoton(o){
  var b = document.createElement("button");
  b.type = "button";
  if(o.tipo === "x"){   // 2002 {back}: la `✕` de la esquina de arriba a la derecha, la tiene todo modal
    var nom = o.aria || "cerrar";
    b.className = "bglifo mesquina b-x";
    b.innerHTML = SVG_X;
    b.setAttribute("aria-label", nom);
    b.title = nom;
  } else if(o.tipo === "term"){
    b.className = "bterm" + (o.principal ? " principal" : "");
    b.innerHTML = (o.letra ? '<span class="let">' + esc(o.letra) + ")</span>" : "") + esc(o.txt || "");
  } else if(GLIFOS[o.tipo]){
    b.className = "bglifo b-" + o.tipo;
    b.textContent = o.txt || GLIFOS[o.tipo][0];
    b.setAttribute("aria-label", o.aria || GLIFOS[o.tipo][1]);
    b.title = o.aria || GLIFOS[o.tipo][1];
  } else if(o.tipo === "caja"){
    // 1922 {vistatinder}: caja tocable de una fila (el `home` del votador, el `home` del podcast): borde fino,
    // texto a la izquierda y 44 px de alto. lo que no es tocable no parece tocable, y esta lo parece (1808)
    b.className = "bcaja";
    if(o.txt) b.textContent = o.txt;
  } else {
    b.className = "bverde llena" + (o.tipo === "rojo" ? " rojo" : "");
    b.textContent = o.txt || "";
  }
  if(o.clase) String(o.clase).split(/\s+/).forEach(function(k){ if(k) b.classList.add(k); });
  if(o.accion) b.addEventListener("click", o.accion);
  return b;
}
// un checkbox de una fila (2086 {notificaciones}, correccion de facundo de las 11:21 pm: "que sea un CHECKBOX, un
// solo control marcable/desmarcable, reusando el molde de los que ya existen"). mismo tamaño de caja y mismo verde
// que los de la seleccion (`#sellista .selitem input`, 18 px, `accent-color`), y la fila entera centrada vertical:
// 2080 dice que ninguna fila mezcla texto con un icono en `baseline`. devuelve el `<label>` armado.
function moldeCheck(o){
  var l = document.createElement("label"), i = document.createElement("input"), t = document.createElement("span");
  l.className = "mchk" + (o.clase ? " " + o.clase : "");
  i.type = "checkbox";
  i.checked = !!o.valor;
  if(o.nombre) i.setAttribute("data-chk", o.nombre);
  if(o.aria) i.setAttribute("aria-label", o.aria);
  t.className = "mchktxt";
  t.textContent = o.txt || "";
  l.appendChild(i); l.appendChild(t);
  if(o.accion) i.addEventListener("change", function(){ o.accion(i.checked, i, l); });
  return l;
}
// interruptor de N posiciones (1659): se pinta como HTML (los widgets se arman en string, no en DOM) y el click lo
// atiende un solo listener delegado contra `MOLDE_SW`. `nombre` es la clave del registro; `accion(valor)` corre solo
// si la posicion tocada no es la que ya estaba puesta.
var MOLDE_SW = {};
function moldeSwitchReg(nombre, accion){ MOLDE_SW[nombre] = accion; }
function moldeSwitch(o){
  return '<div class="msw" role="group"' + (o.aria ? ' aria-label="' + esc(o.aria) + '"' : "") + ">" +
    (o.opciones || []).map(function(x){
      var v = x.valor === undefined ? x : x.valor, txt = x.txt === undefined ? v : x.txt;
      var puesto = String(v) === String(o.valor);
      return '<button class="mswb' + (puesto ? " puesto" : "") + '" type="button" data-sw="' + esc(o.nombre) +
        '" data-swv="' + esc(v) + '"' + (x.title ? ' title="' + esc(x.title) + '"' : "") +
        ' aria-pressed="' + (puesto ? "true" : "false") + '">' + esc(txt) + "</button>";
    }).join("") + "</div>";
}
var moldeSeq = 0;
function modalMolde(o){
  o = o || {};
  var id = o.id || ("molde" + (++moldeSeq)), capa = document.getElementById(id);
  if(!capa){
    capa = document.createElement("div");
    capa.id = id; capa.className = "capa oculta";
    capa.setAttribute("role", "dialog"); capa.setAttribute("aria-modal", "true");
    capa.style.zIndex = String(o.z || 42);   // arriba de selmodal (41), abajo del visor (60)
    capa.innerHTML = '<div class="mcaja mmolde"><div class="mhead"><span class="mtitulo"></span><span class="mcuenta"></span>' +
      '<button class="mx2 bglifo mesquina b-x" type="button" aria-label="cerrar" title="cerrar">' + SVG_X + '</button></div>' +
      '<div class="mcuerpo2"></div><div class="mfila mbotones"></div>' +
      '<div class="mpie"><span class="mestado" aria-live="polite"></span><button class="mcerrar" type="button">cerrar</button></div></div>';
    document.body.appendChild(capa);
  }
  var q = function(s){ return capa.querySelector(s); };
  var m = {id: id, el: capa, abierto: false, datos: null};
  m.estado = function(t){ q(".mestado").textContent = t || ""; };
  m.pintar = function(d){
    d = d || {};
    m.datos = d;
    q(".mtitulo").textContent = d.titulo || "";
    q(".mcuenta").textContent = d.cuenta || "";
    var cu = q(".mcuerpo2");
    cu.textContent = "";
    if(d.cuerpo && d.cuerpo.nodeType) cu.appendChild(d.cuerpo);
    else if(d.html) cu.innerHTML = d.html;
    else cu.textContent = d.texto || "";
    var bs = q(".mbotones");
    bs.textContent = "";
    (d.botones || []).forEach(function(x, i){
      bs.appendChild(moldeBoton(Object.assign({}, x, {letra: x.tipo === "term" ? (x.letra || _ctx.LETRAS[i]) : "",
                                                      accion: x.accion && function(ev){ x.accion(m, ev); }})));
    });
    m.estado("");
  };
  m.abrir = function(d){
    if(!o.confirmar && !o.sinServer) return Promise.resolve(false);   // 1441: sin confirmacion del server no se abre
    var pedir = o.confirmar ? Promise.resolve().then(function(){ return o.confirmar(d); }) : Promise.resolve(true);
    return pedir.then(function(si){
      if(!si) return false;
      m.pintar(d);
      capaMostrar(id);
      m.abierto = true;
      return true;
    }).catch(function(){ return false; });
  };
  m.cerrar = function(porEsc){
    if(!m.abierto) return false;
    m.abierto = false;
    capaOcultar(id);
    if(o.alCerrar) o.alCerrar(!!porEsc, m);
    return true;
  };
  q(".mcerrar").addEventListener("click", function(){ m.cerrar(false); });
  // 2002 {back}: en un modal cualquiera la `✕` es cerrar y no hacer nada (lo mismo que `esc`)
  q(".mx2").addEventListener("click", function(){ m.cerrar(false); });
  capaRegistrar({nombre: id, el: id, abierta: function(){ return m.abierto; }, cerrar: function(){ m.cerrar(true); }});
  return m;
}

// ---------- vista mobile: una vista a la vez (facundo, 2026-09-11) ----------
// el mismo media query que el css: angosta (celu) O mas alta que ancha (ventana vertical en la
// compu, celu de pie). todo el js decide el layout por aca, nunca leyendo `innerWidth` suelto.
var MQ_MOBILE = E.MQ_MOBILE;
var mqMobile = null;
function esVistaMobile(){
  if(mqMobile) return !!mqMobile.matches;
  return window.innerWidth < 900 || window.innerHeight >= window.innerWidth;   // navegador viejo
}

// ---------- separador arrastrable entre chat y widgets (facundo, 2026-09-11) ----------
// solo en escritorio: en la vista mobile las vistas van de a una y el separador ni se pinta.
function anchoDesktop(){ return !esVistaMobile(); }
function splitPct(){ return ctx.split && typeof ctx.split.pct === "number" ? ctx.split.pct : null; }
function splitLimpio(){ return ctx.split ? {pct: Math.round(ctx.split.pct * 100) / 100, ts: +ctx.split.ts || 0} : null; }
// el pct que pidieron, recortado para que ningun panel baje de SPLIT_MIN px
function limitarPct(pct){
  if(typeof pct !== "number" || !isFinite(pct)) return null;
  // el pct es sobre el ancho de #cuerpo (el separador va adentro), asi que el minimo de la
  // derecha se mide descontandolo: si no, el bloque de widgets quedaba unos pixeles corto.
  var cuerpo = $("cuerpo"), sep = $("sep");
  var w = cuerpo ? cuerpo.clientWidth : 0, ancho = sep ? sep.offsetWidth : 0;
  if(w - ancho > ctx.SPLIT_MIN * 2){
    var min = ctx.SPLIT_MIN / w * 100, max = (w - ancho - ctx.SPLIT_MIN) / w * 100;
    pct = Math.min(Math.max(pct, min), max);
  }
  return Math.min(Math.max(pct, 5), 95);
}
// pinta el ancho elegido. con un tercer panel (una pestaña al lado de los widgets) el separador
// queda entre el chat y todo el bloque de la derecha: los widgets son los que se estiran.
function aplicarSplit(){
  var chat = $("panel-chat"), w = $("panel-widgets"), pct = splitPct();
  if(!chat || !w) return;
  if(pct === null || !anchoDesktop()){
    chat.style.flex = ""; w.style.flex = "";
    document.body.classList.remove("split");
    return;
  }
  document.body.classList.add("split");
  chat.style.flex = "0 0 " + pct.toFixed(2) + "%";
  w.style.flex = "1 1 auto";
}
// cambio local: `soloVer` = estoy arrastrando (pinta pero no escribe), `ya` = publicar sin esperar
function guardarSplit(pct, ya, soloVer){
  pct = limitarPct(pct);
  if(pct === null) return;
  ctx.split = {pct: pct, ts: Math.max(Date.now(), (+(ctx.split || {}).ts || 0) + 1)};
  aplicarSplit();
  if(soloVer) return;
  guardarCache();
  publicarTabs(ya);
}
// llego el ancho del buzon (o del cache): gana el `ts` mas nuevo
function recibirSplit(rem){
  if(!rem || typeof rem.pct !== "number") return false;
  if((+rem.ts || 0) <= (+(ctx.split || {}).ts || 0)) return false;
  ctx.split = {pct: rem.pct, ts: +rem.ts || 0};
  aplicarSplit();
  guardarCache();
  return true;
}

// ---------- settings de cada widget (facundo, 2026-09-12) ----------
// cada caja de la derecha tiene un header con `[↻]` (volver a bajar widgets.json) y `[⚙]`, que abre el
// modal de siempre con 2 o 3 settings: plegado por default, cuantas filas se ven, y una propia del
// widget. viajan en `tabs.json` como los borradores y el split, **resueltas una por una por su `ts`**
// (cambiar el filtro de tickets en la compu no pisa el plegado que dejaste en el celu) y localStorage
// queda de cache offline.
var wsets = _estadoBase.wsets;                   // {clave: {valores..., ts}}
var WSETS_DEBOUNCE = E.WSETS_DEBOUNCE;
var WSETS = E.WSETS;
var WIDGETS_FUERA = E.WIDGETS_FUERA;
function widgetFuera(c){ return E.widgetFuera(c); }
var WIDGETS_ALIAS = E.WIDGETS_ALIAS;
function claveW(c){ return E.claveW(c); }
var WSETS_COMUNES = E.WSETS_COMUNES;
// la lista entera de un widget: las dos comunes primero, despues la suya
function setsDe(clave){
  return WSETS_COMUNES.concat(WSETS[clave] || []).map(function(s){
    var o = {}; for(var k in s) o[k] = s[k];
    if(s.k === "cuentas") o.ops = ["todas"].concat(cuentasConocidas());
    if(s.k === "estado" && ticEsCaja(clave)) o.ops = ["abiertos", "todos"].concat(estadosConocidos(clave));
    if(s.k === "tema" && clave === "propuestas") o.ops = ["todos"].concat(temasPropuestas());
    if(s.k === "fuentes" && clave === "que_ver") o.ops = ["todas"].concat(fuentesQueVer());
    return o;
  });
}
function defDe(clave, k){
  var ls = setsDe(clave);
  for(var i = 0; i < ls.length; i++) if(ls[i].k === k) return ls[i].def;
  return null;
}
// el valor de una setting: lo guardado, y si no el default
function wset(clave, k){
  var w = wsets[clave] || {};
  return (w[k] === undefined || w[k] === null) ? defDe(clave, k) : w[k];
}
function guardarWset(clave, k, v){
  var w = wsets[clave] || (wsets[clave] = {});
  w[k] = v;
  w.ts = Math.max(Date.now(), (+w.ts || 0) + 1);
  guardarCache();
  publicarTabs(false, WSETS_DEBOUNCE);
  repintarWidgets();
}
// repinta si el dom de los widgets ya existe (el cache se aplica antes de que se arme)
function repintarWidgets(){ if(typeof _ctx.widgetsEl !== "undefined" && _ctx.widgetsEl) pintarWidgets(null); }
function wsetsLimpias(){
  var o = {};
  Object.keys(wsets).forEach(function(c){
    if(widgetFuera(c)) return;
    var w = wsets[c], n = {};
    Object.keys(w).forEach(function(k){ if(k !== "ts" && w[k] !== undefined) n[k] = w[k]; });
    if(Object.keys(n).length){ n.ts = +w.ts || 0; o[c] = n; }
  });
  return o;
}
// llego el paquete del buzon (o del cache): gana el `ts` de CADA widget, no el del layout
function recibirWsets(rem){
  if(!rem || typeof rem !== "object") return false;
  var cambio = false;
  Object.keys(rem).forEach(function(cv){
    var c = claveW(cv);
    if(widgetFuera(c)){ if(wsets[c]){ delete wsets[c]; cambio = true; } return; }
    var r = rem[cv] || {}, mio = wsets[c] || {};
    if((+r.ts || 0) <= (+mio.ts || 0)) return;
    wsets[c] = r; cambio = true;
  });
  if(cambio){ guardarCache(); repintarWidgets(); }
  return cambio;
}

// ---------- orden de los widgets, arrastrables (facundo, 2026-09-12) ----------
// cada caja se arrastra por su header y el orden viaja en `tabs.json` como `orden_widgets`
// (`{ids, ts}`, gana el `ts` mas nuevo, igual que el split), asi el celu y la compu ven las cajas
// en el mismo orden. un widget nuevo que no este en la lista va al final, nunca se pierde.
// las pestañas del chat NO se arrastran (regla del 2026-09-12: el chat es un panel unico).
var ordenW = _estadoBase.ordenW;
var clavesW = _estadoBase.clavesW;                 // las claves del ultimo repintado, ya ordenadas (incluye las ocultas)
function ordenLimpio(){
  var ids = ordenW.ids.filter(function(c){ return !widgetFuera(c); });
  return ids.length ? {ids: ids, ts: +ordenW.ts || 0} : null;
}
function guardarOrden(ids, ya){
  ordenW = {ids: ids.slice(), ts: Math.max(Date.now(), (+ordenW.ts || 0) + 1)};
  guardarCache();
  publicarTabs(ya, WSETS_DEBOUNCE);
  repintarWidgets();
}
// llego el orden del buzon (o del cache): gana el `ts` mas nuevo. una lista pelada (formato viejo)
// se acepta con el `ts` mas bajo posible.
function recibirOrden(rem){
  if(!rem) return false;
  if(Array.isArray(rem)) rem = {ids: rem, ts: 1};
  if(!Array.isArray(rem.ids)) return false;
  if((+rem.ts || 0) <= (+ordenW.ts || 0)) return false;
  var ids = [];
  rem.ids.forEach(function(cv){
    var c = typeof cv === "string" ? claveW(cv) : cv;   // 2175: `usage` guardado = `gasto`
    if(typeof c === "string" && c && !widgetFuera(c) && ids.indexOf(c) < 0) ids.push(c);
  });
  ordenW = {ids: ids, ts: +rem.ts || 0};
  guardarCache(); repintarWidgets();
  return true;
}
// el orden de ahora: primero lo guardado (lo que siga existiendo), despues las cajas nuevas en su
// orden de fabrica
function ordenarClaves(claves){
  var res = [];
  ordenW.ids.forEach(function(c){ if(claves.indexOf(c) >= 0 && res.indexOf(c) < 0) res.push(c); });
  claves.forEach(function(c){ if(res.indexOf(c) < 0) res.push(c); });
  return res;
}
function ocultoW(clave){ return !!wset(clave, "oculto"); }
// `subir` / `bajar` del modal: la alternativa sin arrastrar. salta las cajas ocultas, si no mover
// una vez no cambiaria nada.
function moverWidget(clave, delta){
  var ids = ordenarClaves(clavesW.slice());
  var i = ids.indexOf(clave);
  if(i < 0) return false;
  var j = i + delta;
  while(j >= 0 && j < ids.length && ocultoW(ids[j])) j += delta;
  if(j < 0 || j >= ids.length) return false;
  ids.splice(i, 1);
  ids.splice(j, 0, clave);
  guardarOrden(ids, true);
  return true;
}
// el orden que quedo en el dom despues de arrastrar: las ocultas se quedan donde estaban
function mezclarOcultas(vis){
  var prev = ordenarClaves(clavesW.slice()), q = vis.slice(), res = [];
  prev.forEach(function(c){
    if(ocultoW(c) || vis.indexOf(c) < 0){ res.push(c); return; }
    if(q.length) res.push(q.shift());
  });
  q.forEach(function(c){ res.push(c); });
  return res.filter(function(c, i, a){ return a.indexOf(c) === i; });
}

// ---------- borrador del input, continuable en cualquier dispositivo (facundo, 2026-09-11) ----------
// lo que facundo escribe en la caja es un borrador **por pestaña**: se guarda mientras tipea, viaja en
// `tabs.json` y vuelve a aparecer con el cursor al final cuando abre la web en el celu o recarga la
// compu. al mandar el mensaje, el borrador de esa pestaña se borra en todos lados (tumba con `ts`: un
// `{texto: "", ts}` que le gana al borrador viejo del otro dispositivo).
function borradorDe(tema){ var b = borradores[tema]; return (b && b.texto) || ""; }
// lo que sale al buzon: sin las tumbas viejas y con los textos gigantes cortados
function borradoresLimpios(){
  var out = {}, ahora = Date.now();
  Object.keys(borradores).forEach(function(t){
    var b = borradores[t];
    if(!b || typeof b.texto !== "string") return;
    if(!b.texto && ahora - (+b.ts || 0) > ctx.BORRA_VIDA) return;          // tumba vieja: ya no hace falta
    out[t] = {texto: b.texto.slice(0, ctx.BORRA_TOPE), ts: +b.ts || 0};
  });
  return out;
}
// llegaron los borradores del buzon (o del cache): se mezclan uno por uno, gana el `ts` mas nuevo.
// esto corre **siempre**, gane el layout remoto o el mio: si no, publicar mis pestañas borraria lo que
// el otro dispositivo esta escribiendo.
function recibirBorradores(rem){
  var cambio = false;
  Object.keys(rem || {}).forEach(function(t){
    var tk = t === AUTO ? AUTO : normTema(t);
    var r = rem[t];
    if(!tk || !r || typeof r.texto !== "string") return;
    if((+r.ts || 0) > (+(borradores[tk] || {}).ts || 0)){
      borradores[tk] = {texto: r.texto.slice(0, ctx.BORRA_TOPE), ts: +r.ts || 0};
      cambio = true;
    }
  });
  if(cambio){ guardarCache(); refrescarCaja(); }
  return cambio;
}
// en pantalla tactil (celu, tablet) enter hace salto de linea y manda solo el boton: facundo escribe
// parrafos y terminaba mandando sin querer (2026-09-11). en desktop sigue enter = mandar.
// se decide SOLO por hardware: nunca por ancho de ventana, aspect ratio ni vista (facundo,
// 2026-09-12: en la compu con la ventana angosta enter dejaba de mandar). el ancho no dice nada
// del teclado que tenes enchufado.
function esTactil(){
  try{
    if(window.matchMedia){
      var fino = window.matchMedia("(pointer: fine)");
      var grueso = window.matchMedia("(pointer: coarse)");
      // si el navegador entiende la media query, manda ella y nada mas
      if(grueso.matches) return true;
      if(fino.matches) return false;
    }
  }catch(x){}
  // respaldo para navegadores sin `pointer`: el hardware tactil
  return (navigator.maxTouchPoints || 0) > 0;
}

// el teclado del celu tapa el input: usamos el alto real del viewport visible (caso 19: referencia `vvBase`
// por ancho para detectar teclado virtual incluso en android `resizes-content`, mas `innerHeight - alto`).
var vv = window.visualViewport;
var vvStub = null;                       // solo para `recetas/prueba_web_tabs` (visualViewport no se falsea)
function vvActual(){ return vvStub || vv; }
var TECLADO_MIN = E.TECLADO_MIN;                   // px: menos que esto no es un teclado (barra de url, rebote del scroll)
var vvBase = {w: 0, h: 0};
function tecladoArriba(alto){
  var v = vvActual(), w = Math.round((v && v.width) || window.innerWidth || 0);
  if(w !== vvBase.w) vvBase = {w: w, h: alto};
  else if(alto > vvBase.h) vvBase.h = alto;
  return (vvBase.h - alto > TECLADO_MIN) || (window.innerHeight - alto > TECLADO_MIN);
}

// ---------- teclado fisico: quien decide si enter manda (2150 {enter} + fix teclado fisico ipad) ----------
// - desktop (`pointer: fine` + `hover: hover`): enter manda, shift+enter nueva linea.
// - pantalla tactil (`pointer: coarse`):
//   1) si hay teclado virtual abierto en pantalla (`tecladoVirtualAbierto()`, viewport achicado > 120 px),
//      enter NUNCA manda (y apaga cualquier pista en memoria de teclado fisico en ipad).
//   2) en iPadOS WebKit (`WebPageIOS.mm`), el puntero primario es SIEMPRE `coarse`/`hover: none` incluso con
//      Magic Keyboard conectado; el trackpad/mouse real se reporta en vivo en `(any-pointer: fine)` +
//      `(any-hover: hover)` (`WKMouseDeviceObserver`, sin falsos positivos con Apple Pencil ni en iPhone, y se
//      apaga en el acto al desacoplar el teclado).
//   3) en iPad (`dispActual() === "ipad"`) con teclado fisico SIN trackpad (Smart Keyboard Folio / Bluetooth),
//      una tecla imposible en cualquier teclado virtual de iPadOS (flechas, Escape, Home/End/PageUp/PageDown,
//      Meta/Control/Alt, F1-F12 o combos con Meta/Ctrl/Alt — nunca `Tab` ni `Shift`, que existen en pantalla)
//      habilita enter SOLO en memoria (NUNCA `localStorage`) y se apaga al instante si sube el teclado virtual.
//   4) en iPhone / Android y en iPad con teclado virtual (acoplado o flotante), enter sigue haciendo nueva linea.
// - navegador sin puntero (`pointer: none`: chrome headless desktop, kioscos, tv): manda `!esTactil()`.
var TECLAS_FISICAS_IPAD = {
  Escape: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1,
  PageUp: 1, PageDown: 1, Home: 1, End: 1,
  Meta: 1, Control: 1, Alt: 1,
  F1: 1, F2: 1, F3: 1, F4: 1, F5: 1, F6: 1, F7: 1, F8: 1, F9: 1, F10: 1, F11: 1, F12: 1
};
var tecladoFisicoIpad = false;           // solo en memoria (NUNCA localStorage), solo ipad sin trackpad
function tecladoVirtualAbierto(){
  try{
    var v = vvActual();
    if(v && typeof v.height === "number" && v.height > 0){
      // en iPadOS WebKit el teclado virtual achica `visualViewport.height` y nunca `window.innerHeight`;
      // en iPad medimos esa resta para no confundir achicar una ventana en Stage Manager con un teclado virtual.
      if(dispActual() === "ipad") return ((window.innerHeight || 0) - v.height) > TECLADO_MIN;
      if(tecladoArriba(v.height)) return true;
      return ((window.innerHeight || 0) - v.height) > TECLADO_MIN;
    }
    if(document.body && document.body.classList.contains("teclado")) return true;
  }catch(x){}
  return false;
}
function registrarTeclaFisicaIpad(e){
  if(!e || dispActual() !== "ipad") return false;
  if(tecladoVirtualAbierto()){ tecladoFisicoIpad = false; return false; }
  try{
    if(window.matchMedia && window.matchMedia("(any-pointer: fine)").matches
       && window.matchMedia("(any-hover: hover)").matches) return false;
  }catch(x){}
  var k = String(e.key || "");
  if(TECLAS_FISICAS_IPAD[k] !== 1 && !((e.metaKey || e.ctrlKey || e.altKey) && k.length === 1)) return false;
  if(!tecladoFisicoIpad){
    tecladoFisicoIpad = true;
    tecladoHint();
  }
  return true;
}
// el teclado de ios muestra `intro` o `enviar` segun lo que enter vaya a hacer de verdad. solo en pantalla
// tactil: en la compu no hay teclado en pantalla y el atributo queda como viene del html (`enter`).
function tecladoHint(){
  try{
    var t = document.getElementById("txt");
    if(t && esTactil()){
      var h = tecladoFisico() ? "send" : "enter";
      if(t.getAttribute("enterkeyhint") !== h) t.setAttribute("enterkeyhint", h);
    }
  }catch(x){}
}
// pwa: agregada a la pantalla de inicio, ios corre la pagina SIN la barra de safari (y sin su
// barra de accesorios). `navigator.standalone` es lo que dice ios; `display-mode: standalone` es
// lo que dicen android y desktop. queda como clase en el body para el css y para las pruebas.
function esStandalone(){
  try{
    if(navigator.standalone === true) return true;
    if(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) return true;
  }catch(x){}
  return false;
}
function marcarStandalone(){ document.body.classList.toggle("standalone", esStandalone()); }

var TOPE_LINEAS = 6;   // la caja crece con los parrafos hasta 6 lineas y ahi scrollea
function ajustarCaja(){
  txt.style.height = "auto";   // el min-height del css deja una linea
  var linea = parseFloat(getComputedStyle(txt).lineHeight) || 18;
  var pad = txt.offsetHeight - txt.clientHeight + 10;   // bordes + padding vertical
  var tope = Math.min(linea * TOPE_LINEAS + pad, (vv ? vv.height : window.innerHeight) * 0.28);
  txt.style.height = Math.min(txt.scrollHeight, tope) + "px";
  txt.style.overflowY = txt.scrollHeight > tope ? "auto" : "hidden";
}
// el borrador de esta pestaña cambio en otro dispositivo: se refleja en la caja, salvo que facundo
// este escribiendo aca mismo en este momento
function refrescarCaja(){
  if(ctx.temaCaja === null || typeof txt === "undefined" || !txt) return;
  var t = borradorDe(ctx.temaCaja);
  if(t === txt.value) return;
  ponerCaja(t);
}
// cambio de pestaña: lo que hay en la caja queda como borrador de la que
// se deja y la nueva trae el suyo. mientras se esta mandando un mensaje no se guarda nada: ese texto
// ya salio.
function cajaDeTema(tema, forzar){
  if(!tema) return;
  if(tema === ctx.temaCaja && !forzar) return;
  if(ctx.temaCaja !== null && ctx.temaCaja !== tema && !ctx.enviando) guardarBorrador(ctx.temaCaja, txt.value, true);
  ctx.temaCaja = tema;
  ponerCaja(borradorDe(tema));
}
// ---------- donde quedaste leyendo cada pestaña (facundo, 2026-09-11) ----------
// lo mismo que los borradores pero para el scroll: `{tema: {ancla, abajo, ts}}`. `abajo: true` es el
// caso normal (estabas al final) y no necesita ancla; si estabas mirando mas arriba, `ancla` es el id
// del comentario que quedo pegado al borde de arriba.
function vistasLimpias(){
  var out = {}, ahora = Date.now();
  Object.keys(ctx.vistas).forEach(function(t){
    var v = ctx.vistas[t];
    if(!v) return;
    if(ahora - (+v.ts || 0) > ctx.VISTA_VIDA) return;
    out[t] = {ancla: v.ancla || null, abajo: !!v.abajo, ts: +v.ts || 0};
  });
  return out;
}
// que mensaje esta arriba de todo en el chat (el ancla que se guarda)
function anclaDe(){
  if(!hist || !lista) return null;
  var ns = lista.querySelectorAll(".msg[data-id]");
  for(var i = 0; i < ns.length; i++)
    if(ns[i].offsetTop + ns[i].offsetHeight > hist.scrollTop) return ns[i].dataset.id;
  return null;
}
function cargado(id){
  return !!document.querySelector('.msg[data-id="' + String(id).replace(/"/g, "") + '"]');
}
function alFondo(){
  return !hist || hist.scrollHeight - hist.scrollTop - hist.clientHeight < 80;
}
// anota donde quedo la vista de la pestaña activa. `ya` publica sin esperar el debounce.
function guardarVista(ya){
  if(aplicandoVista) return;
  var cambio = false;
  var tema = temaActivo();
  if(tema){
    // 1805: una sola medicion (la misma que usa el ancla dura) y de ahi salen `abajo`, `ancla` y `delta`
    var med = anclaMedir() || {abajo: alFondo(), id: null, delta: 0};
    var abajo = !!med.abajo, ancla = abajo ? null : (med.id || null), v = ctx.vistas[tema] || {};
    anclaUlt = med;
    anclaGuardarSS(tema, med);
    // este dispositivo trae menos historial que el otro: el ancla del celu todavia no esta cargada.
    // no se pisa con un "estoy al final" que en realidad es "no lo encontre" (perderia el lugar).
    if(!(!!v.abajo === abajo && (v.ancla || null) === ancla) && !(abajo && v.ancla && !cargado(v.ancla))){
      ctx.vistas[tema] = {ancla: ancla, abajo: abajo, delta: +med.delta || 0, ts: Math.max(Date.now(), (+v.ts || 0) + 1)};
      cambio = true;
    } else if(ctx.vistas[tema]) ctx.vistas[tema].delta = +med.delta || 0;   // misma linea, otro desplazamiento
  }
  if(!cambio) return;
  guardarCache();
  publicarTabs(ya, ctx.VISTA_DEBOUNCE);
}
var aplicandoVista = false;
// 1770 (facundo, 2026-09-16: "la ventana actualiza y se va para arriba"): la posicion EXACTA de este
// dispositivo, aparte de la vista por ancla que viaja al buzon. se guarda al recargar por version nueva
// y al irse (`pagehide`), con el desvio en px respecto del ancla; al volver, si el ancla es la misma,
// el chat queda en el pixel donde estaba y no "cerca". vive en `localStorage` (`agente_scroll`), vale
// `POS_VIDA` y solo para este dispositivo (los altos de la mac y el celu no coinciden).
var POS_VIDA = 600000, posLocal = null;
function guardarPosicion(){
  var tema = temaActivo();
  if(!tema || !hist || !lista) return null;
  // 1813: la misma medicion que el ancla dura (`anclaDe` devuelve el mensaje que CRUZA el borde, uno mas
  // arriba: con los dos mezclados el reload restauraba el mensaje de antes)
  var med = anclaMedir();
  var abajo = med ? !!med.abajo : alFondo(), ancla = abajo ? null : ((med && med.id) || anclaDe()), desvio = 0;
  if(ancla){
    var n = lista.querySelector('.msg[data-id="' + String(ancla).replace(/"/g, "") + '"]');
    desvio = n ? hist.scrollTop - n.offsetTop : 0;
  }
  posLocal = {tema: tema, ancla: ancla, abajo: abajo, desvio: desvio, ts: Date.now()};
  anclaGuardarSS(tema, anclaMedir());       // 1805: y el ancla de esta ventana, con su delta
  try{ localStorage.setItem("agente_scroll", JSON.stringify(posLocal)); }catch(x){}
  return posLocal;
}
function leerPosicion(){
  var p = null;
  try{ p = JSON.parse(localStorage.getItem("agente_scroll") || "null"); }catch(x){ p = null; }
  if(!p || !p.tema || Date.now() - (+p.ts || 0) > POS_VIDA) return null;
  return p;
}
// deja el chat donde lo dejaste (en este o en el otro dispositivo). si el ancla ya no esta cargada
// -la otra punta tenia mas historial- se queda al final, que es lo de siempre.
function aplicarVista(){
  var tema = temaActivo();
  if(!tema || !hist || !lista) return false;
  var v = ctx.vistas[tema];
  if(!v || v.abajo || !v.ancla) return false;
  // 1805: el `delta` (los px que le sobran arriba a esa linea) sale de la vista o del ancla de esta
  // ventana (`sessionStorage`, que sobrevive al reload). con delta se restaura al pixel.
  var ss = anclaSS(tema), delta = null;
  if(v.delta != null) delta = +v.delta || 0;
  else if(ss && !ss.abajo && String(ss.id) === String(v.ancla)) delta = +ss.delta || 0;
  if(delta != null) return anclaPoner({abajo: false, id: v.ancla, delta: delta});
  // sin delta la vista vino del otro dispositivo (sus altos no son los de aca): el ancla pegada arriba,
  // con el pixel exacto local si es la misma, que es lo de siempre
  var n = lista.querySelector('.msg[data-id="' + String(v.ancla).replace(/"/g, "") + '"]');
  if(!n) return false;
  var desvio = (posLocal && posLocal.tema === tema && String(posLocal.ancla) === String(v.ancla)) ? (+posLocal.desvio || 0) : 0;
  aplicandoVista = true;
  try{ hist.scrollTop = Math.max(0, n.offsetTop + desvio); }finally{ aplicandoVista = false; }
  anclaUlt = anclaMedir();
  return true;
}
// llegaron las vistas del buzon (o del cache): gana el `ts` mas nuevo de cada tema
function recibirVistas(rem){
  var cambio = false;
  Object.keys(rem || {}).forEach(function(t){
    var tk = t === AUTO ? AUTO : normTema(t);
    var r = rem[t];
    if(!tk || !r || typeof r !== "object") return;
    if((+r.ts || 0) > (+(ctx.vistas[tk] || {}).ts || 0)){
      ctx.vistas[tk] = {ancla: r.ancla || null, abajo: !!r.abajo, ts: +r.ts || 0};
      cambio = true;
    }
  });
  // 1650 {historial}: la vista que llega del otro dispositivo se guarda SIEMPRE, pero con el historial
  // subido a mano NO se aplica: mover el scroll de una ventana donde facundo esta leyendo arriba lo mandaba
  // a una posicion vieja (o a la del celu). vuelve a aplicarse sola en cuanto vuelve al fondo o cambia de pestaña.
  if(cambio){ guardarCache(); if(!ctx.subioAMano) aplicarVista(); }
  return cambio;
}

// ---------- 1805: la primera linea visible no se mueve (facundo, 2026-09-16, ipad y celu) ----------
// "si cualquier cosa pasa con el chat, seguir viendo la primera linea que estaba viendo arriba de todo.
// hago resize? la primera linea no cambia (excepto de tamano), el resto si. giro el celu? lo mismo, no
// deberia cambiar la primera linea, al volver tampoco".
// el ancla no es un `scrollTop` en px (eso se rompe apenas algo cambia de alto): es QUE mensaje esta
// pegado al borde de arriba del scroller y cuantos px le sobran arriba (`delta`). si estabas pegado al
// fondo el ancla es el fondo, que es lo que se espera cuando llega una respuesta nueva.
var anclaFija = null,     // el ancla de antes del relayout (rafaga de resize, girar, swap de css)
    anclaUlt = null,      // la ultima medicion buena: un `resize` llega DESPUES del reflow, tarde para medir
    anclaGeo = null,      // la forma del scroller cuando se midio (`ancho x alto`)
    anclaTimer = null,
    anclaGen = 0;         // invalida timers post-layout si el usuario ya scrolleo manualmente
function anclaForma(){ return hist ? hist.clientWidth + "x" + hist.clientHeight : ""; }
// 1813: se mide en el acto (no en un `requestAnimationFrame`) y por busqueda binaria: los mensajes van en
// orden, asi que con ~7 mediciones alcanza aunque la charla tenga cientos. medir en un rAF llegaba tarde
// (y en una pestaña que no dibuja, el rAF directamente no corre).
function anclaMedir(){
  if(!hist || !lista || !hist.clientHeight) return null;
  if(alFondo()) return {abajo: true, id: null, delta: 0};
  var r = hist.getBoundingClientRect(), ns = lista.querySelectorAll(".msg[data-id]");
  if(!ns.length) return null;
  var lo = 0, hi = ns.length - 1, n = ns[hi];
  while(lo <= hi){                                          // el primero que empieza dentro;
    var m = (lo + hi) >> 1;                                 // si ninguno, el ultimo que empezo antes
    if(ns[m].getBoundingClientRect().top >= r.top - 1){ n = ns[m]; hi = m - 1; }
    else lo = m + 1;
  }
  return {abajo: false, id: n.dataset.id, delta: Math.round(n.getBoundingClientRect().top - r.top)};
}
// vuelve a poner esa linea donde estaba. por rects, no por `offsetTop`: no depende del `offsetParent`.
function anclaPoner(a){
  if(!a || !hist || !lista) return false;
  if(a.abajo){ hist.scrollTop = hist.scrollHeight; anclaUlt = a; anclaGeo = anclaForma(); return true; }
  if(!a.id) return false;
  var n = lista.querySelector('.msg[data-id="' + String(a.id).replace(/"/g, "") + '"]');
  if(!n) return false;
  // 2014 {fuentes}: con las fuentes al 125% un `delta` medido en portrait (423 px) puede ser mas grande que el
  // scroller de ahora (girar el iphone deja 240 px de chat). aplicado tal cual, el mensaje anclado queda entero
  // abajo del borde y arriba de todo aparece OTRO mensaje, que es justo lo que la 1813 promete que no pasa: con el
  // recorte, el que ocupa la primera linea sigue siendo el mismo. el ancla guardada no se toca, asi que al volver a
  // portrait la linea vuelve exactamente a sus 423 px.
  var dmax = Math.max(0, hist.clientHeight - 24);
  var d = n.getBoundingClientRect().top - hist.getBoundingClientRect().top - Math.min(+a.delta || 0, dmax);
  if(Math.abs(d) >= 0.5){
    aplicandoVista = true;
    try{ hist.scrollTop = Math.max(0, Math.round(hist.scrollTop + d)); }finally{ aplicandoVista = false; }
  }
  anclaUlt = a;
  anclaGeo = anclaForma();
  return true;
}
// clava el ancla antes de algo que va a mover el layout. en una rafaga manda el PRIMER evento.
function anclaClavar(forzar){
  if(anclaFija && !forzar) return anclaFija;
  anclaFija = anclaUlt || anclaMedir();
  return anclaFija;
}
// la suelta: la aplica ya y de nuevo post-layout (dos rAF), por si el alto todavia estaba cambiando
function anclaSoltar(){
  var a = anclaFija;
  anclaFija = null;
  if(!a) return false;
  var gen = ++anclaGen;
  anclaPoner(a);
  // post-layout por las dos vias: el rAF doble (lo normal) y un timer, porque una pestaña que no esta
  // dibujando (celu con la pantalla apagada, board de fondo) no corre ningun rAF hasta que vuelve
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ if(gen === anclaGen) anclaPoner(a); }); });
  setTimeout(function(){ if(gen === anclaGen) anclaPoner(a); }, 60);
  setTimeout(function(){ if(gen === anclaGen) anclaPoner(a); }, 240);
  return true;
}
// el ancla de AHORA, medida mientras nadie mueve nada: un `resize` llega despues del reflow y ahi ya no
// se puede saber que linea estabas viendo, asi que se mide al scrollear, una vez por frame.
// 1813: el navegador tambien scrollea solo cuando la ventana cambia de forma (su "scroll anchoring"), y
// ese scroll llega ANTES que el `resize`. si esa medicion se tomara como buena, el ancla que se restaura
// seria la de despues del salto y la linea de arriba ya se habria ido. por eso: si el scroller cambio de
// forma desde la ultima medicion, la medicion NO se toma, manda la vieja y se trata como un relayout.
function anclaMirar(){
  if(aplicandoVista) return;
  var g = anclaForma();
  if(anclaUlt && anclaGeo !== null && g !== anclaGeo){ anclaGeo = g; anclaRelayout(); return; }
  // 2026-12-30: si la geometria NO cambio y el scroll no fue nuestro (`!aplicandoVista`),
  // es un scroll manual explicito del usuario: cancela cualquier relayout pendiente para no pelearle.
  if(anclaTimer){ clearTimeout(anclaTimer); anclaTimer = null; }
  anclaFija = null;
  anclaGen++;
  anclaGeo = g;
  var m = anclaMedir();
  if(m) anclaUlt = m;
}
// el ancho o el alto cambiaron (resize, girar, teclado, ventana partida, swap de css): se clava con la
// medicion previa al reflow y se suelta al final de la rafaga, que es donde antes se perdia la linea.
function anclaRelayout(){
  cvSoltar();                       // 1822 {assertion}: otro ancho = los altos medidos ya no valen
  var a = anclaClavar();
  if(a) anclaPoner(a);
  if(anclaTimer) clearTimeout(anclaTimer);
  anclaTimer = setTimeout(function(){ anclaTimer = null; anclaSoltar(); }, 180);
}
function anclaGuardarSS(tema, a){
  if(!tema || !a) return null;
  var m = anclasSS();
  m[tema] = {id: a.id || null, delta: +a.delta || 0, abajo: !!a.abajo, ts: Date.now()};
  try{ sessionStorage.setItem(ANCLA_SS, JSON.stringify(m)); }catch(x){}
  return m[tema];
}
function anclaSS(tema){
  var a = anclasSS()[tema || temaActivo()];
  return (a && (a.abajo || a.id)) ? a : null;
}

// el mensaje salio: el borrador de esa pestaña se borra en todos los dispositivos
function borrarBorrador(tema){
  if(!tema) return;
  if(!borradores[tema] && !borradorDe(tema)) return;
  guardarBorrador(tema, "", true);
}

// ---------- utilidades (puras en web/modulos/utils.js, orden 7353) ----------
function desde(iso){ return U.desde(iso); }
function fecha(s){ return U.fecha(s); }
function hace(iso){ return U.hace(iso); }
function abajoReal(){
  // 1622: mientras facundo selecciona, el piso no se mueve. el `pego` de cuando llego el mensaje lo anota
  // `render`, asi que al soltar se va al fondo solo si de verdad estaba pegado abajo.
  if(selTxViva()) return;
  // caso 16: `abajo()` es la orden de ir al fondo (la flecha, mandar un mensaje): suelta el candado de lectura
  leyendoSoltar();
  hist.scrollTop = hist.scrollHeight;
  ultScrollTop = hist.scrollTop;
  // segunda pasada: el teclado y el autosize del textarea cambian el alto despues del layout.
  // caso 16: si entre la primera pasada y este frame facundo hizo un gesto (rueda, dedo, tecla), la segunda
  // pasada NO lo pisa: era la que lo devolvia al fondo mientras subia a leer durante el streaming.
  var g = gestoTs;
  requestAnimationFrame(function(){
    if(leyendo || gestoTs !== g){ pintarAlFinal(); return; }
    hist.scrollTop = hist.scrollHeight; ultScrollTop = hist.scrollTop; pintarAlFinal();
  });
  pintarAlFinal(false);
}
// 1997 {pestana} punto 3: la flecha se ve SOLO cuando facundo no esta al final (con el mismo criterio de
// siempre, `pegadoAbajo()`, o sea que una charla que no scrollea nunca la muestra). sin argumento se decide
// midiendo; con argumento lo fuerza el que ya midio.
function pintarAlFinal(ver){
  if(!alfinal) return false;
  if(ver === undefined) ver = !!(hist && hist.clientHeight) && !pegadoAbajo();
  alfinal.classList.toggle("vis", !!ver);
  return !!ver;
}
// dentro de un render el alto todavia esta cambiando (nodos que entran, el vuelo, `anclaPoner`), asi que
// medir ahi puede dejar la flecha prendida aunque el chat termine pegado abajo. se vuelve a medir en el
// frame siguiente, una sola vez por rafaga: es una medicion y un `classList.toggle`.
var alFinalRaf = 0;
function pintarAlFinalPronto(){
  pintarAlFinal();
  if(alFinalRaf) return;
  alFinalRaf = 1;
  requestAnimationFrame(function(){ alFinalRaf = 0; pintarAlFinal(); });
}
// el margen de 80 px es la tolerancia de "estoy abajo": tapa el alto de una linea del textarea que
// crece, el redondeo del zoom y el rebote del scroll del celu, y es mucho menos que un mensaje corto.
function pegadoAbajo(){ return !leyendo && pegadoAbajoMedido() < 80; }
function pegadoAbajoMedido(){ return hist.scrollHeight - hist.scrollTop - hist.clientHeight; }
// caso 16 (2026-10-11): el candado de lectura. durante el streaming de una respuesta larga cada delta repintaba
// y, como `pegadoAbajo()` tolera 80 px, un gesto chico hacia arriba (un tick de rueda, un dedo que arranca) no
// alcanzaba a salir de la tolerancia antes del delta siguiente: el autoscroll lo devolvia al fondo y le peleaba
// la lectura a facundo. ahora un gesto PROPIO hacia arriba prende `leyendo`, y con el candado prendido nada
// lo mueve (`pegadoAbajo()` es falso, la flecha se ve). se suelta solo cuando vuelve al fondo de verdad: por
// gesto propio (dentro de los 80 px), por `abajo()` (la flecha o mandar un mensaje) o porque algo programado
// lo dejo exactamente al final. un scroll que no es gesto (el layout que cambia de alto) nunca lo prende.
var leyendo = false;
var ultScrollTop = hist ? hist.scrollTop : 0;    // de donde venia el ultimo `scroll`, para saber la direccion
function leyendoPoner(){ leyendo = true; }
function leyendoSoltar(){ leyendo = false; }
function leyendoMirar(){
  var ahora = hist.scrollTop, subio = ahora < ultScrollTop - 1, bajo = ahora > ultScrollTop + 1, raw = pegadoAbajoMedido();
  ultScrollTop = ahora;
  if(raw < 2 || (bajo && gestoVivo() && raw < 80)){ leyendoSoltar(); return; }   // volvio al fondo de verdad
  if(subio && gestoVivo()) leyendoPoner();                                       // subio por gesto propio: a leer
}
var gestoTs = 0;                                  // ultimo gesto propio sobre el historial
var GESTO_MS = 1500;
function gestoScroll(){ gestoTs = Date.now(); }   // solo un gesto puede prender la marca: el autosize del
function gestoVivo(){ return Date.now() - gestoTs < GESTO_MS; }   // textarea mueve el layout, no es subir a mano
var vistaTimer = null;
function anotarVista(){
  if(vistaTimer) clearTimeout(vistaTimer);
  vistaTimer = setTimeout(function(){ vistaTimer = null; guardarVista(); }, 400);
}

// celu: si facundo scrollea hacia arriba para leer, el teclado se cierra solo (blur del input).
// solo por gesto propio (dedo o rueda) y solo hacia arriba: los scrolls programados (abajo(),
// el autoscroll al llegar una respuesta) no lo disparan, y el foco al mandar queda.
var tocY = null;
function cerrarTeclado(){ if(document.activeElement === txt) txt.blur(); }

// el teclado del celu tapa el input: `vv`, `vvStub`, `vvActual`, `TECLADO_MIN`, `vvBase` y `tecladoArriba`
// viven arriba (antes de `tecladoFisico`) para compartir una sola fuente de verdad.
// la ventana no scrollea nunca (html/body van fijos): si ios la corre igual al abrir el teclado,
// se la devuelve a 0 antes de medir, asi el body arranca pegado al borde de arriba del viewport
// y lo unico que queda por compensar es el desplazamiento del viewport visible.
function trabarScroll(){
  var sy = window.scrollY || window.pageYOffset || 0;
  var sx = window.scrollX || window.pageXOffset || 0;
  if(sy || sx) window.scrollTo(0, 0);
  return sy;
}
// caso 19: se escribe SOLO lo que cambio. ios dispara `scroll` del visualViewport en cada frame mientras el teclado
// sube o baja, y reescribir `--alto` y el `transform` del body con el mismo valor forzaba un layout del board
// entero por frame: la pantalla temblaba y el input se "desacomodaba" un instante antes de volver a su lugar.
var vvUlt = {alto: null, off: null, tec: null};
// 4367 {viewport-al-volver} (facundo, 2026-11-04, IMG_8582: "a veces vuelvo a la app y queda asi, como que el teclado
// se escondio pero no se estiro el viewport"): con la app de fondo ios baja el teclado sin avisar (el `resize` del
// visualViewport y el `blur` del input no llegan, o llegan con la pestaña oculta y `vv.height` todavia viejo). al
// volver nadie remedia, `vvUlt` decia "ya esta" y `--alto` quedaba en el alto con teclado hasta el proximo gesto.
// `ajustarAlto(true)` es la pasada que ignora lo guardado: vacia `vvUlt` (reescribe aunque el numero sea el mismo)
// y, si el teclado ya no esta (el input sin foco: nada puede tener el teclado abierto), estira al alto completo de
// la ventana, sin `transform` y sin `body.teclado`. con el input con foco se confia en el viewport visible, que
// las pasadas siguientes van a ver ya actualizado.
function altoCompleto(v){ return Math.max(window.innerHeight || 0, (v && v.height) || 0); }
function ajustarAlto(forzar){
  var v = vvActual();
  if(!v) return;
  trabarScroll();
  if(forzar === true) vvUlt = {alto: null, off: null, tec: null};
  var alto = v.height;
  // lo que queda de desplazamiento del viewport visible dentro del layout viewport
  var off = v.offsetTop || 0;
  if(forzar === true && document.activeElement !== txt){ alto = altoCompleto(v); off = 0; }
  if(alto !== vvUlt.alto){ document.documentElement.style.setProperty("--alto", alto + "px"); vvUlt.alto = alto; }
  if(off !== vvUlt.off){ document.body.style.transform = off ? "translateY(" + off + "px)" : ""; vvUlt.off = off; }
  // teclado arriba: ios sigue reservando el safe-area de abajo y queda una franja negra entre el
  // input y el teclado (facundo, 2026-09-11). con `body.teclado` el pie va pegado.
  var arriba = tecladoArriba(alto);
  document.body.classList.toggle("teclado", arriba);
  if(arriba !== vvUlt.tec){
    vvUlt.tec = arriba;
    if(arriba && tecladoFisicoIpad) tecladoFisicoIpad = false;
    tecladoHint();
  }
}
// caso 19: toda remedicion que achica o agranda `#hist` mide ANTES si la charla estaba al fondo y la devuelve ahi,
// solo si ya estaba (1657 {pelado}). `vv.resize` ya lo hacia; el foco, el blur y la rotacion no, y por eso al abrir
// o cerrar el teclado el chat quedaba corrido unas lineas respecto de donde estaba.
function remedir(){ var p = pegadoAbajo(); ajustarAlto(); if(p) abajo(); }
// el teclado del celu sube y baja animado (~250 ms en ios, ~300 en android) y los eventos llegan desparejos: el
// `resize` del viewport al final, los `scroll` durante, y el foco/blur al principio. se remide en tandas cortas
// hasta que la animacion termino, y como `ajustarAlto` solo escribe lo que cambio, las pasadas de mas no cuestan.
var vvTandas = [];
function remedirEnTandas(){
  vvTandas.forEach(clearTimeout); vvTandas = [];
  remedir();
  [60, 120, 250, 400].forEach(function(ms){ vvTandas.push(setTimeout(remedir, ms)); });
}
// 4367 {viewport-al-volver}: al volver a la app (foco de la ventana, `pageshow`, la pestaña que vuelve a verse) se
// remide en varias pasadas cortas: la primera ignorando el valor guardado y estirando si no hay teclado, las
// siguientes normales, porque ios termina de acomodar el viewport unos cientos de ms despues de volver.
var vvVolver = [];
function remedirAlVolver(){
  if(document.hidden) return;
  vvVolver.forEach(clearTimeout); vvVolver = [];
  vvTandas.forEach(clearTimeout); vvTandas = [];
  var p = pegadoAbajo(); ajustarAlto(true); if(p) abajo();
  [60, 120, 250, 400, 800].forEach(function(ms){
    vvVolver.push(setTimeout(function(){ var q = pegadoAbajo(); ajustarAlto(true); if(q) abajo(); }, ms));
  });
}

// 7353: enlaces() y costos() viven en web/modulos/utils.js
var RE_MDLINK = U.RE_MDLINK;
var RE_URL = U.RE_URL;
function unLink(u, texto){ return U.unLink(u, texto); }
function enlaces(l){ return U.enlaces(l); }
function costos(l){ return U.costos(l); }
// markdown-lite en color (facundo, 2026-09-11: "mas color"): `code` cian, **negrita** amarilla,
// ## titulos magenta, tablas con cabecera y filas alternadas, --- verde tenue, [tag] verde,
// ORDEN:/PROPUESTA: amarillo. el texto ya viene escapado: aca solo se agregan spans.
var RE_LINK_FILE_WEB = /`?\[([^\]\n]*)\]\(\s*file:\/\/([^)\s]+)\s*\)`?/gi;
var RE_LINK_FILE_TRUNC_WEB = /`?\[([^\]\n]+)\]\(\s*file:\/\/[^\s)]*(?=\s|$)/gi;
var RE_URL_FILE_WEB = /`?file:\/\/(\/[^\s)>\]`"&]+)`?/gi;
var RE_EXT_ENTREGA_WEB = /\.(?:tar\.gz|csv|tsv|xlsx?|ods|pdf|docx?|pptx?|zip|tgz|rtf|ics|vcf|eml)$/i;
function nombreCortoArchivoWeb(ruta){
  var limpia = String(ruta || "").split("#")[0].split("?")[0].replace(/\/+$/, "");
  var partes = limpia.split("/");
  return partes[partes.length - 1] || String(ruta || "").trim();
}
function limpiarLinksArchivoLineaWeb(l){
  var s = String(l || "");
  if(s.indexOf("file://") < 0) return s;
  s = s.replace(RE_LINK_FILE_WEB, function(m0, etq, ruta, off, str){
    if(off > 0 && str.charAt(off - 1) === "!") return m0;
    var rutaLimpia = String(ruta || "").split("#")[0].split("?")[0];
    var etqLimpia = String(etq || "").trim().replace(/^`+|`+$/g, "").trim()
      .replace(/(?:#L\d+(?:-L?\d+)?|:\d+(?:-\d+)?)$/i, "").trim();
    var corto = nombreCortoArchivoWeb(rutaLimpia);
    var elegido = (etqLimpia.length >= 2 && etqLimpia.indexOf("/") < 0 &&
                   etqLimpia.toLowerCase().indexOf("file:") < 0 && !/\s/.test(etqLimpia)) ? etqLimpia : corto;
    if(rutaLimpia && rutaLimpia.charAt(0) === "/" && RE_EXT_ENTREGA_WEB.test(rutaLimpia)){
      return "[" + (elegido || corto) + "](archivo-local:" + rutaLimpia + ")";
    }
    return elegido ? "`" + elegido + "`" : m0;
  });
  s = s.replace(RE_LINK_FILE_TRUNC_WEB, function(m0, etq, off, str){
    if(off > 0 && str.charAt(off - 1) === "!") return m0;
    var etqLimpia = String(etq || "").trim().replace(/^`+|`+$/g, "").trim()
      .replace(/(?:#L\d+(?:-L?\d+)?|:\d+(?:-\d+)?)$/i, "").trim();
    var elegido = (etqLimpia.length >= 2 && etqLimpia.indexOf("/") < 0 &&
                   etqLimpia.toLowerCase().indexOf("file:") < 0 && !/\s/.test(etqLimpia))
      ? etqLimpia : nombreCortoArchivoWeb(etqLimpia);
    return elegido ? "`" + elegido + "`" : m0;
  });
  return s.replace(RE_URL_FILE_WEB, function(m0, ruta){
    var rutaLimpia = String(ruta || "").split("#")[0].split("?")[0];
    var corto = nombreCortoArchivoWeb(rutaLimpia);
    if(rutaLimpia && RE_EXT_ENTREGA_WEB.test(rutaLimpia)){
      return "[" + corto + "](archivo-local:" + rutaLimpia + ")";
    }
    return corto ? "`" + corto + "`" : m0;
  });
}
function enCodigo(l, f){  // saca los `code` antes de tocar el resto y los devuelve al final
  var trozos = [];
  l = l.replace(/`+([^`]+)`+/g, function(m0, c){
    trozos.push('<span class="cod">' + c + "</span>");
    return "\u0001" + (trozos.length - 1) + "\u0001";
  });
  l = f(l);
  return l.replace(/\u0001(\d+)\u0001/g, function(m0, i){ return trozos[+i]; });
}
function enLinea(l){
  return enCodigo(limpiarLinksArchivoLineaWeb(l), function(x){
    x = costos(x);
    x = x.replace(/\*\*([^*]+)\*\*/g, function(m0, c){ return '<span class="neg">' + c + "</span>"; });
    return enlaces(x);      // lo ultimo: las urls quedan enteras y clickeables (nunca a mano)
  });
}
// 1400 / 7353: esFila, esSepFila y celdas viven en web/modulos/utils.js
function esFila(l){ return U.esFila(l); }
function esSepFila(l){ return U.esSepFila(l); }
function celdas(l){ return U.celdas(l); }
function tablaHtml(ls){
  var filas = [], cab = null;
  ls.forEach(function(l, k){
    if(esSepFila(l)){ if(k === 1 && filas.length === 1) cab = filas.shift(); return; }
    filas.push(celdas(l));
  });
  if(cab && cab.every(function(c){ return !c; })) cab = null;   // `| | |`: sin encabezado
  filas = filas.filter(function(f){ return f.some(function(c){ return c; }); });
  var n = Math.max.apply(null, [cab ? cab.length : 0].concat(filas.map(function(f){ return f.length; })));
  function tr(f, tag, clase){
    var h = "";
    for(var k = 0; k < n; k++) h += "<" + tag + ">" + enLinea(f[k] || "") + "</" + tag + ">";
    return "<tr" + (clase ? ' class="' + clase + '"' : "") + ">" + h + "</tr>";
  }
  return '<div class="tmd"><table>' + (cab ? '<thead>' + tr(cab, "th", "tcab") + "</thead>" : "") + "<tbody>" +
         filas.map(function(f, k){ return tr(f, "td", "tfila" + (k % 2 ? " par" : "")); }).join("") + "</tbody></table></div>";
}
function lineaHtml(l, i){
  var aud = conAudios(l);
  if(aud !== null) return aud;
  var vid = conVideos(l);
  if(vid !== null) return vid;
  var img = conImagenes(l);
  if(img !== null) return img;
  var tarea = /^(\s*[-*]\s*)\[( |x|X|!|&gt;)\]/.exec(l);
  if(tarea){
    var c = tarea[2].toLowerCase();
    var clase = c === "x" ? "ok" : c === "!" ? "fallo" : c === " " ? "pend" : "corriendo";
    return '<span class="' + clase + '">' + enLinea(l) + "</span>";
  }
  if(/^\s*&gt;\s?\S/.test(l)) return '<span class="cita">' + enLinea(l) + "</span>";
  if(/^\s*#{1,6}\s+\S/.test(l)) return '<span class="tit">' + enLinea(l) + "</span>";
  if(/^\s*(ORDEN|PROPUESTA|AVISO|PREGUNTA):/.test(l)) return '<span class="orden">' + enLinea(l) + "</span>";
  if(/^\s*(?:\*\*)?APREND[IÍ](?:\*\*)?:/i.test(l)) return '<span class="aprendi">' + enLinea(l) + "</span>";   // 1502
  var linea = enLinea(l);
  if(i === 0){                                     // [tema] / [openrouter/x] al inicio de la respuesta
    linea = linea.replace(/^(\s*)\[([^\]\n]{1,40})\]([ \t]*)/, function(m0, sp, dentro, pos){
      return sp + '<span class="tag">[' + dentro + "]</span>" + (pos || (m0.length < linea.length ? " " : ""));
    });
  }
  return linea.replace(/^(\s*)([-*])(\s)/, function(m0, sp, g, fin){
    return sp + '<span class="vin">' + g + "</span>" + fin;
  });
}
function resaltar(t){
  var lineas = esc(t).split("\n"), out = [];       // {h, b}: b = bloque (tabla, separador), sin \n alrededor
  for(var i = 0; i < lineas.length; i++){
    var l = lineas[i];
    if(esFila(l)){
      var j = i + 1;
      while(j < lineas.length && (esFila(lineas[j]) || esSepFila(lineas[j]))) j++;
      out.push({h: tablaHtml(lineas.slice(i, j)), b: true});
      i = j - 1;
      continue;
    }
    if(/^\s*(-{3,}|\*{3,}|_{3,}|[─═]{3,})\s*$/.test(l)){ out.push({h: '<span class="sep"></span>', b: true}); continue; }
    out.push({h: lineaHtml(l, i), b: false});
  }
  return out.map(function(x, k){ return (k && !x.b && !out[k - 1].b ? "\n" : "") + x.h; }).join("");
}
// 1203: `hh:mm` de buenos aires (no la del dispositivo: facundo mira el mismo board desde el celu y la compu).
// 1660 / 2132 / 7353: fechas y horas (Buenos Aires UTC-3, 12h) en web/modulos/utils.js
var TZ_BA = U.TZ_BA;
function hora12(h, m){
  if(typeof window !== "undefined" && window.FlosUtils) return window.FlosUtils.hora12(h, m);
  if(m === undefined){
    var mm = /^\s*(\d{1,2}):([0-5]\d)(?::[0-5]\d)?\s*$/.exec(String(h == null ? "" : h));
    if(!mm) return "";
    h = +mm[1]; m = +mm[2];
  }
  h = +h; m = +m;
  if(!(h >= 0 && h <= 23 && m >= 0 && m <= 59)) return "";
  return ((h % 12) || 12) + ":" + pad2(m) + " " + (h < 12 ? "am" : "pm");
}
function hoyBA(){ return U.hoyBA(); }
function diaMas(dia, n){ return U.diaMas(dia, n); }
function ddmm(dia){ return U.ddmm(dia); }
function norm12(t){ return U.norm12(t); }
function hhmmBA(ms){ return U.hhmmBA(ms); }
function horasDe(e){ return U.horasDe(e); }
function diasAccionDe(e, diaMsg){ return U.diasAccionDe(e, diaMsg); }
function firmaEstado(e, diaMsg){ return U.firmaEstado(e, diaMsg); }
// 1963 {player}: la alineacion estilo whatsapp (facundo a la derecha con 5% de margen a la izquierda, flaudio a
// la izquierda con el mismo margen del otro lado) es del mensaje entero, no del reproductor: la marca la pone
// el css con esta clase, nunca un estilo por mensaje. 2044 {audiotodas}: vale en TODAS las pestañas, solo en
// el celu (`audModo`, la misma vista mobile de `esVistaMobile`); en la mac el chat queda como siempre.
function marcarModoAudio(){
  if(lista) lista.classList.toggle("modoaudio", typeof audModo === "function" && audModo());
  // 1970 {grabar} + 1573 {teclado}: y el pie se repinta (hoy: el input de siempre con el micro chico al lado)
  if(typeof audPintar === "function") audPintar(true);
}
// al soltar: si quedo algo pendiente se pinta de una sola pasada. `renderYa` mide y repone el ancla, asi que
// la linea de arriba no se mueve; solo se va al fondo si cuando llego el mensaje estabas pegado abajo.
function selTxSoltar(){
  if(selTxViva()) return false;
  var sync = ctx.selTxSync, pend = ctx.selTxPend, fondo = ctx.selTxFondo;
  ctx.selTxSync = ctx.selTxPend = ctx.selTxFondo = false;
  if(pend){
    renderYa();
    if(fondo) alFinal();
  }
  if(sync) alVolver();
  return pend || sync;
}
function selTxEstado(){ return {viva: selTxViva(), arrastre: ctx.selTxArrastre, pend: ctx.selTxPend, fondo: ctx.selTxFondo, sync: ctx.selTxSync}; }
(function(){
  if(!hist) return;
  function apretar(){ ctx.selTxArrastre = true; }
  function soltar(){ if(!ctx.selTxArrastre) return; ctx.selTxArrastre = false; selTxSoltar(); }
  hist.addEventListener("pointerdown", function(e){ if(e.button === undefined || e.button === 0) apretar(); });
  hist.addEventListener("touchstart", apretar, {passive: true});
  window.addEventListener("pointerup", soltar);
  window.addEventListener("pointercancel", soltar);
  window.addEventListener("touchend", soltar, {passive: true});
  window.addEventListener("touchcancel", soltar, {passive: true});
  // soltar el boton deja la seleccion viva (facundo todavia no copio): lo pendiente sale cuando la suelta
  document.addEventListener("selectionchange", function(){ if(!selTxViva()) selTxSoltar(); });
})();
function ahoraMs(){ try{ return performance.now(); }catch(x){ return Date.now(); } }
function perfMedir(k, fn){
  var t0 = ahoraMs();
  try{ return fn(); }
  finally { perf[k] = Math.round((ahoraMs() - t0) * 100) / 100; perf[k === "render" ? "renders" : "tabs"]++; }
}

// [extraido a web/modulos/widgets.js]
// ---------- menu contextual (facundo, 2026-09-11) ----------
// tap and hold (~500 ms, sin disparar el scroll ni la seleccion) en el celu y click derecho en desktop:
// sobre un mensaje del chat (responder / copiar / editar / mandar a otra pestaña), sobre una fila de un
// widget (abre el modal a/b/c que ya existe, o copiar) y sobre una pestaña (cerrar / renombrar / al lado
// de los widgets). se cierra con esc, tocando afuera o al scrollear.
var HOLD_MS = 500;      // cuanto hay que mantener el dedo apoyado
var HOLD_PX = 10;       // si se mueve mas que esto, era un scroll: no hay menu
var MENU_MS = 400;      // el click que viene atras del hold no cierra el menu recien abierto
var CITA_LINEAS = 3, CITA_CHARS = 120;
var menuAbierto = null, menuTs = 0, menuNodo = null;

function cerrarMenu(){
  menuAbierto = null;
  $("ctx").classList.add("oculta"); $("ctx").innerHTML = "";
  $("ctxfondo").classList.add("oculta");
  document.body.classList.remove("sinsel");
  if(menuNodo){ menuNodo.classList.remove("marcado"); menuNodo = null; }
}
// `opciones` es [texto, funcion]. (x, y) es donde se toco: el menu se acomoda para no salirse.
function menu(x, y, titulo, opciones, nodo){
  cerrarMenu();
  var d = $("ctx");
  if(titulo){
    var t = document.createElement("div");
    t.className = "ctit"; t.textContent = titulo;
    d.appendChild(t);
  }
  opciones.forEach(function(o){
    // 2086 {notificaciones}: una opcion puede ser una fila propia (`{nodo}` ya armado, o `{html}`) y no un boton:
    // es lo que deja meter el checkbox `notificaciones de audio enviado` adentro del dropdown, con el molde
    // `moldeCheck`. la fila NO cierra el menu al tocarla (un control que se cierra encima parece que no guardo).
    if(o && (o.nodo || o.html !== undefined)){
      var f = o.nodo;
      if(!f){ f = document.createElement("div"); f.className = "cfila"; f.innerHTML = o.html; }
      d.appendChild(f);
      return;
    }
    var b = document.createElement("button");
    b.type = "button"; b.textContent = o[0];
    b.addEventListener("click", function(){ cerrarMenu(); o[1](); });
    d.appendChild(b);
  });
  menuAbierto = {titulo: titulo || "", opciones: opciones.map(function(o){
    return o && (o.nodo || o.html !== undefined) ? (o.nombre || "") : o[0]; })};
  menuTs = Date.now();
  d.classList.remove("oculta");
  $("ctxfondo").classList.remove("oculta");
  document.body.classList.add("sinsel");
  d.style.left = "0px"; d.style.top = "0px";
  var r = d.getBoundingClientRect();
  d.style.left = Math.max(6, Math.min(x, window.innerWidth - r.width - 6)) + "px";
  d.style.top = Math.max(6, Math.min(y, window.innerHeight - r.height - 6)) + "px";
  if(nodo && nodo.classList){ nodo.classList.add("marcado"); menuNodo = nodo; }
  return true;
}
// el gesto, delegado en el contenedor (los mensajes se repintan enteros en cada render).
// `pedir(target, x, y)` devuelve true si abrio un menu.
// 2299 {ordentabs}: `soloMouse` = el tap and hold de este contenedor lo maneja otro (en la barra de
// pestañas el mismo hold es el que agarra la pestaña para moverla, y el menu sale si el dedo se levanta
// sin moverse). el click derecho del mouse sigue siendo de aca.
// caso 17 (2026-10-11): en ios el tap sostenido A VECES abria el menu nativo (copiar / buscar, o la preview del
// link) ENCIMA del nuestro. safari decide su callout y su seleccion de palabra a los ~500 ms, igual que `HOLD_MS`,
// y `body.sinsel` recien entraba cuando nuestro menu ya habia abierto: una carrera. la cura va de raiz:
// 1. `.enhold` sobre el contenedor desde el `touchstart` (user-select y touch-callout apagados, css abajo de
//    `#ctx`): cuando safari llega a mirar si puede seleccionar o mostrar callout, ya no puede. se saca al soltar,
//    al mover el dedo (scroll) o si el hold no abrio nada, asi que fuera del gesto la seleccion del chat sigue
//    igual que siempre (1622 {seleccion}).
// 2. si igual alcanzo a abrir una seleccion de palabra DURANTE este hold, se limpia; una seleccion que ya estaba
//    antes de apoyar el dedo no se toca.
// 3. el `touchend` que cierra el hold ya no sintetiza el `click`: ese click caia en `#ctxfondo` (o en el item) y
//    cerraba el menu recien abierto si el dedo se quedo mas de `MENU_MS`.
function holdPoner(el){ el.classList.add("enhold"); }
function holdSacar(el){ el.classList.remove("enhold"); }
function selColapsada(){
  try{ var s = window.getSelection(); return !s || s.isCollapsed || !String(s).trim(); }catch(x){ return true; }
}
function gestos(el, pedir, soloMouse){
  if(!el) return;
  el.addEventListener("contextmenu", function(e){
    if(pedir(e.target, e.clientX, e.clientY)) e.preventDefault();
  });
  if(soloMouse) return;
  var t = null, x0 = 0, y0 = 0, blanco = null, abrio = false, selAntes = false;
  function cancelar(){ if(t){ clearTimeout(t); t = null; } holdSacar(el); }
  el.addEventListener("touchstart", function(e){
    cancelar(); abrio = false;
    if(e.touches.length !== 1) return;
    blanco = e.target; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    selAntes = !selColapsada();
    holdPoner(el);
    t = setTimeout(function(){
      t = null;
      if(pedir(blanco, x0, y0)){
        abrio = true;
        // la seleccion que safari abrio durante ESTE hold se va; la que ya estaba, queda (1622 {seleccion})
        if(!selAntes && !selColapsada()){ try{ window.getSelection().removeAllRanges(); }catch(x){} }
        try{ if(navigator.vibrate) navigator.vibrate(8); }catch(x){}
      } else holdSacar(el);
    }, HOLD_MS);
  }, {passive: true});
  el.addEventListener("touchmove", function(e){
    var p = e.touches[0];
    if(!t || !p) return;
    if(Math.abs(p.clientX - x0) > HOLD_PX || Math.abs(p.clientY - y0) > HOLD_PX) cancelar();
  }, {passive: true});
  // no passive: el `touchend` del hold que abrio el menu frena el click sintetizado (punto 3 de arriba)
  ["touchend", "touchcancel"].forEach(function(ev){ el.addEventListener(ev, function(e){
    cancelar();
    if(abrio){ abrio = false; if(e.cancelable) e.preventDefault(); }
  }, {passive: false}); });
}

// fallback de seleccion: safari ios no copia con `a.select()` a secas, necesita un rango sobre el nodo y
// `setSelectionRange`; `readonly` para que no abra el teclado (el zoom lo frena maximum-scale=1; tope 1541).
function copiaSeleccion(texto){
  var a = document.createElement("textarea"), pudo = false;
  a.value = texto; a.setAttribute("readonly", ""); a.contentEditable = "true";
  a.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;border:0;padding:0;font-size:var(--texto-max)";
  document.body.appendChild(a);
  var antes = document.activeElement;
  try{
    try{ a.focus({preventScroll: true}); }catch(x){ a.focus(); }
    var r = document.createRange(); r.selectNodeContents(a);
    var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    a.setSelectionRange(0, texto.length);
    pudo = document.execCommand("copy");
  }catch(x){}
  document.body.removeChild(a);
  try{ window.getSelection().removeAllRanges(); }catch(x){}
  try{ if(antes && antes.focus && antes !== document.body) antes.focus({preventScroll: true}); }catch(x){}
  return pudo;
}
// caso 13 (2026-10-11): en http (lan o tailscale sin https) `navigator.clipboard.writeText` no existe o rechaza
// en safari/ios y en los navegadores del celu, y el rechazo llega ASINCRONO: para cuando corria el fallback de
// seleccion, el gesto del usuario ya habia pasado y `execCommand('copy')` fallaba tambien. sin contexto seguro
// (`isSecureContext` falso) o sin la api, el camino es la seleccion EN EL MISMO TICK del toque; la api
// asincronica solo se intenta en https, y si rechaza se prueba la seleccion igual (ultimo recurso).
function portapapelesApi(){
  try{
    return !!(window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText);
  }catch(x){ return false; }
}
// `copiarSeguro` es el unico camino al portapapeles: resuelve `true` si copio. NUNCA pinta nada en el chat
// (2151 {tira}: ningun aviso adentro de `#panel-chat`, tampoco como linea `sistema`): el que llama muestra el
// resultado donde corresponde, en el boton o con un destello sobre el nodo copiado.
function copiarSeguro(texto){
  texto = texto || "";
  return new Promise(function(res){
    var viejo = function(){ res(copiaSeleccion(texto)); };
    if(!portapapelesApi()) return viejo();
    try{
      return navigator.clipboard.writeText(texto).then(function(){ res(true); }, viejo);
    }catch(x){}
    viejo();
  });
}
// destello sobre el nodo de donde salio el texto (menu del hold de un mensaje o de un item): verde si copio,
// rojo si no. reemplaza la linea `sistema("copiado: ...")` / `sistema("no pude copiar")` que se pintaba en el chat.
function destelloCopiado(nodo, ok){
  if(!nodo || !nodo.classList) return;
  nodo.classList.remove("copiado-ok", "copiado-no");
  nodo.classList.add(ok ? "copiado-ok" : "copiado-no");
  clearTimeout(nodo.__cpt);
  nodo.__cpt = setTimeout(function(){ nodo.classList.remove("copiado-ok", "copiado-no"); }, COPIADO_MS);
}
function copiar(texto, nodo){
  return copiarSeguro(texto).then(function(ok){ destelloCopiado(nodo, ok); return ok; });
}

// ---------- 1214: botones `copiar` de un toque en las respuestas de flaudio ----------
// links, `code` con url / clave / token, valores `clave: ...` y los bloques ``` (drafts). el portapapeles se
// pide adentro del click (gesto del usuario); si safari lo rechaza, fallback de seleccion.
var COPIADO_MS = 1000;
var RE_CLAVE_LBL = /(?:^|[^\w<&])(clave|contraseña|password|passwd|pass|token|api[ _-]?key|secret|secreto|pin|usuario|user)\s*:\s*$/i;
var RE_CLAVE_TXT = /(^|[^\w<&])(clave|contraseña|password|passwd|pass|token|api[ _-]?key|secret|secreto|pin|usuario|user)(\s*:\s*)([^\s<>`]{3,})/i;
function tocarCopiar(bt, texto){
  return copiarSeguro(texto).then(function(ok){
    var poner = function(t){ if(bt.classList.contains("cp")) bt.dataset.t = t; else bt.textContent = t; };
    poner(ok ? "copiado" : "no pude");
    bt.classList.toggle("ok", ok);
    clearTimeout(bt.__t);
    bt.__t = setTimeout(function(){ poner("copiar"); bt.classList.remove("ok"); }, COPIADO_MS);
    // caso 13: el resultado vive en el boton (`no pude`), nunca como linea en el chat (2151 {tira})
    return ok;
  });
}
function armarCopiar(bt, texto){
  bt.type = "button"; bt.dataset.copia = texto;
  bt.addEventListener("click", function(e){ e.preventDefault(); e.stopPropagation(); tocarCopiar(bt, texto); });
  bt.addEventListener("contextmenu", function(e){ e.preventDefault(); e.stopPropagation(); });
  return bt;
}
function botonCopiar(texto){
  var bt = document.createElement("button");
  bt.className = "cp"; bt.dataset.t = "copiar"; bt.setAttribute("aria-label", "copiar");
  return armarCopiar(bt, texto);
}
function esClave(t){ return U.esClave(t); }
function ponerCopiar(b){
  if(!b || !b.querySelectorAll) return;
  var despues = function(nodo, texto){ nodo.parentNode.insertBefore(botonCopiar(texto), nodo.nextSibling); };
  [].forEach.call(b.querySelectorAll("a[href]"), function(a){
    if(/^https?:/i.test(a.getAttribute("href"))) despues(a, a.getAttribute("href"));
  });
  [].forEach.call(b.querySelectorAll(".cod"), function(sp){
    var t = sp.textContent.trim(), prev = sp.previousSibling;
    var lbl = prev && prev.nodeType === 3 && RE_CLAVE_LBL.test(prev.nodeValue);
    if(t && (/^https?:\/\/\S+$/.test(t) || esClave(t) || lbl)) despues(sp, t);
  });
  // `clave: valor` en texto pelado (no adentro de code, links ni botones). `<clave: algo>` es un tapado de la
  // boveda, no un valor: se saltea.
  var w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT, null), textos = [];
  while(w.nextNode()) textos.push(w.currentNode);
  textos.forEach(function(n){
    if(n.parentNode.closest && n.parentNode.closest(".cod,a,button")) return;
    for(var vueltas = 0; n && vueltas < 20; vueltas++){
      var m = RE_CLAVE_TXT.exec(n.nodeValue);
      if(!m) return;
      var val = m[4].replace(/[.,;:)]+$/, "");
      var fin = m.index + m[1].length + m[2].length + m[3].length + val.length;
      // una palabra suelta en prosa ("el token: vence") no es un valor: tiene que tener numero, mayuscula o
      // simbolo, o ser larga
      if(val.length >= 3 && (/[0-9A-Z_\-.@!#$%*+=\/]/.test(val) || val.length >= 8)){
        var resto = n.splitText(fin);
        n.parentNode.insertBefore(botonCopiar(val), resto);
        n = resto;
      }else n = n.splitText(fin);
    }
  });
}

// el bloque de cita que deja "responder" en la caja: `> <quien>: <primeras lineas>` y una linea vacia.
// el daemon la reconoce (`marcas_chat`) y se la pasa al modelo como contexto, no como parte del pedido.
function citaDe(m){
  var ls = String(m.texto || "").split("\n").filter(function(x){ return x.trim() !== ""; });
  ls = ls.slice(0, CITA_LINEAS);
  if(!ls.length) ls = [""];
  return ls.map(function(x, i){
    x = x.replace(/\s+/g, " ").trim();
    if(x.length > CITA_CHARS) x = x.slice(0, CITA_CHARS - 1) + "…";
    return "> " + (i === 0 ? (m.quien || QUIEN_F) + ": " : "") + x;
  }).join("\n") + "\n\n";
}
function responderA(m){
  var cita = citaDe(m), resto = txt.value;
  ponerCaja(resto.indexOf(cita) === 0 ? resto : cita + resto);
  guardarBorrador(ctx.temaCaja || temaActivo(), txt.value, true);
  txt.focus();
}
// editar un mensaje propio: sale con el prefijo que el daemon guarda como `edita_ts` y el modelo
// trata como aclaracion del anterior, no como un pedido nuevo suelto.
function editarMsg(m){
  ponerCaja("edicion del mensaje de " + desde(m.iso) + ": " + (m.texto || ""));
  guardarBorrador(ctx.temaCaja || temaActivo(), txt.value, true);
  txt.focus();
}
function aOtraPestana(m){
  var ops = [];
  TEMAS.forEach(function(t){
    if(t !== m.tema) ops.push([t + (ctx.tabs.indexOf(t) < 0 ? " (abre la pestaña)" : ""), t]);
  });
  dd("mandar este mensaje a...", ops, function(t){ abrirTab(t); mandar(m.texto, t); });
}
function menuMsg(nodo, x, y){
  var m = nodo.__msg;
  if(!m) return false;
  var ops = [["responder", function(){ responderA(m); }],
             ["copiar", function(){ copiar(m.texto, nodo); }]];
  // 2417 {boton}: la misma accion que el boton del pie, tambien en el menu del hold
  if(m.clase === "agente" && m.ts_envio) ops.push(["lo entendiste mal", function(){
    var b = nodo.querySelector(".malent");
    if(b) b.click(); else tocarMal({dataset: {mal: m.ts_envio, tema: m.tema || ""}, classList: {add: function(){}}});
  }]);
  if(m.clase === "yo"){
    ops.push(["editar", function(){ editarMsg(m); }]);
    ops.push(["mandar a otra pestaña", function(){ aOtraPestana(m); }]);
  }
  return menu(x, y, (m.quien || "") + " " + desde(m.iso) + " · " + corto(m.texto, 40), ops, nodo);
}
function menuItem(nodo, x, y){
  var o = _ctx.itemsW[nodo.dataset.it];
  if(!o) return false;
  return menu(x, y, o.tipo || "item", [
    ["ver y decidir (a/b/c)", function(){ abrirModal(o); }],
    ["copiar", function(){ copiar((nodo.textContent || "").replace(/\s+/g, " ").trim(), nodo); }]
  ], nodo);
}
function menuTab(nodo, x, y){
  var t = nodo.dataset.tema;
  if(!t) return false;
  var ops = [];
  if(t !== AUTO){          // la general no se renombra nunca (es la puerta de entrada)
    // 1930 {visible}: antes esto abria el dropdown de "pestaña nueva" (una lista de los OTROS temas), que
    // no renombraba nada: cambiaba la pestaña de tema. ahora abre el input inline de la 2300, precargado
    // con el nombre actual, y el server decide si renombra el tema o el `x/nombre` del clon.
    ops.push([esClon(t) ? "renombrar la sub-pestaña" : "renombrar el tema", function(){
      setTimeout(function(){ tabEditar(t); }, 0);   // el menu ya se cerro: el input toma el foco despues
    }]);
  }
  ops.push(["cerrar la pestaña", function(){ cerrarTab(t); }]);
  return menu(x, y, "pestaña " + visibleTab(t), ops, nodo);
}
function pedirMenuMsg(target, x, y){
  if(target && target.closest && target.closest(".cp,.copiar,.deriv-ir")) return false;   // 1214: el hold del boton no abre menu
  var n = target && target.closest && target.closest(".msg");
  return n ? menuMsg(n, x, y) : false;
}
var VISTA_LS = "agente_vista";
// 1930 {barra} (facundo, 2026-09-17): "lo que vos tenes que guardar es, en el caso de que yo me haya ido de la vista
// de chat, lo que sea que este viendo de las dos opciones en el celular; y si es en el desktop queda por default chat".
// `vistaDoble` es cual de las dos (`chat` | `widgets`) estabas viendo: se guarda por pestaña y es a la que se vuelve
// al salir de `tinder` o de `podcast`, tambien despues de un reload.
var VISTA_DOBLE_LS = "agente_vista_doble";
var vistaOn = "chat", vistaPrevia = null, vistaDoble = "chat";
function vistaNorm(n){ return VISTAS_TODAS.indexOf(n) >= 0 ? n : "chat"; }
// lo que se esta viendo de verdad: en desktop `chat` y `widgets` son la misma vista doble
function vistaSet(){
  if(VISTA_SOLAS.indexOf(vistaOn) >= 0) return [vistaOn];
  return esVistaMobile() ? [vistaOn] : ["chat", "widgets"];
}
function vistaEs(n){ return vistaSet().indexOf(n) >= 0; }
function vistaEsDoble(n){ return n === "chat" || n === "widgets"; }
function vistaGuardar(){
  try{
    sessionStorage.setItem(VISTA_LS, vistaOn);
    sessionStorage.setItem(VISTA_DOBLE_LS, vistaDoble);
  }catch(x){}
}
function vistaPintar(){
  VISTAS_TODAS.forEach(function(n){ document.body.classList.toggle("v-" + n, vistaOn === n); });
  // compat: la vuelta del modal de la campana venia mirando `ver-widgets`
  document.body.classList.toggle("ver-widgets", vistaOn === "widgets");
  // 1930: el icono de la vista activa no se pinta, asi que ninguno de los dos lleva nunca el verde de `.on`
  // el fueguito es el icono de la vista `tinder` y lo esconde `selBoton` (que ademas cuenta lo que hay para votar);
  // los otros tres los esconde el css. esto nunca puede voltear el pintado de las vistas.
  try{ selBoton(); }catch(x){}
}
// cambia de vista. guarda el ancla del chat antes de sacarlo de pantalla y lo repone al volver (1813)
function vistaPoner(n){
  n = vistaNorm(n);
  if(n === vistaOn){ vistaPintar(); return false; }
  if(vistaEs("chat")) vistaAnclas.chat = anclaUlt || anclaMedir();
  vistaPrevia = vistaOn;
  vistaOn = n;
  if(vistaEsDoble(n)) vistaDoble = n;   // 1930: a esta se vuelve al salir del tinder o del podcast
  vistaGuardar();
  // 1922 {vistatinder}: dejar la vista `tinder` por la barra cierra su caja; al volver arranca en `home`
  if(vistaPrevia === "tinder" && n !== "tinder") tinderSalir();
  if(vistaPrevia === "votar" && n !== "votar") votacionSalir();   // 1933 {instatinder}
  if(vistaPrevia === "podcast" && n !== "podcast") ctx.pod.ep = null;
  if(vistaPrevia === "radio" && n !== "radio" && window.FlosRadio) window.FlosRadio.alSalirVista();
  if(vistaPrevia === "docs" && n !== "docs") ctx.docs.doc = null;   // 1676: salir por la barra cierra el informe abierto
  tjFull();   // 2405 {tarjeta} paso 1: la barra de iconos solo se esconde con la tarjeta del votador a la vista
  vistaPintar();
  if(vistaEs("widgets") && Date.now() - ctx.widUlt > 15000) cargarWidgets().catch(function(){});
  if(vistaEs("podcast")) podVistaPintar();
  if(vistaEs("radio")) radioVista();
  if(vistaEs("home")) homePintar();   // 2008 paso 10
  if(vistaEs("docs")){ docsPintar(); docsCargarIndice(); }   // 1676 {vista}: la cache pinta, el server manda (2143)
  if(vistaEs("claves")) clavesVista(true);   // 2190 {vista}: abrir la vista pide el listado fresco al server
  if(vistaEs("chat")){
    var a = vistaAnclas.chat;
    if(a && anclaPoner(a)){
      requestAnimationFrame(function(){ anclaPoner(a); });
      setTimeout(function(){ anclaPoner(a); }, 60);
    } else abajo();
  }
  return true;
}
// salir de una vista sola (`esc` en el tinder o en el podcast): vuelve a la que estaba antes
function vistaVolver(){
  // 1930: vuelve a la que estabas viendo de las dos (guardada por pestaña), no siempre a `chat`
  var v = vistaPrevia && VISTA_SOLAS.indexOf(vistaPrevia) < 0 ? vistaPrevia : vistaDoble;
  return vistaPoner(vistaEsDoble(v) ? v : vistaDoble);
}
// al arrancar: lo guardado en la pestaña, menos `tinder` (necesita una votacion abierta, no se restaura sola)
function vistaInicial(){
  var v = null, d = null;
  try{ v = sessionStorage.getItem(VISTA_LS); d = sessionStorage.getItem(VISTA_DOBLE_LS); }catch(x){}
  vistaDoble = vistaEsDoble(d) ? d : "chat";   // 1930: cual de las dos estabas viendo en esta pestaña
  // 1933: ni `tinder` ni `votar` se restauran solas (las dos necesitan algo abierto para tener contenido)
  return v && v !== "tinder" && v !== "votar" ? vistaNorm(v) : vistaDoble;
}
// compat con lo de antes (`verPanel` / `verWidgets` los siguen llamando las pruebas y el modal de la campana)
function verPanel(cual){ return vistaPoner(cual === "widgets" ? "widgets" : "chat"); }
function verWidgets(si){ return verPanel(si ? "widgets" : "chat"); }
// ---------- 2118 {barra} (facundo, 2026-09-26, por audio): la hamburguesa ----------
// "los tres botoncitos de cloud, server, mac del lado de la derecha, y todos los botones excepto la campanita en
// una hamburger del lado izquierdo, desplegable: en mobile la toco y pantalla completa, en esto un dropdown".
// `#menuvistas` es una capa del molde (`.capa` + `.mcaja`, `esc` por la pila): en el celu pantalla entera, en la
// mac un dropdown que cuelga del icono (el css decide con el media query de siempre; el js solo le pasa DONDE esta
// la hamburguesa). tocar un item cambia la vista al instante y cierra el menu; tocar afuera del dropdown, tambien.
var menuVAbierto = false;
function menuVAbrir(){
  if(menuVAbierto) return false;
  cerrarMenu(); cerrarCampana();
  var r = $("hamb").getBoundingClientRect(), m = $("menuvistas");
  m.style.setProperty("--menu-top", Math.round(r.bottom + 4) + "px");
  m.style.setProperty("--menu-left", Math.max(4, Math.round(r.left)) + "px");
  capaMostrar("menuvistas");
  $("hamb").classList.add("on");
  $("hamb").setAttribute("aria-expanded", "true");
  menuVAbierto = true;
  return true;
}
function menuVCerrar(){
  if(!menuVAbierto) return false;
  menuVAbierto = false;
  capaOcultar("menuvistas");
  $("hamb").classList.remove("on");
  $("hamb").setAttribute("aria-expanded", "false");
  return true;
}
// la ventana cambio de forma (ancho, alto, girar el celu): el css ya cambio de vista solo, aca
// se acomoda lo que el css no puede. sin recargar y sin leer `innerWidth` por su cuenta.
function sincronizarVista(){
  anclaClavar();     // 1805: antes de mover el split, la linea que se estaba viendo
  // el pct sigue valiendo, pero hay que recortarlo si algun panel quedaria abajo del minimo
  // (y en la vista mobile el separador desaparece y mandan los anchos de siempre)
  if(splitPct() !== null){ var p = limitarPct(splitPct()); if(p !== null) ctx.split.pct = p; }
  aplicarSplit();
  // 2044 {audiotodas}: el modo audio (pie de tres botones + alineacion whatsapp) se recalcula con la vista
  if(typeof marcarModoAudio === "function") marcarModoAudio();
  anclaRelayout();
}
function escTope(){
  var c = capaTope();
  if(!c) return null;
  c.cerrar();
  return c.nombre;
}
// caso #30 (2026-10-11): UN toque de `esc` cierra UNA capa. una tecla sostenida un poco mas de la cuenta dispara el
// autorepeat del teclado (un `keydown` por repeticion, cada ~30 ms despues del primer medio segundo), y la pila los
// tomaba como toques distintos: con el visor de una foto abierto encima del votador, un solo `esc` largo cerraba el
// visor, despues la tarjeta (de vuelta a las listas) y despues la vista entera, antes de que facundo soltara la tecla.
// ahora el primer `keydown` de la presion es el unico que cierra; los que siguen con `repeat` (o, en un browser que no
// lo marca, cualquier `keydown` real antes del `keyup` de ese mismo `esc`) se tragan sin tocar nada. la presion se da
// por terminada con el `keyup`, al perder el foco de la ventana o a los `ESC_PRESA_MS` si el `keyup` nunca llego.
// un `keydown` sintetico (`isTrusted` falso: las pruebas) no cuenta como tecla sostenida: cada despacho es un toque.
var escPresa = false, escPresaTs = 0, ESC_PRESA_MS = 1500;
function escSoltar(){ escPresa = false; }

// 1974 {centrado}: cuanto se corre el contenido de un boton (glifo o svg) respecto del centro de su caja.
// lo miden las pruebas en chrome: `dx`/`dy` en px, `0` = centrado de verdad. no lo usa la interfaz.
function medirCentro(b){
  var r = b.getBoundingClientRect(), cajas = [];
  [].forEach.call(b.childNodes, function(n){
    var q = null;
    if(n.nodeType === 3 && (n.textContent || "").trim()){
      var rg = document.createRange(); rg.selectNodeContents(n); q = rg.getBoundingClientRect();
    }else if(n.nodeType === 1){ q = n.getBoundingClientRect(); }
    if(q && (q.width || q.height)) cajas.push(q);
  });
  if(!cajas.length) return null;
  function m(k, f){ return Math[f].apply(null, cajas.map(function(q){ return q[k]; })); }
  return {dx: Math.round(((m("left", "min") + m("right", "max")) / 2 - (r.left + r.right) / 2) * 10) / 10,
          dy: Math.round(((m("top", "min") + m("bottom", "max")) / 2 - (r.top + r.bottom) / 2) * 10) / 10};
}

    function init() {
// las `✕` que ya estan en el html (votador, podcast, votar) salen del mismo string: un solo svg en todo el board
[].forEach.call(document.querySelectorAll("button.b-x"), function(b){ if(!b.innerHTML.trim()) b.innerHTML = SVG_X; });
document.addEventListener("click", function(ev){
  var b = ev.target.closest && ev.target.closest(".mswb[data-sw]");
  if(!b || b.disabled) return;
  ev.preventDefault(); ev.stopPropagation();
  var fn = MOLDE_SW[b.getAttribute("data-sw")];
  if(fn && !b.classList.contains("puesto")) fn(b.getAttribute("data-swv"), b);
}, true);
try{ mqMobile = window.matchMedia ? window.matchMedia(MQ_MOBILE) : null; }catch(x){ mqMobile = null; }
document.addEventListener("keydown", registrarTeclaFisicaIpad, true);
// el hint se recalcula cuando puede haber cambiado el hardware (enchufar/desacoplar Magic Keyboard o mouse):
// al desconectar el trackpad (`any-hover` cae a false) tambien se limpia la pista en memoria del ipad.
window.addEventListener("resize", tecladoHint);
try{ window.matchMedia("(pointer: coarse)").addEventListener("change", tecladoHint); }catch(x){}
try{ window.matchMedia("(any-pointer: fine)").addEventListener("change", tecladoHint); }catch(x){}
try{ window.matchMedia("(any-hover: hover)").addEventListener("change", function(ev){
  if(!ev.matches) tecladoFisicoIpad = false;
  tecladoHint();
}); }catch(x){}
// 2044 {audiotodas}: si cambia el hardware (un ipad que enchufa mouse, o la emulacion de las pruebas), el pie
// de tres botones y la alineacion whatsapp se recalculan sin esperar un render
try{ window.matchMedia("(pointer: coarse)").addEventListener("change", function(){
  if(typeof marcarModoAudio === "function") marcarModoAudio(); }); }catch(x){}
marcarStandalone();
tecladoHint();          // 2150 {enter}: en pantalla tactil el teclado dice `intro`, porque enter no manda
try{
  if(window.matchMedia){
    var mqPwa = window.matchMedia("(display-mode: standalone)");
    if(mqPwa.addEventListener) mqPwa.addEventListener("change", marcarStandalone);
  }
}catch(x){}
hist.addEventListener("scroll", function(){
  leyendoMirar();                                                   // caso 16: primero el candado de lectura
  if(pegadoAbajo()){ pintarAlFinal(false); subioAManoSoltar(); }   // 1645: volvio al fondo
  else { subioAManoPoner(); pintarAlFinal(true); }                 // 1645: subio a mano (1997: y aparece la flecha)
  anclaMirar();      // 1805: la linea de arriba, medida antes de que algo mueva el layout
  anotarVista();
});
// 1770: scrollear a mano (dedo o rueda) apaga el asentado de la vista: no se le pelea al gesto
// caso 16: la rueda hacia arriba y las teclas de subir prenden el candado EN EL MISMO TICK del gesto, sin
// esperar al `scroll` (que puede llegar despues del proximo delta del streaming)
hist.addEventListener("wheel", function(e){ _ctx.asentarHasta = 0; _ctx.asentarPendiente = false; gestoScroll(); if(e && e.deltaY < 0) leyendoPoner(); }, {passive:true});
hist.addEventListener("touchmove", function(){ _ctx.asentarHasta = 0; _ctx.asentarPendiente = false; gestoScroll(); }, {passive:true});
// arrastrar la barra de scroll o el teclado con el foco en el historial tambien son gestos de facundo
hist.addEventListener("pointerdown", gestoScroll);
hist.addEventListener("keydown", function(e){ gestoScroll(); if(e && (e.key === "ArrowUp" || e.key === "PageUp" || e.key === "Home")) leyendoPoner(); });
hist.addEventListener("touchstart", function(e){
  tocY = e.touches.length === 1 ? e.touches[0].clientY : null;
}, {passive:true});
hist.addEventListener("touchmove", function(e){
  if(tocY === null || e.touches.length !== 1) return;
  var y = e.touches[0].clientY;
  if(y - tocY > 12){ cerrarTeclado(); leyendoPoner(); tocY = null; }   // dedo hacia abajo = mirar lo viejo (caso 16: y a leer)
  else if(tocY - y > 12) tocY = y;                     // hacia abajo en la charla: no molesta
}, {passive:true});
hist.addEventListener("touchend", function(){ tocY = null; }, {passive:true});
hist.addEventListener("touchcancel", function(){ tocY = null; }, {passive:true});
// emulador de chrome mobile y trackpad: rueda hacia arriba
hist.addEventListener("wheel", function(e){ if(e.deltaY < 0) cerrarTeclado(); }, {passive:true});
if(vv){
  vv.addEventListener("resize", function(){ var p = pegadoAbajo(); ajustarAlto(); if(p) abajo(); });
  vv.addEventListener("scroll", ajustarAlto);
  ajustarAlto();
}
// el foco del input es lo que abre el teclado: ios scrollea unos ms despues, asi que se remide ahi
// tambien (y unas veces mas en los frames siguientes, cuando el teclado ya termino de subir).
window.addEventListener("scroll", ajustarAlto, {passive:true});
window.addEventListener("focus", remedirAlVolver);
window.addEventListener("pageshow", remedirAlVolver);
document.addEventListener("visibilitychange", function(){ if(!document.hidden) remedirAlVolver(); });

// 1997 {pestana} punto 3: el toque lleva al final de TODO. suelta la marca de "subio a mano" (si no, el
// proximo mensaje nuevo no lo seguiria) y limpia la seleccion, que es lo unico que frena a `abajo()`.
alfinal.addEventListener("click", function(){
  try{ var sl = window.getSelection && window.getSelection(); if(sl && sl.removeAllRanges) sl.removeAllRanges(); }catch(x){}
  selTxSoltar();
  subioAManoSoltar();
  abajo();
});
$("mandar").addEventListener("click", function(){
  // {enviar}: grabando, la flecha manda ESE audio (y encadena el siguiente si el dedo sigue en el micro)
  if(ctx.grabador && !ctx.cerrandoGrab){ mandarGrabacionYa(); return; }
  enviarMensaje(txt.value); txt.focus();     // 2124: cerrandose, `enviarMensaje` espera al audio y lo manda
});
// 1657 {pelado}: tocar la caja de escribir tampoco mueve el chat. el salto al fondo de los 250 ms es
// para el teclado del celu (al abrirse `#hist` se achica y lo de abajo queda fuera de pantalla), asi que
// se mide ANTES de que el teclado suba y solo se va al fondo si ya estaba al final.
txt.addEventListener("focus", function(){
  var pego = pegadoAbajo();
  setTimeout(function(){ if(pego) abajo(); }, 250);
});
txt.addEventListener("input", function(){
  var pego = pegadoAbajo();
  ajustarCaja();
  guardarBorrador(ctx.temaCaja || temaActivo(), txt.value);
  if(pego) abajo();
});
gestos(lista, pedirMenuMsg);
gestos($("widgets"), function(target, x, y){
  var n = target && target.closest && target.closest("[data-it]");
  return n ? menuItem(n, x, y) : false;
});
gestos($("tabs"), function(target, x, y){
  var n = target && target.closest && target.closest("[data-tema]");
  return n ? menuTab(n, x, y) : false;
}, true);   // 2299 {ordentabs}: el hold del dedo lo atiende el arrastre, que abre este mismo menu si no se movio
$("ctxfondo").addEventListener("click", function(){ if(Date.now() - menuTs > MENU_MS) cerrarMenu(); });
$("ctxfondo").addEventListener("contextmenu", function(e){ e.preventDefault(); cerrarMenu(); });
// scroll no burbujea: con captura se ve el de cualquier panel
document.addEventListener("scroll", function(){ if(menuAbierto) cerrarMenu(); }, true);
$("ver-radio").addEventListener("click", function(){ vistaPoner("radio"); });
$("radiox").addEventListener("click", function(){ vistaVolver(); });
$("ver-claves").addEventListener("click", function(){ vistaPoner("claves"); });
$("clavesx").addEventListener("click", function(){ vistaVolver(); });
$("ver-chat").addEventListener("click", function(){ vistaPoner("chat"); });
$("ver-widgets").addEventListener("click", function(){ vistaPoner("widgets"); });
$("ver-podcast").addEventListener("click", function(){ vistaPoner("podcast"); });
$("ver-home").addEventListener("click", function(){ vistaPoner("home"); });   // 2008 paso 10
$("mv-chat").addEventListener("click", function(){ vistaPoner("chat"); });   // 2118 {barra}: el `chat` del menu (mac)
$("ver-tema").addEventListener("click", function(){ alternarTema(); });
$("hamb").addEventListener("click", function(){ if(menuVAbierto) menuVCerrar(); else menuVAbrir(); });
$("menuback").addEventListener("click", function(){ menuVCerrar(); });   // 2002 {back}: el back y la `✕` cierran
$("menux").addEventListener("click", function(){ menuVCerrar(); });
capaRegistrar({nombre: "menuvistas", el: "menuvistas", cerrar: function(){ menuVCerrar(); }});
// un item ya hizo lo suyo (su propio handler corrio antes, en el boton): el menu se va
$("menulista").addEventListener("click", function(ev){ if(ev.target.closest && ev.target.closest("button")) menuVCerrar(); });
// mac: el dropdown se cierra tocando afuera (en el celu la capa tapa todo, asi que nunca hay "afuera")
document.addEventListener("click", function(ev){
  if(!menuVAbierto || !ev.target.closest) return;
  if(ev.target.closest("#menuvistas") || ev.target.closest("#hamb")) return;
  menuVCerrar();
}, true);
$("homex").addEventListener("click", function(){ vistaVolver(); });
$("ver-votacion").addEventListener("click", votacionAbrir);   // 1933 {instatinder}
    }

    function initPost() {
window.addEventListener("resize", sincronizarVista);
window.addEventListener("orientationchange", sincronizarVista);
if(window.matchMedia){
  var mqGiro = matchMedia("(orientation: portrait)");
  if(mqGiro.addEventListener) mqGiro.addEventListener("change", anclaRelayout);
  else if(mqGiro.addListener) mqGiro.addListener(anclaRelayout);
}
// el salto de vista lo avisa el propio media query: asi tambien reacciona si cambia el zoom o la
// altura sin que haya un `resize` util (ios al abrir el teclado, pip, ventana partida)
if(mqMobile){
  if(mqMobile.addEventListener) mqMobile.addEventListener("change", sincronizarVista);
  else if(mqMobile.addListener) mqMobile.addListener(sincronizarVista);
}
// arrastrar el separador: pointer events, asi anda igual con mouse y con dedo en tablet.
// mientras se arrastra solo se pinta; el ancho se guarda y se publica al soltar.
(function(){
  var sep = $("sep"), arr = false;
  function pctDe(e){
    var r = $("cuerpo").getBoundingClientRect();
    if(!r.width) return null;
    return (e.clientX - r.left) / r.width * 100;
  }
  sep.addEventListener("pointerdown", function(e){
    if(!anchoDesktop()) return;
    arr = true;
    sep.classList.add("arrastrando");
    document.body.classList.add("arrastrando-sep");
    try{ sep.setPointerCapture(e.pointerId); }catch(x){}
    e.preventDefault();
  });
  sep.addEventListener("pointermove", function(e){
    if(!arr) return;
    var p = pctDe(e);
    if(p !== null) guardarSplit(p, false, true);      // en vivo, sin escribir en cada pixel
    e.preventDefault();
  });
  function soltar(e){
    if(!arr) return;
    arr = false;
    sep.classList.remove("arrastrando");
    document.body.classList.remove("arrastrando-sep");
    try{ sep.releasePointerCapture(e.pointerId); }catch(x){}
    var p = splitPct();
    if(p !== null) guardarSplit(p, true);             // recien aca se guarda y se publica
  }
  sep.addEventListener("pointerup", soltar);
  sep.addEventListener("pointercancel", soltar);
})();
// 1455 (facundo, 2026-09-15): `esc` cierra el modal u overlay de mas arriba, uno por toque, tambien escribiendo en un
// campo. cerrar con esc = cerrar/basta sin mandar: no sube votos, no marca nada y no se reabre solo en esta carga
// (el votador queda con `votAuto`, la seleccion en `sel.ignorada`). orden = z-index, del mas alto al mas bajo.
// 1558: la pila vive en el molde (`capaRegistrar`); cada overlay dice como se ve abierto y como se cierra. gana el
// z-index mas alto (selmodal 41, animmenu y votar 40 en este orden, campana 34, menu 32, modal 30, notimodal 28, dd 20)
capaRegistrar({nombre: "visor", el: "visor", z: 60, abierta: function(){ return !!document.getElementById("visor"); },
               cerrar: function(){ document.getElementById("visor").__cerrar(); }});   // 1652: cierra con zoom tambien
capaRegistrar({nombre: "seleccion", el: "selmodal", cerrar: function(){ selCerrar(); }});
// 2078 {home}: ya no hay una capa para el `home` de la vista: la home ES `listas` y vive en la misma capa
// `seleccion` (`#selmodal`, z 41), asi que `esc` en una tarjeta vuelve a las listas y `esc` en las listas sale
capaRegistrar({nombre: "animmenu", el: "animmenu", cerrar: function(){
  $("amtxt").value = "";
  try{ $("amtxt").blur(); }catch(x){}
  animMenuCerrar();
}});
capaRegistrar({nombre: "votar", el: "votar", cerrar: function(){ votCerrar(); }});
capaRegistrar({nombre: "campana", el: "nlista", abierta: function(){ return !!_ctx.campanaAbierta; }, cerrar: function(){ cerrarCampana(); }});
capaRegistrar({nombre: "menu", el: "ctx", abierta: function(){ return !!menuAbierto || !$("ctx").classList.contains("oculta"); },
               cerrar: function(){ cerrarMenu(); }});
capaRegistrar({nombre: "modal", el: "modal", abierta: function(){ return !!_ctx.modalAbierto || !$("modal").classList.contains("oculta"); },
               cerrar: function(){ cerrarModal(); }});
capaRegistrar({nombre: "notimodal", el: "notimodal", abierta: function(){ return !!ctx.notiPush; }, cerrar: function(){ cerrarNotiPush(); }});
capaRegistrar({nombre: "dd", el: "dd", cerrar: function(){ cerrarDd(); }});
// 1875: las vistas enteras son la capa mas baja: cualquier modal abierto gana y `esc` las saca recien al final
// 1922: `esc` adentro de un episodio vuelve al `home` del podcast; desde el `home` sale de la vista
capaRegistrar({nombre: "vista-podcast", el: "vista-podcast", z: 1, abierta: function(){ return vistaEs("podcast"); },
               cerrar: function(){ if(ctx.pod.ep) podAbrirEp(null); else vistaVolver(); }});
capaRegistrar({nombre: "vista-radio", el: "vista-radio", z: 1, abierta: function(){ return vistaEs("radio"); },
               cerrar: function(){ vistaVolver(); }});
// 1676 {vista}: `esc` adentro de un informe vuelve al indice; desde el indice sale de la vista
capaRegistrar({nombre: "vista-docs", el: "vista-docs", z: 1, abierta: function(){ return vistaEs("docs"); },
               cerrar: function(){ if(ctx.docs.doc) docsCerrarDoc(); else vistaVolver(); }});
// 2190 {vista}: `esc` con una clave abierta la cierra (el valor deja de estar a la vista); si no hay ninguna,
// sale de la vista. como toda vista entera, es la capa mas baja: cualquier modal abierto gana.
capaRegistrar({nombre: "vista-claves", el: "vista-claves", z: 1, abierta: function(){ return vistaEs("claves"); },
               cerrar: function(){
                 var m = _ctx.mods["claves"], e = m && m.estado ? m.estado() : null;
                 if(e && e.abierta) m.abrirFila(e.abierta); else vistaVolver();
               }});
document.addEventListener("keydown", function(e){
  if(e.key !== "Escape" && e.key !== "Esc") return;
  var ahora = Date.now();
  if(e.isTrusted && (e.repeat || (escPresa && ahora - escPresaTs < ESC_PRESA_MS))){
    e.preventDefault(); e.stopImmediatePropagation();   // la misma presion: ya cerro lo suyo, no cierra una mas
    return;
  }
  if(e.isTrusted){ escPresa = true; escPresaTs = ahora; }
  if(escTope()){ e.preventDefault(); e.stopImmediatePropagation(); }   // capture: ni el campo ni otro handler lo ven
}, true);
document.addEventListener("keyup", function(e){ if(e.key === "Escape" || e.key === "Esc") escSoltar(); }, true);
window.addEventListener("blur", escSoltar);
document.addEventListener("keydown", function(e){
  // con el modal abierto, a/b/c dispara la accion de esa letra
  if(!_ctx.modalAbierto || e.metaKey || e.ctrlKey || e.altKey) return;
  if(e.target && /^(TEXTAREA|INPUT)$/.test(e.target.tagName || "")) return;   // escribiendo (la respuesta de un aviso)
  var j = _ctx.LETRAS.indexOf((e.key || "").toLowerCase());
  var bs = $("macc").querySelectorAll("button");
  if(j >= 0 && j < bs.length){ e.preventDefault(); bs[j].click(); }
});
    }

    var _mod = {
      init: init,
      initPost: initPost,
      abajoReal: abajoReal,
      ahoraMs: ahoraMs,
      ajustarAlto: ajustarAlto,
      ajustarCaja: ajustarCaja,
      anclaClavar: anclaClavar,
      anclaMedir: anclaMedir,
      anclaPoner: anclaPoner,
      anclaRelayout: anclaRelayout,
      anclaSoltar: anclaSoltar,
      aplicarSplit: aplicarSplit,
      aplicarVista: aplicarVista,
      armarCopiar: armarCopiar,
      borradorDe: borradorDe,
      borradoresLimpios: borradoresLimpios,
      borrarBorrador: borrarBorrador,
      cajaDeTema: cajaDeTema,
      capaMostrar: capaMostrar,
      capaOcultar: capaOcultar,
      capaTope: capaTope,
      cerrarMenu: cerrarMenu,
      ddmm: ddmm,
      desde: desde,
      diasAccionDe: diasAccionDe,
      enlaces: enlaces,
      esStandalone: esStandalone,
      esTactil: esTactil,
      esVistaMobile: esVistaMobile,
      fecha: fecha,
      firmaEstado: firmaEstado,
      gestoVivo: gestoVivo,
      guardarOrden: guardarOrden,
      guardarPosicion: guardarPosicion,
      guardarVista: guardarVista,
      guardarWset: guardarWset,
      hace: hace,
      hhmmBA: hhmmBA,
      hora12: hora12,
      horasDe: horasDe,
      hoyBA: hoyBA,
      leerPosicion: leerPosicion,
      limpiarLinksArchivoLineaWeb: limpiarLinksArchivoLineaWeb,
      marcarModoAudio: marcarModoAudio,
      medirCentro: medirCentro,
      menu: menu,
      menuTab: menuTab,
      menuVCerrar: menuVCerrar,
      mezclarOcultas: mezclarOcultas,
      modalMolde: modalMolde,
      moldeBoton: moldeBoton,
      moldeCheck: moldeCheck,
      moldeSwitch: moldeSwitch,
      moldeSwitchReg: moldeSwitchReg,
      moverWidget: moverWidget,
      norm12: norm12,
      ocultoW: ocultoW,
      ordenLimpio: ordenLimpio,
      ordenarClaves: ordenarClaves,
      pegadoAbajo: pegadoAbajo,
      perfMedir: perfMedir,
      pintarAlFinalPronto: pintarAlFinalPronto,
      ponerCopiar: ponerCopiar,
      recibirBorradores: recibirBorradores,
      recibirOrden: recibirOrden,
      recibirSplit: recibirSplit,
      recibirVistas: recibirVistas,
      recibirWsets: recibirWsets,
      remedirEnTandas: remedirEnTandas,
      repintarWidgets: repintarWidgets,
      resaltar: resaltar,
      setsDe: setsDe,
      splitLimpio: splitLimpio,
      tecladoVirtualAbierto: tecladoVirtualAbierto,
      tocarCopiar: tocarCopiar,
      verPanel: verPanel,
      vistaEs: vistaEs,
      vistaInicial: vistaInicial,
      vistaPintar: vistaPintar,
      vistaPoner: vistaPoner,
      vistaVolver: vistaVolver,
      vistasLimpias: vistasLimpias,
      vvActual: vvActual,
      wset: wset,
      wsetsLimpias: wsetsLimpias,
      agente: {
        clavesVista: clavesVista
,
        radioVista: radioVista
,
        medirCentro: medirCentro
,
        setMsgsHist: function(t, l){ ctx.msgsHist[t] = l; }
,
        votarBoton: function(){ var b = $("ver-votar"), cs = getComputedStyle(b), sv = b.querySelector("svg");
    // 1836: sin badge (`n` y `badge` quedan por las pruebas viejas: siempre vacio / false); `apagado` = los tres en cero
    return {vis: !b.classList.contains("oculta") && b.getBoundingClientRect().width > 0, n: "", badge: !!b.querySelector(".badge"),
            apagado: b.classList.contains("apagado"),
            svg: !!sv, trazo: sv ? sv.getAttribute("stroke-width") : null, relleno: sv ? sv.getAttribute("fill") : null,
            color: cs.color, txt: b.textContent.trim()}; }
,
        tjBotonera: function(){ return [].map.call(document.querySelectorAll("#selacciones .tjbtn"), function(b){
    var g = b.querySelector(".tjglf"), f = b.querySelector(".tjtxt"), tk = b.querySelector(".tjtecla");
    var svg = g && g.querySelector("svg"), tipo = (b.className.match(/\bb-(\w+)/) || [])[1];
    return {q: b.getAttribute("data-q"), clase: b.className, txt: b.textContent, aria: b.getAttribute("aria-label"),
            glifo: svg ? (GLIFOS[tipo] || [""])[0] : (g ? g.textContent : b.textContent),
            frase: f ? f.textContent : "", tecla: b.getAttribute("data-tecla") || "",
            teclaTxt: tk ? tk.textContent : "", svg: !!svg}; }); }
,
        selTitulo: function(){ return $("seltitulo").textContent; }
,
        escTope: escTope
,
        capaTope: function(){ var c = capaTope(); return c && c.nombre; }
,
        modalMolde: modalMolde
,
        moldeBoton: moldeBoton
,
        moldeSwitch: moldeSwitch
,
        glifos: function(){ var o = {}; Object.keys(GLIFOS).forEach(function(k){ o[k] = GLIFOS[k][0]; }); return o; }
,
        rastroEstado: function(){ var c = document.getElementById("rastromenu");
    return {abierto: !!(c && !c.classList.contains("oculta")), frase: _ctx.rastroT && _ctx.rastroT.texto, voto: _ctx.rastroT && _ctx.rastroT.voto,
            botones: c ? [].map.call(c.querySelectorAll(".mbotones button"), function(b){ return b.textContent; }) : [],
            pend: votLeer("rastro_pend", []), estado: c ? (c.querySelector(".mestado") || {}).textContent : ""}; }
,
        rastroReset: function(){ if(_ctx.rastroM) _ctx.rastroM.cerrar(false); try{ localStorage.removeItem("agente_votos_" + _ctx.VOT_COL + "_rastro_pend"); }catch(x){} }
,
        hhmmBA: hhmmBA
,
        diaBA: diaBA
,
        hoyBA: hoyBA
,
        diaMas: diaMas
,
        ddmm: ddmm
,
        selloMsg: selloMsg
,
        etiquetaDia: etiquetaDia
,
        sepDias: sepDias
,
        hora12: hora12
,
        norm12: norm12
,
        avisosEnChat: function(){
    var pc = $("panel-chat");
    if(!pc) return {tira: false, nodos: [], alto: 0};
    var sel = "#notis, .noti[data-noti], [data-notix], [data-notis], .nfila[data-nid]";
    var hay = [].map.call(pc.querySelectorAll(sel), function(e){
      return {id: e.id || "", clase: e.className || "", alto: Math.round(e.getBoundingClientRect().height)};
    });
    return {tira: !!$("notis"), nodos: hay, alto: hay.reduce(function(a, e){ return a + e.alto; }, 0)};
  }
,
        enlaces: enlaces
,
        esClave: esClave
,
        ponerCopiar: ponerCopiar
,
        copiarSeguro: copiarSeguro
,
        portapapelesApi: portapapelesApi
,
        copiar: copiar
,
        esTactil: esTactil
,
        ajustarCaja: ajustarCaja
,
        topeLineas: TOPE_LINEAS
,
        tecladoFisico: tecladoFisico
,
        tecladoVirtualAbierto: tecladoVirtualAbierto
,
        tecladoEstado: function(){
    var mq = function(q){ try{ return !!(window.matchMedia && window.matchMedia(q).matches); }catch(x){ return false; } };
    var t = document.getElementById("txt");
    return {
      fisico: tecladoFisico(), tactil: esTactil(), disp: dispActual(),
      pointerFine: mq("(pointer: fine)"), pointerCoarse: mq("(pointer: coarse)"), hover: mq("(hover: hover)"),
      anyPointerFine: mq("(any-pointer: fine)"), anyHover: mq("(any-hover: hover)"),
      virtualAbierto: tecladoVirtualAbierto(), teclaIpad: tecladoFisicoIpad,
      hint: t ? t.getAttribute("enterkeyhint") : null
    };
  }
,
        esStandalone: esStandalone
,
        marcarStandalone: marcarStandalone
,
        esVistaMobile: esVistaMobile
,
        sincronizarVista: sincronizarVista
,
        mqMobile: MQ_MOBILE
,
        vistaActual: function(){ var b = document.body.classList; return {
    mobile: esVistaMobile(), toggle: document.getElementById('vistas').offsetHeight > 0,
    ve: b.contains('ver-widgets') ? 'widgets' : 'chat',
    chatVisible: document.getElementById('panel-chat').offsetWidth > 0,
    widgetsVisible: document.getElementById('panel-widgets').offsetWidth > 0}; }
,
        vistaPoner: vistaPoner
,
        vistaVolver: vistaVolver
,
        vistaSet: vistaSet
,
        vistaEstado: function(){
    // 2118 {barra}: los iconos de vista viven adentro de la hamburguesa (cerrada casi siempre), asi que "se ve" es
    // "sus reglas css lo pintan": display propio distinto de `none` (el de la vista activa sigue en `none`). lo
    // que esta en la barra (el toggle del celu) se mide de verdad. `chat` es el toggle en el celu y el item del menu
    // en la mac (`#mv-chat`). los paneles se siguen midiendo de verdad.
    var vis = function(id){ var e = document.getElementById(id); if(!e) return false;
      if(getComputedStyle(e).display === "none") return false;
      return !!e.closest("#menulista") || e.getBoundingClientRect().width > 0; };
    var visR = function(id){ var e = document.getElementById(id); return !!e && e.getBoundingClientRect().width > 0; };
    return {on: vistaSet(), elegida: vistaOn, previa: vistaPrevia, mobile: esVistaMobile(), doble: vistaDoble,
            clases: VISTAS_TODAS.filter(function(n){ return document.body.classList.contains("v-" + n); }),
            iconos: {chat: vis("ver-chat") || vis("mv-chat"), widgets: vis("ver-widgets"), tinder: vis("ver-votar"),
                     votar: vis("ver-votacion"), podcast: vis("ver-podcast"), radio: vis("ver-radio"), home: vis("ver-home"),
                     claves: vis("ver-claves")},
            // 2405 {tarjeta} paso 1: la barra de iconos del board, que con una tarjeta del votador a la vista
            // no se pinta (`body.tjfull`)
            barra: (function(){ var e = document.getElementById("cabecera");
                     return !!e && getComputedStyle(e).display !== "none"; })(),
            tjfull: document.body.classList.contains("tjfull"),
            paneles: {chat: visR("panel-chat"), widgets: visR("panel-widgets"), tinder: visR("selmodal"),
                      votar: visR("selmodal") || visR("votar"), podcast: visR("vista-podcast"), radio: visR("vista-radio"),
                      home: visR("vista-home"), claves: visR("vista-claves")},
            guardada: (function(){ try{ return sessionStorage.getItem(VISTA_LS); }catch(x){ return null; } })()};
  }
,
        hhmmIso: desde
,
        fecha: fecha
,
        wsets: function(){ return wsetsLimpias(); }
,
        wset: wset
,
        setsDe: setsDe
,
        guardarWset: guardarWset
,
        recibirWsets: recibirWsets
,
        ordenWidgets: function(){
    return [].map.call(document.querySelectorAll("#widgets > .caja[data-w]"), function(c){
      return c.dataset.w;
    });
  }
,
        ordenGuardado: ordenLimpio
,
        guardarOrden: guardarOrden
,
        recibirOrden: recibirOrden
,
        moverWidget: moverWidget
,
        ocultoW: ocultoW
,
        clavesW: function(){ return clavesW.slice(); }
,
        headers: function(){
    return [].map.call(document.querySelectorAll("#widgets > .caja"), function(c){
      var t = c.querySelector(".tit") || {};
      return {clave: c.dataset.w || "", titulo: ((t.querySelector && t.querySelector(".wtit")) || {}).textContent || "",
              esencial: ((t.querySelector && t.querySelector(".wesc")) || {}).textContent || "",
              refrescar: !!(t.querySelector && t.querySelector("[data-ref]")),
              escribir: !!(t.querySelector && t.querySelector("[data-esc]")),
              settings: !!(t.querySelector && t.querySelector("[data-set]")),
              ocultar: !!(t.querySelector && t.querySelector("[data-ocultar]")),
              iconos: t.querySelectorAll ? [].map.call(t.querySelectorAll(".wbtn"), function(b){
                var r = b.getBoundingClientRect();
                return [parseFloat(getComputedStyle(b).fontSize), Math.round(r.width), Math.round(r.height)]; }) : [],
              plegada: c.classList.contains("plegada"),
              filas: ((c.querySelector(".cuerpo") || {}).textContent || "").split("\n").length};
    });
  }
,
        tocarHeader: function(clave, que){
    var n = document.querySelector('#widgets .caja[data-w="' + clave + '"] ' +
      (que === "fold" ? "[data-fold]" : que === "set" ? "[data-set]" : que === "esc" ? "[data-esc]" :
       que === "x" ? "[data-ocultar]" : "[data-ref]"));
    if(!n) return false;
    n.click(); return true;
  }
,
        borradores: function(){ return borradoresLimpios(); }
,
        borradorDe: borradorDe
,
        recibirBorradores: recibirBorradores
,
        cajaDeTema: cajaDeTema
,
        borrarBorrador: borrarBorrador
,
        vistas: function(){ return vistasLimpias(); }
,
        split: function(){
    var chat = $("panel-chat"), w = $("panel-widgets"), sep = $("sep");
    return {pct: splitPct(), guardado: splitLimpio(),
            anchoChat: chat.getBoundingClientRect().width,
            anchoWidgets: w.getBoundingClientRect().width,
            sepVisible: sep.offsetWidth > 0};
  }
,
        guardarSplit: guardarSplit
,
        recibirSplit: recibirSplit
,
        aplicarSplit: aplicarSplit
,
        verPanel: verPanel
,
        limitarPct: limitarPct
,
        guardarVista: guardarVista
,
        recibirVistas: recibirVistas
,
        aplicarVista: aplicarVista
,
        guardarPosicion: guardarPosicion
,
        leerPosicion: leerPosicion
,
        anclaDe: anclaDe
,
        anclaMedir: anclaMedir
,
        anclaPoner: anclaPoner
,
        anclaClavar: anclaClavar
,
        anclaSoltar: anclaSoltar
,
        anclaRelayout: anclaRelayout
,
        anclaSS: anclaSS
,
        anclaGuardarSS: anclaGuardarSS
,
        tocarAdjuntoX: function(){
    var b = $("adjunto").querySelector(".adj-x");
    if(!b) return false;
    b.click(); return true;
  }
,
        players: function(){        // los reproductores pintados ahora, con de que mensaje sale cada uno
    return [].map.call(document.querySelectorAll(".player"), function(c){
      var m = c.closest(".msg"), r = c.getBoundingClientRect();
      return {src: c.dataset.src, clase: m ? m.className.replace("msg ", "").trim() : "",
              ultimo: !!m && m.lastElementChild === c,
              ancho: Math.round(r.width), izq: Math.round(r.left), der: Math.round(r.right),
              play: !!c.querySelector(".plplay"), atras: !!c.querySelector(".platras"),
              adelante: !!c.querySelector(".plade"), barra: !!c.querySelector(".plbarra"),
              tiempo: (c.querySelector(".plahora") || {}).textContent || "",
              total: (c.querySelector(".pltotal") || {}).textContent || "",
              // 1968: los dos renglones, el orden de los tres botones y como los mide el css
              filas: [].map.call(c.children, function(f){ return f.className.replace("plfila ", ""); }),
              // arriba: hora a la izquierda, barra en el medio, total a la derecha
              orden1: [].map.call((c.querySelector(".pltiempos") || {children: []}).children,
                                  function(x){ return x.className.split(" ").pop(); }),
              orden2: [].map.call((c.querySelector(".plbotones") || {children: []}).children,
                                  function(b){ return b.textContent; }),
              cols: (c.querySelector(".plbotones") ?
                     getComputedStyle(c.querySelector(".plbotones")).gridTemplateColumns : ""),
              filaBtn: (c.querySelector(".plbotones") ?
                        Math.round(c.querySelector(".plbotones").getBoundingClientRect().width) : 0),
              filaTmp: (c.querySelector(".pltiempos") ?
                        Math.round(c.querySelector(".pltiempos").getBoundingClientRect().width) : 0),
              btns: [].map.call(c.querySelectorAll(".plbotones .plbtn"), function(b){
                      var r = b.getBoundingClientRect(), ce = medirCentro(b);
                      return {w: Math.round(r.width), h: Math.round(r.height),
                              izq: Math.round(r.left), clase: b.className.split(" ").pop(),
                              dx: ce ? ce.dx : null, dy: ce ? ce.dy : null}; }),
              estado: c.__player ? c.__player.estado() : null};
    });
  }
,
        modoAudioPintado: function(){ return !!(lista && lista.classList.contains("modoaudio")); }
,
        audPendientes: function(){
    return ctx.audPend.map(function(a){
      var n = $("audpend").querySelector('.audcard[data-id="' + a.id + '"]');
      var r = n ? n.getBoundingClientRect() : {width: 0, height: 0};
      return {id: a.id, ms: a.ms, pintada: !!n, alto: Math.round(r.height), ancho: Math.round(r.width),
              dur: n ? (n.querySelector(".audcdur") || {}).textContent : null,
              play: !!(n && n.querySelector(".audcplay")), barra: !!(n && n.querySelector(".audcbarra")),
              x: !!(n && n.querySelector(".audcx")),
              // 1974: los dos botones de la tarjeta (play y `×`) tambien van centrados
              btns: [].map.call((n || document.createElement("div")).querySelectorAll(".audcbtn"), function(b){
                      var ce = medirCentro(b);
                      return {clase: b.className.split(" ").pop(), dx: ce ? ce.dx : null, dy: ce ? ce.dy : null}; }),
              fondo: n ? getComputedStyle(n).backgroundColor : ""};
    });
  }
,
        audBorrarTocando: function(id){
    var b = $("audpend").querySelector('.audcard[data-id="' + id + '"] .audcx');
    if(!b) return false; b.click(); return true;
  }
,
        tocarMandar: function(){ $("mandar").click(); }
,
        tocarCamara: function(){ $("camara").click(); }
,
        ponerCaja: ponerCaja
,
        plays: function(){        // los [▶] que hay pintados ahora, con de donde sale cada uno
    return [].map.call(document.querySelectorAll(".play"), function(b){
      return {src: b.dataset.src, donde: b.parentNode.className.indexOf("aud") >= 0 ? "cuerpo" : "cabecera"};
    });
  }
,
        gapInput: function(){          // px entre el borde de abajo del input y el borde de abajo del pie
    var f = $("fila").getBoundingClientRect(), p = $("pie").getBoundingClientRect();
    return Math.round(p.bottom - f.bottom);
  }
,
        teclado: function(on){         // simula el teclado del celu (visualViewport no se puede falsear)
    document.body.classList.toggle("teclado", !!on);
  }
,
        stubVV: function(v){ var p = pegadoAbajo(); vvStub = v || null; ajustarAlto(); if(p) abajo(); }
,
        ajustarAlto: ajustarAlto
,
        remedirAlVolver: remedirAlVolver
,
        viewportInfo: function(){          // donde quedaron el body y el pie respecto del viewport visible
    var p = $("pie").getBoundingClientRect(), v = vvActual() || {height: window.innerHeight, offsetTop: 0};
    return {alto: getComputedStyle(document.documentElement).getPropertyValue("--alto").trim(),
            transform: document.body.style.transform,
            posHtml: getComputedStyle(document.documentElement).position,
            posBody: getComputedStyle(document.body).position,
            ovHtml: getComputedStyle(document.documentElement).overflow,
            scrollY: window.scrollY || window.pageYOffset || 0,
            // 0 = el pie termina justo en el borde de abajo del viewport visible (sin franja negra)
            sobra: Math.round((v.offsetTop || 0) + v.height - p.bottom)};
  }
,
        seguirAlFinal: seguirAlFinal
,
        subioAManoEstado: function(){ return {marca: ctx.subioAMano, gesto: gestoVivo()}; }
,
        gestoScroll: gestoScroll
,
        notiCheck: function(){
    var f = document.querySelector("#ctx .cswf"), i = f && f.querySelector("input[data-chk]");
    if(!f || !i) return null;
    var l = i.closest(".mchk"), t = f.querySelector(".mchktxt"), r = l.getBoundingClientRect(), ri = i.getBoundingClientRect();
    var cs = getComputedStyle(i), ct = getComputedStyle(t);
    return {etiqueta: t.textContent, nombre: i.getAttribute("data-chk"), tipo: i.type,
            marcado: i.checked, n: f.querySelectorAll("input").length,
            molde: l.className.split(" ").indexOf("mchk") >= 0,
            caja: [Math.round(ri.width), Math.round(ri.height)], acento: cs.accentColor,
            // el mismo verde de la paleta que usan los checkboxes de la seleccion (`#sellista input`)
            verde: getComputedStyle(document.documentElement).getPropertyValue("--verde").trim(),
            fuente: parseFloat(ct.fontSize), alineado: getComputedStyle(l).alignItems,
            // centrado vertical de verdad: el medio del check y el medio del texto, en la misma linea
            dy: Math.round((ri.top + ri.bottom) / 2 - (r.top + r.bottom) / 2),
            pie: (f.querySelector(".cswg") || {}).textContent};
  }
,
        notiTocar: function(v){
    var i = document.querySelector("#ctx .cswf input[data-chk]");
    if(!i) return false;
    i.checked = !!v;
    i.dispatchEvent(new Event("change", {bubbles: true}));
    return true;
  }
,
        menuVistas: function(){
    var h = $("hamb"), m = $("menuvistas"), caja = m.querySelector(".mmenu"), rh = h.getBoundingClientRect();
    var barras = [].map.call(h.querySelectorAll(".hamb i"), function(i){ var c = getComputedStyle(i);
      return {transform: c.transform, opacity: c.opacity, transicion: c.transitionDuration}; });
    var rc = caja.getBoundingClientRect(), rb = $("menuback").getBoundingClientRect(), rx = $("menux").getBoundingClientRect();
    return {abierto: menuVAbierto, on: h.classList.contains("on"), expandido: h.getAttribute("aria-expanded"),
            hamb: {izq: rh.left, der: rh.right, ancho: rh.width, alto: rh.height, arriba: rh.top}, barras: barras,
            capaVis: !m.classList.contains("oculta") && m.getBoundingClientRect().width > 0,
            caja: {izq: rc.left, der: rc.right, arriba: rc.top, abajo: rc.bottom, ancho: rc.width, alto: rc.height},
            back: {izq: rb.left, ancho: rb.width, alto: rb.height}, x: {der: rx.right, ancho: rx.width, alto: rx.height},
            items: [].map.call($("menulista").querySelectorAll("button"), function(b){ var r = b.getBoundingClientRect(), t = b.querySelector(".mvtxt");
              return {id: b.id, vis: r.width > 0 && r.height > 0, alto: Math.round(r.height), ancho: Math.round(r.width),
                      txt: t ? t.textContent : "", svg: !!b.querySelector("svg"),
                      fs: parseFloat(getComputedStyle(b).fontSize), fsTxt: t ? parseFloat(getComputedStyle(t).fontSize) : 0}; })};
  }
,
        menuVAbrir: menuVAbrir
,
        menuVCerrar: menuVCerrar
,
        persona: function(){
    var p = $("persona"), r = p.getBoundingClientRect(), s = getComputedStyle(p);
    return {svg: !!p.querySelector("svg"), ancho: Math.round(r.width), alto: Math.round(r.height), borde: s.borderTopWidth,
            bg: s.backgroundColor, bb: p.classList.contains("bb"), ajustes: !!$("ajustes")};
  }
,
        resaltar: resaltar
,
        menu: menu
,
        cerrarMenu: cerrarMenu
,
        citaDe: citaDe
,
        holdMs: HOLD_MS
,
        menuInfo: function(){
    if(!menuAbierto) return null;
    return {titulo: $("ctx").querySelector(".ctit") ? $("ctx").querySelector(".ctit").textContent : "",
            opciones: [].map.call($("ctx").querySelectorAll("button"), function(b){ return b.textContent; }),
            visible: !$("ctx").classList.contains("oculta"),
            dentro: (function(){ var r = $("ctx").getBoundingClientRect();
                                 return r.left >= 0 && r.top >= 0 &&
                                        r.right <= window.innerWidth && r.bottom <= window.innerHeight; })()};
  }
,
        menuEn: function(sel, n){
    var ns = document.querySelectorAll(sel);
    var nodo = ns[n || 0];
    if(!nodo) return false;
    var r = nodo.getBoundingClientRect();
    nodo.dispatchEvent(new MouseEvent("contextmenu", {bubbles: true, cancelable: true,
                                                      clientX: Math.round(r.left + 5),
                                                      clientY: Math.round(r.top + 5)}));
    return !!menuAbierto;
  }
,
        tocarMenu: function(texto){
    var bs = $("ctx").querySelectorAll("button");
    for(var i = 0; i < bs.length; i++)
      if((bs[i].textContent || "").indexOf(texto) >= 0){ bs[i].click(); return true; }
    return false;
  }
,
        tocarItem: function(sel){          // click sobre la n-esima fila tocable de los widgets
    var ns = document.querySelectorAll("#widgets [data-it]");
    if(typeof sel === "number") return ns[sel] ? (ns[sel].click(), true) : false;
    for(var i = 0; i < ns.length; i++)
      if((ns[i].textContent || "").indexOf(sel) >= 0){ ns[i].click(); return true; }
    return false;
  }
,
        render: render
,
        selTxViva: selTxViva
,
        selTxEstado: selTxEstado
,
        selTxSoltar: selTxSoltar
,
        renderYa: renderYa
,
        alFinalBoton: function(){ var b = $("alfinal"), r = b.getBoundingClientRect(), h = hist.getBoundingClientRect();
    var pie = $("pie").getBoundingClientRect(), cs = getComputedStyle(b);
    return {vis: b.classList.contains("vis") && r.height > 0, alPie: Math.round(pie.top - r.bottom),
            centro: Math.round((r.left + r.right) / 2 - (h.left + h.right) / 2),
            redondo: cs.borderRadius, svg: !!b.querySelector("svg"), color: cs.color}; }
,
        alFinalTocar: function(){ $("alfinal").click(); return hist.scrollTop; }
,
        alFinalMirar: function(){ return pintarAlFinal(); }
,
        leyendo: function(){ return leyendo; }
,
        hist: function(t){ return (ctx.msgsHist[normTema(t)] || []).map(function(m){
    return {id: m.id, tema: m.tema, clase: m.clase, texto: m.texto, iso: m.iso, audio: m.audio || null}; }); }
,
        charla: function(){ return ctx.msgs.map(function(m){
    return {id: m.id, tema: m.tema, clase: m.clase, texto: m.texto, iso: m.iso}; }); }
,
        limpiarChat: function(){ _hidratarCancelar(); _invalidarDedIdx(); _ctx.chatTabUltFetch = {};
                           _ctx.chatClearMap = {}; try{ localStorage.removeItem(_ctx.CHAT_CLEAR_LS); }catch(x){}
                           ctx.msgsHist = {}; ctx.msgsCom = []; ctx.msgsVivos = []; _ctx.chatIndex = null; _ctx.etagChat = {}; _ctx.chatReqSeq = {};
                           ctx.msgs = []; _ctx.nodoCache = {}; _ctx.vuelos = {}; _ctx.vuelosHidratando = {}; _ctx.vuelosHidratandoProm = {}; vueloTerminar(); render(); }
,
        perfCero: function(){ perf.nodos = perf.reusados = perf.sacados = perf.movidos = 0; }
,
        forzarRearmado: function(){ _hidratarCancelar(); _invalidarDedIdx(); _ctx._renderCompletoProximo = true; _ctx.nodoCache = {};
    if(lista) [].forEach.call(lista.querySelectorAll(".msg[data-clave]"), function(n){ n.dataset.firma = "x"; }); }
,
        enPanel: function(){ return lista ? lista.querySelectorAll(".msg:not(.vuelo)").length : -1; }
,
        msgsVivos: function(){ return ctx.msgsVivos.slice(); }
,
        tramos: function(){ return lista ? [].map.call(lista.querySelectorAll(".msg .hilo .tramo"), function(d){
    return {clase: d.className, texto: d.textContent, msg: (d.closest(".msg") || {}).id || ((d.closest(".msg") || {}).dataset || {}).id || ""}; }) : []; }

      }
    };
    Object.defineProperties(_mod, {
      CAPA_OPTICO_MAX: { get: function(){ return CAPA_OPTICO_MAX; }, set: function(val){ CAPA_OPTICO_MAX = val; }, enumerable: true },
      CITA_CHARS: { get: function(){ return CITA_CHARS; }, set: function(val){ CITA_CHARS = val; }, enumerable: true },
      HOLD_MS: { get: function(){ return HOLD_MS; }, set: function(val){ HOLD_MS = val; }, enumerable: true },
      HOLD_PX: { get: function(){ return HOLD_PX; }, set: function(val){ HOLD_PX = val; }, enumerable: true },
      MOLDE_SW: { get: function(){ return MOLDE_SW; }, set: function(val){ MOLDE_SW = val; }, enumerable: true },
      RE_URL: { get: function(){ return RE_URL; }, set: function(val){ RE_URL = val; }, enumerable: true },
      SVG_X: { get: function(){ return SVG_X; }, set: function(val){ SVG_X = val; }, enumerable: true },
      WSETS_DEBOUNCE: { get: function(){ return WSETS_DEBOUNCE; }, set: function(val){ WSETS_DEBOUNCE = val; }, enumerable: true },
      aplicandoVista: { get: function(){ return aplicandoVista; }, set: function(val){ aplicandoVista = val; }, enumerable: true },
      clavesW: { get: function(){ return clavesW; }, set: function(val){ clavesW = val; }, enumerable: true },
      posLocal: { get: function(){ return posLocal; }, set: function(val){ posLocal = val; }, enumerable: true },
      tecladoFisicoIpad: { get: function(){ return tecladoFisicoIpad; }, set: function(val){ tecladoFisicoIpad = val; }, enumerable: true },
      vistaOn: { get: function(){ return vistaOn; }, set: function(val){ vistaOn = val; }, enumerable: true },
      wsets: { get: function(){ return wsets; }, set: function(val){ wsets = val; }, enumerable: true }
    });
    return _mod;
  }

  root.FlosUiLayout = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
