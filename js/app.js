/*
 * APLICACIÓN · une el manifiesto, los módulos registrados y el globo.
 * Todo el contenido llega de ATLAS.modulos; añadir una parte no exige tocar este fichero.
 */
import { crearGlobo } from "./globo.js";
import { crearCronologia } from "./cronologia.js";
import { crearEstudio } from "./estudio.js";

document.documentElement.lang = "es";
const A = window.ATLAS;
const $ = s => document.querySelector(s);

function el(tag, attrs = {}, ...hijos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k === "style") n.setAttribute("style", v);
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const h of hijos.flat()) { if (h == null || h === false) continue; n.append(h.nodeType ? h : document.createTextNode(String(h))); }
  return n;
}
const poner = (nodo, ...h) => nodo.replaceChildren(...h.flat().filter(x => x != null && x !== false));
const colorParte = p => getComputedStyle(document.documentElement).getPropertyValue("--p" + p).trim();
const fmtCoord = (lat, lon) => `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? "N" : "S"}  ${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? "E" : "O"}`;
const guardar = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };
const leer = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };

/* ---------- Datos unificados ---------- */
const casos = []; const capitulos = new Map();
for (const parte of A.partes) {
  const mod = A.modulos[parte.id];
  if (!mod) continue;
  for (const cap of mod.capitulos) capitulos.set(cap.n, { ...cap, parte: parte.parte });
  for (const c of mod.casos) casos.push({ ...c, parte: parte.parte });
}
const porId = new Map(casos.map(c => [c.id, c]));

/* ---------- Edición de referencia (5.ª base; 7.ª como capa de correspondencia) ---------- */
const ED7 = A.ediciones?.["7"] || null;
const leerL = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const guardarL = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
let edicion = ED7 && leerL("atlas-edicion") === "7" ? "7" : "5";
function ref7(c) {
  const n = ED7.equivalencia[c.cap], r = ED7.casos[c.id];
  return { cap: n, titulo: ED7.capitulos[n].titulo, p: r ? r[0] : null, modo: r ? r[1] : null };
}
const pag = p => (/[-,]/.test(p) ? "pp. " : "p. ") + p;
function textoRef(c, ed) {
  if (ed === "5") return `Cap. ${c.cap}, ${capitulos.get(c.cap).titulo}, ${pag(c.p)}`;
  const r = ref7(c);
  return `Cap. ${r.cap}, ${r.titulo}, ` + (r.p ? pag(r.p) + (r.modo === "tema" ? " (por verificar)" : "") : "página no localizada");
}
const refCorta = c => {
  if (edicion === "5") return `Cap. ${c.cap} · p. ${c.p}`;
  const r = ref7(c); return `7.ª · Cap. ${r.cap}` + (r.p ? ` · p. ${r.p}` : "");
};

const estado = { cap: null, caso: null, vista: "capitulo", busqueda: "", recorrido: null };

/* ---------- Globo ---------- */
const contGlobo = $("#globo");
const rotulo = $("#rotulo");
let hoverId = null;
let globo = null;
try {
  globo = crearGlobo(contGlobo, window.ATLAS_TIERRA, {
    onSeleccion: id => abrirCaso(id, { volar: true }),
    onHover: id => { hoverId = id; }
  });
  $("#carga").hidden = true;
  globo.setCasos(casos.map(c => ({ id: c.id, lat: c.lat, lon: c.lon, color: colorParte(c.parte) })));
  globo.onCuadro(pintarRotulo);
} catch (err) {
  console.error(err);
  $("#carga").textContent = "No se pudo iniciar la vista 3D en este navegador (WebGL desactivado). El índice y las fichas siguen disponibles.";
}

function pintarRotulo() {
  const id = hoverId || estado.caso;
  const c = id && porId.get(id);
  const p = c && globo.aPantalla(id);
  if (!c || !p || !p.visible) { rotulo.hidden = true; return; }
  rotulo.hidden = false;
  rotulo.style.left = p.x + "px"; rotulo.style.top = p.y + "px";
  if (rotulo.dataset.id !== id + edicion) {
    rotulo.dataset.id = id + edicion;
    rotulo.replaceChildren(c.nombre, el("small", {}, refCorta(c)));
  }
}

