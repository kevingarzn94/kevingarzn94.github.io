# Continuidad vigente · 14 de noviembre de 2026

Documento de inicio para futuras sesiones sin acceso al chat original. Complementa AGENTS.md. Resume la historia del repositorio y las confirmaciones de Kevin; no es una nueva auditoría en vivo de servicios externos. El código y Git deben contrastarse al retomar.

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

## Estado de entrega

- Portafolio publicado: https://kevingarzon.com/ (canónica sin www).
- Repositorio personal: `kevingarzn94/kevingarzn94.github.io`, rama `main`. No confundir el usuario GitHub con la escritura del dominio.
- Último commit funcional: `c4af12d`, “Refuerza SEO organico y estabilidad visual”. Kevin compartió push exitoso y confirmó que el despliegue terminó.
- Hosting GitHub Pages vía Actions; DNS en Porkbun. HTTPS forzado confirmado durante esta sesión. No requiere contratar hosting adicional.
- Nueve páginas: portada y Ahead, Wedding Art, Centauro, Colonia, La Colombia Real, Bimbo, Breakers Fest y Viajero. Tres tarjetas adicionales enlazan a Behance, no son internas.
- **16/11: rediseño de portada, versión en inglés, preguntas frecuentes y color rosa coral** **publicado** (`0c62422`, workflow n.º 18 en verde, comprobado en producción) (ver secciones del 16 de noviembre y `docs/estado.md`).
- `032d981` consolidó la documentación. **14/11: revisión integral publicada** en el commit `3288b0a` (workflow en verde, comprobada en producción). Ver «Revisión integral del 14 de noviembre» y `docs/estado.md`.

## Forma de trabajar con Kevin

Conversar en español, con lenguaje claro. Para paneles o publicación manual, dar pasos concretos. Priorizar diseño, legibilidad y experiencia; evitar textos que suenen artificiales o promesas vacías. No inventar resultados, clientes, tecnologías o autoría. Mantener créditos y fuentes. Las solicitudes de ajustes autorizan trabajo local; publicar requiere instrucción correspondiente. Históricamente Kevin ejecuta commit/push desde Visual Studio Code.

La carpeta externa de Ahead es referencia de solo lectura. La interna `proyecto-ahead.html` de este portafolio sí es parte del alcance. No copiar configuración operativa, datos ni identificadores del otro proyecto. Preservar el ID propio de `.openai/hosting.json`.

## Decisiones visuales y editoriales aprobadas

- Hero: **“Tu siguiente idea merece verse bien.”** Se exploraron alternativas y Kevin decidió conservarlo.
- Introducción aprobada: “Hola, soy Kevin, diseñador y director de arte. Trabajo contigo para darle forma a tu marca, diseñar tu web o crear contenido en fotografía y video. Te acompaño desde las primeras ideas hasta los últimos detalles.” Fuente: `content/site.json`.
- No limitar el servicio audiovisual a fotografía ni a “contar historias en imágenes”: incluye video. Sobre mí presenta nombre completo, profesión y Bogotá, Colombia.
- Etiquetas/metadatos secundarios discretos y con separación del título; mantener lectura y contraste.
- Cierre de contacto: **“Trabajemos juntos”**, en lugar de “El siguiente proyecto”.
- Animaciones suaves activas por defecto. Se eliminaron switches manuales del hero/footer e internas; se conserva `prefers-reduced-motion`, también cuando cambia durante la visita.
- Abanicos cuadrados 1:1, con scroll nativo, arrastre, teclado y flechas discretas con área de 44 × 44 px. Solo nombre central, sin contador visible. Mantener navegación sin animación.
- Asterisco propio de seis brazos rectos y extremos planos; cierre Ahead gris. No sustituir por un logo ajeno.
- Cards delimitadas con superficie/borde, imagen y texto agrupados. Acciones claras “Ver proyecto →” y “Abrir en Behance →”; un único enlace por tarjeta. La diagonal se descartó para entrar a proyectos.
- Galería: una columna hasta 760 px, dos de 761 a 1199 px y tres desde 1200 px. Ahead ocupa dos columnas solo en vista de tres y Wedding queda a su lado. Las demás mantienen tamaño uniforme. Se descartaron el título gigante de Ahead y la jerarquía adicional de Wedding en esta galería.
- Orden: Ahead → Wedding Art → Centauro / Brand Guidelines → Colonia → La Colombia Real → Bimbo / Amor a Mordiscos → Breakers Fest → Viajero Co → tres Behance existentes.
- Contenido máximo 1280 px, gutter `clamp(24px,8vw,128px)`, 24 px en móvil. Balance de títulos y párrafos; no introducir saltos rígidos que generen palabras aisladas.
- Navegación entre casos (14/11): «Siguiente proyecto» sigue el orden de la galería y se añadió «Anterior» y «Todos los proyectos». Se genera desde `content/cases.json`; el pie de los casos es compartido (`case-footer`) con «Volver arriba».
- Línea superior del hero en español: «Diseñador sénior · UX/UI · Fotografía» (antes «Sr Designer · UX/UI · Photography»). Kevin puede revertirlo si prefiere el inglés.
- WhatsApp abre con un mensaje inicial («Hola Kevin, vi tu portafolio y quiero contarte sobre un proyecto.»), definido en `site.json`.
- Material/Angular se mencionó como referencia de componentes y reglas UX/UI, **no se aprobó migrar a Angular**. Consolidación mayor del sistema de componentes sigue aplazada; reutilizar tokens actuales.

