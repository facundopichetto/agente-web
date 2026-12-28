// Capa local de movimientos, ventana de gracia, cache de filas y transporte del votador (Ola 1.5b, orden 7443).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosVotadorMovs y es instanciado por web/modulos/votador.js.
(function (root) {
  "use strict";

  function crear(ctx, vt) {
    var $ = ctx.$, API = ctx.API, REPO = ctx.REPO, lan = ctx.lan;
    var fecha = ctx.fecha, fmtTiempo = ctx.fmtTiempo, lanFetch = ctx.lanFetch;
    var lidNuevo = ctx.lidNuevo, moldeBoton = ctx.moldeBoton, textoAb64 = ctx.textoAb64;

    var sel = vt.sel;
    var votLan = function(r){ return vt.anim.votLan(r); };
    var votCerrada = function(){ return vt.anim.votCerrada(); };
    var animGusServer = function(g){ return vt.anim.animGusServer(g); };
    var selBoton = function(){ return vt.vistas.selBoton(); };
    var selCerrar = function(){ return vt.vistas.selCerrar(); };
    var lisCacheLeer = function(){ return vt.listas.lisCacheLeer(); };
    var lisLinea = function(cl, t){ return vt.listas.lisLinea(cl, t); };
    var lisPintar = function(){ return vt.listas.lisPintar(); };
    var lisUnaPintar = function(){ return vt.listas.lisUnaPintar(); };
    var lisBotonesPorLista = function(c){ return vt.listas.lisBotonesPorLista(c); };
    var tinderPrecargarFondo = function(f){ return vt.listas.tinderPrecargarFondo(f); };
    var tjActual = function(){ return vt.tjActual(); };
    var tjPantalla = function(){ return vt.tjPantalla(); };
    var tjPintar = function(){ return vt.tjPintar(); };
    var tjContar = function(){ return vt.tjContar(); };
    var tjIng = function(e){ return vt.tjIng(e); };
    var tjEsSuper = function(){ return vt.tjEsSuper(); };
    var tjEnFiltro = function(c){ return vt.tjEnFiltro(c); };
    var tjOrdenSuper = function(cs){ return vt.tjOrdenSuper(cs); };
    var tjFilaFiltrada = function(e, f){ return vt.tjFilaFiltrada(e, f); };
    var tjIr = function(id){ return vt.tjIr(id); };
    var tjHist = function(e){ return vt.tjHist(e); };
    var tjEnviarVoto = function(e, h){ return vt.tjEnviarVoto(e, h); };

var SEL_CADA = 30000;
var FILA_RECUERDA_MS = 7 * 86400000;
function selLeer(s, def){
  try{ var v = localStorage.getItem("agente_sel_" + s); return v === null ? def : JSON.parse(v); }catch(x){ return def; }
}
function selEscribir(s, v){ try{ localStorage.setItem("agente_sel_" + s, JSON.stringify(v)); }catch(x){} }
function selUrl(base, col){ return base + "/seleccion" + (col ? "/" + encodeURIComponent(col) : ""); }
function tjSirve(c){ return !!(c && c.id); }

var filaCache = {};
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
  a_limbo_a: "limbo_a",
  a_limbo_b: "limbo_b",
  a_candidatas: "candidata",
  mover_interesan: "interesan",
  mover_limbo: "limbo",
  mover_limbo_a: "limbo_a",
  mover_limbo_b: "limbo_b",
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
function tjSigueEnLista(e, q){
  if(!e || !sel.filtro || !tjEsCircular(e, sel.filtro)) return true;
  if(q === "igual") return true;
  if(tjColaDe(e, q)) return false;
  var d = tjDestinoDe(e, q);
  if(!d) return q !== "bajar" && q !== "cortar" && q !== "ignorar" && q !== "subir" && q !== "follow_ya";
  return String(d) === String(sel.filtro);
}

// ---------- {gracia}: capa local de movimientos sobre `listas.json` ----------
var MOV_LS = "agente_ig_mov", MOV_VIVE_MS = 7 * 86400000;
var VIRT_CONJ = ["following_not_followers"];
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
function movPoner(e, c, q){
  var destino = tjDestinoDe(e, q), accion = tjColaDe(e, q);
  var desde = c.lista || sel.filtro || "";
  if(!destino || (String(destino) === String(desde) && !accion)) return null;
  var gracia = accion ? Math.max(0, e.gracia_ms || 0) : 0;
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
    if(typeof f.n === "number") g.n = Math.max(0, f.n + movDelta(f));
    return g;
  });
  return out;
}
function virtRanking(f){ return !!(f && f.virtual) && VIRT_CONJ.indexOf(String((f || {}).clave || "")) < 0; }
function movSacaDeConj(f, m){
  return !!(f && m && m.accion === "unfollow" && VIRT_CONJ.indexOf(String((f || {}).clave || "")) >= 0);
}
function movDelta(f){
  var n = 0, tiene = {};
  (f.gente || []).forEach(function(p){ tiene[String(p.id)] = true; });
  movTodos().forEach(function(m){
    if(m.destino === f.clave && m.desde !== f.clave){ if(!tiene[m.id]) n += 1; return; }
    if(m.desde === f.clave && m.destino !== f.clave){ n -= 1; return; }
    if((virtRanking(f) || movSacaDeConj(f, m)) && tiene[m.id]) n -= 1;
  });
  return n;
}
function movGente(f, gente){
  var fuera = {}, dentro = [];
  movTodos().forEach(function(m){
    if(m.destino === f.clave && m.desde !== f.clave) dentro.push(m);
    else if((m.desde === f.clave && m.destino !== f.clave) || virtRanking(f) || movSacaDeConj(f, m)) fuera[m.id] = true;
  });
  var g = gente.filter(function(p){ return !fuera[String(p.id)]; });
  dentro.forEach(function(m){
    if(g.some(function(p){ return String(p.id) === m.id; })) return;
    g.unshift({id: m.id, cuenta: m.cuenta, nombre: m.nombre, foto: m.foto, lista: f.clave,
               titulo_lista: f.titulo || f.clave, porque: "la acabás de votar", movida: true});
  });
  return g;
}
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

// ---------- {gracia}: ventana de 60 s para follow / unfollow ----------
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
  if(vt.listas.lis.sub === "listas") lisPintar(); else if(vt.listas.lis.sub === "una") lisUnaPintar();
  return true;
}

