# Estado vigente · 12 de noviembre de 2026

**Publicado hasta `c4af12d`**, con push compartido y despliegue confirmado por Kevin. HTTPS forzado, Search Console verificado, sitemap correcto con nueve páginas descubiertas y prueba en vivo apta para indexación. Indexación efectiva y rendimiento orgánico aún sin confirmar. Guía actual: [continuidad](continuidad.md).

## Retomar aquí · espacio privado renovado y publicado (30 de diciembre de 2026)

**En línea** desde `8360cef` (código) y con los datos cargados en la base el mismo día: 187 filas nuevas, 6 de contenido y 8 fechas actualizadas, 205 imágenes. No se borró nada y se conservó la única respuesta que alguien había editado.

**Comprobado tras publicar:** GitHub Pages terminó bien y sirve los mismos archivos que el build; las seis páginas revisadas responden y no traen nombres; sin sesión, la base devuelve listas vacías; el ensayo de carga ya no encuentra nada por agregar.
**Sin probar:** entrar en producción con la palabra clave después de la carga, escribir en la base real desde las páginas nuevas y un celular físico.

**Al volver, en este orden**
1. `npm run interno:novedades` (solo lee): deja en `private/interno/<ruta>/NOVEDADES.md` lo que respondieron, comentaron, marcaron o apagaron. Empezar por ahí.
2. Para sumar contenido: editar los datos privados, `npm run respaldo` y `node scripts/interno-agregar.mjs --medios <carpetas>` (muestra el plan); solo con autorización, `--aplicar`. **Nunca** `interno:carga -- --reemplazar`: borra lo que hayan escrito.
3. Pendiente de decisión: voz de la narración (si se hace, aplicar antes `supabase/migrations/20261230000000_audio_privado.sql` y agregar `.mp3` a `tipoDe` en `scripts/interno-nube.mjs`) y latido diario de Supabase.

## Storyboard y Producción del espacio privado (30 de diciembre de 2026) · publicado en `8360cef`

- **Storyboard** (05) y **Producción** (06) pasan a `activa`, con plantilla propia: `storyboard.html/.js` y `produccion.html/.js`. Comparten `fichas.js` (ver, editar en su lugar, comentar, firmar y deshacer) y los planos: lo que cambia en una página se ve en la otra.
- Storyboard: curva de ritmo, un color de la paleta por escena, boceto con referencia, conexiones animadas entre escenas y modo proyección con la duración real (película y teaser vertical). Producción: línea de sol por día, tomas en orden con casilla «Grabado», plan de metraje, lugares, vestuario, equipo y calendario.
- Datos: `doc.storyboard` y `doc.produccion`. En la base, una fila por escena (`escena:<id>`) y por jornada (`jornada:<id>`), ver `filas.js`. El historial va dentro de cada ficha (`hist`, últimos 12).
- **`scripts/interno-agregar.mjs`** suma datos e imágenes a un espacio en uso: muestra el plan y solo escribe con `--aplicar`. No borra, y conserva toda fila que alguien haya editado.
- Orden para publicar, con autorización: commit y push → `npm run respaldo` → `node scripts/interno-agregar.mjs --medios storyboard --aplicar`. Primero el código: sin él, la versión publicada no sabe leer las filas nuevas.
- Validado: `npm run check`, capturas a 390 y 1440 px, editar, deshacer, comentar, mover, marcar y proyectar en `#local`, y fusión de dos ediciones sobre el mismo plano. Sin probar aún contra la base real.
- La base se había pausado aunque el latido respondía bien cada 3 días; se restauró y se respaldó. Propuesta pendiente: latido diario.

### Dos diseños, gota de pintura y respuestas en la web (30 de diciembre, cierre) · publicado en `8360cef`

- **Dos diseños:** Inicio, Brief y Color usan el original (`interno-origen.css`); de Referentes en adelante, el de la paleta elegida (`interno.css`). Lo compartido está en `interno-comun.css`. `data-tema` en `<body>`.
- **Gota de pintura** (`pintura.js`): al cruzar de un diseño al otro, un shader WebGL2 cubre la página que se va y revela la que llega. Completa la primera vez y corta después; con movimiento reducido no aparece; sin WebGL usa un círculo. Una clase en `<head>` evita el destello.
- **Carga (30 de diciembre, ajuste tras revisión de Kevin):** la gota ya no espera a la base (antes la página quedaba en azul hasta terminar de leer y firmar imágenes); dura cerca de 0,8 s la primera vez y 0,5 s después, y trae por adelantado la página que sigue. Cada sección muestra su forma armándose (`%%CARGA%%` en `build.mjs`, `[data-carga]`, `.carga` en `interno-comun.css`). Si el navegador ya abrió el espacio, `cargarNube()` pinta la copia local al instante y `sincronizar()` valida la sesión y fusiona por detrás. Las direcciones firmadas y el original se guardan en `interno.nube.medios.*` e `interno.nube.original.*`; «Salir» los borra. Para probar carga hay que simular latencia: en `#local` todo es instantáneo.
- **Comentarios de Paula (30 de diciembre):** había mucha información y la nota de voz de Kevin explicaba mejor. Concepto abre ahora con «La película, contada fácil» (una frase por escena, cómo se pasa a la siguiente y los dos videos que salen); los capítulos quedan plegados en «La historia escrita» y «Cómo se graba» llega cerrado. La frase es `escena.idea` del storyboard, así que hay un solo texto; `escena.resumen` {plano, luego} y `concepto.entregas` son datos privados. La salida de la pintura usa `suave` en `derramar()`: arranca despacio y se disuelve.
- **Paleta de Ilustración (`paleta.js`):** paleta de pintor en SVG con relieve de óleo (filtro quieto). Al tocar un color, su tinte llena el panel y se ve para qué sirve, qué piezas lo usan (llevan a la pieza), en qué escenas lo llevan puesto (sale de `produccion.vestuario`) y un espacio para subir obras con ese color. Textos e imágenes en `storyboard.colores` (privado).
- **Contador en la portada de Inicio:** `pintarFaltan` en `inicio.js`: días, horas y minutos en vivo, hora de Colombia, hasta la hora de la ceremonia si ya la respondieron o hasta que empiece ese día. «Cuánto falta» cuenta días de calendario, por eso puede marcar uno más.
- **Miniatura al compartir (autorizada por Kevin):** `vista` en `interno.json` genera las etiquetas `og:`. La imagen es pública por necesidad (WhatsApp no entra con la palabra) y vive en el bucket público `vistas` de Supabase, no en el repositorio; se sube o se quita con `scripts/interno-miniatura.mjs`. El resto del espacio sigue privado y con noindex.
- **Orden de revisión:** primero Paula; con su visto bueno, Kevin comparte el espacio con la pareja.
- **Navegación:** secciones siempre abajo (en celular se deslizan y «Todas» abre el listado). Novedades y persona, arriba.
- **Burbuja de chat** (`charla.js`): preguntas abiertas (`doc.preguntas.lista`, fila `pregunta:<id>`) que se responden ahí mismo con opciones, texto, hora o imágenes, y «Novedades» con todo lo que cada persona hizo (`novedades.js`, módulo puro).
- **Listo y apagar** en las fichas (`estado: true`): lo apagado no se borra, deja de contar en duración, proyección y producción; en el tablero pasa al «Cajón».
- **Producción** se rehízo: resumen en tarjetas, siete vistas y modo rodaje plano por plano. **Ilustración** ya tiene página: etapas y versiones por pieza. **Concepto** tiene modo cuento a pantalla completa; ya no usa la voz del navegador y suena una narración si el capítulo tiene `voz`.
- **Para retomar con lo que escribieron:** `npm run interno:novedades` (solo lee) deja `private/interno/<ruta>/NOVEDADES.md`.
- **Audio:** `supabase/migrations/20261230000000_audio_privado.sql` permite mp3 en el bucket. No está aplicada; solo hace falta si se usa narración.
- **Publicar:** mismo orden de arriba, con `--medios storyboard,tablero,referentes`.
- **Ajuste de diseño (30 de diciembre, último):** las pestañas de carpeta quedan solo en Referentes. Storyboard usa un rollo de escenas con imágenes, un pulso con cabezal y una mesa que se tiñe con el color de la escena (`banar`). Ilustración usa paleta, carteles por pieza y un caballete con sus etapas. En Producción, los planos van agrupados por escena y la ficha del plano (`verToma`, clases `.to-*`) se rehízo. «Grabado» se marca desde la miniatura (`.mp-ok`) y desde la ficha; en Storyboard, el mismo gesto marca «listo». Probado en `#local` a 390 y 1440 px, y Storyboard con movimiento reducido.
- **Ojo:** `npm start` guarda el generador en memoria. Si cambia `scripts/build.mjs`, reiniciarlo; si no, reconstruye con la versión anterior.
- Validado: `npm run check`; 390 y 1440 px sin desborde; transición en ambos sentidos y con «atrás»; responder, comentar, listo, apagar, grabar y etapas; ida y vuelta de datos y fusión de dos personas. Sin probar: base real, celular físico.