## Casos, autoría y contenido

- Colonia 722 está terminada y activa en https://www.coloniasuites.com/. Se retiró “en desarrollo”, se añadieron siete capturas reales con mockups HTML/CSS y galería ampliable. La propuesta v2 queda como archivo del proceso, no como sitio final.
- Créditos Colonia: realizado desde Opitech para Ahead y Colonia 722; marcas, fotografías y materiales de sus respectivos titulares. Procedencia: `content/colonia-case.json`.
- Colonia reemplazó a Viajero únicamente en el abanico principal; Viajero conserva tarjeta e interna.
- Ahead conserva relato de estrategia, identidad, lanzamiento y ecosistema web; ocho capítulos, pestañas y material original autorizado. Kevin autorizó publicar el caso completo y brandbook. Esto no autoriza publicar datos operativos de Ahead.
- Wedding conserva su carrete completo de 51 fotografías optimizadas, Save the Date, invitación y créditos. Los registros tempranos de 19 fotos son históricos.
- Los otros casos mantienen alcance y atribuciones documentados; preservar la identificación de propuestas creativas (p. ej. Breakers/Bimbo según cada contenido).
- Sobre mí explica apoyo de IA bajo dirección creativa de Kevin en proyectos confirmados. No inferir herramientas ni atribuirle automáticamente todas las fotografías.
- Fuentes de referencia: `content/*-case.json`, `profile.json`, `projects.json` y `docs/contenido-y-fuentes.md`.

## Historia verificable en Git

| Commit | Hito |
| --- | --- |
| `5ff0748` | Base Portafolio v2 después de importaciones iniciales |
| `2388af8` | Portada, nuevas internas y derechos |
| `ac396d2` / `896fed2` | Ajustes móviles, iconos SVG y caché |
| `7b479dd` | Carga, capturas Colonia, Viajero, Wedding y Behance |
| `42ba9ff` | Navegación accesible y adaptación |
| `84b2e0f` | UX, abanicos cuadrados y portadas |
| `94a6676` | Solapamientos móviles y simplificación Colonia |
| `94eac62` | Accesibilidad y navegación |
| `f571774` | Continuidad, dominio y pendientes de la sesión anterior |
| `8e86ea7` | Colonia final, créditos y cierre; retiro de switches |
| `1ded9de` | Hero, textos y jerarquía visual |
| `3f06343` | Galería 1/2/3 columnas, márgenes y lectura adaptable |
| `63bdd3e` | Habilitación de indexación y metadatos SEO |
| `c4af12d` | Identidad profesional, metadatos específicos y dimensiones de imágenes |

Usar `git show <commit>` para el detalle real. `docs/estado.md` conserva las iteraciones; sus frases “sin publicar” describen el momento de cada revisión, no el estado vigente.

## SEO, HTTPS y Search Console

Objetivo explícito: **todo orgánico, sin anuncios ni herramientas pagas**. Buscar presencia por “Kevin Garzón” y servicios reales. No prometer primera posición ni fecha de indexación.