// ---------- cache de filas y pies por lista ----------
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
  selLeer("pend", []).forEach(function(p){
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
function filaSumar(e, soloSacar){
  var a = sel.actual;
  if(!a || !a.continua) return false;
  var circ = tjEsCircular(e, sel.filtro) || tjEsCircular(a, sel.filtro);
  var v = circ ? {} : filaVotadas(a.coleccion), fall = sel.tjFallidas || [], cur = tjActual(), antesAg = a.agotada;
  var antesVacia = tjVaciaClave(a);
  var fuera = salioSet(a.coleccion, sel.filtro);
  var ya = {};
  a.candidatas.forEach(function(c){ ya[c.id] = true; });
  if(!soloSacar){
    var nuevas = [];
    (e.candidatas || []).forEach(function(c){
      if(ya[c.id] || v[c.id] || fuera[c.id] || fall.indexOf(c.id) >= 0) return;
      if(!tjSirve(c) || !tjEnFiltro(c)) return;
      ya[c.id] = true; nuevas.push(c);
    });
    if(tjEsSuper() && nuevas.length){
      var cab = a.candidatas.slice(0, sel.tj + 1);
      var cola = tjOrdenSuper(a.candidatas.slice(sel.tj + 1).concat(nuevas));
      a.candidatas = cab.concat(cola);
    } else {
      a.candidatas = a.candidatas.concat(tjOrdenSuper(nuevas));
    }
    a.pendientes = e.pendientes;
    a.mas = typeof e.pendientes === "number" && e.pendientes > (e.candidatas || []).length;
    if(typeof e.agotada === "boolean") a.agotada = e.agotada;
    if(typeof e.circular === "boolean" && (!sel.filtro || selMismaLista(e))) a.circular = e.circular;
    else if(circ) a.circular = true;
    if(e.destinos) a.destinos = e.destinos;
    if(e.resumen) a.resumen = e.resumen;
    if("vacia" in e) a.vacia = e.vacia || null;
  }
  if(a.candidatas.length > sel.tj){ a.agotada = false; a.vacia = null; }
  cacheGuardar(a);
  var nuevo = tjActual();
  if(!cur || !nuevo || cur.id !== nuevo.id || !!antesAg !== !!a.agotada || antesVacia !== tjVaciaClave(a)) tjPintar(); else tjContar();
  return true;
}
function tjVaciaClave(a){ return a && a.vacia ? (a.vacia.estado || "") + "|" + (a.vacia.motivo || "") : ""; }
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
  if(tjIng(e)) return "you voted " + hs.length + ": " + c.queda + " interested, " + c.maybe + " maybe, " + c.ignorar + " ignored";
  return "votaste " + hs.length + ": " + c.queda + " quedan (interesan), " + c.maybe + " maybe, " + c.ignorar + " no van";
}

var SEL_PEDIR_MS = 2500, selPedirT = null;
var selFallos = {}, SEL_FALLO_MS = 60000;
function selFallo(col){ var t = selFallos[col]; return !!t && Date.now() - t < SEL_FALLO_MS; }
var selSinFilas = {};
function selSinFila(col){ return !!selSinFilas[col]; }
var LIS_LISTAS_CUATRO = ["candidata", "candidatais", "super", "maybe", "interesan", "follow_request_sent", "following", "activa"];
var LIS_LISTAS_CINCO = ["activar", "ignorada"];
var LIS_LISTAS_SEIS = ["limbo2", "limbo_a", "limbo_b"];
var LIS_LISTAS_SIETE = ["new", "limbo"];
function lisMinBotones(lista){
  var base = String(lista || "").split(":")[0];
  if(LIS_LISTAS_SIETE.indexOf(base) >= 0) return 7;
  if(LIS_LISTAS_SEIS.indexOf(base) >= 0) return 6;
  if(LIS_LISTAS_CINCO.indexOf(base) >= 0) return 5;
  if(LIS_LISTAS_CUATRO.indexOf(base) >= 0) return 4;
  return 0;
}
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
  var rec = {botones: normalizarBotonesFollow(j.botones), extras: [], mover: j.mover || null};
  if(j.botones_seguida && j.botones_seguida.length) rec.botones_seguida = normalizarBotonesFollow(j.botones_seguida);
  if(j.botones_no_seguida && j.botones_no_seguida.length) rec.botones_no_seguida = normalizarBotonesFollow(j.botones_no_seguida);
  m[pieClave(col, lista)] = rec;
  selEscribir("pie", m);
}
function pieTraer(col, lista){
  var p = selLeer("pie", {})[pieClave(col, lista)] || null;
  if(p){
    var minB = lisMinBotones(lista);
    if(minB > 0 && Array.isArray(p.botones) && p.botones.length < minB){
      var bsDef = lisBotonesPorLista(lista);
      if(bsDef && bsDef.length) p.botones = bsDef;
    }
    p.botones = normalizarBotonesFollow(p.botones);
    if(lista === "ignorada"){
      var fnIgn = vt.listas && vt.listas.lisBotonesIgnorada;
      if((!p.botones_seguida || p.botones_seguida.length < 7) && typeof fnIgn === "function") p.botones_seguida = fnIgn(true);
      if((!p.botones_no_seguida || p.botones_no_seguida.length < 5) && typeof fnIgn === "function") p.botones_no_seguida = fnIgn(false);
    }
    p.extras = [];
  }
  return p;
}
function selListaDe(col){
  if(sel.actual && sel.actual.coleccion === col) return sel.filtro || null;
  return sel.filaDe[col] || null;
}
function selMismaLista(j){
  if(!sel.filtro) return true;
  return String((j && j.lista) || "") === String(sel.filtro);
}
function selPedir(col, arranque){
  if(arranque){
    var f = selLeer("fila", {});
    if(f[col]){ delete f[col]; selEscribir("fila", f); }
  }
  return votLan().then(function(base){
    if(!base){ selFallos[col] = Date.now(); return false; }
    var qs = (arranque ? "?arranque=1" : "") + (sel.filtro ? (arranque ? "&" : "?") + "lista=" + encodeURIComponent(sel.filtro) : "");
    var enCol = !!(sel.actual && sel.actual.coleccion === col && (!sel.filtro || String(sel.actual.lista || "") === String(sel.filtro)));
    var circ = tjListaCircular(sel.filtro);
    var sal = [];
    if(!arranque){
      (sel.tjHistorial || []).forEach(function(h){
        if(h.col === col && h.c && (!circ || !tjSigueEnLista(sel.actual || {circular: true, destinos: {}}, h.q)) && sal.indexOf(h.c.id) < 0)
          sal.push(h.c.id);
      });
      if(enCol){
        cacheTraer(col, sel.filtro).concat(sel.actual.candidatas || [])
          .forEach(function(c){ if(c && sal.indexOf(c.id) < 0) sal.push(c.id); });
      }
    }
    if(sal.length) qs += (qs ? "&" : "?") + "saltear=" + encodeURIComponent(sal.slice(-400).join(","));
    return lanFetch(selUrl(base, col) + qs, {method: "GET", cache: "no-store", headers: {"authorization": "Bearer " + ctx.token}})
      .then(function(r){ if(!r || !r.ok) throw new Error("http " + (r && r.status)); return r.json(); })
      .then(function(j){ delete selFallos[col]; return filaAplicar(col, j); });
  }).catch(function(){ selFallos[col] = Date.now(); return false; });
}
function filaAplicar(col, j){
  if(!j || j.coleccion !== col) return false;
  if(!sel.filtro || selMismaLista(j)) sel.filaDe[col] = (j && j.lista) || sel.filtro || null;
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
  var act = sel.actual, cambio = false;
  pieGuardar(col, j.lista || null, j);
  if(act && act.coleccion === col && act !== j && selMismaLista(j)){
    ["botones", "botones_seguida", "botones_no_seguida", "extras", "mover"].forEach(function(k){
      if(!j[k] || !j[k].length) return;
      if(JSON.stringify(act[k] || null) !== JSON.stringify(j[k])){ act[k] = j[k]; cambio = true; }
    });
  }
  if(cambio && tjPantalla()) tjPintar();
  var soloSacar = !!(tjEsSuper() && j.lista && !selMismaLista(j));
  var ok = sel.actual && sel.actual.coleccion === col && sel.actual.continua ? filaSumar(j, soloSacar) : false;
  selBoton();
  return ok;
}
function selFresco(col){
  var lista = sel.filtro || null;
  return votLan().then(function(base){
    if(!base) throw new Error("sin lan");
    var qs = lista ? "?lista=" + encodeURIComponent(lista) : "";
    return lanFetch(selUrl(base, col) + qs, {method: "GET", cache: "no-store", headers: {"authorization": "Bearer " + ctx.token}})
      .then(function(r){ if(!r || !r.ok) throw new Error("http " + (r && r.status)); return r.json(); })
      .then(function(j){ vt.listas.lis.aviso = ""; return filaFresca(col, lista, j); });
  }).catch(function(){
    if(sel.actual && sel.actual.coleccion === col && tjPantalla())
      $("selestado").textContent = "no pude actualizar: ves lo último que bajó";
    vt.listas.lis.aviso = vt.listas.LIS_AVISO;
    return false;
  });
}
function filaFresca(col, lista, j){
  if(!j || j.coleccion !== col) return false;
  filaAplicar(col, j);
  var a = sel.actual;
  if(!a || a.coleccion !== col || !a.continua || (sel.filtro || null) !== (lista || null)) return false;
  var votando = (sel.tjHistorial || []).some(function(h){ return h.col === col; }) || sel.tj > 0;
  if(votando) return false;
  var prevPorId = {};
  (a.candidatas || []).forEach(function(x){ if(x && x.id) prevPorId[x.id] = x; });
  var circ = tjEsCircular(j, lista) || tjEsCircular(a, lista);
  var v = circ ? {} : filaVotadas(col);
  var fuera = salioSet(col, lista), fall = sel.tjFallidas || [], ya = {}, cs = [];
  (j.candidatas || []).forEach(function(c){
    if(ya[c.id] || v[c.id] || fuera[c.id] || fall.indexOf(c.id) >= 0) return;
    if(!tjSirve(c) || !tjEnFiltro(c)) return;
    var ant = prevPorId[c.id];
    if(ant && ant.__hdSolicitada){
      c.__hdSolicitada = true;
      if(ant.fotos && ant.fotos.length && (!c.fotos || !c.fotos.length || /\?t=/.test(ant.fotos[0]))) c.fotos = ant.fotos;
    }
    ya[c.id] = true; cs.push(c);
  });
  if(!cs.length) return false;
  var cur = tjActual();
  if(cur && cur._inyectada && !cs.some(function(x){ return String(x.id) === String(cur.id); })) cs.unshift(cur);
  cacheOlvidar(col, lista);
  a.candidatas = tjOrdenSuper(cs);
  a.pendientes = j.pendientes;
  a.mas = typeof j.pendientes === "number" && j.pendientes > (a.candidatas || []).length;
  if(typeof j.agotada === "boolean") a.agotada = j.agotada;
  if(typeof j.circular === "boolean" && (!lista || selMismaLista(j))) a.circular = j.circular;
  else if(circ) a.circular = true;
  if(j.destinos) a.destinos = j.destinos;
  if(j.resumen) a.resumen = j.resumen;
  if("vacia" in j) a.vacia = j.vacia || null;
  sel.tj = 0;
  cacheGuardar(a, lista);
  var mantenerCur = cur && (!tjEsSuper() || cur._inyectada);
  if(!(mantenerCur && tjIr(cur.id))) tjPintar();
  return true;
}