/* Línea temporal (capítulos con ATLAS.cronologia) */
const crono = crearCronologia($("#cronologia"), { porId, onCaso: id => abrirCaso(id, { volar: true }) });
function abrirCronologia(n) { if (estado.cap !== n) abrirCapitulo(n); crono.abrir(n); if (estado.caso) crono.marcar(estado.caso); }
const SH = () => window.ATLAS.correlaciones?.serHumanos;

/* Asignatura (ATLAS.asignatura): herramientas de estudio y examen */
const anunciar = t => { const an = document.getElementById("anuncio"); if (an) an.textContent = t; };
const marcarEstudio = on => { const b = $("#btn-estudio"); if (b) b.setAttribute("aria-pressed", on ? "true" : "false"); };
const estudio = crearEstudio({
  A, el, poner, ficha: document.getElementById("ficha"), capitulos, casos,
  cabecera: (...a) => cabecera(...a), abrirCapitulo: (...a) => abrirCapitulo(...a),
  getEdicion: () => edicion, setEdicion: ed => cambiarEdicion(ed), anunciar,
  vistaActual: () => estado.vista,
  alAbrir: () => {
    terminarRecorrido(); if (crono.abierta()) crono.cerrar();
    estado.vista = "estudio"; estado.caso = null; if (globo) globo.marcar(null);
    pintarListaCasos(); marcarEstudio(true);
    if (window.matchMedia("(max-width: 900px)").matches) document.getElementById("ficha").scrollIntoView({ block: "start" });
  }
});

/* Tema: el globo lee los tokens CSS */
const refrescarTema = () => { if (!globo) return; globo.actualizarTema(); globo.recolorear(c => colorParte(porId.get(c.id).parte)); pintarLeyenda(); };
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", refrescarTema);
new MutationObserver(refrescarTema).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

/* ---------- Índice ---------- */
function pintarIndice() {
  const ul = $("#partes"); ul.replaceChildren();
  for (const parte of A.partes) {
    const disponible = !!A.modulos[parte.id];
    const caps = el("ul", { class: "caps" });
    if (!disponible) {
      caps.append(el("li", { class: "vacio" }, `${parte.capitulos.length} capítulos: ${parte.capitulos.map(c => c.n).join(", ")}`));
    }
    for (const cap of disponible ? parte.capitulos : []) {
      const activo = estado.cap === cap.n;
      caps.append(el("li", {}, el("button", {
        class: "cap-btn", type: "button", disabled: !capitulos.has(cap.n), "aria-current": activo ? "true" : null,
        onclick: () => abrirCapitulo(cap.n, { volar: true })
      }, el("span", { class: "mono" }, String(cap.n).padStart(2, "0")), cap.titulo,
        edicion === "7" ? el("span", { class: "mono eq", title: "Capítulo equivalente en la 7.ª ed." }, "7.ª: " + ED7.equivalencia[cap.n]) : null)));
    }
    ul.append(el("li", {},
      el("div", { class: "parte-cab" },
        el("span", { class: "muestra", style: `--c: var(--p${parte.parte})` }),
        el("span", { class: "num" }, ["I", "II", "III", "IV", "V"][parte.parte - 1]),
        el("span", {}, parte.titulo),
        disponible ? null : el("span", { class: "chip" }, "En preparación")),
      caps));
  }
  pintarListaCasos();
}

function casosVisibles() {
  const q = estado.busqueda.trim().toLowerCase();
  if (q) {
    return casos.filter(c => [c.nombre, c.lugar, c.estudio?.quien, ...(c.conceptos || [])].join(" ").toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "")
      .includes(q.normalize("NFD").replace(/\p{Diacritic}/gu, "")));
  }
  return casos.filter(c => c.cap === estado.cap);
}

function pintarListaCasos() {
  const lista = casosVisibles();
  const q = estado.busqueda.trim();
  $("#titulo-casos").textContent = q ? `Resultados para «${q}»` : `Casos del capítulo ${estado.cap}`;
  const ul = $("#lista-casos"); ul.replaceChildren();
  if (!lista.length) { ul.append(el("li", { class: "vacio" }, "Ningún caso coincide. Pruebe con un pueblo, un lugar, un autor o un concepto, por ejemplo «kula» o «rapport».")); }
  for (const c of lista) {
    ul.append(el("li", {}, el("button", {
      class: "caso-btn", type: "button", "aria-current": estado.caso === c.id ? "true" : null,
      onclick: () => abrirCaso(c.id, { volar: true })
    }, el("span", { class: "muestra", style: `--c: var(--p${c.parte})` }), el("strong", {}, c.nombre), el("small", {}, c.lugar))));
  }
  if (globo) globo.atenuar(c => lista.some(x => x.id === c.id));
}

