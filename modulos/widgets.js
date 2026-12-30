// Fachada de widgets, cargador de modulos BOARD (Shopify), fetch, drag/swipe y eventos (Ola 1.5b, orden 7443).
// Delega cajas individuales a `widgets_cajas.js` y notificaciones/modales a `widgets_modales.js`.
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosWidgets y mantiene intacta su interfaz publica y `window.__agente`.
(function (root) {
  "use strict";

  function crear(ctx) {
    var $ = ctx.$, HOLD_MS = ctx.HOLD_MS, HOLD_PX = ctx.HOLD_PX, MOLDE_SW = ctx.MOLDE_SW, REPO = ctx.REPO, lan = ctx.lan;
    var activarPush = ctx.activarPush, alEnviar = ctx.alEnviar, anclaClavar = ctx.anclaClavar, anclaSoltar = ctx.anclaSoltar;
    var api = ctx.api, apiLan = ctx.apiLan, asegurarPestanasEnCurso = ctx.asegurarPestanasEnCurso, clonTicket = ctx.clonTicket;
    var docsPedir = ctx.docsPedir, esc = ctx.esc, fecha = ctx.fecha, guardarCache = ctx.guardarCache, guardarOrden = ctx.guardarOrden;
    var guardarWset = ctx.guardarWset, hoyBA = ctx.hoyBA, lanAnuncio = ctx.lanAnuncio, lisAbrirCuenta = ctx.lisAbrirCuenta;
    var mandar = ctx.mandar, mezclarOcultas = ctx.mezclarOcultas, modalMolde = ctx.modalMolde, moldeSwitch = ctx.moldeSwitch;
    var moldeSwitchReg = ctx.moldeSwitchReg, ocultoW = ctx.ocultoW, ordenarClaves = ctx.ordenarClaves, pintarFilaMotor = ctx.pintarFilaMotor;
    var podVistaPintar = ctx.podVistaPintar, refrescarCajas = ctx.refrescarCajas, render = ctx.render, repintarWidgets = ctx.repintarWidgets;
    var ruidoso = ctx.ruidoso, selDesdeWidgets = ctx.selDesdeWidgets, sistema = ctx.sistema, temaActivo = ctx.temaActivo;
    var tocarCopiar = ctx.tocarCopiar, vistaEs = ctx.vistaEs, wset = ctx.wset;

    var widgetsEl = $("widgets");
    var _ultWidHtml = null, _ultWidCuerpo = null;
    var diaVisto = hoyBA();
    var refrescando = false, refrescos = 0, refrescandoDesde = 0, REFRESCO_TRABADO_MS = 15000;

    // Puente interno entre `widgets.js`, `widgets_cajas.js` y `widgets_modales.js`
    var w = {
      cajas: null,
      modales: null,
      corto: function(t, n){ return w.modales.corto(t, n); },
      unaLinea: function(t, n){ return w.modales.unaLinea(t, n); },
      abrirModal: function(o){ return abrirModal(o); },
      cerrarModal: function(){ return w.modales.cerrarModal(); },
      modalAbierto: function(){ return w.modales.modalAbierto; },
      pintarWidgets: function(d, err){ return pintarWidgets(d, err); },
      refrescando: function(){ return refrescando; }
    };
    var C = w.cajas = root.FlosWidgetsCajas.crear(ctx, w);
    var M = w.modales = root.FlosWidgetsModales.crear(ctx, w);

    // 7445 {noche-marca-flos-1-web}: sanea etiquetas visibles de marca vieja en fachada de widgets/modales
    // sin alterar claves tecnicas, payloads ni contratos (`window.__agente`, `localStorage`, IDs de modelos).
    function _sanearMarcaTxt(t){
      if(!t) return t;
      return String(t)
        .replace(/^server\s*·\s*claudio$/i, "server · FLOS")
        .replace(/^cuenta de claude:\s*/i, "cuenta ")
        .replace(/\bpasar el agente a esta cuenta\b/gi, "pasar FLOS a esta cuenta")
        .replace(/\blo que esta corriendo ahora con claude\b/gi, "lo que esta corriendo ahora con el motor principal")
        .replace(/\b(el|del|al)\s+agente\b/gi, function(_, p){
          var l = p.toLowerCase();
          return l === "del" ? "de FLOS" : l === "al" ? "a FLOS" : "FLOS";
        })
        .replace(/\bvuelve a claude\b/gi, "vuelve al motor principal")
        .replace(/\bsin claude\b/gi, "sin motor principal");
    }
    function _sanearMarcaHtml(h){
      if(!h) return h;
      return String(h)
        .replace(/<span class="g">agente<\/span>/gi, '<span class="g">FLOS</span>')
        .replace(/<span class="g">cuenta claude<\/span>/gi, '<span class="g">cuenta</span>')
        .replace(/\bpasar el agente a esta cuenta\b/gi, "pasar FLOS a esta cuenta");
    }
    function _sanearModal(m){
      if(!m || typeof m !== "object") return m;
      if(m.titulo) m.titulo = _sanearMarcaTxt(m.titulo);
      if(m.cuerpo) m.cuerpo = _sanearMarcaHtml(_sanearMarcaTxt(m.cuerpo));
      if(Array.isArray(m.acciones)){
        for(var i = 0; i < m.acciones.length; i++){
          if(Array.isArray(m.acciones[i]) && typeof m.acciones[i][0] === "string")
            m.acciones[i][0] = _sanearMarcaTxt(m.acciones[i][0]);
        }
      }
      return m;
    }
    function modalDe(o){ return _sanearModal(M.modalDe(o)); }
    function pintarModal(m){ return M.pintarModal(_sanearModal(m)); }
    function abrirModal(o){
      M.abrirModal(o);
      var mt = $("mtitulo"), mc = $("mcuerpo"), ma = $("macc");
      if(mt && mt.textContent){
        var nt = _sanearMarcaTxt(mt.textContent);
        if(nt !== mt.textContent) mt.textContent = nt;
      }
      if(mc && mc.innerHTML){
        var nc = _sanearMarcaHtml(mc.innerHTML);
        if(nc !== mc.innerHTML) mc.innerHTML = nc;
      }
      if(ma){
        var bs = ma.querySelectorAll("button");
        for(var i = 0; i < bs.length; i++){
          var nb = _sanearMarcaTxt(bs[i].textContent || "");
          if(nb !== bs[i].textContent) bs[i].textContent = nb;
        }
      }
    }

// ---------- el board por modulos (orden 1793, 2026-09-16: "como las secciones de shopify") ----------
var MODULOS = ["gasto", "agent", "sombra", "seguidores", "igcola", "claves", "madrugada", "cadenas", "inversiones", "standup"];
var MOD_DATOS = {gasto: "gasto", agent: "agente"};
var MOD_TITULOS = {agent: "queue", gasto: "MODELS"};
var mods = {}, modsVer = {}, modsTimers = {}, modsError = {}, modCargando = null, modsCargas = 0;
var visibleForzada = false;

var RE_COMILLAS = /"/g, RE_HTTP_404 = /404/;

function gridFr(cols){
  if(!cols || !cols.length) return "";
  var out = new Array(cols.length);
  for(var i = 0; i < cols.length; i++){
    var celdas = cols[i], n = 2;
    if(celdas){
      for(var j = 0; j < celdas.length; j++){
        var len = String(celdas[j] == null ? "" : celdas[j]).length;
        if(len > n) n = len;
      }
    }
    out[i] = i === 0 ? "minmax(0," + n + "fr)" : n + "fr";
  }
  return out.join(" ");
}
function _esTipoIgValido(t){ return t === "follow" || t === "unfollow"; }
function limpiarIgCola(iw){
  if(!iw || typeof iw !== "object") return iw;
  if(Array.isArray(iw.frenos)){
    for(var i = 0; i < iw.frenos.length; i++){
      if(!_esTipoIgValido(iw.frenos[i])){
        iw.frenos = iw.frenos.filter(_esTipoIgValido);
        break;
      }
    }
  }
  if(Array.isArray(iw.tabla)){
    for(var j = 0; j < iw.tabla.length; j++){
      var tj = (iw.tabla[j] && (iw.tabla[j].tipo || iw.tabla[j].que)) || "";
      if(!_esTipoIgValido(tj)){
        iw.tabla = iw.tabla.filter(function(f){ return _esTipoIgValido((f && (f.tipo || f.que)) || ""); });
        break;
      }
    }
  }
  return iw;
}
var _repTmp = null;
var BOARD = {
  contrato: 1,
  registrar: function(clave, modApi){
    if(clave === "igcola" && modApi){
      var origRecibir = modApi.recibir, origHtml = modApi.html, origPintar = modApi.pintar;
      if(typeof origRecibir === "function"){
        modApi.recibir = function(j){
          if(j && j.igcola) limpiarIgCola(j.igcola);
          return origRecibir.call(this, j);
        };
      }
      if(typeof origHtml === "function"){
        modApi.html = function(iw){ return origHtml.call(this, limpiarIgCola(iw)); };
      }
      if(typeof origPintar === "function"){
        modApi.pintar = function(iw, nodo){ return origPintar.call(this, limpiarIgCola(iw), nodo); };
      }
    }
    mods[clave] = modApi; delete modsError[clave]; modsCargas++;
  },
  esc: esc, it: C.it, caja: C.caja, vacio: C.vacio, wset: wset, limFilas: C.limFilas, corto: M.corto, pad: C.pad, fmtTiempo: C.fmtTiempo,
  gridFr: gridFr,
  barraUso: C.barraUso, moldeSwitch: moldeSwitch, moldeSwitchReg: moldeSwitchReg,
  moldeSwitchSacar: function(nombre){ delete MOLDE_SW[nombre]; },
  modalMolde: modalMolde,
  pedir: function(ruta, opts){ return docsPedir(ruta, opts); },
  tocarCopiar: tocarCopiar,
  abrirCuenta: function(c){ return lisAbrirCuenta(c); },
  repintarWidgets: repintarWidgets,
  lan: function(){ return !!lan.base; },
  visible: function(){ return !document.hidden || visibleForzada; },
  bajar: function(arch, etag){
    if(!lan.base) return Promise.reject(new Error("sin lan"));
    return apiLan("GET", "/repos/" + REPO + "/contents/" + arch, null, etag || null, "application/vnd.github.raw+json").then(function(r){
      if(arch === "igcola.json" && r && r.json && r.json.igcola) limpiarIgCola(r.json.igcola);
      return r;
    });
  },
  datos: function(clave, v){
    if(v){ ctx.widDatos = ctx.widDatos || {}; ctx.widDatos[clave] = clave === "igcola" ? limpiarIgCola(v) : v; }
    if(clave === "agente" || clave === "agent"){
      asegurarPestanasEnCurso();
      if(!ctx.renderando && typeof refrescarCajas === "function") refrescarCajas();
    }
  },
  anclado: function(fn){ anclaClavar(); try{ return fn(); } finally{ anclaSoltar(); } },
  mandarAparte: function(cmd, tema){
    ctx.mandarAparte = true;
    try{ return mandar(cmd, tema || "flos", false); }
    finally{ ctx.mandarAparte = false; }
  },
  reemplazar: function(nodo, html){
    if(!nodo || !nodo.parentNode) return null;
    _ultWidHtml = null; _ultWidCuerpo = null;
    var t = _repTmp || (_repTmp = document.createElement("div"));
    t.innerHTML = html;
    var n = t.firstElementChild;
    if(!n){ t.textContent = ""; nodo.parentNode.removeChild(nodo); return null; }
    nodo.parentNode.replaceChild(n, nodo);
    if(t.firstChild) t.textContent = "";
    return n;
  },
  cada: function(ms, fn){
    var id = setInterval(fn, ms);
    if(modCargando) (modsTimers[modCargando] = modsTimers[modCargando] || []).push(id);
    return id;
  },
  parar: function(id){ clearInterval(id); }
};

function colaReanudar(){
  var m = mods.agent;
  if(m && m.reanudar){ try{ m.reanudar(); }catch(x){} }
}
function colaVieja(){
  try{ var m = mods && mods.agent; return !!(m && m.vivo && m.vivo().viejo); }catch(x){ return false; }
}
function modUrl(clave, v){ return "widgets/" + clave + ".js?v=" + encodeURIComponent(v || verWebCorta()); }
function verWebCorta(){ return (ctx.verWeb || ctx.verEmbebida || "0").split("/")[0]; }
function modScript(url){
  return new Promise(function(res, rej){
    var e = document.createElement("script");
    e.src = url; e.async = false;
    e.onload = function(){ e.onload = e.onerror = null; if(e.parentNode) e.parentNode.removeChild(e); res(); };
    e.onerror = function(){ e.onload = e.onerror = null; if(e.parentNode) e.parentNode.removeChild(e); rej(new Error("no cargo " + url)); };
    document.head.appendChild(e);
  });
}
function cargarModulo(clave, v){
  var url = modUrl(clave, v);
  modCargando = clave;
  var p = location.protocol === "file:" ? modScript(url)
        : Promise.resolve().then(function(){ return import("./" + url); }).catch(function(){ return modScript(url); });
  return p.then(function(){ modsVer[clave] = v || verWebCorta(); },
                function(e){ modsError[clave] = e.message || "no cargo"; })
          .then(function(){ modCargando = null; });
}
function cargarModulos(v){
  return MODULOS.reduce(function(p, clave){
    return p.then(function(){ return mods[clave] ? null : cargarModulo(clave, v); });
  }, Promise.resolve()).then(function(){ if(ctx.widDatos) repintarWidgets(); });
}
function soltarMod(clave){
  (modsTimers[clave] || []).forEach(function(id){ clearInterval(id); });
  delete modsTimers[clave];
  var m = mods[clave];
  delete mods[clave];
  if(m && m.destruir){ try{ m.destruir(); }catch(x){} }
}
function modDatos(clave){
  var d = (ctx.widDatos || {})[MOD_DATOS[clave] || clave] || {};
  return clave === "igcola" ? limpiarIgCola(d) : d;
}
function modHtml(clave){
  var m = mods[clave];
  if(m) return m.html(modDatos(clave));
  return C.caja(MOD_TITULOS[clave] || clave, "", modsError[clave] ? '<span class="r">' + esc(modsError[clave]) + "</span>"
                                            : C.vacio("cargando..."), false, clave);
}
function repintarMod(clave, v){
  _ultWidHtml = null; _ultWidCuerpo = null;
  anclaClavar();
  soltarMod(clave);
  return cargarModulo(clave, v).then(function(){
    var m = mods[clave];
    if(m && m.vista){ var c = document.getElementById(m.vista); if(c) m.abrir(c, false); }
    else{
      var nodo = document.querySelector('#widgets [data-w="' + clave + '"]');
      if(nodo && m) m.pintar(modDatos(clave), nodo);
      else repintarWidgets();
    }
    anclaSoltar();
    return !!mods[clave];
  });
}
function swapCss(v){
  var vieja = $("cssppal");
  var viejaTema = $("csstema");
  if(!vieja) return Promise.resolve(false);
  anclaClavar();
  return new Promise(function(res){
    var n = document.createElement("link");
    n.rel = "stylesheet";
    n.href = "estilos.css?v=" + encodeURIComponent(v);
    vieja.id = "cssviejo";
    if(viejaTema){
      var actualTema = (M.temaActual === "nuevo" ? "tema-nuevo.css" : "tema-facu.css") + "?v=" + encodeURIComponent(v);
      viejaTema.setAttribute("href", actualTema);
    }
    var hecho = false;
    var listo = function(){
      if(hecho) return;
      hecho = true;
      n.onload = n.onerror = null;
      if(vieja.parentNode) vieja.parentNode.removeChild(vieja);
      n.id = "cssppal";
      anclaSoltar();
      res(true);
    };
    n.onload = listo;
    n.onerror = listo;
    vieja.parentNode.insertBefore(n, vieja.nextSibling);
  });
}

function _aplicarWidHtml(html){
  var panelW = $("panel-widgets"), y = panelW ? panelW.scrollTop : 0;
  widgetsEl.innerHTML = html;
  _ultWidHtml = html;
  if(panelW) panelW.scrollTop = y;
}
function pintarWidgets(d, err){
  var hayDatosNuevos = !!d;
  if(!d && !ctx.widDatos){
    _ultWidHtml = null; _ultWidCuerpo = null;
    widgetsEl.innerHTML = C.caja("widgets", "", err ? '<span class="r">' + esc(err) + "</span>" : C.vacio("cargando..."));
    return;
  }
  if(d) ctx.widDatos = d;
  d = ctx.widDatos;
  if(d && d.igcola) limpiarIgCola(d.igcola);
  if(d && C.ticFresco){
    var mantuvoAlguno = false;
    for(var kt in C.ticFresco.d){
      if(C.ticDebeMantenerFresco(C.ticFresco.d[kt], d[kt])){
        d[kt] = C.ticFresco.d[kt];
        mantuvoAlguno = true;
      }
    }
    if(!mantuvoAlguno && Date.now() - C.ticFresco.t >= C.TIC_HOLD){
      C.ticFresco = null;
      C.ticAviso = null;
    }
  }
  C.resetItems();
  var t0 = fecha(d.ts);
  var edad = t0 ? C.haceSeg((Date.now() - t0) / 1000) : "?";
  var srvDatos = d.server || {};
  if(srvDatos && /^claudio$/i.test(String(srvDatos.host || ""))){
    srvDatos = Object.assign({}, srvDatos, {host: "FLOS"});
  }
  var partes = [
    ["server", _sanearMarcaHtml(C.cajaServer(srvDatos))],
    ["gasto", modHtml("gasto")],
    ["salud", C.cajaSalud(d.salud || {})],
    ["agent", modHtml("agent")],
    ["verificaciones", C.cajaVerif(d.verificaciones || {})],
    ["tickets_cx", C.cajaTicCX(d.tickets_cx || {})],
    ["tickets_mvp", C.cajaTicMVP(d.tickets_mvp || {})],
    ["tickets_qa", C.cajaTicQA(d.tickets_qa || {})],
    ["sombra", modHtml("sombra")],
    ["propuestas", C.cajaPropuestas(d.propuestas || [])],
    ["podcast", C.cajaPodcast(d.podcast || {})],
    ["dj", C.cajaDj(d.dj || {})],
    ["mail", C.cajaMail(d.mail || {})],
    ["que_ver", C.cajaQueVer(d.que_ver || {})],
    ["salud_personal", d.salud_personal ? C.cajaSaludPersonal(d.salud_personal) : ""],
    ["seguidores", d.seguidores ? modHtml("seguidores") : ""],
    ["igcola", d.igcola ? modHtml("igcola") : ""],
    ["madrugada", d.madrugada ? modHtml("madrugada") : ""],
    ["cadenas", ""],
    ["inversiones", d.inversiones ? modHtml("inversiones") : ""],
    ["standup", d.standup ? modHtml("standup") : ""],
    ["reglas", d.reglas ? C.cajaReglas(d.reglas) : ""]
  ];
  var mapa = {}, hay = [];
  for(var pi0 = 0; pi0 < partes.length; pi0++){
    if(partes[pi0][1]){ mapa[partes[pi0][0]] = partes[pi0][1]; hay.push(partes[pi0][0]); }
  }
  ctx.clavesW = ordenarClaves(hay);
  var ocultas = [], visiblesHtml = [];
  for(var ci = 0; ci < ctx.clavesW.length; ci++){
    var ck = ctx.clavesW[ci];
    if(ocultoW(ck)) ocultas.push(ck);
    else visiblesHtml.push(mapa[ck]);
  }
  var ocultasHtml = "";
  if(ocultas.length){
    var ocBuf = new Array(ocultas.length);
    for(var oi = 0; oi < ocultas.length; oi++){
      var oc = esc(ocultas[oi]);
      var ocTit = esc(MOD_TITULOS[ocultas[oi]] || ocultas[oi]);
      ocBuf[oi] = '<button class="wbtn oc" type="button" data-mostrar="' + oc + '" title="volver a mostrarlo">' + ocTit + "</button>";
    }
    ocultasHtml = " · ocultos: " + ocBuf.join(" ");
  }
  var visJoined = visiblesHtml.join("");
  var cuerpoHtml = visJoined + "\0" + ocultasHtml;
  var pieInner = "datos de hace " + edad +
          (err ? ' · <span class="r">' + esc(err) + "</span>" : "") + ocultasHtml;
  var html = visJoined + '<div class="caja pie"><div class="cuerpo g">' + pieInner + "</div></div>";
  if(hayDatosNuevos || err || cuerpoHtml !== _ultWidCuerpo || !widgetsEl.childElementCount){
    _aplicarWidHtml(html);
    _ultWidCuerpo = cuerpoHtml;
    if(typeof vistaEs === "function" && vistaEs("podcast")) podVistaPintar();
  } else {
    if(html !== _ultWidHtml){
      var pieEl = widgetsEl.lastElementChild;
      var pieC = pieEl && pieEl.classList.contains("pie") ? pieEl.firstElementChild : null;
      if(pieC){
        if(!err && !ocultasHtml) pieC.textContent = pieInner;
        else pieC.innerHTML = pieInner;
        _ultWidHtml = html;
      } else {
        _aplicarWidHtml(html);
      }
    }
    if(typeof vistaEs === "function" && vistaEs("podcast")) podVistaPintar();
  }
  C.pintarNodos(d.nodos);
  M.pintarAvisos();
  if(!ctx.renderando && typeof refrescarCajas === "function") refrescarCajas();
}

function refrescarWidgets(clave){
  if(refrescando && Date.now() - refrescandoDesde < REFRESCO_TRABADO_MS) return Promise.resolve();
  refrescando = true; refrescandoDesde = Date.now(); refrescos++;
  var selRef = '#widgets [data-ref="' + (clave || "").replace(RE_COMILLAS, "") + '"]';
  var b = document.querySelector(selRef);
  if(b) b.classList.add("girando");
  ctx.etagWid = null;
  if(clave === "agent") colaReanudar();
  if(clave && mods[clave] && typeof mods[clave].pedir === "function"){ try{ mods[clave].pedir(); }catch(x){} }
  function listo(){
    refrescando = false;
    var n = (b && b.isConnected) ? b : document.querySelector(selRef);
    if(n) n.classList.remove("girando");
  }
  if(C.ticEsCaja(clave) && lan.base){
    return C.ticketsFresco("[↻]", true).then(function(ok){
      return ok ? undefined : cargarWidgets(true);
    }).catch(function(e){
      if(ruidoso(e)) pintarWidgets(null, e.message);
    }).then(listo, function(e){ listo(); throw e; });
  }
  return cargarWidgets(true).catch(function(e){
    if(ruidoso(e)) pintarWidgets(null, e.message);
  }).then(listo, function(e){ listo(); throw e; });
}

var etagVot = null, votJsonUlt = 0;
function cargarVotaciones(){
  votJsonUlt = Date.now();
  return api("GET", "/repos/" + REPO + "/contents/votaciones.json", null, etagVot,
             "application/vnd.github.raw+json").then(function(r){
    if(r.status === 304) return;
    etagVot = r.etag;
    selDesdeWidgets(r.json);
  }).catch(function(e){ if(e && RE_HTTP_404.test(e.message || "")) return; throw e; });
}

var widEnVuelo = null, widSeq = 0;
function cargarWidgets(fresco){
  if(!fresco && widEnVuelo) return widEnVuelo;
  ctx.widUlt = Date.now();
  var seq = ++widSeq;
  var q = fresco && lan.base ? "?fresco=1" : "";
  var p = api("GET", "/repos/" + REPO + "/contents/widgets.json" + q, null, fresco ? null : ctx.etagWid,
             "application/vnd.github.raw+json").then(function(r){
    if(seq < widSeq) return;
    if(r.status === 304){ pintarWidgets(null); return; }
    var j = r.json;
    if(!fresco && j && ctx.widDatos && j.ts && ctx.widDatos.ts){
      var tj = fecha(j.ts), tw = fecha(ctx.widDatos.ts);
      if(tj && tw && tj < tw) return;
    }
    var ahoraW = Date.now();
    if(j) C.ticClaves().forEach(function(c){ if(j[c]) j[c]._recibido_ms = ahoraW; });
    ctx.etagWid = r.etag;
    lanAnuncio(j);
    if(j && j.motor){
      ctx.cfgMotor = j.motor;
      if($("tab-motor-fila")) pintarFilaMotor();
    }
    selDesdeWidgets(j);
    pintarWidgets(j);
    asegurarPestanasEnCurso();
  });
  if(!fresco){
    widEnVuelo = p.then(function(v){ widEnVuelo = null; return v; }, function(e){ widEnVuelo = null; throw e; });
    return widEnVuelo;
  }
  return p;
}

// ---------- arrastrar una caja para reordenarla ----------
var ARR_PX = 5;
var arrW = null, arrUlt = 0, arrHold = null, arrTocado = null;
function cajaDeHeader(target){
  if(!target || !target.closest) return null;
  if(target.closest(".wbtn")) return null;
  var t = target.closest(".caja > .tit");
  if(!t) return null;
  var c = t.parentNode;
  return c && c.dataset && c.dataset.w ? c : null;
}
function arrEmpezar(nodo, y){
  if(arrW) return;
  var r = nodo.getBoundingClientRect();
  var ph = document.createElement("div");
  ph.className = "caja fantasma";
  ph.style.height = r.height + "px";
  nodo.parentNode.insertBefore(ph, nodo);
  nodo.classList.add("arrastrando");
  nodo.style.position = "fixed";
  nodo.style.left = r.left + "px";
  nodo.style.top = r.top + "px";
  nodo.style.width = r.width + "px";
  nodo.style.zIndex = "60";
  arrW = {clave: nodo.dataset.w, nodo: nodo, ph: ph, dy: y - r.top};
  document.body.classList.add("arrastrando-w");
}
function arrMover(y){
  if(!arrW) return;
  arrW.nodo.style.top = (y - arrW.dy) + "px";
  var hijos = widgetsEl.children, ultimo = null;
  for(var i = 0; i < hijos.length; i++){
    var c = hijos[i];
    if(c === arrW.nodo || c === arrW.ph || !c.dataset || !c.dataset.w) continue;
    ultimo = c;
    var r = c.getBoundingClientRect();
    if(y < r.top + r.height / 2){
      if(arrW.ph.nextSibling !== c) widgetsEl.insertBefore(arrW.ph, c);
      return;
    }
  }
  if(ultimo && arrW.ph.previousSibling !== ultimo) widgetsEl.insertBefore(arrW.ph, ultimo.nextSibling);
}
function arrSoltar(){
  if(!arrW) return;
  var a = arrW; arrW = null; arrUlt = Date.now();
  document.body.classList.remove("arrastrando-w");
  a.nodo.classList.remove("arrastrando");
  a.nodo.removeAttribute("style");
  a.ph.parentNode.insertBefore(a.nodo, a.ph);
  a.ph.parentNode.removeChild(a.ph);
  var vis = [], chW = widgetsEl.children;
  for(var wi = 0; wi < chW.length; wi++){
    var wk = chW[wi].dataset && chW[wi].dataset.w;
    if(wk) vis.push(wk);
  }
  guardarOrden(mezclarOcultas(vis), true);
}
function arrCancelarHold(){ if(arrHold){ clearTimeout(arrHold); arrHold = null; } arrTocado = null; }

// ---------- swipe de `que ver` ----------
var qvSw = null, qvUlt = 0;
function qvMandar(msg, intentos){
  if(ctx.enviando && intentos > 0){ setTimeout(function(){ qvMandar(msg, intentos - 1); }, 700); return; }
  mandar(msg, "flos", true);
}
function qvAplicar(fila, accion, dir){
  if(!fila || fila.classList.contains("chau")) return false;
  var id = fila.dataset.qv, inn = fila.querySelector(".qvin");
  C.qvOcultar(id);
  fila.classList.add("suelta", dir > 0 ? "der" : "izq");
  fila.classList.remove(dir > 0 ? "izq" : "der");
  fila.style.maxHeight = fila.offsetHeight + "px";
  if(inn) inn.style.transform = "translateX(" + (dir > 0 ? "" : "-") + "110%)";
  void fila.offsetHeight;
  fila.classList.add("chau");
  setTimeout(function(){ if(!arrW) pintarWidgets(null); }, 420);
  try{ qvMandar("que ver " + (accion === "visto" ? "visto " : "no ") + id, 8); }catch(x){}
  return true;
}
function qvVolver(fila, inn){
  inn = inn || fila.querySelector(".qvin");
  fila.classList.add("suelta");
  if(inn) inn.style.transform = "";
  setTimeout(function(){ fila.classList.remove("suelta", "der", "izq", "listo"); }, 200);
}

    function init() {
setInterval(function(){
  var h = hoyBA();
  if(h === diaVisto) return;
  diaVisto = h;
  if(typeof render === "function") render();
}, 15000);
$("nodos").addEventListener("click", C.abrirNodo);
$("nodos").addEventListener("keydown", function(e){
  if(e.key === "Enter" || e.key === " "){ e.preventDefault(); C.abrirNodo(e); }
});
$("campana").addEventListener("click", function(){ if(M.campanaAbierta) M.cerrarCampana(); else M.abrirCampana(); });
$("nfondo").addEventListener("click", M.cerrarCampana);
$("nlista").addEventListener("click", function(e){
  var t = e.target.closest && e.target.closest("[data-nsol],[data-ncerrar],[data-nnoera],[data-ntodas],[data-nresp],[data-nabrir]");
  if(!t) return;
  if(t.hasAttribute("data-nsol")){ M.campanaSolapa = t.dataset.nsol === "todo" ? "todo" : "accion"; M.pintarListaNotis(); return; }
  if(t.hasAttribute("data-ncerrar")){ M.marcarLeidos(String(t.dataset.ncerrar).split(",")); return; }
  if(t.hasAttribute("data-nnoera")){
    var idsNo = String(t.dataset.nnoera).split(",").filter(Boolean);
    var nidNo = t.dataset.nid || idsNo[0] || "";
    var nObj = M.notiPorId(nidNo);
    M.notiInnecesaria({
      id: nidNo,
      ref: nidNo,
      ids: idsNo,
      texto: nObj ? (nObj.texto || "") : "",
      titulo: nObj ? M.tituloNoti(nObj) : "",
      tema: nObj ? M.temaNoti(nObj) : "flos",
      canal: "campana"
    });
    return;
  }
  if(t.hasAttribute("data-ntodas")){
    var ns = M.notisNoLeidas();
    var ids = M.campanaSolapa === "todo" ? ns.map(function(n){ return n.id; })
            : M.notisAccion(ns).reduce(function(a, g){ return a.concat(g.ids); }, []);
    M.marcarLeidos(ids); M.cerrarCampana(); return;
  }
  if(t.hasAttribute("data-nresp")){
    var id = t.dataset.nresp;
    M.cerrarCampana();
    if(M.abrirNoti(id)){ var c = $("notiresp"); if(c) c.focus(); }
    return;
  }
  var id2 = t.dataset.nabrir; M.cerrarCampana(); M.abrirNoti(id2);
});
try {
  var _t = localStorage.getItem(M.TEMA_LS);
  if(_t === "nuevo" || _t === "facu") M.temaActual = _t;
} catch(x){}
$("persona").addEventListener("click", M.abrirPersona);
document.addEventListener("keydown", function(e){
  if(e.target && e.target.id === "notiresp" && e.key === "Enter" && (e.metaKey || e.ctrlKey)){
    e.preventDefault();
    var bs = $("macc").querySelectorAll("button");
    if(bs[0]) bs[0].click();
  }
});
window.__board = BOARD;
widgetsEl.addEventListener("pointerdown", function(e){
  if(e.pointerType === "touch" || e.button !== 0) return;
  var c = cajaDeHeader(e.target);
  if(!c) return;
  var y0 = e.clientY, listo = false;
  function mover(ev){
    if(!listo){
      if(Math.abs(ev.clientY - y0) < ARR_PX) return;
      listo = true;
      arrEmpezar(c, y0);
    }
    arrMover(ev.clientY);
    ev.preventDefault();
  }
  function fin(){
    document.removeEventListener("pointermove", mover);
    document.removeEventListener("pointerup", fin);
    document.removeEventListener("pointercancel", fin);
    if(listo) arrSoltar();
  }
  document.addEventListener("pointermove", mover);
  document.addEventListener("pointerup", fin);
  document.addEventListener("pointercancel", fin);
});
widgetsEl.addEventListener("touchstart", function(e){
  qvSw = null;
  arrCancelarHold();
  if(e.touches.length !== 1) return;
  var t = e.touches[0];
  var f = e.target.closest && e.target.closest(".qv");
  if(f && !f.classList.contains("chau")){
    qvSw = {fila: f, inn: null, x: t.clientX, y: t.clientY, dx: 0, lado: false, ancho: 0};
  }
  if(arrW) return;
  var c = cajaDeHeader(e.target);
  if(!c) return;
  arrTocado = {nodo: c, x: t.clientX, y: t.clientY};
  arrHold = setTimeout(function(){
    arrHold = null;
    if(!arrTocado) return;
    arrEmpezar(arrTocado.nodo, arrTocado.y);
    try{ if(navigator.vibrate) navigator.vibrate(8); }catch(x){}
  }, HOLD_MS);
}, {passive: true});
widgetsEl.addEventListener("touchmove", function(e){
  var p = e.touches[0];
  if(!p) return;
  var s = qvSw;
  if(s && !arrW){
    var dx = p.clientX - s.x, dy = p.clientY - s.y;
    if(!s.lado){
      if(Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)){ qvSw = null; }
      else if(Math.abs(dx) >= 10){
        s.lado = true;
        s.ancho = s.fila.offsetWidth || 1;
        s.inn = s.fila.querySelector(".qvin");
        s.fila.classList.remove("suelta");
      }
    }
    if(s.lado){
      e.preventDefault();
      s.dx = dx;
      s.fila.classList.toggle("der", dx > 0);
      s.fila.classList.toggle("izq", dx < 0);
      s.fila.classList.toggle("listo", Math.abs(dx) >= s.ancho * C.QV_UMBRAL);
      if(s.inn) s.inn.style.transform = "translateX(" + dx + "px)";
    }
  }
  if(arrHold && arrTocado &&
     (Math.abs(p.clientX - arrTocado.x) > HOLD_PX || Math.abs(p.clientY - arrTocado.y) > HOLD_PX)){
    arrCancelarHold();
    return;
  }
  if(arrW){ arrMover(p.clientY); e.preventDefault(); }
}, {passive: false});
["touchend", "touchcancel"].forEach(function(ev){
  widgetsEl.addEventListener(ev, function(){
    var s = qvSw; qvSw = null;
    if(s && s.lado){
      qvUlt = Date.now();
      if(ev === "touchend" && Math.abs(s.dx) >= s.ancho * C.QV_UMBRAL)
        qvAplicar(s.fila, s.dx > 0 ? "visto" : "no", s.dx > 0 ? 1 : -1);
      else qvVolver(s.fila, s.inn);
    }
    arrCancelarHold();
    if(arrW) arrSoltar();
  }, {passive: true});
});
widgetsEl.addEventListener("click", function(e){
  if(Date.now() - arrUlt < 300){ e.stopPropagation(); return; }
  if(!e.target || !e.target.closest) return;
  var btn = e.target.closest("button");
  if(e.target.closest('.caja[data-w^="tickets_"]') &&
     !(btn && (btn.hasAttribute("data-ref") || btn.hasAttribute("data-ocultar") || btn.hasAttribute("data-set")))) C.ticketsFresco("toque");
  if(Date.now() - qvUlt < 400){ e.stopPropagation(); e.preventDefault(); return; }
  if(btn){
    if(btn.hasAttribute("data-qvacc")){ qvAplicar(btn.closest(".qv"), btn.dataset.qvacc, btn.dataset.qvacc === "visto" ? 1 : -1); return; }
    if(btn.hasAttribute("data-mostrar")){ guardarWset(btn.dataset.mostrar, "oculto", false); return; }
    if(btn.hasAttribute("data-push")){ activarPush(); return; }
    if(btn.hasAttribute("data-esc")){ M.escribirWidget(btn.dataset.esc); return; }
    if(btn.hasAttribute("data-ref")){ refrescarWidgets(btn.dataset.ref); return; }
    if(btn.hasAttribute("data-set")){ M.abrirSets(btn.dataset.set); return; }
    if(btn.hasAttribute("data-ocultar")){ guardarWset(btn.dataset.ocultar, "oculto", true); return; }
  }
  var fold = e.target.closest("[data-fold]") ||
             (!btn && !e.target.closest("a,input,select,textarea,[data-it]") && cajaDeHeader(e.target));
  if(fold){
    var fk = fold.dataset.fold || fold.dataset.w;
    guardarWset(fk, "plegado", !wset(fk, "plegado"));
    return;
  }
  if(btn){
    if(btn.hasAttribute("data-pod")){ C.podAbierto = !C.abiertoPod(); pintarWidgets(null); return; }
    if(btn.hasAttribute("data-prop-ok")){
      var pOk = C.propBuscar(btn.dataset.propOk);
      if(pOk) C.propActuar(pOk, "aprobar");
      return;
    }
    if(btn.hasAttribute("data-prop-no")){
      var pNo = C.propBuscar(btn.dataset.propNo);
      if(pNo) C.propActuar(pNo, "descartar");
      return;
    }
    if(btn.hasAttribute("data-msg")){
      btn.disabled = true;
      btn.classList.add("hecho", "confirmando");
      alEnviar((ctx.accMandarFn || mandar)(btn.dataset.msg, temaActivo(), true), function(ok, r){
        btn.classList.remove("confirmando");
        if(ok){ setTimeout(function(){ btn.disabled = false; btn.classList.remove("hecho"); }, 1500); return; }
        btn.classList.remove("hecho");
        btn.disabled = false;
        sistema("no salió (" + ((r && r.motivo) || "error") + ")", "error");
      });
      return;
    }
  }
  var tk = e.target.closest("[data-ticket]");
  if(tk){ e.stopPropagation(); clonTicket(tk.dataset.ticket); return; }
  var n = e.target.closest("[data-it]");
  if(n && C.itemsW[n.dataset.it]) abrirModal(C.itemsW[n.dataset.it]);
});
$("mfondo").addEventListener("click", M.cerrarModal);
$("mcerrar").addEventListener("click", M.cerrarModal);
$("mcuerpo").addEventListener("keydown", function(e){
  if(e.target.id !== "spcarga" || e.key !== "Enter" || e.shiftKey || e.isComposing) return;
  e.preventDefault();
  var b = $("macc").querySelector("button.principal");
  if(b) b.click();
});
    }

    var _mod = {
      init: init,
      abrirModal: abrirModal,
      actuar: M.actuar,
      alternarTema: M.alternarTema,
      aplicarTema: M.aplicarTema,
      cargarModulos: cargarModulos,
      cargarVotaciones: cargarVotaciones,
      cargarWidgets: cargarWidgets,
      cerrarCampana: M.cerrarCampana,
      cerrarModal: M.cerrarModal,
      citaNoti: M.citaNoti,
      colaReanudar: colaReanudar,
      colaVieja: colaVieja,
      corto: M.corto,
      cuentasConocidas: C.cuentasConocidas,
      estadosConocidos: C.estadosConocidos,
      fmtTiempo: C.fmtTiempo,
      fuentesQueVer: C.fuentesQueVer,
      horaNoti: M.horaNoti,
      leidosLimpios: M.leidosLimpios,
      marcarLeidos: M.marcarLeidos,
      notiInnecesaria: M.notiInnecesaria,
      notiLocal: M.notiLocal,
      notiLocalCerrar: M.notiLocalCerrar,
      notisAccion: M.notisAccion,
      pad2: C.pad2,
      pintarAvisos: M.pintarAvisos,
      pintarModal: pintarModal,
      pintarWidgets: pintarWidgets,
      recibirLeidos: M.recibirLeidos,
      repintarMod: repintarMod,
      spConfirmo: C.spConfirmo,
      swapCss: swapCss,
      temaNoti: M.temaNoti,
      temasPropuestas: C.temasPropuestas,
      ticAlgunaVisible: C.ticAlgunaVisible,
      ticEsCaja: C.ticEsCaja,
      ticketsFresco: C.ticketsFresco,
      tituloNoti: M.tituloNoti,
      unaLinea: M.unaLinea,
      agente: {
      notiLocal: M.notiLocal,
      notisNoLeidas: M.notisNoLeidas,
      notisLocales: function(){ return M.notisLocales.slice(); },
      clavesEstado: function(){ var m = mods["claves"]; return m && m.estado ? m.estado() : null; },
      clavesFila: function(id){ var m = mods["claves"]; return m && m.abrirFila ? m.abrirFila(id) : null; },
      fmtTiempo: C.fmtTiempo,
      spCaja: function(p){ ctx.widDatos = ctx.widDatos || {}; ctx.widDatos.salud_personal = p; return C.cajaSaludPersonal(p); },
      spItems: function(){ return C.itemsW; },
      spConfirmo: C.spConfirmo,
      spEstado: C.spEstado,
      spReset: C.spReset,
      cargarVotaciones: cargarVotaciones,
      cuentaAbrir: function(cu){ return mods.gasto ? mods.gasto.cuentaAbrir(cu) : false; },
      cuEstado: function(){ return mods.gasto ? mods.gasto.cuEstado() : null; },
      qvOcultos: C.qvOcultos,
      qvUmbral: C.QV_UMBRAL,
      horaNoti: M.horaNoti,
      pintarNodos: function(n){ C.pintarNodos(n); },
      pintarAvisos: M.pintarAvisos,
      abrirNoti: M.abrirNoti,
      responderNoti: M.responderNoti,
      citaNoti: M.citaNoti,
      marcarLeidos: M.marcarLeidos,
      recibirLeidos: M.recibirLeidos,
      borrarLeidos: function(){ ctx.avLeidos = {}; guardarCache(); M.pintarAvisos(); },
      abrirSets: M.abrirSets,
      refrescarWidgets: refrescarWidgets,
      arrastrarWidget: function(clave, i){
    var nodo = document.querySelector('#widgets .caja[data-w="' + clave + '"] > .tit');
    var cajas = [].filter.call(document.querySelectorAll("#widgets > .caja[data-w]"), function(c){
      return c.dataset.w !== clave;
    });
    if(!nodo || i < 0) return false;
    var r0 = nodo.getBoundingClientRect();
    var destino = cajas[Math.min(i, cajas.length - 1)];
    var rd = destino.getBoundingClientRect();
    var y = i >= cajas.length ? rd.bottom - 2 : rd.top + 2;
    function ptr(tipo, cy){
      return new PointerEvent(tipo, {bubbles: true, cancelable: true, clientX: r0.left + 4,
                                     clientY: cy, button: 0, pointerType: "mouse"});
    }
    nodo.dispatchEvent(ptr("pointerdown", r0.top + 4));
    document.dispatchEvent(ptr("pointermove", r0.top + 4 + ARR_PX + 2));
    document.dispatchEvent(ptr("pointermove", y));
    document.dispatchEvent(ptr("pointerup", y));
    return true;
  },
      arrastrando: function(){ return !!arrW; },
      refrescos: function(){ return refrescos; },
      refrescando: function(){ return {en: refrescando, desde: refrescandoDesde}; },
      colaVieja: colaVieja,
      modPoner: function(clave, m){ if(m) mods[clave] = m; else delete mods[clave]; },
      ticUlt: function(v){ C.ticUlt = +v || 0; C.ticFresco = null; return C.ticUlt; },
      abrirCampana: M.abrirCampana,
      cerrarCampana: M.cerrarCampana,
      abrirPersona: M.abrirPersona,
      peorNivel: M.peorNivel,
      notiModo: M.notiModo,
      notiPoner: M.notiPoner,
      notiInnecesaria: M.notiInnecesaria,
      notisAccion: function(){ return M.notisAccion().map(function(g){ return {id: g.noti.id, n: g.n, familia: g.familia}; }); },
      campana: function(){
    var b = $("badge"), c = $("campana"), l = $("nlista"), rc = c.getBoundingClientRect();
    return {n: b.classList.contains("oculta") ? 0 : parseInt(b.textContent, 10) || 0, texto: b.textContent,
            nivel: M.NIVELES_NOTI.filter(function(x){ return b.classList.contains(x); })[0] || null,
            fondo: getComputedStyle(b).backgroundColor, ancho: Math.round(rc.width), alto: Math.round(rc.height),
            svg: !!c.querySelector("svg"), borde: getComputedStyle(c).borderTopWidth, bg: getComputedStyle(c).backgroundColor,
            izqNodos: (function(){ var n = $("nodos").getBoundingClientRect(); return n.width === 0 || rc.right <= n.left + 1; })(),
            derHamb: rc.left >= $("hamb").getBoundingClientRect().right - 1,
            abierta: !l.classList.contains("oculta"), todas: !!l.querySelector("[data-ntodas]"),
            solapa: M.campanaSolapa, accion: M.notisAccion().length, sinLeer: M.notisNoLeidas().length,
            solapas: [].map.call(l.querySelectorAll(".nsolb"), function(x){
              return {cual: x.dataset.nsol, txt: x.textContent.trim(), on: x.classList.contains("on")}; }),
            filas: [].map.call(l.querySelectorAll(".nfila"), function(f){
              var r = f.getBoundingClientRect(), lz = f.querySelector(".luz");
              return {id: f.dataset.nid, nivel: lz ? lz.className.replace("luz", "").trim() : "",
                      veces: (f.querySelector(".nn") || {}).textContent || "",
                      cerrar: (f.querySelector("[data-ncerrar]") || {dataset: {}}).dataset.ncerrar || "",
                      fondo: lz ? getComputedStyle(lz).backgroundColor : "", hora: (f.querySelector(".nh") || {}).textContent,
                      texto: (f.querySelector(".nt") || {}).textContent, alto: Math.round(r.height),
                      acciones: [].map.call(f.querySelectorAll(".nacc"), function(a){ return a.title || a.textContent; })};
            })};
  },
      cargarWidgets: cargarWidgets,
      pintarWidgets: pintarWidgets,
      abrirModal: abrirModal,
      cerrarModal: M.cerrarModal,
      modalDe: modalDe,
      items: function(){ return C.itemsW; },
      modalInfo: function(){
    if(!M.modalAbierto) return null;
    var bd = $("macc").querySelector(".accdale");
    return {titulo: $("mtitulo").textContent, cuerpo: $("mcuerpo").textContent, tema: M.modalAbierto.tema,
            dale: bd ? {txt: bd.textContent.trim(), clase: bd.className, aria: bd.getAttribute("aria-label")} : null,
            acciones: [].map.call($("macc").querySelectorAll("button"), function(b){ return b.textContent; })};
  },
      modulos: MODULOS,
      modInfo: function(){
    return {cargados: MODULOS.filter(function(k){ return !!mods[k]; }), cargas: modsCargas,
            ver: modsVer, error: modsError, cargando: modCargando,
            timers: MODULOS.reduce(function(n, k){ return n + (modsTimers[k] || []).length; }, 0),
            switches: Object.keys(MOLDE_SW).length, nombresSw: Object.keys(MOLDE_SW),
            links: document.querySelectorAll('link[rel="stylesheet"][href*="estilos.css"]').length,
            css: (($("cssppal") || {}).href || "").split("?v=")[1] || null,
            scripts: document.querySelectorAll('script[src*="widgets/"]').length};
  },
      cargarModulos: cargarModulos,
      repintarMod: repintarMod,
      soltarMod: soltarMod,
      swapCss: swapCss,
      tema: function(cual){ return cual ? M.aplicarTema(cual, true) : M.temaActual; },
      alternarTema: M.alternarTema,
      temaActual: function(){ return M.temaActual; },
      mod: function(clave){ return mods[clave] || null; },
      visibleForzar: function(v){ visibleForzada = !!v; },
      modHtml: modHtml
      }
    };
    Object.defineProperties(_mod, {
      ESC_CHARS: { get: function(){ return M.ESC_CHARS; }, set: function(v){ M.ESC_CHARS = v; }, enumerable: true },
      LETRAS: { get: function(){ return M.LETRAS; }, set: function(v){ M.LETRAS = v; }, enumerable: true },
      MODULOS: { get: function(){ return MODULOS; }, set: function(v){ MODULOS = v; }, enumerable: true },
      campanaAbierta: { get: function(){ return M.campanaAbierta; }, set: function(v){ M.campanaAbierta = v; }, enumerable: true },
      itemsW: { get: function(){ return C.itemsW; }, set: function(v){ C.itemsW = v; }, enumerable: true },
      modalAbierto: { get: function(){ return M.modalAbierto; }, set: function(v){ M.modalAbierto = v; }, enumerable: true },
      mods: { get: function(){ return mods; }, set: function(v){ mods = v; }, enumerable: true },
      notisLocales: { get: function(){ return M.notisLocales; }, set: function(v){ M.notisLocales = v; }, enumerable: true },
      temaActual: { get: function(){ return M.temaActual; }, set: function(v){ M.temaActual = v; }, enumerable: true },
      votJsonUlt: { get: function(){ return votJsonUlt; }, set: function(v){ votJsonUlt = v; }, enumerable: true },
      widgetsEl: { get: function(){ return widgetsEl; }, set: function(v){ widgetsEl = v; }, enumerable: true }
    });
    return _mod;
  }

  root.FlosWidgets = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
