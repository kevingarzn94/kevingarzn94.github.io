import assert from 'node:assert/strict';
import { readFile, access, readdir } from 'node:fs/promises';
import path from 'node:path';
import { build, root, internoConfig, mismaCarpeta } from './build.mjs';
await build();
const dist = path.join(root,'dist');
const pages = (await readdir(dist)).filter(file => file.endsWith('.html') && file !== '404.html');
// Cada página existe en español (raíz) y en inglés (/en/); se validan ambas.
const enPages = (await readdir(path.join(dist, 'en'))).filter(file => file.endsWith('.html'));
assert.deepEqual([...enPages].sort(), [...pages].sort(), 'Cada página en español tiene su versión en inglés');
const entries = [...pages.map(file => ({ file, rel: file, lang: 'es' })), ...enPages.map(file => ({ file, rel: `en/${file}`, lang: 'en' }))];
const { cases } = JSON.parse(await readFile(path.join(root, 'apps/portfolio/content/cases.json'), 'utf8'));
const idMap = new Map();
for (const { file, rel, lang } of entries) {
  const html = await readFile(path.join(dist,rel),'utf8');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(x => x[1]);
  idMap.set(rel,new Set(ids));
  assert.equal(new Set(ids).size,ids.length,`${rel}: IDs duplicados`);
  assert.equal((html.match(/<h1(?:\s[^>]*)?>/g)||[]).length,1,`${rel}: h1 único`);
  assert(html.includes(`<html lang="${lang}">`), `${rel}: idioma`);
  const esUrl = `https://kevingarzon.com/${file === 'index.html' ? '' : file}`, enUrl = `https://kevingarzon.com/en/${file === 'index.html' ? '' : file}`;
  assert(html.includes(`<link rel="alternate" hreflang="es" href="${esUrl}">`) && html.includes(`<link rel="alternate" hreflang="en" href="${enUrl}">`), `${rel}: hreflang`);
  assert(/class="lang-switch" href="[^"]+"/.test(html), `${rel}: selector de idioma`);
  assert(html.includes('name="robots" content="index, follow, max-image-preview:large"'));
  assert(!/noindex|nofollow/.test(html.match(/<head>[\s\S]*?<\/head>/)[0]), `${rel}: indexación bloqueada`);
  const canonical = lang === 'en' ? enUrl : esUrl;
  assert(html.includes(`<link rel="canonical" href="${canonical}">`), `${rel}: canonical`);
  assert(html.includes(`<meta property="og:url" content="${canonical}">`));
  const ogImage = html.match(/<meta property="og:image" content="https:\/\/kevingarzon\.com\/([^"]+)">/)?.[1];
  assert(ogImage, `${rel}: og:image`);
  await access(path.join(dist, ogImage));
  assert(html.includes('name="twitter:card" content="summary_large_image"'), `${rel}: twitter:card`);
  if (file !== 'index.html') {
    assert(cases.some(item => item.file === file), `${rel}: falta en content/cases.json`);
    assert(/class="av-next-card" href="proyecto-[^"]+"/.test(html) && /class="av-next-prev" href="proyecto-[^"]+"/.test(html), `${rel}: navegación anterior/siguiente`);
  }
  for (const image of html.matchAll(/<img\b[^>]*>/g)) assert(/\bsrc="[^"]+"/.test(image[0]), `${rel}: imagen sin src ${image[0].slice(0, 80)}`);
  assert((await readFile(path.join(dist, 'sitemap.xml'), 'utf8')).includes(`<loc>${canonical}</loc>`));
  assert(!/{{/.test(html),`${rel}: plantilla pendiente`);
  assert(!/Prodesa|prodesa-|\bdownload(?:=|\s|>)/i.test(html),`${rel}: contenido retirado`);
  assert(!/Grecia|30\s*millones|4[.,]29/.test(html),`${rel}: plan privado`);
  for (const image of html.matchAll(/<img\b[^>]*>/g)) assert(/alt="[^"]*"/.test(image[0]));
  const social = html.match(/<div class="social-links">([\s\S]*?)<\/div>/)?.[1] || '';
  assert.equal((social.match(/class="social-icon"/g)||[]).length,5,`${rel}: iconos de contacto`);
}
for (const { file, rel } of entries) {
  const html=await readFile(path.join(dist,rel),'utf8');
  for(const m of html.matchAll(/(?:src|href|poster)="([^"]+)"/g)) {
    if (/^(?:https?:|data:|mailto:)/.test(m[1])) continue;
    const [resourceQ,hash]=m[1].split('#');
    const resource=resourceQ.split('?')[0];
    let target=path.posix.normalize(path.posix.join(path.posix.dirname(rel), resource || file));
    if (resource.endsWith('/') || target === '.' || target === 'en') target = path.posix.join(target === '.' ? '' : target, 'index.html');
    await access(path.join(dist,target));
    if(hash && idMap.has(target)) assert(idMap.get(target).has(hash),`${rel}: enlace roto ${m[1]}`);
  }
}
assert.equal(pages.length,9,'Inicio y ocho proyectos');
assert.equal(cases.length, 8, 'content/cases.json: ocho casos');
const notFound = await readFile(path.join(dist, '404.html'), 'utf8');
assert(notFound.includes('name="robots" content="noindex"'), '404: noindex');
for (const m of notFound.matchAll(/(?:src|href)="([^"]+)"/g)) if (!/^(?:https?:|#)/.test(m[1])) { assert(m[1].startsWith('/'), `404: ruta relativa ${m[1]}`); await access(path.join(dist, m[1].split(/[?#]/)[0] === '/' ? 'index.html' : m[1].split(/[?#]/)[0])); }
assert(!(await readFile(path.join(dist, 'sitemap.xml'), 'utf8')).includes('404'), '404 fuera del sitemap');
assert(!(await readdir(path.join(dist,'assets'))).some(file=>file.startsWith('prodesa-')));
const css=await readFile(path.join(dist,'style.css'),'utf8');
assert(!/@import/.test(css),'No cargar fuentes externas');
console.log(`OK: ${pages.length} páginas en español y ${enPages.length} en inglés, enlaces entre proyectos, recursos, privacidad, iconos y contenido retirado.`);