function pintarLeyenda() {
  const ley = $("#leyenda"); ley.replaceChildren();
  for (const parte of A.partes) {
    if (!A.modulos[parte.id]) continue;
    ley.append(el("span", {}, el("span", { class: "muestra", style: `--c: var(--p${parte.parte})` }), `Parte ${["I", "II", "III", "IV", "V"][parte.parte - 1]}`));
  }
  const total = A.partes.reduce((s, p) => s + p.capitulos.length, 0);
  ley.append(el("span", { class: "mono" }, `${casos.length} casos · ${capitulos.size}/${total} capítulos`));
}

/* ---------- Ficha ---------- */
const ficha = $("#ficha");

function cabecera(etq, titulo, sub) {
  document.body.classList.toggle("modo-lectura", estado.vista === "contenidos");
  const an = document.getElementById("anuncio"); if (an) an.textContent = `${etq}: ${titulo}`;
  return el("header", { class: "ficha-cab" }, el("span", { class: "etiqueta" }, etq), el("h2", { tabindex: "-1", id: "ficha-titulo" }, titulo), sub ? el("p", { class: "lugar" }, sub) : null);
}

function vistaCapitulo(n) {
  const cap = capitulos.get(n); const lista = casos.filter(c => c.cap === n);
  const conAct = lista.filter(c => c.actualizacion).length;
  const n7 = ED7 && ED7.equivalencia[n], c7 = n7 && ED7.capitulos[n7];
  const fusion = n7 === 10 && (n === 10 || n === 11);
  poner(ficha,
    edicion === "7"
      ? cabecera(`7.ª ed. · Capítulo ${n7} · pp. ${c7.paginas}`, c7.titulo, `En la 5.ª ed.: cap. ${n}, «${cap.titulo}», pp. ${cap.paginas}.` + (fusion ? " La 7.ª ed. funde los caps. 10 y 11 de la 5.ª en uno." : ""))
      : cabecera(`Parte ${["I", "II", "III", "IV", "V"][cap.parte - 1]} · Capítulo ${n} · pp. ${cap.paginas}`, cap.titulo,
          c7 ? `En la 7.ª ed.: cap. ${n7}, «${c7.titulo}», pp. ${c7.paginas}.` : null),
    el("div", { class: "cifras" },
      el("div", {}, el("strong", {}, String(lista.length)), "casos en el globo"),
      el("div", {}, el("strong", {}, String(cap.glosario.length)), "conceptos"),
      el("div", {}, el("strong", {}, String(conAct)), "notas de actualización")),
    el("section", { class: "seccion" }, el("h3", {}, "Grandes preguntas"), el("ol", { class: "preguntas" }, cap.preguntas.map(p => el("li", {}, p)))),
    DES[n] ? el("section", { class: "seccion" }, el("h3", {}, "Contenidos del capítulo"),
      el("p", { class: "texto-sm" }, DES[n].enfoque),
      el("ol", { class: "indice-contenidos" }, DES[n].bloques.map((b, i) => el("li", {},
        el("button", { class: "enlace", type: "button", onclick: () => vistaContenidos(n, `b${i}`) }, b.titulo),
        el("span", { class: "mono sub" }, ` · ${b.apartados.length} apartados`)))),
      el("div", { class: "nav-ficha" }, el("button", { class: "boton primario", type: "button", onclick: () => vistaContenidos(n) }, "Leer los contenidos"))) : null,
    el("section", { class: "seccion" }, el("h3", {}, "Recorrido guiado"), el("p", { class: "texto" }, cap.recorrido.intro)),
    el("div", { class: "nav-ficha" },
      el("button", { class: "boton primario", type: "button", onclick: () => iniciarRecorrido(n) }, "Iniciar recorrido"),
      el("button", { class: "boton", type: "button", onclick: () => vistaGlosario(n) }, "Glosario"),
      el("button", { class: "boton", type: "button", onclick: () => vistaTest(n) }, "Autoevaluación"),
      crono.disponible(n) ? el("button", { class: "boton", type: "button", onclick: () => abrirCronologia(n) }, "Línea temporal") : null),
    crono.disponible(n) && SH() ? el("section", { class: "seccion" }, el("h3", {}, "Correlación con «Ser humanos»"),
      el("p", { class: "critica" }, "La línea temporal sitúa los casos de este capítulo junto a las especies y etapas de expansión del museo 3D «Ser humanos». Cada caso relacionado enlaza con su especie o sala."),
      el("p", {}, el("a", { href: SH().url, target: "_blank", rel: "noopener" }, `Abrir «${SH().nombre}»`))) : null
  );
  $("#lectura").replaceChildren(el("span", { class: "etiqueta" }, "Capítulo " + n), el("br"), el("span", { class: "mono" }, `${lista.length} casos`));
}