Antes de los ajustes existía `noindex,nofollow` y HTTP no redirigía a HTTPS. Se retiró el bloqueo en las nueve plantillas y se actualizó el check para evitar regresiones. Build genera canonical por página, Open Graph, robots.txt, sitemap de nueve URLs y Person/WebSite en inicio con perfiles públicos existentes. No asumir que eso incluye todos los formatos de resultados enriquecidos.

Estado demostrado durante la sesión del 12/11:
- Kevin activó Enforce HTTPS; se comprobaron redirecciones HTTP y www a HTTPS sin www.
- Search Console se gestiona desde la cuenta personal de Kevin indicada en la conversación. No se guarda su correo de acceso ni el token de verificación en este documento público.
- Propiedad de dominio verificada por TXT en Porkbun, host raíz vacío. Conservar el registro de Google; no sustituir MX/SPF ni otros TXT existentes.
- Sitemap `https://kevingarzon.com/sitemap.xml`: “Correcto”, nueve páginas descubiertas.
- Solicitud de indexación de inicio enviada. Prueba en tiempo real: “La URL está disponible para Google” y se puede indexar.
- El informe del rastreo anterior aún mostraba noindex; la prueba actual confirmó su retirada. Rendimiento estaba procesando datos.
- Descubiertas o aptas para indexar **no significa indexadas**. No se confirmó posicionamiento ni impresiones todavía. No reenviar reiteradamente la solicitud.

Último ajuste orgánico: descripción de portada, nombre completo en Sobre mí, servicios UX/UI/foto/video explícitos y metadatos de Ahead/Wedding/Bimbo/Breakers. Dimensiones intrínsecas en imágenes compartidas y lazy del logo Ahead. Los cuatro videos ya tenían preload=none. No se modificaron perfiles sociales.

## Revisión integral del 14 de noviembre (publicada, `3288b0a`)

- Limpieza: 51 recursos sin referencia (~7 MB, incluidos `ml-resultados.mp4` y la serie `wedding-photo-02…19`), Three.js y cuatro scripts muertos (`hero-3d.js`, `case-study.js`, `scroll-scenes.js`, `libs/ui/motion/hero.js`), unos 50 KB de CSS sin selectores vivos y la vista previa flotante sin uso de `v2.js`. Las capturas antes/después de las nueve páginas a 390 y 1440 px salieron idénticas, salvo ruido de suavizado. Git conserva el historial de lo borrado.
- Rendimiento: variantes de 600/800 px para el abanico y las portadas, portada Wedding recomprimida (800/1400 px), fotos 2–6 de los fondos diferidas. Carga inicial móvil medida localmente: 2,06 MB → 1,05 MB (sin gzip). Dimensiones intrínsecas en las imágenes de los casos. Versiones de caché automáticas por contenido.
- SEO/compartir: `og:image` 1200 × 630 por página (`assets/og/`, generadas con `scripts/og-images.mjs`), `twitter:card`, `og:type` article en casos, foto, ciudad y áreas en Person, Flickr en `sameAs`, referrer `strict-origin-when-cross-origin` (antes `no-referrer`, que ocultaba las visitas desde este sitio a Behance/LinkedIn), página 404 propia.
- Accesibilidad/UX: foco visible con contraste suficiente en fondos claros, 32 textos alternativos descritos en la galería Wedding (antes «Fotograma NN»), un solo punto de foco por captura de Colonia con visor modal, transición del enlace Behance respetando movimiento reducido, video del stand Ahead en una columna bajo 480 px, franja oscura del borde derecho de los fondos fotográficos corregida, aviso «PDF · 9 MB» en el manual de Ahead, encuadre de la portada de Skippers.
- Textos: «Amor a Mordiscos», «Skippers · Scotiabank Colpatria», «Combino dirección visual…», «Explora un caso web», «tarjetas», «Investigación UX», separadores «·» en títulos, `&nbsp;` literal retirado de Viajero.
- No hecho por falta de herramientas o datos: recomprimir el video Save the Date (21 MB; `avconvert` solo ofrece 204 × 360 o un archivo mayor; usar HandBrake/ffmpeg H.264 720p), comprimir el PDF de Ahead (9 MB), subtítulos de los cuatro videos (requiere transcripción), medición Lighthouse/PageSpeed.
- Observado fuera del código: la pieza de Skippers dice «CONVIÉRTETETE» (16/11: el proyecto en Behance pertenece a otra compañera, sin contacto; no se corrige) (errata dentro de la imagen de la campaña).

