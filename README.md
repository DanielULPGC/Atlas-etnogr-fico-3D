# Atlas etnográfico (v1.6, manual completo + línea temporal + 7.ª ed. + herramientas UNED 66032102 + contenidos ampliados)

Recurso web 3D (Three.js 0.160.0) basado en Miller, B. (2011). *Antropología cultural* (5.ª ed.). Pearson Educación.

## Despliegue
Necesita un servidor web: GitHub Pages, Apache/Nginx o, en local, `python3 -m http.server` dentro de esta carpeta.
Three.js y las fuentes se cargan desde CDN (jsDelivr, Google Fonts): hace falta conexión a internet.

## Arquitectura modular
- `js/globo.js`: escena 3D genérica (globo, marcadores, vuelo de cámara). No contiene contenido del manual.
- `js/app.js`: interfaz (índice, ficha, glosario, recorrido, autoevaluación, búsqueda, modo presentación).
- `js/tierra.js`: costas y máscara de tierra (Natural Earth 1:110m, dominio público).
- `modulos/manifiesto.js`: estructura completa del manual (5 partes, 16 capítulos) y registro de módulos.
- `modulos/parte-N.js`: contenido de cada parte (capítulos y casos geolocalizados).

## Añadir una parte
1. Copiar `modulos/parte-1.js` como `modulos/parte-N.js` y sustituir su contenido (mismo esquema, `id: "parte-N"`).
2. Añadir `<script src="modulos/parte-N.js"></script>` en `index.html`, después de `parte-1.js`.
3. El índice, el globo, la búsqueda y la leyenda la incorporan solos. El núcleo no se modifica.

## Criterios de contenido
- Síntesis, definiciones y preguntas de redacción propia; las páginas remiten al manual.
- `actualizacion`: datos posteriores a 2009 con referencia y DOI.
- `aprox: true`: ubicación inferida cuando el manual no precisa el lugar.

Licencia: CC BY-NC 4.0 (contenidos propios). Cartografía: Natural Earth (dominio público).

## Línea temporal y correlación con «Ser humanos» (v1.1)
- `js/cronologia.js`: vista SVG en escala logarítmica para los capítulos declarados en `ATLAS.cronologia`.
- `modulos/correlaciones.js`: edades numéricas de los casos del cap. 2 (manual y datación actual) y enlaces a «Ser humanos» (anclas `#e-<especie>` y `#sNN`). Copia las edades de especie y etapas de «Ser humanos» v0.8: si ese recurso cambia, actualice este fichero.
- Enlace directo: añada `#cronologia` a la dirección del atlas para abrirla.

## Correspondencia con la 7.ª edición (v1.4)
- `modulos/edicion-7.js`: Miller, B. (2016). *Antropología cultural* (7.ª ed.). Pearson Educación. ISBN 978-84-9035-499-5.
- La 5.ª ed. sigue siendo la base; la 7.ª se añade como capa: equivalencia de capítulos (los caps. 10 y 11 de la 5.ª se funden en el 10 de la 7.ª; los caps. 12-16 pasan a 11-15), páginas de cada caso y de cada término del glosario.
- Selector «5.ª ed. / 7.ª ed.» en la cabecera (la elección se recuerda en el navegador).
- Las páginas de la 7.ª se han localizado automáticamente: `autor` (por el apellido del autor del estudio), `tema` (solo por pueblo o lugar: por verificar) o sin localizar. Glosario: lista de términos clave del final de cada capítulo o, en su defecto, primera aparición. Requiere revisión manual.

## Asignatura «Antropología» (UNED, 66032102) (v1.5)
- `modulos/uned-66032102.js`: datos de la guía 2026/2027 (consultada el 2-11-2026): 9 temas y sus capítulos de la 7.ª ed., examen (10 preguntas, 120 min, +1/−0,5/0, aprobado con 5, sin material) y PEC (1.500-2.000 palabras, hasta 1 punto). Datos perecederos.
- `js/estudio.js`: botón «Asignatura» (o `#uned`): panel de temas, simulacro de examen con reloj y la puntuación de la guía, práctica por tema con corrección inmediata, tarjetas de conceptos (cajas de Leitner), plan de estudio según la fecha de examen y guía de la PEC con contador de palabras.
- Banco: 80 preguntas propias de autoevaluación + preguntas de repaso generadas del glosario y de los casos del atlas. No son preguntas de exámenes de la UNED.
- Progreso y borrador de la PEC solo en el navegador (localStorage).

## Contenidos ampliados de los capítulos (v1.6)
- `modulos/desarrollo-1.js` … `desarrollo-5.js`: `ATLAS.desarrollo[n]` para los 16 capítulos del atlas (unas 1.800-2.900 palabras por capítulo; unas 35.700 en total).
- Redacción propia a partir de la 7.ª ed. (2016), la que usa la asignatura de la UNED. Los caps. 10 y 11 del atlas proceden ambos del cap. 10 de la 7.ª; los caps. 12-16 del atlas, de los caps. 11-15.
- Esquema: `enfoque`, `bloques[] → apartados[] {titulo, p7, texto[], casos[], aviso?}`, `claves[]`, `distinciones[]`, `conexiones[]`.
- `aviso`: erratas del manual o de su traducción y datos superados desde 2016 («Lee con cautela»). Las actualizaciones citan su fuente institucional (ONU, OIM, ACNUR, OIT, Pew Research Center, UIP); son perecederas.
- Vista «Contenidos del capítulo» desde cada ficha (botón «Leer los contenidos»), con índice de bloques, enlaces a los casos del globo y navegación entre capítulos. En modo lectura la ficha se ensancha.
- Las páginas de los apartados remiten a la 7.ª ed.; en modo 5.ª ed. se indica además el intervalo del capítulo en la 5.ª.

## Ampliación de los contenidos (v1.7)

- Nueva capa `modulos/ampliacion-1.js` … `ampliacion-16.js` (`ATLAS.ampliacion[n]["bloque|apartado"]`), que añade a cada apartado del desarrollo v1.6 entre dos y cinco párrafos redactados a partir de la 7.ª edición (unas 65.000 palabras en total; entre 4.800 y 8.600 palabras visibles por capítulo).
- Las ampliaciones resumen con palabras propias casos, autores, cifras y recuadros (Culturama, «Piensa como un antropólogo», «La antropología funciona», «Una mirada al entorno»); no reproducen el texto del manual.
- Las erratas del manual y los datos superados se señalan en línea con «(dato actualizado: …)», «(dato corregido: …)» o «(precisión: …)»; las cifras demográficas y estadísticas posteriores a 2016 son perecederas y conviene contrastarlas con la fuente citada antes de usarlas en una evaluación.
- `js/app.js` muestra los párrafos de ampliación tras el texto de cada apartado, sin cambios en la interfaz.