### Rediseño, Referentes y Concepto (30 de diciembre, noche) · publicado en `8360cef`

- **Armazón:** menú con nombres fijo arriba, índice dentro de la página (`indicePagina`), cabecera corta, inicio con «Ahora» y mapa por fases (`fase` en `interno.json`). Los colores salen de la paleta elegida; en Color, la elegida va primero.
- **Referentes** (03, `referentes.js`): tablero por hojas con posición, tamaño y prioridad por pieza; arrastrar, teclado, subir, pegar imagen o link, notas y deshacer. En celular no se arrastra: se ordena con botones. Fila `ref:<id>`.
- **Concepto** (04, `concepto.js`): capítulos con texto largo, trazo SVG animado (solo geometría validada), canción y lectura con la voz del navegador. Fila `capitulo:<id>`.
- **Storyboard:** se reescribió como mesa de montaje, una escena a la vez. Cada plano acepta una imagen propia (`propia`). Reemplaza la descripción anterior de esta sección.
- **Música** (`musica.js`): reproductor de YouTube en iframe, controlado por `postMessage` para no ejecutar código de terceros donde vive la sesión. Enlace entre canciones probado en Chrome real.
- **Publicar:** el mismo orden de arriba, con `--medios storyboard,tablero,referentes`.
- Validado: `npm run check`; 390 y 1440 px sin desborde de página; arrastrar, agrandar, deshacer, pegar, nota y cambio de imagen en `#local`. Sin probar contra la base real ni en un celular físico.

## Antecedente · espacios privados de proyecto (11 de diciembre de 2026)

**Entrada con palabra clave, publicada** en `4032e82` (11/12): link limpio `kevingarzon.com/<ruta>/` + palabra clave. Comprobado en producción: sin sesión solo se ve la entrada («Este espacio es privado», campo «Palabra clave» y Entrar); una palabra equivocada no entra; el alias en minúsculas redirige; `noindex` y fuera del sitemap y de robots.txt. La prueba con la palabra correcta en producción la hace Kevin. Pruebas contra la base real con una palabra temporal (luego reemplazada por la de Kevin): todas bien, incluido el bloqueo. Advisors de Security y Performance en cero. La primera publicación (`b955693`, con la clave en el link) quedó reemplazada: los links con `#k=` ya no abren.

**Estado por sección** (ruta y secciones en `apps/portfolio/content/interno.json`):
- 00 Inicio · activa: fotos, «Cómo vamos» (total 13 %), lo que viene y fechas clave.
- 01 Brief · activa, 90 %: faltan datos que debe completar la pareja (hora, dónde se conocieron, tono y vestuario).
- 02 Color · activa, 60 %: cinco paletas editables con ♡; falta que la pareja marque sus ♡ y que Paula o Kevin marquen la elegida (pasa a 100 %).
- 03 a 12 (Referentes, Concepto, Storyboard, Producción, Grabación, Ilustración, Fotos y video, Save the Date, Invitación, Entregables) · expectativa: página breve con fecha **propuesta** (sin confirmar) y «Qué necesitamos», editables por el equipo; cuentan 0 %.

**Cómo entrar**
- Producción: `https://kevingarzon.com/<ruta>/` y la palabra clave, que está solo en `private/interno/<ruta>/nube.json` (campo `palabra`). Abrir el archivo para copiarla; no pegarla en chats, documentos ni capturas. A la pareja: el link en un mensaje y la palabra en otro.
- La sesión se recuerda 90 días en ese navegador. «Salir», en el menú de ¿Quién eres?, la cierra y borra los datos guardados en ese navegador.
- **Bloqueo:** 10 palabras equivocadas en 15 minutos bloquean la entrada **para todos** durante 15 minutos; mientras tanto, ni la palabra correcta entra («Demasiados intentos, esperen unos minutos»). Se libera solo. Si urge, `npm run interno:rotar-clave` borra los intentos, pero también cierra todas las sesiones.
- Local con los datos reales: `npm start` y abrir `http://127.0.0.1:8766/<ruta>/` con la misma palabra. Con `#local` se abre una copia de prueba que vive solo en el navegador (desde `private/interno/<ruta>/datos-local.json`). Para el celular en la misma red: `npm start -- --red`.

**Llaves y palabra** (nunca mostrarlas: nombrar las llaves por archivo y últimos 4 caracteres; la palabra, solo por archivo)
- Publicable: en `interno.json`; es pública por diseño.
- Secreta: solo en `.env` como `SUPABASE_SECRET_KEY` (ignorado por Git). Se usa en carga, respaldo, palabra y pruebas. Rotada el 11/12.
- Palabra clave: solo en `nube.json`. La fija o cambia Kevin con `npm run interno:rotar-clave` en su terminal (la pide dos veces sin mostrarla y exige 8 letras). Se compara normalizada: minúsculas, sin tildes, sin espacios, guiones ni puntos. En la base queda solo un hash lento con sal. Cambiarla cierra todas las sesiones. Rotar la secreta: panel de Supabase → Settings → API Keys (crear una nueva, pegarla en `.env`, borrar la vieja).