## Rediseño de secciones de portada · 16 de noviembre (local, sin publicar)

- Servicios: tarjetas con imagen de trabajo propio (kit de marca Ahead, captura de Colonia 722 dentro de una ventana de navegador en CSS, Wedding en moto; `assets/service-*-800.webp`, 1000 × 750). Tarjeta con imagen interna redondeada, entregables como etiquetas y pie alineado con flecha en círculo, etiqueta del proyecto sobre la foto, tres entregables por servicio e introducción breve. El enlace web ahora va a Colonia (coincide con la imagen). Se prefirió trabajo propio a stock de Envato.
- «Un buen comienzo»: el acordeón de tres frases se reemplazó por un proceso de cuatro etapas en pestañas accesibles (Conversemos, Propuesta, Diseño, Entrega), barra de progreso, «Te llevas» por etapa y botón «Siguiente paso». Sin JS se ven las cuatro etapas. Textos de proceso redactados por el agente: Kevin debe confirmar que reflejan cómo trabaja (en especial «inversión por escrito» e «implementación»).
- Cierre Behance: se retiró el barrido coral (se veía como un error a mitad de animación). Ahora es una tarjeta oscura con borde; al pasar el cursor se ilumina el borde, aparece un brillo suave y el círculo de la flecha se llena de coral.
- Sobre mí: recorrido «Opitech · Totto · Fullreto.co · DDB · Findasense · Freelance» (Opitech añadido y Big Track retirado por indicación de Kevin, también en `profile.json`). Textos reescritos con el mismo contenido verificable (sin nuevos clientes ni cifras). `text-wrap:pretty/balance` sigue activo para evitar huérfanas.
- PDF de Ahead recomprimido 9,3 → 5,9 MB (imágenes a 1700 px, JPEG 74), aviso actualizado a «PDF · 6 MB». El video Save the Date (21 MB, 720 × 1280) ya estaba bien codificado: a la misma resolución no baja de peso y a 576 px solo baja a 17 MB, así que se conservó el original (carga con `preload=none` y faststart).

## Versión en inglés · 16 de noviembre (local, sin publicar)

- URLs: español en la raíz (canónica, `x-default`) e inglés en `/en/` con los mismos nombres de archivo (`/en/proyecto-ahead.html`). `hreflang` es/en/x-default, `og:locale` y sitemap con las 18 URL.
- Fuentes: `apps/portfolio/src/en/index.html`, `src/en/pages/*.html` y `src/en/sections/*.html`; textos compartidos en `content/site.en.json` (sobrescribe `site.json`); nombres y categorías de casos en `cases.json` (`titleEn`, `categoryEn`). El build reescribe `assets/`, CSS y JS a `../` en `/en/` y agrega el selector ES/EN al final de la navegación principal, conservando la sección visible.
- Regla: al cambiar una página en español, actualizar su par en inglés. `python3 -I scripts/i18n-structure.py <es> <en>` comprueba que la estructura HTML sea idéntica (solo cambia texto y atributos traducibles). Los ids y anclas siguen en español en ambas versiones.
- Tono: inglés cercano y directo, como el español; eslóganes y textos dentro de las piezas creativas se dejan en su idioma original. La 404 sigue solo en español (GitHub Pages sirve una única 404).
- JS (`v2.js`, `backgrounds.js`, `wedding-gallery.js`) traduce sus textos de interfaz según `<html lang>`.

## Preguntas frecuentes y selector de idioma · 16 de noviembre (local, sin publicar)