const robots = await readFile(path.join(dist, 'robots.txt'), 'utf8');
assert(robots.includes('Allow: /') && !robots.includes('Disallow: /'));
assert(robots.includes('Sitemap: https://kevingarzon.com/sitemap.xml'));
const sitemap = await readFile(path.join(dist, 'sitemap.xml'), 'utf8');
assert.equal((sitemap.match(/<loc>/g) || []).length, entries.length);
const home = await readFile(path.join(dist, 'index.html'), 'utf8');
const schema = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
assert.equal(schema['@graph'][0].name, 'Kevin Garzón');
assert.equal(schema['@graph'][0].url, 'https://kevingarzon.com/');
console.log('OK: indexación, canonical, sitemap y datos estructurados.');

// Espacios privados de proyecto (content/interno.json → proyectos): noindex, fuera del sitemap y de robots.txt,
// sin enlaces desde el portafolio y sin imágenes ni datos de ninguna pareja en el repositorio.
const { proyectos, tabs } = await internoConfig();
assert(tabs.length >= 1 && tabs[0].slug === 'index', 'interno.json: Inicio es la primera pestaña visible');
assert(!(await readdir(dist)).includes('interno'), 'dist: sin la ruta genérica antigua /interno/');
const rutas = proyectos.flatMap(p => [p.ruta, ...(p.alias || [])]);
let internas = 0;
for (const { ruta, alias = [], vista } of proyectos) {
  const dir = path.join(dist, ruta);
  const files = await readdir(dir);
  assert(files.every(file => /\.(?:html|css|js)$/.test(file)), `dist/${ruta}: solo HTML, CSS y JS (${files.join(', ')})`);
  const pages = files.filter(file => file.endsWith('.html'));
  assert.deepEqual(pages.sort(), tabs.map(s => `${s.slug}.html`).sort(), `dist/${ruta}: solo las pestañas visibles`);
  for (const file of pages) {
    const html = await readFile(path.join(dir, file), 'utf8');
    const head = html.match(/<head>[\s\S]*?<\/head>/)[0];
    const rel = `${ruta}/${file}`;
    assert(head.includes('<meta name="robots" content="noindex, nofollow, noarchive">'), `${rel}: noindex`);
    assert(head.includes('<meta name="referrer" content="no-referrer">'), `${rel}: no-referrer`);
    assert(!/rel="canonical"|hreflang|application\/ld\+json/.test(head), `${rel}: sin canonical, hreflang ni datos estructurados`);
    // La miniatura al compartir es opcional, pública y vive fuera del repositorio.
    if (vista) assert.match(head, /<meta property="og:image" content="https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/vistas\/[a-f0-9]{24}">/, `${rel}: miniatura del bucket público`);
    else assert(!/property="og:|twitter:/.test(head), `${rel}: sin og:`);
    assert(!html.includes('lang-switch') && !html.includes('lang-toggle') && !html.includes('style.css'), `${rel}: sin selector de idioma ni estilos del portafolio`);
    assert(!/{{|%%/.test(html), `${rel}: plantilla pendiente`);
    assert(!/<img\b|data:image|<video\b|<picture\b/i.test(html), `${rel}: sin imágenes`);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(x => x[1]);
    assert.equal(new Set(ids).size, ids.length, `${rel}: IDs duplicados`);
    assert.equal((html.match(/<h1(?:\s[^>]*)?>/g) || []).length, 1, `${rel}: h1 único`);
    assert(html.includes('paula &amp; kevin'), `${rel}: wordmark del espacio`);
    assert.equal((html.match(/data-avance="/g) || []).length, tabs.length, `${rel}: cápsula con las pestañas visibles`);
    for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      if (/^(?:https?:|#)/.test(m[1])) continue;
      const resource = m[1].split(/[?#]/)[0];
      await access(resource.startsWith('/') ? path.join(dist, resource === '/' ? 'index.html' : resource) : path.join(dir, resource));
    }
    internas++;
  }
  for (const name of alias) {
    if (await mismaCarpeta(path.join(dist, name), dir)) { console.log(`Nota: disco sin distinción de mayúsculas; /${name}/ es la misma carpeta que /${ruta}/ (el alias se genera en GitHub Actions).`); continue; }
    for (const s of tabs) {
      const html = await readFile(path.join(dist, name, `${s.slug}.html`), 'utf8');
      assert(html.includes('noindex') && html.includes(`location.replace('/${ruta}/`) && html.includes('+ location.hash'), `${name}/${s.slug}.html: redirige a /${ruta}/ conservando el #`);
    }
  }
}
for (const ruta of rutas) {
  assert(!sitemap.includes(`/${ruta}/`), `sitemap: sin /${ruta}/`);
  assert(!robots.includes(ruta), `robots.txt: no nombra /${ruta}/`);
}
for (const rel of [...entries.map(e => e.rel), '404.html']) {
  const html = await readFile(path.join(dist, rel), 'utf8');
  for (const ruta of rutas) assert(!new RegExp(`(?:href|src|action)="[^"]*/?${ruta}/`, 'i').test(html) && !html.includes(`/${ruta}/`), `${rel}: no enlaza ni nombra /${ruta}/`);
}
// Fuentes del espacio: sin imágenes incrustadas ni referencias a fotos (las fotos viven en el bucket privado).
const internoSources = ['apps/portfolio/content/interno.json', 'libs/ui/styles/interno.css', 'libs/ui/styles/interno-origen.css', 'libs/ui/styles/interno-comun.css',
  ...(await readdir(path.join(root, 'apps/portfolio/src/interno'))).map(file => `apps/portfolio/src/interno/${file}`)];
for (const source of internoSources) {
  const text = await readFile(path.join(root, source), 'utf8');
  assert(!/data:image|<img\b|\.(?:jpe?g|png|webp|gif|heic|avif)\b/i.test(text), `${source}: sin imágenes`);
  assert(!/\.innerHTML\s*=|insertAdjacentHTML|outerHTML\s*=|document\.write/.test(text), `${source}: datos con nodos y textContent, no innerHTML`);
}
// Secretos: la llave secreta de Supabase no puede estar en ningún archivo versionable ni en dist/.
{
  const { execFileSync } = await import('node:child_process');
  let archivos = [];
  try { archivos = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: root }).toString().split('\0').filter(Boolean); } catch { /* sin git: se revisan dist y fuentes del espacio */ }
  const revisar = [...archivos, ...(await readdir(path.join(root, 'dist'), { recursive: true })).map(f => path.join('dist', f))];
  for (const archivo of revisar) {
    if (/\.(png|jpe?g|webp|gif|mp4|pdf|ico|woff2?)$/i.test(archivo)) continue;
    const texto = await readFile(path.join(root, archivo), 'utf8').catch(() => '');
    assert.ok(!/sb_secret_[\w-]{8,}/.test(texto), `${archivo}: contiene una llave secreta de Supabase`);
    assert.ok(!/eyJhbGciOi[\w-]{20,}\.[\w-]{20,}/.test(texto) || archivo.startsWith('dist/') === false && !/service_role/.test(texto), `${archivo}: parece contener un JWT de servicio`);
  }
  for (const archivo of archivos) assert.ok(!/^\.env($|\.)(?!example$)/.test(archivo), `${archivo}: .env no se versiona`);
  const { nube } = JSON.parse(await readFile(path.join(root, 'apps/portfolio/content/interno.json'), 'utf8'));
  if (nube) assert.match(nube.llave, /^sb_publishable_/, 'interno.json: la llave debe ser la publicable');
}
console.log(`OK: espacios de proyecto, ${internas} páginas privadas en ${proyectos.length} ruta(s) (noindex, fuera del sitemap y de robots.txt, sin enlaces públicos ni imágenes).`);