var SEL_ESPERA_LARGA_MS = 20000;
function selEsperar(col){
  if(selPedirT) return;
  if(!sel.esperaDesde) sel.esperaDesde = Date.now();
  selPedirT = setTimeout(function(){
    selPedirT = null;
    var e = sel.actual;
    if(!e || e.coleccion !== col || tjActual() || e.agotada) return;
    selPedir(col).then(function(){
      var a = sel.actual;
      if(!a || a.coleccion !== col || tjActual()) return;
      if(a.agotada){ tjPintar(); return; }
      tjEsperaRefrescar(a);
      selEsperar(col);
    });
  }, SEL_PEDIR_MS);
}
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
function selTrasSubir(col, j){
  if(!j || !j.continua) return;
  filaAplicar(col, j);
  [2000, 6000].forEach(function(ms){ setTimeout(function(){ if(sel.actual && sel.actual.coleccion === col) selPedir(col); }, ms); });
}

// ---------- subida, buzon y poll ----------
var SEL_BUZON_DIR = "seleccion-web", selPutStub = null;
function selBuzon(col, regs){
  if(!regs.length) return Promise.resolve();
  var id = regs[regs.length - 1].id;
  var ruta = "/repos/" + REPO + "/contents/" + SEL_BUZON_DIR + "/" + encodeURIComponent(col + "--" + id + ".json");
  var cuerpo = regs.length === 1 ? regs[0] : {registros: regs};
  var o = {method: "PUT", cache: "no-store", keepalive: true,
           headers: {"authorization": "Bearer " + ctx.token, "accept": "application/vnd.github+json", "content-type": "application/json"},
           body: JSON.stringify({message: "seleccion " + col, content: textoAb64(JSON.stringify(cuerpo))})};
  var hacerPutSel = function(){ return selPutStub ? Promise.resolve(selPutStub(ruta, o)) : fetch(API + ruta, o); };
  return (selPutStub || !ctx.ghEscribir ? hacerPutSel() : ctx.ghEscribir(hacerPutSel)).then(function(r){
    if(!r || (!r.ok && r.status !== 422)) throw new Error("buzón " + (r && r.status));
  });
}
var SEL_JUNTAR_MS = 3000, selJuntar = null;
function selSubirPronto(){
  if(selJuntar) return;
  selJuntar = setTimeout(function(){ selJuntar = null; selSubir(); }, SEL_JUNTAR_MS);
}
var SEL_FLUSH_MIN = 12;
function selSubirYa(){
  if(!selJuntar) return;
  clearTimeout(selJuntar); selJuntar = null;
  selSubir();
}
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
function selSubir(){
  if(selJuntar){ clearTimeout(selJuntar); selJuntar = null; }
  if(sel.subiendo){ sel.otra = true; return sel.subiendo; }
  var pend = selLeer("pend", []);
  if(!pend.length) return Promise.resolve(true);
  var cols = [];
  pend.forEach(function(p){ if(cols.indexOf(p.col) < 0) cols.push(p.col); });
  var lisPost = {};
  cols.forEach(function(c){
    var pl = pend.filter(function(p){ return p.col === c && p.lista; }).slice(-1)[0];
    lisPost[c] = selListaDe(c) || (pl && pl.lista) || null;
  });
  sel.subiendo = votLan().then(function(base){
    return cols.reduce(function(pr, col){
      return pr.then(function(){
        var regs = pend.filter(function(p){ return p.col === col; }).map(function(p){ return p.r; });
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
function selPendientes(){
  var h = selLeer("hechas", {});
  return sel.abiertas.filter(function(a){ return a.continua ? filaFaltan(a) > 0 : h[a.coleccion] !== a.abrir_ts; })
    .sort(function(a, b){ return (a.abrir_ts || 0) - (b.abrir_ts || 0); });
}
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
function selPoner(abiertas, fuente, auto){
  sel.abiertas = abiertas || [];
  sel.fuente = fuente;
  sel.filaDe = {};
  if(auto !== false) selLimpiar();
  if(sel.actual){
    var fresca = sel.abiertas.filter(function(a){ return a.coleccion === sel.actual.coleccion; })[0];
    if(sel.actual.continua){
      var agot = auto !== false && !fresca && (sel.agotadas || []).indexOf(sel.actual.coleccion) >= 0;
      var soloSacar = !agot && (auto === false || !fresca || !!(tjEsSuper() && String(fresca.lista || "") !== String(sel.filtro || "")));
      filaSumar(fresca || {coleccion: sel.actual.coleccion, candidatas: [], pendientes: 0, agotada: agot}, soloSacar);
    }
    else if(!fresca) selCerrar();
  }
  selBoton();
  return true;
}
var WID_FRESCO_MS = 900000;
var selTs = 0;
function selDesdeWidgets(j){
  var vtObj = j && j.votaciones;
  if(!vtObj || !vtObj.abiertas) return false;
  var t0 = fecha(j && j.ts), fresco = !!t0 && Date.now() - t0 < WID_FRESCO_MS;
  if(t0 && t0 < selTs) return false;
  if(t0) selTs = t0;
  if(typeof vtObj.anim_abierta === "boolean" && !lan.base){
    if(!vtObj.anim_abierta){ vt.anim.anims.abierta = false; votCerrada(); }
    else if(fresco){ vt.anim.anims.abierta = true; selBoton(); }
  }
  if(vtObj.anim_gustos && !lan.base) vt.anim.anims.gustos = animGusServer(vtObj.anim_gustos);
  sel.wid = vtObj.abiertas; sel.widFresco = fresco;
  if(!lan.base && fresco){ sel.agotadas = vtObj.agotadas || []; sel.totales = vtObj.totales || {}; }
  return lan.base ? false : selPoner(sel.wid, "buzón", fresco);
}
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

    var api = {
      FILA_CACHE_TOPE: FILA_CACHE_TOPE,
      LIS_LISTAS_CINCO: LIS_LISTAS_CINCO,
      LIS_LISTAS_CUATRO: LIS_LISTAS_CUATRO,
      lisMinBotones: lisMinBotones,
      MOV_LS: MOV_LS,
      SEL_FLUSH_MIN: SEL_FLUSH_MIN,
      SEL_JUNTAR_MS: SEL_JUNTAR_MS,
      SEL_PEDIR_MS: SEL_PEDIR_MS,
      VIRT_CONJ: VIRT_CONJ,
      WID_FRESCO_MS: WID_FRESCO_MS,
      cacheClave: cacheClave,
      cacheGuardar: cacheGuardar,
      cacheOlvidar: cacheOlvidar,
      cachePodarVivos: cachePodarVivos,
      cacheSacarDe: cacheSacarDe,
      cacheTiene: cacheTiene,
      cacheTraer: cacheTraer,
      filaAplicar: filaAplicar,
      filaCachePoner: function(col, lista, cs){
        var k = cacheClave(col, lista), s = (cs || []).slice();
        filaCache[k] = s;
        var m = selLeer("cache", {}); m[k] = s.slice(0, FILA_CACHE_TOPE); selEscribir("cache", m);
      },
      filaCacheVer: function(col, lista){ return cacheTraer(col, lista).map(function(c){ return c.id; }); },
      filaFaltan: filaFaltan,
      filaFresca: filaFresca,
      filaMarcar: filaMarcar,
      filaSumar: filaSumar,
      filaVotadas: filaVotadas,
      gracDeshacer: gracDeshacer,
      gracPend: gracPend,
      gracPintar: gracPintar,
      movDe: movDe,
      movDelta: movDelta,
      movEnviados: movEnviados,
      movGente: movGente,
      movPersona: movPersona,
      movPodar: movPodar,
      movPoner: movPoner,
      movReset: function(){ movs = {}; try{ localStorage.removeItem(MOV_LS); }catch(x){} return true; },
      movSacar: movSacar,
      movTirar: movTirar,
      movTodos: movTodos,
      movVista: movVista,
      normalizarBotonesFollow: normalizarBotonesFollow,
      pieGuardar: pieGuardar,
      pieTraer: pieTraer,
      resetEstado: function(){ selTs = 0; filaCache = {}; salidos = {}; movs = {}; },
      salioSet: salioSet,
      selArrancar: selArrancar,
      selBuzon: selBuzon,
      selDesdeWidgets: selDesdeWidgets,
      selEscribir: selEscribir,
      selEsperar: selEsperar,
      selFallo: selFallo,
      selFresco: selFresco,
      selIrse: selIrse,
      selLeer: selLeer,
      selLimpiar: selLimpiar,
      selListaDe: selListaDe,
      selMirar: selMirar,
      selMismaLista: selMismaLista,
      selPedir: selPedir,
      selPendientes: selPendientes,
      selPoner: selPoner,
      selPutStub: function(f){ selPutStub = f; },
      selSinFila: selSinFila,
      selSubir: selSubir,
      selSubirPronto: selSubirPronto,
      selSubirYa: selSubirYa,
      selTrasSubir: selTrasSubir,
      selUrl: selUrl,
      tjColaDe: tjColaDe,
      tjDestinoDe: tjDestinoDe,
      tjEsCircular: tjEsCircular,
      tjEsperaRefrescar: tjEsperaRefrescar,
      tjEsperaTexto: tjEsperaTexto,
      tjFlushOculto: tjFlushOculto,
      tjListaCircular: tjListaCircular,
      tjResumen: tjResumen,
      tjSigueEnLista: tjSigueEnLista,
      tjSirve: tjSirve,
      virtRanking: virtRanking
    };
    Object.defineProperties(api, {
      filaCache: { get: function(){ return filaCache; }, set: function(v){ filaCache = v; }, enumerable: true }
    });
    return api;
  }

  root.FlosVotadorMovs = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
