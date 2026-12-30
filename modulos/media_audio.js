// Imagenes, videos y visor con zoom, camara, adjuntos pendientes, dictado, grabacion de audio, reproductor global y barra de audio (Ola 3 modularizacion).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosMediaAudio y recibe sus dependencias del shell via crear(ctx).
(function (root) {
  "use strict";

  function crear(ctx) {
    var _ctx = ctx;
    var $ = ctx.$, AUDIO_BPS = ctx.AUDIO_BPS, E = ctx.E, QUIEN_F = ctx.QUIEN_F, U = ctx.U, _estadoBase = ctx._estadoBase, lista = ctx.lista, txt = ctx.txt;
    var ajustarCaja = ctx.ajustarCaja, alFinal = ctx.alFinal, anclaClavar = ctx.anclaClavar, anclaMedir = ctx.anclaMedir, anclaPoner = ctx.anclaPoner, anclaSoltar = ctx.anclaSoltar;
    var bajarBlob = ctx.bajarBlob, borrarBorrador = ctx.borrarBorrador, deEstaTab = ctx.deEstaTab, esTactil = ctx.esTactil, esperarLanAdjunto = ctx.esperarLanAdjunto, estadoNotiPush = ctx.estadoNotiPush;
    var fecha = ctx.fecha, lanFetch = ctx.lanFetch, mandar = ctx.mandar, marcarLeidos = ctx.marcarLeidos, marcarOcupado = ctx.marcarOcupado, medirCentro = ctx.medirCentro;
    var moldeBoton = ctx.moldeBoton, pegadoAbajo = ctx.pegadoAbajo, pintarMsg = ctx.pintarMsg, podSumarAudio = ctx.podSumarAudio, ponerCaja = ctx.ponerCaja, probarLan = ctx.probarLan;
    var sistema = ctx.sistema, subirBuzon = ctx.subirBuzon, temaActivo = ctx.temaActivo;

// imagenes: `![alt](src)`. el daemon ya publico el archivo local en el repo del buzon
// (recetas/mostrar_imagen.py), asi que `src` es una ruta del repo (`img/<hash>-<nombre>.png`) y se
// baja con el mismo token, o una url http(s) que va directo.
var RE_IMG = /!\[([^\]\n]*)\]\(\s*([^)\s]+)\s*\)/g;
function att(s){ return U.att(s); }   // el texto ya viene escapado
function conImagenes(l){
  RE_IMG.lastIndex = 0;
  if(l.indexOf("![") < 0 || !RE_IMG.test(l)) return null;
  RE_IMG.lastIndex = 0;
  return l.replace(RE_IMG, function(m0, alt, src){
    return '<span class="img" data-src="' + att(src) + '" data-alt="' + att(alt) + '">' +
           imgHueco(src) + '</span>';
  });
}
// 1805: el alto de cada imagen queda guardado (`src -> [ancho, alto]`) y el hueco lo reserva ANTES de
// bajarla: una foto que carga tarde es la causa mas comun de que el chat pegue el salto.
var IMG_DIM = E.IMG_DIM;
var imgDim = _estadoBase.imgDim;
function imgDimDe(src){ return imgDim[src] || imgDim[srcBuzon(src)] || null; }
function imgDimGuardar(src, im){
  if(!im || !im.naturalWidth || !im.naturalHeight) return;
  var v = imgDimDe(src);
  if(v && v[0] === im.naturalWidth && v[1] === im.naturalHeight) return;
  imgDim[src] = imgDim[srcBuzon(src)] = [im.naturalWidth, im.naturalHeight];
  try{ localStorage.setItem(IMG_DIM, JSON.stringify(imgDim)); }catch(x){}
}
function imgHueco(src){
  var d = imgDimDe(src);
  return d ? '<span class="hueco" style="width:' + d[0] + 'px;aspect-ratio:' + d[0] + '/' + d[1] + '"></span>'
           : '<span class="cargando">bajando imagen...</span>';
}
var imgUrls = {};        // src -> object url (una sola bajada por imagen)
var IMG_CACHE = E.IMG_CACHE;
function imgCacheOk(){ return typeof caches !== "undefined" && /^https?:/i.test(location.protocol || ""); }
function imgCacheUrl(repo){ return location.origin + "/__imgcache__/" + String(repo || "").split("?")[0].replace(/^\/+/, ""); }
function imgCacheLeer(repo){
  if(!imgCacheOk() || String(repo || "").indexOf("?") >= 0) return Promise.resolve(null);
  return caches.open(IMG_CACHE).then(function(c){ return c.match(imgCacheUrl(repo)); })
    .then(function(r){ return r && r.ok ? r.blob() : null; }).catch(function(){ return null; });
}
function imgCacheGuardar(repo, b){
  if(!imgCacheOk() || !b) return;
  caches.open(IMG_CACHE).then(function(c){ c.put(imgCacheUrl(repo), new Response(b)); }).catch(function(){});
}
function srcBuzon(src){ return U.srcBuzon(src); }
function bajarImagen(src){
  if(/^(https?:|data:)/i.test(src)) return Promise.resolve(src);
  var repo = srcBuzon(src), repoLimpio = repo.split("?")[0];
  if(imgUrls[src]) return Promise.resolve(imgUrls[src]);
  if(imgUrls[repo]) return Promise.resolve(imgUrls[src] = imgUrls[repo]);
  var local = !/^(img|audio)\//.test(src);
  return imgCacheLeer(repo).then(function(bCache){
    if(bCache) return bCache;
    return (/^(img|audio)\//.test(repo) ? bajarBlob(repo) : Promise.reject(new Error("local")))
      .catch(function(e){ if(!local) throw e; return bajarLocal(src); })
      .then(function(b){ imgCacheGuardar(repoLimpio, b); return b; });
  }).then(function(b){
    imgUrls[repoLimpio] = imgUrls[repo] = imgUrls[src] = URL.createObjectURL(b);
    return imgUrls[src];
  });
}
// 3022 {recibe}: una ruta del server (`/home/...`, `~/...`, `qa/...` del tema) se la pido al server, no 404
function bajarLocal(src){
  if(!ctx.token) return Promise.reject(new Error("sin server"));
  var limpio = (src || "").split("?")[0];
  return esperarLanAdjunto(false).then(function(){
    if(!ctx.lan.base) throw new Error("sin server");
    return lanFetch(ctx.lan.base + "/local?ruta=" + encodeURIComponent(limpio) + "&tema=" + encodeURIComponent(temaActivo() || ""),
                    {headers: {"authorization": "Bearer " + ctx.token}, cache: "no-store"})
      .then(function(r){ if(!r.ok) throw new Error("http " + r.status); return r.blob(); });
  });
}

// Descarga autenticada en 1 click de archivos entregables (`archivo/<hash>-<nombre>` o `archivo-local`)
// via LAN, Tailscale o nube Caddy (`Authorization: Bearer <token>` -> Blob -> `<a download>`).
var ultDescargaArchivo = null;
function _marcarEstadoArchivo(el, clase, txtSt, limpiarMs){
  if(!el || !el.classList) return;
  el.classList.remove("bajando", "ok", "err");
  if(clase) el.classList.add(clase);
  if(txtSt) el.dataset.st = txtSt;
  else delete el.dataset.st;
  clearTimeout(el.__archT);
  if(limpiarMs > 0){
    el.__archT = setTimeout(function(){
      el.classList.remove("bajando", "ok", "err");
      delete el.dataset.st;
    }, limpiarMs);
  }
}
function bajarArchivo(elOrRuta){
  var el = (elOrRuta && elOrRuta.nodeType === 1) ? elOrRuta : null;
  var ruta = el ? (el.dataset.archivo || "") : (typeof elOrRuta === "string" ? elOrRuta : "");
  var rutaLocal = el ? (el.dataset.archivoLocal || "") : "";
  var nomDef = (el && el.dataset.nombre) || U.nombreArchivoLimpio(ruta || rutaLocal, "archivo");
  if(!ruta && !rutaLocal) return Promise.reject(new Error("sin archivo"));
  if(el && el.dataset.bajando === "1") return Promise.resolve({ok: false, motivo: "en curso"});
  if(el){
    el.dataset.bajando = "1";
    _marcarEstadoArchivo(el, "bajando", "bajando...", 0);
  }
  return esperarLanAdjunto(true).then(function(){
    if(!ctx.lan.base || !ctx.token) throw new Error("sin conexión al server");
    var url = ruta
      ? (ctx.lan.base + "/" + ruta.replace(/^\/+/, ""))
      : (ctx.lan.base + "/archivo-local?ruta=" + encodeURIComponent(rutaLocal) + "&tema=" + encodeURIComponent(temaActivo() || ""));
    return lanFetch(url, {headers: {"authorization": "Bearer " + ctx.token}, cache: "no-store"});
  }).then(function(r){
    if(!r || !r.ok) throw new Error("http " + (r ? r.status : 0));
    var hdrNom = (r.headers && typeof r.headers.get === "function") ? r.headers.get("x-archivo-nombre") : "";
    var nom = (hdrNom || nomDef || "archivo").replace(/[\/\\]/g, "_");
    return r.blob().then(function(b){ return {blob: b, nombre: nom}; });
  }).then(function(res){
    var objUrl = URL.createObjectURL(res.blob);
    var a = document.createElement("a");
    a.href = objUrl;
    a.download = res.nombre;
    a.style.display = "none";
    document.body.appendChild(a);
    try{ a.click(); } finally { document.body.removeChild(a); }
    setTimeout(function(){ try{ URL.revokeObjectURL(objUrl); }catch(x){} }, 60000);
    ultDescargaArchivo = {ok: true, nombre: res.nombre, bytes: res.blob ? res.blob.size : 0, ruta: ruta || rutaLocal};
    if(el){
      delete el.dataset.bajando;
      _marcarEstadoArchivo(el, "ok", "bajado", 2500);
    }
    return ultDescargaArchivo;
  }).catch(function(e){
    var msg = (e && e.message) ? String(e.message) : "error";
    ultDescargaArchivo = {ok: false, nombre: nomDef, error: msg, ruta: ruta || rutaLocal};
    if(el){
      delete el.dataset.bajando;
      _marcarEstadoArchivo(el, "err", "error: " + msg, 4000);
    }
    return ultDescargaArchivo;
  });
}
var IMG_REINTENTOS_MS = E.IMG_REINTENTOS_MS;
function cargarSpanImagen(sp, forzarLan){
  if(!sp || sp.querySelector("img") || sp.dataset.cargando === "1") return;
  var src = sp.dataset.src, alt = sp.dataset.alt || src;
  if(!src) return;
  if(sp.querySelector(".rota")) sp.innerHTML = imgHueco(src);
  sp.dataset.cargando = "1";
  var antes = forzarLan && !ctx.lan.base ? esperarLanAdjunto(true) : Promise.resolve(ctx.lan.base);
  antes.then(function(){ return bajarImagen(src); }).then(function(url){
    delete sp.dataset.cargando;
    delete sp.dataset.reintentos;
    delete sp.dataset.recuperable;
    var pego = pegadoAbajo(), ancla = pego ? null : anclaMedir();   // 1805
    sp.innerHTML = "";
    var im = document.createElement("img");
    var dim = imgDimDe(src);
    if(dim) im.style.aspectRatio = dim[0] + "/" + dim[1];      // el alto ya estaba reservado: no se mueve
    im.src = url; im.alt = alt; im.title = alt;
    im.addEventListener("click", function(){ verImagen(url, alt); });
    im.addEventListener("load", function(){
      imgDimGuardar(src, im);
      if(pego) alFinal(); else if(ancla) anclaPoner(ancla);
    });
    var pie = document.createElement("span");
    pie.className = "pie"; pie.textContent = alt;
    sp.appendChild(im); sp.appendChild(pie);
  }).catch(function(e){
    delete sp.dataset.cargando;
    if(sp.querySelector("img")) return;   // ya estaba pintada bien: una re-bajada que falla no la pisa
    var recuperable = !!(e && (e.transitorio || e.sinLan)) || (!ctx.lan.base && !!ctx.token);
    if(recuperable) sp.dataset.recuperable = "1";
    else delete sp.dataset.recuperable;
    sp.innerHTML = '<span class="rota" role="button" tabindex="0" title="tocar para reintentar"></span>';
    var rEl = sp.firstChild;
    rEl.textContent = "no pude bajar la imagen (" + (e && e.message) + "): " + alt;
    function reintentarAhora(){
      delete sp.dataset.reintentos;
      cargarSpanImagen(sp, true);
    }
    rEl.addEventListener("click", reintentarAhora);
    rEl.addEventListener("keydown", function(ev){
      if(ev.key === "Enter" || ev.key === " "){ ev.preventDefault(); reintentarAhora(); }
    });
    var n = parseInt(sp.dataset.reintentos || "0", 10) || 0;
    if(recuperable && n < IMG_REINTENTOS_MS.length){
      sp.dataset.reintentos = String(n + 1);
      setTimeout(function(){
        if(!sp.isConnected || sp.querySelector("img") || !sp.querySelector(".rota")) return;
        cargarSpanImagen(sp, !ctx.lan.base);
      }, IMG_REINTENTOS_MS[n]);
    }
  });
}
function cargarImagenes(nodo, forzarLan){
  var spans = nodo && nodo.querySelectorAll ? nodo.querySelectorAll(".img[data-src]") : [];
  Array.prototype.forEach.call(spans, function(sp){ cargarSpanImagen(sp, !!forzarLan); });
}
function reintentarImagenesRotas(todas){
  if(!ctx.lan.base || !lista) return;
  var sel = todas ? ".img[data-src]" : '.img[data-src][data-recuperable="1"]';
  var spans = lista.querySelectorAll(sel);
  Array.prototype.forEach.call(spans, function(sp){
    if(sp.querySelector(".rota")) cargarSpanImagen(sp, false);
  });
}
// 1652 (facundo, 2026-09-15): pinch con dos dedos, arrastre con zoom, doble toque vuelve a 1x, rueda en desktop.
// la imagen nunca se va de la pantalla (`vzLimitar`) y salir anda siempre: `✕` fija, tocar el fondo a 1x, esc (`escTope`)
var VZ_MAX = E.VZ_MAX, VZ_DOBLE_MS = E.VZ_DOBLE_MS;
function verImagen(url, alt){
  var v = document.createElement("div");
  v.id = "visor";
  var im = document.createElement("img");
  im.src = url; im.alt = alt || ""; im.draggable = false;
  var x = document.createElement("span");
  x.className = "cerrar"; x.textContent = "✕";
  x.setAttribute("role", "button"); x.setAttribute("aria-label", "cerrar");
  v.appendChild(im); v.appendChild(x);
  var z = {s: 1, tx: 0, ty: 0}, ptrs = {}, gesto = null, movio = false, ultTap = {t: 0, x: 0, y: 0};
  function pintar(){
    im.style.transform = "translate(" + z.tx + "px," + z.ty + "px) scale(" + z.s + ")";
    v.classList.toggle("zoom", z.s > 1.01);
  }
  function limitar(){                               // sin huecos: centrada si entra, bordes pegados si sobra
    z.s = Math.min(VZ_MAX, Math.max(1, z.s));
    var mx = Math.max(0, (im.offsetWidth * z.s - v.clientWidth) / 2);
    var my = Math.max(0, (im.offsetHeight * z.s - v.clientHeight) / 2);
    z.tx = Math.min(mx, Math.max(-mx, z.tx));
    z.ty = Math.min(my, Math.max(-my, z.ty));
  }
  function escalarEn(s2, fx, fy){                  // fx/fy: punto de pantalla que queda quieto
    var r = v.getBoundingClientRect(), cx = fx - r.left - r.width / 2, cy = fy - r.top - r.height / 2;
    s2 = Math.min(VZ_MAX, Math.max(1, s2));
    z.tx = cx - (cx - z.tx) * (s2 / z.s); z.ty = cy - (cy - z.ty) * (s2 / z.s); z.s = s2;
    limitar(); pintar();
  }
  function lista(){ return Object.keys(ptrs).map(function(k){ return ptrs[k]; }); }
  function arrancar(){
    var p = lista();
    if(p.length >= 2){
      gesto = {tipo: "pinch", d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1, s: z.s,
               mx: (p[0].x + p[1].x) / 2, my: (p[0].y + p[1].y) / 2, tx: z.tx, ty: z.ty};
    } else if(p.length === 1){
      gesto = {tipo: "arrastre", x: p[0].x, y: p[0].y, tx: z.tx, ty: z.ty};
    } else gesto = null;
  }
  v.addEventListener("pointerdown", function(e){
    if(e.target === x) return;
    if(e.isPrimary){ ptrs = {}; movio = false; }   // primer dedo: si quedo un puntero sin soltar (safari, cancel), se limpia
    ptrs[e.pointerId] = {x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY};
    try{ v.setPointerCapture(e.pointerId); }catch(err){}
    if(Object.keys(ptrs).length >= 2) movio = true;   // dos dedos nunca es un toque que cierra
    arrancar();
  });
  v.addEventListener("pointermove", function(e){
    var q = ptrs[e.pointerId];
    if(!q || !gesto) return;
    q.x = e.clientX; q.y = e.clientY;
    if(Math.hypot(q.x - q.x0, q.y - q.y0) > 8) movio = true;
    var p = lista();
    if(gesto.tipo === "pinch" && p.length >= 2){
      var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1;
      var mx = (p[0].x + p[1].x) / 2, my = (p[0].y + p[1].y) / 2;
      z.tx = gesto.tx + (mx - gesto.mx); z.ty = gesto.ty + (my - gesto.my);   // el punto medio arrastra
      z.s = gesto.s;
      escalarEn(gesto.s * d / gesto.d, mx, my);
    } else if(gesto.tipo === "arrastre" && z.s > 1.01){
      z.tx = gesto.tx + (q.x - gesto.x); z.ty = gesto.ty + (q.y - gesto.y);
      limitar(); pintar();
    }
    e.preventDefault();
  });
  function soltar(e){
    var q = ptrs[e.pointerId];
    delete ptrs[e.pointerId];
    arrancar();                                     // de dos a un dedo sigue como arrastre, sin salto
    if(!q || e.type === "pointercancel" || movio || Object.keys(ptrs).length) return;
    var t = Date.now();
    if(t - ultTap.t < VZ_DOBLE_MS && Math.hypot(e.clientX - ultTap.x, e.clientY - ultTap.y) < 30){
      ultTap.t = 0;
      if(z.s > 1.01){ z.s = 1; z.tx = 0; z.ty = 0; pintar(); movio = true; }   // doble toque: vuelve a 1x
      else { escalarEn(2.5, e.clientX, e.clientY); movio = true; }
    } else ultTap = {t: t, x: e.clientX, y: e.clientY};
  }
  v.addEventListener("pointerup", soltar);
  v.addEventListener("pointercancel", soltar);
  v.addEventListener("wheel", function(e){          // desktop: rueda o trackpad escala en el cursor
    e.preventDefault();
    escalarEn(z.s * Math.exp(-e.deltaY / 300), e.clientX, e.clientY);
  }, {passive: false});
  ["gesturestart", "gesturechange", "gestureend"].forEach(function(n){   // safari: que no escale la pagina
    v.addEventListener(n, function(e){ e.preventDefault(); }, {passive: false});
  });
  v.addEventListener("dblclick", function(e){ e.preventDefault(); });
  function reacomodar(){ limitar(); pintar(); }
  function cerrar(){
    if(v.parentNode) v.parentNode.removeChild(v);
    window.removeEventListener("resize", reacomodar);
  }
  v.__cerrar = cerrar;
  v.__z = z;                                        // para las pruebas: escala y corrimiento de adentro
  x.addEventListener("click", function(e){ e.stopPropagation(); cerrar(); });
  v.addEventListener("click", function(e){        // el fondo cierra solo a 1x y si no fue un gesto
    if(e.target === im || z.s > 1.01 || movio){ movio = false; return; }
    cerrar();
  });
  window.addEventListener("resize", reacomodar);
  im.addEventListener("load", reacomodar);
  document.body.appendChild(v);
}
// 6949 {tablero-stream-cronologia-y-videos}: videos inline (.mov/.mp4/.webm) en el chat con reproductor y visor
var RE_VID = /!?\[([^\]\n]*)\]\(\s*(video\/[\w][\w.@%+-]*)\s*\)/g;
var videoUrls = {};
function conVideos(l){
  RE_VID.lastIndex = 0;
  if(l.indexOf("](video/") < 0 || !RE_VID.test(l)) return null;
  RE_VID.lastIndex = 0;
  return l.replace(RE_VID, function(m0, alt, src){
    return '<span class="vid" data-src="' + att(src) + '" data-alt="' + att(alt) + '">' +
           '<span class="cargando">bajando video...</span></span>';
  });
}
function normalizarBlobVideo(blob, src){
  if(!blob) return blob;
  try{
    var t = String(blob.type || "").toLowerCase();
    var esMov = /\.mov(?:\?|$)/i.test(String(src || "")) || t === "video/quicktime";
    if(esMov){
      var vProbe = document.createElement("video");
      var sopMov = vProbe && typeof vProbe.canPlayType === "function" ? vProbe.canPlayType("video/quicktime") : "";
      var sopMp4 = vProbe && typeof vProbe.canPlayType === "function" ? vProbe.canPlayType("video/mp4") : "";
      if(!sopMov && sopMp4) return new Blob([blob], {type: "video/mp4"});
    }
    if(!t || t === "application/octet-stream"){
      var extM = /\.(mp4|m4v|webm|ogv|mov)(?:\?|$)/i.exec(String(src || ""));
      var mimeM = extM ? ({mp4: "video/mp4", m4v: "video/mp4", webm: "video/webm", ogv: "video/ogg", mov: "video/mp4"}[extM[1].toLowerCase()] || "video/mp4") : "video/mp4";
      return new Blob([blob], {type: mimeM});
    }
  }catch(x){}
  return blob;
}
function bajarVideo(src){
  if(/^(https?:|blob:|data:)/i.test(src)) return Promise.resolve(src);
  var repo = String(src || "").split("?")[0];
  if(videoUrls[src]) return Promise.resolve(videoUrls[src]);
  if(videoUrls[repo]) return Promise.resolve(videoUrls[src] = videoUrls[repo]);
  return bajarBlob(src).then(function(b){
    var bn = normalizarBlobVideo(b, src);
    var u = URL.createObjectURL(bn);
    videoUrls[repo] = videoUrls[src] = u;
    return u;
  });
}
function verVideo(url, alt){
  var v = document.createElement("div");
  v.id = "visor";
  var vid = document.createElement("video");
  vid.src = url; vid.controls = true; vid.autoplay = true; vid.playsInline = true;
  if(alt) vid.title = alt;
  var x = document.createElement("span");
  x.className = "cerrar"; x.textContent = "✕";
  x.setAttribute("role", "button"); x.setAttribute("aria-label", "cerrar");
  v.appendChild(vid); v.appendChild(x);
  function cerrar(){
    try{ vid.pause(); }catch(e){}
    if(v.parentNode) v.parentNode.removeChild(v);
  }
  v.__cerrar = cerrar;
  x.addEventListener("click", function(e){ e.stopPropagation(); cerrar(); });
  v.addEventListener("click", function(e){ if(e.target === v) cerrar(); });
  document.body.appendChild(v);
}
function cargarVideos(nodo){
  var spans = nodo && nodo.querySelectorAll ? nodo.querySelectorAll(".vid[data-src]") : [];
  Array.prototype.forEach.call(spans, function(sp){
    if(sp.dataset.cargando || sp.querySelector("video")) return;
    if(sp.querySelector(".rota")){
      if(!ctx.lan.base) return;
      sp.innerHTML = '<span class="cargando">bajando video...</span>';
    }
    sp.dataset.cargando = "1";
    var src = sp.dataset.src, alt = sp.dataset.alt || src.split("/").pop() || "video";
    bajarVideo(src).then(function(url){
      var pego = pegadoAbajo(), ancla = pego ? null : anclaMedir();
      sp.innerHTML = "";
      delete sp.dataset.cargando;
      var vid = document.createElement("video");
      vid.src = url; vid.controls = true; vid.playsInline = true; vid.preload = "metadata";
      vid.title = alt;
      vid.addEventListener("loadedmetadata", function(){
        if(pego) alFinal(); else if(ancla) anclaPoner(ancla);
      });
      var pie = document.createElement("span");
      pie.className = "pie";
      var nom = document.createElement("span");
      nom.textContent = alt;
      var btnAmp = document.createElement("button");
      btnAmp.type = "button"; btnAmp.className = "vid-btn"; btnAmp.textContent = "ampliar";
      btnAmp.addEventListener("click", function(){ verVideo(url, alt); });
      var linkBaj = document.createElement("a");
      linkBaj.className = "vid-btn"; linkBaj.href = url; linkBaj.download = alt; linkBaj.textContent = "bajar";
      pie.appendChild(nom); pie.appendChild(btnAmp); pie.appendChild(linkBaj);
      sp.appendChild(vid); sp.appendChild(pie);
    }).catch(function(e){
      delete sp.dataset.cargando;
      if(sp.querySelector("video")) return;
      sp.innerHTML = '<span class="rota"></span>';
      sp.firstChild.textContent = "no pude bajar el video (" + (e && e.message) + "): " + alt;
    });
  });
}
// [extraido a web/modulos/votador.js]
// [extraido a web/modulos/chat.js]
// [extraido a web/modulos/cajas.js]
// ---------- camara: una foto desde el celu o la compu (facundo, 2026-09-11) ----------
// "se puede poner una funcion tipo camara aca? como en whatsapp". el boton abre la camara (en el celu;
// en desktop el selector de archivos), la foto se achica a menos de FOTO_TOPE, se sube al **mismo repo
// del buzon** que widgets.json y tabs.json (`img/<hash>-<nombre>.jpg`, contents api, mismo token) y
// sale como un mensaje normal de la pestaña activa con su `tema x:`. la web la pinta inline con el
// mismo camino que las imagenes del daemon (`bajarImagen`), y el daemon la baja a tmp/ y le pasa la
// ruta local al modelo (`recetas/mostrar_imagen.recibir_web`).
var FOTO_TOPE = 2 * 1024 * 1024;    // tope de subida: menos de 2 mb
var VIDEO_TOPE = 100 * 1024 * 1024; // 6949: grabaciones de pantalla (.mov/.mp4/.webm) hasta 100 mb
var LAN_VIDEO_MS = 120000;          // 6949: timeout generoso para subida LAN de videos pesados
var FOTO_LADO = 1600;               // lado mayor; alcanza para leer una captura de celu
var FOTO_Q = [0.82, 0.7, 0.6, 0.5, 0.4];
var FOTO_DEC_MS = 15000;            // 6928: tope de decodificación/compresión para nunca trabar `#camara`
var subiendoFoto = false;
var subiendoFotoDesde = 0;
var colaFotos = [];

function leerImagen(file){
  return new Promise(function(res, rej){
    var url = URL.createObjectURL(file), im = new Image(), listo = false;
    var tmo = setTimeout(function(){
      if(listo) return;
      listo = true;
      try{ URL.revokeObjectURL(url); }catch(x){}
      rej(new Error("timeout al leer la imagen"));
    }, FOTO_DEC_MS);
    im.onload = function(){ if(listo) return; listo = true; clearTimeout(tmo); res({im: im, url: url}); };
    im.onerror = function(){ if(listo) return; listo = true; clearTimeout(tmo); try{ URL.revokeObjectURL(url); }catch(x){} rej(new Error("no pude leer la imagen")); };
    im.src = url;
  });
}
// achica y recomprime hasta entrar en FOTO_TOPE. si el navegador no puede decodificarla (heic) y el
// archivo ya entra, se sube tal cual.
function comprimirFoto(file){
  return leerImagen(file).then(function(r){
    var esc = Math.min(1, FOTO_LADO / Math.max(r.im.width, r.im.height, 1));
    var c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(r.im.width * esc));
    c.height = Math.max(1, Math.round(r.im.height * esc));
    try{
      var ctx = c.getContext("2d");
      if(!ctx) throw new Error("sin canvas 2d");
      ctx.drawImage(r.im, 0, 0, c.width, c.height);
    }finally{
      try{ URL.revokeObjectURL(r.url); }catch(x){}
    }
    var i = 0;
    function intento(){
      return new Promise(function(res, rej){
        var hecho = false;
        var tmo = setTimeout(function(){
          if(hecho) return;
          hecho = true;
          rej(new Error("timeout al comprimir la foto"));
        }, FOTO_DEC_MS);
        try{
          c.toBlob(function(b){
            if(hecho) return;
            hecho = true; clearTimeout(tmo);
            b ? res(b) : rej(new Error("no pude comprimir la foto"));
          }, "image/jpeg", FOTO_Q[i]);
        }catch(err){
          if(hecho) return;
          hecho = true; clearTimeout(tmo);
          rej(err);
        }
      }).then(function(b){
        if(b.size <= FOTO_TOPE || i >= FOTO_Q.length - 1) return b;
        i++; return intento();
      });
    }
    return intento();
  }).catch(function(e){
    if(file.size <= FOTO_TOPE) return file;      // heic o similar: va tal cual si entra
    throw e;
  });
}
function bytesAb64(u8){
  var s = "", paso = 0x8000;
  for(var i = 0; i < u8.length; i += paso) s += String.fromCharCode.apply(null, u8.subarray(i, i + paso));
  return btoa(s);
}
function sha256Js12(buf){
  // 6928: respaldo determinista cuando el board corre sobre HTTP LAN sin `crypto.subtle`
  var data = buf instanceof Uint8Array ? buf : new Uint8Array(buf || 0);
  var K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  var l = data.length, bitLen = l * 8;
  var padLen = ((l + 9 + 63) >> 6) << 6;
  var m = new Uint8Array(padLen);
  m.set(data);
  m[l] = 0x80;
  var hi = Math.floor(bitLen / 0x100000000), lo = bitLen >>> 0;
  m[padLen - 8] = (hi >>> 24) & 255; m[padLen - 7] = (hi >>> 16) & 255;
  m[padLen - 6] = (hi >>> 8) & 255;  m[padLen - 5] = hi & 255;
  m[padLen - 4] = (lo >>> 24) & 255; m[padLen - 3] = (lo >>> 16) & 255;
  m[padLen - 2] = (lo >>> 8) & 255;  m[padLen - 1] = lo & 255;
  var W = new Int32Array(64);
  for(var off = 0; off < padLen; off += 64){
    for(var i = 0; i < 16; i++){
      W[i] = (m[off + i*4] << 24) | (m[off + i*4 + 1] << 16) | (m[off + i*4 + 2] << 8) | m[off + i*4 + 3];
    }
    for(var j = 16; j < 64; j++){
      var s0 = ((W[j-15] >>> 7) | (W[j-15] << 25)) ^ ((W[j-15] >>> 18) | (W[j-15] << 14)) ^ (W[j-15] >>> 3);
      var s1 = ((W[j-2] >>> 17) | (W[j-2] << 15)) ^ ((W[j-2] >>> 19) | (W[j-2] << 13)) ^ (W[j-2] >>> 10);
      W[j] = (W[j-16] + s0 + W[j-7] + s1) | 0;
    }
    var a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
    for(var t = 0; t < 64; t++){
      var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      var ch = (e & f) ^ ((~e) & g);
      var t1 = (h + S1 + ch + K[t] + W[t]) | 0;
      var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      var maj = (a & b) ^ (a & c) ^ (b & c);
      var t2 = (S0 + maj) | 0;
      h=g; g=f; f=e; e=(d + t1) | 0; d=c; c=b; b=a; a=(t1 + t2) | 0;
    }
    H[0]=(H[0]+a)|0; H[1]=(H[1]+b)|0; H[2]=(H[2]+c)|0; H[3]=(H[3]+d)|0;
    H[4]=(H[4]+e)|0; H[5]=(H[5]+f)|0; H[6]=(H[6]+g)|0; H[7]=(H[7]+h)|0;
  }
  var hex = "";
  for(var x = 0; x < 2; x++) hex += ("00000000" + (H[x] >>> 0).toString(16)).slice(-8);
  return hex.slice(0, 12);
}
function sha12(buf){
  if(typeof crypto !== "undefined" && crypto && crypto.subtle && typeof crypto.subtle.digest === "function"){
    try{
      return crypto.subtle.digest("SHA-256", buf).then(function(h){
        return [].map.call(new Uint8Array(h).subarray(0, 6), function(b){
          return ("0" + b.toString(16)).slice(-2); }).join("");
      }, function(){ return sha256Js12(buf); });
    }catch(e){}
  }
  return Promise.resolve(sha256Js12(buf));
}
function nombreFoto(hash, file){
  var base = (file.name || "foto.jpg").replace(/[^\w.-]+/g, "-");
  if(!/\.(png|jpe?g|gif|webp)$/i.test(base)) base += ".jpg";
  return "img/" + hash + "-" + base.slice(-60);
}
function fmtBytes(n){
  var b = Number(n || 0);
  if(b >= 1024 * 1024) return (b / (1024 * 1024)).toFixed(1) + " MB";
  if(b >= 1024) return Math.round(b / 1024) + " KB";
  return b + " B";
}
function nombreVideo(hash, file){
  var orig = String((file && file.name) || "video.mov");
  var mExt = /\.(mov|mp4|m4v|webm|ogv|mkv|avi|3gp)$/i.exec(orig);
  var tipo = String((file && file.type) || "").toLowerCase();
  var ext = mExt ? mExt[0].toLowerCase() : (tipo === "video/webm" ? ".webm" : tipo === "video/mp4" ? ".mp4" : ".mov");
  var sinExt = mExt ? orig.slice(0, -mExt[0].length) : orig;
  var limpio = sinExt.replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "");
  if(!limpio) limpio = "video";
  return "video/" + hash + "-" + limpio.slice(-52) + ext;
}
function subirFoto(ruta, b64, bytes){ return subirBuzon(ruta, b64, "foto", bytes); }
function subirVideo(ruta, bytes, b64){ return subirBuzon(ruta, b64 || null, "video", bytes); }
// 6928 + 6949: burbuja optimista inmediata mientras la foto o video sube (sin texto transitorio "subiendo", 1658)
function safeAltMedia(nombre, def){
  var s = String(nombre || def || "archivo").replace(/[\[\]\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  return s || def || "archivo";
}
function burbujaEnviandoFoto(files, pieTexto, tsEnvio, tema){
  try{
    var srcsImg = [], srcsVid = [], lineasPrev = [];
    files.forEach(function(f, idx){
      if(esVideoArchivo(f)){
        var sv = "video/enviando-" + tsEnvio + "-" + idx + ".mp4";
        videoUrls[sv] = URL.createObjectURL(normalizarBlobVideo(f, f.name));
        srcsVid.push(sv);
        lineasPrev.push("![" + safeAltMedia(f.name, "video.mov") + "](" + sv + ")");
      } else {
        var sr = "img/enviando-" + tsEnvio + "-" + idx + ".jpg";
        imgUrls[sr] = URL.createObjectURL(f);
        srcsImg.push(sr);
        lineasPrev.push("![" + safeAltMedia(f.name, "foto") + "](" + sr + ")");
      }
    });
    var pie = (pieTexto || "").trim();
    var m = {id: "envf:" + tsEnvio, clase: "yo", quien: QUIEN_F,
             texto: (pie ? pie + "\n" : "") + lineasPrev.join("\n"),
             iso: new Date(tsEnvio).toISOString(), explicito: true, tema: tema,
             enviando: true, prevSrcs: srcsImg, prevVidSrcs: srcsVid};
    ctx.msgsCom.push(m); ctx.msgs.push(m); pintarMsg(m, false);
    if(deEstaTab(tema, temaActivo())) alFinal();
    return m;
  }catch(e){ return null; }
}
function sacarEnviandoFoto(m){
  if(!m) return;
  [ctx.msgsCom, ctx.msgs].forEach(function(l){ var i = l.indexOf(m); if(i >= 0) l.splice(i, 1); });
  var n = lista && lista.querySelector('.msg[data-id="' + m.id + '"]');
  if(n) n.remove();
  (m.prevSrcs || []).forEach(function(sr){
    try{ if(imgUrls[sr]) URL.revokeObjectURL(imgUrls[sr]); }catch(e){}
    delete imgUrls[sr];
  });
  (m.prevVidSrcs || []).forEach(function(sv){
    try{ if(videoUrls[sv]) URL.revokeObjectURL(videoUrls[sv]); }catch(e){}
    delete videoUrls[sv];
  });
}
function esperarEnvioLibre(maxMs){
  var fin = Date.now() + (maxMs || 4000);
  return new Promise(function(res){
    function mirar(){
      if(!ctx.enviando || Date.now() >= fin){ res(); return; }
      setTimeout(mirar, 80);
    }
    mirar();
  });
}
// el camino entero: comprimir -> hash -> subir -> mandar el mensaje de la pestaña donde se mando.
function mandarFoto(file, pieTexto, tsEnvio, temaDestino){
  // 3341: `file` puede ser una lista: se suben todas y viajan juntas en UN mensaje, en el orden en que se eligieron
  var files = (Array.isArray(file) ? file : [file]).filter(Boolean);
  if(!files.length) return Promise.resolve();
  tsEnvio = tsEnvio || Date.now();      // se mando ahora, aunque el mensaje salga cuando termine de subir
  var tema = temaDestino || temaActivo();
  if(!ctx.token && !ctx.fotoStub){ sistema("no se puede subir la foto sin token", "error"); return Promise.resolve(); }
  // 6928: si hay otra subida de foto en vuelo, encolar en vez de descartar en silencio
  if(subiendoFoto){
    if(subiendoFotoDesde && (Date.now() - subiendoFotoDesde) > 90000){
      subiendoFoto = false; $("camara").disabled = false;
    } else {
      return new Promise(function(res){
        colaFotos.push({files: files, pieTexto: pieTexto, tsEnvio: tsEnvio, tema: tema, res: res});
      });
    }
  }
  return mandarFotoYa(files, pieTexto, tsEnvio, tema);
}
function mandarVideo(file, pieTexto, tsEnvio, temaDestino){
  return mandarFoto(file, pieTexto, tsEnvio, temaDestino);
}
function mandarFotoYa(files, pieTexto, tsEnvio, tema){
  subiendoFoto = true;
  subiendoFotoDesde = Date.now();
  $("camara").disabled = true;   // 1658: mientras sube alcanza con el boton apagado,
                                 // sin ningun mensaje en el chat (el de la foto sale con `tsEnvio`)
  var tieneVideo = files.some(esVideoArchivo);
  if(tieneVideo) marcarOcupado("subiendo", true);
  var pieInicial = (pieTexto !== undefined ? pieTexto : txt.value || "").trim();
  var mPrev = burbujaEnviandoFoto(files, pieInicial, tsEnvio, tema);
  var ruta, lineas = [];
  function subirUna(f){
    if(esVideoArchivo(f)){
      var rVid;
      if(f.size > VIDEO_TOPE) return Promise.reject(new Error("el video pesa " + fmtBytes(f.size) + " (tope " + fmtBytes(VIDEO_TOPE) + ")"));
      return f.arrayBuffer().then(function(buf){
        return sha12(buf).then(function(h){
          rVid = nombreVideo(h, f);
          var u8 = new Uint8Array(buf);
          var b64Stub = ctx.fotoStub ? bytesAb64(u8.subarray(0, Math.min(u8.length, 64 * 1024))) : null;
          return subirVideo(rVid, u8, b64Stub);
        });
      }).then(function(){
        videoUrls[rVid] = URL.createObjectURL(normalizarBlobVideo(f, rVid));
        if(!ruta) ruta = rVid;
        lineas.push("![" + safeAltMedia(f.name, "video.mov") + "](" + rVid + ")");
      });
    }
    var blob, r_;
    return comprimirFoto(f).then(function(b){
      blob = b;
      if(blob.size > FOTO_TOPE) throw new Error("la foto pesa " + Math.round(blob.size / 1024) + " kb");
      return blob.arrayBuffer();
    }).then(function(buf){
      return sha12(buf).then(function(h){
        r_ = nombreFoto(h, f);
        return subirFoto(r_, bytesAb64(new Uint8Array(buf)), new Uint8Array(buf));
      });
    }).then(function(){
      imgUrls[r_] = URL.createObjectURL(blob);    // ya la tengo: no la bajo de nuevo para pintarla
      if(!ruta) ruta = r_;
      lineas.push("![" + (f.name || "foto") + "](" + r_ + ")");
    });
  }
  var antesLan = (ctx.lan.base || ctx.fotoStub) ? Promise.resolve(ctx.lan.base) : probarLan().catch(function(){ return null; });
  return Promise.resolve(antesLan).then(function(){
    return files.reduce(function(p, f){ return p.then(function(){ return subirUna(f); }); }, Promise.resolve());
  }).then(function(){
    var pie = (pieTexto !== undefined ? pieTexto : (txt.value || pieInicial || "")).trim();
    txt.value = ""; txt.style.height = "";
    return esperarEnvioLibre(4000).then(function(){
      sacarEnviandoFoto(mPrev); mPrev = null;
      return mandar((pie ? pie + "\n" : "") + lineas.join("\n"), tema, false, tsEnvio);
    }).then(function(resM){
      if(resM && resM.ok === false) throw new Error(resM.motivo || "no se pudo mandar");
      return resM;
    });
  }).catch(function(e){
    sacarEnviandoFoto(mPrev); mPrev = null;
    sistema((tieneVideo ? "no pude subir el video: " : "no pude subir la foto: ") + ((e && e.message) || e), "error");
    ruta = null;                                  // fallo: el que la mando la puede volver a adjuntar
  }).then(function(){
    if(tieneVideo) marcarOcupado("subiendo", false);
    subiendoFoto = false; subiendoFotoDesde = 0; $("camara").disabled = false;
    try{ $("foto").value = ""; }catch(x){}
    if(colaFotos.length){
      var sig = colaFotos.shift();
      mandarFotoYa(sig.files, sig.pieTexto, sig.tsEnvio, sig.tema).then(sig.res, function(){ sig.res(null); });
    }
    return ruta;
  });
}
function abrirSelectorFoto(ev){
  var bCam = $("camara"), f = $("foto");
  if(!f) return false;
  // 6928: si `grabador` quedó muerto (`inactive`) de un corte previo, limpiar el micro en vez de comerse el toque
  if(grabador){
    if(grabador.state && grabador.state === "inactive"){
      try{ soltarMicro(); }catch(x){ grabador = null; }
    } else {
      terminarGrabacion(false);
      return false;
    }
  }
  // 6928: si `subiendoFoto` quedó colgado sin actividad real > 90s, destrabarlo automáticamente
  if(subiendoFoto && subiendoFotoDesde && (Date.now() - subiendoFotoDesde) > 90000){
    subiendoFoto = false; subiendoFotoDesde = 0;
    if(bCam) bCam.disabled = false;
  }
  if(bCam){
    bCam.classList.add("tocando");
    setTimeout(function(){ bCam.classList.remove("tocando"); }, 180);
  }
  f.disabled = false;
  try{ f.value = ""; }catch(x){}
  if(ev && ev.isTrusted && typeof f.showPicker === "function"){
    try{ f.showPicker(); return true; }catch(err){}
  }
  f.click();
  return true;
}

// ---------- adjunto pendiente: la foto o el audio no se mandan solos (facundo, 2026-09-12) ----------
// "cuando suba una foto tengo que poder borrarla o escribir algo. es decir que no se mande
// automaticamente el mensaje". al elegir una imagen (camara, galeria, pegar, arrastrar) o al soltar
// el `[●]`, el archivo queda **pendiente** arriba del input: miniatura (o duracion + play) con una `×`
// que lo descarta. el input sigue editable y recien al tocar enviar (o enter en desktop) se sube al
// buzon y sale **un solo mensaje** con el `![](...)` / `[audio](...)` mas el texto que escribio.
// vive solo en memoria: no viaja en el borrador de `tabs.json` (un adjunto no se continua en otro
// dispositivo, el archivo no esta ahi).
var adjunto = null;      // {tipo:"img"|"aud", file|blob, mime, nombre, url, ms, fotos:[{file, nombre, url}]}
var FOTOS_TOPE = 10;     // 3341: fotos en un mismo mensaje

function pintarAdjunto(){
  var caja = $("adjunto");
  caja.innerHTML = "";
  if(!adjunto){ caja.classList.add("oculta"); return; }
  caja.classList.remove("oculta");
  var info = document.createElement("span");
  info.className = "adj-info";
  var n = document.createElement("span");
  n.className = "n";
  if(adjunto.tipo === "img" || adjunto.tipo === "vid" || adjunto.tipo === "media"){
    // 3341 + 6949: varias fotos y/o videos en un mismo mensaje, cada uno con su miniatura / previsualización
    var items = adjunto.items || adjunto.fotos || adjunto.videos || [{url: adjunto.url, nombre: adjunto.nombre, esVideo: adjunto.tipo === "vid", file: adjunto.file}];
    var nImg = 0, nVid = 0;
    var subInfo = document.createElement("span");
    items.forEach(function(fo){
      if(fo.esVideo){
        nVid++;
        var vd = document.createElement("video");
        vd.className = "adj-vid";
        vd.src = fo.url; vd.muted = true; vd.playsInline = true; vd.preload = "metadata";
        vd.title = "ver video (" + fo.nombre + ")";
        vd.addEventListener("click", function(){ verVideo(fo.url, fo.nombre); });
        vd.addEventListener("loadedmetadata", function(){
          if(items.length === 1 && isFinite(vd.duration) && vd.duration > 0){
            var sz = fo.file ? (" · " + fmtBytes(fo.file.size)) : "";
            subInfo.textContent = "video " + mmss(Math.round(vd.duration)) + sz + " listo, escribí algo y mandá";
          }
        });
        caja.appendChild(vd);
      } else {
        nImg++;
        var im = document.createElement("img");
        im.src = fo.url; im.alt = fo.nombre;
        caja.appendChild(im);
      }
    });
    if(items.length > 1){
      var pTit = [];
      if(nImg) pTit.push(nImg + (nImg === 1 ? " foto" : " fotos"));
      if(nVid) pTit.push(nVid + (nVid === 1 ? " video" : " videos"));
      n.textContent = pTit.join(" + ");
      subInfo.textContent = (nVid ? "adjuntos listos" : "fotos listas") + ", escribí algo y mandá";
    } else if(nVid === 1){
      var f0 = items[0];
      var sz0 = f0.file ? (" (" + fmtBytes(f0.file.size) + ")") : "";
      n.textContent = f0.nombre + sz0;
      subInfo.textContent = "video listo, escribí algo y mandá";
    } else {
      n.textContent = adjunto.nombre;
      subInfo.textContent = "foto lista, escribí algo y mandá";
    }
    info.appendChild(n);
    info.appendChild(subInfo);
  }else{
    caja.appendChild(reproductor(adjunto.url, "escuchar antes de mandar"));
    n.textContent = "audio " + mmss(Math.round((adjunto.ms || 0) / 1000));
    info.appendChild(n);
    info.appendChild(document.createTextNode("audio listo, escribí algo y mandá"));
    // 1650: el dictado del celu viaja escondido en el mensaje (lo lee el modelo), facundo no lo ve
  }
  caja.appendChild(info);
  var x = document.createElement("button");
  x.type = "button"; x.className = "adj-x"; x.textContent = "×";
  x.title = "descartar"; x.setAttribute("aria-label", "descartar el adjunto");
  x.addEventListener("click", function(){ descartarAdjunto(); txt.focus(); });
  caja.appendChild(x);
  ajustarCaja();
}
function descartarAdjunto(){
  var listaUrl = [];
  if(adjunto){
    if(adjunto.items) listaUrl = listaUrl.concat(adjunto.items);
    if(adjunto.fotos) listaUrl = listaUrl.concat(adjunto.fotos);
    if(adjunto.videos) listaUrl = listaUrl.concat(adjunto.videos);
    listaUrl.push(adjunto);
  }
  var vistasU = {};
  listaUrl.forEach(function(fo){
    if(fo && fo.url && /^blob:/.test(fo.url) && !vistasU[fo.url]){
      vistasU[fo.url] = true;
      try{ URL.revokeObjectURL(fo.url); }catch(e){}
    }
  });
  adjunto = null;
  pintarAdjunto();
}
function _sincronizarAdjuntoMedia(a){
  var items = a.items || [];
  var fotos = items.filter(function(x){ return !x.esVideo; });
  var videos = items.filter(function(x){ return x.esVideo; });
  a.fotos = fotos;
  a.videos = videos;
  a.tipo = (fotos.length && videos.length) ? "media" : (videos.length ? "vid" : "img");
  if(items.length){
    a.file = items[0].file;
    a.nombre = items[0].nombre;
    a.url = items[0].url;
    a.mime = (items[0].file && items[0].file.type) || (items[0].esVideo ? "video/quicktime" : "image/jpeg");
  }
  return a;
}
function adjuntarMedia(file, temaFijo){
  if(!file) return null;
  var esVid = esVideoArchivo(file);
  if(esVid && file.size > VIDEO_TOPE){
    sistema("el video pesa " + fmtBytes(file.size) + " (tope " + fmtBytes(VIDEO_TOPE) + ")", "error");
    return null;
  }
  var temaF = temaFijo || temaActivo();
  var urlObj = esVid ? URL.createObjectURL(normalizarBlobVideo(file, file.name)) : URL.createObjectURL(file);
  var item = {file: file, nombre: file.name || (esVid ? "video.mov" : "foto.jpg"), url: urlObj, esVideo: esVid};
  var esMediaExist = adjunto && (adjunto.tipo === "img" || adjunto.tipo === "vid" || adjunto.tipo === "media");
  var itemsPrev = esMediaExist ? (adjunto.items || adjunto.fotos || adjunto.videos || []) : [];
  if(esMediaExist && adjunto.tema === temaF && itemsPrev.length < FOTOS_TOPE){
    adjunto.items = itemsPrev.concat([item]);
    _sincronizarAdjuntoMedia(adjunto);
  }else{
    descartarAdjunto();
    adjunto = _sincronizarAdjuntoMedia({tema: temaF, items: [item]});
  }
  pintarAdjunto();
  txt.focus();
  return adjunto;
}
function adjuntarFoto(file, temaFijo){
  return adjuntarMedia(file, temaFijo);
}
function adjuntarVideo(file, temaFijo){
  return adjuntarMedia(file, temaFijo);
}
function adjuntarAudio(blob, mime, ms, dicho, temaFijo){
  if(!blob || !blob.size) return null;
  if(subiendoFoto) return null;   // {enviar}: un audio subiendo ya no descarta al siguiente (se encola solo)
  var temaA = temaFijo || temaActivo();
  // 2124 {audios}: dos audios seguidos. si ya hay uno esperando en el pie, ese sale (en orden, por la cola de
  // subida) y el nuevo toma su lugar: nunca se descarta un audio que facundo grabo
  if(adjunto && adjunto.tipo === "aud") mandarAdjunto(txt.value, (adjunto && adjunto.tema) || temaA); else descartarAdjunto();
  adjunto = {tipo: "aud", blob: blob, mime: mime || blob.type || "audio/webm",
             nombre: "audio", ms: ms || 0, url: URL.createObjectURL(blob),
             // lo que entendio el celu (1209): viaja en el mensaje, nunca se muestra (1650)
             dicho: (dicho && dicho.texto) || "", dictLocal: !!(dicho && dicho.local), tema: temaA};
  pintarAdjunto();
  return adjunto;
}
// enviar con adjunto: sube y manda **un solo** mensaje con el texto de la caja adentro.
function mandarAdjunto(texto, temaDestino){
  if(!adjunto) return Promise.resolve();
  var a = adjunto, pie = (texto || "").trim(), ts = Date.now();   // apretar enviar es la hora del mensaje
  var tema = temaDestino || (a && a.tema) || ctx.temaCaja || temaActivo();
  adjunto = null;                                // se saca del pie ya: no se manda dos veces
  pintarAdjunto();
  txt.value = ""; txt.style.height = "";
  borrarBorrador(tema);
  var p;
  if(a.tipo === "img" || a.tipo === "vid" || a.tipo === "media"){
    var itemsEnv = a.items || a.fotos || a.videos || [];
    p = mandarFoto(itemsEnv.length > 1 ? itemsEnv.map(function(fo){ return fo.file; }) : (itemsEnv[0] ? itemsEnv[0].file : a.file), pie, ts, tema);
  } else {
    p = mandarAudio(a.blob, a.mime, pie, ts, a.dicho ? {texto: a.dicho, local: a.dictLocal} : null, null, tema);
  }
  return Promise.resolve(p).then(function(r){
    if(r){                                       // salio: recien ahi se suelta el object url
      var urlsSoltar = a.items || a.fotos || a.videos || [a];
      urlsSoltar.forEach(function(fo){ if(fo && fo.url && /^blob:/.test(fo.url)){ try{ URL.revokeObjectURL(fo.url); }catch(e){} } });
      return r;
    }
    if(!adjunto){ adjunto = a; pintarAdjunto(); } // fallo la subida: vuelve al pie, no se pierde
    if(pie && !txt.value.trim()){ ponerCaja(pie); }
    return null;
  });
}

// ---------- dictado en el celu: el texto lo saca el telefono (facundo, 2026-09-14, orden 1209) ----------
// "audio del chat transcripto en el celu antes de mandar". si el navegador tiene reconocimiento de voz
// (`SpeechRecognition` / `webkitSpeechRecognition` de safari ios, en rioplatense), corre **en paralelo** al
// MediaRecorder mientras grabas: al soltar el texto ya esta y sale en el mismo mensaje marcado como audio,
// asi el server no gasta whisper ni te hace esperar. si no hay reconocimiento, falla, o no se entendio nada,
// el mensaje va como siempre (solo el archivo) y lo transcribe whisper local en el server
// (`recetas/transcribir_audio.py`). **el dictado nunca puede romper la grabacion**: arranca despues del
// MediaRecorder, cualquier error se come aca y el archivo se manda igual.
var DICT_LANGS = ["es-AR", "es-419", "es-ES"];
var DICT_GRACIA = 2500;        // ms de gracia despues del stop(), esperando el ultimo resultado final
var DICT_REANUDAR = 40;        // 1650: tope de reanudadas por grabacion (ios corta el `continuous` en cada pausa)
var MARCA_CELU = "(audio de facundo, transcripto en el celu): ";   // la lee `recetas/transcribir_audio.py`
var dictStub = null;           // `prueba_web_audio` enchufa un reconocedor de mentira
var dictado = null;            // el reconocedor de esta grabacion: {rec, partes, local, err, cerrado}
var dictOnDevice = null;       // "available" | "downloadable" | "unavailable" | "sin_dato" | null (sin api)

function claseDictado(){
  if(dictStub) return dictStub.clase || null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}
function hayDictado(){ return !!claseDictado(); }
// chrome 138+ sabe decir si el modelo esta **en el telefono** (`available({processLocally: true})`); safari
// no expone nada y usa el dictado del sistema, asi que ahi queda `sin_dato`: se dicta igual (lo hace el celu)
// pero no se puede afirmar que el reconocimiento sea on-device. el archivo de audio no sale de la lan en
// ninguno de los dos casos. se pregunta una vez al cargar: al soltar el boton la respuesta ya esta.
function prepararDictado(){
  var C = claseDictado();
  if(!C){ dictOnDevice = null; return Promise.resolve(null); }
  if(typeof C.available !== "function"){ dictOnDevice = "sin_dato"; return Promise.resolve(dictOnDevice); }
  try{
    return Promise.resolve(C.available({langs: [DICT_LANGS[0]], processLocally: true})).then(
      function(v){ dictOnDevice = String(v || "unavailable"); return dictOnDevice; },
      function(){ dictOnDevice = "sin_dato"; return dictOnDevice; });
  }catch(e){ dictOnDevice = "sin_dato"; return Promise.resolve(dictOnDevice); }
}
function empezarDictado(){
  dictado = null;
  var C = claseDictado();
  if(!C) return null;
  try{
    var rec = new C(), d = {rec: rec, partes: [], local: dictOnDevice === "available", err: null, cerrado: false, fin: null,
                            reanudadas: 0, parando: false};
    rec.lang = DICT_LANGS[0];
    try{ rec.continuous = true; rec.interimResults = false; rec.maxAlternatives = 1; }catch(e){}
    if(d.local && "processLocally" in rec){ try{ rec.processLocally = true; }catch(e){} }
    rec.onresult = function(e){
      var rs = e && e.results; if(!rs) return;
      for(var i = e.resultIndex || 0; i < rs.length; i++)
        if(rs[i] && rs[i].isFinal && rs[i][0]) d.partes.push(String(rs[i][0].transcript || "").trim());
    };
    rec.onerror = function(e){ d.err = (e && (e.error || e.message)) || "error"; };
    // 1650: en ios el `continuous` no es continuo, se cierra solo en cada pausa y se perdia lo que venia
    // despues. si se cierra con el boton todavia apretado se vuelve a arrancar y las partes se juntan; un
    // error que no es silencio (permiso, micro) no se reintenta, y hay tope. si no arranca, se cierra normal.
    rec.onend = function(){
      if(dictado === d && !d.parando && d.reanudadas < DICT_REANUDAR && (!d.err || d.err === "no-speech")){
        d.reanudadas++; d.err = null;
        try{ rec.start(); return; }catch(e){}
      }
      d.cerrado = true; if(d.fin) d.fin();
    };
    rec.start();
    dictado = d;
    return d;
  }catch(e){ dictado = null; return null; }    // sin dictado se sigue con whisper: no se avisa nada
}
// cancelar (arrastrar el dedo afuera, toque corto, salir de la pagina): el reconocedor se suelta igual
function cortarDictado(){
  var d = dictado; dictado = null;
  if(!d) return;
  d.parando = true;
  try{ if(d.rec.abort) d.rec.abort(); else d.rec.stop(); }catch(e){}
}
// el texto final, o null si no hubo dictado / no se entendio nada. nunca tira y nunca espera de mas.
function terminarDictado(){
  var d = dictado; dictado = null;
  if(!d) return Promise.resolve(null);
  return new Promise(function(res){
    var listo = false;
    function cerrar(){
      if(listo) return;
      listo = true;
      var t = d.partes.join(" ").replace(/\s+/g, " ").trim();
      res(t ? {texto: t, local: !!d.local} : null);
    }
    d.fin = cerrar; d.parando = true;
    setTimeout(cerrar, DICT_GRACIA);
    try{ d.rec.stop(); }catch(e){ cerrar(); }
    if(d.cerrado) cerrar();
  });
}

// ---------- audios: mandarlos como en whatsapp y escuchar las respuestas (facundo, 2026-09-11) ----------
// "estaria bueno poder mandarte audios como en whatsapp, y tus respuestas tienen que tener un play para
// que me los lea daniela en un formato que ocupe lo menos posible de audio".
//
// entrantes: tap and hold en `[●]` graba con MediaRecorder (opus si el navegador puede, mp4 en safari),
// al soltar se sube al **mismo repo del buzon** que las fotos (`audio/<hash>.<ext>`, contents api, mismo
// token) y sale como un mensaje normal de la pestaña activa con su `tema x:`, con el marcador
// `[audio](audio/<hash>.webm)`. el daemon lo baja y lo transcribe local con whisper
// (`recetas/transcribir_audio.py`), asi que al modelo le llega texto y no gasta un token de mas.
//
// salientes: el daemon renderiza cada respuesta con daniela (piper) y publica `audio/r-<hash>.m4a`;
// la fila del chat trae el campo `audio` y aca se pinta un `[▶]` al lado del `[tema]`.
var AUDIO_TOPE = 8 * 1024 * 1024;      // 8 mb: son ~25 minutos de opus a 24 kbps
var AUDIO_MAX_MS = 10 * 60 * 1000;     // y un corte duro a 10 min, por las dudas
var AUDIO_MIN_MS = 600;                // menos que esto fue un toque sin querer, no un audio
var AUDIO_PISTA = {channelCount: {ideal: 1}, sampleRate: {ideal: 16000},
                   echoCancellation: true, noiseSuppression: true, autoGainControl: true};
var MIMES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/aac", "audio/ogg;codecs=opus"];
var grabador = null, trozosAudio = [], stream = null, desdeGrab = 0, relojGrab = null, cortarGrab = null;
var vacioStub = false;        // `prueba_web_audio`: simula un micro que no dejo ni un byte (ios peleando el audio)
var subiendoAudio = false;
var colaAudios = [];          // {enviar}: los audios que llegaron con otro en vuelo, en orden
var cerrandoGrab = false;     // {enviar}: la grabacion se esta cerrando (el `stop()` no se llama dos veces)
var grabApretado = false;     // {enviar}: el dedo sigue sobre el micro (encadenar el audio siguiente)
// 2124 {audios}: el cierre del audio anterior (el `stop()` MAS la gracia del dictado, hasta DICT_GRACIA) es una
// promesa que siempre resuelve; el cierre siguiente y el `enviar` la esperan, asi el segundo audio nunca llega al
// pie antes que el primero ni lo pisa.
var cierreGrab = null;
var paradaGrab = null;        // 2124: solo el `stop()` del grabador (sin la gracia): el dedo que vuelve al micro la espera

function mimeAudio(){
  if(typeof MediaRecorder === "undefined") return null;
  for(var i = 0; i < MIMES.length; i++)
    if(!MediaRecorder.isTypeSupported || MediaRecorder.isTypeSupported(MIMES[i])) return MIMES[i];
  return "";                            // el navegador elige solo
}
function extAudio(mime){
  if(/mp4|aac/.test(mime || "")) return "m4a";
  if(/ogg/.test(mime || "")) return "ogg";
  return "webm";
}
// el celu puede no aceptar las constraints (safari ignora `sampleRate`): si las rechaza, micro pelado.
// caso 41 (2026-10-12): si lo que fallo fue el PERMISO (`NotAllowedError`/`SecurityError`) no se vuelve a pedir:
// el segundo pedido salia fuera del gesto del dedo y en ios abria el cartel dos veces (o directamente se bloqueaba)
function abrirMicro(){
  return navigator.mediaDevices.getUserMedia({audio: AUDIO_PISTA}).catch(function(e){
    if(e && /NotAllowed|Security|PermissionDenied/.test(e.name || "")) throw e;
    return navigator.mediaDevices.getUserMedia({audio: true});
  });
}
// caso 41: el mensaje de un micro que no abrio, en criollo. en ios el permiso negado una vez queda negado para
// el sitio hasta que facundo lo prende a mano (aA -> ajustes del sitio -> microfono)
function motivoMicro(e){
  var n = (e && e.name) || "";
  if(/NotAllowed|Security|PermissionDenied/.test(n)) return "el micro está bloqueado para esta página: habilitalo en los ajustes del sitio (aA → micrófono) y volvé a apretar";
  if(/NotFound|Devices/.test(n)) return "no encuentro ningún micrófono";
  if(/NotReadable|Abort|TrackStart/.test(n)) return "otra app tiene el micro tomado: cerrala y volvé a apretar";
  return "no pude usar el microfono: " + (e && e.message || e);
}
// ---------- el micro se pide en cada audio (facundo, 2026-09-14, orden 1372) ----------
// "prefiero que me pida cada vez que quiero mandar un audio como antes". se saco el reuso de la 1349 (un
// stream abierto toda la apertura) y el arreglo a medias de la 1357: en **todas las plataformas** cada
// grabacion abre su `getUserMedia` y `soltarMicro` para todas las pistas. nada se abre al cargar la app, y el
// punto del micro aparece solo mientras se graba. que safari pida permiso en cada audio es lo esperado.
var microUltimo = null;       // el ultimo stream abierto: `prueba_web_audio` mira que quede sin pistas `live`
function pistasVivas(st){
  return ((st && st.getTracks && st.getTracks()) || []).filter(function(t){ return t.readyState === "live"; }).length;
}
function pararPistas(st){
  ((st && st.getTracks && st.getTracks()) || []).forEach(function(t){ try{ t.stop(); }catch(e){} });
}
function hayGrabacion(){
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && mimeAudio() !== null);
}
// {enviar} (facundo, 2026-09-22, ordenes 1859 y 1789): mientras el micro esta abierto los
// dos botones del pie cambian de funcion. el de la derecha deja de ser el avioncito y pasa a ser una flecha que
// empuja hacia arriba (el loop suave lo pone `#mandar.grabando` en el css) y manda **ese** audio ya; el de la
// izquierda, que en reposo es la camara, pasa a ser una cruz que cancela esa grabacion. los dos van en VERDE, el
// mismo verde del avioncito (facundo, textual: "esa roja la cruz y esa roja" no va): la flecha roja de la 1859 se
// fue. al mandar o cancelar, los dos vuelven a lo de siempre y el resto del pie no se toca.
var MANDAR_SVG = {
  avion: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true"><path d="M21 3 10 14"/><path d="M21 3 14 21l-4-7-7-4z"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true"><path d="M12 20V4"/><path d="M5 11l7-7 7 7"/></svg>'
};
var CAMARA_SVG = {
  foto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  cruz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12"/><path d="M18 6 6 18"/></svg>'
};
function pintarMandar(grab){
  var b = $("mandar");
  if(!b) return;
  grab = !!grab;
  if(b.dataset.grab === (grab ? "1" : "0")) return;      // no se repinta el svg en cada tick del reloj
  b.dataset.grab = grab ? "1" : "0";
  b.classList.toggle("grabando", grab);
  b.innerHTML = grab ? MANDAR_SVG.flecha : MANDAR_SVG.avion;
  b.setAttribute("aria-label", grab ? "mandar el audio" : "mandar");
  b.title = b.getAttribute("aria-label");
}
// {enviar}: la camara del pie es la cancelacion del audio mientras se graba (cruz verde), y vuelve a ser camara
// apenas el micro se cierra. no se toca el `input file`: el click de verdad se decide en el handler.
function pintarCancelar(grab){
  var b = $("camara");
  if(!b) return;
  grab = !!grab;
  if(b.dataset.grab === (grab ? "1" : "0")) return;
  b.dataset.grab = grab ? "1" : "0";
  b.classList.toggle("grabando", grab);
  b.innerHTML = grab ? CAMARA_SVG.cruz : CAMARA_SVG.foto;
  b.setAttribute("aria-label", grab ? "cancelar el audio" : "foto");
  b.title = grab ? "cancelar el audio" : "foto (camara o galeria)";
}
// los dos juntos: nunca queda uno de los botones en el modo del otro
function pintarPieAudio(grab){ pintarMandar(grab); pintarCancelar(grab); }
// lo que mira `prueba_web_audio` de un boton del pie: el svg, el color y la animacion
function infoBtnPie(m){
  var cs = m ? getComputedStyle(m) : null, d = m ? m.querySelector("path") : null;
  return {grabando: !!(m && m.classList.contains("grabando")), color: cs ? cs.color : "",
          anim: cs ? (cs.animationName || "") : "", dur: cs ? (cs.animationDuration || "") : "",
          iter: cs ? (cs.animationIterationCount || "") : "",
          d: d ? (d.getAttribute("d") || "") : "",
          paths: [].map.call(m ? m.querySelectorAll("path") : [], function(x){ return x.getAttribute("d") || ""; }),
          circulo: !!(m && m.querySelector("circle")),
          aria: m ? (m.getAttribute("aria-label") || "") : ""};
}
// **lo que abro lo cierro**: la grabacion se suelta siempre, aunque la subida falle. va en el `finally` de
// todos los caminos, y para **todas** las pistas del micro (1372): no queda ningun stream vivo.
function soltarMicro(){
  marcarOcupado("grabando", false);   // se apaga aca: es el finally de todos los caminos del micro
  if(relojGrab){ clearInterval(relojGrab); relojGrab = null; }
  if(cortarGrab){ clearTimeout(cortarGrab); cortarGrab = null; }
  pararPistas(stream);
  pararPistas(microUltimo);           // por si un camino perdio `stream` antes de llegar aca
  stream = null;
  grabador = null;
  $("grabar").classList.remove("grabando");
  $("grabinfo").classList.remove("viendo");
  $("grabinfo").textContent = "";
  pintarPieAudio(false);              // {enviar}: el avioncito y la camara vuelven al cerrarse el micro
  // 1970: el micro se cerro (pausa, descarte, error o irse de la pagina): la barra vuelve a reposo y lo que
  // estaba sonando cuando arranco la grabacion retoma donde quedo
  if(typeof audPintar === "function"){ audPintar(); audSeguirSonando(); }
}
function relojTexto(ms){
  var s = Math.floor(ms / 1000);
  return "● " + Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
}
// caso 41 (2026-10-12, "grabación tipo whatsapp, tap and hold"): el micro se pide SIEMPRE adentro del gesto.
// en ios safari `getUserMedia` solo abre el cartel de permiso (y despues el micro) si el pedido sale en el mismo
// tick del `pointerdown`: cualquier `await` antes (el `stop()` del audio anterior) lo sacaba del gesto y el pedido
// se bloqueaba sin aviso. ahora `abrirMicro()` se llama primero y lo que haya que esperar se espera DESPUES, con
// el stream ya en la mano. `sigue` es la pregunta "el dedo sigue en el micro": cuando el cartel de permiso
// interrumpe el toque (ios manda `pointercancel`) el stream llega con el dedo ya levantado y antes el grabador
// arrancaba igual, huerfano, con el micro abierto hasta el corte de 10 min. ahora se cierra ahi mismo y se avisa.
var abriendoMicro = null;     // el `getUserMedia` en vuelo: un segundo `pointerdown` no abre otro
var microApretadoInfo = null; // caso 41: el estado del hold del boton principal, para la prueba
var SUELTO_ANTES = "suelto";  // lo que devuelve `empezarGrabacion` cuando el dedo se levanto antes de que abriera el micro
function empezarGrabacion(sigue){
  // {enviar}: `subiendoAudio` ya NO frena: el segundo audio se puede arrancar mientras el primero viaja
  if(grabador && !cerrandoGrab) return Promise.resolve(false);
  if(abriendoMicro) return abriendoMicro;
  if(!hayGrabacion()){ sistema("este navegador no graba audio", "error"); return Promise.resolve(false); }
  // 2124 {audios}: grabar de nuevo con un audio esperando en el pie es "quiero mandar dos": el que espera sale
  // ya (con lo que haya en la caja), se encola detras del que este subiendo y el nuevo no lo pisa. antes
  // `adjuntarAudio` del segundo hacia `descartarAdjunto()` y el primero se perdia sin aviso.
  if(adjunto && adjunto.tipo === "aud" && !subiendoFoto) mandarAdjunto(txt.value);
  var dedo = typeof sigue === "function" ? sigue : function(){ return true; };
  // 2124 {audios}: el dedo volvio al micro con el `stop()` del anterior todavia en curso (en ios cerrar el mp4
  // tarda): antes se devolvia `false` y la grabacion nueva no arrancaba nunca. se espera ese `stop()`, pero con
  // el micro YA pedido adentro del gesto (caso 41)
  var espera = cerrandoGrab ? (paradaGrab || Promise.resolve()) : Promise.resolve();
  var prom = abrirMicro().then(function(st){
    return espera.then(function(){ return st; });
  }).then(function(st){
    abriendoMicro = null;
    if(!dedo() || grabador || cerrandoGrab){
      // el dedo ya no esta (el cartel de permiso se comio el toque) o alguien grabo mientras tanto: ese stream
      // no graba nada y se cierra ya. el aviso es para el primer audio de la sesion en ios, que es donde pasa.
      pararPistas(st);
      if(!dedo() && !grabador){ sistema("listo, el micro ya está: mantené apretado de nuevo para grabar", "sistema"); return SUELTO_ANTES; }
      return false;
    }
    stream = st; microUltimo = st;
    var mime = mimeAudio();
    grabador = new MediaRecorder(st, mime ? {mimeType: mime, audioBitsPerSecond: AUDIO_BPS} : {});
    trozosAudio = [];
    grabador.ondataavailable = function(e){ if(e.data && e.data.size) trozosAudio.push(e.data); };
    // caso 41: ios le saca el micro a la pagina sin avisar por el touch (una llamada, siri, otra app): la pista
    // termina y el grabador queda muerto. se cierra como un release normal, y lo grabado hasta ahi no se pierde
    var g = grabador;
    ((st.getTracks && st.getTracks()) || []).forEach(function(t){
      t.addEventListener("ended", function(){ if(grabador === g && !cerrandoGrab) terminarGrabacion(!ctx.audioDestino); });
    });
    g.onerror = function(){ if(grabador === g && !cerrandoGrab) terminarGrabacion(!ctx.audioDestino); };
    grabador.start();
    empezarDictado();                  // el celu transcribe mientras grabas (1209). si no puede, whisper
    marcarOcupado("grabando", true);   // el daemon no reinicia mientras el micro esta abierto (1204)
    desdeGrab = Date.now();
    $("grabar").classList.add("grabando");
    pintarPieAudio(true);              // {enviar}: flecha que manda y cruz que cancela, mientras dura
    $("grabinfo").classList.add("viendo");
    $("grabinfo").textContent = relojTexto(0);
    relojGrab = setInterval(function(){
      $("grabinfo").textContent = relojTexto(Date.now() - desdeGrab);
      var r = $("audbarra").querySelector(".audreloj");   // 1970: el reloj tambien adentro del boton del medio
      if(r) r.textContent = mmss(Math.round((Date.now() - desdeGrab) / 1000));
    }, 500);
    cortarGrab = setTimeout(function(){ terminarGrabacion(true); }, AUDIO_MAX_MS);
    return true;
  }).catch(function(e){
    abriendoMicro = null;
    soltarMicro(); cortarDictado();
    sistema(motivoMicro(e), "error");
    return false;
  });
  abriendoMicro = prom;
  return prom;
}
// soltar manda; `enviar=false` (arrastrar el dedo afuera, o un toque de menos de AUDIO_MIN_MS) descarta.
// `ya=true` ({enviar}): vino de la flecha del pie, asi que el audio **sale solo**, no queda de adjunto pendiente.
function terminarGrabacion(enviar, ya, temaDestino){
  // el mismo audio se puede cerrar por dos lados a la vez (la flecha del pie y el dedo que suelta el micro):
  // el primero lo cierra y el segundo no vuelve a llamar a `stop()` sobre un grabador que ya se fue ({enviar})
  if(!grabador || cerrandoGrab) return Promise.resolve(null);
  cerrandoGrab = true;
  var temaG = temaDestino || temaActivo();
  var g = grabador, ms = Date.now() - desdeGrab, mime = g.mimeType || mimeAudio() || "audio/webm";
  if(enviar && ms < AUDIO_MIN_MS){ enviar = false; sistema("mantené apretado para grabar", "sistema"); }
  // 2124 {audios}: el cierre anterior puede seguir esperando su dictado (hasta DICT_GRACIA) mientras este ya
  // se cierra: este espera a aquel antes de tocar el pie, asi los dos llegan en el orden en que se grabaron
  var previo = cierreGrab || Promise.resolve(null);
  var parada = new Promise(function(res){
    g.onstop = function(){ res(new Blob(vacioStub ? [] : trozosAudio, {type: mime})); };
    // caso 41: si ios ya mato el grabador (pista terminada) `stop()` tira InvalidState y antes se perdia todo lo
    // grabado; lo que haya en los trozos vale igual
    if(g.state === "inactive"){ res(new Blob(vacioStub ? [] : trozosAudio, {type: mime})); return; }
    try{ g.stop(); }catch(e){ res(new Blob(vacioStub ? [] : trozosAudio, {type: mime})); }
  });
  paradaGrab = parada.then(function(){ paradaGrab = null; }, function(){ paradaGrab = null; });
  var cierre = parada.then(function(blob){
    cerrandoGrab = false;
    soltarMicro();                               // el micro se suelta ya: el siguiente puede arrancar
    var pg = ctx.podGrabando; ctx.podGrabando = false;   // 1939: el audio es una respuesta del episodio, no un mensaje del chat
    if(!enviar){ ctx.audioDestino = null; cortarDictado(); return null; }
    var dictadoProm = terminarDictado();         // el dictado de ESTE audio se cierra ahora, no despues del anterior
    return previo.then(function(){ return dictadoProm; }).then(function(d){ return cerrarAudio(blob, d, ms, mime, pg, ya, temaG); });
  }, function(){ cerrandoGrab = false; ctx.audioDestino = null; soltarMicro(); cortarDictado(); return null; });
  var mio = cierre.then(function(r){ if(cierreGrab === mio) cierreGrab = null; return r; },
                        function(){ if(cierreGrab === mio) cierreGrab = null; return null; });
  cierreGrab = mio;
  return cierre;
}
// lo que pasa con el audio ya cerrado y con su dictado: sale, queda en el pie o va a la fila del podcast
function cerrarAudio(blob, d, ms, mime, pg, ya, temaDestino){
  return Promise.resolve().then(function(){
    if(!blob || !blob.size){
      // el micro no dejo nada (en ios el reconocedor puede pelearle la sesion de audio): si el celu igual
      // entendio algo, el texto **no se pierde**, queda escrito en el input para mandarlo a mano
      return Promise.resolve(d).then(function(d){
        var ad = ctx.audioDestino; ctx.audioDestino = null;
        if(ad && d && d.texto){                    // desde el modal de una push: el texto queda en su caja
          $("nmtxt").value = (($("nmtxt").value || "") + " " + d.texto).trim();
          estadoNotiPush("el micro no grabó nada: te dejé lo que entendió el celu");
        }else if(d && d.texto){
          ponerCaja(((txt.value || "") + " " + d.texto).trim());
          sistema("el micro no grabó nada, te dejé lo que entendió el celu en el input", "sistema");
        }
        return null;
      });
    }
    // el texto del celu ya se espero (1209): al soltar ya casi siempre esta, y como mucho DICT_GRACIA
    return Promise.resolve(d).then(function(d){
      // 1939: el audio de la vista `podcast` no sale: queda en la fila del episodio, borrable, hasta el `enviar`
      if(pg) return podSumarAudio(blob, mime, ms, d);
      // {enviar}: la flecha del pie manda ESTE audio ya (con lo que haya escrito en la caja) y deja el micro
      // libre en el acto; no pasa por el adjunto pendiente, asi el siguiente no lo pisa ni lo borra
      if(ya && !ctx.audioDestino) return mandarAudio(blob, mime, undefined, undefined, d, null, temaDestino || temaActivo());
      // 1970: con la barra grande prendida el audio queda pre mandado arriba de ella hasta el `enviar`;
      // apagada (1573 {teclado}) el celu vuelve al camino de siempre: adjunto pendiente con play y `×`
      if(audPieGrande() && !ctx.audioDestino) return audSumar(blob, mime, ms, d, temaDestino);
      // 1350: la voz del modal de una push sale ya, a su tema y con la cita (no hay adjunto que revisar)
      if(ctx.audioDestino){
        var ad = ctx.audioDestino; ctx.audioDestino = null;
        return mandarAudio(blob, mime, undefined, undefined, d, ad).then(function(ruta){
          if(ruta && ad.noti) marcarLeidos([ad.noti]);
          estadoNotiPush(ruta ? "audio mandado a " + ad.tema : "no salió el audio");
          return ruta;
        });
      }
      // no se manda al soltar (facundo, 2026-09-12): queda como adjunto pendiente con play y `×`
      return adjuntarAudio(blob, mime, ms, d, temaDestino);
    });
  });
}
// {enviar}: la flecha verde del pie mientras se graba. manda el audio que se esta grabando y, si el dedo sigue
// apretando el micro, arranca el siguiente de una: asi se encadenan audios sin soltar ni perder el anterior.
function mandarGrabacionYa(){
  if(!grabador || cerrandoGrab) return Promise.resolve(null);
  return terminarGrabacion(true, true).then(function(r){
    if(grabApretado && !grabador) empezarGrabacion();
    return r;
  });
}
function nombreAudio(hash, mime){ return "audio/" + hash + "." + extAudio(mime); }
// el camino entero: blob -> hash -> subir al buzon -> mandar el mensaje de la pestaña activa.
// `destino` {tema, cita} (1350): viene del modal de una push; no toca la caja ni la pestaña activa.
// {enviar} (la 1789): dos audios seguidos ya no se pisan. el que llega con otro en vuelo
// **no se descarta**: se encola y sale apenas termina el anterior, con su burbuja `enviando` a la vista desde el
// primer momento y con su propia hora. el pie (el texto de la caja) se lee aca, al encolar, no al subir: asi el
// segundo audio no se lleva lo que facundo escribio despues.
function mandarAudio(blob, mime, pieTexto, tsEnvio, dicho, destino, temaDestino){
  // subir el audio y transcribirlo tarda: la hora del mensaje es esta, no la de cuando termina (1191)
  tsEnvio = tsEnvio || Date.now();
  var tema = (destino && destino.tema) || temaDestino || temaActivo();
  if(!ctx.token && !ctx.fotoStub){ sistema("no se puede subir el audio sin token", "error"); return Promise.resolve(null); }
  if(blob.size > AUDIO_TOPE){
    sistema("el audio pesa " + Math.round(blob.size / 1024) + " kb, es mucho", "error");
    return Promise.resolve(null);
  }
  var pie = destino ? "" : (pieTexto !== undefined ? pieTexto : txt.value || "").trim();
  if(!destino && pieTexto === undefined){ txt.value = ""; txt.style.height = ""; }   // la caja se vacia al encolar
  var prov = burbujaEnviando(blob, pie, tsEnvio, destino, tema);   // 1650: se ve ya, a .8, en vez de "subiendo..."
  var t = {blob: blob, mime: mime, pie: pie, ts: tsEnvio, dicho: dicho, destino: destino, prov: prov, tema: tema};
  if(subiendoAudio) return new Promise(function(res){ colaAudios.push({t: t, res: res}); });
  return subirAudioYa(t);
}
function siguienteAudio(){
  var n = colaAudios.shift();
  if(!n){ marcarOcupado("subiendo", false); return; }
  subirAudioYa(n.t).then(n.res, function(){ n.res(null); });
}
function subirAudioYa(t){
  var blob = t.blob, mime = t.mime, tsEnvio = t.ts, dicho = t.dicho, destino = t.destino, prov = t.prov, tema = t.tema || temaActivo();
  subiendoAudio = true;
  marcarOcupado("subiendo", true);    // y tampoco se reinicia mientras el m4a viaja al server
  var ruta;
  // **el audio va por la lan y no al buzon** (1209): si la lan no esta marcada se prueba una vez antes de
  // subir, asi el archivo no sale a internet por no haber preguntado. el buzon queda solo de respaldo, para
  // cuando el server no esta a mano (ahi si se sube: mejor eso que perder el audio).
  var antes = ctx.lan.base ? Promise.resolve(ctx.lan.base) : probarLan();
  return Promise.resolve(antes).catch(function(){ return null; }).then(function(){
    return blob.arrayBuffer();
  }).then(function(buf){
    return sha12(buf).then(function(h){
      ruta = nombreAudio(h, mime);
      return subirBuzon(ruta, bytesAb64(new Uint8Array(buf)), "audio", new Uint8Array(buf));
    });
  }).then(function(){
    audioUrls[ruta] = URL.createObjectURL(blob);      // ya lo tengo: no lo bajo para reproducirlo
    // si el celu lo transcribio, el texto va en el mensaje marcado como audio y whisper no corre (1209)
    var dictado_ = (dicho && (dicho.texto || (typeof dicho === "string" ? dicho : ""))) || "";
    if(destino){
      ctx.mandarAparte = true;
      try{
        return mandar(destino.cita + (dictado_ ? MARCA_CELU + dictado_ + "\n" : "") + "[audio](" + ruta + ")",
                      destino.tema, false, tsEnvio);
      }finally{ ctx.mandarAparte = false; }
    }
    var pie = t.pie;
    return mandar((pie ? pie + "\n" : "") + (dictado_ ? MARCA_CELU + dictado_ + "\n" : "") +
                  "[audio](" + ruta + ")", tema, false, tsEnvio);
  }).catch(function(e){
    sistema("no pude subir el audio: " + (e && e.message || e), "error");
    ruta = null;                                  // fallo: el audio vuelve a quedar pendiente
  }).then(function(){
    sacarEnviando(prov);                          // la real ya se pinto (a 1); si fallo, el audio vuelve al pie
    subiendoAudio = false;                        // el micro nunca se apago: se puede grabar mientras esto viaja
    siguienteAudio();                             // {enviar}: el que esperaba sale ahora (y apaga `subiendo` si no hay)
    return ruta;
  });
}
// 1650 (facundo, 2026-09-15): "yo quiero ver el audio enviado como audio ... estilo whatsapp, con .8 de opacidad
// mientras se esta enviando". la burbuja sale al toque con el reproductor del blob local y la clase `enviando`; no
// viaja ni se guarda en ningun lado. cuando el server confirma, `mandar` pinta la de verdad y esta se saca.
function burbujaEnviando(blob, pieTexto, tsEnvio, destino, temaFijo){
  try{
    var src = "audio/enviando-" + tsEnvio + "." + extAudio(blob.type || "audio/webm");
    audioUrls[src] = URL.createObjectURL(blob);
    var pie = destino ? "" : (pieTexto || "").trim();
    var tema = destino ? destino.tema : (temaFijo || temaActivo());
    var m = {id: "env:" + tsEnvio, clase: "yo", quien: QUIEN_F, texto: (pie ? pie + "\n" : "") + "[audio](" + src + ")",
             iso: new Date(tsEnvio).toISOString(), explicito: true, tema: tema,
             enviando: true, src: src};
    ctx.msgsCom.push(m); ctx.msgs.push(m); pintarMsg(m, false);
    if(!destino) alFinal();
    return m;
  }catch(e){ window.__errEnviando = String(e && e.message || e); return null; }   // la burbuja nunca frena el audio
}
function sacarEnviando(m){
  if(!m) return;
  [ctx.msgsCom, ctx.msgs].forEach(function(l){ var i = l.indexOf(m); if(i >= 0) l.splice(i, 1); });
  var n = lista && lista.querySelector('.msg[data-id="' + m.id + '"]');
  if(n) n.remove();
  try{ URL.revokeObjectURL(audioUrls[m.src]); }catch(e){}
  delete audioUrls[m.src];
}
// tap and hold: pointer para que valga igual el dedo y el mouse. soltar manda, salirse cancela.
// caso 41 (2026-10-12): el release puede no volver al boton. en ios el cartel de permiso corta el toque con
// `pointercancel`, el dedo puede irse del viewport, la pagina puede quedar tapada (otra app, el centro de control)
// y a veces el `pointerup` con captura se pierde. por eso: (1) `empezarGrabacion` recibe `sigue` y si el dedo
// ya no esta cuando el micro abre, no graba; (2) el documento entero escucha el `pointerup`/`pointercancel` de ESE
// pointer y el `touchend` que deja la pantalla sin dedos, como respaldo del boton; (3) la pestaña que se oculta
// cierra la grabacion como un release (lo grabado queda en el pie, no se manda solo).
(function(){
  var b = $("grabar"), apretado = false, puntero = null;
  function sigue(){ return apretado; }
  b.addEventListener("pointerdown", function(e){
    e.preventDefault();
    if(e.button != null && e.button > 0) return;           // boton derecho del mouse: no graba
    apretado = grabApretado = true;
    puntero = e.pointerId != null ? e.pointerId : null;
    if(b.setPointerCapture && e.pointerId != null){ try{ b.setPointerCapture(e.pointerId); }catch(err){} }
    empezarGrabacion(sigue);                               // el `getUserMedia` sale en este mismo tick (gesto)
  });
  function soltar(enviar){
    return function(e){
      if(!apretado) return;
      apretado = grabApretado = false;
      puntero = null;
      if(e && e.cancelable){ e.preventDefault(); }
      terminarGrabacion(enviar);
    };
  }
  b.addEventListener("pointerup", soltar(true));
  b.addEventListener("pointercancel", soltar(false));
  b.addEventListener("pointerleave", soltar(false));
  b.addEventListener("contextmenu", function(e){ e.preventDefault(); });   // el hold del celu no abre el menu
  // caso 41: respaldo a nivel documento, solo para el pointer que apreto el micro
  function respaldo(enviar){
    return function(e){
      if(!apretado) return;
      if(e.pointerId != null && puntero != null && e.pointerId !== puntero) return;
      soltar(enviar)(null);
    };
  }
  document.addEventListener("pointerup", respaldo(true), true);
  document.addEventListener("pointercancel", respaldo(false), true);
  function sinDedos(e){ return !e.touches || e.touches.length === 0; }
  document.addEventListener("touchend", function(e){ if(apretado && sinDedos(e)) soltar(true)(null); }, {passive: true, capture: true});
  document.addEventListener("touchcancel", function(e){ if(apretado && sinDedos(e)) soltar(false)(null); }, {passive: true, capture: true});
  // caso 41: la pagina se tapo con el dedo apretado (otra app, llamada, centro de control): ios corta el micro
  // igual, asi que se cierra como un release y lo grabado queda en el pie para que facundo decida
  document.addEventListener("visibilitychange", function(){
    if(document.visibilityState === "hidden" && apretado) soltar(true)(null);
  });
  microApretadoInfo = function(){ return {apretado: apretado, puntero: puntero}; };   // lo mira `prueba_web_audio`
})();

// ---------- reproducir: un [▶] con look terminal, uno solo sonando a la vez ----------
// 2044: ya no es el audio de las respuestas (eso es `playerAudio`); queda para los audios pre mandados, el
// podcast y las voces.
var audioUrls = {};          // ruta del buzon -> object url (una sola bajada por archivo)
var sonando = null;
function bajarAudio(src){
  if(/^(https?:|blob:|data:)/i.test(src)) return Promise.resolve(src);
  if(audioUrls[src]) return Promise.resolve(audioUrls[src]);
  return bajarBlob(src).then(function(b){
      audioUrls[src] = URL.createObjectURL(b);
      return audioUrls[src];
    });
}
function mmss(seg){
  seg = Math.max(0, Math.round(seg || 0));
  return Math.floor(seg / 60) + ":" + ("0" + (seg % 60)).slice(-2);
}
// devuelve el boton. `etiqueta` es lo que dice al lado (la duracion cuando se sabe).
function reproductor(src, titulo){
  var b = document.createElement("button");
  b.type = "button"; b.className = "play"; b.textContent = "[▶]";
  b.title = titulo || "escuchar";
  b.dataset.src = src;
  var au = null;
  function parar(){
    if(au){ au.pause(); }
    b.textContent = "[▶]"; b.classList.remove("sonando");
    if(sonando === b) sonando = null;
  }
  b.__parar = parar;
  b.__seguir = function(){        // 1970: retoma donde quedo cuando termina la grabacion
    if(!au) return;
    sonando = b; b.classList.add("sonando"); b.textContent = "[■]";
    try{ au.play(); }catch(e){}
  };
  b.addEventListener("click", function(e){
    e.stopPropagation();
    if(sonando && sonando !== b && sonando.__parar) sonando.__parar();
    if(au && !au.paused){ parar(); return; }
    b.disabled = true; b.textContent = "[…]";
    bajarAudio(src).then(function(url){
      if(!au){
        au = new Audio(url);
        au.addEventListener("ended", parar);
        au.addEventListener("error", function(){ b.textContent = "[x]"; b.title = "no se pudo reproducir"; });
      }
      sonando = b;
      b.classList.add("sonando"); b.textContent = "[■]";
      return au.play();
    }).catch(function(err){
      b.textContent = "[x]"; b.title = "no pude bajar el audio (" + (err && err.message) + ")";
    }).then(function(){ b.disabled = false; });
  });
  return b;
}
// ---------- 1963 {player}: el reproductor completo de cada mensaje con audio (2044: en todas las pestañas) ----------
// facundo (orden 1963): "reemplazar el `[▶]` de texto por un reproductor completo al final de CADA mensaje que
// tenga audio, tanto los de flaudio como los audios que manda facundo", con play/pausa, `-10s`, `+10s`, barra de
// progreso tocable y arrastrable, y el tiempo. molde de `docs/componentes-web.md` (`moldeBoton`),
// 1968 (facundo, audio 2026-09-18): DOS renglones. arriba `m:ss` transcurrido | barra larga | `m:ss` total;
// abajo los tres botones en tres columnas parejas al 100% del ancho, rectangulares y del doble de alto,
// con `-10s` a la izquierda, play/pausa en el medio y `+10s` a la derecha.
// nunca `<audio controls>` nativo, que es gris y no se puede estilar. el tiempo lo arma el cliente y no el server
// (`mmss`): avanza con la reproduccion, como el `delta` fluido de la cola (1849), no es una hora ni una columna.
// 2044 {audiotodas}: vive en TODAS las pestañas, al pie de cada mensaje con audio; el `[▶]` de texto se fue.
// ---------- 2049 {player}: el registro global de audios por `src`, para que el player sobreviva al repintado ----------
// facundo (orden 2049): "cuando cambio de pestaña, el player no queda reproduciendo donde estaba, sigue sonando el
// audio pero visualmente se ve como si estuviera parado en 0". antes cada `playerAudio` se guardaba su `<audio>` en
// una variable local: al cambiar de pestaña el chat se repinta, el nodo se tira, el `<audio>` viejo sigue sonando
// huerfano (nadie llama `parar`, porque `parar` sale del nodo muerto) y el player nuevo nace en `0:00`. ahora el
// `<audio>` vive aca, UNO por `src`, y el player que nace se engancha al que ya existe (`duenio`): pinta la
// posicion de verdad, el boton en `||` si suena y el `timeupdate` cae en el player vivo. pausado en `1:20` vuelve
// en `1:20`, nunca en `0:00`.
var audReg = {};              // src -> {src, au, dur, duenio}
// ---------- 2086 {notificaciones}: la duracion la manda el SERVER (facundo, 2026-09-18) ----------
// "los audios, antes de que los reproduzca, a la izquierda dicen 0:00, pero tambien dicen 0:00 a la derecha:
// deberia decir la duracion del audio". el de la izquierda es el transcurrido y arranca en `0:00` como debe;
// el de la derecha es el total, y hasta ahora salia de `au.duration`, que no existe hasta bajarse el archivo
// (un hilo de 30 audios no se descarga entero al abrir). ahora cada fila de `chat/<tema>.json` trae
// `audios_seg` (`daemon.audios_seg_de` + `audio_respuesta.segundos_de`, un ffprobe por archivo en toda su
// vida) y el player pinta ese total desde el primer render. si el server no la sabe, se sigue como antes:
// `0:00` hasta que el `<audio>` cargue sus metadatos.
var audSegs = {};             // src -> segundos, lo que dijo el server
function audSegPoner(src, seg){
  seg = +seg || 0;
  if(src && seg > 0){
    audSegs[src] = seg;
    if(audReg[src] && !audReg[src].dur) audReg[src].dur = seg;
  }
}
function audSegsPoner(mapa){
  if(mapa) Object.keys(mapa).forEach(function(k){ audSegPoner(k, mapa[k]); });
}
function audSegDe(src){ return audSegs[src] || 0; }
function audRegistro(src){
  return audReg[src] || (audReg[src] = {src: src, au: null, dur: audSegDe(src), duenio: null});
}
function audRegAvisar(reg, que){
  var d = reg.duenio;
  if(d && d[que]){ try{ d[que](); }catch(e){} }
}
// el `<audio>` se crea UNA sola vez por `src`: sus listeners no apuntan a ningun nodo, le avisan al `duenio` de
// ese momento, asi el repintado no deja audios ni handlers colgados.
function audRegAudio(src, url){
  var reg = audRegistro(src);
  if(reg.au) return reg.au;
  var au = new Audio(url);
  au.preload = "metadata";
  reg.au = au;
  function medir(){ if(isFinite(au.duration)){ reg.dur = au.duration; audRegAvisar(reg, "pintar"); } }
  au.addEventListener("loadedmetadata", medir);
  au.addEventListener("durationchange", medir);
  au.addEventListener("timeupdate", function(){ audRegAvisar(reg, "pintar"); });
  au.addEventListener("ended", function(){ au.currentTime = 0; audRegAvisar(reg, "fin"); audRegPodar(); });
  au.addEventListener("error", function(){ audRegAvisar(reg, "roto"); });
  return au;
}
// uno solo suena a la vez, pero el nodo que quedo en `sonando` puede ser el cadaver del MISMO `src`: pararlo
// pausaria el audio que estoy por adoptar, asi que el del mismo `src` nunca se para.
function audPararOtros(c, src){
  if(sonando && sonando !== c && !(sonando.dataset && sonando.dataset.src === src) && sonando.__parar)
    sonando.__parar();
}
// nada huerfano: del registro se tira el audio que no tiene player pintado y esta parado en 0 (recien terminado o
// nunca tocado). el que suena, o el pausado a la mitad, se queda: es justo el estado que hay que devolver.
function audRegPodar(){
  Object.keys(audReg).forEach(function(src){
    var reg = audReg[src];
    if(reg.au && (!reg.au.paused || reg.au.currentTime > 0)) return;
    if(document.querySelector('.player[data-src="' + src.replace(/"/g, '\\"') + '"]')) return;
    if(reg.au){ try{ reg.au.pause(); }catch(e){} }
    if(sonando && sonando.dataset && sonando.dataset.src === src) sonando = null;
    reg.duenio = null;
    delete audReg[src];
  });
}
var PLAYER_SALTO = 10;            // segundos de `-10s` / `+10s`
var PLAYER_ANCHO = 500;           // px: el `max-width` en desktop (en mobile es el 100% de la caja)
// 3341: cuanto se espera el m4a de una respuesta (daniela + subida); pasado esto, sin audio no se pinta nada
var AUDIO_CAMINO_MS = 3 * 60 * 1000;
function audioEnCamino(m){
  if(!m || m.clase !== "agente" || m.enviando || !String(m.texto || "").trim()) return false;
  var t = fecha(m.iso);
  return !!t && Date.now() - t < AUDIO_CAMINO_MS;
}
function playerEnCamino(){
  var c = document.createElement("div");
  c.className = "player plcamino";
  c.title = "el audio de esta respuesta se esta armando";
  var fila1 = document.createElement("div"); fila1.className = "plfila pltiempos";
  var t = document.createElement("span"); t.className = "pltiempo"; t.textContent = "0:00";
  var barra = document.createElement("div"); barra.className = "plbarra";
  var tot = document.createElement("span"); tot.className = "pltiempo pltotal"; tot.textContent = "audio en camino";
  [t, barra, tot].forEach(function(x){ fila1.appendChild(x); });
  var fila2 = document.createElement("div"); fila2.className = "plfila plbotones";
  ["-10s", "▶", "+10s"].forEach(function(x){
    var b = moldeBoton({tipo: "term", txt: x, clase: "plbtn"}); b.disabled = true; fila2.appendChild(b);
  });
  c.appendChild(fila1); c.appendChild(fila2);
  return c;
}
function playerAudio(src, titulo){
  var c = document.createElement("div");
  c.className = "player";
  c.dataset.src = src;
  var bplay = moldeBoton({tipo: "term", txt: "▶", clase: "plbtn plplay"});
  var batras = moldeBoton({tipo: "term", txt: "-10s", clase: "plbtn platras"});
  var bade = moldeBoton({tipo: "term", txt: "+10s", clase: "plbtn plade"});
  bplay.setAttribute("aria-label", "reproducir");
  batras.setAttribute("aria-label", "atrás 10 segundos");
  bade.setAttribute("aria-label", "adelante 10 segundos");
  bplay.title = titulo || "escuchar";
  var barra = document.createElement("div");
  barra.className = "plbarra";
  barra.setAttribute("role", "slider");
  barra.setAttribute("aria-label", "por dónde va el audio");
  var rell = document.createElement("div"); rell.className = "plrell";
  var punto = document.createElement("div"); punto.className = "plpunto";
  barra.appendChild(rell); barra.appendChild(punto);
  // 1968: dos renglones. arriba, `m:ss` transcurrido a la izquierda, la barra en todo el medio y `m:ss` total
  // a la derecha (los dos tiempos separados, ya no el `m:ss / m:ss` junto). abajo, los tres botones en tres
  // columnas parejas al 100% del ancho: `-10s`, play/pausa, `+10s`.
  var t = document.createElement("span");
  t.className = "pltiempo plahora"; t.textContent = "0:00";
  var tot = document.createElement("span");
  tot.className = "pltiempo pltotal"; tot.textContent = "0:00";
  var fila1 = document.createElement("div"); fila1.className = "plfila pltiempos";
  [t, barra, tot].forEach(function(x){ fila1.appendChild(x); });
  var fila2 = document.createElement("div"); fila2.className = "plfila plbotones";
  [batras, bplay, bade].forEach(function(x){ fila2.appendChild(x); });
  c.appendChild(fila1); c.appendChild(fila2);

  var reg = audRegistro(src);        // 2049: el `<audio>` y la posicion viven en el registro, no en el nodo
  if(!reg.dur) reg.dur = audSegDe(src);   // 2086: el total que mando el server, sin bajar el archivo
  var arrastre = false;
  function poner(p, seg){
    p = Math.max(0, Math.min(1, p || 0));
    rell.style.width = (p * 100).toFixed(2) + "%";
    punto.style.left = (p * 100).toFixed(2) + "%";
    t.textContent = mmss(seg);
    tot.textContent = mmss(reg.dur);
    barra.setAttribute("aria-valuetext", t.textContent + " / " + tot.textContent);
  }
  function pintar(){
    var seg = reg.au ? reg.au.currentTime : 0;
    poner(reg.dur ? seg / reg.dur : 0, seg);
  }
  function parar(){
    if(reg.au) reg.au.pause();
    bplay.textContent = "▶"; bplay.setAttribute("aria-label", "reproducir");
    c.classList.remove("sonando");
    if(sonando === c) sonando = null;
  }
  c.__parar = parar;
  // 1970 {grabar}: al empezar a grabar, lo que esta sonando se PAUSA y retoma solo al terminar (no se corta):
  // `parar` deja el `currentTime` donde estaba y `__seguir` lo sigue de ahi.
  c.__seguir = function(){
    if(!reg.au) return;
    audPararOtros(c, src);
    sonando = c; c.classList.add("sonando");
    bplay.textContent = "||"; bplay.setAttribute("aria-label", "pausar");
    try{ reg.au.play(); }catch(e){}
  };
  // el archivo se baja recien cuando facundo toca algo: un hilo de 30 audios no se descarga entero al abrir
  function cargar(){
    if(reg.au) return Promise.resolve(reg.au);
    return bajarAudio(src).then(function(url){ return audRegAudio(src, url); });
  }
  bplay.addEventListener("click", function(e){
    e.stopPropagation();
    audPararOtros(c, src);                                                 // uno solo sonando a la vez
    if(reg.au && !reg.au.paused){ parar(); return; }
    bplay.disabled = true;
    cargar().then(function(a){
      sonando = c; c.classList.add("sonando");
      bplay.textContent = "||"; bplay.setAttribute("aria-label", "pausar");
      return a.play();
    }).catch(function(err){
      c.classList.add("roto");
      c.title = "no pude bajar el audio (" + (err && err.message) + ")";
    }).then(function(){ bplay.disabled = false; });
  });
  function saltar(d){
    return cargar().then(function(a){
      var fin = reg.dur || (isFinite(a.duration) ? a.duration : 0);
      var seg = a.currentTime + d;
      a.currentTime = Math.max(0, fin ? Math.min(seg, fin) : Math.max(0, seg));
      pintar();
    }).catch(function(){});
  }
  batras.addEventListener("click", function(e){ e.stopPropagation(); saltar(-PLAYER_SALTO); });
  bade.addEventListener("click", function(e){ e.stopPropagation(); saltar(PLAYER_SALTO); });
  // tocar o arrastrar la barra: se pinta siempre, y si el audio ya esta cargado ademas se mueve de verdad
  function fraccion(ev){
    var r = barra.getBoundingClientRect();
    if(!r.width) return 0;
    return Math.max(0, Math.min(1, ((ev.clientX === undefined ? 0 : ev.clientX) - r.left) / r.width));
  }
  function mover(ev){
    var p = fraccion(ev);
    if(reg.au && reg.dur) reg.au.currentTime = p * reg.dur;
    poner(p, reg.dur ? p * reg.dur : 0);
  }
  barra.addEventListener("pointerdown", function(ev){
    ev.preventDefault(); ev.stopPropagation();
    arrastre = true;
    try{ barra.setPointerCapture(ev.pointerId); }catch(x){}
    mover(ev);
    cargar().then(function(){ if(arrastre) mover(ev); }).catch(function(){});
  });
  barra.addEventListener("pointermove", function(ev){ if(arrastre) mover(ev); });
  function soltar(ev){
    if(!arrastre) return;
    arrastre = false;
    try{ barra.releasePointerCapture(ev.pointerId); }catch(x){}
    mover(ev);
  }
  barra.addEventListener("pointerup", soltar);
  barra.addEventListener("pointercancel", soltar);
  // la prueba (`prueba_web_audio`, bloque 1963) mira el estado sin tocar el DOM a mano
  c.__player = {
    src: src,
    estado: function(){
      return {src: src, sonando: c.classList.contains("sonando"), cargado: !!reg.au,
              seg: reg.au ? reg.au.currentTime : 0, dur: reg.dur,
              tiempo: t.textContent, total: tot.textContent,
              relleno: rell.style.width, botones: [batras, bplay, bade].length};
    },
    tocar: function(p){ mover({clientX: barra.getBoundingClientRect().left + p * barra.getBoundingClientRect().width}); },
    saltar: saltar, parar: parar, cargar: cargar
  };
  // 2049: el player que nace se adueña del audio de su `src`, asi los eventos del `<audio>` caen aca y no en el
  // nodo muerto que dejo el repintado, y arranca pintando el estado REAL (sonando o pausado a la mitad).
  reg.duenio = {
    pintar: function(){ if(!arrastre) pintar(); },
    fin: function(){ parar(); pintar(); },
    roto: function(){ c.classList.add("roto"); c.title = "no se pudo reproducir"; }
  };
  if(reg.au && !reg.au.paused){         // seguia sonando mientras el chat estaba repintado
    audPararOtros(c, src);
    sonando = c; c.classList.add("sonando");
    bplay.textContent = "||"; bplay.setAttribute("aria-label", "pausar");
  }
  // 2049: pausado en `1:20` vuelve en `1:20`, nunca en `0:00`. 2086: y sin haberlo tocado nunca, el total de
  // la derecha ya dice cuanto dura (el transcurrido de la izquierda sigue en `0:00`, que es lo correcto).
  pintar();
  return c;
}
// ---------- 1970 {grabar}: la barra de la pestaña `audio` son tres botones grandes ----------
// facundo (orden 1970): "reemplazar la barra de entrada de abajo por tres botones grandes, SOLO en esa pestaña".
// reposo: izquierda el teclado (abre el campo de texto de siempre), centro el circulo rojo de grabar, derecha
// `enviar` (gris apagado sin audios esperando, encendido con por lo menos uno). grabando: el centro se
// transforma en los dos palitos de pausa (que deja el audio pre mandado, como hoy), la izquierda descarta **el
// que se esta grabando** (no los anteriores) y la derecha manda todo, el que esta en curso y los de arriba, sin
// pasar por pausa. la posicion de cada boton nunca cambia de significado: izquierda lo que saca, centro el
// micro, derecha mandar. molde de `docs/componentes-web.md` (`moldeBoton` -> `.bterm`) y svg con `currentColor`,
// nunca un glifo de fuente ni un emoji (el iphone no los dibuja, 1883).
var AUD_SVG = {
  teclado: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/>' +
    '<path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/></svg>',
  descartar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V5h6v2"/>' +
    '<path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/></svg>',
  grabar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="7" fill="currentColor" stroke="none"/></svg>',
  pausa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" ' +
    'aria-hidden="true"><rect x="8" y="5" width="3.2" height="14" rx="1" fill="currentColor" stroke="none"/>' +
    '<rect x="13" y="5" width="3.2" height="14" rx="1" fill="currentColor" stroke="none"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" ' +
    'aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none"/></svg>',
  parar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" ' +
    'aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" stroke="none"/></svg>'
};
var audPend = [];          // los audios pre mandados: {id, blob, mime, ms, dicho, url}
var audEnviando = false;
var audPausado = null;     // lo que estaba sonando cuando arranco la grabacion, para retomarlo
var audSeq = 0;
// 2044 {audiotodas} (facundo, 2026-09-18: "que el teclado del celu sea audio en todas las pestañas"): el modo
// audio ya no es una pestaña, es el celu. celu o compu se decide por HARDWARE (`esTactil()`, el mismo que
// decide si enter manda y el `celu`/`compu` del `[desde:]`), nunca por el ancho de la ventana (facundo,
// 2026-09-12); en la mac, aunque la ventana sea angosta, queda la barra de siempre con su boton de grabar.
function audModo(){ return typeof esTactil === "function" && esTactil(); }
// 1573 {teclado} (facundo, 2026-09-20: "sacame la barra de audio de abajo en el celu porfa. prefiero el
// teclado de antes"): el pie de TRES BOTONES GRANDES de la 2044 se apago. en el celu el pie vuelve a ser el
// input de siempre + `enviar`, con el micro como un `.ico` chico al lado del enviar (`#pie.celu`, el orden lo
// pone el css). lo que NO se toca: el reproductor de dos renglones al pie de cada respuesta y la alineacion
// whatsapp del celu, que siguen colgados de `audModo()`. la barra grande queda en el codigo, apagada por
// esta funcion: prenderla de nuevo es devolver `audModo()` aca.
function audPieGrande(){ return false; }
function audBtn(k){ return $("audbarra").querySelector(".aud" + k); }
function audBarraArmar(){
  var caja = $("audbarra");
  if(caja.firstChild) return caja;
  var izq = moldeBoton({tipo: "term", clase: "audbtn audizq"});
  var cen = moldeBoton({tipo: "term", clase: "audbtn audcen"});
  var der = moldeBoton({tipo: "term", txt: "enviar", clase: "audbtn audder"});
  izq.addEventListener("click", function(){ if(grabador) terminarGrabacion(false); else audTeclado(); });
  cen.addEventListener("click", function(){ if(grabador) terminarGrabacion(true); else audGrabar(); });
  der.addEventListener("click", function(){ audEnviar(); });
  [izq, cen, der].forEach(function(b){ caja.appendChild(b); });
  return caja;
}
// el teclado abre (y cierra) el campo de texto de siempre: la barra vieja no se ve hasta que facundo lo pide
function audTeclado(){
  var pie = $("pie"), on = !pie.classList.contains("txton");
  anclaClavar(true);
  pie.classList.toggle("txton", on);
  if(on){ try{ $("txt").focus(); }catch(e){} }
  anclaSoltar();
}
function audPausarSonando(){
  var n = sonando;
  if(n && n.__parar && n.__seguir){ n.__parar(); audPausado = n; }
}
function audSeguirSonando(){
  var n = audPausado; audPausado = null;
  if(n && n.__seguir && document.contains(n)) n.__seguir();
}
function audGrabar(){
  audPausarSonando();                     // lo que suena se pausa y retoma al terminar, no se corta
  return empezarGrabacion().then(function(listo){
    audPintar();
    if(!listo) audSeguirSonando();
    return listo;
  });
}
// pausa (o el `enviar` con el micro abierto) deja el audio pre mandado arriba de la barra, como hoy el adjunto
function audSumar(blob, mime, ms, dicho, temaFijo){
  var a = {id: "ap" + (++audSeq), blob: blob, mime: mime || blob.type || "audio/webm", ms: ms || 0,
           dicho: dicho || null, url: null, tema: temaFijo || temaActivo()};
  try{ a.url = URL.createObjectURL(blob); }catch(e){}
  audPend.push(a);
  audPintar();
  return null;                            // no sale solo: espera al `enviar`
}
function audBorrar(id){
  for(var i = 0; i < audPend.length; i++) if(audPend[i].id === id){
    try{ if(audPend[i].url) URL.revokeObjectURL(audPend[i].url); }catch(e){}
    audPend.splice(i, 1); break;
  }
  audPintar();
  return audPend.length;
}
// manda todo lo que haya: el que se esta grabando (sin pasar por pausa) y los que ya quedaron arriba
function audEnviar(){
  if(audEnviando) return Promise.resolve(0);
  var tema = temaActivo();
  var antes = grabador ? terminarGrabacion(true, false, tema) : Promise.resolve(null);
  return Promise.resolve(antes).then(function(){
    if(!audPend.length) return 0;
    var fila = audPend.slice(), pie = ($("txt").value || "").trim();
    audPend = []; audEnviando = true;
    ponerCaja("");
    audPintar();
    return fila.reduce(function(p, a, i){
      return p.then(function(n){
        return mandarAudio(a.blob, a.mime, i === 0 ? pie : "", Date.now(), a.dicho, null, (a && a.tema) || tema).then(function(ruta){
          if(!ruta) audPend.push(a);       // no salio: vuelve a la fila, no se pierde
          return n + (ruta ? 1 : 0);
        });
      });
    }, Promise.resolve(0));
  }).then(function(n){
    audEnviando = false;
    audPintar();
    return n;
  }, function(){ audEnviando = false; audPintar(); return 0; });
}
// una tarjeta por audio pre mandado: gris, grande, casi un player (play/pausa y barra), con la duracion a la
// vista y su `×`. se rearma solo cuando cambia la fila, asi el que esta sonando no se corta.
function audCarta(a){
  var c = document.createElement("div");
  c.className = "audcard"; c.dataset.id = a.id;
  var b = moldeBoton({tipo: "term", clase: "audcbtn audcplay"});
  b.innerHTML = AUD_SVG.play;
  b.setAttribute("aria-label", "escuchar este audio"); b.title = "escuchar este audio";
  var barra = document.createElement("div"); barra.className = "audcbarra";
  var rell = document.createElement("div"); rell.className = "audcrell";
  barra.appendChild(rell);
  var dur = document.createElement("span");
  dur.className = "audcdur"; dur.textContent = mmss(Math.round((a.ms || 0) / 1000));
  var x = moldeBoton({tipo: "term", txt: "×", clase: "audcbtn audcx"});
  x.setAttribute("aria-label", "borrar este audio"); x.title = "borrar este audio";
  x.addEventListener("click", function(e){ e.stopPropagation(); audBorrar(a.id); });
  [b, barra, dur, x].forEach(function(n){ c.appendChild(n); });
  var au = null;
  function parar(){
    if(au) au.pause();
    b.innerHTML = AUD_SVG.play; c.classList.remove("sonando");
    if(sonando === c) sonando = null;
  }
  c.__parar = parar;
  c.__seguir = function(){
    if(!au) return;
    sonando = c; c.classList.add("sonando"); b.innerHTML = AUD_SVG.parar;
    try{ au.play(); }catch(e){}
  };
  b.addEventListener("click", function(e){
    e.stopPropagation();
    if(sonando && sonando !== c && sonando.__parar) sonando.__parar();
    if(au && !au.paused){ parar(); return; }
    if(!au && a.url){
      au = new Audio(a.url);
      au.addEventListener("timeupdate", function(){
        var d = isFinite(au.duration) && au.duration ? au.duration : (a.ms || 0) / 1000;
        rell.style.width = (d ? Math.min(100, au.currentTime / d * 100) : 0).toFixed(1) + "%";
      });
      au.addEventListener("ended", function(){ parar(); au.currentTime = 0; rell.style.width = "0%"; });
    }
    if(!au) return;
    sonando = c; c.classList.add("sonando"); b.innerHTML = AUD_SVG.parar;
    try{ au.play(); }catch(err){}
  });
  return c;
}
function audCartas(){
  var caja = $("audpend"), hay = audPend.map(function(a){ return a.id; }).join(",");
  if(caja.dataset.fila === hay) return;
  caja.dataset.fila = hay;
  caja.innerHTML = "";
  audPend.forEach(function(a){ caja.appendChild(audCarta(a)); });
}
// el estado entero de la barra en un solo lugar: que icono lleva cada boton y si `enviar` esta encendido
function audPintar(sinAncla){
  var pie = $("pie"), enAudio = audPieGrande(), ancla = null;
  // 1573 {teclado}: en el celu el micro va chico al lado del `enviar` (el css lo ordena con `#pie.celu`)
  pie.classList.toggle("celu", typeof audModo === "function" && audModo());
  if(!sinAncla) ancla = anclaClavar(true);
  pie.classList.toggle("audio", enAudio);
  $("audbarra").classList.toggle("oculta", !enAudio);
  $("audpend").classList.toggle("oculta", !enAudio || !audPend.length);
  if(enAudio){
    audBarraArmar();
    var grab = !!grabador, izq = audBtn("izq"), cen = audBtn("cen"), der = audBtn("der");
    izq.innerHTML = grab ? AUD_SVG.descartar : AUD_SVG.teclado;
    izq.classList.toggle("descartar", grab);
    izq.setAttribute("aria-label", grab ? "descartar el audio que estás grabando" : "escribir");
    izq.title = izq.getAttribute("aria-label");
    cen.innerHTML = grab ? AUD_SVG.pausa + '<span class="audreloj">' +
                             mmss(Math.round((Date.now() - desdeGrab) / 1000)) + "</span>" : AUD_SVG.grabar;
    cen.classList.toggle("grabando", grab);
    cen.setAttribute("aria-label", grab ? "pausar: el audio queda acá arriba" : "grabar un audio");
    cen.title = cen.getAttribute("aria-label");
    der.disabled = audEnviando || (!grab && !audPend.length);
    der.classList.toggle("prendido", !der.disabled);
    der.setAttribute("aria-label", "enviar" + (audPend.length ? " (" + audPend.length + ")" : ""));
    der.title = der.getAttribute("aria-label");
    audCartas();
  }else{
    pie.classList.remove("txton");
  }
  if(ancla) anclaSoltar();
}
// los audios que mando facundo viven en el cuerpo del mensaje como `[audio](audio/<hash>.webm)`:
// `resaltar` los deja como un hueco y aca se les enchufa el reproductor.
var RE_AUD = /!?\[([^\]\n]*)\]\(\s*(audio\/[\w][\w.@%+-]*)\s*\)/g;
function conAudios(l){
  RE_AUD.lastIndex = 0;
  if(l.indexOf("](audio/") < 0 || !RE_AUD.test(l)) return null;
  RE_AUD.lastIndex = 0;
  return l.replace(RE_AUD, function(m0, alt, src){
    if(src === AUD_SIN) return '<span class="aud viejo" title="el archivo de este audio no quedó en el historial">' +
                               '<span class="dur">audio</span></span>';
    return '<span class="aud" data-src="' + att(src) + '"><span class="dur">audio</span></span>';
  });
}
// facundo nunca ve el dictado (2026-09-15, orden 1650: "quiero ver el audio enviado como audio", estilo whatsapp).
// la linea `(audio de facundo, transcripto[ en el celu]): ...` viaja al server y la usa el modelo, pero en su burbuja
// (al mandar, al recargar y en el otro dispositivo) no se pinta. una fila vieja que perdio el archivo (el server lo
// sacaba antes de la 1650) queda como una etiqueta `audio` sin play: nunca como texto. literal a proposito, no
// `MARCA_CELU`: esto puede correr antes de que se defina.
var AUD_SIN = "audio/sin-archivo";
var RE_DICTADO = /^([^\n]*?)\(audio de facundo, transcripto(?: en el celu)?\): [^\n]*(\n|$)/gm;
function sinDictado(t){
  t = String(t || "");
  if(t.indexOf("(audio de facundo, transcripto") < 0) return t;
  var s = t.replace(RE_DICTADO, function(m0, antes){ return antes.trim() ? antes.replace(/\s+$/, "") + "\n" : ""; })
           .replace(/\n+$/, "");
  return s.indexOf("](audio/") >= 0 ? s : (s ? s + "\n" : "") + "[audio](" + AUD_SIN + ")";
}
// 1963 {player} + 2044: el audio no se pinta adentro del texto ni al lado de la cabecera, va como
// un reproductor completo al final del mensaje. `audiosDeMsg` junta las dos puntas (el `audio` que renderizo el
// daemon y los `[audio](audio/x)` que mando facundo) y `sinMarcaAudio` saca del cuerpo los marcadores que ya tienen
// su reproductor abajo; el `audio/sin-archivo` de una fila vieja se deja como estaba (etiqueta `audio`, sin play).
function audiosDeMsg(m){
  var l = [];
  if(m && m.audio) l.push(m.audio);
  var t = String((m && m.texto) || ""), x;
  RE_AUD.lastIndex = 0;
  while((x = RE_AUD.exec(t))) if(x[2] !== AUD_SIN && l.indexOf(x[2]) < 0) l.push(x[2]);
  return l;
}
function sinMarcaAudio(t){
  RE_AUD.lastIndex = 0;
  return String(t || "").replace(RE_AUD, function(m0, alt, src){ return src === AUD_SIN ? m0 : ""; })
                        .replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
}
function cargarAudios(nodo){
  var spans = nodo.querySelectorAll ? nodo.querySelectorAll(".aud[data-src]") : [];
  Array.prototype.forEach.call(spans, function(sp){
    if(sp.dataset.listo) return;
    sp.dataset.listo = "1";
    var src = sp.dataset.src;
    sp.insertBefore(reproductor(src, "escuchar el audio"), sp.firstChild);
  });
}


// pegar o arrastrar una imagen o video (desktop, facundo 2026-09-11; 6949 videos .mov/.mp4/.webm): el mismo camino que la camara.
// `capture` salio del input (en el celu forzaba la camara y no dejaba elegir de la galeria).
// 3341: TODAS las imagenes/videos del portapapeles o del arrastre, no solo el primero
var RE_EXT_VIDEO = /\.(mov|mp4|m4v|webm|ogv|mkv|avi|3gp)$/i;
function esVideoArchivo(f){
  if(!f) return false;
  var t = String(f.type || "").toLowerCase();
  if(t.indexOf("video/") === 0) return true;
  return RE_EXT_VIDEO.test(String(f.name || ""));
}
function esImagenArchivo(f){
  if(!f) return false;
  var t = String(f.type || "").toLowerCase();
  if(t.indexOf("image/") === 0) return true;
  return /\.(png|jpe?g|gif|webp|heic|heif)$/i.test(String(f.name || ""));
}
function _archivosDe(dt, pred){
  if(!dt) return [];
  var out = [], fs = dt.files || [];
  for(var i = 0; i < fs.length; i++) if(pred(fs[i])) out.push(fs[i]);
  if(out.length) return out;
  var it = dt.items || [];
  for(var j = 0; j < it.length; j++){
    if(it[j].kind === "file"){
      var f = it[j].getAsFile();
      if(f && pred(f)) out.push(f);
    }
  }
  return out;
}
function imagenesDe(dt){ return _archivosDe(dt, esImagenArchivo); }
function videosDe(dt){ return _archivosDe(dt, esVideoArchivo); }
function mediaDe(dt){ return _archivosDe(dt, function(f){ return esImagenArchivo(f) || esVideoArchivo(f); }); }
function imagenDe(dt){ return imagenesDe(dt)[0] || null; }

    function init() {
$("camara").addEventListener("click", function(e){
  abrirSelectorFoto(e);
});
$("foto").addEventListener("change", function(e){
  var elegidas = [].slice.call((e && e.target && e.target.files) || []);
  try{ $("foto").value = ""; }catch(x){}          // asi elegir dos veces el mismo archivo vuelve a disparar
  elegidas.forEach(function(f){
    try{ adjuntarMedia(f, temaActivo()); }catch(err){}
  });
});
// si te vas de la pagina en el medio de una grabacion, el micro se suelta igual
window.addEventListener("pagehide", function(){
  if(grabador) terminarGrabacion(false);
  soltarMicro(); cortarDictado();                 // y el dictado tambien (1372): nada queda escuchando
});
document.addEventListener("paste", function(e){
  var fs = mediaDe(e.clipboardData);
  if(!fs.length) return;                          // texto pegado: comportamiento normal
  e.preventDefault();
  fs.forEach(function(f){ adjuntarMedia(f); });   // quedan pendientes arriba del input, no se mandan solas
});
(function(){
  var chat = $("panel-chat"), dentro = 0;
  function resaltar(on){ chat.classList.toggle("soltar-img", !!on); }
  chat.addEventListener("dragenter", function(e){
    if(!imagenArrastrada(e)) return;
    e.preventDefault(); dentro++; resaltar(true);
  });
  chat.addEventListener("dragover", function(e){
    if(!imagenArrastrada(e)) return;
    e.preventDefault(); e.dataTransfer.dropEffect = "copy"; resaltar(true);
  });
  chat.addEventListener("dragleave", function(){
    if(--dentro <= 0){ dentro = 0; resaltar(false); }
  });
  chat.addEventListener("drop", function(e){
    var fs = mediaDe(e.dataTransfer);
    dentro = 0; resaltar(false);
    if(!fs.length) return;                         // una pestaña arrastrada no es un archivo multimedia
    e.preventDefault();
    e.stopPropagation();
    fs.forEach(function(f){ adjuntarMedia(f); });  // pendientes arriba del input, nunca suelta el nombre en `#txt`
  });
  // 6958: si facundo suelta una foto o `.mov` afuera de `#panel-chat` (ej. barra o lateral), no navegar la pestaña
  document.addEventListener("dragover", function(e){
    if(e.defaultPrevented || !imagenArrastrada(e)) return;
    e.preventDefault();
  });
  document.addEventListener("drop", function(e){
    if(e.defaultPrevented || !imagenArrastrada(e)) return;
    var fs = mediaDe(e.dataTransfer);
    dentro = 0; resaltar(false);
    if(!fs.length) return;
    e.preventDefault();
    fs.forEach(function(f){ adjuntarMedia(f); });
  });
  // solo los arrastres que traen un archivo: el de pestañas usa su propio dataTransfer
  function imagenArrastrada(e){
    var t = (e.dataTransfer && e.dataTransfer.types) || [];
    for(var i = 0; i < t.length; i++) if(t[i] === "Files") return true;
    return false;
  }
})();
document.addEventListener("click", function(e){
  var t = e.target && e.target.closest ? e.target.closest("a.arch-dl[data-archivo],a.arch-dl[data-archivo-local]") : null;
  if(!t) return;
  e.preventDefault();
  e.stopPropagation();
  bajarArchivo(t);
});
    }

    var _mod = {
      init: init,
      audModo: audModo,
      audPintar: audPintar,
      audSegsPoner: audSegsPoner,
      audioEnCamino: audioEnCamino,
      audiosDeMsg: audiosDeMsg,
      bajarArchivo: bajarArchivo,
      bajarImagen: bajarImagen,
      bytesAb64: bytesAb64,
      cargarAudios: cargarAudios,
      cargarImagenes: cargarImagenes,
      cargarVideos: cargarVideos,
      conAudios: conAudios,
      conImagenes: conImagenes,
      conVideos: conVideos,
      empezarGrabacion: empezarGrabacion,
      mandarAdjunto: mandarAdjunto,
      mandarGrabacionYa: mandarGrabacionYa,
      nombreAudio: nombreAudio,
      playerAudio: playerAudio,
      playerEnCamino: playerEnCamino,
      prepararDictado: prepararDictado,
      reintentarImagenesRotas: reintentarImagenesRotas,
      reproductor: reproductor,
      sha12: sha12,
      sinDictado: sinDictado,
      sinMarcaAudio: sinMarcaAudio,
      srcBuzon: srcBuzon,
      terminarGrabacion: terminarGrabacion,
      verImagen: verImagen,
      agente: {
        adjuntoActual: function(){ return adjunto; }
,
        audioEnCamino: audioEnCamino
,
        verImagen: verImagen
,
        bajarArchivo: bajarArchivo
,
        ultDescargaArchivo: function(){ return ultDescargaArchivo; }
,
        srcBuzon: srcBuzon
,
        cargarImagenes: cargarImagenes
,
        reintentarImagenesRotas: reintentarImagenesRotas
,
        mandarFoto: mandarFoto
,
        mandarVideo: mandarVideo
,
        comprimirFoto: comprimirFoto
,
        nombreFoto: nombreFoto
,
        nombreVideo: nombreVideo
,
        sha12: sha12
,
        adjuntarFoto: adjuntarFoto
,
        adjuntarVideo: adjuntarVideo
,
        adjuntarMedia: adjuntarMedia
,
        adjuntarAudio: adjuntarAudio
,
        mandarAdjunto: mandarAdjunto
,
        descartarAdjunto: descartarAdjunto
,
        adjunto: function(){
    if(!adjunto) return null;
    var c = $("adjunto");
    return {tipo: adjunto.tipo, nombre: adjunto.nombre, ms: adjunto.ms || 0,
            visible: !c.classList.contains("oculta"),
            mini: !!c.querySelector("img"), video: !!c.querySelector("video"),
            play: !!c.querySelector(".play"),
            texto: (c.querySelector(".adj-info") || {}).textContent || ""};
  }
,
        imagenDe: imagenDe
,
        imagenesDe: imagenesDe
,
        videosDe: videosDe
,
        mediaDe: mediaDe
,
        esVideoArchivo: esVideoArchivo
,
        conVideos: conVideos
,
        cargarVideos: cargarVideos
,
        fotoTope: FOTO_TOPE
,
        videoTope: VIDEO_TOPE
,
        mandarAudio: mandarAudio
,
        nombreAudio: nombreAudio
,
        extAudio: extAudio
,
        mimeAudio: mimeAudio
,
        conAudios: conAudios
,
        reproductor: reproductor
,
        audioTope: AUDIO_TOPE
,
        audioMinMs: AUDIO_MIN_MS
,
        playerAudio: playerAudio
,
        audRegistro: function(){                // 2049: que hay en el registro global de audios (para la prueba)
    return Object.keys(audReg).map(function(k){
      var r = audReg[k];
      return {src: k, cargado: !!r.au, seg: r.au ? r.au.currentTime : 0, dur: r.dur,
              suena: !!(r.au && !r.au.paused), duenio: !!r.duenio,
              listo: r.au ? r.au.readyState : -1, roto: !!(r.au && r.au.error && r.au.error.code)};
    });
  }
,
        audRegPodar: audRegPodar
,
        audiosDeMsg: audiosDeMsg
,
        sinMarcaAudio: sinMarcaAudio
,
        playerSalto: PLAYER_SALTO
,
        playerAncho: PLAYER_ANCHO
,
        audGrabar: audGrabar
,
        audSumar: audSumar
,
        audBorrar: audBorrar
,
        audEnviar: audEnviar
,
        audTeclado: audTeclado
,
        audPintar: audPintar
,
        audSvg: AUD_SVG
,
        audPieGrande: audPieGrande
,
        infoBtnPie: infoBtnPie
,
        audBarra: function(){
    var caja = $("audbarra"), pie = $("pie"), r = caja.getBoundingClientRect();
    return {
      visible: !caja.classList.contains("oculta"), modo: audModo(),
      ancho: Math.round(r.width), cols: getComputedStyle(caja).gridTemplateColumns,
      // la barra vieja (`#fila`) no se ve hasta que facundo toca el teclado; el `[▶]` chico tampoco
      fila: !!($("fila").offsetWidth || $("fila").offsetHeight), txton: pie.classList.contains("txton"),
      enviarOn: !audBtn("der") || !audBtn("der").disabled,
      // 1573 {teclado}: el pie del celu es el input de siempre; el micro, un `.ico` chico al lado del `enviar`
      pieGrande: audPieGrande(), celu: pie.classList.contains("celu"),
      // {enviar}: los dos botones del pie, grabando (flecha que manda, cruz que cancela, las dos
      // verdes) y en reposo (avioncito verde y camara cian)
      mandar: infoBtnPie($("mandar")), camara: infoBtnPie($("camara")),
      chicos: [].map.call([$("txt"), $("grabar"), $("camara"), $("mandar")], function(n){
        var x = n.getBoundingClientRect();
        return {id: n.id, w: Math.round(x.width), h: Math.round(x.height), izq: Math.round(x.left),
                orden: getComputedStyle(n).order,
                visible: !!(n.offsetWidth || n.offsetHeight)};
      }),
      botones: [].map.call(caja.children, function(b){
        var x = b.getBoundingClientRect(), ce = medirCentro(b);   // 1974: el icono, centrado en la caja
        return {clase: b.className.split(" ").filter(function(k){ return /^aud(izq|cen|der)$/.test(k); })[0] || "",
                w: Math.round(x.width), h: Math.round(x.height), izq: Math.round(x.left),
                dx: ce ? ce.dx : null, dy: ce ? ce.dy : null,
                svg: !!b.querySelector("svg"), txt: (b.textContent || "").trim(),
                circulo: !!b.querySelector("circle"), palitos: b.querySelectorAll("rect").length,
                color: getComputedStyle(b).color, apagado: !!b.disabled,
                fuente: parseFloat(getComputedStyle(b).fontSize),
                aria: b.getAttribute("aria-label") || ""};
      })
    };
  }
,
        audTocar: function(k){ var b = audBtn(k); if(!b || b.disabled) return false; b.click(); return true; }
,
        audSonando: function(){ return sonando ? (sonando.dataset && sonando.dataset.src) ||
                                            (sonando.dataset && sonando.dataset.id) || "algo" : null; }
,
        audPausadoPorGrab: function(){ return !!audPausado; }
,
        empezarGrabacion: empezarGrabacion
,
        terminarGrabacion: terminarGrabacion
,
        mandarGrabacionYa: mandarGrabacionYa
,
        audioEnVuelo: function(){ return {subiendo: subiendoAudio, cola: colaAudios.length}; }
,
        dedoEnMicro: function(v){ grabApretado = !!v; }
,
        hayDictado: hayDictado
,
        prepararDictado: prepararDictado
,
        empezarDictado: empezarDictado
,
        terminarDictado: terminarDictado
,
        cortarDictado: cortarDictado
,
        marcaCelu: MARCA_CELU
,
        sinDictado: sinDictado
,
        audioBps: AUDIO_BPS
,
        audioPista: AUDIO_PISTA
,
        dictGracia: DICT_GRACIA
,
        stubDictado: function(s){ dictStub = s || null; dictOnDevice = null; }
,
        stubVacio: function(v){ vacioStub = !!v; }
,
        dictInfo: function(){ return {onDevice: dictOnDevice, vivo: !!dictado,
                               partes: dictado ? dictado.partes.slice() : null,
                               local: dictado ? !!dictado.local : null,
                               proc: dictado ? !!dictado.rec.processLocally : null}; }
,
        adjuntoInfo: function(){
    var d = document.querySelector("#adjunto .adj-dicho");
    return adjunto ? {tipo: adjunto.tipo, dicho: adjunto.dicho || "", dictLocal: !!adjunto.dictLocal,
                      pintado: d ? d.textContent : null} : null;
  }
,
        microUltimo: function(){ return {hay: !!microUltimo, vivas: pistasVivas(microUltimo),
                                   id: microUltimo ? microUltimo.id : null}; }
,
        grabando: function(){ return {grabando: !!grabador, micro: !!stream, abriendo: !!abriendoMicro,
                                marcado: $("grabar").classList.contains("grabando"),
                                reloj: $("grabinfo").textContent}; }
,
        sueltoAntes: SUELTO_ANTES
,
        motivoMicro: motivoMicro
,
        microApretado: function(){ return microApretadoInfo ? microApretadoInfo() : null; }
,
        stubAudioUrl: function(src, url){ if(url) audioUrls[src] = url; else delete audioUrls[src]; }
,
        audSegPoner: audSegPoner
,
        audSegs: function(){ return audSegs; }
,
        camaraEstado: function(){ return {subiendo: subiendoFoto, cola: colaFotos.length, disabled: !!$("camara").disabled, grabador: !!(grabador && grabador.state !== "inactive")}; }

      }
    };
    Object.defineProperties(_mod, {
      LAN_VIDEO_MS: { get: function(){ return LAN_VIDEO_MS; }, set: function(val){ LAN_VIDEO_MS = val; }, enumerable: true },
      RE_AUD: { get: function(){ return RE_AUD; }, set: function(val){ RE_AUD = val; }, enumerable: true },
      SUELTO_ANTES: { get: function(){ return SUELTO_ANTES; }, set: function(val){ SUELTO_ANTES = val; }, enumerable: true },
      abriendoMicro: { get: function(){ return abriendoMicro; }, set: function(val){ abriendoMicro = val; }, enumerable: true },
      adjunto: { get: function(){ return adjunto; }, set: function(val){ adjunto = val; }, enumerable: true },
      audPend: { get: function(){ return audPend; }, set: function(val){ audPend = val; }, enumerable: true },
      audioUrls: { get: function(){ return audioUrls; }, set: function(val){ audioUrls = val; }, enumerable: true },
      cerrandoGrab: { get: function(){ return cerrandoGrab; }, set: function(val){ cerrandoGrab = val; }, enumerable: true },
      cierreGrab: { get: function(){ return cierreGrab; }, set: function(val){ cierreGrab = val; }, enumerable: true },
      grabador: { get: function(){ return grabador; }, set: function(val){ grabador = val; }, enumerable: true },
      imgUrls: { get: function(){ return imgUrls; }, set: function(val){ imgUrls = val; }, enumerable: true },
      sonando: { get: function(){ return sonando; }, set: function(val){ sonando = val; }, enumerable: true },
      subiendoAudio: { get: function(){ return subiendoAudio; }, set: function(val){ subiendoAudio = val; }, enumerable: true }
    });
    return _mod;
  }

  root.FlosMediaAudio = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
