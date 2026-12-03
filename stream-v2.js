(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normTab(tab) {
    var t = String(tab || "").trim().toLowerCase().replace(/~/g, "#");
    if (t === "flos-sos" || t === "tools/sos" || t === "tools-sos") return "flos/sos";
    if (t === "tools") return "flos";
    if (t.indexOf("tools#") === 0) return "flos" + t.slice(5);
    return t;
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

  function renderInlineMd(line) {
    var out = esc(line);
    out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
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
    this.turns = {};
    this.currentTurnKey = null;
    this.turnOrder = [];
    this.proseBlocks = [];
    this.hasVisibleContent = false;
    this._timer = setInterval(this._tick.bind(this), 250);
  }

  StreamRenderer.prototype.destroy = function () {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  };

  StreamRenderer.prototype.clear = function () {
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
    var t = this.currentTurnKey ? this.turns[this.currentTurnKey] : null;
    if (!t || !t.connEl) return;
    if (state === "reconnecting") {
      t.connEl.textContent = "reconectando…";
      t.connEl.className = "sv2-conn sv2-conn-warn";
    } else {
      t.connEl.textContent = "";
      t.connEl.className = "sv2-conn";
    }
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
        input_tokens: Number(u.input_tokens || 0) || t.usageAcc.input_tokens,
        output_tokens: Number(u.output_tokens || 0) || t.usageAcc.output_tokens,
        thinking_tokens: Number(u.thinking_tokens || 0) || t.usageAcc.thinking_tokens
      };
    } else {
      var sk = stepIndex != null ? String(stepIndex) : ("s:" + Object.keys(t.usageSteps).length);
      var prev = t.usageSteps[sk] || { input_tokens: 0, output_tokens: 0, thinking_tokens: 0 };
      var cur = {
        input_tokens: Number(u.input_tokens || 0),
        output_tokens: Number(u.output_tokens || 0),
        thinking_tokens: Number(u.thinking_tokens || 0)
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

  StreamRenderer.prototype.handleEvent = function (ev) {
    if (!ev || typeof ev !== "object") return false;
    var type = ev.type;
    if (!type || type === "hello") return false;
    if (this.tab && ev.pestana && normTab(ev.pestana) !== this.tab) return this.hasVisibleContent;

    if ((type === "tool_start" || type === "tool_done") && isInternalTool(ev)) {
      return false;
    }

    var t = this._getOrCreateTurn(ev);

    if (type === "turn_start") {
      if (ev.model) {
        t.modelEl.textContent = ev.effort ? (ev.model + " (" + ev.effort + ")") : ev.model;
      }
      t.running = true;
      t.root.className = "sv2-turn sv2-running";
      this._setPhase(t, "iniciando…");
      this._finishText(t);
    } else if (type === "model_init") {
      if (ev.model) t.modelEl.textContent = ev.model;
    } else if (type === "status") {
      var stTxt = String(ev.text || ev.texto || "").trim();
      if (stTxt) {
        this.hasVisibleContent = true;
        this._setPhase(t, stTxt);
      }
    } else if (type === "thinking_delta") {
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
        this._setPhase(t, hum.text || hum.tag);
      }

      if (type === "tool_done") {
        var isErr = ev.status === "error";
        card.done = true;
        card.details.className = "sv2-tool " + (isErr ? "sv2-tool-error" : "sv2-tool-done");
        card.icon.innerHTML = isErr ? '<span class="sv2-icon-err">✕</span>' : '<span class="sv2-icon-ok">●</span>';
        var durVal = ev.duration_s != null ? Number(ev.duration_s) : Math.max(0, (Date.now() / 1000) - card.tStart);
        card.durVal = durVal;
        card.durEl.textContent = fmtDur(durVal);
        this._foldOldTools(t);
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
      this._closeThinking(t);
      if (!t.activeText) {
        var txtEl = document.createElement("div");
        txtEl.className = "sv2-text";
        t.stepsEl.appendChild(txtEl);
        t.activeText = { el: txtEl, raw: "", streaming: true };
      }
      t.activeText.raw += String(ev.text || "");
      var shown = this.inline ? cleanInlineProse(t.activeText.raw) : t.activeText.raw;
      if (shown) {
        this.hasVisibleContent = true;
        this._setPhase(t, "escribiendo…");
        t.activeText.el.innerHTML = renderMd(shown, true);
      }
    } else if (type === "steps_update") {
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
      } else if (ev.usage) {
        this._applyUsage(t, ev.usage, "done:" + (ev.turno_id || ""), false);
      }
    }

    if (this.onScrollNeeded) {
      this.onScrollNeeded();
    }
    return this.hasVisibleContent;
  };

  function connectSSE(opts) {
    var base = String(opts.base || "").replace(/\/+$/, "");
    var token = String(opts.token || "");
    var pestana = String(opts.pestana || "flos/sos");
    var desde = Number(opts.desde || 0);
    var modo = String(opts.modo || "");
    var desdeTs = Number(opts.desdeTs || 0);
    var onEvent = typeof opts.onEvent === "function" ? opts.onEvent : function () {};
    var onStatus = typeof opts.onStatus === "function" ? opts.onStatus : function () {};

    var stopped = false;
    var controller = null;
    var retryMs = 350;
    var timer = null;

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
        if (evId && !isNaN(Number(evId))) {
          desde = Math.max(desde, Number(evId));
        } else if (parsed && parsed.seq) {
          desde = Math.max(desde, Number(parsed.seq));
        }
        if (evName === "hello") {
          onStatus("connected", parsed);
          onEvent({ type: "hello", meta: parsed });
        } else {
          onEvent(parsed);
        }
      } catch (e) {}
    }

    function loop() {
      if (stopped) return;
      onStatus("connecting");
      controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      var url = base + "/chat/stream?pestana=" + encodeURIComponent(pestana) + "&desde=" + encodeURIComponent(String(desde));
      if (modo && desde === 0) url += "&modo=" + encodeURIComponent(modo);
      if (desdeTs > 0 && desde === 0) url += "&desde_ts=" + encodeURIComponent(String(Math.floor(desdeTs)));
      var headers = { "Accept": "text/event-stream" };
      if (token) headers["Authorization"] = "Bearer " + token;

      fetch(url, {
        headers: headers,
        cache: "no-store",
        signal: controller ? controller.signal : undefined
      }).then(function (resp) {
        if (!resp.ok || !resp.body) {
          throw new Error("HTTP " + resp.status);
        }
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

      var inlineConn = null;
      var inlineRenderer = null;
      var inlineTab = null;
      var inlineVueloId = null;
      var inlineMount = null;
      var inlineActivated = false;
      var stopTimer = null;

      function cancelPendingStop() {
        if (stopTimer) {
          clearTimeout(stopTimer);
          stopTimer = null;
        }
      }

      function stopInlineNow() {
        cancelPendingStop();
        if (inlineConn) {
          inlineConn.stop();
          inlineConn = null;
        }
        if (inlineRenderer) {
          inlineRenderer.destroy();
          inlineRenderer = null;
        }
        var vEl = document.getElementById("vuelo");
        if (vEl) {
          vEl.classList.remove("sv2-active");
          var old = vEl.querySelector(".sv2-inline");
          if (old) old.remove();
        }
        inlineTab = null;
        inlineVueloId = null;
        inlineMount = null;
        inlineActivated = false;
      }

      function scheduleStop() {
        if (stopTimer || !inlineConn) return;
        // Grace window: if Flos's pintarVuelo() removes and immediately recreates #vuelo, we DON'T flicker or drop SSE!
        stopTimer = setTimeout(function () {
          stopTimer = null;
          var vEl = document.getElementById("vuelo");
          var tab = normTab(activeTab());
          var vid = vEl && vEl.dataset ? String(vEl.dataset.vueloId || "") : "";
          if (!vEl || !tab || !isEnabledForTab(tab) || tab !== inlineTab || (inlineVueloId && vid && vid !== inlineVueloId)) {
            stopInlineNow();
          } else {
            attachMountIfReady(vEl);
          }
        }, 450);
      }

      function attachMountIfReady(vEl) {
        if (!vEl || !inlineMount || !inlineActivated) return;
        if (!vEl.contains(inlineMount)) {
          vEl.appendChild(inlineMount);
        }
        if (!vEl.classList.contains("sv2-active")) {
          vEl.classList.add("sv2-active");
        }
      }

      function ensureSosButtons() {
        var tab = activeTab();
        if (tab !== "flos/sos" || filaMotor.classList.contains("oculta")) return;
        if (filaMotor.querySelector(".sv2-bar-wrap")) return;

        var wrap = document.createElement("div");
        wrap.className = "sv2-bar-wrap";

        var on = isEnabledForTab("flos/sos");
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sv2-bar-btn" + (on ? " sv2-on" : "");
        btn.textContent = on ? "⚡ stream v2" : "stream v2";
        btn.title = "Alternar stream en vivo estilo Antigravity";
        btn.addEventListener("click", function () {
          var next = !isEnabledForTab("flos/sos");
          setEnabled(next);
          btn.className = "sv2-bar-btn" + (next ? " sv2-on" : "");
          btn.textContent = next ? "⚡ stream v2" : "stream v2";
          if (!next) {
            stopInlineNow();
          } else {
            syncVuelo();
          }
        });

        var pop = document.createElement("a");
        pop.className = "sv2-bar-btn";
        var bUrl = getBase();
        pop.href = "stream.html?pestana=flos/sos" + (bUrl ? ("&base=" + encodeURIComponent(bUrl)) : "");
        pop.target = "_blank";
        pop.rel = "noopener";
        pop.textContent = "↗ consola";
        pop.title = "Abrir consola completa del stream en vivo";

        wrap.appendChild(btn);
        wrap.appendChild(pop);
        filaMotor.appendChild(wrap);
      }

      function syncVuelo() {
        var vEl = document.getElementById("vuelo");
        var tab = normTab(activeTab());
        if (!vEl || !tab || tab === "auto" || !isEnabledForTab(tab)) {
          if (inlineConn) scheduleStop();
          return;
        }
        cancelPendingStop();

        var vid = vEl.dataset ? String(vEl.dataset.vueloId || "") : "";
        // Already connected to THIS tab and THIS turn: just keep mount attached if pintarVuelo recreated #vuelo!
        if (inlineConn && inlineTab === tab && (!vid || !inlineVueloId || inlineVueloId === vid || inlineVueloId.indexOf("env:") === 0)) {
          if (vid && inlineVueloId && inlineVueloId.indexOf("env:") === 0 && vid.indexOf("env:") !== 0) {
            inlineVueloId = vid;
          }
          attachMountIfReady(vEl);
          return;
        }

        var base = getBase();
        var tok = getToken();
        if (!base || !tok) return;

        stopInlineNow();
        inlineTab = tab;
        inlineVueloId = vid;
        inlineActivated = false;

        var mount = document.createElement("div");
        mount.className = "sv2-inline";
        inlineMount = mount;

        var hist = document.getElementById("hist");
        inlineRenderer = new StreamRenderer(mount, {
          inline: true,
          tab: tab,
          onScrollNeeded: function () {
            if (!hist) return;
            var nearBottom = (hist.scrollHeight - hist.scrollTop - hist.clientHeight) < 120;
            if (nearBottom) hist.scrollTop = hist.scrollHeight;
          }
        });

        var minSeq = null;
        var minServerTs = null;
        var excludedTurns = {};
        var vueloRefSec = 0;
        try {
          var agRef = window.__agente;
          if (agRef && typeof agRef.vueloRef === "function") {
            vueloRefSec = Number(agRef.vueloRef(tab) || 0);
          }
        } catch (e) {}

        inlineConn = connectSSE({
          base: base,
          token: tok,
          pestana: tab,
          desde: 0,
          modo: "activo",
          desdeTs: vueloRefSec > 0 ? (vueloRefSec - 5) : 0,
          onStatus: function (st) {
            if (inlineRenderer && inlineActivated) {
              inlineRenderer.setConnectionState(st);
            }
          },
          onEvent: function (ev) {
            if (!ev) return;
            if (ev.type === "hello") {
              if (ev.meta && Array.isArray(ev.meta.turnos_excluidos)) {
                for (var ei = 0; ei < ev.meta.turnos_excluidos.length; ei++) {
                  if (ev.meta.turnos_excluidos[ei] != null) excludedTurns[String(ev.meta.turnos_excluidos[ei])] = true;
                }
              }
              if (minSeq === null && ev.meta) {
                if (ev.meta.activo && ev.meta.t_inicio_turno) {
                  var refFloor = vueloRefSec > 0 ? Math.max(Number(ev.meta.t_inicio_turno) - 2, vueloRefSec - 10) : (Number(ev.meta.t_inicio_turno) - 2);
                  minServerTs = refFloor;
                  minSeq = 0;
                } else {
                  minSeq = Number(ev.meta.ultimo_seq || 0);
                }
              }
              return;
            }
            if (ev.pestana && normTab(ev.pestana) !== tab) return;
            if (ev.turno_id != null && excludedTurns[String(ev.turno_id)]) return;
            if (minSeq !== null && minSeq > 0 && ev.seq != null && Number(ev.seq) <= minSeq) return;
            if (minServerTs !== null && ev.ts != null && Number(ev.ts) < minServerTs) return;

            var conProsa = ev.type === "text_delta" && !!cleanInlineProse(ev.text || "");
            try {
              var agAct = window.__agente;
              if (agAct && typeof agAct.vueloActividad === "function") {
                agAct.vueloActividad(tab, conProsa);
              }
            } catch (e) {}

            var hasContent = inlineRenderer.handleEvent(ev);
            if (hasContent) {
              inlineActivated = true;
              var curVuelo = document.getElementById("vuelo");
              if (curVuelo && normTab(curVuelo.dataset && curVuelo.dataset.tema || tab) === tab) {
                attachMountIfReady(curVuelo);
              }
            }
          }
        });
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
          var vEl = document.getElementById("vuelo");
          if (vEl && inlineConn) attachMountIfReady(vEl);
        } catch (e) {}
      }

      function scheduleBoardSync() {
        if (syncTimer) return;
        syncTimer = setTimeout(runBoardSync, SYNC_DEBOUNCE_MS);
      }

      var ag = window.__agente;
      var usaSuscripcion = false;
      var unsubStream = null;
      if (ag && typeof ag.suscribirStream === "function") {
        unsubStream = ag.suscribirStream(scheduleBoardSync);
        usaSuscripcion = true;
      }

      document.addEventListener("visibilitychange", function () {
        if (!document.hidden) scheduleBoardSync();
      });

      var fallbackTimer = null;
      if (!usaSuscripcion) {
        fallbackTimer = setInterval(scheduleBoardSync, 1500);
      }

      window.FlosStreamV2.integracion = {
        usaSuscripcion: usaSuscripcion,
        usaObserver: false,
        debounceMs: SYNC_DEBOUNCE_MS,
        syncCalls: function () { return syncCalls; },
        forzarSync: scheduleBoardSync,
        textoVisible: function (tab, vueloId) {
          if (!inlineRenderer) return "";
          var nt = normTab(tab || "");
          if (nt && inlineTab && nt !== inlineTab) return "";
          var vid = String(vueloId || "");
          if (vid && inlineVueloId && vid !== inlineVueloId && inlineVueloId.indexOf("env:") !== 0 && vid.indexOf("env:") !== 0) {
            return "";
          }
          try { return inlineRenderer.getVisibleText(); } catch (e) { return ""; }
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
    setTimeout(initBoardIntegration, 150);
  }
})();
