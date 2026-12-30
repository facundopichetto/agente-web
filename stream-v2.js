(function () {
  "use strict";

  function esc(s) {
    if (window.FlosUtils && typeof window.FlosUtils.esc === "function") return window.FlosUtils.esc(s);
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normTab(tab) {
    if (window.FlosEstado && typeof window.FlosEstado.normTema === "function") {
      return window.FlosEstado.normTema(tab);
    }
    var t = String(tab || "").trim().toLowerCase().replace(/~/g, "#");
    var m = /^(.+?)(#\d+)$/.exec(t);
    var b = m ? m[1] : t;
    var suf = m ? m[2] : "";
    if (b === "direct" || b === "flos/sos" || b === "flos-sos" || b === "tools/sos" || b === "tools-sos") {
      return "direct" + suf;
    }
    if (b === "tools") return "flos" + suf;
    return t;
  }

  function esDirectTab(tab) {
    var n = normTab(tab);
    return n === "direct" || n.indexOf("direct#") === 0;
  }

  function fmtDur(sec) {
    if (sec == null || isNaN(sec)) return "";
    var n = Math.max(0, Number(sec));
    if (n < 1) return (n * 1000).toFixed(0) + "ms";
    if (n < 60) return n.toFixed(1) + "s";
    var m = Math.floor(n / 60);
    var s = Math.floor(n % 60);
    return m + "m " + (s < 10 ? "0" : "") + s + "s";
  }

  function humanizeTool(ev) {
    if (!ev) return { tag: "paso", text: "" };
    var rawName = String(ev.tool_name || "tool").trim();
    var nl = rawName.toLowerCase();
    var lbl = String(ev.label || "").trim();
    var sum = String(ev.summary || "").trim();
    if (sum) {
      sum = sum.replace(/\/home\/agente\/\.claudio\/tools\/agente\//g, "")
               .replace(/\/home\/agente\//g, "~/");
    }
    var tag = rawName;
    if (nl === "run_command" || nl === "bash" || nl === "shell" || nl === "execute_command" || nl === "terminal") {
      tag = "cmd";
    } else if (nl === "read_file" || nl === "view_file" || nl === "read") {
      tag = "leer";
    } else if (nl === "edit_file" || nl === "write_file" || nl === "write_to_file" || nl === "replace_file_content" || nl === "multi_replace_file_content" || nl === "edit" || nl === "write") {
      tag = "editar";
    } else if (nl === "grep_search" || nl === "grep" || nl === "search" || nl === "ripgrep") {
      tag = "buscar";
    } else if (nl === "find_by_name" || nl === "glob" || nl === "list_dir") {
      tag = "listar";
    } else if (nl === "search_web" || nl === "web_search") {
      tag = "web";
    }
    var text = lbl || sum || rawName;
    if (text.length > 92) text = text.slice(0, 91) + "…";
    return { tag: tag, text: text };
  }

  function fmtTok(n) {
    var v = Number(n || 0);
    if (!v || isNaN(v)) return "0";
    if (v >= 1000000) return (v / 1000000).toFixed(1) + "M";
    if (v >= 1000) return (v / 1000).toFixed(1) + "k";
    return String(Math.round(v));
  }

  function fmtUsage(u) {
    if (!u || typeof u !== "object") return "";
    var parts = [];
    if (u.input_tokens) parts.push(fmtTok(u.input_tokens) + " in");
    if (u.output_tokens) parts.push(fmtTok(u.output_tokens) + " out");
    if (u.thinking_tokens) parts.push(fmtTok(u.thinking_tokens) + " thinking");
    return parts.join(" | ");
  }

  function isInternalTool(ev) {
    if (!ev) return false;
    var name = String(ev.tool_name || "").toLowerCase();
    var sum = String(ev.summary || "");
    var path = ev.parameters && (ev.parameters.Path || ev.parameters.file_path || ev.parameters.path || "");
    if ((name === "read_file" || name === "view_file" || name === "read") &&
        (/agy-prompt-chat-/i.test(sum) || /agy-prompt-chat-/i.test(String(path)))) {
      return true;
    }
    return false;
  }

  function cleanInlineProse(raw) {
    // Strip raw protocol lines (OPCION A: [escupir]..., ORDEN:..., » ...) so they don't flash and vanish
    var lines = String(raw || "").replace(/\r\n/g, "\n").split("\n");
    var kept = [];
    for (var i = 0; i < lines.length; i++) {
      var trimmed = lines[i].trim();
      if (/^OPCION\s+[A-Z]\s*:/i.test(trimmed)) continue;
      if (/^ORDEN\s*:/i.test(trimmed)) continue;
      if (/^»\s/.test(trimmed)) continue;
      kept.push(lines[i]);
    }
    return kept.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  function shortFileLabel(label, ruta) {
    var limpia = String(ruta || "").split("#")[0].split("?")[0].replace(/\/+$/, "");
    var partes = limpia.split("/");
    var corto = partes[partes.length - 1] || String(ruta || "").trim();
    var etq = String(label || "").trim().replace(/^`+|`+$/g, "")
      .replace(/(?:#L\d+(?:-L?\d+)?|:\d+(?:-\d+)?)$/i, "").trim();
    if (etq.length >= 2 && etq.indexOf("/") < 0 && etq.toLowerCase().indexOf("file:") < 0 && !/\s/.test(etq)) {
      return etq;
    }
    return corto || etq;
  }

  function renderInlineMd(line) {
    var out = esc(line);
    var slots = [];
    function stash(html) {
      var idx = slots.length;
      slots.push(html);
      return "\u0000SV2S" + idx + "\u0000";
    }
    // 1. Proteger código inline primero para no linkificar ni formatear lo que va entre backticks
    out = out.replace(/`([^`]+)`/g, function (_, code) {
      return stash("<code>" + code + "</code>");
    });
    // 1b. Links markdown a archivos locales [nombre](file:///...) -> chip de código limpio igual que web/index.html
    out = out.replace(/\[([^\]]+)\]\((file:\/\/[^\s)]+)\)/gi, function (_, label, url) {
      var corto = shortFileLabel(label, url);
      return corto ? stash("<code>" + corto + "</code>") : _;
    });
    // 1c. Links markdown a archivos truncados sin cerrar [nombre](file:///... -> chip limpio con la etiqueta
    out = out.replace(/\[([^\]\n]+)\]\(\s*file:\/\/[^\s)]*(?=\s|$)/gi, function (_, label) {
      var corto = shortFileLabel(label, "");
      return corto ? stash("<code>" + corto + "</code>") : _;
    });
    out = out.replace(/\bfile:\/\/[^\s<>"')]+/gi, function (url) {
      var corto = shortFileLabel("", url);
      return corto ? stash("<code>" + corto + "</code>") : url;
    });
    // 2. Links markdown [texto](https://...) con validación estricta de protocolo http(s)
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, function (_, label, url) {
      var lbl = label
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/\*([^*]+)\*/g, "<em>$1</em>");
      return stash('<a class="sv2-link" href="' + url + '" target="_blank" rel="noopener">' + lbl + "</a>");
    });
    // 3. URLs sueltas https://... (recortando puntuación final suelta)
    out = out.replace(/(https?:\/\/[^\s<>"']+)/g, function (m) {
      var url = m;
      var trail = "";
      while (url.length > 10 && /[.,;:!?)]$/.test(url)) {
        if (url.charAt(url.length - 1) === ")" && (url.match(/\(/g) || []).length >= (url.match(/\)/g) || []).length) {
          break;
        }
        trail = url.charAt(url.length - 1) + trail;
        url = url.slice(0, -1);
      }
      return stash('<a class="sv2-link" href="' + url + '" target="_blank" rel="noopener">' + url + "</a>") + trail;
    });
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    out = out.replace(/\u0000SV2S(\d+)\u0000/g, function (_, idx) {
      return slots[Number(idx)] || "";
    });
    return out;
  }

  function renderMd(raw, streaming) {
    var text = String(raw || "").replace(/\r\n/g, "\n");
    var segments = text.split(/```/);
    var html = [];
    for (var i = 0; i < segments.length; i++) {
      if (i % 2 === 1) {
        var block = segments[i];
        var nl = block.indexOf("\n");
        var code = nl >= 0 ? block.slice(nl + 1) : block;
        html.push("<pre><code>" + esc(code) + "</code></pre>");
      } else {
        var lines = segments[i].split("\n");
        var inList = false;
        var para = [];
        var flushPara = function () {
          if (para.length) {
            html.push("<p>" + para.join("<br>") + "</p>");
            para = [];
          }
        };
        var flushList = function () {
          if (inList) {
            html.push("</ul>");
            inList = false;
          }
        };
        for (var j = 0; j < lines.length; j++) {
          var l = lines[j];
          var trimmed = l.trim();
          if (!trimmed) {
            flushPara();
            flushList();
            continue;
          }
          var mh = /^(#{1,3})\s+(.+)$/.exec(trimmed);
          if (mh) {
            flushPara();
            flushList();
            var lvl = mh[1].length;
            html.push("<h" + lvl + ">" + renderInlineMd(mh[2]) + "</h" + lvl + ">");
            continue;
          }
          var ml = /^[-*]\s+(.+)$/.exec(trimmed);
          if (ml) {
            flushPara();
            if (!inList) {
              html.push("<ul>");
              inList = true;
            }
            html.push("<li>" + renderInlineMd(ml[1]) + "</li>");
            continue;
          }
          flushList();
          para.push(renderInlineMd(l));
        }
        flushPara();
        flushList();
      }
    }
    var joined = html.join("");
    if (streaming) {
      joined += '<span class="sv2-caret"></span>';
    }
    return joined;
  }

  function fmtParams(params) {
    if (!params || typeof params !== "object") return "";
    var keys = Object.keys(params);
    if (!keys.length) return "";
    if (params.CommandLine || params.command) {
      return String(params.CommandLine || params.command);
    }
    try {
      return JSON.stringify(params, null, 2);
    } catch (e) {
      return String(params);
    }
  }

  function StreamRenderer(container, opts) {
    this.container = container;
    this.opts = opts || {};
    this.inline = !!this.opts.inline;
    this.tab = this.opts.tab ? normTab(this.opts.tab) : "";
    this.onScrollNeeded = typeof this.opts.onScrollNeeded === "function" ? this.opts.onScrollNeeded : null;
    this.onTurnDone = typeof this.opts.onTurnDone === "function" ? this.opts.onTurnDone : null;
    this.turns = {};
    this.currentTurnKey = null;
    this.turnOrder = [];
    this.proseBlocks = [];
    this.hasVisibleContent = false;
    this._batching = false;
    this._connState = "";
    this._connWarnTimer = null;
    this._timer = setInterval(this._tick.bind(this), 250);
  }

  StreamRenderer.prototype.destroy = function () {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
    if (this._connWarnTimer) {
      clearTimeout(this._connWarnTimer);
      this._connWarnTimer = null;
    }
    this._connState = "";
  };

  StreamRenderer.prototype.clear = function () {
    if (this._connWarnTimer) {
      clearTimeout(this._connWarnTimer);
      this._connWarnTimer = null;
    }
    this._connState = "";
    this.turns = {};
    this.currentTurnKey = null;
    this.turnOrder = [];
    this.proseBlocks = [];
    this.hasVisibleContent = false;
    if (this.container) this.container.innerHTML = "";
  };

  StreamRenderer.prototype.getVisibleText = function () {
    var parts = [];
    var seen = {};
    function add(s) {
      var t = String(s || "").trim();
      if (!t || seen[t]) return;
      seen[t] = true;
      parts.push(t);
    }
    for (var i = 0; i < this.proseBlocks.length; i++) add(this.proseBlocks[i]);
    for (var j = 0; j < this.turnOrder.length; j++) {
      var tr = this.turns[this.turnOrder[j]];
      if (tr && tr.activeText && tr.activeText.raw) {
        add(this.inline ? cleanInlineProse(tr.activeText.raw) : tr.activeText.raw);
      }
    }
    return parts.join("\n\n").trim();
  };

  StreamRenderer.prototype._tick = function () {
    var now = Date.now() / 1000;
    for (var i = 0; i < this.turnOrder.length; i++) {
      var t = this.turns[this.turnOrder[i]];
      if (t && t.running && t.elapsedEl) {
        var dt = Math.max(0, now - t.tStart);
        t.elapsedEl.textContent = dt < 60 ? (dt.toFixed(1) + "s") : fmtDur(dt);
      }
    }
  };

  StreamRenderer.prototype._setPhase = function (t, text) {
    if (!t || !t.phaseEl) return;
    var s = String(text || "").replace(/^»\s*/, "").trim();
    if (s.length > 72) s = s.slice(0, 71) + "…";
    t.phaseEl.textContent = s;
  };

  StreamRenderer.prototype.setConnectionState = function (state) {
    var self = this;
    var t = this.currentTurnKey ? this.turns[this.currentTurnKey] : null;
    if (state === "reconnecting") {
      this._connState = "reconnecting";
      if (!t || !t.connEl || !t.running) return;
      // Si ya se muestra "reconectando…", dejarlo estable sin titilar; si es corte nuevo, esperar 1.5s
      // para no mostrar avisos por micro-cortes o rotaciones normales del SSE.
      if (t.connEl.textContent) return;
      if (this._connWarnTimer) return;
      this._connWarnTimer = setTimeout(function () {
        self._connWarnTimer = null;
        if (self._connState !== "reconnecting") return;
        var cur = self.currentTurnKey ? self.turns[self.currentTurnKey] : null;
        if (!cur || !cur.connEl || !cur.running) return;
        cur.connEl.textContent = "reconectando…";
        cur.connEl.className = "sv2-conn sv2-conn-warn";
      }, 1500);
      return;
    }
    // Un intento "connecting" mientras ya estamos reconectando NO borra "reconectando…" (evita titileo).
    if (state === "connecting" && this._connState === "reconnecting") {
      return;
    }
    this._connState = state || "";
    if (this._connWarnTimer) {
      clearTimeout(this._connWarnTimer);
      this._connWarnTimer = null;
    }
    if (!t || !t.connEl) return;
    t.connEl.textContent = "";
    t.connEl.className = "sv2-conn";
  };

  StreamRenderer.prototype._foldOldTools = function (t) {
    if (!this.inline || !t || !t.toolOrder) return;
    var MAX_VISIBLE_DONE = 4;
    var doneCards = [];
    for (var i = 0; i < t.toolOrder.length; i++) {
      var c = t.tools[t.toolOrder[i]];
      if (c && c.done && !c.folded) doneCards.push(c);
    }
    if (doneCards.length <= MAX_VISIBLE_DONE) return;
    if (!t.historyDet) {
      var det = document.createElement("details");
      det.className = "sv2-history";
      var sum = document.createElement("summary");
      sum.className = "sv2-history-sum";
      var chev = document.createElement("span");
      chev.className = "sv2-chev";
      chev.textContent = "▸";
      var lbl = document.createElement("span");
      lbl.className = "sv2-history-lbl";
      sum.appendChild(chev);
      sum.appendChild(lbl);
      var body = document.createElement("div");
      body.className = "sv2-history-body";
      det.appendChild(sum);
      det.appendChild(body);
      t.stepsEl.insertBefore(det, t.stepsEl.firstChild);
      t.historyDet = det;
      t.historyLbl = lbl;
      t.historyBody = body;
      t.historyCount = 0;
      t.historyDur = 0;
    }
    var toFold = doneCards.length - MAX_VISIBLE_DONE;
    for (var j = 0; j < toFold; j++) {
      var card = doneCards[j];
      card.folded = true;
      t.historyBody.appendChild(card.details);
      t.historyCount++;
      if (card.durVal && !isNaN(card.durVal)) t.historyDur += Number(card.durVal);
    }
    var durTxt = t.historyDur > 0.05 ? (" · " + fmtDur(t.historyDur)) : "";
    t.historyLbl.textContent = t.historyCount + (t.historyCount === 1 ? " paso anterior" : " pasos anteriores") + durTxt;
  };

  StreamRenderer.prototype._getOrCreateTurn = function (ev) {
    // In inline mode, reuse the single active turn container so chained passes / fallbacks NEVER wipe & flash!
    if (this.inline && this.currentTurnKey && this.turns[this.currentTurnKey]) {
      return this.turns[this.currentTurnKey];
    }
    var tid = ev && ev.turno_id != null ? String(ev.turno_id) : (this.currentTurnKey || "live");
    if (!this.inline && ev && ev.type === "turn_start" && this.turns[tid]) {
      tid = tid + "-" + (ev.seq || Date.now());
    }
    var t = this.turns[tid];
    if (!t) {
      var root = document.createElement("div");
      root.className = "sv2-turn sv2-running";
      root.dataset.turno = tid;

      var head = document.createElement("div");
      head.className = "sv2-turn-head";

      var dot = document.createElement("span");
      dot.className = "sv2-dot";
      var phaseEl = document.createElement("span");
      phaseEl.className = "sv2-phase";
      var usageEl = document.createElement("span");
      usageEl.className = "sv2-usage";
      var modelEl = document.createElement("span");
      modelEl.className = "sv2-model";
      modelEl.textContent = (ev && ev.model) ? String(ev.model) : "";
      var elapsedEl = document.createElement("span");
      elapsedEl.className = "sv2-elapsed";
      elapsedEl.textContent = "0.0s";
      var connEl = document.createElement("span");
      connEl.className = "sv2-conn";

      head.appendChild(dot);
      head.appendChild(phaseEl);
      head.appendChild(usageEl);
      head.appendChild(modelEl);
      head.appendChild(elapsedEl);
      head.appendChild(connEl);
      root.appendChild(head);

      if (!this.inline && ev && ev.prompt_preview) {
        var promptEl = document.createElement("div");
        promptEl.className = "sv2-prompt-preview";
        promptEl.textContent = ev.prompt_preview;
        root.appendChild(promptEl);
      }

      var stepsEl = document.createElement("div");
      stepsEl.className = "sv2-steps";
      root.appendChild(stepsEl);

      this.container.appendChild(root);

      var nowSec = Date.now() / 1000;
      var evSec = (ev && ev.ts) ? Number(ev.ts) : nowSec;
      // Avoid bogus negative/future durations from clock skew between server and browser
      var startSec = (evSec > nowSec || (nowSec - evSec) > 3600) ? nowSec : evSec;
      elapsedEl.textContent = fmtDur(Math.max(0, nowSec - startSec));

      t = {
        key: tid,
        root: root,
        phaseEl: phaseEl,
        modelEl: modelEl,
        elapsedEl: elapsedEl,
        usageEl: usageEl,
        connEl: connEl,
        stepsEl: stepsEl,
        running: true,
        tStart: startSec,
        tools: {},
        toolOrder: [],
        historyDet: null,
        historyLbl: null,
        historyBody: null,
        historyCount: 0,
        historyDur: 0,
        activeThink: null,
        activeText: null,
        checklistEl: null,
        lastTurnId: null,
        usageAcc: { input_tokens: 0, output_tokens: 0, thinking_tokens: 0 },
        usageSteps: {}
      };
      this.turns[tid] = t;
      this.turnOrder.push(tid);
      this.currentTurnKey = tid;
    }
    return t;
  };

  StreamRenderer.prototype._closeThinking = function (t) {
    if (t.activeThink) {
      var th = t.activeThink;
      th.done = true;
      var dur = fmtDur(Math.max(0, (Date.now() / 1000) - th.tStart));
      th.labelEl.textContent = dur ? ("Pensamiento · " + dur) : "Pensamiento";
      if (!th.userToggled) th.details.open = false;
      t.activeThink = null;
    }
  };

  StreamRenderer.prototype._finishText = function (t) {
    if (t.activeText) {
      t.activeText.streaming = false;
      var txt = this.inline ? cleanInlineProse(t.activeText.raw) : t.activeText.raw;
      if (txt) {
        t.activeText.el.innerHTML = renderMd(txt, false);
        if (!this.proseBlocks.length || this.proseBlocks[this.proseBlocks.length - 1] !== txt) {
          this.proseBlocks.push(txt);
        }
      } else {
        t.activeText.el.remove();
      }
      t.activeText = null;
    }
  };

  StreamRenderer.prototype._applyUsage = function (t, u, stepIndex, isFinal) {
    if (!u || typeof u !== "object") return;
    if (isFinal && !this.inline) {
      t.usageAcc = {
        input_tokens: Math.max(t.usageAcc.input_tokens, Number(u.input_tokens || 0) || 0),
        output_tokens: Math.max(t.usageAcc.output_tokens, Number(u.output_tokens || 0) || 0),
        thinking_tokens: Math.max(t.usageAcc.thinking_tokens, Number(u.thinking_tokens || 0) || 0)
      };
    } else {
      var sk = stepIndex != null ? String(stepIndex) : ("s:" + Object.keys(t.usageSteps).length);
      var prev = t.usageSteps[sk] || { input_tokens: 0, output_tokens: 0, thinking_tokens: 0 };
      var cur = {
        input_tokens: Math.max(prev.input_tokens, Number(u.input_tokens || 0) || 0),
        output_tokens: Math.max(prev.output_tokens, Number(u.output_tokens || 0) || 0),
        thinking_tokens: Math.max(prev.thinking_tokens, Number(u.thinking_tokens || 0) || 0)
      };
      t.usageAcc.input_tokens += Math.max(0, cur.input_tokens - prev.input_tokens);
      t.usageAcc.output_tokens += Math.max(0, cur.output_tokens - prev.output_tokens);
      t.usageAcc.thinking_tokens += Math.max(0, cur.thinking_tokens - prev.thinking_tokens);
      t.usageSteps[sk] = cur;
    }
    var txt = fmtUsage(t.usageAcc);
    if (txt) t.usageEl.textContent = txt;
  };

  StreamRenderer.prototype._renderChecklist = function (t, steps) {
    if (!Array.isArray(steps) || !steps.length) return;
    this.hasVisibleContent = true;
    if (!t.checklistEl) {
      t.checklistEl = document.createElement("div");
      t.checklistEl.className = "sv2-checklist";
      t.root.appendChild(t.checklistEl);
    }
    var doneN = 0;
    var activeTitle = "";
    for (var i = 0; i < steps.length; i++) {
      var st = String((steps[i] && steps[i].status) || "pending").toLowerCase();
      if (st === "done") doneN++;
      if (st === "in_progress" && !activeTitle) activeTitle = String(steps[i].title || "");
    }
    var allDone = doneN === steps.length;
    var iconHtml = allDone ? '<span class="sv2-icon-ok">✓</span>' : '<span class="sv2-spinner"></span>';
    var headHtml = '<div class="sv2-check-head">' + iconHtml +
      '<span class="sv2-check-count">' + doneN + "/" + steps.length + " steps</span>" +
      (activeTitle ? ('<span class="sv2-check-cur">· ' + esc(activeTitle) + "</span>") : "") +
      "</div>";

    var marks = { done: "✓", in_progress: "●", pending: "○", failed: "✕", skipped: "–" };
    var itemsHtml = ['<div class="sv2-check-list">'];
    for (var j = 0; j < steps.length; j++) {
      var s = steps[j] || {};
      var status = String(s.status || "pending").toLowerCase();
      var mk = marks[status] || "○";
      itemsHtml.push(
        '<div class="sv2-check-item st-' + esc(status) + '"><span class="sv2-check-mark">' + mk +
        '</span><span>' + esc(s.title || "") + "</span></div>"
      );
    }
    itemsHtml.push("</div>");
    t.checklistEl.innerHTML = headHtml + itemsHtml.join("");
  };

  StreamRenderer.prototype.ensureSeedTurn = function (info) {
    info = info || {};
    var nowSec = Date.now() / 1000;
    var refSec = Number(info.tStart || info.ref || 0);
    var startSec = (refSec > 0 && refSec <= nowSec && (nowSec - refSec) <= 3600) ? refSec : nowSec;
    var t = this.currentTurnKey ? this.turns[this.currentTurnKey] : null;
    if (!t) {
      t = this._getOrCreateTurn({
        turno_id: info.vueloId || "seed",
        model: info.model || "",
        ts: startSec
      });
      t.seeded = true;
    } else if (t.seeded && info.model && !t.modelEl.textContent) {
      t.modelEl.textContent = String(info.model);
    }
    var phaseTxt = String(info.phase || "").replace(/^»\s*/, "").trim();
    if (!this.hasVisibleContent && t.seeded) {
      this._setPhase(t, phaseTxt || "conectando…");
    }
    return t;
  };

  StreamRenderer.prototype.applyBatch = function (events) {
    if (!Array.isArray(events) || !events.length) return this.hasVisibleContent;
    this._batching = true;
    try {
      for (var i = 0; i < events.length; i++) {
        this.handleEvent(events[i]);
      }
    } finally {
      this._batching = false;
    }
    if (this.onScrollNeeded) {
      this.onScrollNeeded();
    }
    return this.hasVisibleContent;
  };

  StreamRenderer.prototype.handleEvent = function (ev) {
    if (!ev || typeof ev !== "object") return false;
    var type = ev.type;
    if (!type || type === "hello") return false;
    if (this.tab && ev.pestana && normTab(ev.pestana) !== this.tab) return this.hasVisibleContent;

    if ((type === "tool_start" || type === "tool_done") && isInternalTool(ev)) {
      return false;
    }

    var t = this._getOrCreateTurn(ev);
    if (ev.ts) {
      var nowSecS = Date.now() / 1000;
      var evSecS = Number(ev.ts);
      if (evSecS > 0 && evSecS <= nowSecS && (nowSecS - evSecS) <= 3600) {
        if (t.seeded || !t.tStart || evSecS < t.tStart) {
          t.tStart = t.tStart ? Math.min(t.tStart, evSecS) : evSecS;
          if (t.elapsedEl) t.elapsedEl.textContent = fmtDur(Math.max(0, nowSecS - t.tStart));
        }
      }
    }

    if (type === "turn_start") {
      t.seeded = false;
      t.turnDoneAt = 0;
      t.esperandoComandante = false;
      var newTid = ev.turno_id != null ? String(ev.turno_id) : "";
      var esHandoff = !!(this.inline && t.lastTurnId && newTid && newTid !== t.lastTurnId);
      if (newTid) t.lastTurnId = newTid;
      if (ev.model) {
        t.modelEl.textContent = ev.effort ? (ev.model + " (" + ev.effort + ")") : ev.model;
      }
      t.running = true;
      t.root.className = "sv2-turn sv2-running";
      if (ev.phase) {
        this._setPhase(t, ev.phase);
      } else if (esHandoff || ev.comandante) {
        this._setPhase(t, ev.comandante ? "consultando al comandante…" : "procesando…");
      } else if (!this.hasVisibleContent) {
        this._setPhase(t, "iniciando…");
      }
      this._finishText(t);
    } else if (type === "model_init") {
      t.seeded = false;
      if (ev.model) t.modelEl.textContent = ev.model;
    } else if (type === "status") {
      t.seeded = false;
      var stTxt = String(ev.text || ev.texto || "").trim();
      if (stTxt) {
        this.hasVisibleContent = true;
        this._setPhase(t, stTxt);
      }
    } else if (type === "thinking_delta") {
      t.seeded = false;
      this.hasVisibleContent = true;
      this._setPhase(t, "pensando…");
      this._finishText(t);
      if (!t.activeThink) {
        var det = document.createElement("details");
        det.className = "sv2-thinking";
        det.open = true;
        var sum = document.createElement("summary");
        var chev = document.createElement("span");
        chev.className = "sv2-chev";
        chev.textContent = "▸";
        var lbl = document.createElement("span");
        lbl.textContent = "Pensando…";
        sum.appendChild(chev);
        sum.appendChild(lbl);
        var body = document.createElement("div");
        body.className = "sv2-thinking-body";
        det.appendChild(sum);
        det.appendChild(body);
        var thObj = { details: det, labelEl: lbl, bodyEl: body, raw: "", tStart: Date.now() / 1000, userToggled: false, done: false };
        sum.addEventListener("click", function () { thObj.userToggled = true; });
        t.stepsEl.appendChild(det);
        t.activeThink = thObj;
      }
      t.activeThink.raw += String(ev.text || "");
      t.activeThink.bodyEl.textContent = t.activeThink.raw;
      t.activeThink.bodyEl.scrollTop = t.activeThink.bodyEl.scrollHeight;
      if (ev.done) this._closeThinking(t);
    } else if (type === "tool_start" || type === "tool_done") {
      t.seeded = false;
      this.hasVisibleContent = true;
      this._closeThinking(t);
      this._finishText(t);
      var key = (ev.turno_id != null ? String(ev.turno_id) + ":" : "") +
                (ev.step_index != null ? ("idx:" + ev.step_index) : ("tool:" + (ev.tool_name || "") + ":" + (ev.summary || "")));
      var card = t.tools[key];
      var hum = humanizeTool(ev);
      if (!card) {
        var dTool = document.createElement("details");
        dTool.className = "sv2-tool sv2-tool-running";
        var sTool = document.createElement("summary");
        var icon = document.createElement("span");
        icon.className = "sv2-tool-icon";
        icon.innerHTML = '<span class="sv2-spinner"></span>';
        var badge = document.createElement("span");
        badge.className = "sv2-tool-name";
        badge.textContent = this.inline ? hum.tag : (ev.tool_name || "tool");
        var summaryEl = document.createElement("span");
        summaryEl.className = "sv2-tool-summary";
        summaryEl.textContent = this.inline ? hum.text : (ev.summary ? ("(" + ev.summary + ")") : "");
        var durEl = document.createElement("span");
        durEl.className = "sv2-tool-dur";

        sTool.appendChild(icon);
        sTool.appendChild(badge);
        sTool.appendChild(summaryEl);
        sTool.appendChild(durEl);

        var bodyEl = document.createElement("div");
        bodyEl.className = "sv2-tool-body";

        dTool.appendChild(sTool);
        dTool.appendChild(bodyEl);
        t.stepsEl.appendChild(dTool);

        card = {
          details: dTool,
          icon: icon,
          badge: badge,
          summaryEl: summaryEl,
          durEl: durEl,
          bodyEl: bodyEl,
          tStart: (ev.ts ? Number(ev.ts) : Date.now() / 1000),
          parameters: null,
          output: "",
          toolName: ev.tool_name || "",
          done: false,
          folded: false,
          durVal: 0
        };
        t.tools[key] = card;
        t.toolOrder.push(key);
      }

      if (ev.tool_name) {
        card.toolName = ev.tool_name;
        card.badge.textContent = this.inline ? hum.tag : ev.tool_name;
      }
      if (ev.label || ev.summary) {
        card.summaryEl.textContent = this.inline ? hum.text : ("(" + ev.summary + ")");
      }
      if (type === "tool_start") {
        // 6956: un tool_start repetido o atrasado nunca revierte un paso ya terminado ni rebobina la fase
        if (!card.done) {
          this._setPhase(t, hum.text || hum.tag);
        }
      }

      if (type === "tool_done") {
        var isErr = ev.status === "error";
        var wasDone = !!card.done;
        card.done = true;
        card.details.className = "sv2-tool " + (isErr ? "sv2-tool-error" : "sv2-tool-done");
        card.icon.innerHTML = isErr ? '<span class="sv2-icon-err">✕</span>' : '<span class="sv2-icon-ok">●</span>';
        var durVal = ev.duration_s != null ? Number(ev.duration_s) : Math.max(0, (Date.now() / 1000) - card.tStart);
        card.durVal = durVal;
        card.durEl.textContent = fmtDur(durVal);
        if (!wasDone) this._foldOldTools(t);
      }

      if (ev.parameters && typeof ev.parameters === "object" && Object.keys(ev.parameters).length) {
        card.parameters = ev.parameters;
      }
      if (ev.output) {
        card.output = String(ev.output);
      }
      var bHtml = [];
      if (this.inline && card.toolName) {
        bHtml.push('<div class="sv2-tool-label">' + esc(card.toolName) + "</div>");
      }
      var pStr = fmtParams(card.parameters);
      if (pStr) {
        bHtml.push('<div class="sv2-tool-label">Entrada</div><pre class="sv2-tool-pre">' + esc(pStr) + "</pre>");
      }
      if (card.output) {
        bHtml.push('<div class="sv2-tool-label">Salida</div><pre class="sv2-tool-pre">' + esc(card.output) + "</pre>");
      }
      if (bHtml.length) {
        card.bodyEl.innerHTML = bHtml.join("");
      }
    } else if (type === "text_delta") {
      t.seeded = false;
      this._closeThinking(t);
      if (!t.activeText) {
        var txtEl = document.createElement("div");
        txtEl.className = "sv2-text";
        t.stepsEl.appendChild(txtEl);
        t.activeText = { el: txtEl, raw: "", streaming: true };
      }
      t.activeText.raw += String(ev.text || "");
      var rawTxt = t.activeText.raw;
      var shown = this.inline ? cleanInlineProse(rawTxt) : rawTxt;
      if (shown) {
        this.hasVisibleContent = true;
        if (this.inline && /\bOPCION\s+[A-Z]\s*:\s*\[escupir\]/i.test(rawTxt)) {
          t.esperandoComandante = true;
          this._setPhase(t, "pasando al comandante…");
        } else {
          this._setPhase(t, "escribiendo…");
        }
        t.activeText.el.innerHTML = renderMd(shown, true);
      } else if (this.inline && /\bOPCION\s+[A-Z]\s*:\s*\[escupir\]/i.test(rawTxt)) {
        t.esperandoComandante = true;
        this._setPhase(t, "pasando al comandante…");
      }
    } else if (type === "steps_update") {
      t.seeded = false;
      this._renderChecklist(t, ev.steps);
    } else if (type === "step_done") {
      if (ev.step_type === "thinking" || ev.step_type === "thought" || ev.step_type === "reasoning") {
        this._closeThinking(t);
      } else if (ev.step_type === "agent_response") {
        this._finishText(t);
      }
      if (ev.usage) {
        this._applyUsage(t, ev.usage, ev.step_index, false);
      }
    } else if (type === "turn_done") {
      this._closeThinking(t);
      this._finishText(t);
      if (!this.inline) {
        t.running = false;
        var isErrTurn = ev.status === "error";
        t.root.className = "sv2-turn " + (isErrTurn ? "sv2-error" : "sv2-done");
        var totalDur = ev.duration_s != null ? ev.duration_s : Math.max(0, (Date.now() / 1000) - t.tStart);
        t.elapsedEl.textContent = fmtDur(totalDur);
        if (ev.usage) this._applyUsage(t, ev.usage, null, true);
        if (ev.error) {
          var errBox = document.createElement("div");
          errBox.className = "sv2-err-box";
          errBox.textContent = ev.error;
          t.stepsEl.appendChild(errBox);
        }
      } else {
        if (ev.usage) {
          this._applyUsage(t, ev.usage, "done:" + (ev.turno_id || ""), false);
        }
        t.turnDoneAt = Date.now();
        this._setPhase(t, t.esperandoComandante ? "pasando al comandante…" : "guardando respuesta…");
        if (this.onTurnDone && !this._batching) {
          try {
            this.onTurnDone({ esperandoComandante: !!t.esperandoComandante, turnoId: ev.turno_id });
          } catch (e) {}
        }
      }
    }

    if (this.onScrollNeeded && !this._batching) {
      this.onScrollNeeded();
    }
    return this.hasVisibleContent;
  };

  function connectSSE(opts) {
    var base = String(opts.base || "").replace(/\/+$/, "");
    var token = String(opts.token || "");
    var rawPest = String(opts.pestana || "direct").trim();
    var isMux = rawPest === "*";
    var pestana = isMux ? "*" : normTab(rawPest);
    var desde = Number(opts.desde || 0);
    var modo = String(opts.modo || "");
    var desdeTs = Number(opts.desdeTs || 0);
    var snapshot = opts.snapshot !== false;
    var getSeqs = typeof opts.getSeqs === "function" ? opts.getSeqs : null;
    var onEvent = typeof opts.onEvent === "function" ? opts.onEvent : function () {};
    var onStatus = typeof opts.onStatus === "function" ? opts.onStatus : function () {};

    var stopped = false;
    var controller = null;
    var retryMs = 350;
    var timer = null;
    var inRetry = false;

    function dispatchBlock(rawBlock) {
      if (!rawBlock) return;
      var lines = rawBlock.split("\n");
      var evName = "message";
      var evId = null;
      var dataLines = [];
      for (var i = 0; i < lines.length; i++) {
        var l = lines[i].replace(/\r$/, "");
        if (!l || l.charAt(0) === ":") continue;
        if (l.indexOf("event:") === 0) evName = l.slice(6).trim();
        else if (l.indexOf("id:") === 0) evId = l.slice(3).trim();
        else if (l.indexOf("data:") === 0) dataLines.push(l.slice(5).replace(/^\s/, ""));
      }
      if (!dataLines.length) return;
      var payloadStr = dataLines.join("\n");
      try {
        var parsed = JSON.parse(payloadStr);
        if (!isMux) {
          if (evId && !isNaN(Number(evId))) {
            desde = Math.max(desde, Number(evId));
          } else if (parsed && parsed.seq) {
            desde = Math.max(desde, Number(parsed.seq));
          }
        }
        if (evName === "hello") {
          onStatus("connected", parsed);
          onEvent({ type: "hello", meta: parsed });
        } else if (evName === "snapshot") {
          var evList = Array.isArray(parsed && parsed.events) ? parsed.events : [];
          if (!isMux) {
            for (var si = 0; si < evList.length; si++) {
              if (evList[si] && evList[si].seq) {
                desde = Math.max(desde, Number(evList[si].seq));
              }
            }
          }
          onEvent({
            type: "snapshot",
            pestana: (parsed && parsed.pestana) ? normTab(parsed.pestana) : "",
            seq: Number((parsed && parsed.seq) || (isMux ? 0 : desde) || 0),
            meta: (parsed && parsed.meta) || null,
            events: evList
          });
        } else {
          onEvent(parsed);
        }
      } catch (e) {}
    }

    function loop() {
      if (stopped) return;
      if (!inRetry) onStatus("connecting");
      controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      var url;
      if (isMux) {
        url = base + "/chat/stream?pestana=*";
        var seqsQ = getSeqs ? String(getSeqs() || "") : "";
        if (seqsQ) url += "&seqs=" + encodeURIComponent(seqsQ);
      } else {
        url = base + "/chat/stream?pestana=" + encodeURIComponent(pestana) + "&desde=" + encodeURIComponent(String(desde));
        if (modo && desde === 0) url += "&modo=" + encodeURIComponent(modo);
        if (desdeTs > 0) url += "&desde_ts=" + encodeURIComponent(String(Math.floor(desdeTs)));
        if (snapshot) url += "&snapshot=1";
      }
      var headers = { "Accept": "text/event-stream" };
      if (token) headers["Authorization"] = "Bearer " + token;

      fetch(url, {
        headers: headers,
        cache: "no-store",
        signal: controller ? controller.signal : undefined
      }).then(function (resp) {
        if (resp.status === 404 || resp.status === 405 || resp.status === 501) {
          stopped = true;
          onStatus("unsupported", resp.status);
          return null;
        }
        if (!resp.ok || !resp.body) {
          throw new Error("HTTP " + resp.status);
        }
        inRetry = false;
        retryMs = 350;
        onStatus("connected");
        var reader = resp.body.getReader();
        var decoder = new TextDecoder("utf-8");
        var buf = "";

        function pump() {
          return reader.read().then(function (res) {
            if (stopped) return;
            if (res.done) {
              if (buf.trim()) dispatchBlock(buf);
              scheduleReconnect();
              return;
            }
            buf += decoder.decode(res.value, { stream: true });
            buf = buf.replace(/\r\n/g, "\n");
            var idx;
            while ((idx = buf.indexOf("\n\n")) >= 0) {
              var block = buf.slice(0, idx);
              buf = buf.slice(idx + 2);
              dispatchBlock(block);
            }
            return pump();
          });
        }
        return pump();
      }).catch(function (err) {
        if (stopped) return;
        inRetry = true;
        onStatus("reconnecting", err);
        scheduleReconnect();
      });
    }

    function scheduleReconnect() {
      if (stopped) return;
      if (timer) clearTimeout(timer);
      var wait = retryMs;
      retryMs = Math.min(3500, Math.round(retryMs * 1.5));
      timer = setTimeout(loop, wait);
    }

    loop();

    return {
      stop: function () {
        stopped = true;
        if (timer) clearTimeout(timer);
        if (controller) {
          try { controller.abort(); } catch (e) {}
        }
      },
      lastSeq: function () { return desde; }
    };
  }

  window.FlosStreamV2 = {
    StreamRenderer: StreamRenderer,
    connectSSE: connectSSE,
    normTab: normTab,
    esDirectTab: esDirectTab,
    fmtDur: fmtDur,
    fmtUsage: fmtUsage
  };

  // --- Flicker-free integration hook for Flos web/index.html ---
  function initBoardIntegration() {
    try {
      var panelChat = document.getElementById("panel-chat");
      var filaMotor = document.getElementById("tab-motor-fila");
      var lista = document.getElementById("lista");
      if (!panelChat || !filaMotor || !lista) return;

      var LS_KEY = "flos_stream_v2_all";
      var urlForceOff = /[?&]stream=v1\b/i.test(window.location.search || "");
      var urlForce = /[?&]stream=v2\b/i.test(window.location.search || "");

      function getToken() {
        try { return localStorage.getItem("agente_token") || ""; } catch (e) { return ""; }
      }

      function getBase() {
        try {
          var ag = window.__agente;
          if (ag && typeof ag.lanBase === "function") {
            var b = ag.lanBase();
            if (b) return String(b).replace(/\/+$/, "");
          }
          if (ag && typeof ag.lan === "function") {
            var lb = ag.lan();
            if (lb && lb.base) return String(lb.base).replace(/\/+$/, "");
          }
        } catch (e) {}
        if (/^https?:/i.test(window.location.origin) && window.location.hostname.indexOf("github.io") < 0) {
          return window.location.origin;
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
        return "";
      }

      function activeTab() {
        try {
          var ag = window.__agente;
          if (ag && typeof ag.temaActivo === "function") {
            var t = String(ag.temaActivo() || "").trim().toLowerCase();
            if (t) return t;
          }
        } catch (e) {}
        var vEl = document.getElementById("vuelo");
        if (vEl && vEl.dataset && vEl.dataset.tema) {
          return String(vEl.dataset.tema).trim().toLowerCase().replace(/~/g, "#");
        }
        return "";
      }

      function isEnabledForTab(tab) {
        var t = String(tab || "").toLowerCase();
        if (!t) return false;
        if (urlForceOff) return false;
        if (urlForce) return true;
        try {
          var v = localStorage.getItem(LS_KEY);
          return v === null ? true : (v === "1");
        } catch (e) {
          return true;
        }
      }

      function setEnabled(on) {
        try { localStorage.setItem(LS_KEY, on ? "1" : "0"); } catch (e) {}
      }

      var sessionsByTab = {};
      var clearedAtByTab = {};
      var dismissedTurnByTab = {};
      var currentSessionTab = null;
      var stopTimer = null;
      var sseUnsupported = false;
      var syncing = false;
      var muxConn = null;
      var muxBase = "";
      var muxConnected = false;
      var muxFallbackSingle = false;

      function getVueloInfo(tab) {
        try {
          var agI = window.__agente;
          if (agI && typeof agI.vueloInfo === "function") {
            return agI.vueloInfo(tab) || null;
          }
        } catch (e) {}
        return null;
      }

      function getVuelosActivosMap() {
        try {
          var agA = window.__agente;
          if (agA && typeof agA.vuelosActivos === "function") {
            var arr = agA.vuelosActivos() || [];
            var m = {};
            for (var i = 0; i < arr.length; i++) m[normTab(arr[i])] = true;
            return m;
          }
        } catch (e) {}
        return null;
      }

      function canUseLiveV2(tab) {
        var t = normTab(tab);
        if (!t || t === "auto" || sseUnsupported || !isEnabledForTab(t)) return false;
        var info = getVueloInfo(t);
        if (info && info.tieneCajas) return false;
        if (getBase() && getToken()) return true;
        // 6949 / 6956: si esta pestaña ya tiene sesión v2 (aunque aún esté hidratando o haya micro-corte LAN),
        // conservar siempre la vista nueva en vez de retroceder a la lista vieja `.hilo`/`.cuerpo`.
        return !!sessionsByTab[t];
      }

      function cancelPendingStop() {
        if (stopTimer) {
          clearTimeout(stopTimer);
          stopTimer = null;
        }
      }

      function pauseSessionConn(sess) {
        if (!sess) return;
        if (sess.conn) {
          try {
            var ls = sess.conn.lastSeq ? sess.conn.lastSeq() : 0;
            if (ls > sess.lastSeq) sess.lastSeq = ls;
            sess.conn.stop();
          } catch (e) {}
          sess.conn = null;
        }
      }

      function destroySession(tab) {
        var k = normTab(tab);
        var sess = sessionsByTab[k];
        if (!sess) return;
        pauseSessionConn(sess);
        if (sess.renderer) {
          try { sess.renderer.destroy(); } catch (e) {}
          sess.renderer = null;
        }
        if (sess.mount && sess.mount.parentNode) {
          try { sess.mount.parentNode.removeChild(sess.mount); } catch (e) {}
        }
        delete sessionsByTab[k];
        if (currentSessionTab === k) currentSessionTab = null;
      }

      function stopMuxSSE() {
        if (muxConn) {
          try { muxConn.stop(); } catch (e) {}
          muxConn = null;
        }
        muxBase = "";
        muxConnected = false;
      }

      function stopInlineNow() {
        cancelPendingStop();
        stopMuxSSE();
        var ks = Object.keys(sessionsByTab);
        for (var i = 0; i < ks.length; i++) destroySession(ks[i]);
        currentSessionTab = null;
        var vEl = document.getElementById("vuelo");
        if (vEl) {
          vEl.classList.remove("sv2-active");
          var old = vEl.querySelector(".sv2-inline");
          if (old) old.remove();
        }
      }

      function detachFromVueloEl(vEl) {
        if (!vEl) return;
        vEl.classList.remove("sv2-active");
        var old = vEl.querySelector(".sv2-inline");
        if (old && old.parentNode === vEl) old.parentNode.removeChild(old);
      }

      function pruneInactiveSessions(activeTabNorm) {
        var activos = getVuelosActivosMap();
        if (!activos) return;
        var ks = Object.keys(sessionsByTab);
        for (var i = 0; i < ks.length; i++) {
          var k = ks[i];
          if (k === activeTabNorm) continue;
          if (!activos[k] && !(sessionsByTab[k] && sessionsByTab[k].serverActive)) destroySession(k);
        }
      }

      function pauseOtherSessions(keepTab) {
        var ks = Object.keys(sessionsByTab);
        for (var i = 0; i < ks.length; i++) {
          var k = ks[i];
          if (k !== keepTab && sessionsByTab[k]) {
            pauseSessionConn(sessionsByTab[k]);
          }
        }
      }

      function scheduleStop() {
        var curSess = currentSessionTab ? sessionsByTab[currentSessionTab] : null;
        if (stopTimer || !curSess || !curSess.conn) return;
        // Grace window: if Flos's pintarVuelo() removes and immediately recreates #vuelo, we DON'T flicker or drop SSE!
        stopTimer = setTimeout(function () {
          stopTimer = null;
          var vEl = document.getElementById("vuelo");
          var tab = normTab(activeTab());
          if (!vEl || !tab || !canUseLiveV2(tab)) {
            pauseOtherSessions("");
            pruneInactiveSessions("");
            detachFromVueloEl(vEl);
            currentSessionTab = null;
          } else {
            syncVuelo();
          }
        }, 450);
      }

      function attachSessionMount(vEl, sess) {
        if (!vEl || !sess || !sess.mount || !sess.activated) return;
        // Remove any stale .sv2-inline belonging to another tab
        var existing = vEl.querySelectorAll(".sv2-inline");
        for (var i = 0; i < existing.length; i++) {
          if (existing[i] !== sess.mount) existing[i].remove();
        }
        if (!vEl.contains(sess.mount)) {
          vEl.appendChild(sess.mount);
        }
        if (!vEl.classList.contains("sv2-active")) {
          vEl.classList.add("sv2-active");
        }
      }

      function aplicarMetaSSE(sess, meta) {
        if (!sess || !meta || typeof meta !== "object") return false;
        if (Array.isArray(meta.turnos_excluidos)) {
          for (var ei = 0; ei < meta.turnos_excluidos.length; ei++) {
            if (meta.turnos_excluidos[ei] != null) sess.excludedTurns[String(meta.turnos_excluidos[ei])] = true;
          }
        }
        // 2026-12-21: si el servidor confirma que el turno activo actual corresponde a este vuelo
        // (p.ej. absorbió un 2do mensaje en curso o relevó modelo), nunca mantenerlo excluido.
        if (meta.activo && meta.ultimo_turno_id != null) {
          delete sess.excludedTurns[String(meta.ultimo_turno_id)];
        }
        // 6959 + 2026-12-18: si el daemon se reinició (cambió `server_pid` o reinició `ultimo_seq` a 0),
        // resincronizar si hay turno activo, o avisar al board si el turno murió/terminó para no quedar
        // congelado en "guardando respuesta…" durante 20 minutos.
        var srvSeq = Number(meta.ultimo_seq || 0);
        var srvPid = Number(meta.server_pid || 0);
        var pidCambio = !!(srvPid > 0 && sess.serverPid > 0 && srvPid !== sess.serverPid);
        var seqReiniciado = !!(sess.lastSeq > 0 && srvSeq < sess.lastSeq);
        if (srvPid > 0) sess.serverPid = srvPid;
        if (meta.activo && (seqReiniciado || pidCambio) && !sess.seqResetRetried) {
          sess.seqResetRetried = true;
          sess.lastSeq = 0;
          sess.minSeq = null;
          sess.minServerTs = null;
          return true;
        }
        var estancadoSinEventos = !!(
          !sess.hasRealEvents &&
          sess.vueloRefSec > 0 &&
          ((Date.now() / 1000) - sess.vueloRefSec) > 45
        );
        if (!meta.activo && !meta.turno_anterior_activo && (pidCambio || (sess.lastSeq > 0 && srvSeq === 0) || estancadoSinEventos)) {
          try {
            var agR = window.__agente;
            var infR = (agR && typeof agR.vueloInfo === "function") ? agR.vueloInfo(sess.tab) : null;
            var sinPendientesReales = !infR || (!infR.activoReal && !infR.pendientesN && !infR.turnoAnteriorActivo);
            if (agR && typeof agR.vueloServidorReiniciado === "function" && (pidCambio || (sess.lastSeq > 0 && srvSeq === 0) || sinPendientesReales)) {
              agR.vueloServidorReiniciado(sess.tab);
            }
          } catch (e) {}
        }
        if (sess.minSeq === null) {
          if (meta.activo && meta.t_inicio_turno) {
            sess.minServerTs = Number(meta.t_inicio_turno) - 2;
            sess.minSeq = 0;
          } else if (sess.lastSeq === 0) {
            sess.minSeq = srvSeq;
          }
        }
        if (meta.turno_anterior_activo && !meta.activo) {
          try {
            var agAnt = window.__agente;
            if (agAnt && typeof agAnt.vueloActividad === "function") {
              agAnt.vueloActividad(sess.tab, false);
            }
          } catch (e) {}
          if (sess.renderer && !sess.hasRealEvents) {
            var modA = String(meta.turno_anterior_modelo || meta.modelo || "");
            sess.renderer.ensureSeedTurn({
              vueloId: sess.vueloId || "seed",
              tStart: sess.vueloRefSec || (Date.now() / 1000),
              phase: "atendiendo turno anterior" + (modA ? (" · " + modA) : "") + " (en cola)…",
              model: modA
            });
          }
        }
        return false;
      }

      function aceptarEventoSSE(sess, tab, ev) {
        if (!ev || typeof ev !== "object") return false;
        if (ev.pestana && normTab(ev.pestana) !== tab) return false;
        if (ev.turno_id != null && sess.excludedTurns[String(ev.turno_id)]) return false;
        var evSeq = ev.seq != null ? Number(ev.seq) : 0;
        if (evSeq > 0 && sess.lastSeq > 0 && evSeq <= sess.lastSeq) return false;
        if (sess.minSeq !== null && sess.minSeq > 0 && evSeq > 0 && evSeq <= sess.minSeq) return false;
        if (sess.minServerTs !== null && ev.ts != null && Number(ev.ts) < sess.minServerTs) return false;
        var clearSec = clearedAtByTab[tab] || 0;
        if (clearSec > 0 && ev.ts != null && Number(ev.ts) <= clearSec) return false;
        return true;
      }

      function createTabSession(tab, vid, infoCanonSec, infoRefSec, phaseSeed, modelSeed, serverActive) {
        var mount = document.createElement("div");
        mount.className = "sv2-inline";
        var hist = document.getElementById("hist");
        var renderer = new StreamRenderer(mount, {
          inline: true,
          tab: tab,
          onTurnDone: function (infoDone) {
            try {
              var agTd = window.__agente;
              if (agTd && typeof agTd.vueloTurnDone === "function") {
                agTd.vueloTurnDone(tab, infoDone || {});
              }
            } catch (e) {}
          },
          onScrollNeeded: function () {
            if (!hist || normTab(activeTab()) !== tab) return;
            var agSc = window.__agente;
            if (agSc && typeof agSc.selTxViva === "function" && agSc.selTxViva()) return;
            if (agSc && typeof agSc.seguirAlFinal === "function") {
              if (agSc.seguirAlFinal()) hist.scrollTop = hist.scrollHeight;
              return;
            }
            var nearBottom = (hist.scrollHeight - hist.scrollTop - hist.clientHeight) < 120;
            if (nearBottom) hist.scrollTop = hist.scrollHeight;
          }
        });
        var sess = {
          tab: tab,
          vueloId: vid || "",
          mount: mount,
          renderer: renderer,
          conn: null,
          lastSeq: 0,
          serverPid: 0,
          minSeq: null,
          minServerTs: null,
          seqResetRetried: false,
          excludedTurns: {},
          vueloRefSec: infoCanonSec || infoRefSec || 0,
          vueloOrigRefSec: infoRefSec || infoCanonSec || 0,
          activated: true,
          hasRealEvents: false,
          serverActive: !!serverActive,
          lastSeen: Date.now()
        };
        sessionsByTab[tab] = sess;
        renderer.ensureSeedTurn({
          vueloId: vid || "live",
          tStart: infoRefSec || infoCanonSec || (Date.now() / 1000),
          phase: phaseSeed || "conectando…",
          model: modelSeed || ""
        });
        return sess;
      }

      function isDismissedTurn(tab, turnoId, refSec, curVueloId) {
        var d = dismissedTurnByTab[tab];
        if (!d) return false;
        if (curVueloId && d.vueloId && String(curVueloId) !== String(d.vueloId)) {
          delete dismissedTurnByTab[tab];
          return false;
        }
        if (turnoId != null && d.turnoId != null) {
          if (String(turnoId) !== String(d.turnoId)) {
            delete dismissedTurnByTab[tab];
            return false;
          }
          return true;
        }
        if (refSec && d.ts && Number(refSec) > Number(d.ts) + 0.5) {
          delete dismissedTurnByTab[tab];
          return false;
        }
        return true;
      }

      function ensureBgSessionFromStream(tab, metaOrEv, isTurnStart) {
        var t = normTab(tab);
        if (!t || t === "auto" || !isEnabledForTab(t)) return null;
        var tid = metaOrEv && (metaOrEv.ultimo_turno_id != null ? metaOrEv.ultimo_turno_id : metaOrEv.turno_id);
        var refSec = Number((metaOrEv && (metaOrEv.t_inicio_turno || metaOrEv.ts)) || 0);
        var infPre = getVueloInfo(t);
        var curVidPre = (infPre && infPre.id) ? String(infPre.id) : "";
        if (isDismissedTurn(t, tid, refSec, curVidPre)) return null;
        var clearSec = clearedAtByTab[t] || 0;
        if (clearSec > 0 && refSec > 0 && refSec <= clearSec) return null;
        try {
          var agV = window.__agente;
          if (agV && typeof agV.vueloDesdeStream === "function") {
            agV.vueloDesdeStream(t, {
              pestana: t,
              activo: metaOrEv ? (metaOrEv.activo !== false) : true,
              turno_anterior_activo: !!(metaOrEv && metaOrEv.turno_anterior_activo),
              modelo: (metaOrEv && (metaOrEv.modelo || metaOrEv.model)) || "",
              effort: (metaOrEv && metaOrEv.effort) || "",
              ultimo_turno_id: tid,
              t_inicio_turno: refSec || (Date.now() / 1000),
              server_pid: (metaOrEv && metaOrEv.server_pid) || 0
            });
          }
        } catch (e) {}
        var sess = sessionsByTab[t];
        if (!sess) {
          var inf = getVueloInfo(t);
          var vid = (inf && inf.id) ? String(inf.id) : "";
          var iniS = (inf && inf.inicio) ? Number(inf.inicio) : refSec;
          var origS = (inf && (inf.ref || inf.t)) ? Number(inf.ref || inf.t) : refSec;
          sess = createTabSession(
            t,
            vid,
            iniS,
            origS,
            (inf && (inf.fase || inf.paso || inf.palabra)) || "procesando…",
            (metaOrEv && (metaOrEv.modelo || metaOrEv.model)) || (inf && inf.modelo) || "",
            true
          );
        } else {
          sess.serverActive = true;
          if (refSec > 0 && (!sess.vueloRefSec || refSec < sess.vueloRefSec)) sess.vueloRefSec = refSec;
        }
        return sess;
      }

      function attachIfActiveTab(tab, sess) {
        if (!sess || !sess.activated) return;
        var act = normTab(activeTab());
        if (act !== tab) return;
        var curVuelo = document.getElementById("vuelo");
        if (curVuelo && normTab((curVuelo.dataset && curVuelo.dataset.tema) || act) === tab) {
          attachSessionMount(curVuelo, sess);
        }
      }

      function getMuxSeqsParam() {
        var parts = [];
        var ks = Object.keys(sessionsByTab);
        for (var i = 0; i < ks.length; i++) {
          var s = sessionsByTab[ks[i]];
          if (s && s.lastSeq > 0) parts.push(ks[i] + ":" + s.lastSeq);
        }
        return parts.join(",");
      }

      function ensureMuxSSE() {
        if (muxFallbackSingle || sseUnsupported || urlForceOff) {
          stopMuxSSE();
          return false;
        }
        var base = getBase();
        var tok = getToken();
        var probeTab = normTab(activeTab() || "direct") || "direct";
        if (!base || !tok || !isEnabledForTab(probeTab)) {
          stopMuxSSE();
          return false;
        }
        if (muxConn && muxBase === base) return true;
        stopMuxSSE();
        muxBase = base;
        var connRef = null;
        connRef = connectSSE({
          base: base,
          token: tok,
          pestana: "*",
          getSeqs: getMuxSeqsParam,
          onStatus: function (st, helloMeta) {
            if (muxConn && muxConn !== connRef) return;
            if (st === "unsupported") {
              sseUnsupported = true;
              stopInlineNow();
              return;
            }
            if (st === "connected") {
              muxConnected = true;
              if (helloMeta && typeof helloMeta === "object" && !helloMeta.multiplex) {
                muxFallbackSingle = true;
                stopMuxSSE();
                syncVuelo();
                return;
              }
            } else if (st === "reconnecting") {
              muxConnected = false;
            }
            var actS = sessionsByTab[normTab(activeTab())];
            if (actS && actS.renderer && actS.activated) {
              actS.renderer.setConnectionState(st);
            }
          },
          onEvent: function (ev) {
            if (!ev || (muxConn && muxConn !== connRef)) return;
            if (ev.type === "hello") {
              var hm = ev.meta || {};
              if (!hm.multiplex) return;
              var activosList = Array.isArray(hm.activos) ? hm.activos : [];
              var mapSrvAct = {};
              for (var ai = 0; ai < activosList.length; ai++) {
                var ma = activosList[ai];
                if (!ma || !ma.pestana) continue;
                var tA = normTab(ma.pestana);
                mapSrvAct[tA] = true;
                var sA = ensureBgSessionFromStream(tA, ma, false);
                if (sA) {
                  pauseSessionConn(sA);
                  aplicarMetaSSE(sA, ma);
                  attachIfActiveTab(tA, sA);
                }
              }
              var ksAll = Object.keys(sessionsByTab);
              for (var ki = 0; ki < ksAll.length; ki++) {
                var kT = ksAll[ki];
                if (!mapSrvAct[kT] && sessionsByTab[kT]) {
                  sessionsByTab[kT].serverActive = false;
                  aplicarMetaSSE(sessionsByTab[kT], {
                    pestana: kT,
                    activo: false,
                    turno_anterior_activo: false,
                    server_pid: hm.server_pid || 0,
                    ultimo_seq: (hm.seqs && hm.seqs[kT]) || 0
                  });
                }
              }
              return;
            }
            if (ev.type === "snapshot") {
              var tabS = normTab(ev.pestana || (ev.meta && ev.meta.pestana) || "");
              if (!tabS) return;
              var sessS = ensureBgSessionFromStream(tabS, ev.meta || { pestana: tabS, activo: true }, false);
              if (!sessS) return;
              pauseSessionConn(sessS);
              aplicarMetaSSE(sessS, ev.meta);
              var snapSeq = Number(ev.seq || 0);
              if (snapSeq > 0 && sessS.lastSeq > 0 && snapSeq <= sessS.lastSeq) return;
              var rawList = Array.isArray(ev.events) ? ev.events : [];
              var aceptados = [];
              var conProsaSnap = false;
              var maxSeq = sessS.lastSeq;
              for (var si = 0; si < rawList.length; si++) {
                var item = rawList[si];
                if (!aceptarEventoSSE(sessS, tabS, item)) continue;
                var iSeq = item.seq != null ? Number(item.seq) : 0;
                if (iSeq > 0 && iSeq <= maxSeq) continue;
                if (iSeq > maxSeq) maxSeq = iSeq;
                if (item.type === "text_delta" && cleanInlineProse(item.text || "")) conProsaSnap = true;
                aceptados.push(item);
              }
              if (snapSeq > maxSeq) maxSeq = snapSeq;
              sessS.lastSeq = maxSeq;
              if (!aceptados.length) return;
              try {
                var agActS = window.__agente;
                if (agActS && typeof agActS.vueloActividad === "function") {
                  agActS.vueloActividad(tabS, conProsaSnap);
                }
              } catch (e) {}
              sessS.hasRealEvents = true;
              var hasSnapContent = sessS.renderer.applyBatch(aceptados);
              if (hasSnapContent || sessS.activated) {
                sessS.activated = true;
                attachIfActiveTab(tabS, sessS);
              }
              return;
            }
            var tabE = normTab(ev.pestana || "");
            if (!tabE) return;
            var sessE = sessionsByTab[tabE];
            if (!sessE || ev.type === "turn_start") {
              if (ev.type === "turn_done" && !sessE) return;
              sessE = ensureBgSessionFromStream(tabE, ev, ev.type === "turn_start");
            }
            if (!sessE) return;
            pauseSessionConn(sessE);
            if (!aceptarEventoSSE(sessE, tabE, ev)) return;
            var evSeq = ev.seq != null ? Number(ev.seq) : 0;
            if (evSeq > sessE.lastSeq) sessE.lastSeq = evSeq;
            if (ev.type === "turn_done") sessE.serverActive = false;
            else sessE.serverActive = true;
            var conProsa = ev.type === "text_delta" && !!cleanInlineProse(ev.text || "");
            try {
              var agAct = window.__agente;
              if (agAct && typeof agAct.vueloActividad === "function") {
                agAct.vueloActividad(tabE, conProsa);
              }
            } catch (e) {}
            sessE.hasRealEvents = true;
            var hasContent = sessE.renderer.handleEvent(ev);
            if (hasContent || sessE.activated) {
              sessE.activated = true;
              attachIfActiveTab(tabE, sessE);
            }
          }
        });
        muxConn = connRef;
        return true;
      }

      function openSessionSSE(sess) {
        if (!sess || sess.conn || sseUnsupported) return;
        var base = getBase();
        var tok = getToken();
        if (!base || !tok) return;
        var resumeSeq = sess.lastSeq > 0 ? sess.lastSeq : 0;
        var tab = sess.tab;
        var clearRefSec = clearedAtByTab[tab] || 0;
        var baseDesdeTs = sess.vueloRefSec > 0 ? (sess.vueloRefSec - 5) : 0;
        if (clearRefSec > baseDesdeTs) baseDesdeTs = clearRefSec;
        var connRef = null;
        connRef = connectSSE({
          base: base,
          token: tok,
          pestana: tab,
          desde: resumeSeq,
          modo: resumeSeq === 0 ? "activo" : "",
          desdeTs: baseDesdeTs,
          snapshot: true,
          onStatus: function (st) {
            if (sessionsByTab[tab] !== sess || (sess.conn && sess.conn !== connRef)) return;
            if (st === "unsupported") {
              sseUnsupported = true;
              stopInlineNow();
              return;
            }
            if (sess.renderer && sess.activated) {
              sess.renderer.setConnectionState(st);
            }
          },
          onEvent: function (ev) {
            if (!ev || sessionsByTab[tab] !== sess) return;
            if (sess.conn && sess.conn !== connRef) return;
            if (ev.type === "hello") {
              if (aplicarMetaSSE(sess, ev.meta)) {
                pauseSessionConn(sess);
                sess.lastSeq = 0;
                sess.minSeq = null;
                sess.minServerTs = null;
                openSessionSSE(sess);
              }
              return;
            }
            if (ev.type === "snapshot") {
              aplicarMetaSSE(sess, ev.meta);
              var snapSeq = Number(ev.seq || 0);
              if (snapSeq > 0 && sess.lastSeq > 0 && snapSeq <= sess.lastSeq) return;
              var rawList = Array.isArray(ev.events) ? ev.events : [];
              var aceptados = [];
              var conProsaSnap = false;
              var maxSeq = sess.lastSeq;
              for (var i = 0; i < rawList.length; i++) {
                var item = rawList[i];
                if (!aceptarEventoSSE(sess, tab, item)) continue;
                var iSeq = item.seq != null ? Number(item.seq) : 0;
                if (iSeq > 0 && iSeq <= maxSeq) continue;
                if (iSeq > maxSeq) maxSeq = iSeq;
                if (item.type === "text_delta" && cleanInlineProse(item.text || "")) conProsaSnap = true;
                aceptados.push(item);
              }
              if (snapSeq > maxSeq) maxSeq = snapSeq;
              sess.lastSeq = maxSeq;
              if (!aceptados.length) return;
              try {
                var agActS = window.__agente;
                if (agActS && typeof agActS.vueloActividad === "function") {
                  agActS.vueloActividad(tab, conProsaSnap);
                }
              } catch (e) {}
              sess.hasRealEvents = true;
              var hasSnapContent = sess.renderer.applyBatch(aceptados);
              if (hasSnapContent || sess.activated) {
                sess.activated = true;
                var curVueloS = document.getElementById("vuelo");
                if (curVueloS && normTab(curVueloS.dataset && curVueloS.dataset.tema || activeTab()) === tab) {
                  attachSessionMount(curVueloS, sess);
                }
              }
              return;
            }
            if (!aceptarEventoSSE(sess, tab, ev)) return;
            var evSeq = ev.seq != null ? Number(ev.seq) : 0;
            if (evSeq > sess.lastSeq) sess.lastSeq = evSeq;

            var conProsa = ev.type === "text_delta" && !!cleanInlineProse(ev.text || "");
            try {
              var agAct = window.__agente;
              if (agAct && typeof agAct.vueloActividad === "function") {
                agAct.vueloActividad(tab, conProsa);
              }
            } catch (e) {}

            sess.hasRealEvents = true;
            var hasContent = sess.renderer.handleEvent(ev);
            if (hasContent || sess.activated) {
              sess.activated = true;
              var curVuelo = document.getElementById("vuelo");
              if (curVuelo && normTab(curVuelo.dataset && curVuelo.dataset.tema || activeTab()) === tab) {
                attachSessionMount(curVuelo, sess);
              }
            }
          }
        });
        sess.conn = connRef;
      }

      function ensureSosButtons() {
        var tab = normTab(activeTab());
        if (!esDirectTab(tab) || filaMotor.classList.contains("oculta")) return;
        var prevWrap = filaMotor.querySelector(".sv2-bar-wrap");
        if (prevWrap) {
          if (prevWrap.dataset && prevWrap.dataset.tab === tab) return;
          if (prevWrap.parentNode) prevWrap.parentNode.removeChild(prevWrap);
        }

        var wrap = document.createElement("div");
        wrap.className = "sv2-bar-wrap";
        wrap.dataset.tab = tab;

        var on = isEnabledForTab(tab);
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sv2-bar-btn" + (on ? " sv2-on" : "");
        btn.textContent = on ? "⚡ stream v2" : "stream v2";
        btn.title = "Alternar stream en vivo estilo Antigravity";
        btn.addEventListener("click", function () {
          var next = !isEnabledForTab(tab);
          setEnabled(next);
          btn.className = "sv2-bar-btn" + (next ? " sv2-on" : "");
          btn.textContent = next ? "⚡ stream v2" : "stream v2";
          if (!next) {
            stopInlineNow();
          } else {
            sseUnsupported = false;
            syncVuelo();
          }
        });

        var pop = document.createElement("a");
        pop.className = "sv2-bar-btn";
        var bUrl = getBase();
        pop.href = "stream.html?pestana=" + encodeURIComponent(tab) + (bUrl ? ("&base=" + encodeURIComponent(bUrl)) : "");
        pop.target = "_blank";
        pop.rel = "noopener";
        pop.textContent = "↗ consola";
        pop.title = "Abrir consola completa del stream en vivo para " + tab;

        wrap.appendChild(btn);
        wrap.appendChild(pop);
        filaMotor.appendChild(wrap);
      }

      function syncVuelo() {
        if (syncing) return;
        syncing = true;
        try {
          var usarMux = ensureMuxSSE();
          var vEl = document.getElementById("vuelo");
          var tab = normTab(activeTab());
          pruneInactiveSessions(tab);

          if (!vEl || !tab || !canUseLiveV2(tab)) {
            if (vEl && (!tab || !canUseLiveV2(tab))) detachFromVueloEl(vEl);
            if (!usarMux) {
              if (!vEl && currentSessionTab && currentSessionTab !== tab) {
                pauseOtherSessions("");
                currentSessionTab = null;
              } else if (currentSessionTab && sessionsByTab[currentSessionTab] && sessionsByTab[currentSessionTab].conn) {
                scheduleStop();
              }
            } else if (!vEl) {
              currentSessionTab = null;
            }
            return;
          }
          cancelPendingStop();

          var vid = vEl.dataset ? String(vEl.dataset.vueloId || "") : "";
          if (vid && vid.indexOf("env:") === 0) {
            delete dismissedTurnByTab[tab];
          }
          var info = getVueloInfo(tab);
          var sess = sessionsByTab[tab];

          if (!usarMux) {
            pauseOtherSessions(tab);
          }

          var infoIniSec = (info && info.inicio) ? Number(info.inicio) : 0;
          var infoRefSec = (info && (info.ref || info.t)) ? Number(info.ref || info.t) : 0;
          var infoCanonSec = infoIniSec || infoRefSec;
          var mismaPorTiempo = !!(sess && (
            (sess.vueloRefSec > 0 && infoCanonSec > 0 && Math.abs(infoCanonSec - sess.vueloRefSec) <= 25) ||
            (sess.vueloRefSec > 0 && infoRefSec > 0 && Math.abs(infoRefSec - sess.vueloRefSec) <= 25) ||
            (sess.vueloOrigRefSec > 0 && infoRefSec > 0 && Math.abs(infoRefSec - sess.vueloOrigRefSec) <= 25) ||
            (sess.vueloOrigRefSec > 0 && infoIniSec > 0 && Math.abs(infoIniSec - sess.vueloOrigRefSec) <= 25)
          ));
          var esEnvioNuevoPosterior = !!(
            sess && vid && vid.indexOf("env:") === 0 && sess.vueloId && sess.vueloId !== vid &&
            sess.vueloId.indexOf("env:") !== 0 && infoRefSec > 0 && sess.vueloOrigRefSec > 0 &&
            (infoRefSec - sess.vueloOrigRefSec) > 5
          );
          var mismaVuelo = !!(sess && !esEnvioNuevoPosterior && (
            !vid || !sess.vueloId || sess.vueloId === vid ||
            sess.vueloId.indexOf("env:") === 0 || vid.indexOf("env:") === 0 ||
            sess.vueloId.indexOf("sv2:") === 0 || vid.indexOf("sv2:") === 0 ||
            mismaPorTiempo
          ));

          if (sess && !mismaVuelo) {
            destroySession(tab);
            sess = null;
          }

          if (sess) {
            if (vid && vid !== sess.vueloId && (!sess.vueloId || sess.vueloId.indexOf("env:") === 0 || sess.vueloId.indexOf("sv2:") === 0 || mismaPorTiempo)) {
              sess.vueloId = vid;
            }
            if (infoCanonSec > 0 && (!sess.vueloRefSec || infoCanonSec < sess.vueloRefSec)) {
              sess.vueloRefSec = infoCanonSec;
            }
            if (infoRefSec > 0 && !sess.vueloOrigRefSec) {
              sess.vueloOrigRefSec = infoRefSec;
            }
            sess.lastSeen = Date.now();
            currentSessionTab = tab;
            if (!sess.hasRealEvents && info) {
              sess.renderer.ensureSeedTurn({
                vueloId: vid || sess.vueloId,
                tStart: info.ref || info.t,
                phase: info.fase || info.paso || info.palabra || "",
                model: info.modelo || ""
              });
            }
            // Frame-0 synchronous reattach of already-rendered StreamRenderer DOM (0 ms, zero network on click!)
            attachSessionMount(vEl, sess);
            if (!usarMux && !sess.conn) openSessionSSE(sess);
            return;
          }

          var vueloRefSec = 0;
          try {
            var agRef = window.__agente;
            if (agRef && typeof agRef.vueloRef === "function") {
              vueloRefSec = Number(agRef.vueloRef(tab) || 0);
            }
          } catch (e) {}

          sess = createTabSession(
            tab,
            vid,
            infoCanonSec || vueloRefSec,
            infoRefSec || vueloRefSec,
            (info && (info.fase || info.paso || info.palabra)) || "conectando…",
            (info && info.modelo) || "",
            false
          );
          currentSessionTab = tab;
          attachSessionMount(vEl, sess);
          if (!usarMux) openSessionSSE(sess);
        } finally {
          syncing = false;
        }
      }

      var SYNC_DEBOUNCE_MS = 60;
      var syncTimer = null;
      var syncCalls = 0;

      function runBoardSync() {
        syncTimer = null;
        syncCalls++;
        try { ensureSosButtons(); } catch (e) {}
        try {
          syncVuelo();
        } catch (e) {}
      }

      function scheduleBoardSync() {
        if (syncTimer) return;
        syncTimer = setTimeout(runBoardSync, SYNC_DEBOUNCE_MS);
      }

      function onStreamNotice(evento, detalle) {
        if (evento === "vuelo-fin") {
          if (detalle) {
            var kFin = normTab(detalle);
            var sFin = sessionsByTab[kFin];
            var tkFin = sFin && sFin.renderer && sFin.renderer.currentTurnKey ? sFin.renderer.turns[sFin.renderer.currentTurnKey] : null;
            dismissedTurnByTab[kFin] = {
              vueloId: (sFin && sFin.vueloId) ? String(sFin.vueloId) : "",
              turnoId: (tkFin && tkFin.lastTurnId != null) ? String(tkFin.lastTurnId) : null,
              ts: (sFin && sFin.vueloRefSec) ? Number(sFin.vueloRefSec) : (Date.now() / 1000)
            };
            destroySession(kFin);
          } else {
            pruneInactiveSessions("");
          }
          runBoardSync();
          return;
        }
        // 6949: synchronous frame-0 sync on tab switch or #vuelo render (zero 60ms legacy list flash!)
        if (evento === "vuelo" || evento === "tab" || evento === "lan") {
          if (evento === "lan") {
            if (getBase()) sseUnsupported = false;
            else stopMuxSSE();
          }
          if (evento === "vuelo" && detalle) {
            var kV = normTab(detalle);
            var infDet = getVueloInfo(kV);
            var prevDis = dismissedTurnByTab[kV];
            if (prevDis && infDet && infDet.id && String(infDet.id) !== String(prevDis.vueloId || "")) {
              delete dismissedTurnByTab[kV];
              if (muxConn && !sessionsByTab[kV]) {
                stopMuxSSE();
              }
            }
          }
          if (syncTimer) { clearTimeout(syncTimer); syncTimer = null; }
          runBoardSync();
          return;
        }
        scheduleBoardSync();
      }

      var ag = window.__agente;
      var usaSuscripcion = false;
      var unsubStream = null;
      if (ag && typeof ag.suscribirStream === "function") {
        unsubStream = ag.suscribirStream(onStreamNotice);
        usaSuscripcion = true;
      }

      document.addEventListener("visibilitychange", function () {
        if (!document.hidden) runBoardSync();
      });

      var fallbackTimer = null;
      if (!usaSuscripcion) {
        fallbackTimer = setInterval(scheduleBoardSync, 1500);
      }

      window.FlosStreamV2.integracion = {
        version: 11,
        usaSuscripcion: usaSuscripcion,
        usaObserver: false,
        debounceMs: SYNC_DEBOUNCE_MS,
        syncCalls: function () { return syncCalls; },
        forzarSync: runBoardSync,
        esActivoPara: function (tab) { return canUseLiveV2(tab); },
        tieneSesion: function (tab) { return !!sessionsByTab[normTab(tab || activeTab())]; },
        sesionesActivas: function () { return Object.keys(sessionsByTab); },
        muxConectado: function () { return !!(muxConn && muxConnected); },
        estadoTab: function (tab) {
          var s = sessionsByTab[normTab(tab || activeTab())];
          if (!s) return null;
          return {
            tab: s.tab, vueloId: s.vueloId, lastSeq: s.lastSeq,
            activated: s.activated, hasRealEvents: s.hasRealEvents,
            conectado: !!(s.conn || (muxConn && muxConnected)),
            tools: s.renderer && s.renderer.currentTurnKey && s.renderer.turns[s.renderer.currentTurnKey]
              ? s.renderer.turns[s.renderer.currentTurnKey].toolOrder.length : 0
          };
        },
        textoVisible: function (tab, vueloId) {
          var nt = normTab(tab || activeTab());
          var s = (nt && sessionsByTab[nt]) ? sessionsByTab[nt] : (currentSessionTab ? sessionsByTab[currentSessionTab] : null);
          if (!s || !s.renderer) return "";
          if (nt && s.tab && nt !== s.tab) return "";
          // No descartar texto visible por cambio de vueloId (`env:` -> `lan-` -> id numérico de GitHub) en la misma pestaña
          try { return s.renderer.getVisibleText(); } catch (e) { return ""; }
        },
        limpiarTab: function (tab, epochSec) {
          var nt = normTab(tab || activeTab());
          if (!nt) return false;
          var sec = Number(epochSec || (Date.now() / 1000));
          if (sec > 0 && sec >= (clearedAtByTab[nt] || 0)) {
            clearedAtByTab[nt] = sec;
          }
          destroySession(nt);
          return true;
        },
        corteTab: function (tab) {
          var nt = normTab(tab || activeTab());
          return nt ? (clearedAtByTab[nt] || 0) : 0;
        },
        destruir: function () {
          if (syncTimer) { clearTimeout(syncTimer); syncTimer = null; }
          if (fallbackTimer) { clearInterval(fallbackTimer); fallbackTimer = null; }
          if (typeof unsubStream === "function") { unsubStream(); unsubStream = null; }
          stopInlineNow();
        }
      };

      runBoardSync();
    } catch (e) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBoardIntegration);
  } else {
    initBoardIntegration();
    if (!window.FlosStreamV2.integracion) {
      setTimeout(initBoardIntegration, 50);
    }
  }
})();
