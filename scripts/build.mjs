import { readFile, writeFile, mkdir, readdir, rename, rm, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { randomUUID, createHash } from 'node:crypto';
export const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFile(path.join(root, file), 'utf8');
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hash = data => createHash('sha256').update(data).digest('hex').slice(0, 10);
const icon = (name, d) => `<svg class="ic ic-${name}" viewBox="0 0 24 24" width=".8em" height=".8em" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
const arrowRight = icon('right', 'M4 12h16M13.5 5.5 20 12l-6.5 6.5');
const arrowLeft = icon('left', 'M20 12H4M10.5 5.5 4 12l6.5 6.5');
const grid = icon('grid', 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z');

let written = new Set();
async function atomicWrite(file, data) {
  written.add(path.resolve(file));
  const temporary = `${file}.${randomUUID()}.tmp`;
  await writeFile(temporary, data);
  await rename(temporary, file);
}
async function copyAssets(source, destination) {
  await mkdir(destination, { recursive: true });
  for (const entry of await readdir(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name), to = path.join(destination, entry.name);
    if (entry.isDirectory()) await copyAssets(from, to);
    else await atomicWrite(to, await readFile(from));
  }
}
// Remove files left in dist/ by earlier builds (deleted assets, retired scripts).
async function prune(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const target = path.join(folder, entry.name);
    // Temporary files belong to a concurrent build (npm start); leave them alone.
    if (entry.name.endsWith('.tmp')) continue;
    if (entry.isDirectory()) {
      await prune(target);
      if (!(await readdir(target)).length) await rm(target, { recursive: true, force: true });
    } else if (!written.has(path.resolve(target))) await rm(target, { force: true });
  }
}

// Previous / next navigation follows the order of the home gallery (content/cases.json).
const navText = {
  es: { more: 'Más proyectos', next: 'Siguiente proyecto', previous: 'Anterior', all: 'Todos los proyectos' },
  en: { more: 'More projects', next: 'Next project', previous: 'Previous', all: 'All projects' }
};
function projectNav(cases, file, lang) {
  const i = cases.findIndex(item => item.file === file);
  if (i < 0) throw new Error(`${file} no está en content/cases.json`);
  const next = cases[(i + 1) % cases.length], previous = cases[(i - 1 + cases.length) % cases.length];
  const t = navText[lang], title = item => lang === 'en' ? item.titleEn || item.title : item.title;
  const category = item => lang === 'en' ? item.categoryEn || item.category : item.category;
  return `<nav class="av-next" aria-label="${t.more}">
 <a class="av-next-card" href="${next.file}">
  <span class="av-label">${t.next}</span>
  <strong>${escape(title(next))} <span aria-hidden="true">${arrowRight}</span></strong>
  <span class="av-next-meta">${escape(category(next))}</span>
  <img src="${next.image}" alt="" loading="lazy" decoding="async">
 </a>
 <div class="av-next-row">
  <a class="av-next-prev" href="${previous.file}">${arrowLeft}<span class="av-label">${t.previous}</span> ${escape(title(previous))}</a>
  <a class="av-next-all" href="index.html#trabajo">${grid} ${t.all}</a>
 </div>
</nav>`;
}

// English lives in /en/ with the same file names; shared files sit one level up.
const toParent = html => html.replace(/(["'(\s,])((?:assets\/|style\.css|v2\.js|backgrounds\.js|wedding-gallery\.js))/g, '$1../$2');
const pagePath = file => file === 'index.html' ? '' : file;

// Espacio privado de proyectos de pareja: una ruta por proyecto (content/interno.json → proyectos),
// con un alias en minúsculas que redirige conservando el # (GitHub Pages distingue mayúsculas).
// noindex/nofollow/noarchive, no-referrer, sin canonical, og: ni hreflang, sin selector de idioma,
// fuera del sitemap y sin mención en robots.txt. Ninguna página pública enlaza aquí.
// En el repositorio solo va el cascarón: los datos de cada pareja llegan con la clave del link (#k=…)
// o, en local, con #local desde private/interno/<ruta>/ (scripts/dev.mjs). No usa style.css: carga
// tokens.css y su propio estilo, así los estilos globales del portafolio no se cuelan.
const asterisk = '<svg class="ic ic-ast" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="butt" stroke-linejoin="miter" aria-hidden="true" focusable="false"><path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7"/></svg>';
export async function internoConfig() {
  const config = JSON.parse(await read('apps/portfolio/content/interno.json'));
  for (const s of config.secciones) if (!['activa', 'expectativa', 'oculta'].includes(s.estado)) throw new Error(`Interno: estado no válido en ${s.slug}`);
  // Las ocultas no se compilan; la numeración sigue el orden del proceso entre las que se ven.
  const tabs = config.secciones.filter(s => s.estado !== 'oculta');
  tabs.forEach((s, i) => { s.num = String(i).padStart(2, '0'); s.activa = s.estado === 'activa'; });
  return { ...config, tabs };
}
export const mismaCarpeta = (a, b) => Promise.all([stat(a), stat(b)]).then(([x, y]) => x.ino === y.ino && x.dev === y.dev).catch(() => false);
async function buildInterno() {
  const { proyectos, tabs, nube = {} } = await internoConfig();
  if (nube.llave && !/^sb_publishable_[\w-]+$/.test(nube.llave)) throw new Error('Interno: la llave de la nube debe ser la publicable (sb_publishable_…), nunca la secreta');
  if (nube.url && !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(nube.url)) throw new Error('Interno: URL de Supabase no válida');
  // Dos diseños en un mismo espacio: el original (Inicio, Brief y Color) y el que nace de la paleta elegida (de
  // Referentes en adelante). interno-comun.css es lo compartido: menú, panel lateral, estados y la gota de pintura.
  const [tokens, comun] = [await read('libs/ui/styles/tokens.css'), await read('libs/ui/styles/interno-comun.css')];
  const estilos = { 'origen.css': `${tokens}\n${await read('libs/ui/styles/interno-origen.css')}\n${comun}`, 'interno.css': `${tokens}\n${await read('libs/ui/styles/interno.css')}\n${comun}` };
  const deOrigen = slug => ['index', 'brief', 'color'].includes(slug);
  const scripts = (await readdir(path.join(root, 'apps/portfolio/src/interno'))).filter(file => file.endsWith('.js'));
  const versions = Object.fromEntries(Object.entries(estilos).map(([k, v]) => [k, hash(v)]));
  for (const script of scripts) versions[script] = hash(await read(`apps/portfolio/src/interno/${script}`));
  // Los módulos se importan entre sí con la versión en la URL, para que la caché no mezcle versiones.
  const withVersions = text => text.replace(/(['"])\.\/([\w-]+\.js)\1/g, (match, quote, name) => versions[name] ? `${quote}./${name}?v=${versions[name]}${quote}` : match);
  // Todos los módulos de una página se piden de una vez, no uno detrás de otro.
  const fuentesJs = Object.fromEntries(await Promise.all(scripts.map(async s => [s, await read(`apps/portfolio/src/interno/${s}`)])));
  const dependencias = (s, vistos = new Set()) => { for (const [, x] of fuentesJs[s].matchAll(/['"]\.\/([\w-]+\.js)['"]/g)) if (versions[x] && !vistos.has(x)) { vistos.add(x); dependencias(x, vistos); } return vistos; };
  const file = item => `${item.slug}.html`;
  // Miniatura al compartir el link: la única parte pública del espacio (ver «vista» en interno.json).
  const compartir = ({ ruta, vista }) => {
    if (!vista) return '';
    if (!nube.url || !/^[a-f0-9]{24}$/.test(vista.imagen)) throw new Error(`Interno: miniatura no válida en ${ruta}`);
    return [['og:type', 'website'], ['og:locale', 'es_CO'], ['og:site_name', 'paula & kevin'], ['og:title', vista.titulo], ['og:description', vista.texto], ['og:url', `https://kevingarzon.com/${ruta}/`],
      ['og:image', `${nube.url}/storage/v1/object/public/vistas/${vista.imagen}`], ['og:image:type', 'image/jpeg'], ['og:image:width', '1200'], ['og:image:height', '630']].map(([k, v]) => `<meta property="${k}" content="${escape(v)}">`).join('\n') + '\n<meta name="twitter:card" content="summary_large_image">\n';
  };
  const head = (item, script, proyecto) => `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="${deOrigen(item.slug) ? '#0d0d0d' : '#fff8ec'}">
<title>${item.slug === 'index' ? 'Espacio de proyecto' : `${escape(item.corto)} · Espacio de proyecto`} · paula &amp; kevin</title>
${compartir(proyecto)}${nube.url ? `<meta name="interno-nube" content="${escape(nube.url)}">
<meta name="interno-llave" content="${escape(nube.llave)}">
` : ''}<link rel="stylesheet" href="${deOrigen(item.slug) ? 'origen' : 'interno'}.css?v=${versions[deOrigen(item.slug) ? 'origen.css' : 'interno.css']}">
<script>addEventListener('pagereveal',function(e){if(e.viewTransition&&document.documentElement.classList.contains('gota')){e.viewTransition.ready.catch(function(){});e.viewTransition.skipTransition()}});try{var g=JSON.parse(sessionStorage.getItem('interno.gota'));if(g&&Date.now()-g.cuando<15000){var h=document.documentElement;h.classList.add('gota');if(g.a!=='pincel')h.classList.add('gota-tinta');setTimeout(function(){h.classList.remove('gota','gota-tinta')},3500)}}catch(e){}</script>
<link rel="icon" type="image/png" href="../assets/favicon.png">
${[...dependencias(script)].map(x => `<link rel="modulepreload" href="${x}?v=${versions[x]}">`).join('\n')}
<script type="module" src="${script}?v=${versions[script]}"></script>`;
  // Menú del proyecto: siempre visible y con nombres. Las que vienen se despliegan aparte.
  const espera = tabs.filter(s => !s.activa);
  const enlaceMenu = (s, item) => `<a href="${file(s)}" data-avance="${s.slug}" data-peso="${Number(s.peso) || 1}"${s.activa ? '' : ' data-espera'}${s.slug === item.slug ? ' class="on" aria-current="page"' : ''}><span>${s.num}</span><b>${escape(s.corto)}</b><i class="tick" aria-hidden="true"></i></a>`;
  // Arriba, la marca, las novedades y quién eres. Abajo, siempre a la mano, el navegador de secciones y la burbuja con
  // lo que falta por responder. En celular el navegador se desliza y «Todas» abre el listado completo.
  const burbuja = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.5 11.6c0 4.3-3.8 7.6-8.5 7.6-1.2 0-2.3-.2-3.3-.6L4 20.2l1.3-3.7c-1.1-1.3-1.8-3-1.8-4.9C3.5 7.3 7.3 4 12 4s8.5 3.3 8.5 7.6Z"/><path d="M8.5 11.6h.01M12 11.6h.01M15.5 11.6h.01"/></svg>';
  const capsule = item => `<header class="top">
 <a class="wordmark" href="index.html" aria-label="paula &amp; kevin, inicio del espacio">paula &amp; kevin<span>${asterisk}</span></a>
 <div class="top-right">
  <span class="visually-hidden" data-campo="contexto">Espacio de proyecto</span>
  <button type="button" class="tb" data-abre="novedades" hidden>Novedades<b data-cuantas="novedades" hidden></b></button>
  <details class="quien" data-quien hidden><summary><span class="visually-hidden">Persona: </span><span data-quien-actual>¿Quién eres?</span></summary><div class="quien-menu" data-quien-opciones role="group" aria-label="¿Quién eres?"></div></details>
 </div>
</header>
<nav class="menu" data-capsula aria-label="Secciones del proyecto">
 <ol>${tabs.filter(s => s.activa).map(s => `<li>${enlaceMenu(s, item)}</li>`).join('')}</ol>
 ${espera.length ? `<details class="menu-mas${item.activa ? '' : ' on'}" data-mas><summary>${item.activa ? 'Lo que viene' : escape(item.corto)}</summary><ol>${espera.map(s => `<li>${enlaceMenu(s, item)}</li>`).join('')}</ol></details>` : ''}
 <button type="button" class="tb menu-todas" data-abre="mapa" hidden>Todas</button>
</nav>
<button type="button" class="burbuja" data-abre="responder" aria-expanded="false" hidden><span class="visually-hidden">Por responder: </span>${burbuja}<b data-cuantas="responder" hidden></b></button>`;
  const acceso = `<section class="access" data-acceso hidden aria-labelledby="acceso-t">
  <p class="label">Acceso <span class="ast-mini">${asterisk}</span></p>
  <h2 class="access-title" id="acceso-t" data-acceso-titulo></h2>
  <p class="access-text" data-acceso-texto role="status" aria-live="polite"></p>
  <form class="entrar" data-entrar hidden novalidate>
   <label class="entrar-campo" for="palabra-clave">Palabra clave</label>
   <div class="entrar-fila">
    <input id="palabra-clave" name="palabra" type="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" required>
    <button class="entrar-ver" type="button" data-ver aria-pressed="false" aria-controls="palabra-clave">Ver</button>
   </div>
   <button class="btn solid entrar-btn" type="submit">Entrar <span aria-hidden="true">→</span></button>
   <p class="entrar-msg" data-entrar-msg role="alert"></p>
  </form>
 </section>
 <noscript><style>.carga{display:none}</style><section class="access"><p class="access-title">Este espacio necesita JavaScript.</p><p class="access-text">Actívalo para ver los datos del proyecto.</p></section></noscript>`;
  // Lo que se ve mientras llegan los datos: la forma de cada sección, armándose.
  const armando = { index: 'Trayendo las fotos y las fechas…', brief: 'Trayendo sus respuestas…', color: 'Preparando las paletas…', referentes: 'Colgando los referentes…', concepto: 'Abriendo la historia…', storyboard: 'Armando las escenas…', produccion: 'Montando el set de rodaje…', ilustracion: 'Mezclando los colores…' };
  const carga = s => `<section class="carga" data-carga role="status"><p class="carga-t"><span class="carga-p" aria-hidden="true"><i></i><i></i><i></i></span><span data-carga-t>${armando[s.slug] || 'Cargando…'}</span></p><div class="carga-g" aria-hidden="true">${'<i></i>'.repeat(8)}</div></section>`;
  // Final de cada página: a dónde seguir y dónde están los datos.
  const close = s => {
    const visibles = tabs.filter(x => x.activa || x === s), k = visibles.indexOf(s), antes = visibles[k - 1], sigue = visibles[k + 1];
    const paso = (x, clase, texto) => x ? `<a class="paso ${clase}" href="${file(x)}"><small>${texto}</small><b>${escape(x.titulo)} <em>${escape(x.enfasis)}</em></b><span>${escape(x.resumen)}</span></a>` : '';
    return `<footer class="close">
 <p class="saved" data-guardado></p>
 <nav class="pasos" aria-label="Seguir">${paso(antes, 'antes', '← Antes')}${paso(sigue || (s.slug === 'index' ? null : tabs[0]), 'sigue', sigue ? 'Sigue →' : 'Volver a →')}</nav>
 <details class="datos-d"><summary>Copias y datos</summary><div class="datos" data-panel-datos hidden>
  <p class="datos-donde" data-donde></p>
  <div class="datos-acciones">
   <button class="btn" type="button" data-exportar>Descargar copia .json</button>
   <label class="btn">Abrir copia .json<input type="file" accept=".json,application/json" data-importar hidden></label>
   <button class="btn ghost" type="button" data-restablecer>Volver al archivo original</button>
  </div>
 </div></details>
 <div class="close-bottom"><span>Espacio privado: no aparece en buscadores y solo se abre con la palabra clave.</span><a href="/">kevingarzon.com ${arrowRight}</a></div>
</footer>
<div class="toast" popover="manual" data-toast role="status" aria-live="polite"></div>`;
  };
  // El camino, para Inicio: todas las secciones por fase. Desde la primera que ya usa la paleta, las filas toman color.
  const fases = [...new Set(tabs.map(s => s.fase).filter(Boolean))], pincel = tabs.filter(s => !deOrigen(s.slug));
  const mapa = fases.map(fase => `<li class="tramo"><h3>${escape(fase)}</h3><ul>${tabs.filter(s => s.fase === fase).map(s => { const k = pincel.indexOf(s); return `<li><a class="ruta-a${s.activa ? '' : ' espera'}${k >= 0 ? ` color p${k % 5}` : ''}" href="${file(s)}"><span class="ruta-n">${s.num}</span><span class="ruta-t"><b>${escape(s.titulo)} <em>${escape(s.enfasis)}</em></b><span>${escape(s.resumen)}</span></span>${s.activa ? `<span class="ruta-v" data-vista="${s.slug}" aria-hidden="true"></span>` : ''}<span class="ruta-e" ${s.activa ? `data-parada="${s.slug}"` : `data-fecha-seccion="${s.slug}"`}></span></a></li>`; }).join('')}</ul></li>`).join('');
  const pageHead = s => `<section class="page-head${s.activa ? '' : ' espera'}" aria-labelledby="page-t">
  <div><p class="migas"><a href="index.html">Inicio</a> <span aria-hidden="true">/</span> ${escape(s.fase || '')}</p>
  <h1 id="page-t">${escape(s.titulo)} <em>${escape(s.enfasis)}</em></h1>
  <p class="page-que">${escape(s.resumen)}</p></div>
  <details class="avance-d"><summary><span data-avance-corto>${s.activa ? 'Avance' : 'Próximamente'}</span></summary><div class="medidor" data-medidor="${s.slug}"></div></details>
 </section>`;
  const fill = (template, values) => {
    const html = template.replace(/%%([A-Z_]+)%%/g, (_, key) => {
      if (!(key in values)) throw new Error(`Interno: falta ${key}`);
      return values[key];
    });
    if (html.includes('%%')) throw new Error('Interno: plantilla sin resolver');
    return html;
  };
  const templates = {};
  for (const name of ['inicio', 'brief', 'color', 'referentes', 'concepto', 'storyboard', 'produccion', 'ilustracion', 'seccion']) templates[name] = await read(`apps/portfolio/src/interno/${name}.html`);
  const scriptFor = { inicio: 'inicio.js', brief: 'brief.js', color: 'color.js', referentes: 'referentes.js', concepto: 'concepto.js', storyboard: 'storyboard.js', produccion: 'produccion.js', ilustracion: 'ilustracion.js', seccion: 'seccion.js' };
  for (const proyecto of proyectos) {
    const { ruta, alias = [] } = proyecto;
    if (!/^[A-Za-z0-9-]+$/.test(ruta)) throw new Error(`Interno: ruta no válida ${ruta}`);
    const out = path.join(root, 'dist', ruta);
    await mkdir(out, { recursive: true });
    for (const [nombre, css] of Object.entries(estilos)) await atomicWrite(path.join(out, nombre), css);
    for (const script of scripts) await atomicWrite(path.join(out, script), withVersions(await read(`apps/portfolio/src/interno/${script}`)));
    for (const s of tabs) {
      const values = { HEAD: head(s, scriptFor[s.plantilla], proyecto), TOP: '', CAPSULA: capsule(s), ACCESO: acceso, CARGA: carga(s), CIERRE: close(s), AST: asterisk, TEMA: deOrigen(s.slug) ? 'origen' : 'pincel',
        SLUG: s.slug, NUM: s.num, MAPA: `<ol class="ruta">${mapa}</ol>`, PAGE_HEAD: s.slug === 'index' ? '' : pageHead(s), FLECHA: arrowRight,
        INCLUYE: (s.incluye || []).map(text => `<li>${escape(text)}</li>`).join(''),
        NECESITAMOS: (s.necesitamos || []).map(text => `<li>${escape(text)}</li>`).join('') };
      await atomicWrite(path.join(out, file(s)), fill(templates[s.plantilla], values));
    }
    // Alias en minúsculas: redirige con JS para conservar el # (una meta refresh perdería la clave).
    for (const name of alias) {
      if (name === ruta || !/^[a-z0-9-]+$/.test(name)) throw new Error(`Interno: alias no válido ${name}`);
      // En un disco que no distingue mayúsculas (macOS) el alias ES la misma carpeta: ahí no hace falta
      // y escribirlo pisaría las páginas reales. En GitHub Actions (Linux) sí se genera.
      if (await mismaCarpeta(path.join(root, 'dist', name), out)) continue;
      await mkdir(path.join(root, 'dist', name), { recursive: true });
      for (const s of tabs) await atomicWrite(path.join(root, 'dist', name, file(s)), `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta name="referrer" content="no-referrer">
<title>Redirigiendo…</title>
${compartir(proyecto)}<script>location.replace('/${ruta}/${s.slug === 'index' ? '' : file(s)}' + location.hash);</script>
</head>
<body><p><a href="/${ruta}/${s.slug === 'index' ? '' : file(s)}">Continuar</a></p></body>
</html>
`);
    }
  }
}

