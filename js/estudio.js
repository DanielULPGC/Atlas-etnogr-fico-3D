/*
 * ESTUDIO · herramientas de aprendizaje y examen para una asignatura declarada en ATLAS.asignatura
 * (por ahora, Antropología, UNED 66032102). No contiene contenido del manual: usa el banco de
 * autoevaluación, el glosario y los casos de los módulos, y genera preguntas de repaso a partir de ellos.
 * Progreso guardado solo en este navegador (localStorage), con tolerancia a fallos.
 */
const CLAVE = "atlas-uned-v1";
function cargar() {
  try { return Object.assign({ vistos: {}, temas: {}, leitner: {}, historial: [], fechaExamen: "", borradorPEC: "" }, JSON.parse(localStorage.getItem(CLAVE) || "{}")); }
  catch (e) { return { vistos: {}, temas: {}, leitner: {}, historial: [], fechaExamen: "", borradorPEC: "" }; }
}
function salvar(d) { try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) {} }
const barajar = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const norm = s => String(s).normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const fmtNum = x => (Math.round(x * 100) / 100).toLocaleString("es-ES");
const fmtPag = p => (/[-,]/.test(p) ? "pp. " : "p. ") + p;

export function crearEstudio(d) {
  const { A, el, poner, ficha, capitulos, casos, cabecera, abrirCapitulo, getEdicion, setEdicion } = d;
  const AS = A.asignatura, ED7 = A.ediciones?.["7"];
  if (!AS || !ED7) return { disponible: false, abrir() {}, activo: () => false, refrescar() {} };
  const EX = AS.examen;
  let datos = cargar(), vista = null, enCurso = false;

  /* Correspondencia capítulo del atlas (5.ª) → tema de la guía */
  const temaDeCap = new Map();
  for (const [n5, n7] of Object.entries(ED7.equivalencia)) {
    const t = AS.temas.find(t => t.cap7.includes(n7)); if (t) temaDeCap.set(Number(n5), t.n);
  }
  const capsDeTema = t => [...capitulos.keys()].filter(n => temaDeCap.get(n) === t);

  /* ---------- Banco de preguntas ---------- */
  const banco = [];
  const conBarajado = (base, correcta, distractores) => {
    const opts = barajar([correcta, ...barajar(distractores).slice(0, EX.opciones - 1)]);
    return { ...base, o: opts, c: opts.indexOf(correcta) };
  };
  for (const [n, cap] of capitulos) {
    const tema = temaDeCap.get(n);
    cap.test.forEach((p, i) => banco.push({ id: `t${n}-${i}`, tipo: "manual", cap: n, tema, q: p.q, o: p.o, c: p.c, e: p.e }));
    const terminos = cap.glosario.concat(...capsDeTema(tema).filter(m => m !== n).map(m => capitulos.get(m).glosario));
    cap.glosario.forEach((g, i) => {
      const otros = terminos.filter(x => x.t !== g.t);
      if (otros.length < EX.opciones - 1) return;
      const delata = norm(g.d).includes(norm(g.t.split(/[ /(]/)[0]).slice(0, 6));
      const ref = `Glosario del atlas, cap. ${n}: 5.ª ed., ${fmtPag(g.p)}` + (ED7.glosario[`${n}|${g.t}`] ? `; 7.ª ed., p. ${ED7.glosario[`${n}|${g.t}`]}.` : ".");
      banco.push(delata
        ? { id: `g${n}-${i}`, tipo: "glosario", cap: n, tema, q: `¿Qué definición corresponde a «${g.t}»?`, gen: () => conBarajado({}, g.d, otros.map(x => x.d)), e: ref }
        : { id: `g${n}-${i}`, tipo: "glosario", cap: n, tema, q: `¿Qué concepto se define así? «${g.d}»`, gen: () => conBarajado({}, g.t, otros.map(x => x.t)), e: ref });
    });
  }
  const autorValido = q => q && !/recuadro|culturama|síntesis|ejemplo|fotograf|manual|mirada|antropología cotidiana/i.test(q);
  for (const c of casos) {
    const tema = temaDeCap.get(c.cap);
    if (!autorValido(c.estudio?.quien)) continue;
    const lugares = [...new Set(casos.filter(x => temaDeCap.get(x.cap) === tema && x.id !== c.id && x.lugar !== c.lugar).map(x => x.lugar))];
    if (lugares.length < EX.opciones - 1) continue;
    banco.push({ id: `k-${c.id}`, tipo: "caso", cap: c.cap, tema, caso: c.id,
      q: `El estudio «${c.nombre}» (${c.estudio.quien}) se sitúa en…`, gen: () => conBarajado({}, c.lugar, lugares),
      e: `Caso del atlas: ${c.nombre}. Síntesis: ${c.sintesis}` });
  }
  const instanciar = it => it.gen ? { ...it, ...it.gen() } : (() => { // barajar también las opciones del banco propio
    const orden = barajar(it.o.map((_, i) => i)); return { ...it, o: orden.map(i => it.o[i]), c: orden.indexOf(it.c) };
  })();
  const deTema = t => banco.filter(x => x.tema === t);

  function elegirSimulacro() {
    const temas = AS.temas.map(t => t.n);
    while (temas.length < EX.preguntas) temas.push(AS.temas[Math.floor(Math.random() * AS.temas.length)].n);
    const usados = new Set();
    return barajar(temas).sort((a, b) => a - b).map(t => {
      const pool = deTema(t).filter(x => !usados.has(x.id));
      const nuevos = pool.filter(x => x.tipo === "manual" && !datos.vistos[x.id]);
      const manual = pool.filter(x => x.tipo === "manual");
      const fuente = nuevos.length ? nuevos : (Math.random() < 0.5 && manual.length ? manual : pool);
      const it = fuente[Math.floor(Math.random() * fuente.length)]; usados.add(it.id); return instanciar(it);
    });
  }

  /* ---------- Utilidades de interfaz ---------- */
  const volver = () => el("div", { class: "nav-ficha" }, el("button", { class: "boton", type: "button", onclick: () => abrir("panel") }, "Volver a la asignatura"));
  const foco = () => document.getElementById("ficha-titulo")?.focus({ preventScroll: true });
  const etqTema = t => `Tema ${t}. ${AS.temas[t - 1].titulo}`;
  function registrar(it, ok) {
    datos.vistos[it.id] = (datos.vistos[it.id] || 0) + 1;
    const r = datos.temas[it.tema] || (datos.temas[it.tema] = { ok: 0, n: 0 }); r.n++; if (ok) r.ok++;
  }
  const refCap7 = t => "Miller, 7.ª ed.: " + (t.cap7.length > 1 ? "caps. " : "cap. ") + t.cap7.join(", ");
  function pregunta(it, i, nombre) {
    const fs = el("fieldset", { class: "pregunta" },
      el("legend", {}, `${i + 1}. ${it.q}`),
      el("p", { class: "meta-pregunta mono" }, `${etqTema(it.tema)} · atlas, cap. ${it.cap} (7.ª ed., cap. ${ED7.equivalencia[it.cap]})` + (it.tipo !== "manual" ? " · repaso generado" : "")));
    it.o.forEach((op, j) => fs.append(el("label", { class: "opcion" }, el("input", { type: "radio", name: nombre, value: j }), op)));
    fs.append(el("p", { class: "explicacion", hidden: true }, it.e));
    return fs;
  }
  function corregir(fs, it) {
    const sel = fs.querySelector("input:checked");
    fs.querySelectorAll("input").forEach(inp => {
      const lab = inp.closest(".opcion"); lab.classList.remove("correcta", "incorrecta");
      if (Number(inp.value) === it.c) lab.classList.add("correcta"); else if (inp === sel) lab.classList.add("incorrecta");
      inp.disabled = true;
    });
    fs.querySelector(".explicacion").hidden = false;
    return sel ? (Number(sel.value) === it.c ? 1 : -1) : 0;
  }

  /* ---------- Vistas ---------- */
  function panel() {
    const ed = getEdicion();
    const prog = t => { const r = datos.temas[t.n]; return r && r.n ? `${r.ok}/${r.n} aciertos en práctica` : "sin práctica todavía"; };
    const hist = datos.historial.slice(-5).reverse();
    poner(ficha,
      cabecera(`${AS.universidad} · ${AS.codigo} · curso ${AS.curso}`, AS.nombre, AS.titulaciones),
      el("div", { class: "cifras" },
        el("div", {}, el("strong", {}, String(AS.temas.length)), "temas"),
        el("div", {}, el("strong", {}, String(EX.preguntas)), "preguntas"),
        el("div", {}, el("strong", {}, `${EX.minutos}′`), "de examen"),
        el("div", {}, el("strong", {}, String(banco.length)), "ítems de práctica")),
      el("p", { class: "nota-ed" }, `Datos de la guía ${AS.curso}, consultada el ${AS.consultada}. Compruébelos en la `, el("a", { href: AS.url, target: "_blank", rel: "noopener" }, "guía vigente"), " antes de cada convocatoria."),
      ed !== "7" ? el("div", { class: "aviso-ed" }, el("p", {}, "La asignatura usa la 7.ª edición del manual. El atlas está mostrando las páginas de la 5.ª."),
        el("button", { class: "boton", type: "button", onclick: () => { setEdicion("7"); } }, "Usar referencias de la 7.ª ed.")) : null,
      el("section", { class: "seccion" }, el("h3", {}, "Herramientas"),
        el("div", { class: "herramientas" },
          el("button", { class: "boton primario", type: "button", onclick: () => abrir("simulacro") }, "Simulacro de examen"),
          el("button", { class: "boton", type: "button", onclick: () => abrir("practica") }, "Práctica por tema"),
          el("button", { class: "boton", type: "button", onclick: () => abrir("tarjetas") }, "Tarjetas de conceptos"),
          el("button", { class: "boton", type: "button", onclick: () => abrir("plan") }, "Plan de estudio"),
          el("button", { class: "boton", type: "button", onclick: () => abrir("pec") }, "PEC"))),
      el("section", { class: "seccion" }, el("h3", {}, "Temas de la guía y capítulos del atlas"),
        el("ol", { class: "temas-uned" }, AS.temas.map(t => el("li", {},
          el("strong", {}, `${t.n}. ${t.titulo}`),
          el("span", { class: "mono sub" }, `${refCap7(t)} · ${prog(t)}`),
          el("div", { class: "caps-tema" },
            capsDeTema(t.n).map(n => el("button", { class: "boton chico", type: "button", onclick: () => abrirCapitulo(n, { volar: true }), title: capitulos.get(n).titulo }, `Atlas, cap. ${n}`)),
            el("button", { class: "boton chico", type: "button", onclick: () => abrir("practica", t.n) }, "Practicar")))))),
      el("section", { class: "seccion" }, el("h3", {}, "Sistema de evaluación"),
        el("p", { class: "texto-sm" }, EX.texto),
        el("div", { class: "estrategia" },
          el("p", {}, el("strong", {}, "¿Responder sin saber? "), "Con cuatro opciones, +1 y −0,5, el valor esperado de contestar al azar es negativo:"),
          el("ul", {},
            el("li", {}, "4 opciones posibles: ¼ · 1 + ¾ · (−0,5) = −0,125 puntos."),
            el("li", {}, "Si descarta una (quedan 3): ⅓ · 1 + ⅔ · (−0,5) = 0 (indiferente)."),
            el("li", {}, "Si descarta dos (quedan 2): ½ · 1 + ½ · (−0,5) = +0,25.")),
          el("p", {}, "Regla práctica: deje en blanco salvo que pueda descartar al menos dos opciones. Para aprobar con 10 preguntas hacen falta, por ejemplo, 5 aciertos sin errores, 6 aciertos con hasta 2 errores o 7 aciertos con hasta 3 errores.")),
        el("p", { class: "texto-sm" }, AS.orientacion)),
      el("section", { class: "seccion" }, el("h3", {}, "Bibliografía"),
        el("p", { class: "texto-sm" }, AS.manual), el("p", { class: "critica" }, AS.avisoBibliografia)),
      hist.length ? el("section", { class: "seccion" }, el("h3", {}, "Últimos simulacros"),
        el("ul", { class: "historial mono" }, hist.map(h => el("li", {}, `${h.fecha} · ${fmtNum(h.nota)} puntos (${h.ok} A / ${h.err} E / ${h.bl} B)`)))) : null,
      el("p", { class: "nota-ed" }, "Preguntas de elaboración propia, no procedentes de exámenes de la UNED. El progreso se guarda solo en este navegador. ",
        el("button", { class: "enlace", type: "button", onclick: () => { if (confirmarBorrado()) { datos = cargar(); panel(); } } }, "Borrar mi progreso")));
    foco();
  }
  let pendienteBorrar = false;
  function confirmarBorrado() {
    if (!pendienteBorrar) { pendienteBorrar = true; d.anunciar?.("Pulse de nuevo «Borrar mi progreso» para confirmar."); setTimeout(() => { pendienteBorrar = false; }, 5000); return false; }
    pendienteBorrar = false; try { localStorage.removeItem(CLAVE); } catch (e) {} d.anunciar?.("Progreso borrado."); return true;
  }

  function simulacro() {
    enCurso = true;
    const items = elegirSimulacro();
    const form = el("form", { class: "test" });
    const reloj = el("span", { class: "mono" }), barra = el("div", { class: "reloj", role: "timer", "aria-label": "Tiempo restante" }, "Tiempo restante ", reloj);
    items.forEach((it, i) => {
      const fs = pregunta(it, i, `s${i}`);
      fs.insertBefore(el("button", { class: "enlace", type: "button", onclick: () => fs.querySelectorAll("input").forEach(x => { x.checked = false; }) }, "Dejar en blanco"), fs.querySelector(".explicacion"));
      form.append(fs);
    });
    const resultado = el("div", { class: "resultado", "aria-live": "polite" });
    form.append(el("div", { class: "nav-ficha" }, el("button", { class: "boton primario", type: "submit" }, "Entregar")), resultado);
    let fin = Date.now() + EX.minutos * 60000, aviso10 = false, entregado = false;
    const tic = () => {
      if (!document.body.contains(form)) { clearInterval(t); enCurso = false; return; }
      const r = Math.max(0, fin - Date.now()), m = Math.floor(r / 60000), s = Math.floor(r / 1000) % 60;
      reloj.textContent = `${m}:${String(s).padStart(2, "0")}`;
      if (!aviso10 && r <= 600000) { aviso10 = true; d.anunciar?.("Quedan 10 minutos."); }
      if (r === 0) entregar();
    };
    const t = setInterval(tic, 1000);
    function entregar() {
      if (entregado) return; entregado = true; clearInterval(t); enCurso = false;
      let ok = 0, err = 0, bl = 0;
      [...form.querySelectorAll("fieldset")].forEach((fs, i) => {
        const r = corregir(fs, items[i]); if (r === 1) ok++; else if (r === -1) err++; else bl++;
        if (r !== 0) registrar(items[i], r === 1);
        fs.querySelector(".enlace")?.remove();
      });
      const nota = ok * EX.acierto + err * EX.error;
      datos.historial.push({ fecha: new Date().toLocaleDateString("es-ES"), nota, ok, err, bl }); datos.historial = datos.historial.slice(-30); salvar(datos);
      form.querySelector("button[type=submit]").disabled = true; barra.hidden = true;
      poner(resultado,
        el("p", {}, `${ok} aciertos, ${err} errores y ${bl} en blanco: ${fmtNum(nota)} puntos. `, nota >= EX.aprobado ? "Aprobado." : `Por debajo de ${EX.aprobado}.`),
        el("p", { class: "texto-sm" }, err ? `Los errores le han restado ${fmtNum(-err * EX.error)} puntos.` : "Sin penalización por errores."),
        el("div", { class: "nav-ficha" }, el("button", { class: "boton primario", type: "button", onclick: () => abrir("simulacro") }, "Nuevo simulacro"), el("button", { class: "boton", type: "button", onclick: () => abrir("panel") }, "Volver a la asignatura")));
      resultado.scrollIntoView({ block: "nearest" });
    }
    form.addEventListener("submit", ev => { ev.preventDefault(); entregar(); });
    poner(ficha, cabecera("Simulacro de examen", `${EX.preguntas} preguntas · ${EX.minutos} minutos`, "Una pregunta de cada tema y una más al azar. +1 por acierto, −0,5 por error, 0 en blanco. Sin material. Las páginas citadas en las explicaciones de las preguntas de autoevaluación remiten a la 5.ª ed."),
      barra, form, volver());
    tic(); foco();
  }

  function practica(tema) {
    tema = tema || 1;
    const sel = el("select", { id: "sel-tema", "aria-label": "Tema" }, AS.temas.map(t => el("option", { value: t.n }, etqTema(t.n))));
    sel.value = String(tema); sel.addEventListener("change", () => abrir("practica", Number(sel.value)));
    const items = barajar(deTema(tema)).slice(0, 10).map(instanciar);
    const marcador = el("p", { class: "resultado", "aria-live": "polite" });
    let ok = 0, hechas = 0;
    const lista = el("div", { class: "test" });
    items.forEach((it, i) => {
      const fs = pregunta(it, i, `p${i}`);
      fs.addEventListener("change", () => {
        const r = corregir(fs, it); hechas++; if (r === 1) ok++;
        registrar(it, r === 1); salvar(datos);
        marcador.textContent = `${ok} de ${hechas} correctas` + (hechas === items.length ? `. Neto con la regla del examen: ${fmtNum(ok - (hechas - ok) * 0.5)} sobre ${items.length}.` : "");
      });
      lista.append(fs);
    });
    poner(ficha, cabecera("Práctica por tema", etqTema(tema), `${refCap7(AS.temas[tema - 1])}. Corrección inmediata; ${deTema(tema).length} ítems en el banco del tema.`),
      el("label", { class: "campo" }, "Tema ", sel), lista, marcador,
      el("div", { class: "nav-ficha" }, el("button", { class: "boton primario", type: "button", onclick: () => abrir("practica", tema) }, "Otra tanda"), el("button", { class: "boton", type: "button", onclick: () => abrir("panel") }, "Volver a la asignatura")));
    foco();
  }

  function tarjetas(tema) {
    tema = tema || 0;
    const sel = el("select", { "aria-label": "Tema" }, el("option", { value: 0 }, "Todos los temas"), AS.temas.map(t => el("option", { value: t.n }, etqTema(t.n))));
    sel.value = String(tema); sel.addEventListener("change", () => abrir("tarjetas", Number(sel.value)));
    const mazo = [];
    for (const [n, cap] of capitulos) if (!tema || temaDeCap.get(n) === tema) cap.glosario.forEach(g => mazo.push({ k: `${n}|${g.t}`, n, g }));
    const caja = x => datos.leitner[x.k] || 1;
    const cuenta = [1, 2, 3, 4, 5].map(b => mazo.filter(x => caja(x) === b).length);
    const min = Math.min(...mazo.map(caja));
    const candidatas = mazo.filter(x => caja(x) === min), x = candidatas[Math.floor(Math.random() * candidatas.length)];
    const ed = getEdicion(), p7 = ED7.glosario[x.k];
    const pag = ed === "7" ? (p7 ? `7.ª ed., p. ${p7}` : "7.ª ed., página no localizada") : `5.ª ed., ${fmtPag(x.g.p)}`;
    const reverso = el("div", { class: "reverso", hidden: true }, el("p", {}, x.g.d), el("p", { class: "mono sub" }, `Atlas, cap. ${x.n} · ${pag}`),
      el("div", { class: "nav-ficha" },
        el("button", { class: "boton", type: "button", onclick: () => { datos.leitner[x.k] = 1; salvar(datos); abrir("tarjetas", tema); } }, "No la sabía"),
        el("button", { class: "boton primario", type: "button", onclick: () => { datos.leitner[x.k] = Math.min(5, caja(x) + 1); salvar(datos); abrir("tarjetas", tema); } }, "La sabía")));
    const mostrar = el("button", { class: "boton primario", type: "button", onclick: () => { reverso.hidden = false; mostrar.hidden = true; reverso.querySelector(".boton.primario").focus(); } }, "Mostrar definición");
    poner(ficha, cabecera("Tarjetas de conceptos", "Repaso espaciado", "Sistema de cajas de Leitner: una tarjeta acertada sube de caja; una fallada vuelve a la primera. Se repasan antes las de las cajas bajas."),
      el("label", { class: "campo" }, "Mazo ", sel),
      el("div", { class: "cajas", "aria-label": "Tarjetas por caja" }, cuenta.map((c, i) => el("span", {}, el("strong", { class: "mono" }, String(c)), `caja ${i + 1}`))),
      el("div", { class: "tarjeta" }, el("p", { class: "etiqueta" }, `Caja ${caja(x)} · ${etqTema(temaDeCap.get(x.n))}`), el("p", { class: "termino" }, x.g.t), mostrar, reverso),
      volver());
    foco();
  }

  function plan() {
    const pags = t => t.cap7.reduce((s, n) => { const [a, b] = ED7.capitulos[n].paginas.split("-").map(Number); return s + b - a + 1; }, 0);
    const total = AS.temas.reduce((s, t) => s + pags(t), 0);
    const entrada = el("input", { type: "date", id: "fecha-examen", value: datos.fechaExamen || null });
    const salida = el("div");
    const pintar = () => {
      const f = entrada.value ? new Date(entrada.value + "T00:00:00") : null;
      const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
      const dias = f ? Math.round((f - hoy) / 86400000) : null;
      const semanas = dias != null && dias > 0 ? Math.max(1, Math.floor((dias - 7) / 7)) : null; // reserva la última semana para repaso
      poner(salida,
        dias != null && dias <= 0 ? el("p", { class: "critica" }, "La fecha indicada ya ha pasado.") : null,
        semanas ? el("p", { class: "texto-sm" }, `Faltan ${dias} días. Propuesta: ${semanas} ${semanas === 1 ? "semana" : "semanas"} de lectura (unas ${Math.ceil(total / semanas)} páginas semanales) y la última semana para simulacros y repaso de tarjetas.`) : el("p", { class: "texto-sm" }, "Indique la fecha de su examen para repartir la lectura en semanas. Consulte el calendario de pruebas presenciales de la UNED: la fecha no está en la guía."),
        el("table", { class: "tabla-plan" },
          el("caption", { class: "sr" }, "Carga de lectura por tema"),
          el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Tema"), el("th", { scope: "col" }, "Miller 7.ª"), el("th", { scope: "col" }, "Páginas"), semanas ? el("th", { scope: "col" }, "Semanas") : null)),
          el("tbody", {}, AS.temas.map(t => el("tr", {},
            el("td", {}, `${t.n}. ${t.titulo}`), el("td", { class: "mono" }, t.cap7.join(", ")), el("td", { class: "mono" }, String(pags(t))),
            semanas ? el("td", { class: "mono" }, fmtNum(semanas * pags(t) / total)) : null)))),
        el("ul", { class: "texto-sm" },
          el("li", {}, "Por tema: leer el capítulo, recorrer sus casos en el globo, hacer la práctica del tema y pasar sus tarjetas."),
          el("li", {}, "PEC (voluntaria): entrega en línea hacia el 8-10 de enero, según la guía (fecha aproximada; confírmela en el curso virtual)."),
          el("li", {}, "Última semana: dos o tres simulacros completos y repaso de las tarjetas de las cajas 1 y 2.")));
    };
    entrada.addEventListener("change", () => { datos.fechaExamen = entrada.value; salvar(datos); pintar(); });
    poner(ficha, cabecera("Plan de estudio", "Reparto de la lectura", `Páginas de la 7.ª ed. por tema (${total} en total), según los capítulos que asigna la guía.`),
      el("label", { class: "campo", for: "fecha-examen" }, "Fecha de mi examen "), entrada, salida, volver());
    pintar(); foco();
  }

  function pec() {
    const P = AS.pec;
    const area = el("textarea", { id: "pec-borrador", rows: 10, "aria-describedby": "pec-cuenta" });
    area.value = datos.borradorPEC || "";
    const cuenta = el("p", { id: "pec-cuenta", class: "mono sub" });
    const contar = () => {
      const n = (area.value.trim().match(/\S+/g) || []).length;
      cuenta.textContent = `${n} palabras` + (n < P.palabrasMin ? ` · faltan ${P.palabrasMin - n} para el mínimo` : n > P.palabrasMax ? ` · sobran ${n - P.palabrasMax}` : " · dentro del intervalo");
    };
    let t; area.addEventListener("input", () => { contar(); clearTimeout(t); t = setTimeout(() => { datos.borradorPEC = area.value; salvar(datos); }, 600); });
    poner(ficha, cabecera("Prueba de evaluación continua", "PEC", `Voluntaria · ${P.palabrasMin}-${P.palabrasMax} palabras · hasta ${P.valorMax} punto`),
      el("p", { class: "texto-sm" }, P.texto),
      el("section", { class: "seccion" }, el("h3", {}, "Esquema orientativo"),
        el("ol", { class: "preguntas" },
          el("li", {}, "Pregunta o problema: delimite qué va a analizar del tema propuesto (unas 150 palabras)."),
          el("li", {}, "Marco conceptual: los conceptos del manual que necesita, definidos con sus palabras y con la página de Miller (7.ª ed.)."),
          el("li", {}, "Caso o casos etnográficos: uno o dos, situados (pueblo, lugar, autor, año). Los casos del atlas sirven de punto de partida; cite el manual o el estudio original, no el atlas."),
          el("li", {}, "Análisis: relacione caso y conceptos; contemple una lectura alternativa o una crítica."),
          el("li", {}, "Conclusión: responda a la pregunta inicial y señale los límites del análisis."),
          el("li", {}, "Referencias en un estilo coherente (por ejemplo, APA 7), con páginas en las citas literales."))),
      el("section", { class: "seccion" }, el("h3", {}, "Antes de entregar"),
        el("ul", { class: "texto-sm" },
          el("li", {}, "¿Responde al enunciado publicado en el foro, y no a otro parecido?"),
          el("li", {}, "¿Evita el etnocentrismo y presenta las prácticas en su contexto (relativismo cultural)?"),
          el("li", {}, "¿Distingue entre lo que dice el manual y su interpretación?"),
          el("li", {}, "¿Todas las ideas ajenas llevan referencia? ¿Respeta la extensión?"))),
      el("section", { class: "seccion" }, el("h3", {}, el("label", { for: "pec-borrador" }, "Borrador y contador de palabras")),
        area, cuenta, el("p", { class: "nota-ed" }, "El borrador se guarda solo en este navegador. Conserve una copia propia.")),
      volver());
    contar(); foco();
  }

  const vistas = { panel, simulacro, practica, tarjetas, plan, pec };
  let arg = null;
  function abrir(v = "panel", a = null) { vista = v; arg = a; datos = cargar(); d.alAbrir?.(); vistas[v](a); }
  return {
    disponible: true, abrir,
    activo: () => vista != null && d.vistaActual() === "estudio",
    refrescar: () => { if (!enCurso && vista !== "practica") vistas[vista](arg); },
    cerrar: () => { vista = null; }
  };
}
