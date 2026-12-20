// Estado base, constantes de configuracion y helpers de temas/layout/bus del board FLOS
// (Ola 1 modularizacion, orden 7353).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Expone `window.FlosEstado` para inicializar y compartir el estado base del shell.
(function (root) {
  "use strict";

  // ---------- constantes de identidad y API ----------
  var REPO = "facundopichetto/agente-buzon";
  var QUIEN_F = "f";
  var QUIEN_AGENTE = "flaudio";
  var ISSUE_DEFAULT = 1;
  var MARCA = "<!--agente-->";
  var API = "https://api.github.com";

  // ---------- constantes de pestanas, clones y temas ----------
  var TEMAS_MIGRADAS = {"board": "flos#12"};
  var CLON_VIS_DEFAULT = {"flos#12": "f/board"};
  var AUTO = "auto";
  var ETIQUETA = {auto: "general"};
  var RE_TEMA = /^\s*tema\s+([\w\/#-]+)\s*:\s*/i;
  var RE_CLON = /^(.+?)#(\d+)$/;
  var CLON_VIS_LS = "agente_clon_vis";
  var RE_CRUDO = /^(status|estado|pausa|segu[ií]|log|cola|[oó]rdenes|ordenes|propuestas|avisos|reinicia|reiniciar|cuenta(\s+\S+)?|op\s+\d+\s+[a-dA-D]|dale\s+\d+)$/i;

  // ---------- constantes de sincronizacion, layout y viewport ----------
  var TABS_ARCHIVO = "tabs.json";
  var TABS_DEBOUNCE = 1500;
  var TABS_MINIMO = 8000;
  var BORRA_DEBOUNCE = 1000;
  var CACHE_DEBOUNCE = 300;
  var BORRA_TOPE = 8000;
  var BORRA_VIDA = 172800000;
  var LLEG_TOPE = 400;
  var LLEG_FRESCA = 120000;
  var AVL_TOPE = 400;
  var SPLIT_MIN = 280;
  var VISTA_DEBOUNCE = 4000;
  var VISTA_VIDA = 604800000;
  var MQ_MOBILE = "(max-width:899px), (max-aspect-ratio: 1/1)";
  var TECLADO_MIN = 120;
  var CAPA_OPTICO_MAX = 0.8;

  // ---------- constantes de imagenes y visor ----------
  var IMG_DIM = "agente_img_dim";
  var IMG_CACHE = "claudio-ig-fotos-v1";
  var IMG_REINTENTOS_MS = [4000, 10000, 20000];
  var VZ_MAX = 5;
  var VZ_DOBLE_MS = 300;

  // ---------- glifos y svg base del molde de modales ----------
  var GLIFOS = {
    no: ["\u2715", "no va"],
    maybe: ["-_-", "maybe"],
    queda: ["\uD83D\uDD25", "queda"],
    atras: ["\u2190", "back"],
    bajar: ["\u2193", "baja de lista"],
    igual: ["=", "queda igual"],
    subir: ["\u2191", "sube de lista"],
    follow: ["+", "le mando el follow"],
    mujer: ["\u2640", "es una mujer"],
    varon: ["\u2642", "es un var\u00f3n"],
    nose: ["?", "no se puede decidir"]
  };
  var SVG_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6 18 18"/><path d="M18 6 6 18"/></svg>';

  // ---------- configuracion base de widgets ----------
  var WSETS_DEBOUNCE = 1200;
  var WSETS = {
    server:      [{k: "log", et: "mostrar el log", tipo: "bool", def: true}],
    salud:       [{k: "solo_problemas", et: "solo rojo y amarillo", tipo: "bool", def: false}],
    gasto:       [{k: "cuentas", et: "cuentas", tipo: "opciones", def: "todas", ops: ["todas"]}],
    agent:       [{k: "cola", et: "mostrar la cola", tipo: "bool", def: true}],
    tickets_cx:  [],
    tickets_mvp: [{k: "estado", et: "filtro de estado", tipo: "opciones", def: "abiertos", ops: ["abiertos"]}],
    tickets_qa:  [{k: "estado", et: "filtro de estado", tipo: "opciones", def: "abiertos", ops: ["abiertos"]}],
    propuestas:  [{k: "tema", et: "filtro de tema", tipo: "opciones", def: "todos", ops: ["todos"]}],
    podcast:     [{k: "abierto", et: "abierto por default", tipo: "bool", def: false}],
    dj:          [{k: "cola", et: "mostrar la cola", tipo: "bool", def: true}],
    mail:        [{k: "pendientes", et: "mostrar los pendientes", tipo: "bool", def: true}],
    que_ver:     [{k: "fuentes", et: "fuentes", tipo: "opciones", def: "todas", ops: ["todas"]},
                  {k: "por_fuente", et: "cu\u00e1ntas por fuente", tipo: "opciones", def: 2, ops: [1, 2, 3]},
                  {k: "solo_nuevos", et: "solo lo nuevo", tipo: "bool", def: false},
                  {k: "falta_login", et: "avisar que fuente falta", tipo: "bool", def: true}],
    igcola:      [{k: "hechas", et: "mostrar las que ya salieron", tipo: "bool", def: true}],
    madrugada:   [{k: "filas", et: "cu\u00e1ntas filas", tipo: "opciones", def: 0, ops: [0, 3, 5, 10]}],
    inversiones: [], standup: [],
    verificaciones: [], sombra: []
  };
  var WIDGETS_FUERA = {oportunidades: 1, decided: 1, tickets: 1, cadenas: 1};
  var WIDGETS_ALIAS = {usage: "gasto"};
  var WSETS_COMUNES = [
    {k: "plegado", et: "plegado por default", tipo: "bool", def: false},
    {k: "filas", et: "filas visibles", tipo: "opciones", def: 0, ops: [0, 3, 5, 8, 12]},
    {k: "oculto", et: "ocultar este widget", tipo: "bool", def: false}
  ];
  var TEMA_WIDGET = {
    server: "server", salud: "flos", gasto: "flos", agent: "flos", cola: "flos", verificaciones: "awtomic/qa",
    tickets_cx: "awtomic", tickets_mvp: "awtomic", tickets_qa: "awtomic/qa", sombra: "flos",
    propuestas: "flos", podcast: "podcast", dj: "fuzzer", mail: "fuzzer",
    que_ver: "personal", salud_personal: "personal"
  };
  var ESC_CHARS = 300;

  // ---------- helpers seguros de localStorage ----------
  function leerLocalJson(clave, defecto) {
    try {
      var raw = localStorage.getItem(clave);
      if (!raw) return defecto;
      var parsed = JSON.parse(raw);
      return (parsed && typeof parsed === "object") ? parsed : defecto;
    } catch (x) {
      return defecto;
    }
  }

  function guardarLocalJson(clave, valor) {
    try { localStorage.setItem(clave, JSON.stringify(valor)); return true; }
    catch (x) { return false; }
  }

  function obtenerDispositivoId() {
    try {
      var d = localStorage.getItem("agente_dispositivo");
      if (!d) {
        d = Math.random().toString(36).slice(2, 8);
        localStorage.setItem("agente_dispositivo", d);
      }
      return d;
    } catch (x) {
      return Math.random().toString(36).slice(2, 8);
    }
  }

  function leerIssueInicial(defecto) {
    var base = defecto || ISSUE_DEFAULT;
    try { return parseInt(localStorage.getItem("agente_issue"), 10) || base; }
    catch (x) { return base; }
  }

  function leerClonVisInicial() {
    return leerLocalJson(CLON_VIS_LS, {});
  }

  function leerImgDimInicial() {
    return leerLocalJson(IMG_DIM, {});
  }

  function clonarMapa(obj) {
    var out = {};
    if (obj && typeof obj === "object") {
      for (var k in obj) if (Object.prototype.hasOwnProperty.call(obj, k)) out[k] = obj[k];
    }
    return out;
  }

  // Crea el estado base mutable inicial del shell (un objeto limpio por arranque)
  function crearEstadoBase() {
    return {
      issue: leerIssueInicial(ISSUE_DEFAULT),
      dispositivo: obtenerDispositivoId(),
      tabs: ["flos", AUTO],
      activo: "flos",
      layoutTs: 0,
      layoutBaseTs: 0,
      tabsAbiertas: {},
      tabsCerradas: {},
      borradores: {},
      vistas: {},
      avLeidos: {},
      llegadas: {},
      split: null,
      wsets: {},
      ordenW: {ids: [], ts: 0},
      clavesW: [],
      clones: [],
      clonInfo: {},
      clonVis: leerClonVisInicial(),
      temasMigradas: clonarMapa(TEMAS_MIGRADAS),
      imgDim: leerImgDimInicial(),
      msgs: [],
      msgsHist: {},
      msgsCom: [],
      msgsVivos: []
    };
  }

  // ---------- helpers puros de widgets y layout ----------
  function widgetFuera(c) {
    return !!WIDGETS_FUERA[c];
  }

  function claveW(c) {
    return WIDGETS_ALIAS[c] || c;
  }

  function firmaLayout(L) {
    return JSON.stringify([L.tabs, L.activo]);
  }

  // ---------- bus de eventos de stream (pub/sub liviano) ----------
  function crearBusStream() {
    var listeners = [];
    function notificar(evento, detalle) {
      if (!listeners.length) return;
      for (var i = 0; i < listeners.length; i++) {
        try { listeners[i](evento, detalle); } catch (x) {}
      }
    }
    function suscribir(fn) {
      if (typeof fn !== "function") return function () {};
      if (listeners.indexOf(fn) < 0) listeners.push(fn);
      return function () {
        var idx = listeners.indexOf(fn);
        if (idx >= 0) listeners.splice(idx, 1);
      };
    }
    return {notificar: notificar, suscribir: suscribir, listeners: listeners};
  }

  // ---------- gestor de temas, alias, clasificador y saneo de layout ----------
  function crearGestorTemas(cfg) {
    var TEMAS = cfg.TEMAS || [];
    var PRIORIDAD = cfg.PRIORIDAD || [];
    var MODOS_TAB = cfg.MODOS_TAB || [];
    var PROVEEDORES_TAB = cfg.PROVEEDORES_TAB || [];
    var ALIAS = cfg.ALIAS || {};
    var PALABRAS = cfg.PALABRAS || {};
    var migradas = cfg.TEMAS_MIGRADAS || {};
    var auto = cfg.AUTO || AUTO;

    var _re = {};
    for (var t in PALABRAS) {
      if (Object.prototype.hasOwnProperty.call(PALABRAS, t)) {
        _re[t] = PALABRAS[t].map(function (p) {
          return new RegExp("(^|[^\\w])(?:" + p + ")($|[^\\w])", "i");
        });
      }
    }

    function normTema(x) {
      x = (x || "").trim().toLowerCase();
      var m = RE_CLON.exec(x);
      if (!m) {
        var a = (ALIAS && ALIAS[x]) || x;
        return (migradas && migradas[a]) || a;
      }
      return ((ALIAS && ALIAS[m[1]]) || m[1]) + "#" + parseInt(m[2], 10);
    }

    function esClon(x) { return RE_CLON.test(normTema(x)); }
    function baseTema(x) { var m = RE_CLON.exec(normTema(x)); return m ? m[1] : normTema(x); }
    function clonN(x) { var m = RE_CLON.exec(normTema(x)); return m ? parseInt(m[2], 10) : 0; }
    function padreTema(x) { x = normTema(x); return esClon(x) ? x : x.split("/")[0]; }
    function esProveedorTab(x) { return PROVEEDORES_TAB.indexOf(normTema(x)) >= 0; }
    function esModo(x) { return MODOS_TAB.indexOf(normTema(x)) >= 0; }

    function esTema(x) {
      x = normTema(x);
      if (TEMAS.indexOf(x) >= 0) return true;
      return esClon(x) && TEMAS.indexOf(baseTema(x)) >= 0 && !esProveedorTab(baseTema(x));
    }

    function clonable(x) {
      return x && x !== auto && !esClon(x) && TEMAS.indexOf(normTema(x)) >= 0 &&
             !esProveedorTab(x) && !esModo(x);
    }

    function esDirectTab(x) {
      return baseTema(x) === "direct";
    }

    function porPalabras(txt) {
      var puntajes = {}, mejor = 0;
      for (var k in _re) {
        if (!Object.prototype.hasOwnProperty.call(_re, k)) continue;
        var n = 0;
        _re[k].forEach(function (r) { if (r.test(txt || "")) n++; });
        puntajes[k] = n;
        if (n > mejor) mejor = n;
      }
      if (!mejor) return null;
      for (var i = 0; i < PRIORIDAD.length; i++) {
        if (puntajes[PRIORIDAD[i]] === mejor) return PRIORIDAD[i];
      }
      return null;
    }

    function clasificar(txt) {
      var m = RE_TEMA.exec(txt || "");
      if (m && esTema(m[1])) return {tema: normTema(m[1]), fuente: "prefijo"};
      var k = porPalabras(txt);
      if (k) return {tema: normTema(k), fuente: "palabras"};
      return {tema: null, fuente: "default"};
    }

    function sanearLayout(L) {
      if (!L || !L.tabs || !L.tabs.length) return null;
      var ts = [];
      L.tabs.forEach(function (k) {
        k = k === auto ? auto : normTema(k);
        if ((esTema(k) || k === auto) && ts.indexOf(k) < 0) ts.push(k);
      });
      if (!ts.length) return null;
      MODOS_TAB.forEach(function (m) {
        if (ts.indexOf(m) < 0) ts.splice(Math.max(0, ts.indexOf(auto) < 0 ? ts.length : ts.indexOf(auto)), 0, m);
      });
      var a = L.activo || (L.paneles || [])[0] || ts[0];
      a = a === auto ? auto : normTema(a);
      if (ts.indexOf(a) < 0) a = ts[0];
      return {tabs: ts, activo: a};
    }

    return {
      normTema: normTema,
      esClon: esClon,
      baseTema: baseTema,
      clonN: clonN,
      padreTema: padreTema,
      esTema: esTema,
      esProveedorTab: esProveedorTab,
      clonable: clonable,
      esDirectTab: esDirectTab,
      esModo: esModo,
      porPalabras: porPalabras,
      clasificar: clasificar,
      sanearLayout: sanearLayout
    };
  }

  root.FlosEstado = {
    REPO: REPO,
    QUIEN_F: QUIEN_F,
    QUIEN_AGENTE: QUIEN_AGENTE,
    ISSUE_DEFAULT: ISSUE_DEFAULT,
    MARCA: MARCA,
    API: API,
    TEMAS_MIGRADAS: TEMAS_MIGRADAS,
    CLON_VIS_DEFAULT: CLON_VIS_DEFAULT,
    AUTO: AUTO,
    ETIQUETA: ETIQUETA,
    RE_TEMA: RE_TEMA,
    RE_CLON: RE_CLON,
    CLON_VIS_LS: CLON_VIS_LS,
    RE_CRUDO: RE_CRUDO,
    TABS_ARCHIVO: TABS_ARCHIVO,
    TABS_DEBOUNCE: TABS_DEBOUNCE,
    TABS_MINIMO: TABS_MINIMO,
    BORRA_DEBOUNCE: BORRA_DEBOUNCE,
    CACHE_DEBOUNCE: CACHE_DEBOUNCE,
    BORRA_TOPE: BORRA_TOPE,
    BORRA_VIDA: BORRA_VIDA,
    LLEG_TOPE: LLEG_TOPE,
    LLEG_FRESCA: LLEG_FRESCA,
    AVL_TOPE: AVL_TOPE,
    SPLIT_MIN: SPLIT_MIN,
    VISTA_DEBOUNCE: VISTA_DEBOUNCE,
    VISTA_VIDA: VISTA_VIDA,
    MQ_MOBILE: MQ_MOBILE,
    TECLADO_MIN: TECLADO_MIN,
    CAPA_OPTICO_MAX: CAPA_OPTICO_MAX,
    IMG_DIM: IMG_DIM,
    IMG_CACHE: IMG_CACHE,
    IMG_REINTENTOS_MS: IMG_REINTENTOS_MS,
    VZ_MAX: VZ_MAX,
    VZ_DOBLE_MS: VZ_DOBLE_MS,
    GLIFOS: GLIFOS,
    SVG_X: SVG_X,
    WSETS_DEBOUNCE: WSETS_DEBOUNCE,
    WSETS: WSETS,
    WIDGETS_FUERA: WIDGETS_FUERA,
    WIDGETS_ALIAS: WIDGETS_ALIAS,
    WSETS_COMUNES: WSETS_COMUNES,
    TEMA_WIDGET: TEMA_WIDGET,
    ESC_CHARS: ESC_CHARS,
    leerLocalJson: leerLocalJson,
    guardarLocalJson: guardarLocalJson,
    obtenerDispositivoId: obtenerDispositivoId,
    leerIssueInicial: leerIssueInicial,
    leerClonVisInicial: leerClonVisInicial,
    leerImgDimInicial: leerImgDimInicial,
    crearEstadoBase: crearEstadoBase,
    widgetFuera: widgetFuera,
    claveW: claveW,
    firmaLayout: firmaLayout,
    crearBusStream: crearBusStream,
    crearGestorTemas: crearGestorTemas
  };
})(typeof window !== "undefined" ? window : globalThis);
