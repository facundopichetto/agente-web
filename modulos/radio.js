/* Radio California Fines de los '60 integrada como vista en flaudio board.
 *
 * Conecta automáticamente con el servicio persistente local (LAN :8820 si el tablero está en HTTP)
 * o por HTTPS sobre Tailscale (https://radio.138-201-172-113.sslip.io) cuando corre desde GitHub Pages.
 * Soporta streaming con salto de tiempo (Range 206), carátulas, Media Session (pantalla bloqueada),
 * reproducción continua, criterios de clasificación, filtros, capítulos y sincronización en vivo.
 */
(function () {
  "use strict";

  var RADIO_PUERTO = 8820;
  var RADIO_HTTPS = "https://radio.138-201-172-113.sslip.io";
  var VELOCIDADES = [0.9, 1.0, 1.1, 1.25, 1.5];
  var SYNC_CADA_MS = 5000;

  function esc(s) {
    if (window.FlosUtils && typeof window.FlosUtils.esc === "function") return window.FlosUtils.esc(s);
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function fmtHms(seg) {
    var s = Math.max(0, Math.floor(Number(seg) || 0));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var r = s % 60;
    if (h > 0) return h + ":" + (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }

  function normTxt(s) {
    return String(s || "").trim().replace(/\s+/g, " ").toLowerCase();
  }

  function deviceId() {
    var k = "radio60s_board_dev";
    try {
      var v = localStorage.getItem(k);
      if (v) return v;
      var esMob = /iPhone|iPad|Android|Mobile/i.test(navigator.userAgent || "");
      v = (esMob ? "board-celu-" : "board-compu-") + Math.random().toString(36).slice(2, 8);
      localStorage.setItem(k, v);
      return v;
    } catch (e) {
      return "board-" + Math.random().toString(36).slice(2, 8);
    }
  }

  var DEV = deviceId();
  var audio = document.createElement("audio");
  audio.preload = "metadata";
  audio.setAttribute("playsinline", "");

  var S = {
    montado: false,
    contenedor: null,
    base: "",
    via: "",
    cargando: false,
    cargado: false,
    programas: [],
    porId: {},
    emisoras: [],
    locutores: [],
    estado: { revision: 0, actual: null, preferencias: {}, programas: {}, stats: {} },
    filtroEstado: "todos",
    criterio: "cronologico_60s",
    emisora: "",
    locutor: "",
    solo60s: false,
    soloCaps: false,
    consulta: "",
    continuo: true,
    velocidad: 1.0,
    actualId: null,
    pendingSeek: null,
    buscandoSeek: false,
    ultimoSyncTs: 0,
    lpAbort: null,
    lpActivo: false,
    remotoPendiente: null,
    capActivoIdx: -1,
    enVista: false,
    overrideBase: ""
  };

  function el(sel) {
    return S.contenedor ? S.contenedor.querySelector(sel) : null;
  }

  function progEstado(pid) {
    return (S.estado && S.estado.programas && S.estado.programas[pid]) || {};
  }

  function urlAbs(rel) {
    if (!S.base) return rel;
    return S.base.replace(/\/+$/, "") + rel;
  }

  function candidatosBase() {
    var c = [];
    if (S.overrideBase) c.push({ url: S.overrideBase.replace(/\/+$/, ""), ms: 2000 });
    var proto = window.location.protocol || "";
    var host = window.location.hostname || "";
    if (proto === "http:" && host) {
      c.push({ url: "http://" + host + ":" + RADIO_PUERTO, ms: 1200 });
    }
    if (proto === "http:" || proto === "https:") {
      c.push({ url: RADIO_HTTPS, ms: 4000 });
    }
    var unicos = [], vistos = {};
    for (var i = 0; i < c.length; i++) {
      if (!vistos[c[i].url]) {
        vistos[c[i].url] = true;
        unicos.push(c[i]);
      }
    }
    return unicos;
  }

  function descubrirBase() {
    if (S.base) return Promise.resolve({ base: S.base, via: S.via });
    var cands = candidatosBase();
    var idx = 0;
    function probar() {
      if (idx >= cands.length) return Promise.reject(new Error("sin servidor de radio disponible"));
      var cand = cands[idx++];
      var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
      return new Promise(function (ok, mal) {
        var t = setTimeout(function () { if (ctl) ctl.abort(); mal(new Error("timeout")); }, cand.ms);
        fetch(cand.url + "/api/ping", { cache: "no-store", signal: ctl ? ctl.signal : undefined })
          .then(function (r) { clearTimeout(t); ok(r); }, function (e) { clearTimeout(t); mal(e); });
      })
        .then(function (r) { if (!r || !r.ok) throw new Error("http"); return r.json(); })
        .then(function (j) {
          if (!j || !j.ok) throw new Error("ping");
          S.base = cand.url;
          S.via = j.via || (cand.url.indexOf("https://") === 0 ? "https" : "lan");
          return { base: S.base, via: S.via };
        })
        .catch(function () { return probar(); });
    }
    return probar();
  }

  function ordenarYFiltrar() {
    var emQ = normTxt(S.emisora);
    var locQ = normTxt(S.locutor);
    var qTerms = normTxt(S.consulta).split(" ").filter(Boolean);

    var arr = S.programas.filter(function (p) {
      var st = progEstado(p.id);
      var escFlag = !!st.escuchado;
      var curso = !escFlag && (Number(st.posicion_s) || 0) >= 5;
      if (emQ && normTxt(p.emisora) !== emQ) return false;
      if (locQ) {
        var locs = (p.locutores || [p.locutor]).map(normTxt);
        if (locs.indexOf(locQ) < 0 && normTxt(p.locutor) !== locQ) return false;
      }
      if (S.filtroEstado === "pendientes" && escFlag) return false;
      if (S.filtroEstado === "en_curso" && !curso) return false;
      if (S.filtroEstado === "escuchados" && !escFlag) return false;
      if (S.solo60s && !p.es_fines_60) return false;
      if (S.soloCaps && !(p.total_capitulos > 0)) return false;
      if (qTerms.length) {
        if (!p._q) {
          var capsTxt = (p.capitulos || []).map(function (c) { return c.titulo; }).join(" ");
          var temasTxt = (p.temas_detectados || []).slice(0, 30).map(function (t) { return t.titulo; }).join(" ");
          p._q = normTxt([p.titulo, p.emisora, p.emisora_nombre, p.ciudad, p.locutor, p.fecha_original, p.anio, capsTxt, temasTxt].join(" "));
        }
        for (var i = 0; i < qTerms.length; i++) {
          if (p._q.indexOf(qTerms[i]) < 0) return false;
        }
      }
      return true;
    });

    arr.sort(function (a, b) {
      var sa = progEstado(a.id), sb = progEstado(b.id);
      var fa = a.es_fines_60 ? 0 : 1, fb = b.es_fines_60 ? 0 : 1;
      var da = a.fecha_sort || "9999", db = b.fecha_sort || "9999";
      if (S.criterio === "cronologico_60s") {
        if (fa !== fb) return fa - fb;
        if (da !== db) return da < db ? -1 : 1;
        return a.indice - b.indice;
      }
      if (S.criterio === "cronologico_total") {
        if (da !== db) return da < db ? -1 : 1;
        return a.indice - b.indice;
      }
      if (S.criterio === "emisora") {
        var ea = normTxt(a.emisora), eb = normTxt(b.emisora);
        if (ea !== eb) return ea < eb ? -1 : 1;
        if (fa !== fb) return fa - fb;
        if (da !== db) return da < db ? -1 : 1;
        return a.indice - b.indice;
      }
      if (S.criterio === "locutor") {
        var la = normTxt(a.locutor), lb = normTxt(b.locutor);
        if (la !== lb) return la < lb ? -1 : 1;
        if (fa !== fb) return fa - fb;
        if (da !== db) return da < db ? -1 : 1;
        return a.indice - b.indice;
      }
      if (S.criterio === "pendientes") {
        var ca = (!sa.escuchado && (Number(sa.posicion_s) || 0) >= 5) ? 0 : (!sa.escuchado ? 1 : 2);
        var cb = (!sb.escuchado && (Number(sb.posicion_s) || 0) >= 5) ? 0 : (!sb.escuchado ? 1 : 2);
        if (ca !== cb) return ca - cb;
        if (ca === 0) {
          var ta = Number(sa.ultimo_ts) || 0, tb = Number(sb.ultimo_ts) || 0;
          if (ta !== tb) return tb - ta;
        }
        if (fa !== fb) return fa - fb;
        if (da !== db) return da < db ? -1 : 1;
        return a.indice - b.indice;
      }
      return a.indice - b.indice;
    });
    return arr;
  }

  function grupoDePrograma(p) {
    if (S.criterio === "emisora") return p.emisora + " · " + p.ciudad;
    if (S.criterio === "locutor") return p.locutor;
    if (S.criterio === "pendientes") {
      var st = progEstado(p.id);
      if (!st.escuchado && (Number(st.posicion_s) || 0) >= 5) return "En curso";
      if (!st.escuchado) return "Pendientes";
      return "Escuchados";
    }
    if (S.criterio === "cronologico_60s") {
      return p.es_fines_60 ? ("Fines de los '60 · " + p.anio) : ("Archivo · " + p.anio);
    }
    if (S.criterio === "cronologico_total") return "Año " + p.anio;
    return "";
  }

  function capituloEnSegundo(prog, seg) {
    var caps = (prog && prog.capitulos) || [];
    if (!caps.length) return -1;
    var s = Number(seg) || 0;
    var idx = 0;
    for (var i = 0; i < caps.length; i++) {
      if (s + 0.35 >= Number(caps[i].inicio_s || 0)) idx = i;
      else break;
    }
    return idx;
  }

  function actualizarMediaSession() {
    if (!("mediaSession" in navigator) || !S.actualId || !S.base) return;
    var p = S.porId[S.actualId];
    if (!p) return;
    var posRef = (S.pendingSeek !== null && (!isFinite(audio.duration) || audio.readyState < 1))
      ? S.pendingSeek
      : (Number(audio.currentTime) || 0);
    var capIdx = capituloEnSegundo(p, posRef);
    var cap = capIdx >= 0 && p.capitulos[capIdx] ? p.capitulos[capIdx] : null;
    try {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: cap ? (cap.titulo + " — " + p.emisora) : p.titulo,
        artist: p.locutor + " · " + p.emisora,
        album: "Radio California '60s · " + (p.fecha_original || p.anio || ""),
        artwork: [{ src: urlAbs(p.caratula_url), sizes: "1280x720", type: "image/jpeg" }]
      });
    } catch (e) {}
    actualizarPositionState();
  }

  function actualizarPositionState() {
    if (!("mediaSession" in navigator) || !navigator.mediaSession.setPositionState) return;
    var p = S.porId[S.actualId];
    var dur = (isFinite(audio.duration) && audio.duration > 0) ? audio.duration : (p ? p.duracion_segundos : 0);
    if (!dur || !isFinite(dur) || dur <= 0) return;
    var pos = Math.max(0, Math.min(dur, Number(audio.currentTime) || 0));
    try {
      navigator.mediaSession.setPositionState({ duration: dur, playbackRate: audio.playbackRate || 1.0, position: pos });
    } catch (e) {}
  }

  function registrarMediaSessionHandlers() {
    if (!("mediaSession" in navigator)) return;
    var ms = navigator.mediaSession;
    function setH(act, fn) { try { ms.setActionHandler(act, fn); } catch (e) {} }
    setH("play", function () { reproducir(); });
    setH("pause", function () { pausar(); });
    setH("previoustrack", function () { saltarPrograma(-1, true); });
    setH("nexttrack", function () { saltarPrograma(1, true); });
    setH("seekbackward", function (d) { saltarSegundos(-(d && d.seekOffset ? d.seekOffset : 15)); });
    setH("seekforward", function (d) { saltarSegundos(d && d.seekOffset ? d.seekOffset : 30); });
    setH("seekto", function (d) { if (d && typeof d.seekTime === "number") irASegundo(d.seekTime, "seek"); });
    setH("stop", function () { pausar(); });
  }

  function pintarMini() {
    var mini = document.getElementById("radio-mini");
    if (!mini) return;
    var playing = !audio.paused && !audio.ended;
    var p = S.actualId ? S.porId[S.actualId] : null;
    if (S.enVista || !playing || !p) {
      mini.classList.add("oculta");
      mini.innerHTML = "";
      return;
    }
    mini.classList.remove("oculta");
    mini.innerHTML =
      '<button type="button" class="rm-btn" data-rm="toggle" aria-label="Pausar radio">⏸</button>' +
      '<button type="button" class="rm-info" data-rm="abrir"><span class="rm-tit">' + esc(p.emisora + " · " + p.locutor) + '</span><span class="rm-t">' + fmtHms(audio.currentTime) + " / " + esc(p.duracion) + "</span></button>" +
      '<button type="button" class="rm-x" data-rm="cerrar" aria-label="Detener radio">×</button>';
  }

  function etiquetaVia(via) {
    if (!via) return "";
    if (via === "https-tailscale" || via === "https-proxy") return "https";
    if (via === "tailscale") return "ts";
    return via;
  }

  function pintarHeaderCuenta() {
    var c = document.getElementById("radiocuenta");
    if (!c) return;
    var st = (S.estado && S.estado.stats) || {};
    var escN = st.escuchados || 0;
    var tot = st.total_programas || S.programas.length || 92;
    var v = etiquetaVia(S.via);
    c.textContent = escN + "/" + tot + (v ? (" · " + v) : "");
  }

  function pintarStats() {
    pintarHeaderCuenta();
    var stEl = el(".rv-stats-txt");
    if (!stEl) return;
    var st = (S.estado && S.estado.stats) || {};
    var tot = st.total_programas || S.programas.length || 92;
    var escN = st.escuchados || 0;
    var curN = st.en_curso || 0;
    var pct = st.progreso_global_pct || 0;
    stEl.textContent = escN + " / " + tot + " escuchados" + (curN ? (" · " + curN + " en curso") : "");
    var hEl = el(".rv-stats-horas");
    if (hEl) hEl.textContent = (st.escuchado_hms || "0:00") + " / " + (st.duracion_total_hms || "88:32:03");
    var fill = el(".rv-barra-fill");
    if (fill) fill.style.width = Math.min(100, Math.max(0, pct)) + "%";
  }

  function setEstadoSync(txt, clase) {
    var e = el(".rv-sync");
    if (!e) return;
    e.textContent = txt;
    e.classList.remove("ok", "err");
    if (clase) e.classList.add(clase);
  }

  function pintarControlesDeck() {
    var p = S.porId[S.actualId];
    var playing = !audio.paused && !audio.ended;
    var bp = el(".rv-play");
    if (bp) {
      bp.textContent = playing ? "⏸" : "▶";
      bp.setAttribute("aria-label", playing ? "Pausar" : "Reproducir");
    }
    if ("mediaSession" in navigator) {
      try { navigator.mediaSession.playbackState = playing ? "playing" : "paused"; } catch (e) {}
    }
    var bc = el(".rv-cont");
    if (bc) {
      bc.textContent = "continuo: " + (S.continuo ? "on" : "off");
      bc.classList.toggle("on", S.continuo);
    }
    var bv = el(".rv-vel");
    if (bv) {
      bv.textContent = S.velocidad + "×";
      bv.classList.toggle("on", Math.abs(S.velocidad - 1.0) > 0.01);
    }
    var st = p ? progEstado(p.id) : {};
    var bm = el(".rv-marcar");
    if (bm) {
      bm.textContent = st.escuchado ? "✓ escuchado" : "marcar escuchado";
      bm.classList.toggle("on", !!st.escuchado);
    }
    pintarMini();
  }

  function pintarTiempos(posOverride) {
    var p = S.porId[S.actualId];
    var dur = (isFinite(audio.duration) && audio.duration > 0) ? audio.duration : (p ? p.duracion_segundos : 0);
    var cur = typeof posOverride === "number"
      ? posOverride
      : ((S.pendingSeek !== null && (!isFinite(audio.duration) || audio.readyState < 1))
        ? S.pendingSeek
        : (Number(audio.currentTime) || 0));
    if (dur > 0 && cur > dur) cur = dur;
    var ta = el(".rv-ta"), tt = el(".rv-tt"), tr = el(".rv-tr"), sk = el(".rv-seek");
    if (ta) ta.textContent = fmtHms(cur);
    if (tt) tt.textContent = fmtHms(dur);
    if (tr) tr.textContent = dur > 0 ? ("-" + fmtHms(Math.max(0, dur - cur))) : "—";
    if (sk && !S.buscandoSeek) {
      sk.max = String(dur > 0 ? dur : 100);
      sk.value = String(cur);
    }
    var miniT = document.querySelector("#radio-mini .rm-t");
    if (miniT && p) miniT.textContent = fmtHms(cur) + " / " + p.duracion;

    if (p && p.capitulos && p.capitulos.length) {
      var idx = capituloEnSegundo(p, cur);
      if (idx !== S.capActivoIdx) {
        S.capActivoIdx = idx;
        var cap = p.capitulos[idx];
        var capEl = el(".rv-now-cap");
        if (capEl) {
          if (cap) {
            capEl.textContent = "cap. " + (idx + 1) + "/" + p.capitulos.length + " · " + cap.inicio_hms + " " + cap.titulo;
            capEl.classList.remove("oculta");
          } else {
            capEl.classList.add("oculta");
          }
        }
        var btns = S.contenedor ? S.contenedor.querySelectorAll(".rv-cap-btn") : [];
        for (var i = 0; i < btns.length; i++) btns[i].classList.toggle("activo", i === idx);
        actualizarMediaSession();
      }
    } else {
      var ce = el(".rv-now-cap");
      if (ce) ce.classList.add("oculta");
    }
  }

  function pintarDeck() {
    var p = S.porId[S.actualId];
    if (!p || !S.contenedor) return;
    var img = el(".rv-art");
    if (img) { img.src = urlAbs(p.caratula_url); img.alt = p.titulo; }
    var bEm = el(".rv-art-badge");
    if (bEm) bEm.textContent = p.emisora + (p.frecuencia ? (" · " + p.frecuencia) : "");
    var kk = el(".rv-kicker");
    if (kk) kk.textContent = (p.fecha_original || p.anio || "") + " · " + p.ciudad + " · #" + p.indice;
    var tit = el(".rv-tit");
    if (tit) tit.textContent = p.titulo;
    var dj = el(".rv-dj");
    if (dj) dj.textContent = p.locutor + (p.formato_radial ? (" · " + p.formato_radial) : "");

    var ticks = el(".rv-ticks");
    if (ticks) {
      ticks.innerHTML = "";
      var dur = p.duracion_segundos || 1;
      (p.capitulos || []).forEach(function (c) {
        var sp = document.createElement("span");
        sp.className = "rv-tick";
        sp.style.left = Math.min(100, Math.max(0, (c.inicio_s / dur) * 100)).toFixed(2) + "%";
        ticks.appendChild(sp);
      });
    }

    var capsEl = el(".rv-caps");
    var capsTit = el(".rv-caps-tit");
    var capsN = el(".rv-caps-n");
    S.capActivoIdx = -1;
    if (capsEl) {
      capsEl.innerHTML = "";
      if (p.capitulos && p.capitulos.length) {
        if (capsTit) capsTit.textContent = "capítulos";
        if (capsN) capsN.textContent = p.capitulos.length + " saltos";
        p.capitulos.forEach(function (c, idx) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "rv-cap-btn";
          b.setAttribute("data-cap-s", String(c.inicio_s));
          b.innerHTML = '<span class="rv-cap-t">' + esc(c.inicio_hms) + '</span><span class="rv-cap-nom">' + esc(c.titulo) + "</span>";
          capsEl.appendChild(b);
        });
      } else if (p.temas_detectados && p.temas_detectados.length) {
        if (capsTit) capsTit.textContent = "temas indexados";
        if (capsN) capsN.textContent = p.temas_detectados.length + " refs";
        var w = document.createElement("div");
        w.className = "rv-temas";
        p.temas_detectados.forEach(function (t) {
          var s = document.createElement("span");
          s.className = "rv-tema";
          s.textContent = (t.inicio_hms ? (t.inicio_hms + " ") : "") + t.titulo;
          w.appendChild(s);
        });
        capsEl.appendChild(w);
      } else {
        if (capsTit) capsTit.textContent = "capítulos";
        if (capsN) capsN.textContent = "emisión corrida";
        capsEl.innerHTML = '<div class="rv-vacio-cap">Grabación continua sin cortes de capítulo.</div>';
      }
    }

    var ext = el(".rv-abrir-app");
    if (ext) ext.href = (S.base || RADIO_HTTPS) + "/";

    pintarControlesDeck();
    pintarTiempos();
    actualizarMediaSession();
  }

  function pintarLista() {
    var cont = el(".rv-lista");
    if (!cont) return;
    var lista = ordenarYFiltrar();
    var cnt = el(".rv-cuenta");
    if (cnt) cnt.textContent = lista.length + " de " + S.programas.length + " programas";
    var hayF = !!(S.emisora || S.locutor || S.solo60s || S.soloCaps || S.consulta || S.filtroEstado !== "todos");
    var limp = el(".rv-limpiar");
    if (limp) limp.classList.toggle("oculta", !hayF);

    if (!lista.length) {
      cont.innerHTML = '<div class="rv-vacio">Ningún programa coincide con estos filtros.</div>';
      return;
    }

    var frag = document.createDocumentFragment();
    var ultG = null;
    lista.forEach(function (p) {
      var g = grupoDePrograma(p);
      if (g && g !== ultG) {
        ultG = g;
        var gh = document.createElement("div");
        gh.className = "rv-grupo";
        gh.textContent = g;
        frag.appendChild(gh);
      }
      var st = progEstado(p.id);
      var escFlag = !!st.escuchado;
      var pos = Number(st.posicion_s) || 0;
      var pct = escFlag ? 100 : (Number(st.progreso_pct) || (p.duracion_segundos > 0 ? Math.min(100, (pos / p.duracion_segundos) * 100) : 0));
      var curso = !escFlag && pos >= 5;

      var row = document.createElement("div");
      row.className = "rv-card" + (p.id === S.actualId ? " activo" : "") + (escFlag ? " escuchado" : "");
      row.setAttribute("data-pid", p.id);

      var estHtml = escFlag
        ? '<span class="rv-ok">✓ escuchado</span>'
        : (curso ? ('<span class="rv-curso">▶ ' + fmtHms(pos) + " / " + esc(p.duracion) + "</span>") : ("<span>" + esc(p.duracion) + "</span>"));
      var capTag = p.total_capitulos > 0 ? ('<span class="rv-cappill">' + p.total_capitulos + " cap.</span>") : "";
      row.innerHTML =
        '<img class="rv-thumb" loading="lazy" alt="" src="' + esc(urlAbs(p.caratula_url)) + '">' +
        '<div class="rv-cbody">' +
          '<div class="rv-ctop"><span class="rv-em">' + esc(p.emisora) + '</span><span class="rv-fec">' + esc(p.fecha_original || p.anio) + "</span>" + capTag + "</div>" +
          '<div class="rv-ctit">' + esc(p.locutor) + " · " + esc(p.ciudad) + "</div>" +
          '<div class="rv-cmeta">' + estHtml + "<span>#" + p.indice + "</span></div>" +
          (pct > 0 ? ('<div class="rv-mini-p"><i style="width:' + pct.toFixed(1) + '%"></i></div>') : "") +
        "</div>" +
        '<button type="button" class="rv-chk' + (escFlag ? " on" : "") + '" data-marcar="' + esc(p.id) + '" title="' + (escFlag ? "Marcar pendiente" : "Marcar escuchado") + '">✓</button>';
      frag.appendChild(row);
    });
    cont.innerHTML = "";
    cont.appendChild(frag);
  }

  function pintarBannerRemoto() {
    var b = el(".rv-banner");
    if (!b) return;
    var rem = S.remotoPendiente;
    if (!rem || !S.porId[rem.id]) {
      b.classList.add("oculta");
      b.innerHTML = "";
      return;
    }
    var p = S.porId[rem.id];
    b.classList.remove("oculta");
    b.innerHTML =
      '<span>Otro dispositivo: ' + esc(p.emisora + " · " + p.locutor) + " (" + fmtHms(rem.posicion_s) + ')</span>' +
      '<button type="button" class="rv-traer">sincronizar</button>';
  }

  function poblarSelectores() {
    var selC = el(".rv-sel-crit");
    if (selC) selC.value = S.criterio;
    var selE = el(".rv-sel-em");
    if (selE) {
      var hE = '<option value="">Todas las emisoras (' + S.emisoras.length + ")</option>";
      S.emisoras.forEach(function (e) { hE += '<option value="' + esc(e.emisora) + '">' + esc(e.emisora) + " (" + e.programas + ")</option>"; });
      selE.innerHTML = hE;
      selE.value = S.emisora;
    }
    var selL = el(".rv-sel-loc");
    if (selL) {
      var hL = '<option value="">Todos los locutores (' + S.locutores.length + ")</option>";
      S.locutores.forEach(function (l) { hL += '<option value="' + esc(l.locutor) + '">' + esc(l.locutor) + " (" + l.programas + ")</option>"; });
      selL.innerHTML = hL;
      selL.value = S.locutor;
    }
    var t60 = el(".rv-tog-60"), tc = el(".rv-tog-cap");
    if (t60) t60.classList.toggle("on", S.solo60s);
    if (tc) tc.classList.toggle("on", S.soloCaps);
    if (S.contenedor) {
      S.contenedor.querySelectorAll(".rv-fchip[data-est]").forEach(function (b) {
        b.classList.toggle("on", b.getAttribute("data-est") === S.filtroEstado);
      });
    }
  }

  function enviarProgreso(evento, extra) {
    if (!S.base || !S.actualId || !S.porId[S.actualId]) return Promise.resolve();
    var p = S.porId[S.actualId];
    var pos = (extra && typeof extra.posicion_s === "number") ? extra.posicion_s : (Number(audio.currentTime) || 0);
    if (S.pendingSeek !== null && (!isFinite(audio.duration) || audio.readyState < 1)) pos = S.pendingSeek;
    var payload = {
      id: S.actualId,
      posicion_s: Math.max(0, Math.round(pos * 100) / 100),
      reproduciendo: !!(extra && typeof extra.reproduciendo === "boolean" ? extra.reproduciendo : (!audio.paused && !audio.ended)),
      completado: !!(extra && extra.completado),
      dispositivo: DEV,
      evento: evento || "progreso"
    };
    S.ultimoSyncTs = Date.now();
    if (extra && extra.beacon && navigator.sendBeacon) {
      try { navigator.sendBeacon(S.base + "/api/progreso", new Blob([JSON.stringify(payload)], { type: "application/json" })); } catch (e) {}
      return Promise.resolve();
    }
    return fetch(S.base + "/api/progreso", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store"
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || !j.ok) return;
        S.estado.revision = Math.max(S.estado.revision || 0, j.revision || 0);
        S.estado.actual = j.actual;
        S.estado.programas[p.id] = j.programa;
        if (j.stats) S.estado.stats = j.stats;
        pintarStats();
        pintarControlesDeck();
        if (evento !== "progreso") pintarLista();
        setEstadoSync((etiquetaVia(S.via) || "sync") + " #" + S.estado.revision, "ok");
      })
      .catch(function () { setEstadoSync("sin conexión", "err"); });
  }

  function guardarPreferencias() {
    if (!S.base) return Promise.resolve();
    return fetch(S.base + "/api/preferencias", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        criterio: S.criterio,
        emisora: S.emisora,
        locutor: S.locutor,
        solo_pendientes: S.filtroEstado === "pendientes",
        solo_fines_60: S.solo60s,
        solo_capitulos: S.soloCaps,
        continuo: S.continuo,
        velocidad: S.velocidad,
        dispositivo: DEV
      }),
      cache: "no-store"
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && j.ok) S.estado.revision = Math.max(S.estado.revision || 0, j.revision || 0); })
      .catch(function () {});
  }

  function marcarEscuchado(pid, escuchado, resetPos) {
    if (!S.base) return Promise.resolve();
    return fetch(S.base + "/api/marcar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: pid, escuchado: !!escuchado, reset_posicion: !!resetPos, dispositivo: DEV }),
      cache: "no-store"
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || !j.ok) return;
        S.estado.revision = Math.max(S.estado.revision || 0, j.revision || 0);
        S.estado.programas[pid] = j.programa;
        if (j.stats) S.estado.stats = j.stats;
        pintarStats();
        pintarControlesDeck();
        pintarLista();
      }).catch(function () {});
  }

  function aplicarSeekPendiente() {
    if (S.pendingSeek === null) return;
    var dur = audio.duration;
    if (isFinite(dur) && dur > 0) {
      var target = Math.max(0, Math.min(dur - 0.5, S.pendingSeek));
      try { if (Math.abs((audio.currentTime || 0) - target) > 0.75) audio.currentTime = target; } catch (e) {}
      S.pendingSeek = null;
      pintarTiempos(target);
      actualizarPositionState();
    }
  }

  function cargarPrograma(pid, opts) {
    opts = opts || {};
    var p = S.porId[pid];
    if (!p) return;
    var cambio = S.actualId !== pid;
    S.actualId = pid;
    S.remotoPendiente = null;
    pintarBannerRemoto();

    var st = progEstado(pid);
    var posIni = typeof opts.posicion === "number" ? opts.posicion : (st.escuchado ? 0 : (Number(st.posicion_s) || 0));
    if (p.duracion_segundos > 0 && posIni >= p.duracion_segundos - 8) posIni = 0;

    var yaNotifico = false;
    if (cambio || !audio.getAttribute("src") || audio.getAttribute("data-pid") !== pid) {
      S.pendingSeek = posIni > 0 ? posIni : null;
      audio.setAttribute("data-pid", pid);
      audio.src = urlAbs(p.audio_url);
      audio.playbackRate = S.velocidad;
      audio.load();
    } else if (typeof opts.posicion === "number") {
      irASegundo(posIni, opts.evento || "seek", false, opts.notificar !== false);
      yaNotifico = true;
    }
    pintarDeck();
    pintarLista();
    pintarTiempos(posIni);
    if (opts.autoplay) reproducir();
    else if (opts.notificar !== false && !yaNotifico) enviarProgreso(opts.evento || "cambio", { posicion_s: posIni, reproduciendo: false });
  }

  function reproducir() {
    if (!S.actualId) {
      var l = ordenarYFiltrar();
      if (!l.length) return;
      cargarPrograma(l[0].id, { autoplay: true });
      return;
    }
    audio.playbackRate = S.velocidad;
    var pr = audio.play();
    if (pr && typeof pr.then === "function") {
      pr.then(function () { aplicarSeekPendiente(); pintarControlesDeck(); enviarProgreso("play"); })
        .catch(function () { pintarControlesDeck(); });
    } else {
      aplicarSeekPendiente();
      pintarControlesDeck();
      enviarProgreso("play");
    }
  }

  function pausar() {
    audio.pause();
    pintarControlesDeck();
    enviarProgreso("pause", { reproduciendo: false });
  }

  function irASegundo(seg, evento, autoPlay, notificar) {
    if (!S.actualId) return;
    var p = S.porId[S.actualId];
    var dur = (isFinite(audio.duration) && audio.duration > 0) ? audio.duration : (p ? p.duracion_segundos : 0);
    var dst = Math.max(0, dur > 0 ? Math.min(dur, Number(seg) || 0) : Math.max(0, Number(seg) || 0));
    if (audio.readyState >= 1) {
      S.pendingSeek = null;
      try { audio.currentTime = dst; } catch (e) { S.pendingSeek = dst; }
    } else {
      S.pendingSeek = dst;
    }
    pintarTiempos(dst);
    actualizarPositionState();
    if (autoPlay) reproducir();
    if (notificar !== false) enviarProgreso(evento || "seek", { posicion_s: dst });
  }

  function siguienteEnLista(dir) {
    var lista = ordenarYFiltrar();
    if (!lista.length) lista = S.programas.slice();
    if (!lista.length) return null;
    var idx = -1;
    for (var i = 0; i < lista.length; i++) if (lista[i].id === S.actualId) { idx = i; break; }
    var nextIdx = idx < 0 ? 0 : (idx + dir + lista.length) % lista.length;
    return lista[nextIdx] || null;
  }

  function saltarSegundos(delta) {
    var base = (S.pendingSeek !== null && audio.readyState < 1) ? S.pendingSeek : (Number(audio.currentTime) || 0);
    irASegundo(base + delta, "seek", false);
  }

  function saltarPrograma(dir, autoplay) {
    var sig = siguienteEnLista(dir);
    if (!sig) return;
    cargarPrograma(sig.id, { autoplay: !!autoplay, evento: "cambio" });
  }

  function aplicarEstadoRemoto(estado, inicial) {
    if (!estado) return;
    var revAntes = S.estado.revision || 0;
    S.estado = estado;
    pintarStats();

    var prefs = estado.preferencias || {};
    if (inicial) {
      S.criterio = prefs.criterio || "cronologico_60s";
      S.emisora = prefs.emisora || "";
      S.locutor = prefs.locutor || "";
      S.solo60s = !!prefs.solo_fines_60;
      S.soloCaps = !!prefs.solo_capitulos;
      S.continuo = prefs.continuo !== false;
      S.velocidad = Number(prefs.velocidad) || 1.0;
      if (prefs.solo_pendientes) S.filtroEstado = "pendientes";
      poblarSelectores();
    }

    var act = estado.actual;
    if (inicial) {
      if (act && S.porId[act.id]) cargarPrograma(act.id, { posicion: act.posicion_s, autoplay: false, notificar: false });
      else {
        var cola = ordenarYFiltrar();
        if (cola.length) cargarPrograma(cola[0].id, { autoplay: false, notificar: false });
      }
      return;
    }

    if ((estado.revision || 0) > revAntes && act && act.dispositivo && act.dispositivo !== DEV) {
      var playingAqui = !audio.paused && !audio.ended;
      if (!playingAqui) cargarPrograma(act.id, { posicion: act.posicion_s, autoplay: false, notificar: false });
      else if (act.id !== S.actualId || Math.abs((audio.currentTime || 0) - act.posicion_s) > 12) {
        S.remotoPendiente = act;
        pintarBannerRemoto();
      }
    }
    pintarControlesDeck();
    pintarLista();
  }

  function refrescar() {
    if (!S.base) return Promise.resolve();
    return fetch(S.base + "/api/estado", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (j && j.ok && j.estado) {
          aplicarEstadoRemoto(j.estado, false);
          setEstadoSync((etiquetaVia(S.via) || "sync") + " #" + (S.estado.revision || 0), "ok");
        }
      }).catch(function () {});
  }

  function arrancarLongPoll() {
    if (S.lpActivo || !S.base) return;
    S.lpActivo = true;
    function vuelta() {
      if (!S.lpActivo || document.hidden || (!S.enVista && audio.paused)) { S.lpActivo = false; return; }
      var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
      S.lpAbort = ctl;
      fetch(S.base + "/api/novedades?desde=" + (S.estado.revision || 0) + "&espera=20", {
        cache: "no-store",
        signal: ctl ? ctl.signal : undefined
      })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (j && j.ok && j.cambio && j.estado) {
            aplicarEstadoRemoto(j.estado, false);
            setEstadoSync((etiquetaVia(S.via) || "sync") + " #" + (j.revision || 0), "ok");
          }
          if (S.lpActivo && !document.hidden) setTimeout(vuelta, 250);
        })
        .catch(function () { if (S.lpActivo && !document.hidden) setTimeout(vuelta, 3000); });
    }
    vuelta();
  }

  function pararLongPoll() {
    S.lpActivo = false;
    if (S.lpAbort) { try { S.lpAbort.abort(); } catch (e) {} S.lpAbort = null; }
  }

  function montarDOM(cont) {
    S.contenedor = cont;
    if (S.montado) return;
    S.montado = true;
    cont.innerHTML =
      '<div class="rv-wrap">' +
        '<div class="rv-deck">' +
          '<div class="rv-bar-top">' +
            '<span class="rv-sync">conectando...</span>' +
            '<a class="rv-abrir-app" href="' + RADIO_HTTPS + '/" target="_blank" rel="noopener">app celu ↗</a>' +
          '</div>' +
          '<div class="rv-banner oculta"></div>' +
          '<div class="rv-art-box"><img class="rv-art" alt="Carátula"><span class="rv-art-badge">—</span></div>' +
          '<div class="rv-kicker">—</div>' +
          '<div class="rv-tit">Radio California &rsquo;60s</div>' +
          '<div class="rv-dj">—</div>' +
          '<div class="rv-now-cap oculta"></div>' +
          '<div class="rv-scrub">' +
            '<div class="rv-scrub-tr"><input class="rv-seek" type="range" min="0" max="100" step="0.5" value="0" aria-label="Posición"><div class="rv-ticks"></div></div>' +
            '<div class="rv-tiempos"><span class="rv-ta">0:00</span><span class="rv-tr">—</span><span class="rv-tt">0:00</span></div>' +
          '</div>' +
          '<div class="rv-ctls">' +
            '<button type="button" class="rv-btn rv-prev" title="Programa anterior" aria-label="Programa anterior">⏮</button>' +
            '<button type="button" class="rv-btn rv-rew" title="Retroceder 15s">-15s</button>' +
            '<button type="button" class="rv-btn rv-play" title="Reproducir o pausar" aria-label="Reproducir">▶</button>' +
            '<button type="button" class="rv-btn rv-fwd" title="Adelantar 30s">+30s</button>' +
            '<button type="button" class="rv-btn rv-next" title="Siguiente programa" aria-label="Siguiente programa">⏭</button>' +
          '</div>' +
          '<div class="rv-opts">' +
            '<button type="button" class="rv-chip rv-cont on">continuo: on</button>' +
            '<button type="button" class="rv-chip rv-vel">1×</button>' +
            '<button type="button" class="rv-chip rv-marcar">marcar escuchado</button>' +
            '<button type="button" class="rv-chip rv-cero">↺ 0:00</button>' +
          '</div>' +
          '<div class="rv-caps-box">' +
            '<div class="rv-caps-head"><span class="rv-caps-tit">capítulos</span><span class="rv-caps-n"></span></div>' +
            '<div class="rv-caps"></div>' +
          '</div>' +
        '</div>' +
        '<div class="rv-lib">' +
          '<div class="rv-stats">' +
            '<div class="rv-stats-row"><span class="rv-stats-txt">0 / 92 escuchados</span><span class="rv-stats-horas">0:00 / 88:32:03</span></div>' +
            '<div class="rv-barra"><div class="rv-barra-fill" style="width:0%"></div></div>' +
          '</div>' +
          '<div class="rv-filtros">' +
            '<div class="rv-frow">' +
              '<select class="rv-sel rv-sel-crit" aria-label="Ordenar por">' +
                '<option value="cronologico_60s">Cronológico &rsquo;60 (1966–69 primero)</option>' +
                '<option value="cronologico_total">Cronológico total (1965–73)</option>' +
                '<option value="pendientes">Pendientes y en curso primero</option>' +
                '<option value="emisora">Por emisora</option>' +
                '<option value="locutor">Por locutor</option>' +
                '<option value="playlist">Original (#1–#92)</option>' +
              '</select>' +
            '</div>' +
            '<div class="rv-frow rv-f2">' +
              '<select class="rv-sel rv-sel-em" aria-label="Emisora"><option value="">Todas las emisoras</option></select>' +
              '<select class="rv-sel rv-sel-loc" aria-label="Locutor"><option value="">Todos los locutores</option></select>' +
            '</div>' +
            '<div class="rv-chips">' +
              '<button type="button" class="rv-fchip on" data-est="todos">todos</button>' +
              '<button type="button" class="rv-fchip" data-est="pendientes">pendientes</button>' +
              '<button type="button" class="rv-fchip" data-est="en_curso">en curso</button>' +
              '<button type="button" class="rv-fchip" data-est="escuchados">escuchados</button>' +
              '<button type="button" class="rv-fchip rv-tog-60">solo &rsquo;66–&rsquo;69</button>' +
              '<button type="button" class="rv-fchip rv-tog-cap">con capítulos</button>' +
            '</div>' +
            '<input class="rv-q" type="search" placeholder="buscar emisora, locutor, año, canción o capítulo..." autocomplete="off" spellcheck="false">' +
            '<div class="rv-linfo"><span class="rv-cuenta">92 programas</span><button type="button" class="rv-limpiar oculta">limpiar filtros</button></div>' +
          '</div>' +
          '<div class="rv-lista"></div>' +
        '</div>' +
      '</div>';

    // Delegación limpia de eventos
    cont.addEventListener("click", function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest(".rv-play")) { if (audio.paused || audio.ended) reproducir(); else pausar(); return; }
      if (t.closest(".rv-prev")) { saltarPrograma(-1, !audio.paused); return; }
      if (t.closest(".rv-next")) { saltarPrograma(1, !audio.paused); return; }
      if (t.closest(".rv-rew")) { saltarSegundos(-15); return; }
      if (t.closest(".rv-fwd")) { saltarSegundos(30); return; }
      if (t.closest(".rv-cero")) { irASegundo(0, "seek", false); return; }
      if (t.closest(".rv-cont")) { S.continuo = !S.continuo; pintarControlesDeck(); guardarPreferencias(); return; }
      if (t.closest(".rv-vel")) {
        S.velocidad = VELOCIDADES[(VELOCIDADES.indexOf(S.velocidad) + 1) % VELOCIDADES.length];
        audio.playbackRate = S.velocidad;
        pintarControlesDeck(); actualizarPositionState(); guardarPreferencias();
        return;
      }
      if (t.closest(".rv-marcar")) {
        if (S.actualId) { var st = progEstado(S.actualId); marcarEscuchado(S.actualId, !st.escuchado, !!st.escuchado); }
        return;
      }
      if (t.closest(".rv-traer")) {
        var r0 = S.remotoPendiente; S.remotoPendiente = null; pintarBannerRemoto();
        if (r0) cargarPrograma(r0.id, { posicion: r0.posicion_s, autoplay: !audio.paused, notificar: false });
        return;
      }
      var capBtn = t.closest(".rv-cap-btn");
      if (capBtn) {
        var s = Number(capBtn.getAttribute("data-cap-s"));
        if (!isNaN(s)) irASegundo(s, "capitulo", true);
        return;
      }
      var estBtn = t.closest(".rv-fchip[data-est]");
      if (estBtn) {
        S.filtroEstado = estBtn.getAttribute("data-est") || "todos";
        poblarSelectores(); pintarLista(); guardarPreferencias();
        return;
      }
      if (t.closest(".rv-tog-60")) { S.solo60s = !S.solo60s; poblarSelectores(); pintarLista(); guardarPreferencias(); return; }
      if (t.closest(".rv-tog-cap")) { S.soloCaps = !S.soloCaps; poblarSelectores(); pintarLista(); guardarPreferencias(); return; }
      if (t.closest(".rv-limpiar")) {
        S.emisora = ""; S.locutor = ""; S.solo60s = false; S.soloCaps = false; S.filtroEstado = "todos"; S.consulta = "";
        var qEl = el(".rv-q"); if (qEl) qEl.value = "";
        poblarSelectores(); pintarLista(); guardarPreferencias();
        return;
      }
      var chk = t.closest("[data-marcar]");
      if (chk) {
        var pm = chk.getAttribute("data-marcar"), stm = progEstado(pm);
        marcarEscuchado(pm, !stm.escuchado, !!stm.escuchado);
        return;
      }
      var card = t.closest(".rv-card[data-pid]");
      if (card) {
        var pid = card.getAttribute("data-pid");
        if (pid === S.actualId) { if (audio.paused) reproducir(); else pausar(); }
        else cargarPrograma(pid, { autoplay: true, evento: "cambio" });
      }
    });

    cont.addEventListener("change", function (ev) {
      var t = ev.target;
      if (!t) return;
      if (t.classList.contains("rv-sel-crit")) { S.criterio = t.value; pintarLista(); guardarPreferencias(); }
      else if (t.classList.contains("rv-sel-em")) { S.emisora = t.value; pintarLista(); guardarPreferencias(); }
      else if (t.classList.contains("rv-sel-loc")) { S.locutor = t.value; pintarLista(); guardarPreferencias(); }
      else if (t.classList.contains("rv-seek")) { S.buscandoSeek = false; irASegundo(Number(t.value), "seek", false); }
    });

    cont.addEventListener("input", function (ev) {
      var t = ev.target;
      if (!t) return;
      if (t.classList.contains("rv-q")) { S.consulta = t.value; pintarLista(); }
      else if (t.classList.contains("rv-seek")) { S.buscandoSeek = true; pintarTiempos(Number(t.value)); }
    });

    var mini = document.getElementById("radio-mini");
    if (mini && !mini._enlazado) {
      mini._enlazado = true;
      mini.addEventListener("click", function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest("[data-rm]") : null;
        if (!b) return;
        var acc = b.getAttribute("data-rm");
        if (acc === "toggle") { if (audio.paused) reproducir(); else pausar(); }
        else if (acc === "abrir" && window.__agente && window.__agente.vistaPoner) { window.__agente.vistaPoner("radio"); }
        else if (acc === "cerrar") { pausar(); pintarMini(); }
      });
    }
  }

  function enlazarAudioGlobal() {
    registrarMediaSessionHandlers();
    audio.addEventListener("loadedmetadata", function () {
      aplicarSeekPendiente();
      audio.playbackRate = S.velocidad;
      pintarTiempos();
      actualizarPositionState();
    });
    audio.addEventListener("canplay", aplicarSeekPendiente);
    audio.addEventListener("play", function () { aplicarSeekPendiente(); pintarControlesDeck(); actualizarMediaSession(); });
    audio.addEventListener("playing", function () { aplicarSeekPendiente(); pintarControlesDeck(); actualizarPositionState(); });
    audio.addEventListener("pause", function () { pintarControlesDeck(); actualizarPositionState(); });
    audio.addEventListener("timeupdate", function () {
      pintarTiempos();
      if (!audio.paused && Date.now() - S.ultimoSyncTs >= SYNC_CADA_MS) {
        enviarProgreso("progreso");
        actualizarPositionState();
      }
    });
    audio.addEventListener("seeked", function () { pintarTiempos(); actualizarPositionState(); });
    audio.addEventListener("ended", function () {
      var p = S.porId[S.actualId];
      var dur = (p && p.duracion_segundos) || audio.duration || 0;
      var sigAntes = siguienteEnLista(1);
      var idActual = S.actualId;
      enviarProgreso("fin", { posicion_s: dur, reproduciendo: false, completado: true }).then(function () {
        if (S.continuo) {
          if (sigAntes && sigAntes.id !== idActual) cargarPrograma(sigAntes.id, { autoplay: true, evento: "cambio" });
          else saltarPrograma(1, true);
        } else {
          pintarControlesDeck();
        }
      });
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        pararLongPoll();
        if (S.actualId) enviarProgreso("progreso", { beacon: true });
      } else if (S.cargado && (S.enVista || !audio.paused)) {
        refrescar().then(arrancarLongPoll);
      }
    });
    window.addEventListener("focus", function () {
      if (S.cargado && !document.hidden && !S.lpActivo && (S.enVista || !audio.paused)) {
        refrescar().then(arrancarLongPoll);
      }
    });
    window.addEventListener("pagehide", function () {
      if (S.actualId) enviarProgreso("progreso", { beacon: true });
    });
  }

  function cargarCatalogo() {
    if (S.cargando) return Promise.resolve();
    S.cargando = true;
    setEstadoSync("conectando...", "");
    return descubrirBase()
      .then(function () {
        return fetch(S.base + "/api/catalogo", { cache: "no-store" }).then(function (r) {
          if (!r.ok) throw new Error("http " + r.status);
          return r.json();
        });
      })
      .then(function (cat) {
        S.cargando = false;
        S.cargado = true;
        S.programas = cat.programas || [];
        S.porId = {};
        S.programas.forEach(function (p) { S.porId[p.id] = p; });
        S.emisoras = cat.emisoras || [];
        S.locutores = cat.locutores || [];
        aplicarEstadoRemoto(cat.estado || {}, true);
        setEstadoSync((etiquetaVia(S.via) || "sync") + " #" + (S.estado.revision || 0), "ok");
        arrancarLongPoll();
      })
      .catch(function () {
        S.cargando = false;
        setEstadoSync("radio no disponible", "err");
        var l = el(".rv-lista");
        if (l) l.innerHTML = '<div class="rv-vacio">No se pudo conectar al servidor de radio (LAN :8820 ni HTTPS).</div>';
      });
  }

  enlazarAudioGlobal();

  window.FlosRadio = {
    abrir: function (cont) {
      S.enVista = true;
      if (cont) montarDOM(cont);
      pintarMini();
      if (!S.cargado) {
        return cargarCatalogo();
      }
      return refrescar().then(function () {
        pintarDeck();
        pintarLista();
        arrancarLongPoll();
      });
    },
    alSalirVista: function () {
      S.enVista = false;
      if (audio.paused) pararLongPoll();
      pintarMini();
    },
    setBase: function (u) { S.overrideBase = String(u || ""); S.base = ""; S.cargado = false; },
    refrescar: refrescar,
    estado: function () { return S; }
  };

  function restaurarSiActiva() {
    if (document.body && document.body.classList.contains("v-radio") && !document.body.classList.contains("sinlogin")) {
      var elR = document.getElementById("radiovista");
      if (elR) window.FlosRadio.abrir(elR);
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", restaurarSiActiva);
  } else {
    setTimeout(restaurarSiActiva, 0);
  }
})();
