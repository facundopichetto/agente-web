// Cajas A/B/C, acciones con contador, diferenciales, estado deducido, puntaje y oportunidades (Ola 2 modularizacion, orden 7362).
// Script clasico (sin import/export): funciona igual por file://, HTTP local y GitHub Pages.
// Se registra en window.FlosCajas y recibe sus dependencias del shell via crear(ctx).
(function (root) {
  "use strict";

  function crear(ctx) {
    // Constantes y referencias inmutables del shell
    var AUTO = ctx.AUTO, CITA_CHARS = ctx.CITA_CHARS, DISPOSITIVO = ctx.DISPOSITIVO, RE_AUD = ctx.RE_AUD, U = ctx.U, lista = ctx.lista;
    // Funciones compartidas del shell y modulos hermanos
    var _modeloVivoDeRol = ctx._modeloVivoDeRol, abiertasLimpias = ctx.abiertasLimpias, alEnviar = ctx.alEnviar, armarCopiar = ctx.armarCopiar, baseTema = ctx.baseTema, borradoresLimpios = ctx.borradoresLimpios;
    var cerradasLimpias = ctx.cerradasLimpias, ddmm = ctx.ddmm, deEstaTab = ctx.deEstaTab, diaBA = ctx.diaBA, diasAccionDe = ctx.diasAccionDe, esClon = ctx.esClon;
    var fecha = ctx.fecha, firmaEstado = ctx.firmaEstado, fmtTiempo = ctx.fmtTiempo, guardarCache = ctx.guardarCache, guardarCachePronto = ctx.guardarCachePronto, hhmmDe = ctx.hhmmDe;
    var horasDe = ctx.horasDe, lanFetch = ctx.lanFetch, layoutActual = ctx.layoutActual, limpiarLinksArchivoLineaWeb = ctx.limpiarLinksArchivoLineaWeb, llaveLlegada = ctx.llaveLlegada, llegadasLimpias = ctx.llegadasLimpias;
    var mandar = ctx.mandar, moldeBoton = ctx.moldeBoton, norm12 = ctx.norm12, normTema = ctx.normTema, normTramo = ctx.normTramo, ordenLimpio = ctx.ordenLimpio;
    var publicarTabs = ctx.publicarTabs, sinMarcaAudio = ctx.sinMarcaAudio, splitLimpio = ctx.splitLimpio, temaActivo = ctx.temaActivo, ticketDeTema = ctx.ticketDeTema, vistasLimpias = ctx.vistasLimpias;
    var votLan = ctx.votLan, wsetsLimpias = ctx.wsetsLimpias;

// ---------- cajas a/b/c (facundo, 2026-09-13) ----------
// el chat del daemon cierra con `OPCION A: ...` / `OPCION B: ...` / `OPCION C: ...` (1 a 3) cuando necesita
// algo de facundo, y guarda `opciones: [{letra, texto}]` en el jsonl y en `chat/<tema>.json`. las lineas
// OPCION no se pintan como texto: se ven como cajas. si la respuesta nombra una oportunidad (`op N`) con
// opciones reales en widgets.json, las cajas mandan `op N X` crudo (lo resuelve el daemon sin modelo).
var RE_OPCION = /^\s*(?:[-*]\s+)?\**OPCI[OÓ]N\s+([A-P])\**\s*[:)\.]\**\s*(\S.*)$/i;
var OPC_UMBRAL = 10;     // px: un dedo que se mueve mas que esto esta scrolleando, no eligiendo
// 1276: ms. un 2do toque sobre la misma caja antes de esto era el mismo doble click y no mandaba ni preguntaba.
// 2080 {diseno} punto 5: ahora el 2do clic es JUSTO lo que manda ("solo un clic selecciona, dos clicks un
// checkmark"), asi que la ventana baja de 600 a 60 ms y queda solo como antirrebote de un evento repetido; un
// doble click de verdad selecciona y manda. (`window.__opcDobleMs` lo pisa en las pruebas, que tocan seguido)
var OPC_DOBLE_MS = 60;
// cajas que no vencen (1168/1169): `opcHecho[clave] = {l: "AC", ts}` es lo ultimo que se hizo en ESTE dispositivo
// ("" = desmarcada con doble click). lo de los otros dispositivos se deduce de los mensajes de f (`estadoCaja`):
// `A: ...` sin cita cierra la caja mas reciente, con cita `> claudio hh:mm: ...` la caja de esa respuesta, y
// `me arrepentí: A: ...` la vuelve a abrir. gana el mas nuevo de los dos.
// 1202: un toque manda y marca. si la caja YA tiene marca, el toque no manda nada: pide confirmacion
// adentro de la caja tocada (`opcConf[clave] = {letra, tipo}`) y recien el tap en `si` manda.
var opcHecho = {}, opcConf = {}, cajaMsg = {}, opcRemoto = {}, opcLsActivo = false;
var OPC_REM_TOPE = 60;
function opcRemotasLimpias(){
  var ahora = Date.now(), ks = Object.keys(opcRemoto || {}).filter(function(k){
    var v = opcRemoto[k];
    return v && typeof v === "object" && typeof v.l === "string" && /^[A-P]{0,16}$/.test(v.l)
           && (+v.ts || 0) > 0 && ahora - (+v.g || +v.ts || 0) <= OPC_VIDA_MS;
  });
  if(!ks.length) return null;
  ks.sort(function(a, b){ return (+opcRemoto[b].ts || 0) - (+opcRemoto[a].ts || 0); });
  var out = {};
  ks.slice(0, OPC_REM_TOPE).forEach(function(k){
    var v = opcRemoto[k];
    var it = {l: v.l, ts: +v.ts || 0, g: +v.g || +v.ts || ahora, h: limpiarHoras(v.l, v.h)};
    if(v.oid && /^[a-z0-9]{4}$/i.test(String(v.oid))) it.oid = String(v.oid).toLowerCase();
    out[k] = it;
  });
  return out;
}
function registrarOpcRemota(k, reg){
  if(!k || !reg) return;
  opcRemoto[k] = reg;
  var m = cajaMsg[k];
  if(m){
    var oidR = m.opc_id ? String(m.opc_id).toLowerCase() : "";
    if(oidR) opcRemoto["id:" + oidR] = reg;
    if(m.texto) opcRemoto["h:" + llaveLlegada(m)] = oidR ? Object.assign({}, reg, {oid: oidR}) : reg;
  }
  guardarCachePronto(100);
  publicarTabs(true);
}
function recibirOpcRemotas(rem){
  if(!rem || typeof rem !== "object") return false;
  var tome = false, tengo = false, ahora = Date.now();
  Object.keys(rem).forEach(function(k){
    var r = rem[k];
    if(!r || typeof r !== "object" || typeof r.l !== "string" || !/^[A-P]{0,16}$/.test(r.l)) return;
    var tsR = +r.ts || 0;
    if(!tsR || ahora - (+r.g || tsR) > OPC_VIDA_MS) return;
    var mio = opcRemoto[k];
    if(!mio || tsR > (+mio.ts || 0)){
      var regR = {l: r.l, ts: tsR, g: +r.g || tsR, h: limpiarHoras(r.l, r.h)};
      if(r.oid && /^[a-z0-9]{4}$/i.test(String(r.oid))) regR.oid = String(r.oid).toLowerCase();
      opcRemoto[k] = regR;
      tome = true;
    } else if((+mio.ts || 0) > tsR){
      tengo = true;
    }
  });
  // podar opcRemoto con el mismo criterio de opcRemotasLimpias() antes de comparar contra rem:
  // si no, claves vencidas o arriba de OPC_REM_TOPE disparan "mio" en bucle infinito.
  var ksOpc = Object.keys(opcRemoto).filter(function(k){
    var v = opcRemoto[k];
    var ok = v && typeof v === "object" && typeof v.l === "string" && /^[A-P]{0,16}$/.test(v.l)
             && (+v.ts || 0) > 0 && ahora - (+v.g || +v.ts || 0) <= OPC_VIDA_MS;
    if(!ok) delete opcRemoto[k];
    return ok;
  });
  if(ksOpc.length > OPC_REM_TOPE){
    ksOpc.sort(function(a, b){ return (+opcRemoto[b].ts || 0) - (+opcRemoto[a].ts || 0); });
    ksOpc.slice(OPC_REM_TOPE).forEach(function(k){ delete opcRemoto[k]; });
  }
  Object.keys(opcRemoto).forEach(function(k){ if(!(k in rem)) tengo = true; });
  if(tome){
    if(!opcLsActivo){
      opcLsActivo = true;
      try{ if(localStorage.getItem("agente_opciones") === null) localStorage.setItem("agente_opciones", JSON.stringify(opcHecho)); }catch(x){}
    }
    guardarCache();
    if(typeof refrescarCajas === "function" && !ctx.renderando) refrescarCajas();
  }
  return tengo ? "mio" : tome ? "remoto" : "igual";
}
// 1212: el estado local de una caja no sobrevive mas de 24 h. cada vez que llega una respuesta nueva con
// cajas se purga `agente_opciones`: lo de mas de 24 h y lo que no es una clave/valor valido (basura vieja
// de versiones anteriores). `g` es cuando se guardo en ESTE dispositivo (para la purga); `ts` sigue siendo
// la precedencia contra lo deducido de los mensajes de f, y no se toca.
var OPC_VIDA_MS = 24 * 3600 * 1000;
function opcGuardado(v){ return v && typeof v === "object" ? (+v.g || 0) : 0; }
function opcValida(k, v){
  if(!k || typeof k !== "string" || !RE_CLAVE_OK.test(k)) return false;   // 1211: claves por posicion afuera
  if(typeof v === "string") return /^(-|[A-P]{1,16})$/.test(v);        // formato viejo (una letra o `-`)
  if(!v || typeof v !== "object" || Array.isArray(v)) return false;
  if(v.h !== undefined && (!v.h || typeof v.h !== "object" || Array.isArray(v.h))) return false;   // 1203
  return typeof v.l === "string" && /^[A-P]{0,16}$/.test(v.l);
}
var MS_2000 = 946684800000;   // piso: menos que esto no es una hora, es un indice
// 1203: las horas guardadas, limpias: solo letras marcadas y valores que son una fecha en ms
function limpiarHoras(letras, h){
  var out = {};
  String(letras || "").split("").forEach(function(l){
    var t = +(h || {})[l] || 0;
    if(t > MS_2000 && isFinite(t)) out[l] = t;     // una fecha de verdad (el `ts` de fallback no es una hora)
  });
  return out;
}
function purgarOpc(ahora){
  ahora = ahora || Date.now();
  var cambio = false;
  Object.keys(opcHecho).forEach(function(k){
    var v = opcHecho[k];
    if(!opcValida(k, v)){ delete opcHecho[k]; cambio = true; return; }
    var g = opcGuardado(v);
    if(!g){                       // guardada por una version sin fecha: se le pone la de hoy y vive 24 h mas
      opcHecho[k] = typeof v === "string" ? {l: v === "-" ? "" : v, ts: 1, g: ahora, h: {}}
                                          : {l: v.l, ts: +v.ts || 0, g: ahora, h: limpiarHoras(v.l, v.h)};
      cambio = true; return;
    }
    if(ahora - g > OPC_VIDA_MS){ delete opcHecho[k]; cambio = true; return; }
    var hl = limpiarHoras(v.l, v.h);                                   // 1203: horas de letras que ya no estan
    if(JSON.stringify(hl) !== JSON.stringify(v.h || {})){ v.h = hl; cambio = true; }
  });
  if(cambio) try{ localStorage.setItem("agente_opciones", JSON.stringify(opcHecho)); }catch(x){}
  return cambio;
}
// 1240 + 2026-12-15 {frontend-tonto}: el frontend SOLO renderiza lo que manda el servidor.
// Cero filtros destructivos duplicados de `guard_escritura.py`: no borra bloques ```, no borra tablas markdown,
// no quita negritas/títulos, no recorta prosa por cantidad de líneas ni filtra cajas con blocklists en JS.
var RE_CERCO = /^\s*(```|~~~)\s*([a-z0-9_-]{0,20})\s*$/i;
var RE_PREFIJO_CERCO_WEB = /^(\s*(?:(?:vos|flaudio|claudio)\s*:\s*)?(?:\[[\w\/#-]+\]\s*)+|\s*(?:vos|flaudio|claudio)\s*:\s*)((?:```|~~~)\s*[a-z0-9_-]{0,20}\s*)$/i;
var RE_NOTA_VERIFICADOR_WEB = /\[agy codigo:\s*(?:`([^`\n]+)`\s+la verifico:\s*`([^`\n]+)`[\s\S]*?tanteo\s+\d+\/\d+|[^\]]*?\(([a-z0-9_-]+):\s*(pasa|falla)\))\]/gi;