- Sección «Preguntas frecuentes / Antes de empezar» en la portada, entre Sobre mí y Contacto (`#preguntas`), dentro de un panel gris propio para separarla de Sobre mí. Por indicación de Kevin, la lista empieza oculta: el botón «Ver preguntas frecuentes (10)» la despliega y cada una de las 10 preguntas se abre por separado (todo con `<details>` nativo, sin JS; ninguna abierta por defecto). Respuestas aprobadas por Kevin: trabajo independiente con colaborador ocasional, tiempos de referencia (1–2, 4–6 y 6–10 semanas), pagos 50/50, dos rondas de ajustes por etapa, trabajo remoto, editables y derechos definidos en la propuesta, colaboraciones mensuales. El build genera `FAQPage` en JSON-LD con el mismo texto (Google limita hoy los resultados enriquecidos de FAQ a sitios oficiales; el marcado ayuda a entender la página, no garantiza un resultado especial).
- Selector de idioma: interruptor «ES | EN» con pastilla oscura en el idioma actual; al pasar el cursor se asoma hacia el otro y al hacer clic se desliza antes de cambiar de página (sin animación con movimiento reducido). Se retiraron reglas antiguas de `summary span` en `site.css` que giraban los desplegables.

## Color de acento · 16 de noviembre (local, sin publicar)

- Kevin cambió el coral porque se percibía como el color de Claude. Elegido tras vista previa en vivo: **rosa coral** `--coral:#ff9aa8` (sobre oscuro, 9,7:1) y **frambuesa** `--accent:#c2335a` (sobre blanco 5,4:1, sobre gris 4,8:1). Se descartaron lavanda, violeta, orquídea, ciruela (muy cercana al morado de Ahead), sandía, bermellón, albaricoque y amarillo.
- Uso sobrio por indicación de Kevin («que no se sienta invasivo»): rosa en cursivas de títulos, botones principales de contacto, etiqueta de «Un buen comienzo», barra fina del índice y etiquetas puntuales. Pasan a blanco/gris: asterisco, pestañas, progreso y «Te llevas» del panel, pastilla del caso destacado, etiquetas del bloque UX/UI, etiqueta de Behance, porcentaje del índice, flecha del botón y números de preguntas, relleno del botón con borde al pasar. Enlaces al caso en servicios: texto negro con subrayado frambuesa.
- Todos los tonos coral fijos del CSS pasaron a variables (`color-mix` para transparencias); `og-images.mjs` lee el acento de `tokens.css` y se regeneraron las nueve imágenes para compartir. Los colores propios de cada caso (Bimbo, Breakers, Colombia Real, Viajero, Ahead) no cambian.

## Espacios privados de proyecto · 10 de diciembre de 2026 (local, sin publicar)

- Espacio privado para proyectos de pareja (Paula & Kevin). **Por decisión de Kevin, cada proyecto tiene su propia ruta**, declarada en `apps/portfolio/content/interno.json` → `proyectos: [{ ruta, alias }]`. Cada alias genera páginas que redirigen con JS a la ruta real conservando el `#` (en macOS el disco no distingue mayúsculas y el alias en minúsculas es la misma carpeta; se genera en GitHub Actions/Linux). La ruta reemplaza la antigua genérica `/interno/`, que ya no se compila.
- **En el repositorio público solo va el cascarón**: nada de fotos, historias ni respuestas de ninguna pareja. Datos y fotos viven en `private/interno/<ruta>/` (fuera de Git) y, desde la Fase 2, en Supabase gratis de la cuenta personal de Kevin (RLS por clave y bucket privado).
- Secciones: `secciones` en `interno.json`, en el orden del proceso (00 Inicio · 01 Brief · 02 Color · 03 Referentes y moodboard · 04 Concepto y guion · 05 Storyboard · 06 Producción · 07 Grabación · 08 Ilustración · 09 Fotos y video · 10 Save the Date · 11 Invitación · 12 Entregables). Cada una tiene `estado`:
  - `activa`: página completa con su plantilla (`inicio.html`, `brief.html`, `color.html`), nombre en la cápsula y su acto de avance en Inicio.
  - `expectativa`: se compila con `seccion.html` + `seccion.js` (portada, «Qué va a tener» = `incluye`, fecha estimada, «Qué necesitamos» y notas); en la cápsula va solo con su número, atenuada (en el celular agrupada en «+N», que se abre al tocar); en Inicio aparece en «Paso a paso».
  - `oculta`: no se compila ni aparece.
  - Los textos genéricos (`titulo`, `resumen`, `incluye`, `necesitamos`) van en `interno.json`; lo particular del proyecto (fecha estimada, `necesitamos` propio, que reemplaza al genérico) va en los datos privados → `secciones.<slug>`.
