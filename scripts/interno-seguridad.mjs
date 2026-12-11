// Pruebas de seguridad del espacio privado contra Supabase (sin tocar datos reales: solo intenta leer,
// y las escrituras que prueba deben ser rechazadas). Sale con código 1 si alguna falla.
//   npm run interno:seguridad [-- --ruta <Ruta>]
import { configuracion, claveProyecto, pedir, BUCKET } from './interno-nube.mjs';
import { TABLAS } from '../apps/portfolio/src/interno/filas.js';
import { randomBytes, randomUUID } from 'node:crypto';

const args = process.argv.slice(2);
const { url, llave, proyectos } = await configuracion();
const ruta = args.includes('--ruta') ? args[args.indexOf('--ruta') + 1] : proyectos[0].ruta;
const clave = await claveProyecto(ruta);
const resultados = [];
const prueba = (nombre, ok, detalle = '') => resultados.push({ ok, nombre, detalle });
const vacio = r => r.ok && Array.isArray(r.json) && r.json.length === 0;
const negado = r => !r.ok || (Array.isArray(r.json) && r.json.length === 0);

// Control positivo: con la clave correcta sí hay datos (si no, las demás pruebas no dirían nada).
const P = { apikey: llave, 'x-clave': clave };
const eco = await pedir(url, '/rest/v1/rpc/clave_enviada', { metodo: 'POST', cabeceras: P, cuerpo: {} });
prueba('PostgREST ve la cabecera x-clave (request.headers)', eco.ok && eco.json === clave, `HTTP ${eco.status}`);
const pid = (await pedir(url, '/rest/v1/rpc/proyecto_actual', { metodo: 'POST', cabeceras: P, cuerpo: {} })).json;
prueba('Con la clave correcta abre el proyecto', typeof pid === 'string' && pid.length === 36);
// Una foto cualquiera del proyecto, listada con la clave correcta (no se nombra ninguna aquí).
const carpeta = await pedir(url, `/storage/v1/object/list/${BUCKET}`, { metodo: 'POST', cabeceras: P, cuerpo: { prefix: `${pid}/media/fotos`, limit: 1 } });
const FOTO = `${pid}/media/fotos/${carpeta.json?.[0]?.name}`;
prueba('Con la clave correcta se lista el bucket', carpeta.ok && carpeta.json?.length === 1);
const conDatos = await pedir(url, '/rest/v1/contenido?select=seccion,clave&limit=5', { cabeceras: P });
prueba('Con la clave correcta se leen datos', conDatos.ok && conDatos.json.length > 0);
const firmado = await pedir(url, `/storage/v1/object/sign/${BUCKET}`, { metodo: 'POST', cabeceras: P, cuerpo: { expiresIn: 60, paths: [FOTO] } });
const urlFirmada = firmado.json?.[0]?.signedURL;
prueba('Con la clave correcta se firma una foto', Boolean(urlFirmada), firmado.texto.slice(0, 120));
if (urlFirmada) {
  const foto = await fetch(`${url}/storage/v1${urlFirmada}`);
  prueba('La URL firmada entrega la foto', foto.ok && (foto.headers.get('content-type') || '').startsWith('image/'));
}
const caducada = await pedir(url, `/storage/v1/object/sign/${BUCKET}`, { metodo: 'POST', cabeceras: P, cuerpo: { expiresIn: 1, paths: [FOTO] } });
if (caducada.json?.[0]?.signedURL) {
  await new Promise(r => setTimeout(r, 2500));
  const tarde = await fetch(`${url}/storage/v1${caducada.json[0].signedURL}`);
  prueba('Una URL firmada caducada ya no entrega la foto', !tarde.ok, `HTTP ${tarde.status}`);
}

