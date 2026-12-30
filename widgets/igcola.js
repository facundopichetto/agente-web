// widget `igcola` del board: los follows y unfollows PROGRAMADOS de instagram (orden 1929 {colaig}, facundo
// 2026-09-17: "los follows o unfollows programados deberian verse en el widget, y el widget tiene que actualizar
// mucho mas rapido, es medio desastre").
// modulo de widget (orden 1793): el shell lo carga con `import()` y, en `file://` (las pruebas), con un `<script>`;
// por eso el archivo NO tiene `export` y del shell solo usa `window.__board`.
// las mismas reglas de columnas que la tabla de la cola de tareas (1792/1843/1862): las horas y las duraciones las
// arma el server (`recetas/hora.py`), aca no se calcula ninguna, la tabla la dibuja el css con `B.gridFr` y en
// 390 px no hay scroll horizontal. lo unico que avanza solo es el `en h:mm:ss` del proximo (el patron de la 1849).
// por la lan pide `igcola.json` cada 2 s (`recetas/ig_cola_fresca.py`: cacheado por firma, etag, 304, cero tokens)
// y repinta SOLO esta caja cuando cambia el `hash`; sin lan queda el `widgets.json` publicado y en background no
// pide nada.
(function(){
  var B = (typeof window !== "undefined" ? window : self).__board;
  var esc = B.esc, caja = B.caja, vacio = B.vacio, wset = B.wset;
  var POLL_MS = 2000, RELOJ_MS = 1000, ESPERA_MAX = 60000;
  var vivo = {base: null, offset: null, hash: null, etag: null, pidiendo: false, espera: 0, hasta: 0,
              recibidos: 0, repintados: 0};

  // el mismo texto de `hora.dur_col` del server: sin ceros a la izquierda (`4:12`, `1:05:22`, `0:07`)
  function durCol(seg){
    if(seg === null || seg === undefined || isNaN(seg) || seg < 0) return "";
    seg = Math.floor(seg);
    var h = Math.floor(seg / 3600), m = Math.floor((seg % 3600) / 60), s = seg % 60, ss = (s < 10 ? "0" : "") + s;
    return h ? (h + ":" + (m < 10 ? "0" : "") + m + ":" + ss) : (m + ":" + ss);
  }
  function ofs(srv){
    if(!srv) return;
    var cand = Date.now() / 1000 - srv;
    if(vivo.offset === null || cand < vivo.offset) vivo.offset = cand;
  }
  function adoptar(w, srv){
    w = w || {};
    ofs(srv || w.ahora);
    if(!w.ahora){ if(vivo.offset === null) vivo.offset = 0; w.ahora = Date.now() / 1000 - vivo.offset; }
    else if(vivo.base && vivo.base !== w && (vivo.base.ahora || 0) > w.ahora) return vivo.base;
    vivo.base = w;
    return w;
  }
  // cuanto falta para el proximo, a ESTE segundo: `falta_s` valia al `ahora` del server
  function faltaVivo(w){
    if(!w || w.falta_s === null || w.falta_s === undefined) return "";
    var s = w.falta_s - (Date.now() / 1000 - (vivo.offset || 0) - (w.ahora || 0));
    return durCol(Math.max(0, s));
  }

  var CL = {pendiente: "qcola", corriendo: "qcorre", hecho: "qpaso", "falló": "qpaso", cancelado: "qpaso",
            frenado: "qfren", revisar: "qcorre"};
  function celda(cl, v, mas){
    return '<span class="' + cl + " qcel qh" + (mas || "") + '">' + esc(v || "") + "</span>";
  }
  // 1681 {cuelgue}: el rojo del atascado viene del server en `cl` (`qcola qvieja`), con la espera en el `title`:
  // aca no se calcula ninguna demora, igual que las horas
  // 4233 {igcola-modal-cancelar-forzar}: toda fila de follow/unfollow es tocable (las cinco celdas llevan el id) y
  // abre el modal de esa accion
  var TOCABLES = {follow: 1, unfollow: 1};
  function fila(f){
    var cl = f.cl || CL[f.estado] || "qcola";
    var t = (TOCABLES[f.tipo || f.que] && f.id) ? ' igtoca" data-igid="' + esc(f.id) : "";
    return '<span class="' + cl + ' qnom' + t + '">' + esc(f.que || "") + "</span>" +
           '<span class="' + cl + ' ignom' + t + '" title="' + esc(f.detalle || "") + '">' + esc(f.quien || "") + "</span>" +
           celda(cl, f.pedido, t) + celda(cl, f.sale, t) +
           '<span class="' + cl + ' qcel igest' + t + '">' + esc(f.estado || "") + "</span>";
  }
  function cabecera(){
    return '<span class="qth qnom">qué</span><span class="qth ignom">quién</span>' +
           '<span class="qth qcel">pedido</span><span class="qth qcel">sale</span>' +
           '<span class="qth qcel igest">estado</span>';
  }
  function cajaIgCola(w){
    w = w || {};
    if(w.error) return caja("ig cola", "", vacio(w.error), false, "igcola");
    var verHechas = wset("igcola", "hechas");
    // lo ya salido que llega del server ya viene cortado a las ultimas 24 h corridas (2148 {igcola24},
    // `ig_cola._en_ventana`); aca solo queda el filtro de la setting `mostrar las que ya salieron`
    var vis = (w.tabla || []).filter(function(f){ return verHechas || f.estado === "pendiente" || f.estado === "corriendo" || f.estado === "frenado"; });
    // las que de verdad se pintan: `limFilas` corta por la setting `filas` y agrega el `+N más` (que no es una fila)
    var lim = +wset("igcola", "filas") || 0;
    var pint = (lim && vis.length > lim) ? vis.slice(0, lim) : vis;
    var filas = B.limFilas("igcola", vis.map(fila));
    var cols = [vis.map(function(f){ return f.que; }), vis.map(function(f){ return f.quien; }),
                vis.map(function(f){ return f.pedido; }), vis.map(function(f){ return f.sale; }),
                vis.map(function(f){ return f.estado; })];
    var cuerpo = filas.length ? '<div class="igtab" style="grid-template-columns:' + esc(B.gridFr(cols)) + '">' +
                                cabecera() + filas.join("") + "</div>"
               : vacio("nada programado");
    // la UNA linea del pie: tope del dia por tipo, la franja vigente y para cuando es el proximo. la arma entera
    // el server (`ig_cola._linea`); lo unico que se mueve aca es el `en h:mm:ss`, que baja cada segundo
    var falta = faltaVivo(w);
    cuerpo += '<div class="g igpie">' + esc(w.linea || "") +
              (falta ? ' <span class="c">· próximo en <span class="igfalta">' + esc(falta) + "</span></span>" : "") +
              "</div>";
    // 2148 {igcola24}: el contador del titulo cuenta lo que REALMENTE se pinta, no lo que hay en la cola entera
    var prog = pint.filter(function(f){ return f.estado === "pendiente" || f.estado === "frenado"; }).length;
    var ese = (prog ? '<span class="v b">' + prog + "</span> " +
                      '<span class="g">programad' + (prog === 1 ? "o" : "os") + "</span>"
                    : '<span class="g">sin programar</span>') +
              ((w.frenos || []).length ? ' <span class="r b">' + esc(w.frenos.join(" ")) + " frenado</span>" : "");
    return caja("ig cola", ese, cuerpo, false, "igcola");
  }

  function nodoCaja(){ return document.querySelector('#widgets [data-w="igcola"]'); }
  // el reloj de 1 s: SOLO el textContent del `en h:mm:ss`, ni el grid ni el ancla del chat
  function contar(){
    var nodo = nodoCaja();
    if(!nodo || !vivo.base) return;
    var c = nodo.querySelector(".igfalta");
    if(!c) return;
    var t = faltaVivo(vivo.base);
    if(t && c.textContent !== t) c.textContent = t;
  }
  function repintar(){
    var nodo = nodoCaja();
    if(!nodo) return false;
    B.anclado(function(){ B.reemplazar(nodo, cajaIgCola(vivo.base || {})); });
    vivo.repintados++;
    return true;
  }
  function recibir(j){
    if(!j || !j.igcola) return false;
    vivo.recibidos++;
    ofs(j.ahora_srv);
    var cambio = j.hash !== vivo.hash;
    vivo.hash = j.hash;
    var antes = vivo.base;
    adoptar(j.igcola, j.ahora_srv);
    if(vivo.base === antes) return false;   // lo del shell era mas nuevo
    B.datos("igcola", vivo.base);
    if(cambio) repintar(); else contar();
    return cambio;
  }
  function pedir(){
    if(vivo.pidiendo || !B.lan() || !B.visible() || !nodoCaja() || Date.now() < vivo.hasta) return;
    vivo.pidiendo = true;
    B.bajar("igcola.json", vivo.etag).then(function(r){
      vivo.pidiendo = false; vivo.espera = 0; vivo.hasta = 0;
      if(!r || r.status === 304) return;
      if(r.etag) vivo.etag = r.etag;
      recibir(r.json);
    }, function(){
      vivo.pidiendo = false;
      vivo.espera = Math.min((vivo.espera || POLL_MS) * 2, ESPERA_MAX);
      vivo.hasta = Date.now() + vivo.espera;
    });
  }
  // ---------- 4233 {igcola-modal-cancelar-forzar}: el modal de una fila ----------
  // tocar un follow o unfollow pide la ficha FRESCA al server ({modalviejo}: `POST /ig/cola {accion: ver}`, que lee
  // la cola del disco en el momento) y recien ahi abre el modal. sin lan no abre nada. `cancelar` lo saca de la cola
  // (`cancelada`, como a mano) e `intentar forzarlo` lo larga ya: el server saltea solo el turno y respeta el
  // congelado, los frenos, el enfriamiento, la franja, el tope del dia y la sesion; si no sale, el modal dice por que.
  var igModal = null, igAbierta = null, igUltimo = null;
  var RE_IG_LINK = /^https:\/\/(?:www\.)?instagram\.com\/[A-Za-z0-9._-]+\/?$/;
  var RE_IG_USER = /^[A-Za-z0-9._]{1,64}$/;
  var RE_FOTO_DATA = /^data:image\/(?:jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
  var RE_TRIM_EXTRA = /^[\s\u2800]+|[\s\u2800]+$/g;
  function postCola(cuerpo){
    igUltimo = cuerpo;   // lo lee `prueba_ig_cola_web`
    return B.pedir("/ig/cola", {method: "POST", headers: {"content-type": "application/json"},
                                body: JSON.stringify(cuerpo)});
  }
  function limpiarTxt(s){ return String(s || "").replace(RE_TRIM_EXTRA, ""); }
  function miles(n){
    if(typeof n !== "number" || !isFinite(n)) return "";
    if(n < 1000) return String(Math.round(n));
    return (n < 10000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") : String(Math.round(n / 1000))) + "k";
  }
  function inicialesCuenta(nombre, usuario){
    var src = limpiarTxt(nombre || usuario || "").replace(/[^A-Za-z0-9\u00C0-\u024F\s._-]/g, " ").trim();
    var ps = src.split(/[\s._-]+/).filter(Boolean);
    if(ps.length >= 2) return (ps[0][0] + ps[1][0]).toUpperCase();
    if(ps.length === 1) return ps[0].slice(0, 2).toUpperCase();
    return "@";
  }
  function fallbackFotoHtml(ini){
    return '<div class="igsinfoto"><span class="igsinfoto-ini">' + esc(ini || "@") + "</span>" +
      '<span class="igsinfoto-txt">sin foto local</span></div>';
  }
  function metricasDe(c){
    if(Array.isArray(c.metricas) && c.metricas.length) return c.metricas;
    var out = [];
    if(typeof c.seguidores === "number") out.push(miles(c.seguidores) + " seguidores");
    if(typeof c.following === "number") out.push(miles(c.following) + " seguidos");
    if(typeof c.posts === "number") out.push(miles(c.posts) + " posts");
    if(typeof c.en_comun_n === "number" && c.en_comun_n > 0){
      var noms = Array.isArray(c.en_comun) ? c.en_comun.filter(Boolean).slice(0, 3) : [];
      out.push(c.en_comun_n + " en común" + (noms.length ? " (" + noms.map(function(x){ return "@" + String(x).replace(/^@+/, ""); }).join(", ") + ")" : ""));
    }
    return out;
  }
  function conectarFotoFallback(m, f){
    var img = m && m.el && m.el.querySelector && m.el.querySelector(".igfoto-img");
    if(!img || !img.addEventListener) return;
    var c = (f && f.cuenta && typeof f.cuenta === "object") ? f.cuenta : {};
    var ini = inicialesCuenta(c.nombre, c.usuario || f.quien);
    img.addEventListener("error", function(){
      var cajaFoto = img.parentNode;
      if(cajaFoto) cajaFoto.innerHTML = fallbackFotoHtml(ini);
    }, {once: true});
  }
  function fichaHtml(f){
    f = f || {};
    var c = (f.cuenta && typeof f.cuenta === "object") ? f.cuenta : {};
    var usuario = limpiarTxt(c.usuario || f.quien || "").replace(/^@+/, "");
    var arroba = usuario ? ("@" + usuario) : String(f.quien || "");
    var nombre = limpiarTxt(c.nombre || "");
    if(nombre && (nombre.toLowerCase() === usuario.toLowerCase() || nombre.toLowerCase() === arroba.toLowerCase())) nombre = "";
    var link = (c.link && RE_IG_LINK.test(c.link)) ? c.link
      : (RE_IG_USER.test(usuario) ? ("https://www.instagram.com/" + usuario + "/") : "");
    var fotoSrc = (c.foto_data && RE_FOTO_DATA.test(c.foto_data)) ? c.foto_data
      : ((c.foto && RE_FOTO_DATA.test(c.foto)) ? c.foto : "");
    var ini = inicialesCuenta(nombre, usuario);
    var fotoInner = fotoSrc
      ? '<img class="igfoto-img" src="' + esc(fotoSrc) + '" alt="' + esc(arroba || "perfil") + '" decoding="async">'
      : fallbackFotoHtml(ini);
    var fotoHtml = link
      ? '<a class="igfoto" href="' + esc(link) + '" target="_blank" rel="noopener noreferrer" title="abrir perfil en instagram">' + fotoInner + "</a>"
      : '<div class="igfoto">' + fotoInner + "</div>";

    var chips = [];
    var listaTxt = limpiarTxt(c.lista_nombre || c.lista || "");
    if(listaTxt) chips.push('<span class="igchip igchip-lista">lista: ' + esc(listaTxt) + "</span>");
    if(c.te_sigue === true) chips.push('<span class="igchip igchip-sigue">te sigue</span>');
    else if(c.te_sigue === false) chips.push('<span class="igchip igchip-nosigue">no te sigue</span>');
    if(c.privada === true) chips.push('<span class="igchip igchip-priv">privada</span>');
    else if(c.privada === false) chips.push('<span class="igchip igchip-pub">pública</span>');
    if(c.reacciono === true) chips.push('<span class="igchip igchip-sigue">reaccionó</span>');
    if(c.verificada === true) chips.push('<span class="igchip igchip-verif">verificada</span>');

    var mets = metricasDe(c);
    var bio = limpiarTxt(c.bio || "");
    var ctaHtml = link
      ? '<a class="igcta" href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">' + esc(arroba) + "</a>" +
        '<a class="igiglink" href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">abrir ig ↗</a>'
      : (arroba ? '<span class="igcta igcta-sin">' + esc(arroba) + "</span>" : "");

    var perfil = '<div class="igper">' + fotoHtml + '<div class="iginfo">' +
      '<div class="igid">' +
        (nombre ? '<div class="ignombre">' + esc(nombre) + "</div>" : "") +
        (ctaHtml ? '<div class="igcta-fila">' + ctaHtml + "</div>" : "") +
      "</div>" +
      (chips.length ? '<div class="igchips">' + chips.join("") + "</div>" : "") +
      (mets.length ? '<div class="igmetricas">' + mets.map(function(x){ return '<span class="igmet">' + esc(x) + "</span>"; }).join("") + "</div>" : "") +
      (bio ? '<div class="igbio">' + esc(bio) + "</div>"
           : (!c.en_embudo ? '<div class="igsinficha">sin ficha guardada en el embudo</div>' : "")) +
      "</div></div>";

    var prog = '<div class="igprog">' +
      '<div class="ighora"><span class="g">pedido</span> <span class="b">' + esc(f.pedido || "—") + "</span>" +
      (f.sale ? ' <span class="g">· sale</span> <span class="b">' + esc(f.sale) + "</span>" : "") + "</div>" +
      (f.detalle ? '<div class="igdet g">' + esc(f.detalle) + "</div>" : "") +
      (f.cancelable && !f.forzable && f.no_forzar
        ? '<div class="ignoforz r">forzarlo ahora no sale: ' + esc(f.no_forzar) + "</div>" : "") +
      "</div>";

    return '<div class="cmod igficha">' + perfil + prog + "</div>";
  }
  function botones(f){
    if(!f.cancelable) return [];
    return [
      {tipo: "rojo", txt: "cancelar", accion: function(m){ accionar("cancelar", f, m); }},
      {tipo: "verde", txt: "intentar forzarlo", accion: function(m){ accionar("forzar", f, m); }}
    ];
  }
  function pintarFicha(f, m){
    m.pintar({titulo: (f.tipo || "") + " a " + (f.quien || ""), cuenta: f.estado || "",
              html: fichaHtml(f), botones: botones(f)});
    conectarFotoFallback(m, f);
  }
  function accionar(acc, f, m){
    m.estado(acc === "forzar" ? "intentando que salga ya…" : "cancelando…");
    m.el.querySelectorAll(".mbotones button").forEach(function(b){ b.disabled = true; });
    return postCola({accion: acc, id: f.id}).then(function(r){
      r = r || {};
      if(r.ficha && r.ficha.ok && m.abierto) pintarFicha(r.ficha, m);
      m.estado(r.ok ? (r.texto || "listo") : ("no salió: " + (r.motivo || "sin motivo")));
      vivo.etag = null; vivo.hasta = 0; pedir();   // la caja se entera ya, sin esperar el poll
      return r;
    }, function(e){
      m.el.querySelectorAll(".mbotones button").forEach(function(b){ b.disabled = false; });
      m.estado("no llegó al server (" + ((e && e.message) || "sin lan") + ")");
      return {ok: false};
    });
  }
  function fichaAbrir(id){
    if(!B.modalMolde || !B.lan()) return Promise.resolve(false);
    if(!igModal){
      igModal = B.modalMolde({id: "igcolamodal", z: 43, sinServer: true, alCerrar: function(){ igAbierta = null; }});
      // 2002 {back}: el back grande a la izquierda (vuelve a la cola) y la `✕` del molde a la derecha
      var head = igModal.el.querySelector(".mhead");
      if(head && !head.querySelector(".igatras")){
        var bk = document.createElement("button");
        bk.type = "button"; bk.className = "bglifo mesquina b-atras igatras";
        bk.setAttribute("aria-label", "back"); bk.title = "back";
        bk.innerHTML = '<span class="mglf">←</span>';
        bk.addEventListener("click", function(){ igModal.cerrar(false); });
        head.insertBefore(bk, head.firstChild);
      }
    }
    return postCola({accion: "ver", id: id}).then(function(f){
      if(!f || !f.ok) return false;
      igAbierta = f.id;
      return igModal.abrir({titulo: (f.tipo || "") + " a " + (f.quien || ""), cuenta: f.estado || "",
                            html: fichaHtml(f), botones: botones(f)}).then(function(abrio){
        if(abrio) conectarFotoFallback(igModal, f);
        return abrio;
      });
    }, function(){ return false; });
  }
  function alTocar(ev){
    var n = ev.target.closest && ev.target.closest('#widgets [data-w="igcola"] [data-igid]');
    if(!n) return;
    ev.preventDefault(); ev.stopPropagation();
    fichaAbrir(n.getAttribute("data-igid"));
  }
  document.addEventListener("click", alTocar, true);

  B.cada(RELOJ_MS, contar);
  B.cada(POLL_MS, pedir);

  B.registrar("igcola", {
    html: function(d){ var w = adoptar(d || {}); setTimeout(contar, 0); return cajaIgCola(w); },
    pintar: function(d, nodo){ var w = adoptar(d || {}); setTimeout(contar, 0); return B.reemplazar(nodo, cajaIgCola(w)); },
    destruir: function(){   // los dos timers los apaga el shell (`B.cada`); el listener del toque lo saca aca
      vivo.base = null; vivo.hash = null; igAbierta = null;
      document.removeEventListener("click", alTocar, true);
    },
    recibir: recibir, contar: contar, pedir: pedir, durCol: durCol,
    fichaAbrir: fichaAbrir, accionar: accionar,
    modal: function(){ return {abierta: igAbierta, ultimo: igUltimo, abierto: !!(igModal && igModal.abierto)}; },
    vivo: function(){ return {offset: vivo.offset, hash: vivo.hash, recibidos: vivo.recibidos,
                              repintados: vivo.repintados, espera: vivo.espera,
                              filas: vivo.base ? (vivo.base.tabla || []).length : 0}; }
  });
})();
