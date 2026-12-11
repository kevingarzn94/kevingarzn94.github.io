// Carga inicial de un espacio de proyecto en Supabase (una vez, desde este computador).
//   node scripts/interno-carga.mjs [--ruta <Ruta>] [--reemplazar] [--con-copia archivo.json] [--sin-medios]
// Lee la llave secreta de .env, crea la clave del proyecto (solo en private/), sube la semilla de
// private/interno/<ruta>/datos-local.json (y su copia original, para «Volver a la original») y las imágenes de
// private/interno/<ruta>/media/ al bucket privado. Si el proyecto ya tiene datos, se detiene salvo --reemplazar.
// --con-copia: sube en vez de la semilla una copia .json descargada del espacio (con ediciones locales).
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { configuracion, secreta, claveProyecto, hashClave, carpetaProyecto, pedir, tipoDe, BUCKET } from './interno-nube.mjs';
import { docAFilas, TABLAS } from '../apps/portfolio/src/interno/filas.js';

const args = process.argv.slice(2);
const opcion = nombre => { const i = args.indexOf(nombre); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : null; };
const { url, proyectos } = await configuracion();
const ruta = opcion('--ruta') || proyectos[0].ruta;
if (!proyectos.some(p => p.ruta === ruta)) throw new Error(`La ruta ${ruta} no está en interno.json`);
const secret = await secreta();
const S = { apikey: secret };
const falla = (paso, r) => { throw new Error(`${paso}: ${r.status} ${r.texto.slice(0, 300)}`); };

const semilla = JSON.parse(await readFile(path.join(carpetaProyecto(ruta), 'datos-local.json'), 'utf8'));
const copia = opcion('--con-copia');
const doc = copia ? JSON.parse(await readFile(path.resolve(copia), 'utf8')) : structuredClone(semilla);
delete doc.conflictos; delete doc.actualizado;

// 1. Proyecto y clave (solo el hash va a la base).
const clave = await claveProyecto(ruta, { crear: true });
let r = await pedir(url, '/rest/v1/proyectos?on_conflict=ruta', { metodo: 'POST', cabeceras: { ...S, Prefer: 'resolution=merge-duplicates,return=representation' }, cuerpo: [{ ruta, clave_hash: hashClave(clave) }] });
if (!r.ok) falla('Proyecto', r);
const pid = r.json[0].id;

// 2. ¿Ya hay datos?
r = await pedir(url, `/rest/v1/contenido?proyecto_id=eq.${pid}&select=clave&limit=1`, { cabeceras: S });
if (!r.ok) falla('Lectura', r);
if (r.json.length && !opcion('--reemplazar')) {
  console.log(`El proyecto ${ruta} ya tiene datos en la base. Nada cambió. Para reemplazarlos: --reemplazar (haz antes npm run respaldo).`);
  process.exit(0);
}
if (r.json.length) for (const t of TABLAS) { const b = await pedir(url, `/rest/v1/${t}?proyecto_id=eq.${pid}`, { metodo: 'DELETE', cabeceras: S }); if (!b.ok) falla(`Borrar ${t}`, b); }
// Al reemplazar también se vacían las imágenes de notas (las fotos y referentes se vuelven a subir abajo).
if (opcion('--reemplazar')) {
  const l = await pedir(url, `/storage/v1/object/list/${BUCKET}`, { metodo: 'POST', cabeceras: S, cuerpo: { prefix: `${pid}/notas`, limit: 1000 } });
  const notas = (l.json || []).filter(o => o.id).map(o => `${pid}/notas/${o.name}`);
  if (notas.length) { const b = await pedir(url, `/storage/v1/object/${BUCKET}`, { metodo: 'DELETE', cabeceras: S, cuerpo: { prefixes: notas } }); if (!b.ok) falla('Borrar imágenes de notas', b); }
  console.log(`Imágenes de notas borradas: ${notas.length}`);
}

// 3. Datos, fila por fila, más la copia original.
const filas = docAFilas(doc);
filas.contenido.push({ seccion: 'sistema', clave: 'original', valor: semilla, orden: 0 });
const cuenta = {};
for (const t of TABLAS) {
  if (!filas[t].length) continue;
  const s = await pedir(url, `/rest/v1/${t}`, { metodo: 'POST', cabeceras: { ...S, Prefer: 'return=minimal' }, cuerpo: filas[t].map(f => ({ ...f, proyecto_id: pid })) });
  if (!s.ok) falla(`Subir ${t}`, s);
  cuenta[t] = filas[t].length;
}

// 4. Imágenes al bucket privado: <pid>/media/<carpeta>/<archivo>.
let imagenes = 0;
if (!opcion('--sin-medios')) {
  const media = path.join(carpetaProyecto(ruta), 'media');
  for (const carpeta of await readdir(media, { withFileTypes: true }).catch(() => [])) {
    if (!carpeta.isDirectory()) continue;
    for (const archivo of await readdir(path.join(media, carpeta.name))) {
      const tipo = tipoDe(archivo);
      if (!tipo) continue;
      const bytes = await readFile(path.join(media, carpeta.name, archivo));
      const s = await pedir(url, `/storage/v1/object/${BUCKET}/${pid}/media/${carpeta.name}/${archivo}`, { metodo: 'POST', cabeceras: { ...S, 'x-upsert': 'true' }, cuerpo: new Uint8Array(bytes), tipo });
      if (!s.ok) falla(`Imagen ${carpeta.name}/${archivo}`, s);
      imagenes += 1;
    }
  }
}
console.log(`Listo: ${ruta} cargado${copia ? ' (desde la copia)' : ' (semilla limpia)'}.`);
console.log('Filas:', cuenta, '· imágenes:', imagenes);
console.log(`Link (también en private/interno/${ruta}/nube.json): https://kevingarzon.com/${ruta}/#k=${clave}`);