export async function build() {
  written = new Set();
  const content = JSON.parse(await read('apps/portfolio/content/site.json'));
  const contentEn = { ...content, ...JSON.parse(await read('apps/portfolio/content/site.en.json')) };
  delete contentEn.note;
  const { cases } = JSON.parse(await read('apps/portfolio/content/cases.json'));
  const sections = await readdir(path.join(root, 'apps/portfolio/src/sections'));
  const sectionDir = { es: 'apps/portfolio/src/sections', en: 'apps/portfolio/src/en/sections' };
  const urls = [];

  await mkdir(path.join(root, 'dist'), { recursive: true });
  await copyAssets(path.join(root, 'apps/portfolio/public'), path.join(root, 'dist'));

  // CSS imports must precede all rules.
  const styles = await read('libs/ui/styles/site.css');
  const imports = styles.match(/@import\s+url\([^)]*\);/g) || [];
  const css = imports.join('\n') + '\n' + await read('libs/ui/styles/tokens.css') + styles.replace(/@import\s+url\([^)]*\);/g, '') + '\n' + await read('libs/ui/styles/components.css') + '\n' + await read('libs/ui/styles/wedding.css') + '\n' + await read('libs/ui/styles/v2.css');
  await atomicWrite(path.join(root, 'dist/style.css'), css);

  // Cache busting from file contents: no manual ?v= bumps.
  const versions = { 'style.css': hash(css) };
  for (const script of ['v2.js', 'backgrounds.js', 'wedding-gallery.js']) versions[script] = hash(await read(`apps/portfolio/public/${script}`));
  const versioned = html => html.replace(/(href|src)="(\/?)(style\.css|v2\.js|backgrounds\.js|wedding-gallery\.js)(?:\?v=[^"]*)?"/g, (_, attr, slash, name) => `${attr}="${slash}${name}?v=${versions[name]}"`);

  const render = async (source, file, { indexable = true, lang = 'es' } = {}) => {
    const strings = lang === 'en' ? contentEn : content;
    let html = source;
    for (const section of sections) {
      if (section.endsWith('.html')) html = html.replaceAll(`{{> ${section.slice(0, -5)}}}`, await read(`${sectionDir[lang]}/${section}`));
    }
    if (html.includes('{{> project-nav}}')) html = html.replace('{{> project-nav}}', projectNav(cases, file, lang));
    html = html.replace(/{{(\w+)}}/g, (_, key) => {
      if (!(key in strings)) throw new Error(`Contenido pendiente: ${key}`);
      return escape(strings[key]);
    });
    if (html.includes('{{')) throw new Error('Plantilla sin resolver');
    html = versioned(html);
    if (!indexable) return html;

    // Language switch at the end of the main navigation, pointing to the same page in the other language.
    // Selector segmentado: el idioma actual queda marcado y el otro es un enlace.
    const other = lang === 'es' ? { href: `en/${pagePath(file)}`, code: 'en', label: 'EN', name: 'Read in English' } : { href: `../${pagePath(file)}`, code: 'es', label: 'ES', name: 'Leer en español' };
    const current = lang === 'es' ? { label: 'ES', name: 'Español' } : { label: 'EN', name: 'English' };
    const options = [`<span class="lang-current" aria-current="true"><span class="visually-hidden">${current.name}: </span>${current.label}</span>`, `<a class="lang-switch" href="${other.href}" hreflang="${other.code}" lang="${other.code}" aria-label="${other.name}">${other.label}</a>`];
    if (lang === 'en') options.reverse();
    html = html.replace(/(<nav aria-label="(?:Principal|Main)">[\s\S]*?)(<\/nav>)/, `$1<span class="lang-toggle" data-lang="${lang}" role="group" aria-label="${lang === 'es' ? 'Idioma' : 'Language'}">${options.join('')}</span>$2`);
    if (lang === 'en') html = toParent(html);

    const esUrl = new URL(pagePath(file), content.url).href, enUrl = new URL(`en/${pagePath(file)}`, content.url).href;
    const canonical = lang === 'en' ? enUrl : esUrl;
    urls.push(canonical);
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
    const item = cases.find(entry => entry.file === file);
    const ogFile = item ? item.og : 'assets/og/inicio.jpg';
    const image = new URL(lang === 'en' ? ogFile.replace('assets/og/', 'assets/og/en/') : ogFile, content.url).href;
    const imageAlt = lang === 'en'
      ? (item ? `${item.titleEn || item.title} · ${item.categoryEn || item.category} · Kevin Garzón` : `${content.name}, designer and art director`)
      : (item ? `${item.title} · ${item.category} · Kevin Garzón` : `${content.name}, diseñador y director de arte`);
    const metadata = [
      `<link rel="canonical" href="${escape(canonical)}">`,
      `<link rel="alternate" hreflang="es" href="${escape(esUrl)}">`,
      `<link rel="alternate" hreflang="en" href="${escape(enUrl)}">`,
      `<link rel="alternate" hreflang="x-default" href="${escape(esUrl)}">`,
      `<meta property="og:type" content="${item ? 'article' : 'website'}">`,
      `<meta property="og:site_name" content="${escape(content.name)}">`,
      `<meta property="og:locale" content="${lang === 'en' ? 'en_US' : 'es_CO'}">`,
      `<meta property="og:locale:alternate" content="${lang === 'en' ? 'es_CO' : 'en_US'}">`,
      `<meta property="og:title" content="${title}">`,
      `<meta property="og:description" content="${description}">`,
      `<meta property="og:url" content="${escape(canonical)}">`,
      `<meta property="og:image" content="${escape(image)}">`,
      `<meta property="og:image:width" content="1200">`,
      `<meta property="og:image:height" content="630">`,
      `<meta property="og:image:alt" content="${escape(imageAlt)}">`,
      `<meta name="twitter:card" content="summary_large_image">`
    ];
    if (file === 'index.html') {
      const en = lang === 'en';
      const schema = {
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'Person', '@id': `${content.url}#persona`, name: content.name,
            alternateName: 'Kevin Garzon', url: content.url,
            image: new URL('assets/kevin-retrato.jpg', content.url).href,
            jobTitle: en ? 'Designer and art director' : 'Diseñador y director de arte',
            address: { '@type': 'PostalAddress', addressLocality: 'Bogotá', addressCountry: 'CO' },
            knowsAbout: en ? ['Art direction', 'Visual identity', 'UX/UI design', 'Web design', 'Photography', 'Video'] : ['Dirección de arte', 'Identidad visual', 'Diseño UX/UI', 'Diseño web', 'Fotografía', 'Video'],
            sameAs: [content.behance, content.linkedin, content.instagram, content.photoInstagram, content.flickr] },
          { '@type': 'WebSite', '@id': `${content.url}#website`, url: content.url,
            name: content.name, inLanguage: ['es', 'en'], publisher: { '@id': `${content.url}#persona` } }
        ]
      };
      // Preguntas frecuentes visibles en la portada → FAQPage con el mismo texto.
      const plain = text => text.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&').trim();
      const faq = [...html.matchAll(/<span class="faq-q">([\s\S]*?)<\/span>[\s\S]*?<div class="faq-a"><p>([\s\S]*?)<\/p>/g)];
      if (faq.length) schema['@graph'].push({ '@type': 'FAQPage', '@id': `${canonical}#preguntas`, inLanguage: lang,
        mainEntity: faq.map(([, question, answer]) => ({ '@type': 'Question', name: plain(question), acceptedAnswer: { '@type': 'Answer', text: plain(answer) } })) });
      metadata.push(`<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`);
    }
    return html.replace('</head>', metadata.join('\n') + '\n</head>');
  };

  await atomicWrite(path.join(root, 'dist/index.html'), await render(await read('apps/portfolio/src/index.html'), 'index.html'));
  for (const file of await readdir(path.join(root, 'apps/portfolio/src/pages'))) {
    if (file.endsWith('.html')) await atomicWrite(path.join(root, 'dist', file), await render(await read(`apps/portfolio/src/pages/${file}`), file));
  }
  await mkdir(path.join(root, 'dist/en'), { recursive: true });
  await atomicWrite(path.join(root, 'dist/en/index.html'), await render(await read('apps/portfolio/src/en/index.html'), 'index.html', { lang: 'en' }));
  for (const file of await readdir(path.join(root, 'apps/portfolio/src/en/pages'))) {
    if (file.endsWith('.html')) await atomicWrite(path.join(root, 'dist/en', file), await render(await read(`apps/portfolio/src/en/pages/${file}`), file, { lang: 'en' }));
  }
  // GitHub Pages serves 404.html for unknown paths; it stays out of the sitemap and the index.
  await atomicWrite(path.join(root, 'dist/404.html'), await render(await read('apps/portfolio/src/404.html'), '404.html', { indexable: false }));
  await buildInterno();
  await atomicWrite(path.join(root, 'dist/robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap.xml', content.url).href}\n`);
  await atomicWrite(path.join(root, 'dist/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(url => `  <url><loc>${escape(url)}</loc></url>`).join('\n')}\n</urlset>\n`);
  await prune(path.join(root, 'dist'));
  console.log('Build listo: dist/');
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