- **Activar una sección** = cambiar su `estado` de `expectativa` a `activa` en `interno.json`, darle su plantilla (`plantilla`) y agregar su avance en los datos (`avances.<slug>`). Luego `npm run check` y `npm run build`.
- Total del proyecto (Inicio y cápsula 00): promedio ponderado de las secciones activas y en expectativa (las de expectativa cuentan 0 % hasta abrirse). Peso por sección: `peso` en `interno.json` (por defecto 1); Paula o Kevin lo pueden cambiar en el medidor de cada avance (se guarda en `avances.<slug>.peso`).
- Diseño: lenguaje del cuestionario «Antes del diseño» (tinta, papel, vino, rosa coral, frambuesa; grano de puntos, brillo que sigue el cursor, abanico de polaroids «35 MM / FRAME 0N», actos alternos, títulos que suben palabra por palabra). Las páginas usan **solo `tokens.css` + `interno.css`**, sin `style.css` del portafolio (evita estilos globales de `h1`, `details/summary` y `nav`). View Transitions entre pestañas; todo el movimiento respeta `prefers-reduced-motion`.
- Avances: cada pestaña (menos Inicio) guarda `pct`, nota, quién y cuándo, más historial. Estado derivado: Por hacer (0), En curso (1–99), Finalizado (100, con marca). Se muestra en la cápsula flotante (navegación del proyecto: número, nombre, % y línea rosa), en su acto de Inicio y en la cabecera de su página. Inicio muestra el promedio. Solo las personas con rol `equipo` ajustan el %.
- JS (`src/interno/`): `nucleo.js` (acceso con palabra clave o `#local`, datos, «¿Quién eres?», cápsula, medidor, copias .json, movimiento), `inicio.js`, `brief.js`, `color.js`. El build copia los módulos y versiona sus `import` con hash. Todo dato se pinta con nodos y `textContent`.
- Capa de datos, modo local: `#local` (solo 127.0.0.1/localhost) carga `datos-local.json` desde `private/interno/<ruta>/` (lo sirve `scripts/dev.mjs` junto con `media/`, con `no-store` y sin salir de la carpeta); los cambios se guardan en `localStorage` y la pantalla lo dice («solo en este navegador»). El cierre permite descargar una copia .json, abrir una copia y volver al archivo original. Modo Supabase: pendiente (Fase 2).
- Reglas que exige el check: `noindex, nofollow, noarchive`, `no-referrer`, sin canonical/og:/hreflang/datos estructurados ni selector de idioma, fuera del sitemap y de `robots.txt`, ninguna página pública enlaza o nombra la ruta, sin imágenes ni nombres de archivo de imagen en las fuentes del espacio, sin `innerHTML`.
- Brief (`brief.js`): dibuja el cuestionario completo desde los datos del proyecto (`brief.capitulos`: preguntas, tipos de control, opciones y muestras con `{n1}`/`{n2}`/`{i1}`/`{i2}` que se llenan con los nombres de la pareja), con las respuestas en `brief.respuestas`. La estructura no vive en el repo: así cada pareja puede tener su cuestionario. Cada cambio se firma (hay que elegir «¿Quién eres?»), queda en `brief.historial` y se puede volver a la anterior o a la original (la del archivo base). Notas por pregunta y «Complementar» por capítulo usan el editor compartido (ver «Notas») y la capa «Nuestra lectura» (`brief.lectura`, editable solo por el equipo, se muestra u oculta por navegador). Lo que agrega la pareja queda marcado «Lo que dijeron»; lo del equipo, «Nuestra lectura».
- Notas (`notas.js`, editor compartido de Brief, «Complementar», secciones en expectativa y Color): hilos en `hilos.<clave>` (`brief:<id>`, `brief:extras:<capítulo>`, `seccion:<slug>`, luego `color:…`). El editor se abre en su lugar (texto, Guardar, Cancelar, foco en el campo); al guardar la nota aparece ahí mismo con autor, fecha y la marca «Lo que dijeron» / «Nuestra lectura». La editan o borran su autor, Paula o Kevin. Links solo http/https, mostrados limpios (dominio y ruta corta) y abiertos con `rel="noopener noreferrer"`. Imágenes (subir, pegar o arrastrar): se comprimen en el navegador (máx. 1600 px, WebP o JPEG ~0,8, bajando calidad hasta < 300 KB); al redibujarlas se pierden EXIF y GPS; HEIC solo si el navegador la abre, si no hay aviso. Sin Supabase se guardan en IndexedDB (`interno-imagenes-<ruta>`), «solo en este navegador»; con Supabase irán al bucket privado.
- Modo nube (link limpio + palabra clave): `nube.js` (REST + Storage sin librerías), `filas.js` (documento ⇄ filas) y la sincronización en `nucleo.js`. La URL y la llave publicable van en `interno.json` → `nube` (el build las pone en dos `meta`); la clave del proyecto solo en `private/interno/<ruta>/nube.json`; la llave secreta solo en `.env` (`SUPABASE_SECRET_KEY`). Esquema, acceso, pausa y respaldo: `supabase/README.md`.
- **Llaves y claves nunca a la vista:** ningún asistente imprime en sus respuestas, comandos ni salidas la llave secreta de Supabase ni la palabra clave de un proyecto, ni se la pide a Kevin. La llave se nombra por archivo (`.env`) y sus últimos 4 caracteres; la palabra, solo por archivo (`private/interno/<ruta>/nube.json`). Si una queda expuesta, se rota: la secreta en el panel de Supabase y la palabra con `npm run interno:rotar-clave`, que corre Kevin en su terminal.
- Ningún control escribe `location.hash`. Si falta elegir persona, aparece un «¿Quién eres?» flotante (sin mover la página) y luego sigue la acción pendiente.
- Copia local y semilla nueva: **nunca se descarta lo que alguien editó.** El navegador guarda, junto a la copia, la semilla con la que se armó (`interno.semilla.<ruta>`). Si el archivo base cambia, se hace un respaldo automático y se fusiona en tres vías (`fusion.js`): lo que nadie tocó toma la semilla nueva; lo editado se conserva; si cambiaron los dos, se queda lo editado y la versión del archivo va a `conflictos` (en el cierre, «Datos»: «Quedarse con la editada» / «Usar la del archivo»). Notas, imágenes, ♡ e historial viven solo en la copia y siempre se conservan. Copias de antes de este cambio (sin semilla guardada) se fusionan suponiendo editado todo lo que tiene rastro (historial, lectura, avances).
- Respaldos automáticos (`interno.respaldo.<ruta>`, últimos 3): antes de fusionar, de abrir otra copia o de volver al archivo original; se descargan como .json desde el cierre.
- Pruebas con script: siempre en perfiles temporales del navegador, nunca sobre datos reales.
- Cierre: cada sección puede traer `cierre: [texto, énfasis]` en `interno.json` (Brief: «Ahora sí, a diseñar.»; Color: «Elijan juntos su color.»); sin él, cierre neutro («Todo queda aquí.») con volver al inicio, dónde se guarda, copias y respaldos.
- Secciones en expectativa: fecha estimada (`secciones.<slug>.fecha`, «propuesta» hasta `fechaConfirmada`) y «Qué necesitamos» los editan Paula o Kevin en la página, con historial y «Volver a la anterior».
- Color (`color.js`, datos en `color` del proyecto): portada «Cinco caminos de color», comparador, resumen «Quién eligió qué» (♡ por persona con iniciales, dónde coinciden, paleta elegida), un acto por paleta (tira de 6 colores, boceto de Save the Date con manchas que respiran, monograma, por qué, referentes, notas) y las notas finales. Cada paleta: `colores` [{rol, nombre, hex}], `fondo` y `acento` (índices), `texto` (HEX), `porque`, `frase`, `lugar`, `refs` (rutas a `media/` privadas). «Editar colores y textos»: selector + campo #RRGGBB validado, recolor en vivo del acto entero (variables CSS con transición), nombres y textos en su sitio. «Duplicar como variante» (id propio, `base`), historial por paleta con «Volver a como estaba» y «Volver a la original». ♡: `color.votos[persona]`. «Marcar como elegida» (solo equipo; puede ser una variante = mezcla) pone Color al 100 % y guarda el % anterior para devolverlo si se quita.
- Cápsula en Brief: una sola cápsula de dos niveles; «Brief» se abre con sus capítulos (1–5) y las otras pestañas quedan solo con su número.
- Apariciones: solo esconden contenido cuando el JS marca `html.anim` (hay IntersectionObserver y no hay movimiento reducido); al imprimir se quita. Los contadores escriben el número final de entrada.
- Vista previa: `npm start` y abrir `/<ruta>/#local`. En el celular: `npm start -- --red` (solo mientras se prueba; expone el sitio y los datos de `#local` a la red local; `#local` también acepta IPs privadas 192.168/10/172.16–31). Capturas de validación en `private/interno/capturas/`.
- **Docs públicos:** este repositorio es público; no escribir aquí datos de las parejas. El seguimiento del proyecto concreto vive fuera del repo.

