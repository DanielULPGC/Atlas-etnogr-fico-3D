/*
 * ASIGNATURA · Antropología (UNED, 66032102), módulo complementario.
 * Fuente: guía de la asignatura, curso 2026/2027, consultada el 2 de noviembre de 2026:
 * https://www.uned.es/universidad/inicio/estudios/grados/grado-en-trabajo-social/asignaturas.html?codTitulacion=6603&codAsignatura=66032102&idContenido=1
 * Datos perecederos: compruébense en la guía vigente y en el curso virtual antes de cada convocatoria.
 * temas[].cap7 = capítulos de Miller, 7.ª ed.; el atlas los traduce a sus capítulos (5.ª ed.) con ATLAS.ediciones["7"].equivalencia.
 */
window.ATLAS = window.ATLAS || {};
ATLAS.asignatura = {
  id: "uned-66032102",
  codigo: "66032102",
  nombre: "Antropología",
  universidad: "UNED",
  titulaciones: "Grado en Trabajo Social y Doble Grado en Derecho y Trabajo Social (2.º curso, 1.er semestre, formación básica); Grado en Psicología (4.º curso, optativa)",
  creditos: 6,
  curso: "2026/2027",
  consultada: "2 de noviembre de 2026",
  url: "https://www.uned.es/universidad/inicio/estudios/grados/grado-en-trabajo-social/asignaturas.html?codTitulacion=6603&codAsignatura=66032102&idContenido=1",
  manual: "Miller, B. (2016). Antropología cultural (7.ª ed.). Pearson Educación-UNED. ISBN 978-84-9035-499-5.",
  avisoBibliografia: "La pestaña de bibliografía básica cita también Díaz de Rada, Á., «Cultura, antropología y otras tonterías» (Trotta); la de metodología presenta el manual de Miller como único texto obligatorio. El atlas no cubre la obra de Díaz de Rada: confírmese en el curso virtual si entra en la prueba.",
  temas: [
    { n: 1, titulo: "Introducción a la antropología cultural", cap7: [1, 3] },
    { n: 2, titulo: "Evolución humana", cap7: [2] },
    { n: 3, titulo: "Antropología económica", cap7: [4, 5] },
    { n: 4, titulo: "Antropología del parentesco", cap7: [6, 8] },
    { n: 5, titulo: "Antropología política", cap7: [9, 10] },
    { n: 6, titulo: "Antropología simbólica", cap7: [11, 12, 13] },
    { n: 7, titulo: "Antropología médica", cap7: [7] },
    { n: 8, titulo: "Relaciones interculturales", cap7: [14] },
    { n: 9, titulo: "Antropología del desarrollo", cap7: [15] }
  ],
  examen: {
    preguntas: 10, opciones: 4, minutos: 120, acierto: 1, error: -0.5, blanco: 0, aprobado: 5,
    material: "Ninguno",
    texto: "Prueba presencial tipo test: 10 preguntas con una sola respuesta correcta, 120 minutos y sin material. Cada acierto suma 1 punto; cada respuesta errónea o múltiple resta 0,5; las preguntas en blanco no puntúan. Se aprueba con 5."
  },
  pec: {
    voluntaria: true, palabrasMin: 1500, palabrasMax: 2000, valorMax: 1,
    texto: "Trabajo práctico de 1.500 a 2.000 palabras sobre un tema que el equipo docente propone a mitad de curso en el foro del curso virtual. Se entrega en línea hacia el 8-10 de enero (fechas aproximadas según la guía) y lo califica el profesorado tutor del centro asociado. Suma de 0 a 1 punto solo si el examen está aprobado; se conserva para la convocatoria extraordinaria si se entregó en plazo."
  },
  orientacion: "La guía remite al repositorio de exámenes de convocatorias anteriores para conocer el tipo de pregunta, y a las tutorías del centro asociado y al foro del equipo docente para las dudas."
};