function sanearTextoAgenteWeb(texto){
  // Normalización mínima y NO destructiva de presentación:
  // 1) separa cercos ``` pegados al prefijo `[tema]` en la misma línea;
  // 2) acorta links `file://` y la nota interna `[agy codigo: ...]` fuera de bloques ```;
  // 3) colapsa 3+ líneas en blanco a 2. Nunca borra bloques, tablas, prosa ni cajas.
  var orig = String(texto || "");
  if(!orig) return "";
  RE_NOTA_VERIFICADOR_WEB.lastIndex = 0;
  var t = orig.replace(RE_NOTA_VERIFICADOR_WEB, function(m0, m1, m2, m3, m4){
    return "Verificó `" + (m1 || m3 || "") + "` (`" + (m2 || m4 || "") + "`).";
  });
  var lnsIn = t.split("\n"), lnsSep = [];
  for(var s = 0; s < lnsIn.length; s++){
    var mp = RE_PREFIJO_CERCO_WEB.exec(lnsIn[s]);
    if(mp){ lnsSep.push(mp[1].replace(/\s+$/, "")); lnsSep.push(mp[2].replace(/^\s+/, "")); }
    else lnsSep.push(lnsIn[s]);
  }
  var dentro = false;
  for(var i = 0; i < lnsSep.length; i++){
    if(RE_CERCO.test(lnsSep[i])){ dentro = !dentro; continue; }
    if(!dentro && lnsSep[i].indexOf("file://") >= 0){
      lnsSep[i] = limpiarLinksArchivoLineaWeb(lnsSep[i]);
    }
  }
  return lnsSep.join("\n").replace(/\n{3,}/g, "\n\n").replace(/\s+$/, "");
}
function opcionesDe(texto){
  var orig = String(texto || "");
  var saneado = sanearTextoAgenteWeb(orig);
  var lista = [], fuera = [], vistas = {}, dentro = false, ultOpc = -1;
  saneado.split("\n").forEach(function(l){
    if(RE_CERCO.test(l)){ dentro = !dentro; fuera.push(l); return; }
    var mm = dentro ? null : RE_OPCION.exec(l);
    if(mm && !vistas[mm[1].toUpperCase()]){
      vistas[mm[1].toUpperCase()] = 1;
      var raw = mm[2].replace(/\*\*$/, "").trim();
      var escupir = /^\[escupir(?:\s+[0-9a-f]{8})?\]\s*/i.test(raw) || /\s*\[escupir(?:\s+[0-9a-f]{8})?\]$/i.test(raw);
      if(escupir) raw = raw.replace(/^\[escupir(?:\s+[0-9a-f]{8})?\]\s*/i, "").replace(/\s*\[escupir(?:\s+[0-9a-f]{8})?\]$/i, "").trim();
      var slug = "";
      var ms = /^\{([a-z0-9][a-z0-9-]{0,63})\}\s*(.*)$/i.exec(raw) || /^\[(?:titulo|nombre|slug):\s*([a-z0-9][a-z0-9-]{0,63})\]\s*(.*)$/i.exec(raw);
      if(ms){ slug = ms[1].toLowerCase().slice(0, 40).replace(/-+$/, ""); raw = ms[2].trim(); }
      var item = {letra: mm[1].toUpperCase(), texto: raw};
      if(escupir) item.escupir = true;
      if(slug) item.slug = slug;
      lista.push(item);
      ultOpc = fuera.length;
    }else fuera.push(l);
  });
  lista.sort(function(a, b){ return a.letra < b.letra ? -1 : 1; });
  var soloEscupir = lista.length > 0 && lista.every(function(x){ return !!x.escupir; });
  // 2026-10-15 (orden 3752): la prosa que queda DEBAJO de la última caja (hasta el primer bloque ```)
  // sale en `despues` y se pinta abajo de las cajas; `antes` es el cuerpo sin ella.
  var antes = null, despues = "";
  if(lista.length && ultOpc >= 0 && !soloEscupir){
    var cola = fuera.slice(ultOpc), f = cola.findIndex(function(l){ return RE_CERCO.test(l); });
    var crudo = (f < 0 ? cola : cola.slice(0, f)).join("\n");
    var prosa = (typeof RE_AUD !== "undefined" && RE_AUD ? sinMarcaAudio(crudo) : crudo).replace(/^\s+|\s+$/g, "");
    if(prosa){
      despues = prosa;
      antes = fuera.slice(0, ultOpc).concat(f < 0 ? [] : cola.slice(f)).join("\n").replace(/\s+$/, "");
    }
  }
  var cuerpoFinal = (lista.length || saneado !== orig.replace(/\s+$/, "")) ? fuera.join("\n").replace(/\s+$/, "") : null;
  return {lista: lista, cuerpo: cuerpoFinal, antes: antes, despues: despues};
}
function draftsDe(texto){
  // Renderer fiel de bloques ``` / ~~~: todo bloque cerrado que manda el servidor se muestra íntegro
  // en su caja copiable `.draft` en su posición natural (nunca censura código, comandos, `#104263`, etc.).
  // Cercos sin cerrar se muestran como texto normal para no tragarse el resto del mensaje.
  var saneado = sanearTextoAgenteWeb(texto);
  var fuera = [], bloques = [], partes = [], segTexto = [], vioDraft = false;
  var cur = null, idxUltimoDraft = -1;
  function volcarTexto(){
    var rawSeg = segTexto.join("\n").replace(/\n{3,}/g, "\n\n").replace(/^\s+|\s+$/g, "");
    segTexto = [];
    if(rawSeg) partes.push({tipo: "texto", texto: rawSeg, despuesDraft: vioDraft});
  }
  String(saneado || "").split("\n").forEach(function(l){
    var m = RE_CERCO.exec(l);
    if(m){
      if(cur !== null){
        var bTxt = cur.join("\n");
        volcarTexto();
        if(partes.length && partes[partes.length - 1].tipo === "draft"){
          partes[partes.length - 1].bloques.push(bTxt);
        } else {
          partes.push({tipo: "draft", bloques: [bTxt]});
        }
        bloques.push(bTxt);
        vioDraft = true;
        idxUltimoDraft = fuera.length;
        cur = null;
      } else {
        cur = [];
      }
      return;
    }
    if(cur !== null) cur.push(l); else { fuera.push(l); segTexto.push(l); }
  });
  // 6533: lo que viene sin cercos cerrados NUNCA se mete en el bloque de draft.
  if(cur !== null){
    for(var u = 0; u < cur.length; u++){ fuera.push(cur[u]); segTexto.push(cur[u]); }
  }
  volcarTexto();
  var cuerpo = fuera.join("\n").replace(/\n{3,}/g, "\n\n").replace(/\s+$/, "");
  var antes = null, despues = "";
  if(bloques.length && idxUltimoDraft >= 0 && idxUltimoDraft < fuera.length){
    var despRaw = fuera.slice(idxUltimoDraft).join("\n").replace(/\n{3,}/g, "\n\n");
    var despLimpia = (typeof RE_AUD !== "undefined" && RE_AUD ? sinMarcaAudio(despRaw) : despRaw).replace(/^\s+|\s+$/g, "");
    if(despLimpia){
      antes = fuera.slice(0, idxUltimoDraft).join("\n").replace(/\n{3,}/g, "\n\n").replace(/\s+$/, "");
      despues = despRaw.replace(/^\s+|\s+$/g, "");
    }
  }
  return {cuerpo: cuerpo, bloques: bloques, antes: antes, despues: despues, partes: partes};
}
function nodoDrafts(bloques){
  var w = document.createElement("div");
  w.className = "drafts";
  bloques.forEach(function(t){
    var d = document.createElement("div");
    d.className = "draft";
    var pre = document.createElement("pre");
    pre.textContent = t;
    var bt = document.createElement("button");
    bt.className = "copiar"; bt.textContent = "copiar";
    armarCopiar(bt, t);
    d.appendChild(pre); d.appendChild(bt); w.appendChild(d);
  });
  return w;
}
// ---------- caja de una accion con contador (facundo, 2026-09-16 6:39 pm) ----------
// el daemon deja en la respuesta una linea `ACCION <id>: <nombre> --k v [sale en 60 s]` por cada accion
// del catalogo de nivel `contador` que el chat propuso: no se pinta como texto, abajo de la propuesta va
// UNA caja con su cuenta regresiva (6:40 pm: sin caja `no`; no tocarla es no confirmar, y `no`/`para`
// tipeados frenan). tocarla la adelanta: manda `dale <id>` crudo, que el daemon resuelve sin modelo, y
// por el id una caja de una respuesta vieja adelanta ESA accion y nunca la ultima.
// 1658 {cajas}: una accion de nivel `dale` ya NO pasa por aca. `acciones_pendientes.linea_visible` la
// emite como `OPCION A: correr ... (accion <id>)` / `OPCION B: lo seguimos discutiendo`, o sea las cajas
// grandes de siempre: en el chat hay una sola forma de decidir. Por eso el `[sale en N s]` es obligatorio
// en el patron: un `[pide dale]` de una respuesta vieja se queda como texto y no pinta ninguna caja verde.
var RE_ACCION = /^ACCION ([a-z0-9]{4,8}): (.+?)\s*\[sale en (\d+) s\]\s*$/i;
function accionesDe(texto){
  var lista = [], fuera = [], dentro = false;
  String(texto || "").split("\n").forEach(function(l){
    if(RE_CERCO.test(l)){ dentro = !dentro; fuera.push(l); return; }
    var mm = dentro ? null : RE_ACCION.exec(l);
    if(mm) lista.push({id: mm[1], texto: mm[2].trim(), segundos: mm[3] ? +mm[3] : 0});
    else fuera.push(l);
  });
  return {lista: lista, cuerpo: lista.length ? fuera.join("\n").replace(/\s+$/, "") : null};
}
// las que ya se confirmaron o frenaron en ESTE dispositivo: la caja queda apagada y no manda de nuevo
var accHecho = {};
// las pruebas (`prueba_web_acciones`) se quedan con lo que mandaria una caja (`dale` del chat, o una accion
// del menu de un item de la cola, 1862) en vez de dejarlo salir al buzon
var accMandarFn = null;
function accMandar(fn){ accMandarFn = fn; }
function accReset(){ accHecho = {}; try{ localStorage.removeItem("agente_acciones"); }catch(x){} }
function accMarcar(id){
  accHecho[id] = Date.now();
  Object.keys(accHecho).forEach(function(k){ if(Date.now() - (+accHecho[k] || 0) > 24 * 3600 * 1000) delete accHecho[k]; });
  try{ localStorage.setItem("agente_acciones", JSON.stringify(accHecho)); }catch(x){}
}
function nodoAcciones(m, lista_){
  var w = document.createElement("div");
  w.className = "acciones";
  var base = Date.parse(m.iso || "") || Date.now();
  lista_.forEach(function(a){
    var d = document.createElement("div");
    d.className = "accion";
    var t = document.createElement("div");
    t.className = "acctxt"; t.textContent = a.texto;
    // 1658 {cajas}: la caja ya no dice `dale` (facundo no escribe ni toca un `dale`): esta accion sale
    // sola al vencer el contador, asi que la caja es `ahora` y lo unico que hace es adelantarla.
    var b = moldeBoton({tipo: "dale", txt: "ahora", principal: true, clase: "accdale",
                        aria: "correr ahora " + a.texto});
    b.dataset.accion = a.id;
    b.setAttribute("aria-label", "correr ahora " + a.texto);
    b.title = a.texto;
    // 2080 {diseno} punto 5: la caja `dale` sigue la misma gramatica que las `OPCION`: un clic la selecciona,
    // el segundo la manda, y al salir queda el cuadradito blanco con el checkmark (`enviada`, no `seleccionada`).
    var chk = document.createElement("span");
    chk.className = "chkenv"; chk.textContent = "\u2713"; chk.setAttribute("aria-hidden", "true");
    b.appendChild(chk);
    if(accHecho[a.id]){ b.disabled = true; b.classList.add("hecho"); }
    b.addEventListener("click", function(){
      if(b.disabled) return;
      if(!b.classList.contains("selec")){ b.classList.add("selec"); return; }
      b.classList.remove("selec");
      // Respuesta inmediata optimista (6928): la caja pasa a marcada en el acto al tocarla, confirma en segundo
      // plano y revierte limpio con el motivo visible si el envío falla (conservando la garantía 2334).
      cajaSinError(d);
      b.disabled = true;
      b.classList.add("hecho", "confirmando");
      alEnviar((accMandarFn || mandar)("dale " + a.id, m.tema || temaActivo(), true), function(ok, r){
        b.classList.remove("confirmando");
        if(ok){ accMarcar(a.id); return; }
        b.classList.remove("hecho");
        b.disabled = false;
        cajaError(d, r.motivo);
      });
    });
    d.appendChild(t); d.appendChild(b);
    if(a.segundos){                       // contador: la caja dice cuanto falta y tocarla lo adelanta
      var c = document.createElement("span");
      c.className = "acccuenta";
      d.appendChild(c);
      var pintar = function(){
        var q = Math.max(0, a.segundos - Math.round((Date.now() - base) / 1000));
        c.textContent = q ? "sale en " + fmtTiempo(q) : "salio sola";
        if(!q){ clearInterval(iv); b.disabled = true; b.classList.add("hecho"); }
      };
      var iv = setInterval(pintar, 1000); pintar();
    }
    w.appendChild(d);
  });
  return w;
}
// ---------- cajita discreta `frenar <slug>` abajo de cada tarea que arranca sola ({cajita-frenar-auto-arranque}) ----------
var RE_AUTO_ARRANQUE = /^\s*⚡\s*\**arranc[oó]\s+sola\s+en\s+cola\**\s*\(\s*`?\{?([a-z0-9][a-z0-9_-]{0,63})\}?`?(?:\s*[,·][^)\n]*)?\s*\)(?:\s*:\s*(.+))?$/i;
var RE_COLA_FRENAR_VIEJA = /\s*_?\(\s*no\s+hace\s+falta\s+tocar\s+nada\s*;\s*para\s+frenarla\s*:[^)\n]*\)_?\s*$/i;
var RE_CIERRE_TAREA_AF = /^\s*(?:\[[\w\/#~-]+\]\s*)?(?:termin[oó]|fall[oó]|cerr[oó])\s+`?[a-z0-9]/i;
var ROTULO_AUTO = "auto";
function autoFrenarDe(m){
  if(!m) return null;
  var esObj = typeof m === "object";
  if(esObj){
    if(m.clase && m.clase !== "agente") return null;
    if(m.tarea || m.derivado_a) return null;
    if(Array.isArray(m.opciones) && m.opciones.length) return null;
    var afc = m._afC;
    if(afc && afc.t === m.texto && afc.op === m.opciones && afc.ta === m.tarea && afc.da === m.derivado_a){
      return afc.val;
    }
  }
  var orig = String(esObj ? (m.texto || "") : m);
  var guardar = function(v){
    if(esObj) m._afC = {t: m.texto, op: m.opciones, ta: m.tarea, da: m.derivado_a, val: v};
    return v;
  };
  if(!orig || orig.indexOf("⚡") < 0 || RE_CIERRE_TAREA_AF.test(orig)) return guardar(null);
  var lineas = orig.split("\n"), dentro = false, slug = "", resumen = "", cambio = false, fuera = [];
  for(var i = 0; i < lineas.length; i++){
    var l = lineas[i];
    if(RE_CERCO.test(l)){ dentro = !dentro; fuera.push(l); continue; }
    if(!dentro && RE_OPCION.test(l)) return guardar(null);
    if(!dentro){
      var ma = RE_AUTO_ARRANQUE.exec(l);
      if(ma){
        var sl = String(ma[1] || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
        if(sl){
          slug = sl;
          var rs = String(ma[2] || "").replace(RE_COLA_FRENAR_VIEJA, "").trim();
          if(rs) resumen = rs;
          if(RE_COLA_FRENAR_VIEJA.test(l)){
            l = l.replace(RE_COLA_FRENAR_VIEJA, "");
            cambio = true;
          }
        }
      }
    }
    fuera.push(l);
  }
  if(!slug) return guardar(null);
  return guardar({
    slug: slug,
    letra: "F",
    texto: "frenar " + slug,
    autoFrenar: true,
    resumen: resumen,
    cuerpo: cambio ? fuera.join("\n").replace(/\s+$/, "") : null
  });
}
function tieneAutoFrenar(m){ return !!(m && m.clase === "agente" && autoFrenarDe(m)); }

var _msgsPosCache = {ref: null, len: -1, first: null, last: null, sello: -1, map: null};
function _msgsPosMapa(){
  if(typeof ctx.msgs === "undefined" || !Array.isArray(ctx.msgs)) return null;
  var len = ctx.msgs.length, f0 = len ? ctx.msgs[0] : null, fl = len ? ctx.msgs[len - 1] : null;
  var sl = typeof ctx.chatSello === "number" ? ctx.chatSello : 0;
  if(_msgsPosCache.map && _msgsPosCache.ref === ctx.msgs && _msgsPosCache.len === len &&
     _msgsPosCache.first === f0 && _msgsPosCache.last === fl && _msgsPosCache.sello === sl){
    return _msgsPosCache.map;
  }
  var mp = typeof Map !== "undefined" ? new Map() : null;
  if(mp){
    for(var i = 0; i < len; i++){
      var item = ctx.msgs[i];
      if(item && !mp.has(item)) mp.set(item, i);
    }
  }
  _msgsPosCache = {ref: ctx.msgs, len: len, first: f0, last: fl, sello: sl, map: mp};
  return mp;
}
function _msgsIndexDe(m){
  if(!m || typeof ctx.msgs === "undefined" || !Array.isArray(ctx.msgs)) return -1;
  var mp = _msgsPosMapa();
  if(mp){
    var ix = mp.get(m);
    if(ix !== undefined) return ix;
    if(ctx.msgs.length !== _msgsPosCache.len) return ctx.msgs.indexOf(m);
    return -1;
  }
  return ctx.msgs.indexOf(m);
}
function cajasDe(m){
  if(!m) return opcionesDe("", null);
  var pregM = m.pregunta;
  var opsLen = m.opciones ? m.opciones.length : 0;
  var trLen = m.tramos ? m.tramos.length : 0;
  if(!pregM && typeof ctx.msgs !== "undefined" && Array.isArray(ctx.msgs)){
    var ixM = _msgsIndexDe(m);
    if(ixM < 0 && (m.id || m.fila)){
      for(var z = ctx.msgs.length - 1; z >= 0; z--){
        if((m.id && ctx.msgs[z].id === m.id) || (m.fila && ctx.msgs[z].fila === m.fila)){ ixM = z; break; }
      }
    }
    for(var p = ixM - 1; p >= 0; p--){
      if(ctx.msgs[p] && ctx.msgs[p].clase === "yo" && (!m.tema || deEstaTab(ctx.msgs[p].tema, m.tema))){
        pregM = ctx.msgs[p].texto; break;
      }
    }
  }
  var cc = m._cajasC;
  if(cc && cc.t === m.texto && cc.op === m.opciones && cc.opN === opsLen &&
     cc.tr === m.tramos && cc.trN === trLen && cc.pr === pregM){
    return cc.val;
  }
  var o = opcionesDe(m.texto);
  if(m.opciones && m.opciones.length){
    // 2026-10-06 (harness2 {cajas}) + 2026-12-15 {frontend-tonto}: el servidor decide las opciones; la web las pinta tal cual.
    o.lista = m.opciones.filter(function(x){ return !!(x && /^[A-P]$/i.test(x.letra || "")); })
      .map(function(x){
        var tx = String(x.texto || "");
        var esc = x.escupir === true || x.tipo === "escupir" || /^\[escupir(?:\s+[0-9a-f]{8})?\]\s*/i.test(tx) || /\s*\[escupir(?:\s+[0-9a-f]{8})?\]$/i.test(tx);
        if(esc) tx = tx.replace(/^\[escupir(?:\s+[0-9a-f]{8})?\]\s*/i, "").replace(/\s*\[escupir(?:\s+[0-9a-f]{8})?\]$/i, "").trim();
        var ordCmd = !esc && (RE_TAG_MODELO.test(tx) || /\[\s*toca:[^\]]*\]/i.test(tx));
        return {letra: String(x.letra).toUpperCase(), texto: tx, orden: x.orden === true || ordCmd, escupir: esc, slug: x.slug || ""};
      });
    if(o.lista.length && o.lista.every(function(x){ return !!x.escupir; })){ o.despues = ""; o.antes = null; }
  } else if(o.lista.length){
    o.lista.forEach(function(x){
      if(!x.escupir && (x.slug || RE_TAG_MODELO.test(x.texto) || /\[\s*(?:toca:|paralelo|serie|depende de)/i.test(x.texto))) x.orden = true;
    });
  }
  // 1658 {cajas}: una oportunidad se ofrece como cajas grandes con el texto de cada opcion adentro (nunca
  // mas los chips `op N X`). el toque sigue mandando el `op N X` crudo, que el daemon resuelve sin modelo.
  if(!o.lista.length){
    var op = oportunidadesDe(String(m.texto || "")), ids = {};
    op.lista.forEach(function(c){ ids[c.cmd.split(" ")[1]] = 1; });
    if(op.lista.length && Object.keys(ids).length === 1){
      o.lista = op.lista.filter(function(c){ return /^[ABC]$/.test(c.letra); });
      if(o.lista.length && op.cuerpo !== null) o.cuerpo = op.cuerpo;
    }
  }
  m._cajasC = {t: m.texto, op: m.opciones, opN: opsLen, tr: m.tramos, trN: trLen, pr: pregM, val: o};
  return o;
}
// 1211: la clave de una caja es de ESA respuesta y no cambia nunca. el historial numeraba por posicion
// (`h:tools-199:r`): al entrar una fila nueva todo se corria un lugar y la marca guardada de la vieja caia
// en la respuesta nueva (la C "marcada de antemano"). ahora: comentario = su id de github; historial =
// `r:<tema>|<hora de llegada>|<hash del texto entero>` (`m.clave`, lo pone `recibirChat`).
function hashTexto(s){
  s = String(s || "");
  var h = 5381;
  for(var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36) + s.length.toString(36);
}
function claveCajas(m){
  if(m.clave) return m.clave;
  if(m.id && !/^h:/.test(String(m.id))) return String(m.id);
  return "r:" + (m.tema || "") + "|" + (m.iso || "") + "|" + hashTexto(m.texto);
}
// clave que sirve: id de comentario (numero) o `r:...`. `h:...` (por posicion, pre 1211) se purga
var RE_CLAVE_OK = /^(\d+|r:[^|]*\|[^|]+\|[0-9a-z]+|lan:.+)$/;
// la respuesta a esas cajas: el primer mensaje de f posterior en la misma pestaña (null si no hay)
var RE_ELEGIDAS = /^([A-P](?:\s*(?:y|,)\s*[A-P]){0,15})\s*(?::|$)/;
var RE_ARREPENTI = /^me\s+arrepent[ií]\s*:\s*([A-P](?:\s*(?:y|,)\s*[A-P]){0,15})\s*:/i;
// 2096 {codigocaja}: el toque de una caja manda el codigo corto de su respuesta (`opc_id`, 4 caracteres que
// pone el daemon al guardar la fila) y la letra: `#k7f2A`, varias `#k7f2A+C`, arrepentimiento `#k7f2-A`.
// no viaja el texto de la opcion ni la cita: el daemon lo resuelve contra las `opciones` de ESA fila, sin
// modelo. una respuesta vieja (sin `opc_id`) sigue mandando `A: <texto>` como siempre.
var RE_CAJA_COD = /^#([a-z0-9]{4})(-?)([A-P](?:\s*\+\s*[A-P])*)$/i;
function codigoCaja(texto){
  var pc = partirCita(texto), mm = RE_CAJA_COD.exec(String(pc.cuerpo || "").trim());
  if(!mm) return null;
  return {id: mm[1].toLowerCase(), letras: letrasDe(mm[3]), arrepentir: mm[2] === "-"};
}
// un mensaje de facundo que es SOLO un codigo de caja no se pinta como burbuja: la marca es la caja tocada
function esCodigoCaja(texto){ return !!codigoCaja(texto); }
function cajaCod(m, letras, arrepentir){
  return m && m.opc_id ? "#" + m.opc_id + (arrepentir ? "-" : "") + letrasDe(letras).split("").join("+") : null;
}
// 2026-10-17 (orden 3868 {orden-directa-cola}): tocar una caja `orden` la manda directo a la cola (`orden: ...`)
// sin publicar un mensaje de facundo en el chat ni activar al asistente (`#vuelo`), y `revertir` manda `frenar {<slug>}`
// para cancelar la orden si sigue `[ ]` o matar su arbol de procesos si ya arranco (`[>]`).
var RE_ORDEN_CAJA = /^orden\s*:\s*(?:\[pestana\s+([\w\/#-]+)\]\s*)?tema\s+([\w\/#-]+)\s*:\s*(?:\{([a-z0-9][a-z0-9-]{0,39})\}\s*)?([\s\S]+)$/i;
var RE_FRENAR_CAJA = /^(?:frenar|fren[aá]|cancelar|cancel[aá])\s+(?:la\s+)?`?\{([a-z0-9][a-z0-9-]{0,39})\}`?\s*$/i;
function esCajaOrden(o){ return !!(o && o.orden && !o.escupir); }
// 3901 {escupir-sin-burbuja}: tocar una caja `escupir` pasa el resumen directo al comandante sin generar burbuja de chat
var RE_MSG_ESCUPIR = /(?:^|\s)\[\s*escupir(?:\s+[0-9a-f]{8})?\]|\b(?:escupir|pasar)\s+al\s+comandante\b/i;
function esCajaEscupir(o){ return !!(o && o.escupir); }
function esMensajeEscupir(texto){
  if(!texto) return false;
  var pc = partirCita(texto), c = String(pc.cuerpo || "").trim();
  if(RE_MSG_ESCUPIR.test(c)) return true;
  if(/^[A-P](?:\s*(?:y|,)\s*[A-P])*\s*:\s*/i.test(c) && /(?:\[\s*escupir\b|\[\s*modelo:|\[\s*toca:)/i.test(c)) return true;
  return false;
}
// 6994 {nombres-descriptivos-tareas}: validacion y armado descriptivo de nombres de tareas en el tablero.
// nunca colapsa a un `opc_id` de 4 chars (`5ykm`/`cfpw`) ni pega sufijos aleatorios `-{opc_id}` (`-5ykm`, `-4k8u`);
// deriva el nombre desde el texto, el ticket de la pestaña y las opciones combinadas (`A y B.`, `Ambas`).
var _OPC_ID_ALFA_WEB = /^[abcdefghijkmnpqrstuvwxyz23456789]{4}$/;
var _ACRONIMOS_SIN_VOCAL_WEB = {
  http:1, html:1, grpc:1, sync:1, ctrl:1, tmux:1, pnpm:1, nvim:1, xlsx:1, docx:1, pptx:1,
  csrf:1, sftp:1, ftps:1, dhcp:1, hmac:1, pkcs:1, scim:1, pypy:1, lsof:1, htop:1, ntfs:1,
  mttr:1, mtbf:1, tldr:1, scss:1, dbms:1, smtp:1, sshd:1, wsgi:1, lxml:1, pytz:1, tqdm:1,
  mypy:1, zstd:1, cxqa:1, btrfs:1, shas:1, pdfs:1, pngs:1, jpgs:1, gifs:1, svgs:1, csvs:1,
  tsvs:1, txts:1, ymls:1, cfgs:1, cmds:1, pkgs:1, srcs:1, libs:1, bins:1, pids:1, ttys:1, devs:1
};
var _RE_ALNUM_OK_WEB = /^(?:ipv[46]|utf8|sha\d|base\d+|h\d{2,3}|v\d{2,3}|p\d{2,3}|m\d{2,3}|cx\d{2}|mvp\d|(?:12|24|36|48|72|96)hr|\d+(?:gb|mb|kb|tb|px|ms|hs|kg|km|cm|mm|hz|am|pm|ds|th|st|nd|rd|ch|es|en|ar|us|uk|eu))$/i;
var _RE_BIGRAM_RARO_WEB = /q(?!u)|ww|jj|kk|vv|xx|yy|zz|rw|bk|fp|km|cg|yk|pk|tg|vh|zf|xj|wq|qj|vx|zx|kz|bz|fz|gz|hz|jz|mz|pz|qz|tz|vz|wz/;
var _RE_SLUG_PLACEHOLDER_WEB = /^(?:orden-(?:[a-z0-9]{4}|caja)(?:-[a-p])?|tarea(?:-cmd)?-\d+|tarea|opcion-[a-p]|caja-[a-p]|letra-[a-p]|[a-p]-y-[a-p]|[a-p]-[a-p]|ambas|ambos|las-dos|los-dos|las-tres|todas|todos|dale|ok|si|hacer|ejecutar|combinar-a-y-b|revisar-resolver-raiz|ejecutar-revisar-(?:cola|resolve|imposible))$/i;
var _RELLENO_SLUG_WEB = (function(){
  var m = {}, ws = (
    "arriba abajo ahora mismo misma mismos mismas pasada primero primera segundo segunda luego despues " +
    "solo sola solos solas tal cual ese esa esos esas este esta estos estas otro otra otros otras " +
    "ambos ambas todas todos mas muy bien mal aqui aca ahi alla entonces ademas tambien igual " +
    "ticket opcion opciones caja cajas orden ordenes tema temas encolo encola vamos dale podes puede " +
    "tengo tiene hay ser son fue era dar das alta ver ir se lo la los las el al de del en un una uno unos unas " +
    "mi mis tu tus su sus nos les me te si no ya ni o u e y a para por con sin sobre entre desde hasta " +
    "como cuando donde cual cuales quien pero porque pues dejar quedar queda deja seguir hacer correr " +
    "usar poner sacar mirar tratar hacerla hacerlo mandarlo enviarlo pasarlo moverlo"
  ).split(/\s+/);
  for(var i = 0; i < ws.length; i++) if(ws[i]) m[ws[i]] = 1;
  return m;
})();
var _VERBOS_DEBILES_SLUG_WEB = {
  corregir:1, arreglar:1, revisar:1, resolver:1, actualizar:1, implementar:1, ejecutar:1,
  aplicar:1, cambiar:1, ajustar:1, modificar:1, verificar:1, chequear:1, probar:1, armar:1,
  crear:1, agregar:1, sumar:1, mandar:1, enviar:1, entrar:1, salir:1, volver:1, retomar:1
};
function _planoSlugWeb(s){
  var t = String(s || "");
  try{ t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }catch(x){}
  return t.toLowerCase();
}
function _normSlugWeb(raw){
  return _planoSlugWeb(String(raw || "").replace(/^[`{\s]+|[`}\s]+$/g, ""))
    .replace(/[^a-z0-9-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
}
function _esCodigoOpcIdWeb(tok, oid, textoCuerpo){
  var t = _normSlugWeb(tok);
  if(t.length !== 4) return false;
  if(oid && t === oid) return true;
  if(/^\d{4}$/.test(t) || !_OPC_ID_ALFA_WEB.test(t)) return false;
  if(textoCuerpo){
    var pl = _planoSlugWeb(String(textoCuerpo).replace(/\{[^{}\n]{1,80}\}/g, " "));
    if(new RegExp("(^|[^a-z0-9])" + t + "($|[^a-z0-9])").test(pl)) return false;
  }
  var hasA = /[a-z]/.test(t), hasD = /[0-9]/.test(t);
  if(hasA && hasD) return !_RE_ALNUM_OK_WEB.test(t);
  if(!/[aeiou]/.test(t)) return !_ACRONIMOS_SIN_VOCAL_WEB[t];
  return _RE_BIGRAM_RARO_WEB.test(t);
}
function _limpiarSufijoAleatorioWeb(slug, oid, textoCuerpo){
  var s = _normSlugWeb(slug);
  if(!s) return "";
  for(var k = 0; k < 2; k++){
    var ps = s.split("-");
    if(ps.length < 2) break;
    var ult = ps[ps.length - 1];
    if((oid && ult === oid) || _esCodigoOpcIdWeb(ult, oid, textoCuerpo)){
      s = ps.slice(0, -1).join("-").replace(/-+$/, "");
    }else break;
  }
  return s;
}
function _esSlugInvalidoWeb(slug, oid, textoCuerpo){
  var s = _normSlugWeb(slug);
  if(!s || s.length < 3 || /^\d+$/.test(s)) return true;
  if(_RE_SLUG_PLACEHOLDER_WEB.test(s)) return true;
  if(_esCodigoOpcIdWeb(s, oid, textoCuerpo)) return true;
  return false;
}
function _validarSlugWeb(slug, oid, textoCuerpo){
  var s = _limpiarSufijoAleatorioWeb(slug, oid, textoCuerpo);
  if(_esSlugInvalidoWeb(s, oid, textoCuerpo)) return "";
  return s;
}
function _parecidasSlugWeb(a, b){
  var n = Math.min(a.length, b.length, 5);
  return n >= 4 && a.slice(0, n) === b.slice(0, n);
}
function _palabrasDescriptivasWeb(txt, tema, excluir, maxP){
  var s = String(txt || "");
  s = (cajaVista(s).texto || s);
  s = s.replace(/^\s*(?:\[pestana\s+[\w\/#-]+\]\s*)?tema\s+[\w\/#-]+\s*:\s*/i, " ");
  s = s.replace(/https?:\/\/\S+/ig, " ");
  s = s.replace(/\{[^{}\n]{1,80}\}/g, " ");
  s = s.replace(/\[[^\[\]]*\]/g, " ");
  s = s.trim().replace(_RE_ARRANQUE_CX_WEB, " ");
  s = s.replace(/`([^`\n]+)`/g, function(_, inner){
    inner = String(inner || "").trim();
    if(!inner || inner.length > 48 || /[\/\\(){}=:@$<>]|--|\.\w{1,5}\b/.test(inner)) return " ";
    return " " + inner + " ";
  });
  s = s.replace(/\S*[\/\\~]\S*|\b[\w.-]+\.(?:py|json|md|js|css|html|txt|ya?ml|sh|tsv|db|jsonl|png|jpg)\b/ig, " ");
  s = s.replace(/\b(cx|mvp)[ _-]?(\d{3,6})\b/ig, function(_, p, num){ return " " + p.toLowerCase() + num + " "; });
  s = _planoSlugWeb(s);
  var excl = {};
  if(excluir) Object.keys(excluir).forEach(function(k){ if(excluir[k]) excl[_normSlugWeb(k)] = 1; });
  if(tema){
    var bt = _planoSlugWeb(baseTema(tema) || tema);
    (bt.match(/[a-z0-9]+/g) || []).forEach(function(p){
      if(p && !/^\d+$/.test(p)){
        excl[p] = 1;
        if(p.length > 3 && p.charAt(p.length - 1) === "s") excl[p.slice(0, -1)] = 1;
      }
    });
  }
  var out = [], raw = s.match(/[a-z0-9]+/g) || [], lim = maxP || 3;
  for(var i = 0; i < raw.length; i++){
    var w = raw[i];
    if(!w || w.length < 3 || excl[w] || _RELLENO_SLUG_WEB[w]) continue;
    if(/^\d+$/.test(w) && (w.length < 3 || w.length > 6)) continue;
    if(w.length === 4 && _esCodigoOpcIdWeb(w, "", "")) continue;
    if(w.length > 24) w = w.slice(0, 24);
    var dup = false;
    for(var j = 0; j < out.length; j++){ if(_parecidasSlugWeb(w, out[j])){ dup = true; break; } }
    if(dup) continue;
    out.push(w);
    if(out.length >= lim) break;
  }
  if(out.length && out.every(function(x){ return /^\d+$/.test(x); })) return [];
  return out;
}
function _palabraClaveOpcionWeb(txt, tema, excluir){
  var ws = _palabrasDescriptivasWeb(txt, tema, excluir, 4);
  if(!ws.length) return [];
  if(ws.length >= 2 && _VERBOS_DEBILES_SLUG_WEB[ws[0]] && !/^\d+$/.test(ws[1])) return [ws[1]];
  return [ws[0]];
}
function _opcionesDeMsgParaSlug(m){
  if(!m) return [];
  if(Array.isArray(m.opciones) && m.opciones.length){
    return m.opciones.filter(function(x){ return x && /^[A-P]$/i.test(x.letra || ""); }).map(function(x){
      return {letra: String(x.letra).toUpperCase(), texto: String(x.texto || ""), slug: String(x.slug || ""),
              orden: x.orden === true, escupir: x.escupir === true || x.tipo === "escupir"};
    });
  }
  var res = [], vistas = {}, dentro = false;
  String(m.texto || "").split("\n").forEach(function(l){
    if(RE_CERCO.test(l)){ dentro = !dentro; return; }
    if(dentro) return;
    var mm = RE_OPCION.exec(l);
    if(!mm) return;
    var letU = mm[1].toUpperCase();
    if(vistas[letU]) return;
    vistas[letU] = 1;
    var raw = mm[2].replace(/\*\*$/, "").trim();
    var esc = /^\[escupir(?:\s+[0-9a-f]{8})?\]\s*/i.test(raw) || /\s*\[escupir(?:\s+[0-9a-f]{8})?\]$/i.test(raw);
    if(esc) raw = raw.replace(/^\[escupir(?:\s+[0-9a-f]{8})?\]\s*/i, "").replace(/\s*\[escupir(?:\s+[0-9a-f]{8})?\]$/i, "").trim();
    var sl = "";
    var ms = /^\{([a-z0-9][a-z0-9-]{0,63})\}\s*(.*)$/i.exec(raw) || /^\[(?:titulo|nombre|slug):\s*([a-z0-9][a-z0-9-]{0,63})\]\s*(.*)$/i.exec(raw);
    if(ms){ sl = ms[1].toLowerCase(); raw = ms[2].trim(); }
    res.push({letra: letU, texto: raw, slug: sl, escupir: esc});
  });
  return res;
}
function _limpiarTagsPrefijoCajaWeb(txt){
  return String(txt || "")
    .replace(/^(?:(?:\{[a-z0-9][a-z0-9-]{0,63}\}|\[[^\]\n]+\])\s*)+/i, "")
    .trim();
}
function separarDiferencialCajaWeb(txt, letra, listaOps){
  var s = _limpiarTagsPrefijoCajaWeb(txt);
  if(!s || /^\s*implementar\s+en\s+secuencia\s+primero\b/i.test(s)) return null;
  // Exigir letra MAYUSCULA [A-P] real en el texto original para no confundir la preposicion "a"
  var reDifStrict = /^\s*(?:(?:[Ll]o\s+mismo\s+que|[Mm]ismo\s+que|[Ii]gual\s+que|[Cc]omo|[Ll]o\s+de|[IÍií]dem|[Dd]iferencia\s+(?:con|vs\.?|respecto\s+a)|[Dd]istint[oa]\s+(?:a|de)|[Vv]ariante\s+de|[Bb]ase)\s+(?:(?:en\s+)?(?:la\s+)?(?:opci[oó]n\s+|caja\s+)?)?)([A-P])(?![A-Za-z0-9_-])(?:\s*[,;:\-–—]?\s*(pero|salvo(?:\s+que)?|excepto(?:\s+que)?|aunque|en\s+cambio|con\s+la\s+diferencia\s+de(?:\s+que)?|cambia(?:ndo)?)\b)?\s*[,;:\-–—]?\s*(.+?)\s*$/;
  var m = reDifStrict.exec(s);
  if(!m) return null;
  var baseL = m[1].toUpperCase();
  var propia = String(letra || "").toUpperCase();
  if(propia && baseL === propia) return null;
  var dif = String(m[3] || "").trim();
  if(!dif || /^(?:y|\+|,)\s*(?:la\s+)?[A-P](?:\s*[.!])?\s*$/.test(dif)) return null;
  var porLet = {};
  if(Array.isArray(listaOps) && listaOps.length){
    for(var i = 0; i < listaOps.length; i++){
      var ol = String((listaOps[i] && listaOps[i].letra) || "").toUpperCase();
      if(ol) porLet[ol] = listaOps[i];
    }
    if(!porLet[baseL]) return null;
  }
  var con = String(m[2] || "").trim().toLowerCase();
  var neg = /^(?:sin|no|ni|nunca|salvo|excepto|evitar|evitando|mantener\s+intact[oa]|manteniendo\s+intact[oa]|omitir|omitiendo|sacar|sacando|quitar|quitando)\b/i.test(dif)
    || con === "salvo" || con === "salvo que" || con === "excepto" || con === "excepto que";
  return {base: baseL, baseOpc: porLet[baseL] || null, conector: con, diferencia: dif, negativa: neg, cuerpo: s};
}
function _normTokDifWeb(tok){
  var t = String(tok || "").toLowerCase();
  try{ t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }catch(x){}
  return t.replace(/^[`"'“(¡¿]+|[`"'”),.;:!?]+$/g, "");
}
function _capInicialDifWeb(s){
  s = String(s || "").trim();
  if(!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function _minInicialDifWeb(s){
  s = String(s || "").trim();
  if(!s || s.length < 2) return s;
  var prim = s.split(/\s+/)[0] || "";
  if(prim === prim.toUpperCase() || /^(?:CX|MVP)-\d+|^(?:Shopify|DynamoDB?|BundleShopifyApp|Awtomic|Jira|Slack|GitHub|Intercom|WhatsApp|Gmail|Facundo|Susan|Hafner|Fatcork|FLOS|In\b|Needs\b|Verify\b)/.test(prim)) return s;
  if(/[A-ZÁÉÍÓÚÑ]/.test(s.charAt(0)) && /[a-záéíóúñ]/.test(s.charAt(1))) return s.charAt(0).toLowerCase() + s.slice(1);
  return s;
}
var _RE_ARRANQUE_CX_WEB = /^(?:Primero\s+(?:pasar|asignarle|confirmar)\s+(?:CX|MVP)-\d+[^;\n]{0,240}?\bantes\s+de\s+ejecutar\s+cambios;\s*luego\s+)+/i;
var _RE_COLA_HORA_WEB = /(?:\s*[.;,]\s*|\s+)(?:corre|sale|queda\s+lista\s+para\s+correr)\s+ahora(?:\s+mismo)?(?:\s+en\s+paralelo)?\.?\s*$/i;
var _PREPS_ARRASTRE_WEB = {a:1, al:1, con:1, de:1, del:1, el:1, en:1, hacia:1, la:1, las:1, los:1, para:1, por:1, sin:1, sobre:1, su:1, sus:1, un:1, una:1};
var _INICIO_CLAUSULA_DIF_WEB = {y:1, e:1, o:1, pero:1, sin:1, no:1, ni:1, aunque:1, salvo:1, excepto:1, dejar:1, dejarlo:1, dejarla:1, dejarlos:1, dejando:1, mantener:1, manteniendo:1, omitir:1, omitiendo:1, evitar:1, evitando:1, pasar:1, pasarlo:1, pasarla:1, cambiar:1, cambiando:1, solo:1, solamente:1};
function extraerDiferenciaCajasWeb(textoA, textoB, letraBase, letraB){
  var rawA = String(textoA || "").trim(), rawB = String(textoB || "").trim();
  if(!rawA || !rawB) return null;
  if(/\[\s*escupir\b|\(\s*acci[oó]n\s+[^)]+\)/i.test(rawA) || /\[\s*escupir\b|\(\s*acci[oó]n\s+[^)]+\)/i.test(rawB)) return null;
  var cuerpoA = (cajaVista(rawA).texto || _limpiarTagsPrefijoCajaWeb(rawA)).trim();
  var cuerpoB = (cajaVista(rawB).texto || _limpiarTagsPrefijoCajaWeb(rawB)).trim();
  if(!cuerpoA || !cuerpoB || /^\s*implementar\s+en\s+secuencia\s+primero\b/i.test(cuerpoB)) return null;
  if(separarDiferencialCajaWeb(cuerpoB, letraB)) return null;
  var coreA = cuerpoA.replace(_RE_ARRANQUE_CX_WEB, "").trim();
  var coreB = cuerpoB.replace(_RE_ARRANQUE_CX_WEB, "").trim();
  if(coreA.length < 45 || coreB.length < 40) return null;
  var mCa = _RE_COLA_HORA_WEB.exec(coreA), mCb = _RE_COLA_HORA_WEB.exec(coreB);
  var cmpA = coreA, cmpB = coreB;
  if(mCa && mCb && _normTokDifWeb(mCa[0]) === _normTokDifWeb(mCb[0])){
    cmpA = coreA.slice(0, mCa.index).trim();
    cmpB = coreB.slice(0, mCb.index).trim();
  }
  var toksA = cmpA.match(/\S+/g) || [], toksB = cmpB.match(/\S+/g) || [];
  if(toksA.length < 8 || toksB.length < 7) return null;
  var nA = toksA.map(_normTokDifWeb), nB = toksB.map(_normTokDifWeb);
  if(nA.length === nB.length && nA.every(function(w, idx){ return w === nB[idx]; })) return null;
  var pref = 0, limP = Math.min(nA.length, nB.length);
  while(pref < limP && nA[pref] === nB[pref]) pref++;
  var suff = 0, limS = Math.min(nA.length - pref, nB.length - pref);
  while(suff < limS && nA[nA.length - 1 - suff] === nB[nB.length - 1 - suff]) suff++;
  var shared = pref + suff, minW = Math.min(nA.length, nB.length);
  var ratio = shared / Math.max(1, minW);
  if(shared < 6 || ratio < 0.52) return null;
  var endA = toksA.length - suff, endB = toksB.length - suff;
  var midA = toksA.slice(pref, endA), midB = toksB.slice(pref, endB);
  if(!midA.length && !midB.length) return null;
  if(midB.length > Math.max(12, Math.floor(toksB.length * 0.62))) return null;
  var primMidB = midB.length ? _normTokDifWeb(midB[0]) : "";
  if(midB.length && pref > 0 && !_INICIO_CLAUSULA_DIF_WEB[primMidB] && (midB.length <= 4 || _PREPS_ARRASTRE_WEB[primMidB])){
    var retro = 0, pCur = pref, encontroPrep = false;
    while(retro < 3 && pCur > 0){
      var prevRaw = toksA[pCur - 1];
      if(/[.;:?!]$/.test(prevRaw)) break;
      pCur--; retro++;
      if(/^(?:en|a|al|con|sin|para|por|sobre|hacia)$/.test(_normTokDifWeb(prevRaw))){ encontroPrep = true; break; }
    }
    if(pCur < pref && encontroPrep){ midA = toksA.slice(pCur, endA); midB = toksB.slice(pCur, endB); }
  }
  var cleanEdge = function(arr){ return arr.join(" ").trim().replace(/^[,;:\-–—]+|[,;:\-–—]+$/g, "").trim(); };
  var sA = cleanEdge(midA), sB = cleanEdge(midB);
  var difTxt = "";
  if(!sB && sA){
    var quita = sA.replace(/^(?:y|e|adem[aá]s|tambi[eé]n)\s+/i, "").trim();
    difTxt = /^(?:sin|no)\s+/i.test(quita)
      ? ("Con " + quita.replace(/^(?:sin|no)\s+/i, "").trim())
      : ("Sin " + _minInicialDifWeb(quita));
  }else if(sB && !sA){
    var agr = sB.replace(/^(?:y|e)\s+/i, "").trim();
    difTxt = /^(?:sin|no|salvo|excepto|en\s+vez\s+de|en\s+lugar\s+de|adem[aá]s|tambi[eé]n|manten\w*|evit\w*)\b/i.test(agr)
      ? _capInicialDifWeb(agr)
      : ("Además, " + _minInicialDifWeb(agr));
  }else{
    difTxt = _capInicialDifWeb(sB.replace(/^(?:y|e)\s+/i, "").trim());
  }
  if(difTxt && !/[.!?]$/.test(difTxt) && /\.$/.test(coreB)) difTxt += ".";
  var ahorro = cuerpoB.length - difTxt.length;
  if(sB && ahorro < 25 && difTxt.length >= Math.floor(cuerpoB.length * 0.78)) return null;
  return {
    tipo: "detectado",
    baseLetra: String(letraBase || "A").toUpperCase(),
    etiqueta: "como " + String(letraBase || "A").toUpperCase() + " · cambia",
    diferencia: difTxt,
    enVezDe: sA.replace(/^(?:y|e)\s+/i, "").replace(/\.$/, "").trim(),
    ratio: Math.round(ratio * 1000) / 1000
  };
}
function analizarDiferencialCajaWeb(o, listaOps){
  if(!o || o.escupir || !Array.isArray(listaOps) || listaOps.length < 2) return null;
  var letU = String(o.letra || "").toUpperCase();
  if(!letU) return null;
  var exp = separarDiferencialCajaWeb(o.texto, letU, listaOps);
  if(exp){
    var visExp = cajaVista(exp.diferencia).texto || exp.diferencia;
    return {
      tipo: "explicito",
      baseLetra: exp.base,
      baseOpc: exp.baseOpc,
      etiqueta: "como " + exp.base + " · cambia",
      diferencia: _capInicialDifWeb(visExp),
      enVezDe: ""
    };
  }
  var baseOpc = null;
  for(var i = 0; i < listaOps.length; i++){
    if(listaOps[i] && !listaOps[i].escupir){ baseOpc = listaOps[i]; break; }
  }
  if(!baseOpc || String(baseOpc.letra || "").toUpperCase() === letU) return null;
  var det = extraerDiferenciaCajasWeb(baseOpc.texto, o.texto, baseOpc.letra, letU);
  if(!det) return null;
  det.baseOpc = baseOpc;
  return det;
}
function _refsOpcionesBrevesWeb(txt, letra, listaOps){
  var s = _limpiarTagsPrefijoCajaWeb(txt);
  if(!s || !listaOps || !listaOps.length) return [];
  var propia = String(letra || "").toUpperCase();
  var porLet = {}, letrasDisp = [];
  for(var i = 0; i < listaOps.length; i++){
    var ol = String(listaOps[i].letra || "").toUpperCase();
    if(ol){ porLet[ol] = listaOps[i]; letrasDisp.push(ol); }
  }
  var refs = [], addL = function(l){
    if(l && l !== propia && porLet[l] && refs.indexOf(l) < 0) refs.push(l);
  };
  var reRef = /\b(?:lo\s+mismo\s+que|mismo\s+que|igual\s+que|como|lo\s+de|[ií]dem|diferencia\s+(?:con|vs\.?|respecto\s+a)|distint[oa]\s+(?:a|de)|variante\s+de|base)\s+(?:en\s+)?(?:la\s+)?(?:opci[oó]n\s+|caja\s+)?([A-P])\b/g;
  var mr;
  while((mr = reRef.exec(s))) addL(mr[1]);
  var reRefCap = /\b(?:Lo\s+mismo\s+que|Mismo\s+que|Igual\s+que|Como|Lo\s+de|[IÍ]dem|Diferencia\s+(?:con|vs\.?|respecto\s+a)|Distint[oa]\s+(?:a|de)|Variante\s+de|Base)\s+(?:en\s+)?(?:la\s+)?(?:opci[oó]n\s+|caja\s+)?([A-P])\b/g;
  while((mr = reRefCap.exec(s))) addL(mr[1]);
  var reComb = /(?:^|[\s:(])(?:(?:hacer|ejecutar|correr|aplicar|combinar|encolar|mandar|seguir\s+con|las\s+dos|ambas|ambos|primero|en\s+secuencia|juntas|juntos|las\s+opciones|opciones|cajas|la\s+opci[oó]n|opci[oó]n|la\s+caja|caja|la|las)\s+)*(?:la\s+)?([A-P])(?:\s*(?:,|y(?:\s+(?:luego|despu[eé]s|tambi[eé]n))?|\+|m[aá]s|seguida\s+de|luego|despu[eé]s)\s+(?:(?:la|opci[oó]n|caja)\s+)?([A-P]))+(?![A-Za-z0-9_-])/g;
  var mc;
  while((mc = reComb.exec(s))){
    var frag = mc[0], reLet = /(?:^|[^A-Za-z0-9_-])([A-P])(?![A-Za-z0-9_-])/g, ml;
    while((ml = reLet.exec(frag))) addL(ml[1]);
  }
  if(!refs.length && /^\s*(?:(?:hacer|ejecutar|correr|aplicar|mandar|encolar|combinar)\s+)?(?:ambas|ambos|las\s+dos|los\s+dos|las\s+tres|los\s+tres|todas(?:\s+juntas)?|todos(?:\s+juntos)?)(?:\s+(?:en\s+secuencia|en\s+orden|juntas|juntos|a\s+la\s+vez|opciones|cajas))?\s*[.!]?\s*$/i.test(s)){
    var prevs = letrasDisp.filter(function(l){ return !propia || l < propia; });
    var sl = s.toLowerCase();
    if(sl.indexOf("tres") >= 0 && prevs.length >= 3) prevs.slice(0, 3).forEach(addL);
    else if((sl.indexOf("todas") >= 0 || sl.indexOf("todos") >= 0) && prevs.length >= 2) prevs.forEach(addL);
    else if(prevs.length >= 2) prevs.slice(0, 2).forEach(addL);
  }
  return refs.map(function(l){ return porLet[l]; });
}
function _ticketParaCajaWeb(m, o, refs){
  var txt = String((o && o.texto) || "");
  var mt = /\b(cx|mvp)[ _-]?(\d{3,6})\b/i.exec(txt);
  if(mt) return mt[1].toLowerCase() + mt[2];
  var temaM = normTema((m && (m.filaTema || m.tema || m.tag)) || temaActivo() || "");
  var esAwt = baseTema(temaM) === "awtomic";
  if(esAwt && typeof ticketDeTema === "function"){
    var tkTab = ticketDeTema(temaM);
    if(tkTab){
      var mtk = /\b(cx|mvp)[ _-]?(\d{3,6})\b/i.exec(String(tkTab));
      if(mtk) return mtk[1].toLowerCase() + mtk[2];
    }
  }
  if(esAwt && refs && refs.length){
    for(var i = 0; i < refs.length; i++){
      var mr = /\b(cx|mvp)[ _-]?(\d{3,6})\b/i.exec(String((refs[i] && refs[i].texto) || ""));
      if(mr) return mr[1].toLowerCase() + mr[2];
    }
  }
  return "";
}
function _slugBaseOpcionWeb(m, o, listaOps){
  var oid = m && m.opc_id ? String(m.opc_id).toLowerCase().replace(/[^a-z0-9]+/g, "") : "";
  var txt = String((o && o.texto) || "");
  var rawExp = String((o && o.slug) || "");
  if(!rawExp){
    var ms = /(?:^|\s)\{([a-z0-9][a-z0-9-]{0,63})\}(?=\s|$)/i.exec(txt);
    if(ms) rawExp = ms[1];
  }
  if(rawExp){
    var val = _validarSlugWeb(rawExp, oid, txt);
    if(val) return val;
  }
  var temaM = normTema((m && (m.filaTema || m.tema || m.tag)) || temaActivo() || "");
  var vis = cajaVista(txt).texto || txt;
  var refs = _refsOpcionesBrevesWeb(vis, o && o.letra, listaOps);
  var tk = _ticketParaCajaWeb(m, o, refs);
  var exclBase = tk ? (function(){ var e = {}; e[tk] = 1; return e; })() : null;
  if(refs.length >= 2){
    var wA = _palabraClaveOpcionWeb(refs[0].texto, temaM, exclBase);
    var exclB = {};
    if(tk) exclB[tk] = 1;
    wA.forEach(function(w){ exclB[w] = 1; });
    var wB = _palabraClaveOpcionWeb(refs[1].texto, temaM, exclB);
    if(!wB.length) wB = _palabrasDescriptivasWeb(refs[1].texto, temaM, exclBase, 1);
    var piezasC = (tk ? [tk] : []).concat(wA.slice(0, 1), (wA.length && wB.length ? ["y"] : []), wB.slice(0, 1));
    if(!tk && piezasC.length <= 3){
      var exP = {};
      piezasC.forEach(function(p){ exP[p] = 1; });
      var wB2 = _palabrasDescriptivasWeb(refs[1].texto, temaM, exP, 1);
      if(wB2.length && piezasC.concat(wB2).join("-").length <= 36) piezasC = piezasC.concat(wB2);
    }
    var candC = _normSlugWeb(piezasC.join("-"));
    if(candC && !_esSlugInvalidoWeb(candC, oid, "")) return candC;
  }else if(refs.length === 1){
    var difS = separarDiferencialCajaWeb(vis, o && o.letra, listaOps);
    var fuenteDif = (difS && difS.diferencia) ? difS.diferencia : vis;
    var extras = _palabrasDescriptivasWeb(fuenteDif, temaM, exclBase, 2);
    var esNegExp = /^\s*(?:sin|no|salvo|excepto)\b/i.test(fuenteDif)
      || !!(difS && (difS.conector === "salvo" || difS.conector === "salvo que" || difS.conector === "excepto" || difS.conector === "excepto que"));
    if(esNegExp && extras.length && extras[0] !== "sin") extras = ["sin"].concat(extras.slice(0, 2));
    var exclR = {};
    if(tk) exclR[tk] = 1;
    extras.forEach(function(w){ exclR[w] = 1; });
    var baseR = _palabraClaveOpcionWeb(refs[0].texto, temaM, exclR);
    if(!baseR.length) baseR = _palabrasDescriptivasWeb(refs[0].texto, temaM, exclR, 2);
    else if(!tk && extras.length <= 2){
      var exB2 = {};
      Object.keys(exclR).forEach(function(k){ exB2[k] = 1; });
      baseR.forEach(function(w){ exB2[w] = 1; });
      baseR = baseR.concat(_palabrasDescriptivasWeb(refs[0].texto, temaM, exB2, 1));
    }
    var pBase = baseR.slice(0, tk ? 1 : 2), pExt = extras.slice(0, 3);
    var pTot = (tk ? [tk] : []).concat(pBase, pExt);
    while(pTot.join("-").length > 40 && pBase.length > 0){ pBase.pop(); pTot = (tk ? [tk] : []).concat(pBase, pExt); }
    while(pTot.join("-").length > 40 && pExt.length > 1){ pExt.pop(); pTot = (tk ? [tk] : []).concat(pBase, pExt); }
    var cand1 = _normSlugWeb(pTot.join("-"));
    if(cand1 && !_esSlugInvalidoWeb(cand1, oid, "")) return cand1;
  }
  var ws = _palabrasDescriptivasWeb(vis, temaM, exclBase, 3);
  if(tk && ws.length){
    var pTk = [tk].concat(ws.slice(0, 3));
    while(pTk.join("-").length > 40 && pTk.length > 2) pTk.pop();
    var cTk = _normSlugWeb(pTk.join("-"));
    if(cTk && !_esSlugInvalidoWeb(cTk, oid, "")) return cTk;
  }
  if(ws.length){
    var cWs = _normSlugWeb(ws.slice(0, 3).join("-"));
    if(cWs && !_esSlugInvalidoWeb(cWs, oid, "")) return cWs;
  }
  var cuerpoMsg = String((m && m.texto) || "").replace(/^\s*(?:[-*]\s+)?\**OPCI[OÓ]N\s+[A-P]\b.*$/igm, " ");
  var wsCtx = _palabrasDescriptivasWeb(cuerpoMsg, temaM, exclBase, 2);
  var cCtx = _normSlugWeb((tk ? [tk] : []).concat(wsCtx).join("-"));
  if(cCtx && !_esSlugInvalidoWeb(cCtx, oid, "")) return cCtx;
  var baseTemaLim = _normSlugWeb(baseTema(temaM) || "flos") || "flos";
  return _normSlugWeb((tk || baseTemaLim) + "-accion-" + String((o && o.letra) || "a").toLowerCase());
}
function slugCajaOrden(m, o){
  var listaOps = _opcionesDeMsgParaSlug(m);
  var cand = _slugBaseOpcionWeb(m, o, listaOps);
  var letU = String((o && o.letra) || "").toUpperCase();
  if(!listaOps.length || !letU) return cand;
  var usados = {};
  for(var i = 0; i < listaOps.length; i++){
    var opI = listaOps[i];
    if(!opI || opI.escupir) continue;
    var lI = String(opI.letra || "").toUpperCase();
    if(lI === letU) break;
    var slI = _slugBaseOpcionWeb(m, opI, listaOps);
    if(slI) usados[slI] = 1;
  }
  if(!usados[cand]) return cand;
  var excl = {};
  cand.split("-").forEach(function(p){ excl[p] = 1; });
  var temaM = normTema((m && (m.filaTema || m.tema || m.tag)) || temaActivo() || "");
  var extras = _palabrasDescriptivasWeb((o && o.texto) || "", temaM, excl, 4);
  for(var j = 0; j < extras.length; j++){
    var prob = _normSlugWeb(cand + "-" + extras[j]);
    if(prob && !usados[prob]) return prob;
  }
  var k = 2;
  while(usados[cand + "-" + k]) k++;
  return _normSlugWeb(cand + "-" + k);
}
function _slugCajaOrdenLegacy(m, o){
  var raw = _normSlugWeb((o && o.slug) || "");
  if(/^[a-z0-9][a-z0-9-]{0,39}$/.test(raw)) return raw;
  var txt = String((o && o.texto) || "");
  var ms = /(?:^|\s)\{([a-z0-9][a-z0-9-]{0,63})\}(?=\s|$)/i.exec(txt);
  if(ms) return ms[1].toLowerCase().slice(0, 40).replace(/-+$/, "");
  var vis = cajaVista(txt).texto || txt;
  try{ vis = vis.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }catch(x){}
  var vacias = {para:1, con:1, sin:1, por:1, una:1, uno:1, los:1, las:1, del:1, que:1, como:1, hace:1, hacer:1, cuando:1, sobre:1, entre:1, desde:1, hasta:1};
  var ws = (vis.toLowerCase().match(/[a-z0-9]{3,}/g) || []).filter(function(w){ return !vacias[w]; }).slice(0, 3);
  var oid = m && m.opc_id ? String(m.opc_id).toLowerCase().replace(/[^a-z0-9]+/g, "") : "";
  var base = ws.join("-") + (oid ? (ws.length ? "-" : "") + oid : "");
  base = base.replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/g, "");
  if(/^[a-z0-9][a-z0-9-]{0,39}$/.test(base)) return base;
  return ("orden-" + (oid || "caja") + "-" + String((o && o.letra) || "a").toLowerCase()).slice(0, 40);
}
function _slugsCompatiblesCaja(m, o){
  var out = [];
  var add = function(s){
    s = String(s || "").trim().toLowerCase();
    if(s && out.indexOf(s) < 0) out.push(s);
  };
  add(slugCajaOrden(m, o));
  if(o && o.slug) add(_normSlugWeb(o.slug));
  add(_slugCajaOrdenLegacy(m, o));
  return out;
}
function resolverCuerpoDiferencialWeb(m, o){
  var raw = String((o && o.texto) || "").trim();
  var letra = String((o && o.letra) || "A").toUpperCase();
  var listaOps = _opcionesDeMsgParaSlug(m);
  var dif = separarDiferencialCajaWeb(raw, letra, listaOps);
  if(!dif || !listaOps.length){
    return {esDiferencial: false, cuerpo: raw, baseLetras: [], bases: []};
  }
  var porLet = {};
  for(var i = 0; i < listaOps.length; i++){
    var ol = String((listaOps[i] && listaOps[i].letra) || "").toUpperCase();
    if(ol) porLet[ol] = listaOps[i];
  }
  var bases = [], vistos = {};
  vistos[letra] = 1;
  var cola = [dif.base];
  while(cola.length){
    var lb = cola.shift();
    if(!lb || vistos[lb] || !porLet[lb]) continue;
    vistos[lb] = 1;
    var rawB = String(porLet[lb].texto || "").trim();
    var limB = _limpiarTagsPrefijoCajaWeb(rawB.replace(/\[base\s+resuelta\s+de\s+la\s+caja\s+[A-P]\s*:[^\]]*\]/ig, " "))
      .replace(/^\s*(?:\[pestana\s+[\w\/#-]+\]\s*)?tema\s+[\w\/#-]+\s*:\s*/i, "")
      .replace(/\[/g, "(").replace(/\]/g, ")").replace(/\s{2,}/g, " ").trim();
    bases.push({letra: lb, texto: limB, raw: rawB});
    var sub = separarDiferencialCajaWeb(rawB, lb, listaOps);
    if(sub && !vistos[sub.base]) cola.push(sub.base);
  }
  if(!bases.length) return {esDiferencial: false, cuerpo: raw, baseLetras: [], bases: []};
  var cuerpo = raw
    .replace(/^\s*(?:\[pestana\s+[\w\/#-]+\]\s*)?tema\s+[\w\/#-]+\s*:\s*/i, "")
    .replace(/(?:^|\s+)\{[a-z0-9][a-z0-9-]{0,63}\}(?=\s|$)/i, " ")
    .replace(/\s{2,}/g, " ").trim();
  // Heredar tags tecnicos faltantes (`[modelo:]`, `[toca:]`, `[hilo:]`) desde la base si la variante los omitio
  var rawPrim = bases[bases.length - 1].raw;
  var rawInm = bases[0].raw;
  var heredar = [
    /\[\s*modelo\s*:[^\]\n]+\]/i,
    /\[\s*toca\s*:[^\]\n]+\]/i,
    /\[\s*hilo\s*:[^\]\n]+\]/i
  ];
  var prefH = [];
  heredar.forEach(function(rx){
    if(!rx.test(cuerpo)){
      var mh = rx.exec(rawInm) || rx.exec(rawPrim);
      if(mh) prefH.push(mh[0]);
    }
  });
  if(prefH.length) cuerpo = prefH.join(" ") + " " + cuerpo;
  var marcas = [];
  for(var k = bases.length - 1; k >= 0; k--){
    var bk = bases[k];
    if(bk.texto && cuerpo.toLowerCase().indexOf("[base resuelta de la caja " + bk.letra.toLowerCase() + ":") < 0){
      marcas.push("[base resuelta de la caja " + bk.letra + ": " + bk.texto + "]");
    }
  }
  if(marcas.length) cuerpo = (cuerpo + " " + marcas.join(" ")).trim();
  return {
    esDiferencial: true,
    cuerpo: cuerpo,
    baseLetras: bases.map(function(x){ return x.letra; }),
    bases: bases.map(function(x){ return {letra: x.letra, texto: x.texto}; })
  };
}
function ordenCajaLinea(m, o, tema){
  var t = normTema(tema || (m && (m.tema || m.tag)) || temaActivo() || "flos");
  if(!t || t === AUTO) t = "flos";
  var pref = esClon(t) ? ("[pestana " + t + "] tema " + baseTema(t) + ": ") : ("tema " + t + ": ");
  var slug = slugCajaOrden(m, o);
  if(o && slug) o._slugDesc = slug;
  var resDif = resolverCuerpoDiferencialWeb(m, o);
  var cuerpo = (resDif.esDiferencial ? resDif.cuerpo : String((o && o.texto) || "").trim())
    .replace(/^\s*(?:\[pestana\s+[\w\/#-]+\]\s*)?tema\s+[\w\/#-]+\s*:\s*/i, "")
    .replace(/(?:^|\s+)\{[a-z0-9][a-z0-9-]{0,63}\}(?=\s|$)/i, " ")
    .replace(/\s{2,}/g, " ").trim();
  var letra = String((o && o.letra) || "A").toUpperCase();
  var firma = /facundo toc[oó] la caja/i.test(cuerpo) ? "" : (
    resDif.esDiferencial
      ? (" [facundo tocó la caja " + letra + " y ese es su texto literal: aplicar la base completa de la caja " +
         resDif.baseLetras.join(", ") + " con la modificación puntual de la caja " + letra +
         "; ninguna otra letra del menú autoriza nada; el contexto está en la charla previa de la pestaña]")
      : (" [facundo tocó la caja " + letra + " y ese es su texto literal: hacer SOLO eso, ninguna otra letra del menú autoriza nada; el contexto está en la charla previa de la pestaña]")
  );
  var tagPest = /\[pestana\s+[\w\/#-]+\]/i.test(pref + " " + cuerpo) ? "" : (" [pestana " + t + "]");
  return "orden: " + pref + (slug ? "{" + slug + "} " : "") + cuerpo + firma + tagPest;
}
function idFrenarCajaOrden(m, o){
  var slug = slugCajaOrden(m, o);
  var compat = _slugsCompatiblesCaja(m, o);
  var letO = String((o && o.letra) || "").toUpperCase();
  var ag = (typeof ctx.widDatos !== "undefined" && ctx.widDatos && (ctx.widDatos.agente || ctx.widDatos.agent)) || null;
  var filas = ag ? (ag.tabla || []).concat(ag.corriendo || [], ag.programadas || []) : [];
  var temaM = (m && (m.filaTema || m.tema)) || temaActivo();
  var vivas = [];
  for(var i = 0; i < filas.length; i++){
    var f = filas[i];
    if(!f || (f.estado !== "corriendo" && f.estado !== "cola" && f.estado !== "corre")) continue;
    if(!mismaPestana(pestanaDeFilaCola(f), temaM)) continue;
    var nom = String(f.nombre || f.slug || "").trim().toLowerCase();
    var comp = String(f.completo || f.texto || "");
    if(!nom || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(nom)) continue;
    var mLet = /facundo toc[oó] la caja ([A-P])\b/i.exec(comp);
    if(letO && mLet && mLet[1].toUpperCase() !== letO) continue;
    vivas.push({nom: nom, base: nom.replace(/-\d+$/, ""), comp: comp});
  }
  for(var p1 = 0; p1 < vivas.length; p1++) if(vivas[p1].nom === slug) return vivas[p1].nom;
  for(var p2 = 0; p2 < vivas.length; p2++) if(vivas[p2].base === slug) return vivas[p2].nom;
  for(var p3 = 0; p3 < vivas.length; p3++){
    if(compat.indexOf(vivas[p3].nom) >= 0 || compat.indexOf(vivas[p3].base) >= 0) return vivas[p3].nom;
  }
  for(var p4 = 0; p4 < vivas.length; p4++){
    if(textoCajaIgual(vivas[p4].comp, o && o.texto)) return vivas[p4].nom;
  }
  return slug;
}
function frenarCajaLinea(m, o){ return "frenar {" + idFrenarCajaOrden(m, o) + "}"; }
function frenarAutoLinea(m, af){
  var oAf = {slug: af.slug, texto: af.resumen || af.texto, letra: ""};
  return "frenar {" + idFrenarCajaOrden(m, oAf) + "}";
}
function revertirAutoLinea(m, af, tema){
  var t = normTema(tema || (m && (m.tema || m.tag)) || temaActivo() || "flos");
  if(!t || t === AUTO) t = "flos";
  var pref = esClon(t) ? ("[pestana " + t + "] tema " + baseTema(t) + ": ") : ("tema " + t + ": ");
  var cuerpo = "";
  var agInfo = _dedAgFilas();
  if(agInfo && agInfo.filas.length){
    for(var i = 0; i < agInfo.filas.length; i++){
      var f = agInfo.filas[i];
      if(!f || !mismaPestana(pestanaDeFilaCola(f), t)) continue;
      var nom = String(f.nombre || f.slug || "").trim().toLowerCase();
      var base = nom.replace(/-\d+$/, "");
      if(nom !== af.slug && base !== af.slug) continue;
      var comp = String(f.completo || f.texto || "").trim();
      if(comp){
        cuerpo = comp
          .replace(/^\s*-\s*\[.\]\s*/, "")
          .replace(/(?:\s*\((?:(?:frenada|cancelada)\s+por\s+facundo[^)]*|de\s+chat|por\s+[\w-]+)\))+\s*$/ig, "")
          .replace(/\s*\[contexto\s+c[0-9a-f]{10}(?::[^\]\n]*)?\]/ig, "")
          .replace(/\s*\[facundo\s+toc[oó]\s+la\s+caja\s+[^\]]*\]/ig, "")
          .replace(/^\s*(?:\[pestana\s+[\w\/#-]+\]\s*)?tema\s+[\w\/#-]+\s*:\s*/i, "")
          .replace(new RegExp("^\\{" + af.slug.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&") + "(?:-\\d+)?\\}\\s*", "i"), "")
          .trim();
        if(cuerpo) break;
      }
    }
  }
  if(!cuerpo) cuerpo = String(af.resumen || "").trim();
  if(!cuerpo && m && m.texto){
    var prosa = [];
    String(m.texto || "").split("\n").forEach(function(ln){
      if(!RE_AUTO_ARRANQUE.test(ln)) prosa.push(ln);
    });
    cuerpo = prosa.join(" ").replace(/^\s*(?:\[[\w\/#~-]+\]\s*)+/, "").replace(/\s+/g, " ").trim();
  }
  if(!cuerpo && m && m.pregunta) cuerpo = String(m.pregunta).replace(/\s+/g, " ").trim();
  if(!cuerpo) cuerpo = "Ejecutar tarea " + af.slug;
  var marcaAuto = /\[auto-reversible\b/i.test(cuerpo) ? "" : " [auto-reversible]";
  var tagPest = /\[pestana\s+[\w\/#-]+\]/i.test(pref + " " + cuerpo) ? "" : (" [pestana " + t + "]");
  return ("orden: " + pref + "{" + af.slug + "} " + cuerpo + marcaAuto + tagPest).replace(/\s{2,}/g, " ").trim();
}
function estadoDeducidoAutoFrenar(m, af){
  af = af || autoFrenarDe(m);
  var est = {l: "", ts: 0, h: {}};
  if(!m || !af || typeof ctx.msgs === "undefined" || !Array.isArray(ctx.msgs)) return est;
  var ixM = _msgsIndexDe(m);
  var tema = normTema(m.filaTema || m.tema || temaActivo() || "");
  var tsM = fecha(m.iso);
  var ixSig = ctx.msgs.length, tsSig = 0;
  if(ixM >= 0){
    for(var s = ixM + 1; s < ctx.msgs.length; s++){
      var ms = ctx.msgs[s];
      if(!ms || ms.clase !== "agente") continue;
      if(!mismaPestana(normTema(ms.filaTema || ms.tema || ""), tema)) continue;
      var afS = autoFrenarDe(ms);
      var mismoSl = !!(afS && afS.slug === af.slug);
      if(!mismoSl && tieneCajas(ms)){
        mismoSl = cajasDe(ms).lista.some(function(op){
          return esCajaOrden(op) && _slugsCompatiblesCaja(ms, op).indexOf(af.slug) >= 0;
        });
      }
      if(mismoSl){ ixSig = s; tsSig = fecha(ms.iso) || 1; break; }
    }
  }
  var jIni = Math.max(0, ixM >= 0 ? ixM - 6 : 0);
  for(var j = jIni; j < ixSig; j++){
    if(j === ixM) continue;
    var mk = ctx.msgs[j];
    if(!mk || mk.clase !== "yo") continue;
    var oc = ordenCajaMsg(mk.texto);
    if(!oc) continue;
    var ocT = normTema(oc.tema || mk.filaTema || mk.tema || "");
    if(!mismaPestana(ocT, tema)) continue;
    var tsO = fecha(mk.iso) || j;
    if(ixM >= 0 && j < ixM && (!tsM || !tsO || (tsM - tsO) > 30000 || (tsO - tsM) > 300000)) continue;
    var ocBase = oc.slug ? oc.slug.replace(/-\d+$/, "") : "";
    var coincide = oc.slug === af.slug || ocBase === af.slug ||
      (oc.slugs && oc.slugs.some(function(x){ return x === af.slug || x.replace(/-\d+$/, "") === af.slug; }));
    if(!coincide) continue;
    if(oc.tipo === "frenar"){
      est = {l: "F", ts: tsO, h: conHoras(est, "F", tsO)};
    } else if(oc.tipo === "encolar"){
      est = {l: "", ts: tsO, h: {}};
    }
  }
  var agInfo = _dedAgFilas();
  if(agInfo && agInfo.filas.length){
    var mejorFila = null, mejorTs = -1, mejorN = -1;
    for(var fi = 0; fi < agInfo.filas.length; fi++){
      var f = agInfo.filas[fi];
      if(!f || !mismaPestana(pestanaDeFilaCola(f), tema)) continue;
      var nom = String(f.nombre || f.slug || "").trim().toLowerCase();
      if(nom !== af.slug && nom.replace(/-\d+$/, "") !== af.slug) continue;
      var tsF = fecha(f.terminada_ts || f.pedida_ts || f.iniciada_ts || "") || 0;
      if(tsM && tsF && tsF < tsM - 30000) continue;
      if(tsSig > 1 && tsF && tsF >= tsSig - 5000) continue;
      var nF = +f.n || 0;
      if(tsF > mejorTs || (tsF === mejorTs && nF > mejorN)){
        mejorFila = f; mejorTs = tsF; mejorN = nF;
      }
    }
    if(mejorFila){
      var esFren = mejorFila.estado === "frenada" || mejorFila.estado === "cancelada" ||
        /\(\s*(?:frenada|cancelada)\s+por\s+facundo\b/i.test(String(mejorFila.completo || mejorFila.detalle || ""));
      var esAct = mejorFila.estado === "cola" || mejorFila.estado === "corriendo" || mejorFila.estado === "corre";
      var tsRef = mejorTs || tsM || 1;
      if(esFren && tsRef >= (est.ts || 0)){
        est = {l: "F", ts: tsRef, h: conHoras(est, "F", mejorTs || tsM || 0)};
      } else if(esAct && mejorTs && mejorTs > (est.ts || 0)){
        est = {l: "", ts: mejorTs, h: {}};
      }
    }
  }
  return est;
}
function estadoAutoFrenar(m, af){
  af = af || autoFrenarDe(m);
  try{
    if(opcLsActivo && (!_dedBatch || _opcLsBatch !== _dedBatch)){
      if(_dedBatch) _opcLsBatch = _dedBatch;
      if(localStorage.getItem("agente_opciones") === null){
        opcHecho = {}; opcRemoto = {}; opcOptimista = {}; opcLsActivo = false;
      }
    }
  }catch(x){}
  if(!m || !af) return {l: "", ts: 0, h: {}};
  var k = claveCajas(m), opt = opcOptimista[k], loc = opcHecho[k], ded = estadoDeducidoAutoFrenar(m, af), tsM = fecha(m.iso);
  if(opt){
    var lOpt = (opt.l || "").indexOf("F") >= 0 ? "F" : "";
    return {l: lOpt, ts: +opt.ts || Date.now(), h: limpiarHoras(lOpt, opt.h), optimista: true, confirmando: opt.confirmando || ""};
  }
  if(typeof loc === "string") loc = {l: loc === "-" ? "" : loc, ts: 1};
  var cands = [ded];
  if(loc) cands.push(loc);
  if(opcRemoto){
    if(opcRemoto[k]) cands.push(opcRemoto[k]);
    var rH = m.texto ? opcRemoto["h:" + llaveLlegada(m)] : null;
    if(rH && (!tsM || (+rH.ts || 0) >= tsM - 60000)) cands.push(rH);
  }
  var gana = cands[0];
  for(var ci = 1; ci < cands.length; ci++){
    if((+cands[ci].ts || 0) >= (+gana.ts || 0)) gana = cands[ci];
  }
  var lOk = (gana.l || "").indexOf("F") >= 0 ? "F" : "";
  return {l: lOk, ts: +gana.ts || 0, h: limpiarHoras(lOk, gana.h)};
}
function ordenCajaMsg(texto){
  var pc = partirCita(texto), lineas = String(pc.cuerpo || "").trim().split("\n"), m;
  var p0 = (lineas[0] || "").trim();
  if((m = RE_ORDEN_CAJA.exec(p0))){
    var slugs = [];
    lineas.forEach(function(l){
      var ml = RE_ORDEN_CAJA.exec(l.trim());
      if(ml && ml[3]) slugs.push(ml[3].toLowerCase());
    });
    var mp = /\[pestana\s+([\w\/#-]+)\]/i.exec(p0);
    return {tipo: "encolar", tema: normTema((mp && mp[1]) || m[1] || m[2]), slug: (m[3] || "").toLowerCase(),
            slugs: slugs, texto: (m[4] || "").trim()};
  }
  if((m = RE_FRENAR_CAJA.exec(p0))){
    return {tipo: "frenar", slug: m[1].toLowerCase(), slugs: [m[1].toLowerCase()]};
  }
  return null;
}
function esMensajeCaja(texto){ return !!codigoCaja(texto) || !!ordenCajaMsg(texto) || !!esMensajeEscupir(texto); }
function normCita(t){ return U.normCita(t); }
function lineasCita(m){
  var o = opcionesDe(m.texto);
  return String(o.cuerpo !== null ? o.cuerpo : (m.texto || "")).split("\n")
    .map(function(x){ return x.replace(/\s+/g, " ").trim(); }).filter(function(x){ return x !== ""; });
}
// la cita de una caja vieja: `> flaudio hh:mm: (antes `> claudio`, se sigue leyendo) <titulo o primeras 2 lineas>` + linea vacia (la separa `marcas_chat`)
function citaCaja(m){
  var ls = lineasCita(m).slice(0, 2).map(function(x){ return x.length > CITA_CHARS ? x.slice(0, CITA_CHARS - 1) + "…" : x; });
  if(!ls.length) ls = [""];
  return ls.map(function(x, i){ return "> " + (i === 0 ? "flaudio " + hhmmDe(m) + ": " : "") + x; }).join("\n") + "\n\n";
}
// {cita, cuerpo} de un mensaje de f (sin el `tema x:` de la pestaña)
function partirCita(texto){
  var t = String(texto || "").replace(/^\s*tema\s+[\w\/#-]+\s*:\s*/i, "");
  var mm = /^((?:[ \t]*>[^\n]*(?:\n|$))+)\s*/.exec(t);
  return mm ? {cita: mm[1], cuerpo: t.slice(mm[0].length).trim()} : {cita: "", cuerpo: t.trim()};
}
function citaEsDe(cita, m){
  // 1660: la hora de la cita sale en 12 h, pero una caja vieja (o un dispositivo sin actualizar) la dejo en
  // 24 h: las dos se normalizan antes de comparar, asi una cita de ayer sigue enganchando con su mensaje.
  var mm = /^\s*>\s*[fc]laudio\s+(\d{1,2}:\d\d(?:\s*[ap]m)?)\s*:\s*(.*)$/m.exec(cita || "");
  if(!mm || norm12(mm[1]) !== norm12(hhmmDe(m))) return false;
  var q = normCita(mm[2].replace(/^\[[\w\/#-]+\]\s*/, "")).replace(/…$/, "").slice(0, 24), ls = lineasCita(m);
  return !q || normCita(ls[0] || "").indexOf(q) === 0;
}
function letrasDe(txt){ return (String(txt).match(/[A-P]/g) || []).filter(function(l, i, a){ return a.indexOf(l) === i; }).sort().join(""); }
function tieneCajas(m){
  if(!m || m.clase !== "agente") return false;
  if(m._tc === undefined || m._tcT !== m.texto){ m._tc = cajasDe(m).lista.length > 0; m._tcT = m.texto; }
  return m._tc;
}
// la caja mas reciente de la pestaña antes del mensaje de indice `j`
// {l, ts} de una caja segun los mensajes de f que vinieron despues (lo que ven los otros dispositivos)
// 1203: la hora de cada letra sale del mensaje que la eligio (su `iso`, que desde 1194 es cuando facundo
// apreto enviar). al sumar, la letra que ya estaba conserva la hora de su mensaje, no la del nuevo.
function conHoras(est, letras, ts){
  var h = {};
  letras.split("").forEach(function(l){ h[l] = (est.h || {})[l] || ts; });
  return h;
}
// 6256 {aislar-cajas-marcadas-pestanas}: una caja se marca solo con lo de SU pestaña o subpestaña exacta. `deEstaTab` deja
// pasar la sub al padre (la charla del padre muestra a sus subs), pero marcar una caja con una orden de otra sub o de
// otro tema es el cruce: ahi manda la igualdad de `normTema`. sin dato de pestaña de un lado no se puede decir que
// es otra, y se deja pasar solo si NO hay nada que comparar.
function mismaPestana(a, b){
  a = normTema(a || ""); b = normTema(b || "");
  return !a || !b || a === b;
}
// la pestaña de una fila de la cola: `[pestana x]` de la orden, si no su `tema x:`, si no el `tema` de la fila
function pestanaDeFilaCola(f){
  var c = String((f && (f.completo || f.texto)) || "");
  var mp = /\[pestana\s+([\w\/#-]+)\]/i.exec(c) || /(?:^|\s)tema\s+([\w\/#-]+)\s*:/i.exec(c);
  return normTema((mp && mp[1]) || (f && f.tema) || "");
}
// {caja-marcada-heredada}: el texto de una orden mandada y el de una caja, sin la llave del slug ni diferencias de espacio
function textoCajaIgual(a, b){
  function n(t){ return String(t || "").replace(/(?:^|\s)\{[a-z0-9][a-z0-9-]{0,39}\}(?=\s|$)/ig, " ").replace(/\s+/g, " ").trim().toLowerCase(); }
  a = n(a); b = n(b);
  return !!a && !!b && (a === b || a.indexOf(b) >= 0);
}
// {corregir-estado-y-tablero}: filtra letras contra las opciones reales de la caja para que nunca quede un fantasma
function letrasEnLista(letras, lista){
  if(!letras || !lista || !lista.length) return "";
  var ok = {};
  lista.forEach(function(op){ if(op && op.letra) ok[op.letra] = 1; });
  return letrasDe(letras).split("").filter(function(l){ return !!ok[l]; }).join("");
}
var _dedIdx = null, _dedBatch = 0, _dedBatchSeq = 0, _opcLsBatch = 0;
function _invalidarDedIdx(){ _dedIdx = null; }
function _dedAgFilas(){
  var ag = (typeof ctx.widDatos !== "undefined" && ctx.widDatos && (ctx.widDatos.agente || ctx.widDatos.agent)) || null;
  if(!ag) return null;
  var t = ag.tabla || [], c = ag.corriendo || [], p = ag.programadas || [], h = ag.hechas || [], u = ag.ultimas || [];
  if(!t.length && !c.length && !p.length && !h.length && !u.length) return {ag: ag, filas: []};
  return {ag: ag, filas: t.concat(c, p, h, u)};
}
function _dedIdxValido(idx){
  if(!idx || idx.msgs !== ctx.msgs || idx.len !== ctx.msgs.length) return false;
  if(_dedBatch && idx.batch === _dedBatch) return true;
  var refs = idx.refs, txts = idx.txts, isos = idx.isos, temas = idx.temas, clases = idx.clases, oids = idx.oids, opcs = idx.opcs;
  for(var k = 0; k < idx.len; k++){
    var mk = ctx.msgs[k];
    if(mk !== refs[k] || mk.texto !== txts[k] || mk.iso !== isos[k] || (mk.filaTema || mk.tema || "") !== temas[k]
       || mk.clase !== clases[k] || mk.opc_id !== oids[k] || mk.opciones !== opcs[k]) return false;
  }
  var agInfo = _dedAgFilas();
  if(!agInfo){
    if(idx.agFilasLen !== 0) return false;
  }else{
    var fl = agInfo.filas;
    if(fl.length !== idx.agFilasLen) return false;
    var aR = idx.agRefs, aE = idx.agEsts;
    for(var fi = 0; fi < fl.length; fi++){
      var f = fl[fi];
      if(f !== aR[fi] || (f && f.estado) !== aE[fi]) return false;
    }
  }
  if(_dedBatch) idx.batch = _dedBatch;
  return true;
}
function _obtenerDedIdx(){
  if(_dedIdxValido(_dedIdx)) return _dedIdx;
  var len = ctx.msgs.length;
  var pos = typeof Map !== "undefined" ? new Map() : null;
  var refs = new Array(len), txts = new Array(len), isos = new Array(len), temas = new Array(len);
  var clases = new Array(len), oids = new Array(len), opcs = new Array(len);
  var cajasAgente = [], slugCajas = {};
  var yoAccPorTab = {}, yoAccSinTema = [], yoAccTodos = [];
  var yoTxtPorTab = {}, yoTxtSinTema = [], yoTxtTodos = [];
  var yoPorCod = {};
  for(var k = 0; k < len; k++){
    var mk = ctx.msgs[k];
    if(pos) pos.set(mk, k);
    refs[k] = mk; txts[k] = mk.texto; isos[k] = mk.iso;
    temas[k] = mk.filaTema || mk.tema || "";
    clases[k] = mk.clase; oids[k] = mk.opc_id; opcs[k] = mk.opciones;
    if(!mk) continue;
    if(mk.clase === "agente" && tieneCajas(mk)){
      var mt = normTema(mk.filaTema || mk.tema || ""), mts = fecha(mk.iso);
      cajasAgente.push({idx: k, m: mk, tema: mt, ts: mts});
      var o2 = cajasDe(mk), vistosSl = null;
      for(var oi = 0; oi < o2.lista.length; oi++){
        var op2 = o2.lista[oi];
        if(!esCajaOrden(op2)) continue;
        var sls2 = _slugsCompatiblesCaja(mk, op2);
        if(!vistosSl) vistosSl = {};
        for(var si2 = 0; si2 < sls2.length; si2++){
          var sl2 = sls2[si2];
          if(!sl2 || vistosSl[sl2]) continue;
          vistosSl[sl2] = 1;
          if(!slugCajas[sl2]) slugCajas[sl2] = [];
          slugCajas[sl2].push({idx: k, tema: mt, ts: mts});
        }
      }
      continue;
    }
    if(mk.clase !== "yo") continue;
    var oc = ordenCajaMsg(mk.texto);
    if(oc){
      var ocT = normTema(oc.tema || mk.filaTema || mk.tema || "");
      var entOc = {j: k, x: mk, kind: "oc", oc: oc, tema: ocT, ts: fecha(mk.iso) || k,
                   mLetO: /facundo toc[oó] la caja ([A-P])\b/i.exec(oc.texto || "")};
      yoAccTodos.push(entOc);
      if(ocT){ (yoAccPorTab[ocT] || (yoAccPorTab[ocT] = [])).push(entOc); }
      else yoAccSinTema.push(entOc);
      continue;
    }
    var cc = codigoCaja(mk.texto);
    if(cc){
      var entCc = {j: k, x: mk, kind: "cc", cc: cc, ts: fecha(mk.iso) || k};
      (yoPorCod[cc.id] || (yoPorCod[cc.id] = [])).push(entCc);
      continue;
    }
    var pc = partirCita(mk.texto), tsReal = fecha(mk.iso), tsY = tsReal || k;
    var xTema = normTema(mk.filaTema || mk.tema || "");
    var mArr = RE_ARREPENTI.exec(pc.cuerpo);
    var mEl = mArr ? null : RE_ELEGIDAS.exec(pc.cuerpo);
    var entY = {j: k, x: mk, kind: mArr ? "arr" : (mEl ? "el" : "txt"), pc: pc, mArr: mArr, mEl: mEl,
                esEsc: esMensajeEscupir(mk.texto), tema: xTema, tsReal: tsReal, ts: tsY, cajaPorTema: null};
    if(mArr || mEl){
      yoAccTodos.push(entY);
      if(xTema){ (yoAccPorTab[xTema] || (yoAccPorTab[xTema] = [])).push(entY); }
      else yoAccSinTema.push(entY);
    }else{
      yoTxtTodos.push(entY);
      if(xTema){ (yoTxtPorTab[xTema] || (yoTxtPorTab[xTema] = [])).push(entY); }
      else yoTxtSinTema.push(entY);
    }
  }
  var agInfo = _dedAgFilas();
  var agFilasLen = 0, agRefs = [], agEsts = [], colaPorSlug = {};
  if(agInfo && agInfo.filas.length){
    var fl = agInfo.filas;
    agFilasLen = fl.length;
    agRefs = new Array(agFilasLen);
    agEsts = new Array(agFilasLen);
    var reLlave = /\{([^{}]+)\}/g;
    for(var fi = 0; fi < agFilasLen; fi++){
      var f = fl[fi];
      agRefs[fi] = f;
      agEsts[fi] = f && f.estado;
      if(!f || f.estado === "borrada" || f.estado === "frenada" || f.estado === "cancelada") continue;
      var nomF = String(f.nombre || f.slug || "").trim().toLowerCase();
      var compF = String(f.completo || f.texto || "");
      var row = {pestana: pestanaDeFilaCola(f),
                 mLet: /facundo toc[oó] la caja ([A-P])\b/i.exec(compF),
                 tsPed: fecha(f.pedida_ts || f.iniciada_ts || "")};
      if(nomF){
        var keysF = [nomF];
        var baseF = nomF.replace(/-\d+$/, "");
        if(baseF && keysF.indexOf(baseF) < 0) keysF.push(baseF);
        var sinSufF = _limpiarSufijoAleatorioWeb(baseF || nomF, "", compF);
        if(sinSufF && keysF.indexOf(sinSufF) < 0) keysF.push(sinSufF);
        for(var ki = 0; ki < keysF.length; ki++){
          (colaPorSlug[keysF[ki]] || (colaPorSlug[keysF[ki]] = [])).push(row);
        }
      }else if(compF){
        var lowC = compF.toLowerCase(), vistoF = {}, mf;
        reLlave.lastIndex = 0;
        while((mf = reLlave.exec(lowC))){
          var slF = mf[1];
          if(slF && !vistoF[slF]){
            vistoF[slF] = 1;
            (colaPorSlug[slF] || (colaPorSlug[slF] = [])).push(row);
          }
        }
      }
    }
  }
  _dedIdx = {
    msgs: ctx.msgs, len: len, batch: _dedBatch,
    pos: pos, refs: refs, txts: txts, isos: isos, temas: temas, clases: clases, oids: oids, opcs: opcs,
    cajasAgente: cajasAgente, slugCajas: slugCajas,
    yoAccPorTab: yoAccPorTab, yoAccSinTema: yoAccSinTema, yoAccTodos: yoAccTodos,
    yoTxtPorTab: yoTxtPorTab, yoTxtSinTema: yoTxtSinTema, yoTxtTodos: yoTxtTodos,
    yoPorCod: yoPorCod,
    agFilasLen: agFilasLen, agRefs: agRefs, agEsts: agEsts, colaPorSlug: colaPorSlug,
    cache: {}
  };
  return _dedIdx;
}
function _dedCajaAlMandar(idx, ent, tema){
  if(ent.cajaPorTema && ent.cajaPorTema[tema] !== undefined) return ent.cajaPorTema[tema];
  var arr = idx.cajasAgente, lo = 0, hi = arr.length;
  while(lo < hi){
    var mid = (lo + hi) >> 1;
    if(arr[mid].idx < ent.j) lo = mid + 1; else hi = mid;
  }
  var res = null, t = ent.tsReal;
  for(var ci = lo - 1; ci >= 0; ci--){
    var e = arr[ci];
    if(!mismaPestana(e.tema, tema)) continue;
    if(!t || !e.ts || e.ts <= t){ res = e.m; break; }
  }
  if(!ent.cajaPorTema) ent.cajaPorTema = {};
  ent.cajaPorTema[tema] = res;
  return res;
}
function estadoDeducido(m){
  var idx = _obtenerDedIdx();
  var i = idx.pos ? idx.pos.get(m) : ctx.msgs.indexOf(m);
  var est = {l: "", ts: 0, h: {}};
  if(i === undefined || i < 0) return est;
  var tema = normTema(m.filaTema || m.tema || temaActivo() || "");
  var cKey = i + "|" + tema;
  if(idx.cache[cKey]) return idx.cache[cKey];
  var o = cajasDe(m), tsM = fecha(m.iso);
  var frenadasSlug = {};
  function hayOtraCajaSlug(desde, hasta, sl, tsMax){
    if(!sl) return false;
    var arr = idx.slugCajas[sl];
    if(!arr || !arr.length) return false;
    for(var kk = 0; kk < arr.length; kk++){
      var e = arr[kk];
      if(e.idx < desde) continue;
      if(e.idx >= hasta) break;
      if(!mismaPestana(e.tema, tema)) continue;
      if(tsMax && e.ts && e.ts > tsMax) continue;
      return true;
    }
    return false;
  }
  var jIni = Math.max(0, i - 6);
  var tieneCmd = o.lista.some(function(op){ return !!(op && op.cmd); });
  var tieneEsc = o.lista.some(esCajaEscupir);
  var oid = m.opc_id ? String(m.opc_id).toLowerCase() : "";
  var listas = [];
  if(tema){
    if(idx.yoAccPorTab[tema] && idx.yoAccPorTab[tema].length) listas.push(idx.yoAccPorTab[tema]);
    if(idx.yoAccSinTema.length) listas.push(idx.yoAccSinTema);
  }else if(idx.yoAccTodos.length){
    listas.push(idx.yoAccTodos);
  }
  if(oid && idx.yoPorCod[oid] && idx.yoPorCod[oid].length) listas.push(idx.yoPorCod[oid]);
  if(tieneCmd){
    if(tema){
      if(idx.yoTxtPorTab[tema] && idx.yoTxtPorTab[tema].length) listas.push(idx.yoTxtPorTab[tema]);
      if(idx.yoTxtSinTema.length) listas.push(idx.yoTxtSinTema);
    }else if(idx.yoTxtTodos.length){
      listas.push(idx.yoTxtTodos);
    }
  }
  var candsYo = null;
  if(listas.length === 1) candsYo = listas[0];
  else if(listas.length > 1){
    candsYo = [];
    for(var li = 0; li < listas.length; li++) candsYo = candsYo.concat(listas[li]);
    candsYo.sort(function(a, b){ return a.j - b.j; });
  }
  if(candsYo && candsYo.length){
    // busqueda binaria al primer e.j >= jIni
    var loY = 0, hiY = candsYo.length;
    while(loY < hiY){
      var midY = (loY + hiY) >> 1;
      if(candsYo[midY].j < jIni) loY = midY + 1; else hiY = midY;
    }
    for(var yi = loY; yi < candsYo.length; yi++){
      var ey = candsYo[yi], j = ey.j;
      if(j === i) continue;
      if(ey.kind === "oc"){
        var oc = ey.oc, tsO = ey.ts;
        if(j < i && (!tsM || !tsO || (tsM - tsO) > 30000 || (tsO - tsM) > 300000)) continue;
        var mLetO = ey.mLetO;
        var opsO = o.lista.filter(function(op){
          if(!esCajaOrden(op)) return false;
          if(mLetO && mLetO[1].toUpperCase() !== op.letra) return false;
          var sls = _slugsCompatiblesCaja(m, op);
          var ocBase = oc.slug ? oc.slug.replace(/-\d+$/, "") : "";
          var matchSl = null;
          for(var si = 0; si < sls.length; si++){
            var sl = sls[si];
            if(!sl) continue;
            if(oc.slug === sl || ocBase === sl || (oc.slugs && oc.slugs.some(function(x){ return x === sl || x.replace(/-\d+$/, "") === sl; }))){
              matchSl = sl;
              break;
            }
          }
          if(matchSl){
            if(oc.tipo === "encolar"){
              if(j < i && hayOtraCajaSlug(0, i, matchSl, tsO + 5000)) return false;
              if(j > i && hayOtraCajaSlug(i + 1, j, matchSl, tsO + 5000)) return false;
            }
            return true;
          }
          if(oc.slug || (oc.slugs && oc.slugs.length)) return false;
          return oc.tipo === "encolar" && textoCajaIgual(oc.texto, op.texto);
        });
        if(opsO.length){
          if(oc.tipo === "frenar"){
            var qO = est.l;
            opsO.forEach(function(op){
              qO = qO.replace(new RegExp("[" + op.letra + "]", "g"), "");
              _slugsCompatiblesCaja(m, op).forEach(function(slF){
                if(slF) frenadasSlug[slF] = Math.max(frenadasSlug[slF] || 0, tsO);
              });
            });
            est = {l: qO, ts: tsO, h: conHoras(est, qO, tsO)};
          } else {
            var lO = letrasDe((est.l || "") + opsO.map(function(op){ return op.letra; }).join(""));
            est = {l: lO, ts: tsO, h: conHoras(est, lO, tsO)};
          }
        }
        continue;
      }
      if(ey.kind === "cc"){
        var cc = ey.cc, tsC = ey.ts;
        if(cc.arrepentir){
          var qd = est.l.replace(new RegExp("[" + cc.letras + "]", "g"), "");
          est = {l: qd, ts: tsC, h: conHoras(est, qd, tsC)};
        }else{
          var lcc = letrasEnLista(cc.letras, o.lista);
          if(lcc) est = {l: lcc, ts: tsC, h: conHoras(est, lcc, tsC)};
        }
        continue;
      }
      if(j < i) continue;
      if(ey.esEsc && !tieneEsc) continue;
      var pc = ey.pc, ts = ey.ts;
      var mia = pc.cita ? citaEsDe(pc.cita, m) : _dedCajaAlMandar(idx, ey, tema) === m;
      if(ey.kind === "arr"){
        if(mia){
          var quedan = est.l.replace(new RegExp("[" + letrasDe(ey.mArr[1]) + "]", "g"), "");
          est = {l: quedan, ts: ts, h: conHoras(est, quedan, ts)};
        }
        continue;
      }
      if(!mia) continue;
      if(ey.kind === "el"){
        var ls = letrasEnLista(ey.mEl[1], o.lista);
        if(ls) est = {l: ls, ts: ts, h: conHoras(est, ls, ts)};
        continue;
      }
      if(tieneCmd){
        var cmds = o.lista.filter(function(op){
          return op.cmd && pc.cuerpo.split("\n").some(function(l){ return l.trim().toLowerCase() === op.cmd.toLowerCase(); });
        });
        if(cmds.length){
          var lc = letrasDe(cmds.map(function(op){ return op.letra; }).join(""));
          est = {l: lc, ts: ts, h: conHoras(est, lc, ts)};
        }
      }
    }
  }
  // 4134 {sincronizar-cajas-web}: si la orden ya figura en la cola viva (`widDatos.agente` / `cola.json`),
  // la caja se marca como mandada con su hora `pedida_ts` aunque el comentario de github todavia no haya bajado.
  if(idx.agFilasLen > 0 && o.lista.some(esCajaOrden)){
    o.lista.forEach(function(op){
      if(!esCajaOrden(op) || (est.l || "").indexOf(op.letra) >= 0) return;
      var sls = _slugsCompatiblesCaja(m, op);
      for(var si = 0; si < sls.length; si++){
        var sl = sls[si];
        if(!sl) continue;
        var rows = idx.colaPorSlug[sl];
        if(!rows || !rows.length) continue;
        var tProxMismoSlug = 0;
        var arrS = idx.slugCajas[sl];
        if(arrS && arrS.length){
          for(var ks = 0; ks < arrS.length; ks++){
            var eS = arrS[ks];
            if(eS.idx <= i) continue;
            if(!mismaPestana(eS.tema, tema)) continue;
            tProxMismoSlug = eS.ts || 1;
            break;
          }
        }
        var marcadoCola = false;
        for(var fi = 0; fi < rows.length; fi++){
          var r = rows[fi];
          if(!mismaPestana(r.pestana, tema)) continue;
          if(r.mLet && r.mLet[1].toUpperCase() !== op.letra) continue;
          var tsPed = r.tsPed;
          if(tsM && tsPed && tsPed < tsM - 30000) continue;
          if(tsM && tsPed && tsPed < tsM + 5000 && hayOtraCajaSlug(0, i, sl, tsPed + 5000)) continue;
          if(tProxMismoSlug && (!tsPed || (tProxMismoSlug > 1 && tsPed >= tProxMismoSlug - 5000))) continue;
          if(frenadasSlug[sl] && (!tsPed || frenadasSlug[sl] >= tsPed)) continue;
          var lCola = letrasDe((est.l || "") + op.letra);
          var tsCola = tsPed || tsM || 1;
          est = {l: lCola, ts: Math.max(est.ts || 0, tsCola), h: conHoras(est, lCola, tsPed || tsM || 0)};
          marcadoCola = true;
          break;
        }
        if(marcadoCola) break;
      }
    });
  }
  idx.cache[cKey] = est;
  return est;
}
var opcOptimista = {};   // 6928: estado visual optimista en vuelo por clave de caja (no persiste hasta confirmar)
function estadoCaja(m){
  try{
    if(opcLsActivo && (!_dedBatch || _opcLsBatch !== _dedBatch)){
      if(_dedBatch) _opcLsBatch = _dedBatch;
      if(localStorage.getItem("agente_opciones") === null){
        opcHecho = {}; opcRemoto = {}; opcOptimista = {}; opcLsActivo = false;
      }
    }
  }catch(x){}
  var k = claveCajas(m), opt = opcOptimista[k], loc = opcHecho[k], ded = estadoDeducido(m), tsM = fecha(m && m.iso);
  if(opt){
    var oMOpt = m ? cajasDe(m) : null;
    var lOpt = oMOpt && oMOpt.lista && oMOpt.lista.length ? letrasEnLista(opt.l || "", oMOpt.lista) : (opt.l || "");
    return {l: lOpt, ts: +opt.ts || Date.now(), h: limpiarHoras(lOpt, opt.h), optimista: true, confirmando: opt.confirmando || ""};
  }
  if(typeof loc === "string") loc = {l: loc === "-" ? "" : loc, ts: 1};   // formato viejo (una letra)
  var cands = [ded];
  if(loc) cands.push(loc);
  if(opcRemoto){
    if(opcRemoto[k]) cands.push(opcRemoto[k]);
    var oidM = m && m.opc_id ? String(m.opc_id).toLowerCase() : "";
    if(oidM && opcRemoto["id:" + oidM]) cands.push(opcRemoto["id:" + oidM]);
    var rH = m && m.texto ? opcRemoto["h:" + llaveLlegada(m)] : null;
    if(rH){
      var oidOk = !oidM || !rH.oid || String(rH.oid).toLowerCase() === oidM;
      var tsOk = !tsM || (+rH.ts || 0) >= tsM - 60000;
      if(oidOk && tsOk) cands.push(rH);
    }
  }
  var gana = cands[0];
  for(var ci = 1; ci < cands.length; ci++){
    if((+cands[ci].ts || 0) >= (+gana.ts || 0)) gana = cands[ci];
  }
  var oM = m ? cajasDe(m) : null;
  var lOk = oM && oM.lista && oM.lista.length ? letrasEnLista(gana.l || "", oM.lista) : (gana.l || "");
  return {l: lOk, ts: +gana.ts || 0, h: limpiarHoras(lOk, gana.h)};      // 1203: horas del que gano
}
// guarda letras + hora de cada una. al desmarcar (revertir) la hora de esa letra se va con ella.
function guardarOpc(k, letras, horas){
  var ahora = Date.now(), hLimp = limpiarHoras(letras, horas);
  var reg = {l: letras, ts: ahora, g: ahora, h: hLimp};
  opcHecho[k] = reg;
  opcLsActivo = true;
  try{ localStorage.setItem("agente_opciones", JSON.stringify(opcHecho)); }catch(x){}
  registrarOpcRemota(k, reg);
}
function marcarHecho(caja, letras, horas, diaMsg){
  letras = letras || "";
  var dMsg = diaMsg || (caja && caja.dataset && caja.dataset.diaMsg) || "";
  var hh = horasDe({l: letras, h: horas || {}});              // 1203: `{A: "9:58 am"}`
  var dd = diasAccionDe({l: letras, h: horas || {}}, dMsg);   // 6949: `{A: "enviada hoy"}` solo si cruza de día
  caja.classList.toggle("hecho", !!letras);
  var fp = [];
  [].forEach.call(caja.querySelectorAll(".opc"), function(b){
    var sel = letras.indexOf(b.dataset.letra) >= 0;
    b.classList.toggle("sel", sel);
    b.setAttribute("aria-pressed", sel ? "true" : "false");   // 1202: nunca `disabled`, siempre se puede tocar
    var td = b.querySelector(".hh-dia");
    var dTxt = sel && dd[b.dataset.letra] ? dd[b.dataset.letra] : "";
    if(td) td.textContent = dTxt;
    var t = b.querySelector(".hh");                           // 1203: la hora vive con la marca, se va con ella
    var hTxt = sel && hh[b.dataset.letra] ? hh[b.dataset.letra] : "";
    if(t){
      t.textContent = hTxt;
      t.title = hTxt ? ("mandado " + (dTxt ? dTxt.replace(/^enviada\s+/, "") + " " : "") + hTxt + (dTxt && dMsg ? " (caja del " + ddmm(dMsg) + ")" : "")) : "";
    }
    if(sel) fp.push(b.dataset.letra + "@" + (dTxt ? dTxt + " " : "") + hTxt);
  });
  caja.__firmaPintada = fp.sort().join("|");
  caja.__hecho = !!letras;
}
// las letras marcadas segun el dom (para saber si lo que llego de afuera cambio algo)
// 1203: lo que se ve hoy en la caja (letras + hora), para compararlo con el estado nuevo
function firmaPintada(caja){
  return [].map.call(caja.querySelectorAll(".opc.sel"), function(b){
    var dTxt = ((b.querySelector(".hh-dia") || {}).textContent || "");
    return b.dataset.letra + "@" + (dTxt ? dTxt + " " : "") + ((b.querySelector(".hh") || {}).textContent || "");
  }).sort().join("|");
}
function opcBoton(caja, letra){ return caja.querySelector('.opc[data-letra="' + letra + '"]'); }
// 2080 {diseno} punto 5: el primer toque deja la caja SELECCIONADA (no manda nada), el segundo sobre la misma
// manda. una sola seleccionada por respuesta: tocar otra mueve la marca.
function limpiarSelec(caja){
  var hab = false;
  [].forEach.call(caja.querySelectorAll(".opc.selec"), function(b){ b.classList.remove("selec"); hab = true; });
  return hab;
}
function seleccionar(caja, letra){
  limpiarSelec(caja);
  var b = opcBoton(caja, letra);
  if(b) b.classList.add("selec");
}
// saca la confirmacion pendiente de una caja (tap en `no`, toque en otra opcion, o cambio de estado)
function limpiarConfirm(caja){
  var k = caja.dataset.clave;
  if(!opcConf[k]) return false;
  var b = opcBoton(caja, opcConf[k].letra);
  if(b) b.classList.remove("conf");
  delete opcConf[k];
  return true;
}
// pide confirmacion adentro de la caja tocada: `revertir?` (ya marcada) o `sumo esta tambien?` (otra)
function pedirConfirm(caja, o, tipo){
  limpiarConfirm(caja);
  limpiarSelec(caja);           // 2080: la pregunta manda, la seleccion previa no queda pintada
  var b = opcBoton(caja, o.letra);
  if(!b) return;
  opcConf[caja.dataset.clave] = {letra: o.letra, tipo: tipo};
  b.querySelector(".cf .q").textContent = tipo === "revertir" ? "revertir?" : "sumo esta también?";
  b.classList.add("conf");
}
// repinta cada caja de la lista con su estado (llego un mensaje de f, de este u otro dispositivo)
function refrescarCajas(){
  if(!lista) return;
  var prevBatch = _dedBatch;
  if(!_dedBatch) _dedBatch = ++_dedBatchSeq;
  try{
    [].forEach.call(lista.querySelectorAll(".opciones"), function(c){
      var m = cajaMsg[c.dataset.clave];
      if(!m) return;
      var dMsg = (c.__iso === m.iso && c.__dMsg !== undefined) ? c.__dMsg : (c.__iso = m.iso, c.__dMsg = diaBA(fecha(m.iso)));
      if(dMsg && c.dataset.diaMsg !== dMsg) c.dataset.diaMsg = dMsg;
      var e = c.classList.contains("auto-frenar") ? estadoAutoFrenar(m) : estadoCaja(m);
      var fpAct = (c.__firmaPintada !== undefined) ? c.__firmaPintada : (c.__firmaPintada = firmaPintada(c));
      var hAct = (c.__hecho !== undefined) ? c.__hecho : (c.__hecho = c.classList.contains("hecho"));
      if(firmaEstado(e, dMsg) === fpAct && !!e.l === hAct) return;
      limpiarConfirm(c);            // cambio desde otro dispositivo: la confirmacion pendiente ya no vale
      limpiarSelec(c);              // 2080: y la seleccion sin mandar tampoco
      marcarHecho(c, e.l, e.h, dMsg);
    });
  } finally {
    _dedBatch = prevBatch;
  }
}
// ---------- 2565 {bajar}: el puntaje 0 a 5 de cada caja `entendí` (facundo, 2026-09-30) ----------
// "cada caja tiene que tener puntaje del 0 al 5 para que yo pueda votar mejor" y "ni bien sale una respuesta tengo
// que poder ponerle puntaje. sin re render". la fila va ADENTRO de la caja desde que aparece en el vuelo
// (`nodoTramo`) y sigue en la respuesta final (`nodoCajas`). tocar un numero pinta SOLO esa fila y sale por la lan a
// `POST /puntaje` (`votaciones_modelos.puntuar_caja`), nunca como mensaje: un mensaje nuevo cortaria la ronda que
// esta llegando. lo votado queda en localStorage por tema y texto, asi la caja final (que reemplaza a la del vuelo)
// nace con el mismo numero marcado. sin lan queda pendiente y se reintenta.
var PUNTAJE_MAX = 5, PUNTAJE_LS = "agente_puntaje", PUNTAJE_REINTENTO_MS = 30000, RE_ENTENDI_CAJA = /^\s*entend[ií]/i;
var puntajeMandarFn = null, puntajeTimer = null;   // las pruebas se quedan con lo que saldria
function puntajeMandar(fn){ puntajeMandarFn = fn; }
function esEntendi(texto){ return RE_ENTENDI_CAJA.test(String(texto || "")); }
// 2566 {voto} (facundo: "los votos son literalmente mi puntaje de 0 a 5 en cada una"): la caja de la ronda
// `opciones` llega firmada por su modelo (`(groq) encolo ...`) y tambien se puntua. `puntuable` = una de las dos.
var RE_FIRMADA_CAJA = /^\s*\((?:[a-z0-9][\w.:\-]*)(?:,\s*[a-z0-9][\w.:\-]*)*\)\s+\S/i;
function esFirmada(texto){ return RE_FIRMADA_CAJA.test(String(texto || "")); }
// 2570 {puntos} + 7264: el bloque arranca con el nombre del modelo activo (sin groq).
var RE_HABLA_NOMBRE = "(?:agy|gemini|opencode|sonnet|opus|fable|local(?::[\\w.:\\-]*[\\w\\-])?)";
var RE_HABLA_CAJA = new RegExp("^\\s*" + RE_HABLA_NOMBRE + "(?:\\s*,\\s*" + RE_HABLA_NOMBRE + ")*\\s*:\\s+\\S", "i");
function esHabla(texto){ return RE_HABLA_CAJA.test(String(texto || "")); }
function puntuable(texto){ return esEntendi(texto) || esFirmada(texto) || esHabla(texto); }
function puntajeClave(tema, texto){ return String(tema || "").toLowerCase() + "|" + hashTexto(normTramo(texto)); }
function puntajeLeer(){ try{ return JSON.parse(localStorage.getItem(PUNTAJE_LS) || "{}") || {}; }catch(x){ return {}; } }
function puntajeEscribir(d){
  var ks = Object.keys(d);   // no crece sin fin: quedan los 300 ultimos
  if(ks.length > 300) ks.sort(function(a, b){ return (d[a].t || 0) - (d[b].t || 0); }).slice(0, ks.length - 300)
    .forEach(function(k){ delete d[k]; });
  try{ localStorage.setItem(PUNTAJE_LS, JSON.stringify(d)); }catch(x){}
}
function puntajeFila(tema, letra, texto){
  var w = document.createElement("span");
  w.className = "puntaje";
  w.setAttribute("role", "group"); w.setAttribute("aria-label", "puntaje de 0 a " + PUNTAJE_MAX);
  var d = puntajeLeer()[puntajeClave(tema, texto)], ya = d ? d.n : null;
  for(var i = 0; i <= PUNTAJE_MAX; i++) (function(n){
    var p = document.createElement("span");
    p.className = "pt" + (ya === n ? " on" : "");
    p.textContent = String(n); p.dataset.n = n;
    p.setAttribute("role", "button"); p.setAttribute("tabindex", "0");
    p.title = "puntaje " + n + " de " + PUNTAJE_MAX;
    function tocar(e){ e.stopPropagation(); e.preventDefault(); puntajeTocar(w, tema, letra, texto, n); }
    // la caja de abajo no se entera: ni la seleccion, ni el envio, ni el antirrebote de `tocarCaja`
    p.addEventListener("pointerdown", function(e){ e.stopPropagation(); });
    p.addEventListener("pointerup", function(e){ e.stopPropagation(); });
    p.addEventListener("click", tocar);
    p.addEventListener("keydown", function(e){ if(e.key === "Enter" || e.key === " ") tocar(e); });
    w.appendChild(p);
  })(i);
  return w;
}
function puntajeTocar(w, tema, letra, texto, n){
  [].forEach.call(w.querySelectorAll(".pt"), function(p){ p.classList.toggle("on", +p.dataset.n === n); });
  var d = puntajeLeer(), k = puntajeClave(tema, texto);
  d[k] = {tema: tema, letra: letra, texto: String(texto || ""), n: n, t: Date.now(), pend: true};
  puntajeEscribir(d);
  puntajeSubir();
}
function puntajeSubir(){
  if(puntajeTimer){ clearTimeout(puntajeTimer); puntajeTimer = null; }
  var d = puntajeLeer(), ks = Object.keys(d).filter(function(k){ return d[k].pend; });
  if(!ks.length) return Promise.resolve(true);
  function listo(k, x){
    var e = puntajeLeer();
    if(e[k] && e[k].n === x.n && e[k].t === x.t){ delete e[k].pend; puntajeEscribir(e); }
  }
  var sale = function(x){
    var cuerpo = {tema: x.tema, letra: x.letra, texto: x.texto, n: x.n};
    if(puntajeMandarFn) return Promise.resolve(puntajeMandarFn(cuerpo)).then(function(){ return true; });
    return votLan().then(function(base){
      if(!base) throw new Error("sin lan");
      return lanFetch(base + "/puntaje", {method: "POST", cache: "no-store",
        headers: {"authorization": "Bearer " + ctx.token, "content-type": "application/json"}, body: JSON.stringify(cuerpo)});
    }).then(function(r){
      if(!r || (!r.ok && r.status !== 404)) throw new Error("http " + (r && r.status));
      return true;   // 404 = esa caja ya no esta en el server: no se reintenta para siempre
    });
  };
  return ks.reduce(function(pr, k){
    var x = d[k];
    return pr.then(function(todo){
      return sale(x).then(function(){ listo(k, x); return todo; }, function(){ return false; });
    });
  }, Promise.resolve(true)).then(function(todo){
    if(!todo) puntajeTimer = setTimeout(puntajeSubir, PUNTAJE_REINTENTO_MS);
    return todo;
  });
}
// 2026-10-06 (harness2 {cajas}) (facundo, 2026-10-06: "si dispara una orden, ponele un borde grueso de algun color que
// cruce con el color de la caja (y el fondo negro obvio) [...] arriba chiquito centrado (dentro del borde) [...]
// --------orden--------"; eligio A: el borde es el complementario del color de la caja). la caja que es solo una
// pregunta para seguir charlando queda como siempre. el rotulo va adentro del boton, arriba y centrado.
var ROTULO_ORDEN = "orden";
var ROTULO_ESCUPIR = "comandante";   // {comandante-completo}: lo que facundo ve; el marcador `[escupir]` del texto guardado no cambia (las cajas viejas siguen andando)
// 2026-10-15 (orden 3752 {cajas-redisenio-integral}) + 2026-10-17 (orden 3866 {caja-unica-sin-letra}) + 2026-12-03 (orden 6957):
// cuando hay una sola caja, se rotula directamente `orden` (ejecutable) o `comandante` (pase previo `[escupir]`) sin letra;
// con dos o mas alternativas (`b.dataset.varias`), suma la letra (`orden A`, `orden B` / `comandante A`).
function rotuloCaja(base, b){
  var l = String(b.dataset.letra || "");
  if(!b.dataset.varias) return base || ROTULO_ORDEN;
  return base && l ? base + " " + l : (base || l);
}
function ponerRotulo(b, txt){
  var r = document.createElement("span");
  r.className = "ord"; r.setAttribute("aria-hidden", "true"); r.textContent = txt;
  b.insertBefore(r, b.firstChild);
}
function marcaOrden(b){
  b.classList.add("orden");
  ponerRotulo(b, rotuloCaja(ROTULO_ORDEN, b));
  b.setAttribute("aria-label", "orden: " + (b.title || ""));
}
function marcaEscupir(b){
  b.classList.add("orden", "escupir");
  ponerRotulo(b, rotuloCaja(ROTULO_ESCUPIR, b));
  b.setAttribute("aria-label", "comandante: " + (b.title || ""));
}
function marcaLetra(b){   // la caja comun: con varias lleva la letra; unica se rotula `orden` sin letra
  if(!b.dataset.varias) return marcaOrden(b);
  if(b.dataset.letra) ponerRotulo(b, rotuloCaja("", b));
}
// 2026-10-15 (orden 3752): lo que facundo lee adentro de la caja. los tags que lee la cola (`[modelo: ...]`,
// `[toca: ...]`, `[paralelo]`, `[depende de ...]`, `[contexto ...]`, `[hilo ...]`) siguen en `o.texto` y en el
// `title` (es lo que sale al tocarla), pero no se pintan: el modelo sale en palabras en una linea chica aparte.
var RE_TAG_MODELO = /\[\s*modelo:\s*([^\]\s]+)(?:\s+effort:\s*([a-z]+))?\s*\]/i;
var RE_TAGS_COLA = /\[\s*(?:toca:[^\]]*|confianza:[^\]]*|paralelo|serie|depende de[^\]]*|contexto[^\]]*|hilo[^\]]*)\]/ig;
function modeloLegible(id){
  var raw = String(id || "").trim();
  var p = raw.split("/"), marca = p.length > 1 ? p.shift().toLowerCase() : "";
  var resto = p.join("/").trim().toLowerCase();
  if((!marca || marca === "agy") && (resto === "fast" || resto === "mid" || resto === "pro")){
    var vivo = _modeloVivoDeRol(resto);
    var titRol = resto.charAt(0).toUpperCase() + resto.slice(1);
    return vivo ? (titRol + " (" + modeloLegible(vivo) + ")") : titRol;
  }
  var t = (marca && marca !== "agy" && marca !== "opencode" ? [marca] : []).concat(p.join(" ").split(/[-_\s]+/)).filter(Boolean);
  var out = [];
  t.forEach(function(w){
    var ult = out.length - 1;
    if(/^\d+$/.test(w) && ult >= 0 && /^\d+$/.test(out[ult])) out[ult] += "." + w;   // `5-5` es `5.5`
    else out.push(/^\d/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1));
  });
  return out.join(" ");
}
function cajaVista(texto){
  var raw = String(texto || ""), meta = [];
  var mm = RE_TAG_MODELO.exec(raw);
  if(mm){
    meta.push("modelo " + (modeloLegible(mm[1]) || mm[1]));
    if(mm[2]) meta.push("esfuerzo " + ({low: "bajo", medium: "medio", high: "alto", xhigh: "máximo"}[mm[2].toLowerCase()] || mm[2]));
  }
  // {comandante-completo}: `[confianza: 0.85]` sale en la linea chica como `confianza 85%` (0.85, .85, 85 y 85% valen igual)
  var mc = /\[\s*confianza\s*:\s*([0-9]*[.,]?[0-9]+)\s*(%?)\s*\]/i.exec(raw);
  if(mc){
    var cn = parseFloat(mc[1].replace(",", "."));
    if(mc[2] || cn > 1) cn = cn / 100;
    if(cn >= 0 && cn <= 1) meta.push("confianza " + Math.round(cn * 100) + "%");
  }
  var dep = /\[\s*depende de\s*\{?([^\]}]*)\}?\s*\]/i.exec(raw);
  if(/\[\s*paralelo\s*\]/i.test(raw)) meta.push("corre en paralelo");
  else if(dep && dep[1].trim()) meta.push("espera a " + dep[1].trim());
  var limpio = raw.replace(/\[\s*escupir(?:\s+[0-9a-f]{4,12})?\s*\]/ig, " ").replace(RE_TAG_MODELO, " ").replace(RE_TAGS_COLA, " ").replace(/[ \t]{2,}/g, " ").trim()
    .replace(/^\{[a-z0-9][a-z0-9-]{0,63}\}\s*/i, "");   // el `{slug}` del principio es de la cola, no de facundo
  return {texto: limpio || raw, meta: meta.join(" · ")};
}
function nodoCajas(m, lista_){
  var k = claveCajas(m), caja = document.createElement("div");
  // 2565: un menu `entendí` lleva el puntaje en cada caja. 2566: tambien el de `opciones` (cajas firmadas). la
  // `ninguna` y `lo seguimos discutiendo` ya no salen; la tolerancia es para los menus viejos del historial
  var ent = lista_.some(function(o){ return puntuable(o.texto); }) &&
            lista_.every(function(o){ return puntuable(o.texto) || /^ninguna, entendieron mal/i.test(String(o.texto || "")); });
  // 2557: con la votacion multi-modelo el menu puede traer de la A a la P: de 4 en adelante van en dos columnas
  caja.className = "opciones" + (lista_.length > 3 ? " muchas" : "");
  caja.dataset.clave = k;
  var diaCajaMsg = diaBA(fecha(m && m.iso));
  if(diaCajaMsg) caja.dataset.diaMsg = diaCajaMsg;
  cajaMsg[k] = m;
  // 7003 {cajas-multiples-diferencial}: detectar variantes diferenciales (explícitas o legadas casi duplicadas)
  var difPorLet = {}, hiBasePorLet = {};
  if(lista_.length > 1){
    lista_.forEach(function(opD){
      var d = analizarDiferencialCajaWeb(opD, lista_);
      if(d){
        difPorLet[opD.letra] = d;
        if(d.enVezDe && d.enVezDe.length >= 10 && !hiBasePorLet[d.baseLetra]) hiBasePorLet[d.baseLetra] = d.enVezDe;
      }
    });
  }
  lista_.forEach(function(o){
    var b = document.createElement("button");
    b.type = "button"; b.className = "opc " + o.letra; b.dataset.letra = o.letra;
    b.innerHTML = '<span class="l"></span><span class="t"></span><span class="mod"></span><span class="hh-dia"></span><span class="hh"></span>' +
                  '<span class="cf"><span class="q"></span><span class="si">sí</span><span class="no">no</span></span>' +
                  '<span class="chkenv" aria-hidden="true">\u2713</span>';   // 2080: `enviada`, lo pinta `.sel`
    b.querySelector(".l").textContent = lista_.length > 1 ? o.letra : "";
    var vista = cajaVista(o.texto);   // 2026-10-15 (orden 3752): sin tags a la vista, el modelo en palabras
    var elT = b.querySelector(".t");
    var difO = difPorLet[o.letra] || null;
    if(difO){
      b.classList.add("dif");
      b.dataset.difBase = difO.baseLetra;
      b.dataset.difModo = difO.tipo;
      var pill = document.createElement("span");
      pill.className = "dif-pill";
      pill.textContent = difO.etiqueta;
      var dTxt = document.createElement("span");
      dTxt.className = "dif-txt";
      dTxt.textContent = difO.diferencia;
      elT.appendChild(pill);
      elT.appendChild(document.createTextNode(" "));
      elT.appendChild(dTxt);
      if(difO.tipo === "detectado" && difO.enVezDe && difO.enVezDe.length <= 180){
        var dVs = document.createElement("span");
        dVs.className = "dif-vs";
        var bLbl = document.createElement("b");
        bLbl.textContent = "en vez de " + difO.baseLetra + ": ";
        dVs.appendChild(bLbl);
        dVs.appendChild(document.createTextNode(difO.enVezDe));
        elT.appendChild(document.createTextNode(" "));
        elT.appendChild(dVs);
      }
    }else if(hiBasePorLet[o.letra]){
      b.dataset.difOrigen = "1";
      var fragHi = hiBasePorLet[o.letra];
      var posHi = vista.texto.indexOf(fragHi);
      if(posHi >= 0){
        if(posHi > 0) elT.appendChild(document.createTextNode(vista.texto.slice(0, posHi)));
        var mkHi = document.createElement("mark");
        mkHi.className = "dif-base-hi";
        mkHi.textContent = vista.texto.slice(posHi, posHi + fragHi.length);
        elT.appendChild(mkHi);
        if(posHi + fragHi.length < vista.texto.length) elT.appendChild(document.createTextNode(vista.texto.slice(posHi + fragHi.length)));
      }else{
        elT.textContent = vista.texto;
      }
    }else{
      elT.textContent = vista.texto;
    }
    // 6957 {arreglar-circuito-cajas-y-tablero}: distinguir de un vistazo la caja previa (`comandante`) de la ejecutable (`orden`)
    var modTxt = vista.meta || (o.escupir ? "pase previo al comandante · arma la orden antes de encolar" : (o.orden ? "orden ejecutable · encola al tocar" : ""));
    b.querySelector(".mod").textContent = modTxt;
    if(lista_.length > 1) b.dataset.varias = "1";
    var slVis = esCajaOrden(o) ? slugCajaOrden(m, o) : (o.slug || "");
    if(slVis) b.dataset.slug = slVis;
    b.title = o.escupir
      ? (o.cmd || vista.texto)
      : ((slVis ? "{" + slVis + "} " : "") + (o.cmd || (lista_.length > 1 ? o.letra + ": " + o.texto : o.texto)));
    if(o.orden) marcaOrden(b);   // 2026-10-06 (harness2 {cajas}): esta caja dispara una orden: borde y rotulo
    else if(o.escupir) marcaEscupir(b);   // 2026-10-14 (orden 3685): caja escupir pasa al comandante
    else marcaLetra(b);                   // 2026-10-15 (orden 3752): la comun, con su letra arriba al centro
    if(ent && puntuable(o.texto)) b.appendChild(puntajeFila(m.tema || temaActivo(), o.letra, o.texto));
    var ini = null;
    b.addEventListener("pointerdown", function(e){ ini = {x: e.clientX, y: e.clientY, mov: false}; });
    b.addEventListener("pointermove", function(e){
      if(ini && Math.abs(e.clientX - ini.x) + Math.abs(e.clientY - ini.y) > OPC_UMBRAL) ini.mov = true;
    });
    b.addEventListener("pointercancel", function(){ ini = null; });
    b.addEventListener("pointerup", function(e){
      var t = ini; ini = null;
      if(!t || t.mov || Math.abs(e.clientX - t.x) + Math.abs(e.clientY - t.y) > OPC_UMBRAL) return;
      tocarCaja(msgDeCaja(k, m), caja, o, lista_, e.target);
    });
    // teclado (enter / espacio): click sin puntero. sobre una caja que esta preguntando, enter = si
    b.addEventListener("click", function(e){ if(e.detail === 0) tocarCaja(msgDeCaja(k, m), caja, o, lista_, null); });
    caja.appendChild(b);
  });
  var e0 = estadoCaja(m);
  marcarHecho(caja, e0.l || "", e0.h, diaCajaMsg);
  if(e0.optimista) cajaPonerConfirmando(caja, e0.confirmando || e0.l || "", true);
  return caja;
}
function nodoAutoFrenar(m, af){
  af = af || autoFrenarDe(m);
  if(!af) return document.createElement("div");
  var k = claveCajas(m), caja = document.createElement("div");
  caja.className = "opciones auto-frenar";
  caja.dataset.clave = k;
  caja.dataset.autoSlug = af.slug;
  var diaCajaMsg = diaBA(fecha(m && m.iso));
  if(diaCajaMsg) caja.dataset.diaMsg = diaCajaMsg;
  cajaMsg[k] = m;
  var b = document.createElement("button");
  b.type = "button";
  b.className = "opc orden auto-frenar-btn";
  b.dataset.letra = af.letra;
  b.dataset.slug = af.slug;
  b.innerHTML = '<span class="l"></span><span class="t"></span><span class="mod"></span><span class="hh-dia"></span><span class="hh"></span>' +
                '<span class="cf"><span class="q"></span><span class="si">sí</span><span class="no">no</span></span>' +
                '<span class="chkenv" aria-hidden="true">\u2713</span>';
  b.querySelector(".t").textContent = af.texto;
  b.title = af.texto;
  ponerRotulo(b, ROTULO_AUTO);
  b.setAttribute("aria-label", af.texto);
  var ini = null;
  b.addEventListener("pointerdown", function(e){ ini = {x: e.clientX, y: e.clientY, mov: false}; });
  b.addEventListener("pointermove", function(e){
    if(ini && Math.abs(e.clientX - ini.x) + Math.abs(e.clientY - ini.y) > OPC_UMBRAL) ini.mov = true;
  });
  b.addEventListener("pointercancel", function(){ ini = null; });
  b.addEventListener("pointerup", function(e){
    var t = ini; ini = null;
    if(!t || t.mov || Math.abs(e.clientX - t.x) + Math.abs(e.clientY - t.y) > OPC_UMBRAL) return;
    tocarAutoFrenar(msgDeCaja(k, m), caja, af, e.target);
  });
  b.addEventListener("click", function(e){
    if(e.detail === 0) tocarAutoFrenar(msgDeCaja(k, m), caja, af, (e.target && e.target !== b) ? e.target : null);
  });
  caja.appendChild(b);
  var e0 = estadoAutoFrenar(m, af);
  marcarHecho(caja, e0.l || "", e0.h, diaCajaMsg);
  if(e0.optimista) cajaPonerConfirmando(caja, e0.confirmando || e0.l || "", true);
  return caja;
}
function tocarAutoFrenar(m, caja, af, target){
  if(caja.dataset.vuelo) return;
  var b = opcBoton(caja, af.letra), ahora = Date.now();
  var dobleMs = window.__opcDobleMs != null ? window.__opcDobleMs : OPC_DOBLE_MS;
  if(b){
    if(ahora - (+b.dataset.toque || 0) < dobleMs) return;
    b.dataset.toque = ahora;
  }
  var k = caja.dataset.clave, c = opcConf[k];
  if(c && c.letra === af.letra){
    var dentro = function(cl){ return !!(target && target.closest && target.closest(cl)); };
    if(dentro(".no")){ limpiarConfirm(caja); return; }
    if(target && !dentro(".si")) return;
    limpiarConfirm(caja);
    revertirAutoFrenar(m, caja, af);
    return;
  }
  if(c) limpiarConfirm(caja);
  var letras = estadoAutoFrenar(m, af).l || "";
  if(!letras){
    if(b && !b.classList.contains("selec")){ seleccionar(caja, af.letra); return; }
    limpiarSelec(caja);
    mandarAutoFrenar(m, caja, af);
    return;
  }
  pedirConfirm(caja, {letra: af.letra}, "revertir");
}
function mandarAutoFrenar(m, caja, af){
  var k = caja.dataset.clave, tema = (m && (m.tema || m.tag)) || temaActivo();
  var prevEst = estadoAutoFrenar(m, af);
  var prevLetras = prevEst.l || "", prevHoras = limpiarHoras(prevLetras, prevEst.h || {});
  var horas = conHoras(prevEst, af.letra, Date.now());
  cajaSinError(caja);
  limpiarSelec(caja);
  opcOptimista[k] = {l: af.letra, h: limpiarHoras(af.letra, horas), ts: Date.now(), confirmando: af.letra};
  marcarHecho(caja, af.letra, horas);
  cajaPonerConfirmando(caja, af.letra, true);
  caja.dataset.vuelo = "1";
  return alEnviar((accMandarFn || mandar)(frenarAutoLinea(m, af), tema, true), function(ok, r){
    var cViva = (caja && caja.isConnected) ? caja : (lista && [].filter.call(lista.querySelectorAll(".opciones"), function(el){ return el.dataset.clave === k; })[0]) || caja;
    delete caja.dataset.vuelo;
    if(cViva && cViva !== caja) delete cViva.dataset.vuelo;
    delete opcOptimista[k];
    cajaPonerConfirmando(cViva, null, false);
    if(ok){ cajaSinError(cViva); guardarOpc(k, af.letra, horas); marcarHecho(cViva, af.letra, horas); return; }
    limpiarSelec(cViva);
    marcarHecho(cViva, prevLetras, prevHoras);
    cajaError(cViva, r.motivo);
  });
}
function revertirAutoFrenar(m, caja, af){
  var k = caja.dataset.clave, tema = (m && (m.tema || m.tag)) || temaActivo();
  var prevEst = estadoAutoFrenar(m, af), prevLetras = prevEst.l || "";
  var prevHoras = limpiarHoras(prevLetras, prevEst.h || {});
  if(prevLetras.indexOf(af.letra) < 0) return;
  cajaSinError(caja);
  opcOptimista[k] = {l: "", h: {}, ts: Date.now(), confirmando: af.letra};
  marcarHecho(caja, "", {});
  cajaPonerConfirmando(caja, af.letra, true);
  caja.dataset.vuelo = "1";
  return alEnviar((accMandarFn || mandar)(revertirAutoLinea(m, af, tema), tema, true), function(ok, r){
    var cViva = (caja && caja.isConnected) ? caja : (lista && [].filter.call(lista.querySelectorAll(".opciones"), function(el){ return el.dataset.clave === k; })[0]) || caja;
    delete caja.dataset.vuelo;
    if(cViva && cViva !== caja) delete cViva.dataset.vuelo;
    delete opcOptimista[k];
    cajaPonerConfirmando(cViva, null, false);
    if(!ok){ marcarHecho(cViva, prevLetras, prevHoras); cajaError(cViva, r.motivo); return; }
    cajaSinError(cViva); guardarOpc(k, "", {}); marcarHecho(cViva, "", {});
  });
}
// 2149 {pestana}: con el render incremental el nodo de una caja sobrevive al repintado, pero el objeto del
// mensaje puede ser otro (el poll rearma la lista): el handler no puede quedarse con el que capturo al
// construirse, porque `cajaVieja` lo busca por identidad en `msgs` y no lo encontraria (y todo saldria con cita).
function msgDeCaja(k, m0){ return cajaMsg[k] || m0; }
// la caja no es la ultima de la pestaña (o ya hubo mensajes de f despues): lo que sale lleva la cita
function cajaVieja(m){
  var i = ctx.msgs.indexOf(m), tema = m.tema || temaActivo();
  if(i < 0){   // 2149: el objeto es otro (el poll rearmo la lista): se lo ubica por la clave de su caja
    var k0 = claveCajas(m);
    for(var z = 0; z < ctx.msgs.length; z++) if(tieneCajas(ctx.msgs[z]) && claveCajas(ctx.msgs[z]) === k0){ i = z; break; }
    if(i < 0) return false;   // ya no esta en el hilo: nada puede venir "despues"
  }
  for(var j = i + 1; j < ctx.msgs.length; j++){
    var x = ctx.msgs[j];
    if(deEstaTab(x.tema, tema) && (x.clase === "yo" || tieneCajas(x))) return true;
  }
  return false;
}
// un toque sobre una caja (1202). sin marca en esa respuesta: manda y queda marcada. con marca: no manda
// nada todavia, pregunta adentro de la caja tocada y espera el tap en `sí` (o `no` para dejar todo como esta).
function tocarCaja(m, caja, o, lista_, target){
  if(caja.dataset.vuelo) return;   // 2334 {caja}: hay un envio de ESTA caja en el aire, no sale dos veces
  var b = opcBoton(caja, o.letra), ahora = Date.now();
  var dobleMs = window.__opcDobleMs != null ? window.__opcDobleMs : OPC_DOBLE_MS;
  if(b){
    // antirrebote: solo se come un evento repetido del mismo toque, nunca el 2do clic del punto 5
    if(ahora - (+b.dataset.toque || 0) < dobleMs) return;
    b.dataset.toque = ahora;
  }
  var k = caja.dataset.clave, c = opcConf[k];
  if(c && c.letra === o.letra){
    var dentro = function(cl){ return !!(target && target.closest && target.closest(cl)); };
    if(dentro(".no")){ limpiarConfirm(caja); return; }
    if(target && !dentro(".si")) return;      // tap en la caja que pregunta pero fuera de si/no: no pasa nada
    limpiarConfirm(caja);                     // `sí` (o enter del teclado, sin target)
    if(c.tipo === "revertir") arrepentirse(m, caja, lista_, o.letra);
    else{
      // `sumo esta tambien?`: sale un solo mensaje con las dos (`A y C: ...`). si son `op N X` o cajas `orden`, solo la nueva
      var todas = letrasDe((estadoCaja(m).l || "") + o.letra);
      mandarCaja(m, caja, lista_, todas, lista_.some(function(x){ return x.cmd || esCajaOrden(x); }) ? o.letra : todas);
    }
    return;
  }
  if(c) limpiarConfirm(caja);                 // estaba preguntando por otra: se cancela y sigue este toque
  var letras = estadoCaja(m).l || "";
  if(!letras){
    // 2080 {diseno} punto 5: un clic selecciona, el segundo clic manda. la caja que ya salio no vuelve por
    // aca: con letras marcadas sigue el `revertir?` / `sumo esta tambien?` de la 1202, que ya son dos toques.
    if(b && !b.classList.contains("selec")){ seleccionar(caja, o.letra); return; }
    limpiarSelec(caja);
    mandarCaja(m, caja, lista_, o.letra);
    return;
  }
  pedirConfirm(caja, o, letras.indexOf(o.letra) >= 0 ? "revertir" : "sumar");
}
function cajaPonerConfirmando(caja, letras, on){
  if(!caja) return;
  [].forEach.call(caja.querySelectorAll(".opc"), function(b){
    var aplica = !letras || letras.indexOf(b.dataset.letra) >= 0;
    if(on && aplica) b.classList.add("confirmando");
    else if(!on) b.classList.remove("confirmando");
  });
}
// deja la caja marcada con `marcar` y manda un solo mensaje con las opciones `decir` (por default, las mismas).
// al sumar una opcion sale `A y C: <texto a> / <texto c>`, el formato que ya entiende `opciones_de` del daemon.
function mandarCaja(m, caja, lista_, marcar, decir){
  var k = caja.dataset.clave;
  marcar = letrasDe(marcar || "");
  decir = letrasDe(decir || marcar);
  var ops = lista_.filter(function(o){ return decir.indexOf(o.letra) >= 0; });
  if(!ops.length) return;
  // 1875 {clonvista}: el tema es el de la pestaña que EMITIO la caja (nunca el de la pestaña activa)
  var vieja = cajaVieja(m), tema = m.tema || m.tag || temaActivo();
  var prevEst = estadoCaja(m);
  var prevLetras = prevEst.l || "", prevHoras = limpiarHoras(prevLetras, prevEst.h || {});
  // 1203: la hora es la de ESTE envio, y solo para las letras nuevas: la que ya estaba conserva la suya
  var horas = conHoras(prevEst, marcar, Date.now());
  // 6928: respuesta visual inmediata al tocar la caja (se pinta verde al instante, 0 ms) con confirmación en
  // segundo plano; si el envío falla, revierte limpio al estado exacto anterior y muestra el error (2334).
  cajaSinError(caja);
  limpiarSelec(caja);
  opcOptimista[k] = {l: marcar, h: limpiarHoras(marcar, horas), ts: Date.now(), confirmando: decir};
  marcarHecho(caja, marcar, horas);
  cajaPonerConfirmando(caja, decir, true);
  var siSalio = function(x){
    caja.dataset.vuelo = "1";
    return alEnviar(x, function(ok, r){
      var cViva = (caja && caja.isConnected) ? caja : (lista && [].filter.call(lista.querySelectorAll(".opciones"), function(el){ return el.dataset.clave === k; })[0]) || caja;
      delete caja.dataset.vuelo;
      if(cViva && cViva !== caja) delete cViva.dataset.vuelo;
      delete opcOptimista[k];
      cajaPonerConfirmando(cViva, null, false);
      if(ok){ cajaSinError(cViva); guardarOpc(k, marcar, horas); marcarHecho(cViva, marcar, horas); return; }
      limpiarSelec(cViva);
      marcarHecho(cViva, prevLetras, prevHoras);
      cajaError(cViva, r.motivo);
    });
  };
  if(ops.some(function(o){ return o.cmd; })){          // `op N X`: crudo, uno por linea (el daemon los corre todos)
    return siSalio((accMandarFn || mandar)(ops.map(function(o){ return o.cmd || (o.letra + ": " + o.texto); }).join("\n"), tema, true));
  }
  // 3868 {orden-directa-cola}: la caja `orden` va directo a la cola con `orden: ...` crudo (sin burbuja en el
  // chat ni paso por `corre_chat`). las cajas normales y `[escupir]` siguen saliendo con `#<opc_id><letra>`.
  if(ops.every(esCajaOrden)){
    return siSalio((accMandarFn || mandar)(ops.map(function(o){ return ordenCajaLinea(m, o, tema); }).join("\n"), tema, true));
  }
  // 2096 {codigocaja}: con `opc_id` sale el codigo pelado (sin texto y sin cita: el id ya dice de que
  // respuesta es). sin el (una caja vieja ya pintada, o el celu con el html de antes), el formato de siempre.
  var cod = cajaCod(m, decir, false);
  if(cod) return siSalio((accMandarFn || mandar)(cod, tema, false));
  var txt = decir.split("").join(" y ") + ": " + ops.map(function(o){ return o.texto + (o.escupir && !/\[\s*escupir\b/i.test(o.texto || "") ? " [escupir]" : ""); }).join(" / ");
  // 2080: el mismo enganche de `accMandar` que las cajas `dale`, para que la prueba mire lo que saldria
  return siSalio((accMandarFn || mandar)((vieja ? citaCaja(m) : "") + txt, tema, false));
}
// 2334 {caja}: el error de un envio queda A LA VISTA en la caja tocada, no solo en la consola: facundo tiene
// que enterarse en el momento de que no salio, en vez de creer que mando porque la vio marcada.
function cajaError(caja, motivo){
  var e = caja.querySelector(".opcerr");
  if(!e){ e = document.createElement("div"); e.className = "opcerr"; caja.appendChild(e); }
  e.textContent = "no salió (" + (motivo || "error") + ") · tocá de nuevo";
}
function cajaSinError(caja){
  var e = caja.querySelector(".opcerr");
  if(e) e.remove();
}
// confirmado el `revertir?`: esa letra se desmarca al toque (las otras, si habia sumadas, quedan) y sale `me arrepentí`
function arrepentirse(m, caja, lista_, letra){
  var k = caja.dataset.clave, prevEst = estadoCaja(m), letras = prevEst.l || "";
  var prevHoras = limpiarHoras(letras, prevEst.h || {});
  var op = lista_.filter(function(o){ return o.letra === letra; })[0];
  if(!op || letras.indexOf(letra) < 0) return;
  var quedan = letras.split("").filter(function(l){ return l !== letra; }).join("");
  var horas = conHoras(prevEst, quedan, Date.now());   // 1203: la desmarcada pierde su hora
  // 6928: desmarcado optimista inmediato con reversión limpia si el envío falla
  cajaSinError(caja);
  opcOptimista[k] = {l: quedan, h: limpiarHoras(quedan, horas), ts: Date.now(), confirmando: letra};
  marcarHecho(caja, quedan, horas);
  cajaPonerConfirmando(caja, letra, true);
  caja.dataset.vuelo = "1";
  var finalizar = function(ok, r){
    var cViva = (caja && caja.isConnected) ? caja : (lista && [].filter.call(lista.querySelectorAll(".opciones"), function(el){ return el.dataset.clave === k; })[0]) || caja;
    delete caja.dataset.vuelo;
    if(cViva && cViva !== caja) delete cViva.dataset.vuelo;
    delete opcOptimista[k];
    cajaPonerConfirmando(cViva, null, false);
    if(!ok){ marcarHecho(cViva, letras, prevHoras); cajaError(cViva, r.motivo); return; }
    cajaSinError(cViva); guardarOpc(k, quedan, horas); marcarHecho(cViva, quedan, horas);
  };
  // 3868 {orden-directa-cola}: revertir una caja `orden` manda `frenar {<slug>}` directo al sistema (cancela si
  // esta en `[ ]` y mata el arbol si ya arranco en `[>]`), sin pasar por el asistente ni publicar burbuja en el chat
  if(esCajaOrden(op)){
    return alEnviar((accMandarFn || mandar)(frenarCajaLinea(m, op), m.tema || m.tag || temaActivo(), true), finalizar);
  }
  var codA = cajaCod(m, letra, true);   // 2096: `#k7f2-A`
  return alEnviar((accMandarFn || mandar)(codA || (citaCaja(m) + "me arrepentí: " + letra + ": " + op.texto),
                                          m.tema || m.tag || temaActivo(), false), finalizar);
}
// un mensaje suelto que llega (lo que escribio facundo, la respuesta que baja el poll): se pinta ese nodo y
// nada mas. 2149 {pestana}: el nodo se marca con su `data-clave` y su `data-firma`, asi el proximo render
// incremental lo reusa tal cual en vez de rehacerlo.
// ---------- oportunidades: cajas con el texto adentro (1658 {cajas}) ----------
// facundo, 2026-09-21: "se va la fila de chips entera, `op N X` incluidos, y las oportunidades pasan a
// mostrarse como cajas con texto". aca vivia `sugerencias()` con la fila `#chips` (los `A` `B` `C`
// pelados, el `dale`, los `op N X` y el `si`/`no` de una respuesta que termina en pregunta): se fue
// entera, en el chat hay UNA sola forma de decidir, las cajas grandes de `nodoCajas`.
// lo que queda es leer las oportunidades de la respuesta, cero tokens y cero red: el bloque que escribe
// `oportunidades.py --texto` (`N. titulo` y abajo `   A. texto (tiempo)`) sale como cajas con el texto de
// cada opcion adentro, y el toque sigue mandando el `op N X` crudo que resuelve el daemon sin modelo.
var CHIP_TOPE = 30;      // el titulo de una opcion se recorta a esto (`en espera`, y el recorte de `op N X`)
var OP_TOPE = 160;       // el texto de una opcion de oportunidad adentro de su caja
function chipRecorte(t, n){
  t = (t || "").replace(/[`*_]/g, "").replace(/\s+/g, " ").trim();
  n = n || CHIP_TOPE;
  return t.length > n ? t.slice(0, n - 1) + "…" : t;
}
// la ultima respuesta del daemon que cae en esta pestaña (null si todavia no contesto nada)
function ultimaRespuesta(tema){
  for(var i = ctx.msgs.length - 1; i >= 0; i--){
    var m = ctx.msgs[i];
    if(m.clase === "agente" && deEstaTab(m.tema, tema)) return m.texto || "";
  }
  return null;
}
var RE_OP_ITEM = /^\s*(\d{1,3})[.)]\s+\S/;                    // `2. titulo` abre una oportunidad
var RE_OP_OPC = /^\s+([A-D])[.)]\s+(\S.*?)\s*(?:<-)?\s*$/;     // `   A. texto (2h)` es una de sus opciones
// las opciones de la PRIMERA oportunidad que la respuesta trae escrita entera (`N. titulo` + sus `A.`), o
// las que nombra sueltas (`op 2 B`) si no escribio el bloque. `{lista, cuerpo}` como `opcionesDe`: las
// lineas que se van a ver como caja salen del cuerpo, no se pintan dos veces.
function oportunidadesDe(texto){
  var lineas = String(texto || "").split("\n"), id = null, ops = [], usadas = {}, dentro = false;
  for(var i = 0; i < lineas.length; i++){
    var l = lineas[i];
    if(RE_CERCO.test(l)){ dentro = !dentro; continue; }
    if(dentro) continue;
    var mi = RE_OP_ITEM.exec(l);
    if(mi){
      if(ops.length) break;               // ya junte una entera: la primera manda
      id = mi[1]; ops = []; usadas = {};
      continue;
    }
    var mo = id ? RE_OP_OPC.exec(l) : null;
    if(!mo) continue;
    ops.push({letra: mo[1].toUpperCase(), texto: chipRecorte(mo[2], OP_TOPE),
              cmd: "op " + id + " " + mo[1].toUpperCase()});
    usadas[i] = 1;
  }
  if(ops.length > 1)
    return {lista: ops, cuerpo: lineas.filter(function(l, i){ return !usadas[i]; }).join("\n").replace(/\s+$/, "")};
  // sin bloque escrito: la respuesta nombra `op 2 B` y esa letra es la caja (el cuerpo queda igual)
  var vistos = {}, sueltas = [], m, re = /\bop\s+(\d{1,3})\s+([A-D])\b/gi;
  while((m = re.exec(String(texto || "")))){
    var k = m[1] + m[2].toUpperCase();
    if(vistos[k]) continue;
    vistos[k] = 1;
    sueltas.push({letra: m[2].toUpperCase(), texto: "oportunidad " + m[1] + " " + m[2].toUpperCase(),
                  cmd: "op " + m[1] + " " + m[2].toUpperCase()});
  }
  return {lista: sueltas.length > 1 ? sueltas : [], cuerpo: null};
}

    function init() {
try{
  var _lsOpc = localStorage.getItem("agente_opciones");
  if(_lsOpc !== null) opcLsActivo = true;
  opcHecho = JSON.parse(_lsOpc || "{}") || {};
}catch(x){ opcHecho = {}; }
try{ accHecho = JSON.parse(localStorage.getItem("agente_acciones") || "{}") || {}; }catch(x){ accHecho = {}; }
    }

    ctx.autoFrenarDe = autoFrenarDe;
    ctx.nodoAutoFrenar = nodoAutoFrenar;
    ctx.tieneAutoFrenar = tieneAutoFrenar;

    var _mod = {
      init: init,
      _invalidarDedIdx: _invalidarDedIdx,
      _slugsCompatiblesCaja: _slugsCompatiblesCaja,
      accionesDe: accionesDe,
      autoFrenarDe: autoFrenarDe,
      cajaCod: cajaCod,
      cajasDe: cajasDe,
      chipRecorte: chipRecorte,
      citaCaja: citaCaja,
      draftsDe: draftsDe,
      esCajaOrden: esCajaOrden,
      esMensajeCaja: esMensajeCaja,
      frenarAutoLinea: frenarAutoLinea,
      hashTexto: hashTexto,
      marcaEscupir: marcaEscupir,
      marcaLetra: marcaLetra,
      marcaOrden: marcaOrden,
      nodoAcciones: nodoAcciones,
      nodoAutoFrenar: nodoAutoFrenar,
      nodoCajas: nodoCajas,
      nodoDrafts: nodoDrafts,
      opcRemotasLimpias: opcRemotasLimpias,
      opcionesDe: opcionesDe,
      ordenCajaLinea: ordenCajaLinea,
      ordenCajaMsg: ordenCajaMsg,
      puntajeFila: puntajeFila,
      puntajeSubir: puntajeSubir,
      puntuable: puntuable,
      purgarOpc: purgarOpc,
      recibirOpcRemotas: recibirOpcRemotas,
      refrescarCajas: refrescarCajas,
      revertirAutoLinea: revertirAutoLinea,
      slugCajaOrden: slugCajaOrden,
      tieneAutoFrenar: tieneAutoFrenar,
      tieneCajas: tieneCajas,
      agente: {
      puntajeMandar: puntajeMandar,
      puntajeFila: puntajeFila,
      puntajeSubir: puntajeSubir,
      puntajeLeer: puntajeLeer,
      autoFrenarDe: autoFrenarDe,
      nodoAutoFrenar: nodoAutoFrenar,
      tieneAutoFrenar: tieneAutoFrenar,
      tieneCajas: tieneCajas,
      frenarAutoLinea: frenarAutoLinea,
      revertirAutoLinea: revertirAutoLinea,
      nodoCajas: nodoCajas,
      opcionesDe: opcionesDe,
      codigoCaja: codigoCaja,
      esCodigoCaja: esCodigoCaja,
      cajaCod: cajaCod,
      esCajaOrden: esCajaOrden,
      slugCajaOrden: slugCajaOrden,
      ordenCajaLinea: ordenCajaLinea,
      separarDiferencialCajaWeb: separarDiferencialCajaWeb,
      analizarDiferencialCajaWeb: analizarDiferencialCajaWeb,
      resolverCuerpoDiferencialWeb: resolverCuerpoDiferencialWeb,
      idFrenarCajaOrden: idFrenarCajaOrden,
      slugsCompatiblesCaja: _slugsCompatiblesCaja,
      frenarCajaLinea: frenarCajaLinea,
      ordenCajaMsg: ordenCajaMsg,
      esMensajeCaja: esMensajeCaja,
      esCajaEscupir: esCajaEscupir,
      esMensajeEscupir: esMensajeEscupir,
      citaCaja: citaCaja,
      purgarOpc: purgarOpc,
      opcHecho: function(){ return JSON.parse(JSON.stringify(opcHecho)); },
      refrescarCajas: refrescarCajas,
      ponerOpcHecho: function(o){ opcHecho = o || {}; opcRemoto = {}; opcLsActivo = true; try{ localStorage.setItem("agente_opciones", JSON.stringify(opcHecho)); }catch(x){} },
      recibirOpcRemotas: recibirOpcRemotas,
      opcRemotas: function(){ return JSON.parse(JSON.stringify(opcRemoto)); },
      cajas: function(){
    return [].map.call(document.querySelectorAll("#lista .opciones"), function(c){
      var cf = opcConf[c.dataset.clave] || null;
      return {clave: c.dataset.clave, hecho: c.classList.contains("hecho"),
              autoFrenar: c.classList.contains("auto-frenar"),
              conf: cf ? {letra: cf.letra, tipo: cf.tipo,
                          pregunta: (opcBoton(c, cf.letra).querySelector(".cf .q") || {}).textContent} : null,
              opc: [].map.call(c.querySelectorAll(".opc"), function(b){
                var cs = getComputedStyle(b);
                var th = b.querySelector(".hh");
                return {letra: b.dataset.letra, sel: b.classList.contains("sel"), conf: b.classList.contains("conf"),
                        texto: b.querySelector(".t").textContent, bg: cs.backgroundColor, color: cs.color, borde: cs.borderTopColor,
                        hora: th ? th.textContent : null,
                        horaVisible: !!(th && th.textContent && getComputedStyle(th).display !== "none"),
                        top: Math.round(b.getBoundingClientRect().top)};
              })};
    });
  },
      layoutRemoto: function(){
    var L = layoutActual(); L.v = 1; L.ts = ctx.layoutTs; L.visto_ts = ctx.layoutBaseTs || ctx.layoutTs; L.origen = DISPOSITIVO;
    var abL = abiertasLimpias(), ceL = cerradasLimpias();
    if(abL) L.abiertas = abL;
    if(ceL) L.cerradas = ceL;
    L.borradores = borradoresLimpios(); L.vistas = vistasLimpias(); L.split = splitLimpio();
    L.wsets = wsetsLimpias(); L.orden_widgets = ordenLimpio(); L.llegadas = llegadasLimpias();
    var opcL = opcRemotasLimpias(); if(opcL) L.opciones_cajas = opcL;
    return L;
  },
      ultimaRespuesta: ultimaRespuesta,
      oportunidadesDe: oportunidadesDe,
      modeloLegible: modeloLegible,
      cajaVista: cajaVista,
      accionesDe: accionesDe,
      accMandar: accMandar,
      accReset: accReset,
      cajaTema: function(q){
    for(var i = ctx.msgs.length - 1; i >= 0; i--){
      var m = ctx.msgs[i];
      if(m.clase === "agente" && tieneCajas(m) && String(m.texto || "").indexOf(q) >= 0)
        return m.tema || m.tag || temaActivo();
    }
    return null;
  },
      draftsDe: draftsDe,
      sanearTextoAgenteWeb: sanearTextoAgenteWeb
      }
    };
    Object.defineProperties(_mod, {
      RE_OPCION: { get: function(){ return RE_OPCION; }, set: function(v){ RE_OPCION = v; }, enumerable: true },
      _dedBatch: { get: function(){ return _dedBatch; }, set: function(v){ _dedBatch = v; }, enumerable: true },
      _dedBatchSeq: { get: function(){ return _dedBatchSeq; }, set: function(v){ _dedBatchSeq = v; }, enumerable: true },
      accMandarFn: { get: function(){ return accMandarFn; }, set: function(v){ accMandarFn = v; }, enumerable: true },
      cajaMsg: { get: function(){ return cajaMsg; }, set: function(v){ cajaMsg = v; }, enumerable: true }
    });
    return _mod;
  }

  root.FlosCajas = { crear: crear };
})(typeof window !== "undefined" ? window : globalThis);