## Validación y pendientes reales

Completado históricamente: check/build y diff de los cambios funcionales; revisión de nueve páginas a 320, 390, 820 y 1440 px del ajuste de márgenes; interacciones y foco según informe de prepublicación. Último ajuste orgánico revisado en móvil a 390 px sin overflow. Auditoría automática de noviembre sin infracciones en su cobertura, **no certificación WCAG**.

Pendientes:
1. (16/11) Search Console avisó «noindex» y «Página con redirección». En producción no hay noindex salvo en `404.html` (intencional) y las redirecciones http/www son correctas; ver `docs/estado.md`. Validación iniciada por Kevin en ambos motivos el 16/11; esperar el resultado. Consultar Search Console cuando haya datos: indexación de las nueve URLs, exclusiones, consultas, impresiones y clics. No confundir falta inicial de datos con error.
2. (16/11) Kevin confirmó que sus perfiles enlazan la web desde la bio. Sin acción pendiente.
3. (16/11) PageSpeed móvil en producción: Rendimiento 97, Accesibilidad 100, Prácticas 100, SEO 100 (FCP/LCP 0,9 s, TBT 0 ms, CLS 0,095). Quedan como sugerencias la caché de GitHub Pages (no configurable) y entregar portadas en WebP. Sin datos de campo todavía.
4. Accesibilidad: los cuatro videos son solo música (confirmado por Kevin el 16/11), no requieren subtítulos. Pendiente opcional: VoiceOver/TalkBack y dispositivos físicos; alt editorial, contraste sobre fotos, zoom y PDFs externos.
5. (16/11, Kevin pidió recordárselo en la próxima sesión) Testimonios reales de 2–3 clientes con nombre, cargo y autorización.
6. (16/11, pendiente) Analítica sin cookies con Cloudflare Web Analytics: Kevin crea la cuenta en dash.cloudflare.com → Web Analytics → Add a site → `kevingarzon.com` → instalación manual con fragmento JS (no mover el DNS de Porkbun) y comparte el fragmento para agregarlo al build en ES y EN.
7. (16/11, pendiente) Resultados verificables en los casos (solo con datos que entregue Kevin).
8. (16/11) Preguntas frecuentes aprobadas por Kevin e implementadas (ver abajo). Si cambian tiempos, pagos o rondas de ajustes, actualizar `sections/faq.html` y `en/sections/faq.html`.
9. (10/12) Espacios privados de proyecto: Parte 1 (ruta por proyecto, portada, cápsula con avances), Parte 2 (Brief editable) y tanda 1 de correcciones (editor de notas con imágenes, secciones en expectativa, total ponderado) locales, sin commit. Tanda 2 (11/12): fusión sin pérdida de datos, tarjetas, cierres, `--red`, fechas editables y Color completo. Fase 2 (11/12): Supabase en producción, publicado en `b955693` (ver «Retomar aquí» y `supabase/README.md`). Fase 2 necesita que Kevin cree el proyecto Supabase en su cuenta personal y comparta solo URL + anon key (nunca la service key).
10. Consolidar reglas de componentes a futuro solo en el alcance que Kevin solicite; no rehacer diseño ni migrar framework automáticamente.

## Continuidad operativa

Leer README y documentos específicos; revisar Git antes de editar. Mantener cambios en fuentes, no dist. No sobrescribir trabajo pendiente. Validar cambios funcionales, registrar evidencia y limitaciones, y mantener este archivo como resumen vigente. Añadir entradas al histórico en lugar de borrar decisiones anteriores.

Capturas QA en `private/` y originales del Escritorio/Downloads no se incluyen en Git: un clon nuevo no los tendrá. Los recursos públicos necesarios sí están en `apps/portfolio/public/`. Esta documentación preserva contexto, no es copia de seguridad de materiales originales ni de cuentas externas.