function vistaCaso(c) {
  const cap = capitulos.get(c.cap);
  const meta = el("dl", { class: "meta" },
    el("dt", {}, "Estudio"), el("dd", {}, [c.estudio?.quien, c.estudio?.anio].filter(Boolean).join(", ")),
    c.antiguedad ? [el("dt", {}, "Antigüedad"), el("dd", { class: "mono" }, c.antiguedad)] : null,
    (ED7 ? (edicion === "7" ? ["7", "5"] : ["5", "7"]) : ["5"]).map(ed => [
      el("dt", {}, ed === "5" ? "5.ª ed." : "7.ª ed."),
      el("dd", {}, textoRef(c, ed), ed === "7" ? el("small", {}, ref7(c).modo === "autor" ? "Página localizada automáticamente por el autor del estudio." : "Localización automática pendiente de revisión.") : null)]).flat(),
    el("dt", {}, "Ubicación"), el("dd", { class: "mono" }, fmtCoord(c.lat, c.lon) + (c.aprox ? "  (aprox.)" : "")));
  const act = c.actualizacion ? el("section", { class: "seccion aviso", "aria-label": "Nota de actualización" },
    el("h3", {}, "Actualización posterior al manual"), el("p", {}, c.actualizacion.texto),
    c.actualizacion.fuentes?.length ? el("ul", {}, c.actualizacion.fuentes.map(f => el("li", {}, f.cita, " ", f.doi ? el("a", { href: "https://doi.org/" + f.doi, target: "_blank", rel: "noopener" }, "doi:" + f.doi) : null))) : null) : null;
  const navs = navegacionCaso(c);
  poner(ficha, 
    cabecera(`Capítulo ${c.cap} · caso`, c.nombre, c.lugar),
    el("div", { class: "conceptos", "aria-label": "Conceptos" }, (c.conceptos || []).map(k => el("span", { class: "concepto" }, k))),
    meta,
    el("p", { class: "texto" }, c.sintesis),
    el("section", { class: "seccion" }, el("h3", {}, "Para pensar"), el("p", { class: "pensar" }, c.pensar)),
    act,
    c.critica ? el("section", { class: "seccion" }, el("h3", {}, "Lectura crítica"), el("p", { class: "critica" }, c.critica)) : null,
    seccionSerHumanos(c),
    navs
  );
  $("#lectura").replaceChildren(el("span", { class: "etiqueta" }, c.nombre), el("br"), el("span", { class: "mono" }, fmtCoord(c.lat, c.lon)));
}

function seccionSerHumanos(c) {
  const sh = SH(), rel = sh?.casos?.[c.id], conCrono = !!window.ATLAS.cronologia?.[c.cap]?.casos?.[c.id];
  if (!rel && !conCrono) return null;
  const nombreEsp = id => sh.especies.find(e => e.id === id)?.corto || id;
  const enlaces = rel ? [
    ...rel.especies.map(id => el("li", {}, el("a", { href: `${sh.url}#e-${id}`, target: "_blank", rel: "noopener" }, `Especie: ${nombreEsp(id)}`))),
    ...rel.salas.map(id => el("li", {}, el("a", { href: `${sh.url}#${id}`, target: "_blank", rel: "noopener" }, `Sala ${Number(id.slice(1))}: ${sh.salas[id] || ""}`)))
  ] : [];
  return el("section", { class: "seccion" }, el("h3", {}, "Correlación"),
    enlaces.length ? el("p", { class: "critica" }, "En «Ser humanos», museo 3D sobre los comienzos de la cultura:") : null,
    enlaces.length ? el("ul", { class: "enlaces-sh" }, enlaces) : null,
    conCrono ? el("div", { class: "nav-ficha" }, el("button", { class: "boton", type: "button", onclick: () => { crono.abrir(c.cap); crono.marcar(c.id); } }, "Ver en la línea temporal")) : null);
}

