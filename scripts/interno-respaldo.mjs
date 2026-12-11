// Respaldo de los espacios de proyecto: datos e imágenes a private/respaldos/<ruta>-<fecha>/ (nunca al repo).
//   npm run respaldo [-- --ruta <Ruta>]
// Usa la llave secreta de .env si está; si no, la clave del proyecto (private/interno/<ruta>/nube.json).
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { root, configuracion, leerEnv, claveProyecto, pedir, fechaArchivo, BUCKET } from './interno-nube.mjs';
import { filasADoc, TABLAS } from '../apps/portfolio/src/interno/filas.js';

const args = process.argv.slice(2);
const { url, llave, proyectos } = await configuracion();
const pedidas = args.includes('--ruta') ? [args[args.indexOf('--ruta') + 1]] : proyectos.map(p => p.ruta);
const env = await leerEnv();

for (const ruta of pedidas) {
  const clave = await claveProyecto(ruta);
  // Con la clave se ve exactamente lo que ven los cuatro; la secreta solo hace falta si la clave cambió.
  const C = /^sb_secret_/.test(env.SUPABASE_SECRET_KEY || '') ? { apikey: env.SUPABASE_SECRET_KEY } : { apikey: llave, 'x-clave': clave };
  const P = { apikey: llave, 'x-clave': clave };
  const id = await pedir(url, '/rest/v1/rpc/proyecto_actual', { metodo: 'POST', cabeceras: P, cuerpo: {} });
  const pid = id.json;
  if (!pid) throw new Error(`La clave de ${ruta} no abre el proyecto en la base`);
  const filas = {};
  for (const t of TABLAS) {
    const r = await pedir(url, `/rest/v1/${t}?proyecto_id=eq.${pid}&select=*`, { cabeceras: C });
    if (!r.ok) throw new Error(`${t}: ${r.status} ${r.texto.slice(0, 200)}`);
    filas[t] = r.json;
  }
  const destino = path.join(root, 'private/respaldos', `${ruta}-${fechaArchivo()}`);
  await mkdir(destino, { recursive: true });
  await writeFile(path.join(destino, 'filas.json'), JSON.stringify(filas, null, 2));
  const sinSistema = { ...filas, contenido: filas.contenido.filter(f => f.seccion !== 'sistema') };
  await writeFile(path.join(destino, 'documento.json'), JSON.stringify(filasADoc(sinSistema), null, 2));

  // Imágenes: se recorren las carpetas del proyecto en el bucket.
  const listar = async prefijo => {
    const r = await pedir(url, `/storage/v1/object/list/${BUCKET}`, { metodo: 'POST', cabeceras: C, cuerpo: { prefix: prefijo, limit: 1000, offset: 0 } });
    if (!r.ok) throw new Error(`Listar ${prefijo}: ${r.status} ${r.texto.slice(0, 200)}`);
    const salida = [];
    for (const item of r.json) {
      const ruta2 = `${prefijo}/${item.name}`;
      if (item.id === null) salida.push(...await listar(ruta2)); else salida.push(ruta2);
    }
    return salida;
  };
  const objetos = await listar(pid);
  let bajadas = 0;
  for (const objeto of objetos) {
    const r = await fetch(`${url}/storage/v1/object/authenticated/${BUCKET}/${objeto}`, { headers: C });
    if (!r.ok) { console.warn(`No se pudo bajar ${objeto.slice(pid.length + 1)}: ${r.status}`); continue; }
    const archivo = path.join(destino, 'archivos', objeto.slice(pid.length + 1));
    await mkdir(path.dirname(archivo), { recursive: true });
    await writeFile(archivo, new Uint8Array(await r.arrayBuffer()));
    bajadas += 1;
  }
  const resumen = Object.fromEntries(TABLAS.map(t => [t, filas[t].length]));
  await writeFile(path.join(destino, 'LEEME.txt'), `Respaldo de ${ruta} · ${new Date().toISOString()}\nfilas.json: tal cual la base · documento.json: el documento armado (se puede abrir en el espacio local con «Abrir copia .json»)\narchivos/: fotos, referentes e imágenes de notas.\n${JSON.stringify(resumen)} · imágenes: ${bajadas}\n`);
  console.log(`Respaldo de ${ruta}: ${path.relative(root, destino)} · filas ${JSON.stringify(resumen)} · imágenes ${bajadas}/${objetos.length}`);
}