// Sin clave, con clave equivocada, con clave corta y solo con la llave publicable: nada.
const escenarios = {
  'solo la llave publicable': { apikey: llave },
  'clave equivocada': { apikey: llave, 'x-clave': randomBytes(32).toString('base64url') },
  'clave casi igual': { apikey: llave, 'x-clave': clave.slice(0, -1) + (clave.at(-1) === 'A' ? 'B' : 'A') },
  'clave corta': { apikey: llave, 'x-clave': 'abc' },
  'clave de 31 caracteres': { apikey: llave, 'x-clave': clave.slice(0, 31) },
  'clave en minúsculas': { apikey: llave, 'x-clave': clave.toLowerCase() === clave ? clave.toUpperCase() : clave.toLowerCase() }
};
for (const [nombre, C] of Object.entries(escenarios)) {
  const id = await pedir(url, '/rest/v1/rpc/proyecto_actual', { metodo: 'POST', cabeceras: C, cuerpo: {} });
  prueba(`${nombre}: no identifica el proyecto`, id.ok && id.json === null, id.texto.slice(0, 80));
  for (const t of TABLAS) {
    const r = await pedir(url, `/rest/v1/${t}?select=*&limit=1`, { cabeceras: C });
    prueba(`${nombre}: ${t} vacía`, vacio(r), `HTTP ${r.status}`);
  }
  const s = await pedir(url, `/storage/v1/object/sign/${BUCKET}`, { metodo: 'POST', cabeceras: C, cuerpo: { expiresIn: 60, paths: [FOTO] } });
  prueba(`${nombre}: no firma fotos`, !s.json?.[0]?.signedURL, `HTTP ${s.status}`);
  const l = await pedir(url, `/storage/v1/object/list/${BUCKET}`, { metodo: 'POST', cabeceras: C, cuerpo: { prefix: `${pid}/media/fotos`, limit: 10 } });
  prueba(`${nombre}: no lista el bucket`, negado(l), `HTTP ${l.status}`);
  const d = await fetch(`${url}/storage/v1/object/authenticated/${BUCKET}/${FOTO}`, { headers: C });
  prueba(`${nombre}: no descarga fotos`, !d.ok, `HTTP ${d.status}`);
  const up = await pedir(url, `/storage/v1/object/${BUCKET}/${pid}/notas/prueba-intrusa`, { metodo: 'POST', cabeceras: { ...C, 'x-upsert': 'true' }, cuerpo: new Uint8Array([82, 73, 70, 70]), tipo: 'image/webp' });
  prueba(`${nombre}: no sube imágenes a notas/`, !up.ok, `HTTP ${up.status}`);
  const n = await pedir(url, '/rest/v1/notas', { metodo: 'POST', cabeceras: { ...C, Prefer: 'return=minimal' }, cuerpo: [{ proyecto_id: pid, id: 'prueba-intrusa', hilo: 'x', datos: {} }] });
  prueba(`${nombre}: no puede escribir`, !n.ok, `HTTP ${n.status}`);
}
// Sin ninguna llave: la API ni responde.
const sinLlave = await pedir(url, '/rest/v1/contenido?select=*', { cabeceras: {} });
prueba('Sin llave: rechazado', !sinLlave.ok, `HTTP ${sinLlave.status}`);
// Bucket privado: no hay URL pública.
const publica = await fetch(`${url}/storage/v1/object/public/${BUCKET}/${FOTO}`);
prueba('El bucket no es público', !publica.ok, `HTTP ${publica.status}`);
// Aun con la clave correcta: no se ve la tabla de proyectos (ni hashes), no se escribe en otro proyecto,
// no se borra historial y no se sube nada fuera de notas/.
const proy = await pedir(url, '/rest/v1/proyectos?select=*', { cabeceras: P });
prueba('Con clave: la tabla de proyectos no se lee', negado(proy), `HTTP ${proy.status}`);
const ajeno = await pedir(url, '/rest/v1/notas', { metodo: 'POST', cabeceras: { ...P, Prefer: 'return=minimal' }, cuerpo: [{ proyecto_id: randomUUID(), id: 'prueba-ajena', hilo: 'x', datos: {} }] });
prueba('Con clave: no escribe en otro proyecto', !ajeno.ok, `HTTP ${ajeno.status}`);
const hist = await pedir(url, '/rest/v1/historial?id=neq.__nada__', { metodo: 'DELETE', cabeceras: { ...P, Prefer: 'return=representation' } });
prueba('Con clave: el historial no se borra', !hist.ok || (Array.isArray(hist.json) && hist.json.length === 0), `HTTP ${hist.status}`);
const media = await pedir(url, `/storage/v1/object/${BUCKET}/${pid}/media/fotos/intrusa.webp`, { metodo: 'POST', cabeceras: { ...P, 'x-upsert': 'true' }, cuerpo: new Uint8Array([82, 73, 70, 70]), tipo: 'image/webp' });
prueba('Con clave: no reemplaza fotos ni referentes', !media.ok, `HTTP ${media.status}`);

// Storage ve la cabecera en sus políticas: con la clave correcta sube a notas/, firma y borra (y se limpia).
const nombrePrueba = `notas/prueba-seguridad-${Date.now()}`;
const webp = new Uint8Array([82, 73, 70, 70, 26, 0, 0, 0, 87, 69, 66, 80, 86, 80, 56, 76, 13, 0, 0, 0, 47, 0, 0, 0, 16, 7, 16, 17, 17, 136, 136, 254, 7, 0]);
const subida = await pedir(url, `/storage/v1/object/${BUCKET}/${pid}/${nombrePrueba}`, { metodo: 'POST', cabeceras: { ...P, 'x-upsert': 'true' }, cuerpo: webp, tipo: 'image/webp' });
prueba('Storage: con la clave correcta sube a notas/', subida.ok, `HTTP ${subida.status} ${subida.texto.slice(0, 120)}`);
const firmaNota = await pedir(url, `/storage/v1/object/sign/${BUCKET}`, { metodo: 'POST', cabeceras: P, cuerpo: { expiresIn: 60, paths: [`${pid}/${nombrePrueba}`] } });
prueba('Storage: con la clave correcta firma la imagen de la nota', Boolean(firmaNota.json?.[0]?.signedURL));
const borrada = await pedir(url, `/storage/v1/object/${BUCKET}/${pid}/${nombrePrueba}`, { metodo: 'DELETE', cabeceras: P });
prueba('Storage: con la clave correcta borra en notas/', borrada.ok, `HTTP ${borrada.status} ${borrada.texto.slice(0, 120)}`);
const sigue = await pedir(url, `/storage/v1/object/list/${BUCKET}`, { metodo: 'POST', cabeceras: P, cuerpo: { prefix: `${pid}/notas`, limit: 100 } });
prueba('Storage: la imagen de prueba ya no está', sigue.ok && !(sigue.json || []).some(o => `notas/${o.name}` === nombrePrueba));

const fallas = resultados.filter(r => !r.ok);
for (const r of resultados) console.log(`${r.ok ? 'OK   ' : 'FALLA'} ${r.nombre}${r.ok ? '' : ` (${r.detalle})`}`);
console.log(`\n${resultados.length - fallas.length}/${resultados.length} pruebas de seguridad bien.`);
process.exit(fallas.length ? 1 : 0);