function navegacionCaso(c) {
  const lista = estado.recorrido ? estado.recorrido.ids.map(id => porId.get(id)) : casosVisibles();
  const i = lista.findIndex(x => x.id === c.id);
  const ant = i > 0 ? lista[i - 1] : null, sig = i >= 0 && i < lista.length - 1 ? lista[i + 1] : null;
  return el("div", { class: "nav-ficha" },
    el("button", { class: "boton", type: "button", disabled: !ant, onclick: () => ant && abrirCaso(ant.id, { volar: true }) }, "Anterior"),
    el("button", { class: "boton", type: "button", disabled: !sig, onclick: () => sig && abrirCaso(sig.id, { volar: true }) }, "Siguiente"),
    el("button", { class: "boton", type: "button", onclick: () => abrirCapitulo(c.cap) }, "Volver al capítulo"));
}

/* ---------- Contenidos ampliados (ATLAS.desarrollo) ---------- */
const DES = A.desarrollo || {};
const P5 = A.desarrolloP5 || {};
const AMP = A.ampliacion || {};
function vistaContenidos(n, ancla) {
  estado.vista = "contenidos"; estado.cap = n;
  const cap = capitulos.get(n), d = DES[n];
  const n7 = ED7 ? ED7.equivalencia[n] : null;
  const pagAp = (bi, ai, ap) => {
    const p5 = P5[`${n}|${bi}|${ai}`];
    return edicion === "7" ? `7.ª ed., ${pag(ap.p7)}` : (p5 ? `5.ª ed., ${pag(p5)}` : `7.ª ed., ${pag(ap.p7)}`);
  };
  const toc = el("nav", { class: "toc", "aria-label": "Apartados del capítulo" }, el("ol", {}, d.bloques.map((b, i) => el("li", {},
    el("a", { href: `#b${i}`, onclick: ev => { ev.preventDefault(); document.getElementById(`b${i}`)?.scrollIntoView({ block: "start", behavior: "smooth" }); } }, b.titulo)))));
  const bloques = d.bloques.map((b, bi) => el("section", { class: "bloque", id: `b${bi}`, "aria-labelledby": `bt${bi}` },
    el("h3", { id: `bt${bi}`, tabindex: "-1" }, b.titulo, el("span", { class: "mono sub" }, `  7.ª ed., ${pag(b.p7)}`)),
    b.apartados.map((ap, ai) => el("article", { class: "apartado" },
      el("h4", {}, ap.titulo, el("span", { class: "mono sub" }, `  ${pagAp(bi, ai, ap)}`)),
      ap.texto.map(t => el("p", {}, t)),
      (AMP[n]?.[`${bi}|${ai}`] || []).map(t => el("p", {}, t)),
      ap.aviso ? el("p", { class: "aviso-apartado" }, el("strong", {}, "Lee con cautela. "), ap.aviso) : null,
      ap.casos?.length ? el("p", { class: "casos-apartado" }, el("span", { class: "etiqueta" }, "En el globo"),
        ap.casos.filter(id => porId.has(id)).map(id => el("button", { class: "boton chico", type: "button", onclick: () => abrirCaso(id, { volar: true }) }, porId.get(id).nombre))) : null))));
  const prev = [...capitulos.keys()].filter(k => k < n && DES[k]).pop(), next = [...capitulos.keys()].find(k => k > n && DES[k]);
  poner(ficha,
    cabecera(`Capítulo ${n} · contenidos`, cap.titulo, n7 ? `Síntesis de estudio sobre Miller, 7.ª ed., cap. ${n7} («${ED7.capitulos[n7].titulo}»).` : null),
    el("p", { class: "nota-ed" }, "Redacción propia a partir de la 7.ª ed. (la que usa la asignatura de la UNED): ordena y relaciona los contenidos; no sustituye la lectura del manual. Los avisos «Lee con cautela» señalan erratas y datos superados. " + (edicion === "7" ? "Páginas de la 7.ª ed." : `Las páginas de los apartados remiten a la 7.ª ed.; en la 5.ª ed. este capítulo ocupa las pp. ${cap.paginas}.`)),
    el("p", { class: "texto" }, d.enfoque),
    toc,
    bloques,
    el("section", { class: "seccion claves" }, el("h3", {}, "Ideas clave para el examen"), el("ul", {}, d.claves.map(k => el("li", {}, k)))),
    d.distinciones?.length ? el("section", { class: "seccion" }, el("h3", {}, "No confundir"),
      el("dl", { class: "distinciones" }, d.distinciones.map(x => el("div", {}, el("dt", {}, x.a, el("span", { class: "frente" }, " frente a "), x.b), el("dd", {}, x.nota))))) : null,
    d.conexiones?.length ? el("section", { class: "seccion" }, el("h3", {}, "Conexiones con otros capítulos"),
      el("ul", { class: "conexiones" }, d.conexiones.filter(x => capitulos.has(x.cap)).map(x => el("li", {},
        el("button", { class: "enlace", type: "button", onclick: () => vistaContenidos(x.cap) }, `Cap. ${x.cap}. ${capitulos.get(x.cap).titulo}`), ": ", x.texto)))) : null,
    el("div", { class: "nav-ficha" },
      el("button", { class: "boton", type: "button", onclick: () => abrirCapitulo(n) }, "Volver al capítulo"),
      el("button", { class: "boton", type: "button", onclick: () => vistaGlosario(n) }, "Glosario"),
      el("button", { class: "boton", type: "button", onclick: () => vistaTest(n) }, "Autoevaluación")),
    el("div", { class: "nav-ficha" },
      prev ? el("button", { class: "boton", type: "button", onclick: () => vistaContenidos(prev) }, `← Cap. ${prev}`) : null,
      next ? el("button", { class: "boton", type: "button", onclick: () => vistaContenidos(next) }, `Cap. ${next} →`) : null));
  ficha.scrollTop = 0;
  if (ancla) document.getElementById(ancla)?.scrollIntoView({ block: "start" });
  (ancla ? document.getElementById("bt" + ancla.slice(1)) : $("#ficha-titulo"))?.focus({ preventScroll: true });
}

