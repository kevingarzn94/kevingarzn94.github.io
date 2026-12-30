// Resumen de lo que la pareja y el equipo escribieron en el espacio, para retomar el trabajo desde ahí.
//   npm run interno:novedades [-- --ruta <Ruta>] [--desde AAAA-MM-DD] [--local]
// Solo lee. Guarda private/interno/<ruta>/NOVEDADES.md (nunca al repo). --local usa datos-local.json.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { root, configuracion, secreta, idProyecto, pedir } from './interno-nube.mjs';
import { filasADoc, TABLAS } from '../apps/portfolio/src/interno/filas.js';
import { novedades, textoDe, partes } from '../apps/portfolio/src/interno/novedades.js';

const args = process.argv.slice(2), opcion = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const { url, proyectos } = await configuracion(), ruta = opcion('--ruta') || proyectos[0].ruta, desde = opcion('--desde') || '';
if (!/^[A-Za-z0-9-]+$/.test(ruta)) throw new Error('Ruta no válida');
const carpeta = path.join(root, 'private/interno', ruta);
let d;
if (args.includes('--local')) d = JSON.parse(await readFile(path.join(carpeta, 'datos-local.json'), 'utf8'));
else {
  const C = { apikey: await secreta() }, pid = await idProyecto(url, C, ruta), filas = {};
  for (const t of TABLAS) { const r = await pedir(url, `/rest/v1/${t}?proyecto_id=eq.${pid}&select=*`, { cabeceras: C }); if (!r.ok) throw new Error(`${t}: ${r.status}`); filas[t] = r.json; }
  filas.contenido = filas.contenido.filter(f => f.seccion !== 'sistema'); d = filasADoc(filas);
}
const qs = (d.preguntas?.lista || []).filter(q => !q.apagado), xs = novedades(d).filter(x => x.cuando >= desde), todo = partes(d), linea = t => String(t).replace(/\s+/g, ' ');
const md = [`# Novedades de ${ruta}`, '', `Leído: ${new Date().toISOString()}${desde ? ` · desde ${desde}` : ''}`, '',
  '## Respuestas', '', ...qs.filter(q => q.resp).map(q => `- **${q.titulo}**\n  ${linea(textoDe(q.resp))} (${q.resp.por}, ${q.resp.cuando.slice(0, 10)})`), '',
  '## Sin responder', '', ...qs.filter(q => !q.resp).map(q => `- ${q.titulo}`), '',
  '## Apagado: no va', '', ...todo.filter(p => p.x.apagado).map(p => `- ${linea(p.nombre)} (${p.x.apagado.por}) \`${p.clave}\``), '',
  '## Marcado como listo', '', ...todo.filter(p => p.x.listo).map(p => `- ${linea(p.nombre)} (${p.x.listo.por}) \`${p.clave}\``), '',
  '## Cambios y comentarios, del más reciente al más antiguo', '', ...xs.map(x => `- ${x.cuando.slice(0, 16).replace('T', ' ')} · ${x.por} ${x.que} ${linea(x.titulo)}${x.texto ? `: «${linea(x.texto)}»` : ''} \`${x.clave}\``), ''].join('\n');
await writeFile(path.join(carpeta, 'NOVEDADES.md'), md);
console.log(`${qs.filter(q => q.resp).length} de ${qs.length} respuestas · ${xs.length} novedades · private/interno/${ruta}/NOVEDADES.md`);