**Activar una sección**
1. Hoy tienen página completa Brief, Color, Referentes, Concepto, Storyboard y Producción. Para otra, primero construir su página (`apps/portfolio/src/interno/<slug>.html` y `.js`, como Color) y su parte del documento.
2. Cambiar su `estado` a `activa` en `interno.json` (`oculta` la saca del sitio).
3. **Con la pareja ya usando el espacio, no correr `npm run interno:carga -- --reemplazar`: borra lo que hayan escrito.** Los datos nuevos de una sección se agregan sin tocar los existentes (hacer antes `npm run respaldo`).
4. `npm run check`, `npm run build`, capturas, `npm run interno:seguridad` y publicar solo con autorización de Kevin.

**Si Supabase se pausa**
- Panel → proyecto → **Restore project**. Hay 1 año para hacerlo (fuente en `supabase/README.md`).
- Mientras tanto, cada persona sigue trabajando en su navegador y todo se sincroniza al volver.
- El latido (`.github/workflows/supabase-latido.yml`) corre cada 3 días; el próximo es el 13/12. Si GitHub lo desactiva por 60 días sin actividad: Actions → «Latido de Supabase» → **Enable workflow**.

**Respaldo:** `npm run respaldo` → `private/respaldos/<ruta>-<fecha>/` (`filas.json`, `documento.json`, `archivos/`). Hacerlo de vez en cuando y siempre antes de cambiar el esquema o cargar datos.

**Pendientes en orden**
1. Kevin entra en producción con su palabra, en celular y computador. Comprueba que se recuerda al recargar y al cambiar de página, y que «Salir» la olvida; luego confirma las fechas propuestas. Es lo único del acceso que no probó Claude, porque no conoce la palabra.
2. Kevin envía a la pareja el link y, en otro mensaje, la palabra (el borrador está en la carpeta del proyecto, fuera del repo).
3. La pareja completa los datos que faltan en el Brief y marca sus ♡ en Color.
4. Paula o Kevin marcan la paleta elegida: Color llega a 100 %.
5. Construir la siguiente sección (Referentes) cuando toque.
6. `npm run respaldo` periódico y revisar en Actions que el latido del 13/12 salga en verde.
7. Siguen vigentes los pendientes del portafolio público (README).

## Cierre documental de la sesión

README convertido en punto de inicio permanente; continuidad consolidada desde la base v2 hasta SEO orgánico; instrucciones de publicación actualizadas y documentos antiguos señalados como históricos. Sin cambios funcionales ni publicación de esta documentación por el agente. No se guardan credenciales ni tokens de verificación. Validación de este cierre documental: enlaces relativos correctos, `git diff --check`, `npm run check` (nueve páginas y SEO) y `npm run build` correctos. No fue necesaria una nueva revisión visual: no se alteró la interfaz.

---

## Bitácora histórica (no representa por sí sola el estado actual)

Las notas “sin publicar”, “noindex”, switches y pendientes HTTPS siguientes corresponden a sus fechas. Quedan superadas por las entradas posteriores y la continuidad vigente; se conservan para trazabilidad.

# Estado · 29 de octubre de 2026

Implementación local lista para revisión: portada y ocho internas. Ahead incluye ocho capítulos, navegación de progreso, identidad original, exploraciones, aplicaciones, lanzamiento, stand, contenido y tres vistas del ecosistema digital.

Los fondos usan seis fotografías seleccionadas de Fotos_Site, monocromáticas, con velo oscuro, rotación y fundidos. Los interruptores están dentro del hero y contacto y sincronizan el estado de movimiento. Los retratos usan movimiento suave y marco de película negro. El sistema de diseño, arquitectura y procedencia están documentados.

## Validación realizada

- `npm run check`: correcto; nueve páginas, enlaces locales y anclas, recursos, IDs únicos, h1, textos alternativos, noindex, iconos y contenido retirado.
- `npm run build`: correcto.
- Sintaxis Node de `case-study.js` y `backgrounds.js`: correcta.
- Navegador local de escritorio: portada e interna Ahead revisadas visualmente; pestañas Stays y propietario verificadas con mouse y flecha de teclado; ambos switches se sincronizan al apagar y encender.
- Sin errores de consola registrados en las vistas revisadas.

## Límites de la revisión

Las reglas adaptables y de movimiento reducido están implementadas. No se hizo una prueba final en dispositivos móviles físicos ni una auditoría completa de accesibilidad. La validación automática comprueba enlaces locales, no disponibilidad permanente de todos los destinos externos.

Sin publicación, push ni despliegue. Mantener el acceso por 127.0.0.1; los materiales de trabajo privados quedan fuera del directorio servido.

## Ampliación · Figma, evento y ecosistema

Se conectaron en lectura los archivos Figma de Ahead y Colonia. Ahead incorpora un relato de cuatro etapas con imágenes sincronizadas al scroll, cards originales, fotos reales del stand y un video de detalles. Se añadieron el evaluador, Ahead Links y un esquema editorial de Console sin registros personales. Colonia muestra su hero y componentes v2.

Validaciones: check y build correctos; recorrido sticky verificado en navegador al cambiar entre fundamentos y buscador, sin errores de consola registrados. El formulario del evaluador se consultó vacío, sin envío; la consola solo se abrió hasta ingreso. La vista interna se documentó a partir de la captura suministrada, sin copiar sus datos.

## Wedding Art y unidad de las internas

Wedding Art ampliado a siete capítulos: historia, galería, película, dirección visual, invitación, piezas del gran día y equipo. Galería de 19 fotografías optimizadas con ampliación y teclado. Video vertical de 98.8 segundos con portada, controles y carga a demanda. Las ocho internas comparten navegación por capítulos, progreso y movimiento; las más cortas conservan la extensión correspondiente a su material.

Se verificaron apertura de galería, cambio con flecha derecha, cierre con Escape y retorno de foco. La reproducción del Save the Date se comprobó en navegador. Se reinició el servidor local con el compilador actualizado y soporte de rangos HTTP para video. No se publicó ni se modificaron los originales o archivos de Figma. La revisión móvil física sigue pendiente.

## Navegación accesible · 30 de octubre de 2026

Corregidos los dos hallazgos prioritarios del índice compartido:
- Índice oculto con `visibility:hidden` e `inert`, fuera de la navegación por teclado. Permanece visible mientras contiene foco.
- Menú desplegable de Secciones (portada) o Capítulos (internas) hasta 900 px. Lista completa, aria-expanded/aria-controls, Escape con retorno al botón, cierre al salir y foco al título del destino al seleccionar. En escritorio conserva los enlaces directos. Sin JS mantiene una navegación estática con todos los destinos.
- Versión de CSS y v2.js subida a `20261030-8` en las nueve plantillas.
- Se mantiene el criterio de Kevin: comprensión, usabilidad y acceso al trabajo por encima del efecto decorativo.