function vistaGlosario(n) {
  estado.vista = "glosario";
  const cap = capitulos.get(n);
  poner(ficha, 
    cabecera(`Capítulo ${n} · glosario`, "Conceptos clave", "Definiciones de redacción propia; la página remite al manual."),
    edicion === "7" ? el("p", { class: "nota-ed" }, `Páginas de la 7.ª ed. (cap. ${ED7.equivalencia[n]}): según la lista de términos clave del capítulo o, si no figura en ella, primera aparición del término; localización automática, «—» si no aparece con esa forma.`) : null,
    el("dl", { class: "glosario" }, cap.glosario.map(g => {
      const p7 = ED7 ? ED7.glosario[`${n}|${g.t}`] : null;
      const pag = edicion === "7" ? (p7 ? `p. ${p7} (7.ª)` : "— (7.ª)") : "p. " + g.p;
      return el("div", {}, el("dt", {}, g.t, el("span", { class: "mono" }, pag)), el("dd", {}, g.d));
    })),
    el("div", { class: "nav-ficha" }, el("button", { class: "boton", type: "button", onclick: () => abrirCapitulo(n) }, "Volver al capítulo"), el("button", { class: "boton", type: "button", onclick: () => vistaTest(n) }, "Autoevaluación")));
  $("#ficha-titulo").focus({ preventScroll: true });
}

