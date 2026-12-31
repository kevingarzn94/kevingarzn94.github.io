// Miniatura que se ve al compartir el link de un espacio (WhatsApp, etc.). Es PÚBLICA: la ve cualquiera que tenga el link.
//   node scripts/interno-miniatura.mjs <imagen.jpg>      sube la imagen y muestra el nombre para «vista.imagen» en interno.json
//   node scripts/interno-miniatura.mjs --quitar <nombre> la borra (quitar también «vista» de interno.json y publicar)
// Vive en el bucket público «vistas» de Supabase, separado del privado, y nunca en el repositorio. Sin permiso para listar.
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { configuracion, secreta, pedir } from './interno-nube.mjs';
const [a, b] = process.argv.slice(2), { url } = await configuracion(), S = { apikey: await secreta() };
const falla = (paso, r) => { throw new Error(`${paso}: ${r.status} ${r.texto.slice(0, 200)}`); };
if (a === '--quitar') {
  if (!/^[a-f0-9]{24}$/.test(b || '')) throw new Error('Falta el nombre de la miniatura');
  const r = await pedir(url, `/storage/v1/object/vistas/${b}`, { metodo: 'DELETE', cabeceras: S }); if (!r.ok) falla('Borrar', r);
  console.log('Miniatura borrada.'); process.exit(0);
}
const datos = new Uint8Array(await readFile(a));
if (datos[0] !== 0xff || datos[1] !== 0xd8 || datos.length > 300000) throw new Error('Debe ser un JPG de menos de 300 KB (WhatsApp ignora las más pesadas)');
const hay = await pedir(url, '/storage/v1/bucket/vistas', { cabeceras: S });
if (!hay.ok) { const r = await pedir(url, '/storage/v1/bucket', { metodo: 'POST', cabeceras: S, cuerpo: { id: 'vistas', name: 'vistas', public: true, file_size_limit: 300000, allowed_mime_types: ['image/jpeg'] } }); if (!r.ok) falla('Carpeta', r); }
const nombre = randomBytes(12).toString('hex');
const r = await pedir(url, `/storage/v1/object/vistas/${nombre}`, { metodo: 'POST', cabeceras: { ...S, 'cache-control': 'max-age=3600' }, cuerpo: datos, tipo: 'image/jpeg' });
if (!r.ok) falla('Subir', r);
console.log(nombre);