Validado: `npm run check`, `npm run build`, `git diff --check`, `node --check apps/portfolio/public/v2.js`.
Pendiente: verificación funcional y visual nueva en navegador a 1440/820/390 px y equipos físicos. El servidor QA local no pudo iniciarse: EPERM del entorno; la revisión automática de la solicitud de permiso falló por límite de uso. El navegador de herramientas bloqueó además el protocolo file:. No se eludieron las restricciones. El harness local de revisión está en `private/qa-navigation/` y no se publica. No se hizo commit ni push.

### Revisión visual local completada — 2026-10-30
- Vista local disponible en http://127.0.0.1:8767/ durante la sesión. La limitación anterior de revisión visual quedó resuelta.
- Revisado el bloque «Un buen comienzo» a 390, 820 y 1440 px, sin desbordamiento horizontal. Corregida la colisión entre el asterisco absoluto y las tres columnas: hasta 1050 px, introducción y pasos se apilan.
- Menú de portada y siete capítulos de Wedding comprobados en navegador: despliegue, Escape, selección y cierre. Activación por teclado de Sesión actualiza #galeria y sitúa el foco en t-galeria. Índice oculto con visibility:hidden e inert; no aparece en el árbol accesible.
- Corregido cierre prematuro del menú al perder foco durante pointer-down; el foco del destino se aplica después de la navegación nativa.
- Caché de las nueve plantillas: 20261030-9. npm run check, npm run build y git diff --check correctos.
- Capturas locales en private/qa-navigation/. Revisión en tamaños de navegador, no dispositivos físicos. Sin commit ni push.