function vistaTest(n) {
  estado.vista = "test";
  const cap = capitulos.get(n);
  const form = el("form", { class: "test", id: "test-" + n });
  const resultado = el("p", { class: "resultado", "aria-live": "polite" });
  cap.test.forEach((pr, i) => {
    const fs = el("fieldset", {}, el("legend", {}, `${i + 1}. ${pr.q}`));
    pr.o.forEach((op, j) => fs.append(el("label", { class: "opcion" }, el("input", { type: "radio", name: `p${i}`, value: j, id: `t${n}-${i}-${j}` }), op)));
    fs.append(el("p", { class: "explicacion", hidden: true }, pr.e));
    form.append(fs);
  });
  form.append(el("div", { class: "nav-ficha" }, el("button", { class: "boton primario", type: "submit" }, "Comprobar respuestas"), el("button", { class: "boton", type: "reset" }, "Reiniciar")), resultado);
  form.addEventListener("submit", ev => {
    ev.preventDefault(); let ok = 0;
    cap.test.forEach((pr, i) => {
      const sel = form.querySelector(`input[name=p${i}]:checked`);
      form.querySelectorAll(`input[name=p${i}]`).forEach(inp => {
        const lab = inp.closest(".opcion"); lab.classList.remove("correcta", "incorrecta");
        if (Number(inp.value) === pr.c) lab.classList.add("correcta"); else if (inp === sel) lab.classList.add("incorrecta");
      });
      form.querySelectorAll("fieldset")[i].querySelector(".explicacion").hidden = false;
      if (sel && Number(sel.value) === pr.c) ok++;
    });
    resultado.textContent = `${ok} de ${cap.test.length} respuestas correctas. Revise las explicaciones y la página indicada.`;
  });
  form.addEventListener("reset", () => { form.querySelectorAll(".opcion").forEach(l => l.classList.remove("correcta", "incorrecta")); form.querySelectorAll(".explicacion").forEach(e => e.hidden = true); resultado.textContent = ""; });
  poner(ficha, cabecera(`Capítulo ${n} · autoevaluación`, "Compruebe lo aprendido", `${cap.test.length} preguntas de opción múltiple`),
    edicion === "7" ? el("p", { class: "nota-ed" }, "Las páginas citadas en las explicaciones remiten a la 5.ª ed.") : null, form,
    el("div", { class: "nav-ficha" }, el("button", { class: "boton", type: "button", onclick: () => abrirCapitulo(n) }, "Volver al capítulo")));
  $("#ficha-titulo").focus({ preventScroll: true });
}

/* ---------- Navegación ---------- */
function abrirCapitulo(n, { volar = false } = {}) {
  terminarRecorrido();
  if (crono.abierta() && crono.capitulo() !== n) crono.cerrar();
  marcarEstudio(false);
  estado.cap = n; estado.caso = null; estado.vista = "capitulo"; estado.busqueda = ""; $("#buscar").value = "";
  if (globo) globo.marcar(null);
  pintarIndice(); vistaCapitulo(n);
  if (volar && globo) {
    const lista = casos.filter(c => c.cap === n);
    const lat = lista.reduce((s, c) => s + c.lat, 0) / lista.length;
    const x = lista.reduce((s, c) => s + Math.cos(c.lon * Math.PI / 180), 0), y = lista.reduce((s, c) => s + Math.sin(c.lon * Math.PI / 180), 0);
    globo.enfocar(lat * 0.5, Math.atan2(y, x) * 180 / Math.PI, 3.9);
  }
  guardar("atlas-cap", String(n));
}

function abrirCaso(id, { volar = false } = {}) {
  const c = porId.get(id); if (!c) return;
  if (estado.recorrido && !estado.recorrido.ids.includes(id)) terminarRecorrido();
  if (c.cap !== estado.cap && !estado.busqueda) { estado.cap = c.cap; pintarIndice(); }
  marcarEstudio(false);
  estado.caso = id; estado.vista = "caso";
  if (crono.abierta()) { if (crono.capitulo() === c.cap) crono.marcar(id); else crono.cerrar(); }
  if (globo) { globo.marcar(id); if (volar) globo.enfocar(c.lat, c.lon); }
  pintarListaCasos(); vistaCaso(c); actualizarRecorrido();
  if (window.matchMedia("(max-width: 900px)").matches) ficha.scrollIntoView({ block: "start", behavior: "smooth" });
}

/* ---------- Recorrido guiado ---------- */
function iniciarRecorrido(n) {
  const cap = capitulos.get(n);
  estado.recorrido = { cap: n, ids: cap.recorrido.casos.filter(id => porId.has(id)) };
  abrirCaso(estado.recorrido.ids[0], { volar: true });
}
function terminarRecorrido() { estado.recorrido = null; $("#recorrido").hidden = true; }
function actualizarRecorrido() {
  const r = estado.recorrido, barra = $("#recorrido");
  if (!r) { barra.hidden = true; return; }
  const i = r.ids.indexOf(estado.caso);
  barra.hidden = false;
  barra.replaceChildren(
    el("button", { class: "boton", type: "button", disabled: i <= 0, onclick: () => abrirCaso(r.ids[i - 1], { volar: true }), "aria-label": "Parada anterior" }, "‹"),
    el("span", { class: "paso" }, "Recorrido ", el("span", { class: "mono" }, `${i + 1}/${r.ids.length}`)),
    el("button", { class: "boton primario", type: "button", disabled: i >= r.ids.length - 1, onclick: () => abrirCaso(r.ids[i + 1], { volar: true }), "aria-label": "Parada siguiente" }, "›"),
    el("button", { class: "boton", type: "button", onclick: () => abrirCapitulo(r.cap) }, "Salir"));
}

