(function () {
  "use strict";

  var TOKEN_KEY = "agente_token";
  var DENSITY_KEY = "flos_galeria_density";

  var state = {
    index: null,
    galeria: null,
    slug: "",
    density: "auto",
    filtros: {
      seccion: "",
      marca: "",
      prenda: "",
      modelo: "",
      q: ""
    },
    filtrados: [],
    fotoIdxPorItem: {},
    visor: {
      abierto: false,
      itemPos: 0,
      fotoPos: 0,
      zoom: false
    }
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function b64a(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  var toastTimer = null;
  function toast(msg) {
    var el = byId("toast");
    if (!el) return;
    el.textContent = String(msg || "");
    el.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("show");
    }, 2400);
  }

  function leerTokenUrl() {
    var qs = new URLSearchParams(window.location.search || "");
    var hs = new URLSearchParams((window.location.hash || "").replace(/^#/, ""));
    var t = qs.get("token") || qs.get("t") || hs.get("token") || "";
    if (!t) return "";
    try {
      localStorage.setItem(TOKEN_KEY, t.trim());
    } catch (e) {}
    qs.delete("token");
    qs.delete("t");
    var limpia = window.location.pathname + (qs.toString() ? "?" + qs.toString() : "");
    try {
      window.history.replaceState(null, "", limpia);
    } catch (e) {}
    return t.trim();
  }

  function obtenerToken() {
    var deUrl = leerTokenUrl();
    if (deUrl) return deUrl;
    try {
      return (localStorage.getItem(TOKEN_KEY) || "").trim();
    } catch (e) {
      return "";
    }
  }

  function descifrarClave(clave) {
    return fetch("clave.json?v=" + Date.now(), { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("No se encontró clave.json");
        return r.json();
      })
      .then(function (j) {
        var enc = new TextEncoder();
        return window.crypto.subtle
          .importKey("raw", enc.encode(clave), "PBKDF2", false, ["deriveKey"])
          .then(function (base) {
            return window.crypto.subtle.deriveKey(
              { name: "PBKDF2", salt: b64a(j.salt), iterations: j.it || 300000, hash: "SHA-256" },
              base,
              { name: "AES-GCM", length: 256 },
              false,
              ["decrypt"]
            );
          })
          .then(function (key) {
            return window.crypto.subtle.decrypt({ name: "AES-GCM", iv: b64a(j.iv) }, key, b64a(j.ct));
          });
      })
      .then(function (buf) {
        return new TextDecoder().decode(buf).trim();
      });
  }

  function leerParamsIniciales() {
    var qs = new URLSearchParams(window.location.search || "");
    state.slug = (qs.get("g") || "").trim();
    state.filtros.seccion = (qs.get("sec") || "").trim();
    state.filtros.marca = (qs.get("marca") || "").trim();
    state.filtros.prenda = (qs.get("prenda") || "").trim();
    state.filtros.modelo = (qs.get("modelo") || "").trim();
    state.filtros.q = (qs.get("q") || "").trim();
    var inp = byId("searchInp");
    if (inp) inp.value = state.filtros.q;
  }

  function sincronizarUrl() {
    var qs = new URLSearchParams();
    if (state.slug) qs.set("g", state.slug);
    if (state.filtros.seccion) qs.set("sec", state.filtros.seccion);
    if (state.filtros.marca) qs.set("marca", state.filtros.marca);
    if (state.filtros.prenda) qs.set("prenda", state.filtros.prenda);
    if (state.filtros.modelo) qs.set("modelo", state.filtros.modelo);
    if (state.filtros.q) qs.set("q", state.filtros.q);
    var nueva = window.location.pathname + (qs.toString() ? "?" + qs.toString() : "");
    try {
      window.history.replaceState(null, "", nueva);
    } catch (e) {}
  }

  function resaltarCodigoInline(texto) {
    return esc(texto)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
  }

  function claseMarca(marca) {
    var m = String(marca || "").toLowerCase();
    if (m.indexOf("levi") >= 0) return "brand-levis";
    if (m.indexOf("wrangler") >= 0) return "brand-wrangler";
    return "";
  }

  function etiquetaSeccion(secId) {
    var secs = (state.galeria && state.galeria.secciones) || [];
    for (var i = 0; i < secs.length; i++) {
      if (secs[i].id === secId) return secs[i].titulo;
    }
    return secId || "";
  }

  function claseSeccion(secId) {
    if (secId === "famosos" || secId === "amazon" || secId === "combos" || secId === "ropa-heritage") return "sec-famosos";
    if (secId === "fades" || secId === "veredicto" || secId === "cafe-casa") return "sec-fades";
    if (secId === "reviews" || secId === "videos" || secId === "musica-estudio") return "sec-reviews";
    return "";
  }

  function claseEnvioOModelo(texto) {
    var t = String(texto || "").toLowerCase();
    if (t.indexOf("free") >= 0 || t.indexOf("envío gratis") >= 0) return "ship-free";
    if (t.indexOf("uk") >= 0 || t.indexOf("reino unido") >= 0) return "country-uk";
    if (t.indexOf("japón") >= 0 || t.indexOf("jp") >= 0) return "country-jp";
    if (t.indexOf("usa") >= 0 || t.indexOf("ee. uu.") >= 0) return "country-us";
    return "";
  }

  function renderFuentesHtml(fuentes, esVisor) {
    return (fuentes || [])
      .map(function (fu) {
        var u = String((fu && fu.url) || "");
        var tit = (fu && fu.titulo) || (esVisor ? "Abrir fuente original" : "Fuente");
        if (/\/gp\/aws\/cart\/add\.html|\/cart\/add/i.test(u)) {
          return (
            '<a class="source-link cart-link" href="' +
            esc(u) +
            '" target="_blank" rel="noopener noreferrer">🛒 ' +
            esc(fu.titulo || "Agregar al carrito") +
            "</a>"
          );
        }
        if (/amazon\.[a-z.]+\/(?:dp|gp\/product)\//i.test(u)) {
          return (
            '<a class="source-link amazon-link" href="' +
            esc(u) +
            '" target="_blank" rel="noopener noreferrer">↗ ' +
            esc(fu.titulo || (esVisor ? "Ver producto en Amazon" : "Ver en Amazon")) +
            "</a>"
          );
        }
        return (
          '<a class="source-link" href="' +
          esc(u) +
          '" target="_blank" rel="noopener noreferrer">↗ ' +
          esc(tit) +
          "</a>"
        );
      })
      .join("");
  }

  function aplicarDensidad(modo, persistir) {
    var m = modo === "xl" ? "xl" : "auto";
    state.density = m;
    if (document.body && document.body.setAttribute) {
      document.body.setAttribute("data-density", m);
    }
    var bAuto = byId("viewAutoBtn");
    var bXl = byId("viewXlBtn");
    if (bAuto && bAuto.classList) {
      if (m === "auto") bAuto.classList.add("active");
      else bAuto.classList.remove("active");
    }
    if (bXl && bXl.classList) {
      if (m === "xl") bXl.classList.add("active");
      else bXl.classList.remove("active");
    }
    if (persistir) {
      try {
        localStorage.setItem(DENSITY_KEY, m);
      } catch (e) {}
    }
  }

  function itemCoincide(it, omitirCampo) {
    var f = state.filtros;
    if (omitirCampo !== "seccion" && f.seccion && it.seccion !== f.seccion) return false;
    if (omitirCampo !== "marca" && f.marca && it.marca !== f.marca) return false;
    if (omitirCampo !== "prenda" && f.prenda && it.prenda !== f.prenda) return false;
    if (omitirCampo !== "modelo" && f.modelo && it.modelo !== f.modelo) return false;
    if (omitirCampo !== "q" && f.q) {
      var aguja = f.q.toLowerCase();
      var bolsa = [
        it.titulo,
        it.protagonista,
        it.marca,
        it.prenda,
        it.modelo,
        it.uso,
        it.nota,
        it.detalle,
        (it.tags || []).join(" ")
      ]
        .join(" ")
        .toLowerCase();
      if (bolsa.indexOf(aguja) < 0) return false;
    }
    return true;
  }

  function pintarSelectorColecciones() {
    var gals = (state.index && state.index.galerias) || [];
    var sel = byId("colSelect");
    var tabs = byId("colTabs");
    if (sel) {
      sel.innerHTML = gals
        .map(function (g) {
          var s = g.slug === state.slug ? " selected" : "";
          return (
            '<option value="' +
            esc(g.slug) +
            '"' +
            s +
            ">" +
            esc(g.titulo) +
            " (" +
            Number(g.total_items || 0) +
            ")</option>"
          );
        })
        .join("");
    }
    if (tabs) {
      tabs.innerHTML = gals
        .map(function (g) {
          var cls = "col-tab" + (g.slug === state.slug ? " active" : "");
          return (
            '<button type="button" class="' +
            cls +
            '" data-col="' +
            esc(g.slug) +
            '">' +
            "<span>" +
            esc(g.titulo) +
            "</span>" +
            '<span class="col-tab-count">' +
            Number(g.total_items || 0) +
            " casos · " +
            Number(g.total_fotos || 0) +
            " fotos</span></button>"
          );
        })
        .join("");
    }
  }

  function pintarHero() {
    var g = state.galeria;
    if (!g) return;
    byId("heroMeta").textContent =
      (g.tema ? "tema " + g.tema + " · " : "") +
      (g.fecha || "") +
      " · " +
      Number(g.total_items || 0) +
      " casos · " +
      Number(g.total_fotos || 0) +
      " fotos en caché local";
    byId("heroTitle").textContent = g.titulo || "";
    byId("heroSubtitle").textContent = g.subtitulo || "";
    byId("heroResumen").textContent = g.resumen || "";
    byId("statsTxt").textContent = Number(g.total_items || 0) + " casos · " + Number(g.total_fotos || 0) + " fotos";

    var hlWrap = byId("heroHighlights");
    var hls = g.destacados || [];
    if (hls.length) {
      hlWrap.hidden = false;
      hlWrap.innerHTML = hls
        .map(function (h) {
          return '<div class="hl-item">' + resaltarCodigoInline(h) + "</div>";
        })
        .join("");
    } else {
      hlWrap.hidden = true;
      hlWrap.innerHTML = "";
    }
  }

  function armarChipsGrupo(contenedorId, filaId, campo, opciones) {
    var fila = byId(filaId);
    var cont = byId(contenedorId);
    if (!fila || !cont) return;
    if (!opciones || opciones.length <= 1) {
      fila.hidden = true;
      cont.innerHTML = "";
      return;
    }
    fila.hidden = false;
    var items = (state.galeria && state.galeria.items) || [];
    var totalBase = 0;
    for (var i = 0; i < items.length; i++) {
      if (itemCoincide(items[i], campo)) totalBase++;
    }
    var actual = state.filtros[campo] || "";
    var html = [
      '<button type="button" class="chip' +
        (actual === "" ? " active" : "") +
        '" data-filter="' +
        esc(campo) +
        '" data-val="">Todas <span class="n">' +
        totalBase +
        "</span></button>"
    ];
    for (var j = 0; j < opciones.length; j++) {
      var op = opciones[j];
      var cnt = 0;
      for (var k = 0; k < items.length; k++) {
        if (items[k][campo] === op.id && itemCoincide(items[k], campo)) cnt++;
      }
      var act = actual === op.id ? " active" : "";
      html.push(
        '<button type="button" class="chip' +
          act +
          '" data-filter="' +
          esc(campo) +
          '" data-val="' +
          esc(op.id) +
          '">' +
          esc(op.label) +
          ' <span class="n">' +
          cnt +
          "</span></button>"
      );
    }
    cont.innerHTML = html.join("");
  }

  function pintarFiltros() {
    var g = state.galeria;
    if (!g) return;
    var etq = g.etiquetas_filtros || {};
    byId("lblSeccion").textContent = etq.seccion || "Sección";
    byId("lblMarca").textContent = etq.marca || "Marca";
    byId("lblPrenda").textContent = etq.prenda || "Prenda";
    byId("lblModelo").textContent = etq.modelo || "Modelo";

    var secs = (g.secciones || []).map(function (s) {
      return { id: s.id, label: s.titulo };
    });
    var marcas = (g.marcas || []).map(function (m) {
      return { id: m, label: m };
    });
    var prendas = (g.prendas || []).map(function (p) {
      return { id: p, label: p };
    });
    var modelos = (g.modelos || []).map(function (m) {
      return { id: m, label: m };
    });

    armarChipsGrupo("secChips", "secFilterRow", "seccion", secs);
    armarChipsGrupo("marcaChips", "marcaFilterRow", "marca", marcas);
    armarChipsGrupo("prendaChips", "prendaFilterRow", "prenda", prendas);
    armarChipsGrupo("modeloChips", "modeloFilterRow", "modelo", modelos);

    var hayFiltro = Boolean(
      state.filtros.seccion ||
        state.filtros.marca ||
        state.filtros.prenda ||
        state.filtros.modelo ||
        state.filtros.q
    );
    byId("resetBtn").hidden = !hayFiltro;
  }

  function renderTarjetaHtml(it, posFiltrado) {
    var fotos = it.fotos || [];
    var fIdx = state.fotoIdxPorItem[it.id] || 0;
    if (fIdx >= fotos.length) fIdx = 0;
    var foto = fotos[fIdx] || { src: "", epigrafe: "" };
    var multi = fotos.length > 1;

    var thumbsHtml = "";
    if (multi) {
      thumbsHtml =
        '<div class="card-thumbs">' +
        fotos
          .map(function (f, idx) {
            var cls = "thumb-btn" + (idx === fIdx ? " active" : "");
            return (
              '<button type="button" class="' +
              cls +
              '" data-act="thumb" data-id="' +
              esc(it.id) +
              '" data-fidx="' +
              idx +
              '" title="' +
              esc(f.epigrafe || "Foto " + (idx + 1)) +
              '"><img src="' +
              esc(f.src) +
              '" loading="lazy" alt=""></button>'
            );
          })
          .join("") +
        "</div>";
    }

    var secTit = etiquetaSeccion(it.seccion);
    var badges = [];
    if (secTit) {
      badges.push('<span class="badge ' + claseSeccion(it.seccion) + '">' + esc(secTit) + "</span>");
    }
    badges.push('<span class="badge ' + claseMarca(it.marca) + '">' + esc(it.marca) + "</span>");
    var clsPrenda = claseEnvioOModelo(it.prenda);
    badges.push('<span class="badge' + (clsPrenda ? " " + clsPrenda : "") + '">' + esc(it.prenda) + "</span>");
    if (it.modelo) {
      var clsMod = claseEnvioOModelo(it.modelo);
      badges.push('<span class="badge' + (clsMod ? " " + clsMod : "") + '">' + esc(it.modelo) + "</span>");
    }
    if (it.uso) {
      badges.push('<span class="badge wear">' + esc(it.uso) + "</span>");
    }

    var tagsHtml = "";
    if (it.tags && it.tags.length) {
      tagsHtml =
        '<div class="tags-row">' +
        it.tags
          .map(function (t) {
            return '<span class="tag-mini">' + esc(t) + "</span>";
          })
          .join("") +
        "</div>";
    }

    var fuentesHtml = renderFuentesHtml(it.fuentes, false);

    return (
      '<article class="card" data-item-id="' +
      esc(it.id) +
      '" data-pos="' +
      posFiltrado +
      '">' +
      '<div class="card-media">' +
      '<div class="card-media-bg" style="background-image:url(\'' +
      esc(foto.src) +
      "')\"></div>" +
      '<span class="card-counter">' +
      (fIdx + 1) +
      " / " +
      fotos.length +
      "</span>" +
      '<button type="button" class="card-expand" data-act="open" data-pos="' +
      posFiltrado +
      '">⤢ Ampliar</button>' +
      (multi
        ? '<button type="button" class="card-arrow prev" data-act="prev" data-id="' +
          esc(it.id) +
          '" aria-label="Foto anterior">‹</button>' +
          '<button type="button" class="card-arrow next" data-act="next" data-id="' +
          esc(it.id) +
          '" aria-label="Siguiente foto">›</button>'
        : "") +
      '<img class="card-img" src="' +
      esc(foto.src) +
      '" alt="' +
      esc(foto.epigrafe || it.titulo) +
      '" loading="lazy" data-act="open" data-pos="' +
      posFiltrado +
      '">' +
      "</div>" +
      '<div class="card-caption">' +
      esc(foto.epigrafe || it.titulo) +
      "</div>" +
      thumbsHtml +
      '<div class="card-body">' +
      '<div class="badges-row">' +
      badges.join("") +
      "</div>" +
      '<h2 class="card-title">' +
      resaltarCodigoInline(it.titulo) +
      "</h2>" +
      '<p class="card-nota">' +
      resaltarCodigoInline(it.nota) +
      "</p>" +
      (it.detalle ? '<p class="card-detalle">' + resaltarCodigoInline(it.detalle) + "</p>" : "") +
      tagsHtml +
      '<div class="sources-row">' +
      fuentesHtml +
      "</div>" +
      "</div>" +
      "</article>"
    );
  }

  function aplicarFiltrosYPintar() {
    var g = state.galeria;
    if (!g) return;
    var items = g.items || [];
    var out = [];
    var fotosVisibles = 0;
    for (var i = 0; i < items.length; i++) {
      if (itemCoincide(items[i], "")) {
        out.push(items[i]);
        fotosVisibles += (items[i].fotos || []).length;
      }
    }
    state.filtrados = out;
    pintarFiltros();

    byId("countInfo").textContent =
      "Mostrando " + out.length + " de " + items.length + " casos · " + fotosVisibles + " fotos";

    var grid = byId("cardsGrid");
    var empty = byId("emptyState");
    if (!out.length) {
      grid.innerHTML = "";
      empty.hidden = false;
    } else {
      empty.hidden = true;
      grid.innerHTML = out
        .map(function (it, idx) {
          return renderTarjetaHtml(it, idx);
        })
        .join("");
    }
    sincronizarUrl();
  }

  function actualizarFotoTarjeta(itemId, nuevoIdx) {
    var pos = -1;
    for (var i = 0; i < state.filtrados.length; i++) {
      if (state.filtrados[i].id === itemId) {
        pos = i;
        break;
      }
    }
    if (pos < 0) return;
    var it = state.filtrados[pos];
    var total = (it.fotos || []).length;
    if (!total) return;
    var idx = ((nuevoIdx % total) + total) % total;
    state.fotoIdxPorItem[itemId] = idx;

    var grid = byId("cardsGrid");
    var cardEl = grid.querySelector('[data-item-id="' + itemId + '"]');
    if (!cardEl) return;
    var tmp = document.createElement("div");
    tmp.innerHTML = renderTarjetaHtml(it, pos);
    if (tmp.firstElementChild) {
      cardEl.replaceWith(tmp.firstElementChild);
    }
  }

  function pintarVisor() {
    if (!state.visor.abierto || !state.filtrados.length) return;
    var it = state.filtrados[state.visor.itemPos];
    if (!it) return;
    var fotos = it.fotos || [];
    if (state.visor.fotoPos >= fotos.length) state.visor.fotoPos = 0;
    var foto = fotos[state.visor.fotoPos] || { src: "", epigrafe: "" };

    byId("visorTitle").innerHTML = resaltarCodigoInline(it.titulo);
    byId("visorCounter").textContent =
      "Foto " +
      (state.visor.fotoPos + 1) +
      "/" +
      fotos.length +
      " · Caso " +
      (state.visor.itemPos + 1) +
      "/" +
      state.filtrados.length;

    var img = byId("visorImg");
    img.src = foto.src;
    img.alt = foto.epigrafe || it.titulo;

    var wrap = byId("visorImgWrap");
    if (state.visor.zoom) {
      wrap.classList.add("zoomed");
      byId("visorZoomBtn").textContent = "Ajustar 1x";
    } else {
      wrap.classList.remove("zoomed");
      byId("visorZoomBtn").textContent = "Zoom 1.8x";
    }

    byId("visorPrevFoto").style.display = fotos.length > 1 ? "flex" : "none";
    byId("visorNextFoto").style.display = fotos.length > 1 ? "flex" : "none";
    byId("visorCaption").textContent = foto.epigrafe || "";

    byId("visorThumbs").innerHTML =
      fotos.length > 1
        ? fotos
            .map(function (f, idx) {
              var cls = "thumb-btn" + (idx === state.visor.fotoPos ? " active" : "");
              return (
                '<button type="button" class="' +
                cls +
                '" data-vfoto="' +
                idx +
                '"><img src="' +
                esc(f.src) +
                '" alt=""></button>'
              );
            })
            .join("")
        : "";

    var secTit = etiquetaSeccion(it.seccion);
    var bHtml = [];
    if (secTit) bHtml.push('<span class="badge ' + claseSeccion(it.seccion) + '">' + esc(secTit) + "</span>");
    bHtml.push('<span class="badge ' + claseMarca(it.marca) + '">' + esc(it.marca) + "</span>");
    var vClsPrenda = claseEnvioOModelo(it.prenda);
    bHtml.push('<span class="badge' + (vClsPrenda ? " " + vClsPrenda : "") + '">' + esc(it.prenda) + "</span>");
    if (it.modelo) {
      var vClsMod = claseEnvioOModelo(it.modelo);
      bHtml.push('<span class="badge' + (vClsMod ? " " + vClsMod : "") + '">' + esc(it.modelo) + "</span>");
    }
    if (it.uso) bHtml.push('<span class="badge wear">' + esc(it.uso) + "</span>");
    byId("visorBadges").innerHTML = bHtml.join("");

    byId("visorNota").innerHTML = resaltarCodigoInline(it.nota || "");
    byId("visorDetalle").innerHTML = resaltarCodigoInline(it.detalle || "");
    byId("visorSources").innerHTML = renderFuentesHtml(it.fuentes, true);
  }

  function abrirVisor(posFiltrado, fotoPos) {
    if (!state.filtrados.length) return;
    var p = Math.max(0, Math.min(state.filtrados.length - 1, Number(posFiltrado || 0)));
    var it = state.filtrados[p];
    state.visor.abierto = true;
    state.visor.itemPos = p;
    state.visor.fotoPos = fotoPos != null ? fotoPos : state.fotoIdxPorItem[it.id] || 0;
    state.visor.zoom = false;
    byId("visorModal").hidden = false;
    document.body.style.overflow = "hidden";
    pintarVisor();
  }

  function cerrarVisor() {
    if (!state.visor.abierto) return;
    state.visor.abierto = false;
    state.visor.zoom = false;
    byId("visorModal").hidden = true;
    document.body.style.overflow = "";
  }

  function moverFotoVisor(delta) {
    if (!state.visor.abierto) return;
    var it = state.filtrados[state.visor.itemPos];
    if (!it || !it.fotos || !it.fotos.length) return;
    var tot = it.fotos.length;
    state.visor.fotoPos = ((state.visor.fotoPos + delta) % tot + tot) % tot;
    state.fotoIdxPorItem[it.id] = state.visor.fotoPos;
    state.visor.zoom = false;
    pintarVisor();
  }

  function moverCasoVisor(delta) {
    if (!state.visor.abierto || !state.filtrados.length) return;
    var tot = state.filtrados.length;
    state.visor.itemPos = ((state.visor.itemPos + delta) % tot + tot) % tot;
    var it = state.filtrados[state.visor.itemPos];
    state.visor.fotoPos = state.fotoIdxPorItem[it.id] || 0;
    state.visor.zoom = false;
    pintarVisor();
  }

  function cargarGaleria(slug, conservarFiltros) {
    var gals = (state.index && state.index.galerias) || [];
    var meta = null;
    for (var i = 0; i < gals.length; i++) {
      if (gals[i].slug === slug) {
        meta = gals[i];
        break;
      }
    }
    if (!meta && gals.length) meta = gals[0];
    if (!meta) return Promise.resolve();

    state.slug = meta.slug;
    if (!conservarFiltros) {
      state.filtros = { seccion: "", marca: "", prenda: "", modelo: "", q: "" };
      var inp = byId("searchInp");
      if (inp) inp.value = "";
    }
    pintarSelectorColecciones();

    var ruta = meta.ruta_json || "galerias/" + meta.slug + "/galeria.json";
    return fetch(ruta + "?v=" + Date.now(), { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status + " al leer " + ruta);
        return r.json();
      })
      .then(function (doc) {
        state.galeria = doc;
        state.fotoIdxPorItem = {};
        pintarHero();
        aplicarFiltrosYPintar();
      })
      .catch(function (err) {
        toast("Error cargando galería: " + err.message);
      });
  }

  function iniciarDatos() {
    byId("authGate").hidden = true;
    byId("appShell").hidden = false;
    return fetch("galerias/index.json?v=" + Date.now(), { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("No se pudo cargar galerias/index.json");
        return r.json();
      })
      .then(function (idx) {
        state.index = idx;
        var inicial = state.slug || idx.default || ((idx.galerias || [])[0] && idx.galerias[0].slug) || "";
        return cargarGaleria(inicial, true);
      })
      .catch(function (err) {
        byId("statsTxt").textContent = "sin índice";
        toast(err.message);
      });
  }

  function registrarEventos() {
    byId("claveForm").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var c = (byId("claveInp").value || "").trim();
      if (!c) return;
      byId("authErr").textContent = "Verificando clave…";
      descifrarClave(c)
        .then(function (tok) {
          byId("claveInp").value = "";
          byId("authErr").textContent = "";
          try {
            localStorage.setItem(TOKEN_KEY, tok);
          } catch (e) {}
          iniciarDatos();
        })
        .catch(function () {
          byId("authErr").textContent = "Clave incorrecta.";
        });
    });

    byId("tokForm").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var t = (byId("tokInp").value || "").trim();
      if (!t) return;
      byId("tokInp").value = "";
      byId("authErr").textContent = "";
      try {
        localStorage.setItem(TOKEN_KEY, t);
      } catch (e) {}
      iniciarDatos();
    });

    byId("colSelect").addEventListener("change", function (ev) {
      cerrarVisor();
      cargarGaleria(ev.target.value, false);
    });

    byId("colTabs").addEventListener("click", function (ev) {
      var btn = ev.target.closest("[data-col]");
      if (!btn) return;
      var s = btn.getAttribute("data-col");
      if (s && s !== state.slug) {
        cerrarVisor();
        cargarGaleria(s, false);
      }
    });

    document.querySelector(".filters-panel").addEventListener("click", function (ev) {
      var chip = ev.target.closest(".chip[data-filter]");
      if (!chip) return;
      var campo = chip.getAttribute("data-filter");
      var val = chip.getAttribute("data-val") || "";
      state.filtros[campo] = state.filtros[campo] === val ? "" : val;
      aplicarFiltrosYPintar();
    });

    byId("searchInp").addEventListener("input", function (ev) {
      state.filtros.q = (ev.target.value || "").trim();
      aplicarFiltrosYPintar();
    });

    function limpiarFiltros() {
      state.filtros = { seccion: "", marca: "", prenda: "", modelo: "", q: "" };
      byId("searchInp").value = "";
      aplicarFiltrosYPintar();
    }

    byId("resetBtn").addEventListener("click", limpiarFiltros);
    byId("emptyResetBtn").addEventListener("click", limpiarFiltros);

    byId("copyLinkBtn").addEventListener("click", function () {
      var u = window.location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(u).then(
          function () {
            toast("Enlace copiado al portapapeles");
          },
          function () {
            toast(u);
          }
        );
      } else {
        toast(u);
      }
    });

    var bAuto = byId("viewAutoBtn");
    var bXl = byId("viewXlBtn");
    if (bAuto) {
      bAuto.addEventListener("click", function () {
        aplicarDensidad("auto", true);
      });
    }
    if (bXl) {
      bXl.addEventListener("click", function () {
        aplicarDensidad("xl", true);
      });
    }

    byId("cardsGrid").addEventListener("click", function (ev) {
      var t = ev.target.closest("[data-act]");
      if (!t) return;
      var act = t.getAttribute("data-act");
      if (act === "open") {
        abrirVisor(Number(t.getAttribute("data-pos") || 0));
      } else if (act === "prev" || act === "next") {
        var id = t.getAttribute("data-id");
        var cur = state.fotoIdxPorItem[id] || 0;
        actualizarFotoTarjeta(id, cur + (act === "next" ? 1 : -1));
      } else if (act === "thumb") {
        actualizarFotoTarjeta(t.getAttribute("data-id"), Number(t.getAttribute("data-fidx") || 0));
      }
    });

    byId("visorCloseBtn").addEventListener("click", cerrarVisor);
    byId("visorPrevFoto").addEventListener("click", function () {
      moverFotoVisor(-1);
    });
    byId("visorNextFoto").addEventListener("click", function () {
      moverFotoVisor(1);
    });
    byId("visorPrevItem").addEventListener("click", function () {
      moverCasoVisor(-1);
    });
    byId("visorNextItem").addEventListener("click", function () {
      moverCasoVisor(1);
    });

    function alternarZoom() {
      state.visor.zoom = !state.visor.zoom;
      pintarVisor();
    }
    byId("visorZoomBtn").addEventListener("click", alternarZoom);
    byId("visorImg").addEventListener("click", alternarZoom);

    byId("visorThumbs").addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-vfoto]");
      if (!b) return;
      state.visor.fotoPos = Number(b.getAttribute("data-vfoto") || 0);
      var it = state.filtrados[state.visor.itemPos];
      if (it) state.fotoIdxPorItem[it.id] = state.visor.fotoPos;
      state.visor.zoom = false;
      pintarVisor();
    });

    byId("visorModal").addEventListener("click", function (ev) {
      if (ev.target === byId("visorModal")) cerrarVisor();
    });

    document.addEventListener("keydown", function (ev) {
      if (!state.visor.abierto) return;
      if (ev.key === "Escape") {
        ev.preventDefault();
        cerrarVisor();
      } else if (ev.key === "ArrowLeft") {
        ev.preventDefault();
        moverFotoVisor(-1);
      } else if (ev.key === "ArrowRight") {
        ev.preventDefault();
        moverFotoVisor(1);
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        moverCasoVisor(-1);
      } else if (ev.key === "ArrowDown") {
        ev.preventDefault();
        moverCasoVisor(1);
      }
    });
  }

  function arrancar() {
    var guardada = "auto";
    try {
      var d = (localStorage.getItem(DENSITY_KEY) || "").trim();
      if (d === "xl" || d === "auto") guardada = d;
    } catch (e) {}
    var qs = new URLSearchParams(window.location.search || "");
    if (qs.get("vista") === "xl") guardada = "xl";
    aplicarDensidad(guardada, false);
    leerParamsIniciales();
    registrarEventos();
    if (obtenerToken()) {
      iniciarDatos();
    } else {
      byId("appShell").hidden = true;
      byId("authGate").hidden = false;
      byId("statsTxt").textContent = "requiere sesión";
    }
  }

  window.__flosGaleria = {
    state: state,
    cargarGaleria: cargarGaleria,
    aplicarFiltrosYPintar: aplicarFiltrosYPintar,
    aplicarDensidad: aplicarDensidad,
    abrirVisor: abrirVisor,
    cerrarVisor: cerrarVisor
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", arrancar);
  } else {
    arrancar();
  }
})();