### Ajustes UX/UI — 2026-10-30, versión 20261030-10
- «Un buen comienzo»: eliminado el cambio de estado por hover, foco y pérdida de foco. Clic/Enter/Espacio alternan; Escape cierra.
- Viajero: comparaciones en dos grupos por fila en escritorio y uno en tablet/móvil. Imágenes completas, enlaces «Ampliar pantalla» y modal nativo con zoom, Escape y retorno de foco. Enlaces al recurso funcionan sin JS.
- Indicador de foco oscuro (#171717) sobre claro, blanco sobre oscuro y doble anillo para fondos variables. Referencia WCAG 1.4.11: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- Colonia: CTA «Ver versión de prueba» hasta tener el dominio oficial.
- Breakers: «Dirección creativa · Propuesta creativa» en portada y cabecera, y «Propuesta creativa» visible también en la etiqueta del hero móvil.
- Verificación: Viajero a 1440, 820 y 390 px sin desbordamiento horizontal; imágenes de comparación a 308 px en escritorio y 361 px en tablet. Visor probado por teclado, zoom a 834 px, Escape y foco restaurado. Acordeón conserva su estado al cambiar foco y no abre la siguiente opción al tabular.
- Alternativas del abanico en private/qa-navigation/fan-options.html (servidor local 8768, /__fan_options__). No se cambió el formato del abanico público: pendiente elección entre 4:5, 1:1 con recorte o 1:1 con imagen completa.
- Sin commit ni push. Validar y publicar desde VS Code con el bloque entregado.

### Abanicos: opción B aprobada — 2026-10-30
- Kevin eligió tarjetas cuadradas 1:1 con imagen a sangre. Aplicado al componente compartido y a la excepción de Wedding Art, conservando movimiento, anchuras y encuadres existentes.
- Caché actualizada a 20261030-11 en las nueve plantillas.
- Portada revisada a 1440, 820 y 390 px; Wedding Art comprobado en móvil, sin desbordamiento horizontal y con todas sus tarjetas 1:1. Captura en private/qa-navigation/hero-cuadrado.png.
- Se publica junto con los cinco ajustes UX/UI anteriores. Sin commit ni push realizados por el agente.

### Portadas de proyectos — 2026-10-30, versión 20261030-12
- Las tarjetas destacadas se alinean al inicio y dejan de estirar sus filas: 16 px de portada a texto y 8 px entre textos, tanto en Ahead como en Wedding.
- Portada de Wedding reemplazada por DSC_0543.jpg suministrada por Kevin. Derivados JPEG de 1000 y 2000 px de ancho con srcset, sin modificar el original de 3609 × 5414 px. Encuadre al 80% vertical para conservar pareja y anuncio.
- Comprobado a 1440, 820 y 390 px; sin desbordamiento y separaciones iguales. Captura privada: private/qa-navigation/portadas-actualizadas.png.
- npm run check, npm run build y git diff --check correctos. Publicación pendiente junto con ajustes anteriores.

### Correcciones de las 13 capturas móviles — 20261030-13
- Resuelto origen compartido de solapamientos: las imágenes editoriales de av-duo y wedding-wide heredaban height:100% y no dejaban espacio para figcaption. Ahora height:auto, pie de foto en flujo y 32 px entre filas de av-duo.
- Wedding: 24 px entre lámina/créditos y CTA de Behance. Corregidas las parejas de imágenes de Historia.
- Centauro (paletas y lenguaje), Bimbo (campaña), Breakers (identidad/evento), Viajero (proceso) y Colombia Real (canales): pies contenidos en su figura, sin invadir la siguiente imagen.
- Añadidas dimensiones intrínsecas a imágenes de figuras con pie para estabilizar su carga diferida.
- Colonia: rondas con texto oscuro visible, tamaño y espaciado compactos; retirada lámina de biblioteca de componentes. Fragmento conservado en private/qa-navigation/colonia-components-retirado.html; recurso original intacto.
- Validación en navegador a 390 px de los seis proyectos con av-duo; figuras contienen sus pies y no hay overflow horizontal. Revisión visual Bimbo/Colonia a 390, Centauro a 820 y Bimbo a 1440. Pendiente confirmación en iPhone físico por Kevin.
- npm run check, npm run build y git diff --check correctos. Sin commit/push. Captura privada: private/qa-navigation/mobile-captions.png.

### Abanicos navegables — 2026-11-03, versión 20261103-1
- Portada y siete proyectos con `data-fan`: flechas anterior/siguiente, contador con descripción, navegación circular, arrastre horizontal y teclado (flechas, Inicio/Fin). Colonia conserva su composición sin abanico.
- Se conserva la apertura ligada al scroll, la inclinación con mouse y las tarjetas cuadradas. En portada los enlaces siguen abriendo proyectos; arrastrar no activa enlaces. Nombre de la tarjeta central visible.
- Gestos táctiles mantienen scroll vertical y zoom. Corregida la transferencia de captura implícita del puntero entre tarjeta y contenedor. Movimiento reducido y control global siguen permitiendo navegar sin animación.
- Validación: ocho abanicos en Chrome a 390, 820 y 1440 px; controles, teclado, retorno circular, arrastre con mouse, movimiento reducido y sin desbordamiento horizontal ni errores JavaScript. Simulación táctil de Chrome: swipe horizontal, scroll vertical y toque en enlace correctos. No probado en dispositivo físico.
- npm run check, npm run build, revisión de sintaxis y git diff --check correctos. Capturas en private/qa-navigation/fan-navigation-desktop.png y fan-navigation-mobile.png. Cambios locales, sin publicación.

### Controles del abanico más discretos — 2026-11-03, versión 20261103-2
- Flechas de 18 px sin borde ni fondo permanente; mantienen área táctil de 44 × 44 px y foco visible. Controles agrupados en un ancho máximo de 360 px.
- Se muestra solo el nombre/descripción de la tarjeta, sin numeración. Retirada la instrucción visible «Arrastra o usa las flechas».
- Check de nueve páginas, build, sintaxis JavaScript y git diff --check correctos. Sin publicación.

### Asterisco propio e IA en Sobre mí — 2026-11-03, versión 20261103-3
- Asterisco compartido de seis brazos rectos, extremos planos y uniones angulares. Negro sobre claro y blanco sobre oscuro; conserva las interacciones y el respeto por movimiento reducido.
- Sobre mí incorpora el uso de IA en ideación, imagen/video, prototipos y apoyo al desarrollo web, bajo la dirección creativa y estructura de Kevin. Proyectos mencionados según su confirmación: Ahead, La Colombia Real para Mauricio Lizcano, Colonia y Amor a mordiscos. Procedencia registrada en content/profile.json.
- Check y build correctos. Revisión en Chrome a 1440 y 390 px sin desbordamiento; comprobados colores blanco/negro y extremos planos en los símbolos de portada. Capturas privadas identity-ai-1440.png e identity-ai-390.png. Sin publicación.

### Legibilidad base — 2026-11-03, versión 20261103-4
- Tamaños secundarios compartidos de 14 px; ampliados etiquetas, navegación, créditos, pies y controles de galería. Texto de contacto y acordeón a 16 px. Interruptor de movimiento con altura mínima de 44 px.
- Mayor opacidad en textos secundarios y pasos no activos del recorrido de Ahead. Corregido el asterisco del footer (negro sobre fondo blanco). Se mantiene el diseño discreto del abanico.
- Cabeceras adaptables con salto de fila cuando falta espacio. Nueve páginas revisadas en Chrome a 320, 390, 820 y 1440 px sin desbordamiento horizontal ni errores JavaScript.
- Muestreo de contraste por estilos calculados en etiquetas, pies, notas, metadatos y nuevo bloque IA: sin resultados inferiores a 4,5:1 sobre fondos sólidos. El cálculo excluye gradientes/imágenes y no es una auditoría WCAG completa. Referencia: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- Check, build y git diff --check correctos. Captura privada readability-mobile.png. Sin publicación.

### Asterisco del cierre de Ahead — 2026-11-03, versión 20261103-5
- Símbolo animado del epílogo en gris neutro #929292, visible sobre blanco y negro, conservando su animación. Token compartido --asterisk-gray; aplicación limitada al símbolo del cierre.
- Check, build y git diff --check correctos. Sin publicación.

### Auditoría de accesibilidad — 2026-11-03
Portada y ocho casos revisados en escritorio y móvil. [Informe, correcciones y pendientes](auditoria-accesibilidad-2026-11-03.md).

### Colonia publicada y cierre — 10 de noviembre de 2026
- Colonia 722 actualizado a publicado, con enlace oficial a https://www.coloniasuites.com/ y acceso desde el hero del caso.
- Siete capturas reales nuevas (escritorio y móvil) en mockups HTML/CSS; galería de cuatro secciones ampliables. La propuesta v2 queda identificada como archivo del proceso. Procedencia en `content/colonia-case.json`.
- Créditos: trabajo realizado en Opitech para Ahead y Colonia 722; marcas, fotografías y materiales pertenecientes a sus respectivos titulares.
- Colonia sustituye a Viajero Co únicamente en el abanico principal. Viajero permanece en el listado y conserva su interna.
- Retirados los switches de movimiento en portada, proyectos y contacto. Se ignora la preferencia del switch antiguo; se conserva `prefers-reduced-motion`, incluidos cambios de preferencia durante la visita.
- Contacto: «Trabajemos juntos» sustituye «El siguiente proyecto».
- Check, build, sintaxis JS y diff correctos. Mockups revisados en navegador a 1440, 820 y 390 px; sin desbordamiento horizontal en esas vistas. Verificados flecha del abanico y acceso por clic a Colonia. Preferencia de movimiento comprobada con un harness aislado, sin cambiar ajustes del sistema.
- Cambios locales; sin commit, push ni publicación. No se modificó Ahead ni el manifiesto de hosting.

### Galería editorial de proyectos — 11 de noviembre de 2026
- Propuesta local: dos columnas en escritorio/tablet, una en móvil; tarjetas con superficie, borde discreto y contenido agrupado.
- Separación entre columnas de 24–48 px y filas de 40–72 px; padding interior de 24–36 px. Valores centralizados en tokens.
- Portadas con proporción 4:3 y acciones siempre visibles: «Ver proyecto» o «Ver en Behance». Cada tarjeta conserva un único enlace, foco visible y el contenido editorial existente.
- Ahead y Wedding mantienen la primera fila. El resto de casos conserva su orden y enlaces. No se modifica el abanico.
- Verificación de 11 tarjetas, teclado y anchos de 1440, 820 y 390 px, sin desbordamiento horizontal. Check y build correctos.
- Cambios locales, sin publicación. Consolidación general del sistema de componentes aplazada a la siguiente etapa por decisión de Kevin.

### Jerarquía de destacados y márgenes — 11 de noviembre de 2026
- Ahead recupera una columna 1,35 veces más ancha, título mayor y acción coral; Wedding conserva su portada vertical 4:5 en escritorio. En móvil se mantiene una columna con imágenes 4:3.
- Acciones de las tarjetas con apariencia de botón y flecha horizontal: «Ver proyecto →» y «Abrir en Behance →». La tarjeta sigue siendo un único enlace accesible.
- Margen global mediante el token gutter: 24 px como mínimo, 6vw hasta 96 px; ancho de contenido máximo de 1440 px en pantallas grandes.
- Revisados portada y accesos por teclado, con comprobación móvil de Ahead y Colonia. Check/build correctos; cambios locales sin publicación.

### Cuadrícula adaptable y orden final — 11 de noviembre de 2026
- Galería unificada: una columna hasta 760 px; dos de 761 a 1199 px; tres desde 1200 px. Ahead ocupa dos columnas únicamente en la vista de tres, con Wedding a su lado.
- Orden de lectura y teclado: Ahead, Wedding, Centauro/Brand Guidelines, Colonia, La Colombia Real, Bimbo/Amor a Mordiscos, Breakers, Viajero y los tres enlaces de Behance.
- Tipografía uniforme, portadas de altura compartida en escritorio amplio y botones alineados por fila; se mantienen contenedores y márgenes. Ahead se destaca por anchura y CTA, no por un título sobredimensionado.
- Check/build correctos; comprobados 1440, 820 y 390 px sin desbordamiento. Propuesta local, sin publicar.

### Márgenes y revisión previa a publicación — 12 de noviembre de 2026
- Contenido máximo de 1280 px; márgenes de 8vw hasta 128 px y 24 px en móvil. Se conserva la cuadrícula 1/2/3 y Ahead destacado solo en tres columnas.
- Balance de títulos, composición de párrafos y correcciones puntuales de palabras aisladas. Hero móvil sin salto fijo y con tamaño ajustado.
- Pestañas de Ahead adaptables sin dividir palabras; altura mínima de 44 px.
- Nueve páginas en cuatro anchos (320, 390, 820, 1440 px) sin desbordamiento horizontal detectado; comprobados acordeón, índice, pestañas y visores con retorno de foco.
- [Informe y límites de la revisión](revision-prepublicacion-2026-11-12.md). Cambios locales, sin publicar.

### SEO y HTTPS — 12 de noviembre de 2026
- Confirmados noindex en producción y ausencia de redirección HTTP → HTTPS; las variantes HTTPS responden correctamente en la comprobación TLS.
- Retirado noindex en las nueve plantillas. Añadidos canonical, Open Graph, sitemap, robots.txt y Person/WebSite con perfiles públicos existentes; título de portada más específico.
- Check/build/diff correctos. Pendientes externos: Enforce HTTPS en GitHub Pages y verificación/envío a Search Console después del despliegue. [Guía](seo-https.md).
- Cambios locales, sin push ni publicación; no se afirma una posición garantizada ni una mejora medida de velocidad.

### Contenido SEO orgánico — 12 de noviembre de 2026
- Presentación con nombre completo y ubicación; servicios UX/UI, fotografía y video más explícitos; metadatos de cuatro casos afinados.
- Dimensiones de imágenes de las secciones y carga diferida del logo de tarjeta Ahead. Diseño y hero conservados.
- Check/build/diff y revisión móvil correctos. PageSpeed bloqueado por cuota 429, por lo que la medición de Core Web Vitals queda pendiente. Detalles en docs/seo-https.md.
- Ajustes locales sin publicar. Search Console ya verificado por Kevin y sitemap correcto con nueve páginas descubiertas.

### Revisión integral: limpieza, rendimiento, navegación y accesibilidad — 14 de noviembre de 2026
- Retirados recursos y código sin uso: 51 archivos de `public/assets` (~7 MB), Three.js, `hero-3d.js`, `case-study.js`, `scroll-scenes.js`, `libs/ui/motion/hero.js` (redirecciones antiguas trasladadas a `v2.js`, con `#proceso-ahead` → `#entender`), ~50 KB de CSS sin selectores vivos y el bloque de vista previa flotante de `v2.js`. Inventarios JSON depurados para no listar archivos inexistentes. El build ahora borra de `dist/` lo obsoleto.
- Navegación: `content/cases.json` genera «Siguiente», «Anterior» y «Todos los proyectos» en el orden de la galería; pie compartido con «Volver arriba»; página 404 propia.
- Compartir/SEO: imágenes `og` 1200 × 630 para las nueve páginas, `twitter:card`, Person ampliado, referrer menos restrictivo, versiones de caché por hash.
- Rendimiento: abanico de 735 KB → 253 KB, variantes de 800 px para portadas JPG pesadas, portada Wedding de 2,4 MB (1000+2000 px) → 0,9 MB (800+1400 px), fondos diferidos. Carga inicial móvil local 2,06 MB → 1,05 MB.
- Accesibilidad y textos: foco con contraste en fondos claros, alt descriptivos en 32 fotos Wedding, visor modal en Colonia, ajustes de movimiento reducido, video Ahead a 320 px, franja del fondo fotográfico, aviso de PDF, nombres y textos unificados.
- Validación: `npm run check` y `npm run build` correctos. Capturas completas de nueve páginas a 390 y 1440 px con movimiento reducido, comparadas píxel a píxel con la línea base: la poda de CSS/JS no cambió el render. Pruebas funcionales en Chrome sin interfaz: abanico, acordeón, visor de Colonia con retorno de foco, galería Wedding, carga diferida de fondos y ausencia de cargas extra con movimiento reducido. Sin desbordamiento horizontal.
- No validado: Lighthouse/PageSpeed (bloqueado en la sesión), lectores de pantalla, dispositivos físicos. Pendientes: comprimir video Save the Date y PDF de Ahead con herramientas adecuadas; subtítulos.
- Hallazgo descartado: el naranja de Breakers sobre blanco ya estaba corregido (`#a54b00` en `.av-paper`).
- Estado: **publicado.** Commit `3288b0a` enviado a `main` por autorización de Kevin el 14/11; workflow de GitHub Pages n.º 17 terminado en verde. Comprobado en https://kevingarzon.com/: `og:image`, versión de CSS por hash, hero en español, 404 propia, navegación anterior/siguiente y Three.js retirado (404). Reiniciar `npm start` en local porque cambió `scripts/build.mjs`.


### Diagnóstico de aviso de Search Console — 16 de noviembre de 2026
- Aviso recibido por Kevin: «Excluida por una etiqueta noindex» y «Página con redirección».
- Comprobado en producción: las nueve URL del sitemap responden 200 con `index, follow` y canonical propio; `robots.txt` permite todo. Solo `/404.html` lleva `noindex`, y es intencional (no debe indexarse).
- Las redirecciones son las variantes `http://`, `www` y `/index.html` → `https://kevingarzon.com/` (301 o canonical). Es el comportamiento correcto; Google las lista como «Página con redirección» y no deben corregirse.
- Probable origen del noindex: rastreos anteriores a `63bdd3e` (cuando todo el sitio tenía `noindex,nofollow`) y/o la 404. La revisión del 14/11 no reintrodujo noindex ni borró páginas (las internas retiradas `mansion-chilling` y `sweet-or-spicy` son del 29/10).
- Revisado en Search Console (datos actualizados al 12/11): 1 página indexada y 8 sin indexar. Las 7 con noindex son `proyecto-colonia`, `proyecto-breakers-fest`, `proyecto-colombia-real` (https), `http://…/proyecto-wedding-art.html`, `http://…/proyecto-breakers-fest.html`, `http://www…/` y `https://www…/`, todas rastreadas el 6–7/11, antes de retirar el noindex (12/11). Las variantes http/www ahora redirigen a la canónica. Kevin pulsó «Validar corrección» en ambos motivos el 16/11; Search Console muestra los dos como «Iniciada». Google avisará por correo cuando termine (de días a un par de semanas).
- Sin cambios de código. Pendiente: revisar el resultado de la validación; no reenviar solicitudes mientras esté en curso.

### Rediseño de servicios, proceso y cierre Behance; PDF y PageSpeed — 16 de noviembre de 2026
- PageSpeed móvil (producción, `3288b0a`): 97 / 100 / 100 / 100. FCP y LCP 0,9 s, TBT 0 ms, CLS 0,095.
- Servicios con imagen propia y entregables; proceso «Un buen comienzo» en cuatro pestañas accesibles (flechas, Inicio/Fin, foco visible, `prefers-reduced-motion`); cierre Behance sin barrido; textos de Sobre mí. Detalle en `continuidad.md`.
- Medios: PDF de Ahead 9,3 → 5,9 MB con PyMuPDF; video Save the Date conservado (recompresión sin beneficio). Herramientas (ffmpeg-static, PyMuPDF) instaladas solo en la carpeta temporal de la sesión, no en el proyecto.
- Validación: `npm run check` y `npm run build` correctos; `git diff --check` sin errores (excepto el PDF binario). Revisado en Chrome a 1440, 820 y 390 px, sin desbordamiento horizontal; pestañas y «Siguiente paso» probados.
- Estado: **local, sin commit ni publicar.** Pendiente: visto bueno de Kevin a los textos del proceso y de Sobre mí.
- Segunda iteración (16/11): fotos de servicios reemplazadas y recortadas, tarjetas rediseñadas, Opitech en el recorrido y DDB sin Big Track. Check/build correctos; revisado a 1440, 820 y 390 px.

### Versión en inglés, WhatsApp por servicio y recorrido — 16 de noviembre de 2026
- Inglés completo en `/en/` (portada y ocho casos) con selector ES/EN, `hreflang`, `og:locale` y sitemap de 18 URL. Casos traducidos en paralelo y verificados con `scripts/i18n-structure.py` (estructura idéntica en las 9 páginas). Decisiones de traducción para revisión de Kevin: «moño» → «bow» (Wedding, foto 06), «candidatura presidencial» → «presidential campaign», eslóganes de Breakers y Bimbo en español, titular de Colonia traducido («Arrive. Rest. Live Colonia.»).
- Servicios: cada tarjeta abre WhatsApp con un mensaje propio (`whatsappMarca`, `whatsappWeb`, `whatsappFoto` en `site.json` y `site.en.json`) y conserva un enlace secundario al caso o a Instagram.
- Recorrido: «Opitech · Freelance · Findasense · DDB · Fullreto.co · Totto» (de lo más reciente a lo más antiguo).
- `dev.mjs` sirve `/en/` como `en/index.html`. Reiniciar `npm start` (cambió el build).
- Validación: `npm run check` (9 páginas en español y 9 en inglés, hreflang, selector, enlaces y recursos) y `npm run build` correctos. Revisado en Chrome: selector conserva la sección, recursos de `/en/` sin errores, encabezado a 390 px sin desbordes. Nota: con la traducción automática de Chrome activada, `/en/` se ve traducido al español; el HTML servido está en inglés.
- Estado: **local, sin commit ni publicar.**
- Tercera iteración (16/11): preguntas frecuentes bilingües con `FAQPage`, interruptor ES|EN animado. Check/build correctos; revisado a 1440, 390 y 360 px. Reiniciar `npm start` si cambia `scripts/build.mjs` (el servidor guarda el build anterior en memoria).
- Ajuste (16/11): preguntas frecuentes en panel separado y lista plegada tras el botón «Ver preguntas frecuentes»; se neutralizaron bordes heredados de `details` en `site.css`. Check/build correctos; revisado a 1440 y 390 px.
- Color (16/11): rosa coral #ff9aa8 / frambuesa #c2335a con uso sobrio; tonos fijos a variables; imágenes og regeneradas. Check/build correctos; revisado inicio, servicios, panel, Sobre mí, preguntas y contacto a 1440 px.
- Cierre (16/11): imágenes para compartir en inglés (`assets/og/en/`, generadas por `og-images.mjs`); `/en/` usa su propia `og:image`. Validación final: `npm run check` y `npm run build` correctos (9 + 9 páginas), estructura es/en idéntica en todas las páginas y secciones, sintaxis de todos los JS y scripts, `git diff --check` sin errores y 18 páginas recorridas en Chrome sin errores de consola. Estado: **publicado.** `0c62422` y `7bba115` enviados a `main` por el agente con autorización de Kevin el 16/11; workflow n.º 18 en verde; comprobado en producción (ES/EN 200, interruptor, preguntas, sitemap 18 URL, `--coral:#ff9aa8`, PDF 5,9 MB).

### Search Console — 17 de noviembre de 2026
- Google inició la validación de «noindex» (7) y «Página con redirección» (1) el 16/11. Producción revisada: las páginas llevan `index, follow` y `www`/`http` redirigen a la canónica. Sitemap reenviado por el agente desde la sesión de Kevin: «Correcto», 18 páginas descubiertas. Falta el correo con el resultado de la validación.

### Espacio interno de proyecto `/interno/` · Fase 1 — 10 de diciembre de 2026
- Nuevo espacio privado para proyectos de pareja (estudio de bodas de Paula & Kevin), en **una sola ruta genérica `/interno/`**: la clave del link (`#k=…`) identifica el proyecto, así que en el repositorio no aparece ningún nombre de pareja ni dato personal. Wordmark «paula & kevin*» en la cabecera; el pie enlaza al portafolio.
- Fuentes: `content/interno.json` (11 secciones genéricas 00–10 y nombres de fase), `src/interno/index.html` (00 Inicio), `src/interno/seccion.html` (plantilla común 01–10), `src/interno/interno.js` (módulo), `libs/ui/styles/interno.css` (solo se carga en `/interno/`).
- Build (`buildInterno` en `scripts/build.mjs`): `noindex, nofollow, noarchive`, `no-referrer`, sin canonical, og:, hreflang ni selector de idioma; fuera del sitemap; `robots.txt` no lo menciona. Ninguna página pública enlaza a `/interno/`.
- JS: lee la clave de `#k=` y la guarda en el navegador, conserva el `#` en los enlaces internos, «Saltar al contenido» no borra el `#`, selector «¿Quién eres?» guardado en el navegador. Sin clave: aviso de espacio privado. Con clave: aviso de que la conexión de datos llega en la Fase 2. Todo dato se pinta con nodos/`textContent`.
- Vista previa local con datos reales: `#local` (solo en 127.0.0.1/localhost) lee `/interno/datos-local.json`, que `scripts/dev.mjs` sirve directamente desde `private/interno/` (fuera de Git). El build nunca lo copia a `dist/`.
- Check: 11 páginas privadas con noindex/no-referrer y sin metadatos públicos; `dist/interno` solo con HTML/CSS/JS; sitemap y robots.txt sin `/interno/`; ninguna página pública (ES, EN, 404) enlaza la ruta; fuentes del espacio sin imágenes ni `data:image` ni `innerHTML`. Los asserts de las 9 + 9 páginas públicas no cambian.
- Validación: `npm run check` y `npm run build` correctos. Revisado con emulación móvil real (390 px) y escritorio (1440 px): 00 Inicio y 08 Producción con `#local`, 00 sin clave y 02 con clave; sin desborde horizontal. Comprobado por script: 17 enlaces internos conservan el `#`, selector «¿Quién eres?» guarda la persona. Capturas en `private/interno/capturas/` (fuera de Git). Corregido el pie en móvil (la nota tomaba 280 px de alto en columna).
- Ojo: `site.css` da estilo global a `h1`, `details/summary` y oculta `nav a:nth-child(2)` bajo 520 px; `interno.css` lo anula donde hace falta (anterior/siguiente).
- Reiniciar `npm start` (cambiaron `build.mjs` y `dev.mjs`).
- Estado: **local, sin commit ni publicar.** Siguiente: Fase 2 (Supabase, cuenta personal de Kevin).

### Espacios privados de proyecto · Parte 1 — 10 de diciembre de 2026
- La ruta genérica `/interno/` pasa a **una ruta por proyecto** (`interno.json` → `proyectos`), con alias que redirigen conservando el `#`. Solo se compilan las pestañas visibles (Inicio, Brief, Color).
- Páginas con `tokens.css` + `interno.css` propio (sin `style.css`): portada igual a la del cuestionario (barra oscura con wordmark, contexto y estado de guardado, «Antes del diseño» y fecha, brillo que sigue el cursor, grano, nombres con «&» en serif rosa coral, abanico de 5 polaroids que entra repartido y flota, datos Fecha · Lugar · Ceremonia · Invitados, «Desliza para empezar»).
- Debajo: promedio general, un acto por avance (número, título, resumen, medidor), cuenta regresiva y calendario (el hito de hoy dice «Hoy»; la cuenta salta al siguiente que no ha pasado), estado y próximos pasos.
- Cápsula flotante como navegación del proyecto (00 Inicio · 01 Brief · 02 Color) con %, línea de progreso y marca de finalizado. Medidor editable solo por el equipo; guarda quién, cuándo e historial.
- Capa de datos local (`localStorage` + descargar/abrir copia .json + volver al original); `dev.mjs` sirve datos y fotos desde `private/interno/<ruta>/`.
- Check reescrito por ruta y alias. Validado con `npm run check`, `npm run build` y capturas a 390 y 1440 px (sin desborde).

### Espacios privados de proyecto · Parte 2 (Brief) — 10 de diciembre de 2026
- Correcciones: el contenido ya no depende de que se disparen las apariciones (sin JS, con movimiento reducido o al imprimir se ve todo); los contadores escriben el número final de entrada; el hero no pasa de 1080 px de alto.
- Brief: el cuestionario completo (intro, capítulos 01–04 con sus controles: texto, palabras, listas, tarjetas, fecha con cuenta, día/noche, invitados, paleta, estilos, tono, letra, enlaces; 03 «La pregunta»; 05 «Todo lo que nos contaron, junto» con boceto y resumen descargable), dibujado desde los datos del proyecto con las respuestas cargadas. Editar en el mismo lugar, notas firmadas, complementos por capítulo, historial con volver a la anterior o a la original, y la capa «Nuestra lectura» aparte (mostrar/ocultar).
- Cápsula de dos niveles en Brief (capítulos dentro de «Brief»).
- Validado con `npm run check`, `npm run build`, prueba de edición por script y capturas a 390 y 1440 px.

### Espacios privados de proyecto · tanda 1 de ajustes — 10 de diciembre de 2026
- Secciones con tres estados (`activa`, `expectativa`, `oculta`) en el orden del proceso, 13 en total; las de expectativa tienen página corta (qué va a tener, fecha estimada, qué se necesita, notas). Inicio suma «Paso a paso» con lo que viene.
- Total del proyecto ponderado: activas + expectativa (estas al 0 %), peso por sección editable por el equipo.
- Cápsula: nombre completo en `aria-label` y tooltip, inicial en el celular, lo que viene atenuado y agrupado en «+N» en el celular (sin desborde a 390 px).
- Editor de notas compartido en su lugar (sin saltos ni cambios en el `#`), con links limpios e imágenes comprimidas en el navegador, sin EXIF, en IndexedDB. Corrige que «+ Nota» llevaba la página arriba (el selector de persona tomaba el foco arriba).
- Respuestas vacías muestran una invitación; la copia del navegador de otra versión se descarta.
- Validado: check, build, comparación de las respuestas campo por campo, prueba de nota en su lugar (sin salto, `#` igual) e imagen de 10,8 MB con GPS reducida a 85 KB WebP sin EXIF.

### Espacios privados de proyecto · tanda 2 (Color) — 11 de diciembre de 2026
- Datos: la copia del navegador ya no se descarta cuando cambia la semilla; fusión en tres vías con respaldo automático descargable y conflictos visibles (se conservan las dos versiones). Prueba unitaria (15 casos) y en navegador.
- Brief: tarjetas con el texto arriba, completo, y la tarjeta crece (sin cortes de palabra).
- Cierres por sección (`cierre` en `interno.json`) y cierre neutro por defecto.
- `npm start -- --red` para probar en el celular (aviso de exposición; por defecto sigue en 127.0.0.1).
- Secciones en expectativa: fecha estimada propuesta/confirmada y «Qué necesitamos» editables por el equipo.
- Color: paletas completas desde datos privados, edición de HEX con recolor en vivo, nombres y textos, variantes, historial, volver a la original, notas, ♡ por persona con resumen y coincidencias, paleta elegida que lleva Color al 100 %. Validado con script (votos, recolor, HEX inválido, nombre, historial, original, variante, elegida, nota en su sitio, `#` sin cambios, sin desborde a 390 px).

### Espacios privados de proyecto · Fase 2 (Supabase), código listo — 11 de diciembre de 2026
- Esquema y RLS versionados en `supabase/migrations/` (sin secretos ni datos): proyecto (solo el hash de la clave), contenido, notas, historial (solo se agrega), votos, avances y fechas; bucket privado `proyectos` con URL firmadas que caducan. Acceso solo si el SHA-256 de la clave del link (cabecera `x-clave`) coincide.
- Modo nube en la capa de datos (`nube.js`, `filas.js`): cada respuesta, nota, voto, avance y paleta es su propia fila; se guarda primero en el navegador y se sincroniza fila por fila con fusión en tres vías (notas de dos personas en el mismo hilo se suman; si dos cambian lo mismo, se conservan las dos versiones). Sin conexión: se trabaja en el navegador y se sincroniza al volver. Imágenes de notas al bucket (pendientes si no hay red).
- Scripts: `npm run interno:carga`, `npm run respaldo`, `npm run interno:seguridad`. Workflow `supabase-latido.yml` cada 3 días. `npm run check` falla si encuentra una llave secreta en archivos versionables o en `dist/`.
- Probado contra una imitación local de la API: acceso sin clave / clave equivocada / clave correcta, edición, historial, nota con imagen, nota de otro dispositivo, conflicto, sin conexión y vuelta, votos y URL firmadas. Contra la base real (11/12): SQL aplicado, carga inicial limpia (56 + 2 + 10 filas, 55 imágenes), 89/89 pruebas de seguridad (incluye que PostgREST y Storage ven `x-clave`, CORS con esa cabecera, subir/firmar/borrar en `notas/`, clave de 31 caracteres) y una vuelta real de escritura desde el navegador, luego revertida. Segunda migración (`(select …)` en políticas, función *security definer* fuera del esquema expuesto) pendiente de aplicar en el panel. Plazo de restauración corregido a 1 año con fuente.