/* ---------- Búsqueda ---------- */
$("#buscar").addEventListener("input", ev => { estado.busqueda = ev.target.value; terminarRecorrido(); pintarListaCasos(); });

/* ---------- Presentación ---------- */
function presentar(on) {
  document.body.classList.toggle("modo-presentacion", on);
  $("#btn-presentar").setAttribute("aria-pressed", on ? "true" : "false");
  $("#btn-presentar span").textContent = on ? "Salir de presentación" : "Presentar";
  guardar("atlas-presentacion", on ? "1" : "0");
}
$("#btn-cronologia").addEventListener("click", () => {
  if (crono.abierta()) crono.cerrar(); else abrirCronologia(2);
});
if (estudio.disponible) {
  $("#btn-estudio").hidden = false;
  $("#btn-estudio").addEventListener("click", () => { if (estado.vista === "estudio") abrirCapitulo(estado.cap); else estudio.abrir("panel"); });
}
$("#btn-presentar").addEventListener("click", () => presentar(!document.body.classList.contains("modo-presentacion")));
document.addEventListener("keydown", ev => {
  if (ev.key === "Escape" && crono.abierta()) { crono.cerrar(); return; }
  if (ev.key === "Escape" && document.body.classList.contains("modo-presentacion")) presentar(false);
  if (estado.recorrido && (ev.key === "ArrowRight" || ev.key === "ArrowLeft") && !/input|textarea/i.test(document.activeElement.tagName)) {
    const r = estado.recorrido, i = r.ids.indexOf(estado.caso), j = i + (ev.key === "ArrowRight" ? 1 : -1);
    if (j >= 0 && j < r.ids.length) abrirCaso(r.ids[j], { volar: true });
  }
});

/* ---------- Arranque ---------- */
function pintarFuente() {
  const f = edicion === "7" ? ED7 : A.fuente;
  $("#fuente").textContent = f.cita + " ISBN " + f.isbn + ". " + A.fuente.nota +
    (ED7 ? (edicion === "7" ? " Base del atlas: 5.ª ed.; las páginas de la 7.ª se han localizado automáticamente." : " Disponible la correspondencia con la 7.ª ed. (2016).") : "");
}
function cambiarEdicion(ed) {
  if (!ED7 || ed === edicion) return;
  edicion = ed; guardarL("atlas-edicion", ed);
  document.querySelectorAll("#edicion [data-ed]").forEach(b => b.setAttribute("aria-pressed", b.dataset.ed === ed ? "true" : "false"));
  pintarFuente(); pintarIndice(); rotulo.dataset.id = "";
  if (estado.vista === "estudio") estudio.refrescar();
  else if (estado.vista === "caso" && estado.caso) vistaCaso(porId.get(estado.caso));
  else if (estado.vista === "contenidos") vistaContenidos(estado.cap);
  else if (estado.vista === "glosario") vistaGlosario(estado.cap);
  else if (estado.vista === "test") vistaTest(estado.cap);
  else vistaCapitulo(estado.cap);
  const an = $("#anuncio"); if (an) an.textContent = `Referencias según la ${ed}.ª edición del manual`;
}
if (ED7) {
  $("#edicion").hidden = false;
  document.querySelectorAll("#edicion [data-ed]").forEach(b => {
    b.setAttribute("aria-pressed", b.dataset.ed === edicion ? "true" : "false");
    b.addEventListener("click", () => cambiarEdicion(b.dataset.ed));
  });
}
pintarFuente();
pintarLeyenda();
const capInicial = Number(leer("atlas-cap")) || [...capitulos.keys()][0];
abrirCapitulo(capitulos.has(capInicial) ? capInicial : [...capitulos.keys()][0]);
if (leer("atlas-presentacion") === "1") presentar(true);
const ancla = location.hash.slice(1);
if (porId.has(ancla)) abrirCaso(ancla, { volar: true });
else if (ancla === "cronologia" && crono.disponible(2)) abrirCronologia(2);
else if (ancla === "uned" && estudio.disponible) estudio.abrir("panel");
