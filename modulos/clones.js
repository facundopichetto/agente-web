// Modulo de gestion de pestanas y clones del board FLOS (poda-5-flaudio-web, orden 6875).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosClones y recibe sus dependencias del shell via crear(ctx).
(function () {
  "use strict";

  var TEMA_TICKET = "awtomic";
  var RE_TICKET_TAB = /^(cx|mvp)[ _-]?(\d{2,6})$/i;
  var CLON_PEND_LS = "agente_clon_pend";
  var CLON_PEND_CADA = 15000;
  var CLON_SIN = { sinLan: true };

  function ticketNorm(x) {
    var m = RE_TICKET_TAB.exec(String(x === null || x === undefined ? "" : x).trim());
    return m ? m[1].toLowerCase() + m[2] : null;
  }

  function clonPendClave(c, normTemaFn) {
    var norm = typeof normTemaFn === "function" ? normTemaFn : function (v) { return String(v || "").trim().toLowerCase(); };
    if (!c || typeof c !== "object") return "";
    if (c.archivar) return "archivar:" + norm(c.archivar);
    if (c.borrar) return "borrar:" + norm(c.borrar) + (c.forzar ? ":f" : "");
    if (c.ticket) return "ticket:" + (ticketNorm(c.ticket) || String(c.ticket).toLowerCase());
    if (c.renombrar) return "renombrar:" + norm(c.renombrar) + ":" + String(c.nombre || "") + (c.sacar ? ":s" : "");
    if (c.tema) return "tema:" + norm(c.tema);
    return JSON.stringify(c);
  }

  function crear(ctx) {
    var clonPendTimer = null;
    var clonPendCorriendo = false;
    var tabEdit = null;

    var AUTO = ctx.AUTO || "auto";
    var RE_CLON = ctx.RE_CLON || /^(.+?)#(\d+)$/;
    var CLONES_RUTA = ctx.CLONES_RUTA || "/clones";
    var CLON_VIS_LS = ctx.CLON_VIS_LS || "agente_clon_vis";

    function clonPedir(ruta, opts) {
      var stub = ctx.getClonStub ? ctx.getClonStub() : null;
      return stub ? stub(ruta, opts) : ctx.docsPedir(ruta, opts);
    }

    function clonPendLeer() {
      try {
        var l = JSON.parse(localStorage.getItem(CLON_PEND_LS) || "[]");
        return l && l.length ? l : [];
      } catch (x) {
        return [];
      }
    }

    function clonPendGuardar(l) {
      try { localStorage.setItem(CLON_PEND_LS, JSON.stringify(l || [])); } catch (x) {}
      return l || [];
    }

    function clonPendProgramar() {
      if (clonPendTimer || !clonPendLeer().length) return;
      clonPendTimer = setInterval(function () {
        if (!clonPendLeer().length) {
          clearInterval(clonPendTimer);
          clonPendTimer = null;
          return;
        }
        clonPendFlush();
      }, CLON_PEND_CADA);
    }

    function esSubTicket(t) {
      t = ctx.normTema(t);
      return ctx.esClon(t) && ctx.baseTema(t) === TEMA_TICKET;
    }

    // 3818 {destraba-pestanas-lan}: sin server el alta de una pestana (`crear` o `ticket`) abre YA un id provisorio
    // por encima del maximo conocido para nunca chocar con clones viejos archivados (CLON_VIS).
    function ticketPendienteDe(tema) {
      var t = ctx.normTema(tema);
      if (!t || !esSubTicket(t)) return null;
      var l = clonPendLeer();
      for (var i = 0; i < l.length; i++) {
        var it = l[i];
        if (it && it.prov && ctx.normTema(it.prov) === t && it.cuerpo && it.cuerpo.ticket) {
          return ticketNorm(it.cuerpo.ticket);
        }
      }
      return null;
    }

    function clonProvisorio(cuerpo) {
      if (!cuerpo || (!cuerpo.ticket && !cuerpo.tema)) return null;
      var base = cuerpo.ticket ? TEMA_TICKET : ctx.normTema(cuerpo.tema);
      if (!ctx.clonable(base)) return null;
      var tk = cuerpo.ticket ? ticketNorm(cuerpo.ticket) : null;
      if (cuerpo.ticket && !tk) return null;
      var usados = {}, maxN = 1, mismo = null, pend = clonPendLeer();
      function ver(id) {
        var m = RE_CLON.exec(ctx.normTema(id));
        if (m && ctx.normTema(m[1]) === base) {
          var num = parseInt(m[2], 10);
          if (num > 0) {
            usados[num] = true;
            if (num > maxN) maxN = num;
          }
        }
      }
      (ctx.getClones() || []).forEach(function (c) { ver(c && c.id ? c.id : c); });
      var clonInfo = ctx.getClonInfo() || {};
      Object.keys(clonInfo).forEach(function (k) {
        ver(k);
        var it = clonInfo[k];
        if (tk && it && it.nombre === tk && ctx.normTema(k).split("#")[0] === base) mismo = ctx.normTema(k);
      });
      // Incluir tambien CLON_VIS (contiene clones archivados como awtomic#2 = a/mvpflow) para nunca reusar un id archivado
      var clonVis = ctx.getClonVis() || {};
      Object.keys(clonVis).forEach(function (k) {
        ver(k);
        var vis = String(clonVis[k] || "").split("/").pop();
        if (tk && vis === tk && ctx.normTema(k).split("#")[0] === base) mismo = ctx.normTema(k);
      });
      ctx.getTabs().forEach(ver);
      pend.forEach(function (it) {
        if (it && it.prov) {
          ver(it.prov);
          if (tk && it.cuerpo && it.cuerpo.ticket && ticketNorm(it.cuerpo.ticket) === tk) mismo = it.prov;
        }
      });
      if (mismo) return mismo;
      var n = Math.max(2, maxN + 1);
      while (usados[n]) n++;
      return base + "#" + n;
    }

    function clonProvAbrir(cuerpo) {
      var prov = clonProvisorio(cuerpo);
      if (!prov) return null;
      if (cuerpo.ticket) {
        var tk = ticketNorm(cuerpo.ticket);
        var clonVis = ctx.getClonVis();
        var visAct = String(clonVis[prov] || "").split("/").pop();
        if (tk && visAct !== tk) clonVis[prov] = "a/" + tk;
      }
      ctx.abrirTab(prov);
      return prov;
    }

    function clonProvReconciliar(prov, real) {
      if (!prov || !real || prov === real) return;
      var tabs = ctx.getTabs();
      var activa = ctx.getActivo() === prov;
      if (tabs.indexOf(prov) >= 0 && tabs.indexOf(real) >= 0) {
        cerrarTab(prov);
      } else if (tabs.indexOf(prov) >= 0) {
        tabs[tabs.indexOf(prov)] = real;
        if (activa) ctx.setActivo(real);
        ctx.pintarTabs();
      }
      if (activa) ctx.abrirTab(real);
      delete ctx.getClonVis()[prov];
    }

    function clonSinServer(e, cuerpo, que, dePend) {
      if (dePend) return CLON_SIN;
      var l = clonPendLeer();
      var clave = clonPendClave(cuerpo, ctx.normTema);
      var yaIdx = -1;
      for (var i = 0; i < l.length; i++) {
        if (l[i] && clonPendClave(l[i].cuerpo, ctx.normTema) === clave) { yaIdx = i; break; }
      }
      if (yaIdx >= 0) {
        l[yaIdx].ts = Date.now();
        clonPendGuardar(l);
        clonPendProgramar();
        try { ctx.probarLan(); } catch (x) {}
        if (l[yaIdx].prov) ctx.abrirTab(l[yaIdx].prov);
        return CLON_SIN;
      }
      var prov = clonProvAbrir(cuerpo);
      var cerroLocal = !!(cuerpo && cuerpo.archivar);
      if (cerroLocal && ctx.getTabs().indexOf(cuerpo.archivar) >= 0) cerrarTab(cuerpo.archivar);
      l.push({ cuerpo: cuerpo, que: que, ts: Date.now(), prov: prov });
      clonPendGuardar(l);
      clonPendProgramar();
      try { ctx.probarLan(); } catch (x) {}
      var motivo = (e && e.message) || e || "?";
      ctx.sistema(
        "no llegué al server para " + que + " (" + motivo + "). " +
        (prov ? "la pestaña ya está abierta acá (" + ctx.visibleTab(prov) + ") y " : "") +
        (cerroLocal ? "la pestaña ya se cerró acá y el archivado " : "") +
        "quedó encolado acá y sale solo apenas vuelva la conexión; lo reintento cada " +
        Math.round(CLON_PEND_CADA / 1000) + " s.",
        (prov || cerroLocal) ? "sistema" : "error"
      );
      return CLON_SIN;
    }

    function clonAplicar(it) {
      var c = (it && it.cuerpo) || {};
      if (c.borrar) return clonBorrar(c.borrar, c.forzar, true);
      if (c.ticket) return clonTicket(c.ticket, true);
      if (c.archivar) return clonArchivar(c.archivar, true);
      if (c.renombrar) return clonRenombrar(c.renombrar, c.nombre, c.sacar, true);
      if (c.tema) return clonCrear(c.tema, true);
      return Promise.resolve(null);
    }

    function clonPendFlush() {
      if (clonPendCorriendo || !clonPendLeer().length) return Promise.resolve(0);
      clonPendCorriendo = true;
      var hechas = 0;
      function sig() {
        var l = clonPendLeer();
        if (!l.length) return Promise.resolve(hechas);
        return Promise.resolve(clonAplicar(l[0])).then(function (r) {
          if (r === CLON_SIN) return hechas;
          var it0 = l[0];
          clonPendGuardar(clonPendLeer().slice(1));
          if (it0 && it0.prov && typeof r === "string") clonProvReconciliar(it0.prov, r);
          hechas++;
          return sig();
        });
      }
      return sig().then(function (n) {
        clonPendCorriendo = false;
        if (n) ctx.sistema("volvió la conexión: salieron " + n + " pedido(s) de pestaña que estaban encolados.");
        return n;
      }, function () {
        clonPendCorriendo = false;
        return hechas;
      });
    }

    function clonesPedir() {
      return clonPedir(CLONES_RUTA).then(function (j) {
        if (j && j.migradas && typeof ctx.setMigradas === "function") ctx.setMigradas(j.migradas);
        if (j && Array.isArray(j.clones)) ctx.setClones(j.clones);
        if (j && j.info) ctx.setClonInfo(j.info);
        if (j && (j.visibles || j.info)) clonVisPoner(j.visibles, j.info);
        ctx.asegurarPestanasEnCurso();
        return ctx.getClones();
      }).catch(function () { return ctx.getClones(); });
    }

    function clonCrear(tema, dePend) {
      tema = ctx.normTema(tema);
      return clonPedir(CLONES_RUTA, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ tema: tema })
      }).then(function (j) {
        if (!j || !j.ok) {
          ctx.sistema("no pude crear la pestaña: " + ((j && j.motivo) || "?"), "error");
          return null;
        }
        ctx.setClones(j.clones || ctx.getClones());
        if (j.info) ctx.setClonInfo(j.info);
        clonVisPoner(j.visibles, j.info);
        ctx.abrirTab(j.nombre);
        ctx.sistema("pestaña " + ctx.visibleTab(j.nombre) + " lista");
        return j.nombre;
      }).catch(function (e) {
        return clonSinServer(e, { tema: tema }, "crear la pestaña de " + tema, dePend);
      });
    }

    function clonBorrar(tema, forzar, dePend) {
      tema = ctx.normTema(tema);
      return clonPedir(CLONES_RUTA, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ borrar: tema, forzar: !!forzar })
      }).then(function (j) {
        if (!j || !j.ok) {
          if (j && j.cola) {
            ctx.dd(
              tema + " tiene " + j.cola + " orden(es) en la cola",
              [["borrar igual (la cola sigue corriendo)", "si"], ["dejarlo", "no"]],
              function (r) { if (r === "si") clonBorrar(tema, true); }
            );
            return null;
          }
          ctx.sistema("no pude borrar la pestaña: " + ((j && j.motivo) || "?"), "error");
          return null;
        }
        ctx.setClones(j.clones || []);
        if (j.info) ctx.setClonInfo(j.info);
        clonVisPoner(j.visibles, j.info);
        if (ctx.getTabs().indexOf(tema) >= 0) cerrarTab(tema);
        ctx.sistema("pestaña " + ctx.visibleTab(tema) + " borrada (el tema " + ctx.visibleTab(ctx.baseTema(tema)) + " no se toca)");
        return tema;
      }).catch(function (e) {
        return clonSinServer(e, { borrar: tema, forzar: !!forzar }, "borrar la pestaña " + tema, dePend);
      });
    }

    function clonVisPoner(m, info) {
      if (!m || typeof m !== "object") m = {};
      var antes = JSON.stringify(ctx.getClonVis());
      var nuevo = {};
      var inf = (info && typeof info === "object") ? info : ctx.getClonInfo();
      if (inf && typeof inf === "object") {
        Object.keys(inf).forEach(function (k) {
          var item = inf[k];
          if (item && item.nombre) {
            var b = item.base || ctx.normTema(k).split(/[#/]/)[0];
            var ini = (b === "awtomic" ? "a" : ((m && m[b]) || b || "?").charAt(0));
            nuevo[ctx.normTema(k)] = ini + "/" + item.nombre;
          }
        });
      }
      Object.keys(m).forEach(function (k) { if (m[k]) nuevo[ctx.normTema(k)] = m[k]; });
      ctx.setClonVis(nuevo);
      var ahora = JSON.stringify(nuevo);
      if (ahora === antes) return nuevo;
      try { localStorage.setItem(CLON_VIS_LS, ahora); } catch (x) {}
      ctx.pintarTabs();
      return nuevo;
    }

    function clonRenombrar(tema, nombre, sacar, dePend) {
      tema = ctx.normTema(tema);
      return clonPedir(CLONES_RUTA, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ renombrar: tema, nombre: nombre || "", sacar: !!sacar })
      }).then(function (j) {
        if (!j || !j.ok) {
          ctx.sistema("no pude renombrar la pestaña: " + ((j && j.motivo) || "?"), "error");
          return null;
        }
        if (j.info) ctx.setClonInfo(j.info);
        clonVisPoner(j.visibles, j.info);
        if (j.clones) ctx.setClones(j.clones);
        ctx.pintarTabs();
        return j.visible || null;
      }).catch(function (e) {
        return clonSinServer(
          e,
          { renombrar: tema, nombre: nombre || "", sacar: !!sacar },
          "renombrar la pestaña " + tema,
          dePend
        );
      });
    }

    function clonTicket(ticket, dePend) {
      var tk = ticketNorm(ticket);
      if (!tk) {
        ctx.sistema("eso no es un ticket: una pestaña de awtomic se llama `cx5129` o `mvp6484`", "error");
        return Promise.resolve(null);
      }
      if (!dePend) {
        var ya = null;
        var clonVis = ctx.getClonVis();
        ctx.getTabs().forEach(function (t) {
          if (esSubTicket(t) && String(clonVis[t] || "").split("/").pop() === tk) ya = t;
        });
        if (ya) { ctx.abrirTab(ya); return Promise.resolve(ya); }
      }
      return clonPedir(CLONES_RUTA, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ticket: tk })
      }).then(function (j) {
        if (!j || !j.ok || !j.nombre) {
          ctx.sistema("no pude abrir la pestaña de " + tk + ": " + ((j && j.motivo) || "?"), "error");
          return null;
        }
        ctx.setClones(j.clones || ctx.getClones());
        if (j.info) ctx.setClonInfo(j.info);
        if (j.visible && j.nombre && (!j.visibles || !j.visibles[j.nombre])) {
          if (!j.visibles) j.visibles = {};
          j.visibles[j.nombre] = j.visible;
        }
        clonVisPoner(j.visibles, j.info);
        ctx.abrirTab(j.nombre);
        return j.nombre;
      }).catch(function (e) {
        return clonSinServer(e, { ticket: tk }, "abrir la pestaña de " + tk, dePend);
      });
    }

    function visibleParaAviso(tema, jVisible, visAntes) {
      var t = ctx.normTema(tema);
      var srvVis = String(jVisible || "").trim();
      if (srvVis && ctx.normTema(srvVis) !== t) return srvVis;
      var clonVis = ctx.getClonVis() || {};
      var visMapa = String(clonVis[t] || "").trim();
      if (visMapa && ctx.normTema(visMapa) !== t) return visMapa;
      var prev = String(visAntes || "").trim();
      if (prev && ctx.normTema(prev) !== t) return prev;
      var actual = String(ctx.visibleTab(t) || "").trim();
      if (actual && ctx.normTema(actual) !== t) return actual;
      return srvVis || prev || actual || t;
    }

    function clonArchivar(tema, dePend) {
      tema = ctx.normTema(tema);
      var visAntes = ctx.visibleTab(tema);
      if (!dePend && ctx.getTabs().indexOf(tema) >= 0) cerrarTab(tema);
      return clonPedir(CLONES_RUTA, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ archivar: tema })
      }).then(function (j) {
        if (!j || !j.ok) {
          ctx.sistema("no pude archivar la pestaña: " + ((j && j.motivo) || "?"), "error");
          return null;
        }
        ctx.setClones(j.clones || ctx.getClones());
        if (j.info) ctx.setClonInfo(j.info);
        clonVisPoner(j.visibles, j.info);
        if (ctx.getTabs().indexOf(tema) >= 0) cerrarTab(tema);
        var vis = visibleParaAviso(tema, j.visible, visAntes);
        ctx.sistema("pestaña " + vis + " archivada: la charla queda y vuelve escribiendo su nombre.");
        return tema;
      }).catch(function (e) {
        return clonSinServer(
          e,
          { archivar: tema },
          "archivar la pestaña " + visibleParaAviso(tema, "", visAntes),
          dePend
        );
      });
    }

    function tabEditar(tema) {
      tema = ctx.normTema(tema);
      if (tema === AUTO) return false;
      var nodo = document.querySelector('#tabs .tab[data-tema="' + tema + '"]');
      if (!nodo || tabEdit) return false;
      var clonVis = ctx.getClonVis();
      var inp = document.createElement("input");
      inp.type = "text";
      inp.className = "tabnom";
      inp.value = ctx.esClon(tema) ? (clonVis[tema] || "").split("/").pop() : (clonVis[tema] || tema);
      inp.setAttribute("aria-label", "nombre de la pestaña " + tema);
      inp.maxLength = 24;
      inp.size = Math.max(6, (inp.value || tema).length + 1);
      nodo.textContent = "";
      nodo.appendChild(inp);
      tabEdit = { tema: tema, input: inp };
      inp.focus();
      inp.select();
      function cerrar() { tabEdit = null; ctx.pintarTabs(); }
      inp.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          var val = inp.value.trim();
          tabEdit = null;
          clonRenombrar(tema, val, !val);
          ctx.pintarTabs();
        } else if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          cerrar();
        }
      });
      inp.addEventListener("blur", function () { if (tabEdit && tabEdit.input === inp) cerrar(); });
      inp.addEventListener("click", function (e) { e.stopPropagation(); });
      return true;
    }

    function tabTicketNuevo(tema) {
      tema = ctx.normTema(tema);
      var nodo = document.querySelector('#tabs .tab[data-tema="' + tema + '"]');
      if (!nodo || tabEdit) return false;
      var inp = document.createElement("input");
      inp.type = "text";
      inp.className = "tabnom";
      inp.value = "";
      inp.placeholder = "cx5129";
      inp.setAttribute("aria-label", "ticket de la pestaña nueva de " + tema);
      inp.maxLength = 12;
      inp.size = 8;
      nodo.textContent = "";
      nodo.appendChild(inp);
      tabEdit = { tema: tema, input: inp, ticket: true };
      inp.focus();
      function cerrar() { tabEdit = null; ctx.pintarTabs(); }
      inp.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          var val = inp.value.trim();
          tabEdit = null;
          ctx.pintarTabs();
          if (!val) return;
          if (!ticketNorm(val)) {
            ctx.sistema("una pestaña de awtomic se llama como su ticket, en minúscula y sin guion (`cx5129`, `mvp6484`)", "error");
            return;
          }
          clonTicket(val);
        } else if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          cerrar();
        }
      });
      inp.addEventListener("blur", function () { if (tabEdit && tabEdit.input === inp) cerrar(); });
      inp.addEventListener("click", function (e) { e.stopPropagation(); });
      return true;
    }

    function clonMas(tema) {
      if (ctx.normTema(tema) === TEMA_TICKET) return tabTicketNuevo(tema);
      return clonCrear(tema);
    }

    function cerrarOClon(tema) {
      tema = ctx.normTema(tema);
      if (!ctx.esClon(tema)) return cerrarTab(tema);
      if (esSubTicket(tema)) return clonArchivar(tema);
      return cerrarTab(tema);
    }

    function tabMenu(tema) {
      var t = ctx.normTema(tema);
      if (!t || t === AUTO) return false;
      var ops = [["renombrar", "renombrar"]];
      if (ctx.esClon(t)) {
        ops.push(["archivar (guarda la charla)", "archivar"]);
        ops.push(["borrar pestaña", "borrar"]);
      } else if (ctx.clonable(t)) {
        ops.push(["nueva pestaña de " + ctx.visibleTab(t), "clonar"]);
      }
      if (ctx.getTabs().length > 1) ops.push(["cerrar de la barra", "cerrar"]);
      ctx.dd("pestaña " + ctx.visibleTab(t), ops, function (accion) {
        if (accion === "renombrar") tabEditar(t);
        else if (accion === "archivar") clonArchivar(t);
        else if (accion === "borrar") clonBorrar(t, false);
        else if (accion === "clonar") clonMas(t);
        else if (accion === "cerrar") cerrarTab(t);
      });
      return true;
    }

    function renombrarTab(viejo, nuevo) {
      var tabs = ctx.getTabs();
      if (viejo === nuevo || tabs.indexOf(viejo) < 0) return;
      if (tabs.indexOf(nuevo) >= 0) tabs.splice(tabs.indexOf(viejo), 1);
      else tabs[tabs.indexOf(viejo)] = nuevo;
      ctx.marcarTabCerrada(viejo);
      ctx.marcarTabAbierta(nuevo);
      if (ctx.getActivo() === viejo) ctx.setActivo(nuevo);
      ctx.pintarTabs();
      ctx.render(true);
      ctx.irDonde(true);
    }

    function cerrarTab(tema) {
      var tabs = ctx.getTabs();
      if (tabs.length < 2) {
        ctx.sistema("la última pestaña se queda abierta");
        return;
      }
      var j = tabs.indexOf(tema);
      if (j < 0) return;
      tabs.splice(j, 1);
      ctx.marcarTabCerrada(tema);
      var reemplazo = tabs[Math.min(j, tabs.length - 1)];
      if (ctx.getActivo() === tema) ctx.setActivo(reemplazo);
      ctx.pintarTabs();
      ctx.render(true);
      ctx.irDonde(true);
    }

    function nuevaTab() {
      var tabs = ctx.getTabs();
      var lista = ctx.getPestanasTab ? (ctx.getPestanasTab() || []) : [];
      var migradas = ctx.getMigradas ? (ctx.getMigradas() || {}) : {};
      var ops = [["general (sin tema, la puerta de entrada)", AUTO]];
      var grupos = {};

      var clones = (ctx.getClones() || []).slice();
      Object.keys(migradas).forEach(function (orig) {
        var dest = migradas[orig];
        if (dest && clones.indexOf(dest) < 0) clones.push(dest);
      });

      clones.forEach(function (t) {
        if (tabs.indexOf(t) >= 0 || !ctx.esTema(t) || esSubTicket(t)) return;
        var base = ctx.baseTema(t);
        if (migradas[base]) return;
        if (!grupos[base]) grupos[base] = [];
        grupos[base].push([ctx.visibleTab(t), t]);
      });

      lista.forEach(function (m) {
        var base = m[0];
        if (migradas[base]) return;
        var subtabs = grupos[base] || [];
        delete grupos[base];
        var abierto = tabs.indexOf(base) >= 0;
        var nom = ctx.visibleTab(base) !== base ? ctx.visibleTab(base) : m[1];
        if (!abierto && subtabs.length === 0) {
          ops.push([nom, base]);
        } else if (subtabs.length > 0) {
          ops.push({ txt: nom, val: base, abierto: abierto, hijos: subtabs });
        }
      });

      Object.keys(grupos).forEach(function (base) {
        if (migradas[base]) return;
        var subtabs = grupos[base];
        if (subtabs.length > 0) {
          var nom = ctx.visibleTab(base);
          ops.push({ txt: nom, val: base, abierto: tabs.indexOf(base) >= 0, hijos: subtabs });
        }
      });

      ctx.dd("pestaña nueva: cuál?", ops, ctx.abrirTab);
    }

    clonPendProgramar();

    return {
      TEMA_TICKET: TEMA_TICKET,
      RE_TICKET_TAB: RE_TICKET_TAB,
      CLON_PEND_LS: CLON_PEND_LS,
      CLON_PEND_CADA: CLON_PEND_CADA,
      CLON_SIN: CLON_SIN,
      clonPedir: clonPedir,
      clonPendLeer: clonPendLeer,
      clonPendGuardar: clonPendGuardar,
      clonPendProgramar: clonPendProgramar,
      ticketPendienteDe: ticketPendienteDe,
      clonProvisorio: clonProvisorio,
      clonProvAbrir: clonProvAbrir,
      clonProvReconciliar: clonProvReconciliar,
      clonPendClave: function (c) { return clonPendClave(c, ctx.normTema); },
      clonSinServer: clonSinServer,
      clonAplicar: clonAplicar,
      clonPendFlush: clonPendFlush,
      clonesPedir: clonesPedir,
      clonCrear: clonCrear,
      clonBorrar: clonBorrar,
      clonVisPoner: clonVisPoner,
      clonRenombrar: clonRenombrar,
      ticketNorm: ticketNorm,
      esSubTicket: esSubTicket,
      clonTicket: clonTicket,
      clonArchivar: clonArchivar,
      tabEdit: function () { return tabEdit; },
      tabEditando: function () { return tabEdit ? tabEdit.tema : null; },
      tabEditar: tabEditar,
      tabTicketNuevo: tabTicketNuevo,
      clonMas: clonMas,
      cerrarOClon: cerrarOClon,
      tabMenu: tabMenu,
      renombrarTab: renombrarTab,
      cerrarTab: cerrarTab,
      nuevaTab: nuevaTab
    };
  }

  window.FlosClones = {
    TEMA_TICKET: TEMA_TICKET,
    RE_TICKET_TAB: RE_TICKET_TAB,
    CLON_PEND_LS: CLON_PEND_LS,
    CLON_PEND_CADA: CLON_PEND_CADA,
    CLON_SIN: CLON_SIN,
    ticketNorm: ticketNorm,
    clonPendClave: clonPendClave,
    crear: crear
  };
})();
