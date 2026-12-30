// Suma a un espacio que ya se está usando lo nuevo de private/interno/<ruta>/datos-local.json, sin borrar nada.
//   node scripts/interno-agregar.mjs [--ruta <Ruta>] [--medios carpeta,carpeta] [--aplicar]
// Sin --aplicar solo muestra lo que haría. Por cada fila de contenido y de fechas:
// · no existe en la base → se agrega; · existe y nadie la tocó (igual a la copia original) → se actualiza;
// · alguien la editó → se deja como está y se avisa. Notas, votos, historial y avances no se tocan nunca.
// Antes de --aplicar: npm run respaldo. Publicar primero el código que sabe leer las secciones nuevas.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { configuracion, secreta, carpetaProyecto, idProyecto, pedir, tipoDe, BUCKET } from './interno-nube.mjs';
import { docAFilas, claveDe, llavesDe } from '../apps/portfolio/src/interno/filas.js';
import { canon } from '../apps/portfolio/src/interno/fusion.js';

const args = process.argv.slice(2);
const opcion = n => { const i = args.indexOf(n); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : null; };
const aplicar = Boolean(opcion('--aplicar'));
const { url, proyectos } = await configuracion();
const ruta = opcion('--ruta') || proyectos[0].ruta;
const S = { apikey: await secreta() };
const pid = await idProyecto(url, S, ruta);
const falla = (paso, r) => { throw new Error(`${paso}: ${r.status} ${r.texto.slice(0, 200)}`); };
const semilla = JSON.parse(await readFile(path.join(carpetaProyecto(ruta), 'datos-local.json'), 'utf8'));
const nuevas = docAFilas(semilla);
const valorDe = { contenido: f => canon(f.valor), fechas: f => canon(f.datos) };
let original = null;
const subir = {};
for (const tabla of ['contenido', 'fechas']) {
  const r = await pedir(url, `/rest/v1/${tabla}?proyecto_id=eq.${pid}&select=*&limit=1000`, { cabeceras: S });
  if (!r.ok) falla(`Leer ${tabla}`, r);
  if (tabla === 'contenido') original = r.json.find(f => f.seccion === 'sistema' && f.clave === 'original')?.valor;
  if (!original) throw new Error('No hay copia original en la base: no se puede saber qué editaron. Nada cambió.');
  const indice = filas => new Map(filas.map(f => [claveDe[tabla](f), f]));
  const vivas = indice(r.json), antes = indice(docAFilas(original)[tabla]);
  const plan = { agregar: [], actualizar: [], conservar: [] };
  for (const f of nuevas[tabla]) {
    const k = claveDe[tabla](f), viva = vivas.get(k), v = valorDe[tabla];
    if (!viva) plan.agregar.push(f);
    else if (v(viva) === v(f)) continue;
    else if (antes.has(k) && v(viva) === v(antes.get(k))) plan.actualizar.push(f);
    else plan.conservar.push(f);
  }
  subir[tabla] = [...plan.agregar, ...plan.actualizar];
  for (const [que, filas] of Object.entries(plan)) console.log(`${tabla} · ${que}: ${filas.length}${filas.length ? ` (${filas.map(claveDe[tabla]).join(', ')})` : ''}`);
}
const media = path.join(carpetaProyecto(ruta), 'media'), archivos = [], usadas = JSON.stringify(semilla); // solo lo que el documento usa
for (const carpeta of String(opcion('--medios') || '').split(',').filter(c => /^[\w-]+$/.test(c) && c !== 'true')) for (const a of await readdir(path.join(media, carpeta))) if (tipoDe(a) && usadas.includes(`media/${carpeta}/${a}`)) archivos.push([carpeta, a]);
console.log(`imágenes: ${archivos.length}`);
if (!aplicar) { console.log('Solo se mostró el plan. Para hacerlo: --aplicar (antes, npm run respaldo).'); process.exit(0); }
for (const [carpeta, a] of archivos) {
  const r = await pedir(url, `/storage/v1/object/${BUCKET}/${pid}/media/${carpeta}/${a}`, { metodo: 'POST', cabeceras: { ...S, 'x-upsert': 'true' }, cuerpo: new Uint8Array(await readFile(path.join(media, carpeta, a))), tipo: tipoDe(a) });
  if (!r.ok) falla(`Imagen ${carpeta}/${a}`, r);
}
subir.contenido.push({ seccion: 'sistema', clave: 'original', valor: semilla, orden: 0 });
for (const [tabla, filas] of Object.entries(subir)) {
  if (!filas.length) continue;
  const r = await pedir(url, `/rest/v1/${tabla}?on_conflict=proyecto_id,${llavesDe[tabla].join(',')}`, { metodo: 'POST', cabeceras: { ...S, Prefer: 'resolution=merge-duplicates,return=minimal' }, cuerpo: filas.map(f => ({ ...f, proyecto_id: pid })) });
  if (!r.ok) falla(`Subir ${tabla}`, r);
}
console.log('Listo.');
