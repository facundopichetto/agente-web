/* Intervención humana integrada en el chat de FLOS (sin VNC).
 *
 * Detecta solicitudes activas de `web_interacciones` vinculadas a la pestaña abierta
 * (ej. `personal`), muestra una tarjeta compacta con vista previa en vivo directo sobre
 * el chat y abre el navegador interactivo embebido (`pantalla.html?embed=1`) con un toque,
 * compartiendo automáticamente token y endpoint sin copiar cookies ni abrir VNC.
 */
(function () {
  "use strict";

  var STYLE_ID = "flos-iv-style";
  var BAR_ID = "flos-iv-bar";
  var MODAL_ID = "flos-iv-modal";

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = [
      "#" + BAR_ID + "{display:none;flex-direction:column;gap:6px;padding:7px 10px;background:#0d1520;border-bottom:1px solid #1f3a5f;font-size:12px;line-height:1.35;flex:0 0 auto;z-index:12}",
      "#" + BAR_ID + ".show{display:flex}",
      ".flos-iv-head{display:flex;align-items:center;gap:8px;justify-content:space-between}",
      ".flos-iv-title{font-weight:600;color:#79c0ff;display:inline-flex;align-items:center;gap:6px}",
      ".flos-iv-dot{width:8px;height:8px;border-radius:50%;background:#38bdf8;box-shadow:0 0 8px #38bdf8}",
      ".flos-iv-cards{display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto}",
      "#" + BAR_ID + ".min .flos-iv-cards{display:none}",
      ".flos-iv-card{display:flex;align-items:center;gap:9px;padding:7px 9px;background:#111b27;border:1px solid #264061;border-radius:8px;flex-wrap:wrap}",
      ".flos-iv-thumb{width:92px;height:62px;object-fit:cover;border-radius:5px;border:1px solid #2d486b;background:#070b10;cursor:pointer;flex:0 0 auto}",
      ".flos-iv-body{flex:1 1 180px;min-width:0;color:#d6e4f0}",
      ".flos-iv-svc{font-weight:600;color:#f0f6fc;font-size:12.5px}",
      ".flos-iv-meta{font-size:11px;color:#8ba3ba;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}",
      ".flos-iv-det{font-size:11.5px;color:#b8cde0;margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
      ".flos-iv-actions{display:flex;gap:6px;align-items:center;flex-wrap:wrap}",
      ".flos-iv-btn{appearance:none;border:1px solid #304c6d;background:#162436;color:#e6edf3;border-radius:7px;padding:5px 10px;font-size:12px;cursor:pointer;white-space:nowrap}",
      ".flos-iv-btn:hover{border-color:#58a6ff;color:#fff}",
      ".flos-iv-btn.primary{background:#1f6feb;border-color:#388bfd;color:#fff;font-weight:600}",
      ".flos-iv-btn.ok{background:#238636;border-color:#2ea043;color:#fff;font-weight:600}",
      ".flos-iv-done{padding:6px 10px;border-radius:7px;background:#102a18;border:1px solid #2ea043;color:#7ee787;font-size:12px}",
      "#" + MODAL_ID + "{position:fixed;inset:0;z-index:9999;background:rgba(4,7,11,0.88);display:none;flex-direction:column;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px) 0}",
      "#" + MODAL_ID + ".open{display:flex}",
      "#" + MODAL_ID + " iframe{flex:1 1 auto;width:100%;height:100%;border:0;background:#090c10}"
    ].join("");
    document.head.appendChild(st);
  }

  function normTab(t) {
    if (window.FlosEstado && typeof window.FlosEstado.normTema === "function") {
      return window.FlosEstado.normTema(t);
    }
    var s = String(t || "").trim().toLowerCase().replace(/~/g, "#");
    if (s === "tools") return "flos";
    if (s.indexOf("tools#") === 0) return "flos" + s.slice(5);
    if (s === "flos/sos" || s === "flos-sos" || s === "tools/sos") return "direct";
    return s;
  }

  function esc(s) {
    if (window.FlosUtils && typeof window.FlosUtils.esc === "function") return window.FlosUtils.esc(s);
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function getToken() {
    try { return localStorage.getItem("agente_token") || ""; } catch (e) { return ""; }
  }

  function getBase() {
    var ag = window.__agente;
    if (ag && typeof ag.lanBase === "function") {
      var b = ag.lanBase();
      if (b) return String(b).replace(/\/+$/, "");
    }
    if (window.location.hostname.indexOf("github.io") < 0 && /^https?:/i.test(window.location.origin)) {
      return window.location.origin.replace(/\/+$/, "");
    }
    try {
      var eps = JSON.parse(localStorage.getItem("agente_lan") || "[]") || [];
      for (var i = 0; i < eps.length; i++) {
        var u = eps[i] && eps[i].url;
        if (!u) continue;
        if (window.location.protocol === "https:" && /^http:/i.test(u)) continue;
        return String(u).replace(/\/+$/, "");
      }
    } catch (e) {}
    return "https://138-201-172-113.sslip.io";
  }

  function getActiveTab() {
    var ag = window.__agente;
    if (ag && typeof ag.temaActivo === "function") {
      return normTab(ag.temaActivo());
    }
    return "flos";
  }

  function ensureBar() {
    var bar = document.getElementById(BAR_ID);
    if (bar) return bar;
    var panelChat = document.getElementById("panel-chat");
    var env = document.getElementById("envoltorio");
    if (!panelChat || !env) return null;
    bar = document.createElement("div");
    bar.id = BAR_ID;
    panelChat.insertBefore(bar, env);
    return bar;
  }

  function ensureModal() {
    var m = document.getElementById(MODAL_ID);
    if (m) return m;
    m = document.createElement("div");
    m.id = MODAL_ID;
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.setAttribute("aria-label", "Verificación interactiva FLOS");
    document.body.appendChild(m);
    return m;
  }

  var minimized = false;
  var lastSols = [];
  var lastBannerDone = "";
  var lastRenderSig = "";
  var doneHideTimer = null;
  var thumbUrl = "";
  var thumbTs = 0;
  var pollTimer = null;
  var activeFrame = null;
  var lastPollTs = 0;

  function openViewer(solicitudId, targetId) {
    var modal = ensureModal();
    var base = getBase();
    var qs = ["embed=1"];
    if (solicitudId) qs.push("solicitud=" + encodeURIComponent(solicitudId));
    if (targetId) qs.push("tid=" + encodeURIComponent(targetId));
    if (base) qs.push("base=" + encodeURIComponent(base));
    var src = "pantalla.html?" + qs.join("&");

    modal.innerHTML = "";
    var ifr = document.createElement("iframe");
    ifr.src = src;
    ifr.allow = "clipboard-read; clipboard-write";
    ifr.addEventListener("load", function () {
      try {
        var targetOrigin = (window.location.origin && window.location.origin !== "null") ? window.location.origin : "*";
        ifr.contentWindow.postMessage({
          type: "flos-pantalla-config",
          token: getToken(),
          base: base
        }, targetOrigin);
      } catch (e) {}
    });
    modal.appendChild(ifr);
    modal.classList.add("open");
    activeFrame = ifr;
  }

  function closeViewer() {
    var modal = document.getElementById(MODAL_ID);
    if (!modal) return;
    modal.classList.remove("open");
    modal.innerHTML = "";
    activeFrame = null;
  }

  function refreshThumb() {
    var base = getBase();
    var tok = getToken();
    if (!base || !tok || (Date.now() - thumbTs) < 5500) return;
    thumbTs = Date.now();
    fetch(base + "/pantalla/frame?q=45&s=0.45&t=" + Date.now(), {
      headers: { "Authorization": "Bearer " + tok },
      cache: "no-store"
    })
      .then(function (r) { return r.ok ? r.blob() : null; })
      .then(function (blob) {
        if (!blob) return;
        var next = URL.createObjectURL(blob);
        if (thumbUrl) {
          try { URL.revokeObjectURL(thumbUrl); } catch (e) {}
        }
        thumbUrl = next;
        var imgs = document.querySelectorAll("#" + BAR_ID + " .flos-iv-thumb");
        for (var i = 0; i < imgs.length; i++) {
          imgs[i].src = thumbUrl;
        }
      })
      .catch(function () {});
  }

  function renderBar() {
    var bar = ensureBar();
    if (!bar) return;
    var tab = getActiveTab();
    var matching = lastSols.filter(function (s) {
      var pt = normTab(s.pestana_chat || "");
      return pt === tab || (pt && tab.indexOf(pt + "#") === 0);
    });

    if (!matching.length && !lastBannerDone) {
      if (lastRenderSig === "empty") return;
      lastRenderSig = "empty";
      bar.classList.remove("show");
      bar.innerHTML = "";
      return;
    }

    var sig = tab + "|" + (minimized ? "1" : "0") + "|" + lastBannerDone + "|" + matching.map(function (s) {
      var mins = Math.max(0, Math.round((s.ttl_restante_s || 0) / 60));
      return [s.solicitud_id, s.target_id || "", s.servicio || "", mins, s.detalle || s.url || ""].join(":");
    }).join(",");
    if (sig === lastRenderSig) {
      if (matching.length && !minimized) refreshThumb();
      return;
    }
    lastRenderSig = sig;

    bar.classList.add("show");
    bar.classList.toggle("min", minimized);

    var html = "";
    if (lastBannerDone) {
      html += '<div class="flos-iv-done">' + esc(lastBannerDone) + "</div>";
    }
    if (matching.length) {
      html += '<div class="flos-iv-head">';
      html += '<span class="flos-iv-title"><span class="flos-iv-dot"></span>Verificación humana pendiente (' + matching.length + ')</span>';
      html += '<button class="flos-iv-btn" type="button" data-iv-toggle="1">' + (minimized ? "Mostrar" : "Ocultar") + "</button>";
      html += "</div>";
      html += '<div class="flos-iv-cards">';
      matching.forEach(function (s) {
        var mins = Math.max(0, Math.round((s.ttl_restante_s || 0) / 60));
        var hTxt = mins >= 60 ? (Math.floor(mins / 60) + "h " + (mins % 60) + "m") : (mins + " min");
        html += '<div class="flos-iv-card">';
        html += '<img class="flos-iv-thumb" alt="Vista previa" data-iv-open="' + esc(s.solicitud_id) + '" data-iv-tid="' + esc(s.target_id || "") + '"' + (thumbUrl ? ' src="' + esc(thumbUrl) + '"' : "") + ">";
        html += '<div class="flos-iv-body">';
        html += '<div><span class="flos-iv-svc">' + esc(s.servicio || "web") + '</span> <span class="flos-iv-meta">· ' + esc(s.solicitud_id) + " · queda " + esc(hTxt) + "</span></div>";
        html += '<div class="flos-iv-det">' + esc(s.detalle || s.url || "Verificación humana requerida") + "</div>";
        html += "</div>";
        html += '<div class="flos-iv-actions">';
        html += '<button class="flos-iv-btn primary" type="button" data-iv-open="' + esc(s.solicitud_id) + '" data-iv-tid="' + esc(s.target_id || "") + '">Resolver verificación aquí</button>';
        html += "</div>";
        html += "</div>";
      });
      html += "</div>";
    }
    bar.innerHTML = html;
    if (matching.length && !minimized) refreshThumb();
  }

  function showDoneBanner(msg) {
    lastBannerDone = msg;
    renderBar();
    if (doneHideTimer) clearTimeout(doneHideTimer);
    doneHideTimer = setTimeout(function () {
      lastBannerDone = "";
      renderBar();
    }, 9000);
  }

  function pollEstado() {
    if (document.hidden) return;
    var tok = getToken();
    var base = getBase();
    if (!tok || !base) return;
    lastPollTs = Date.now();
    // Sin `pestana=` trae todas las solicitudes pendientes en background: cambiar de pestaña solo filtra `lastSols` en 0 ms y 0 red.
    fetch(base + "/pantalla/estado?verificar=1", {
      headers: { "Authorization": "Bearer " + tok },
      cache: "no-store"
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || !j.ok) return;
        if (Array.isArray(j.recien_resueltas) && j.recien_resueltas.length) {
          var r0 = j.recien_resueltas[0];
          var txt = "✓ Verificación completada en " + (r0.servicio || "web");
          if (r0.sesion_guardada) txt += " · sesión guardada";
          if (r0.tarea_reanudada) txt += " · tarea reanudada automáticamente";
          showDoneBanner(txt);
        }
        lastSols = Array.isArray(j.solicitudes) ? j.solicitudes : [];
        renderBar();
      })
      .catch(function () {});
  }

  function bindEvents() {
    document.addEventListener("click", function (ev) {
      var bar = document.getElementById(BAR_ID);
      if (bar && bar.contains(ev.target)) {
        var tog = ev.target.closest("[data-iv-toggle]");
        if (tog) {
          minimized = !minimized;
          renderBar();
          return;
        }
        var opn = ev.target.closest("[data-iv-open]");
        if (opn) {
          openViewer(opn.getAttribute("data-iv-open") || "", opn.getAttribute("data-iv-tid") || "");
          return;
        }
      }

      // Interceptar enlaces `pantalla.html` dentro del historial del chat para abrirlos embebidos sin salir del board
      var a = ev.target && ev.target.closest ? ev.target.closest("#lista a[href]") : null;
      if (a) {
        var href = String(a.getAttribute("href") || "");
        if (/pantalla\.html(?:\?|$)/i.test(href)) {
          ev.preventDefault();
          try {
            var u = new URL(href, window.location.href);
            openViewer(u.searchParams.get("solicitud") || "", u.searchParams.get("tid") || "");
          } catch (e) {
            openViewer("", "");
          }
        }
      }
    });

    window.addEventListener("message", function (ev) {
      var d = ev && ev.data;
      if (!d || typeof d !== "object") return;
      if (d.type === "flos-pantalla-cerrar") {
        closeViewer();
        pollEstado();
      } else if (d.type === "flos-intervencion-resuelta") {
        var det = d.detalle || {};
        var txt = "✓ Verificación completada en " + (det.servicio || "web");
        if (det.sesion_guardada) txt += " · sesión guardada";
        if (det.tarea_reanudada) txt += " · tarea reanudada automáticamente";
        showDoneBanner(txt);
        pollEstado();
        setTimeout(closeViewer, 1400);
      }
    });

    window.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && activeFrame) {
        closeViewer();
      }
    });

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) pollEstado();
    });
  }

  function init() {
    injectStyles();
    bindEvents();
    var ag = window.__agente;
    if (ag && typeof ag.suscribirStream === "function") {
      ag.suscribirStream(function (evento) {
        if (evento === "tab") {
          renderBar();
        } else if (evento === "lan") {
          renderBar();
          if (Date.now() - lastPollTs > 2000) setTimeout(pollEstado, 0);
        }
      });
    }
    setTimeout(pollEstado, 600);
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(pollEstado, 6500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
