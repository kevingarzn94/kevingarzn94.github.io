// Utilidades compartidas por los scripts de los espacios de proyecto (carga, respaldo, seguridad).
// La llave secreta se lee solo de .env (SUPABASE_SECRET_KEY) y nunca se imprime ni se escribe en otro lado.
// La palabra clave de cada proyecto vive solo en private/interno/<ruta>/nube.json (fuera de Git).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BUCKET = 'proyectos';

export async function leerEnv() {
  const texto = await readFile(path.join(root, '.env'), 'utf8').catch(() => '');
  const env = {};
  for (const linea of texto.split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(linea);
    if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return { ...env, ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith('SUPABASE_'))) };
}
export async function configuracion() {
  const { nube, proyectos } = JSON.parse(await readFile(path.join(root, 'apps/portfolio/content/interno.json'), 'utf8'));
  if (!nube?.url || !nube?.llave) throw new Error('Falta «nube» (url y llave publicable) en apps/portfolio/content/interno.json');
  return { url: nube.url, llave: nube.llave, proyectos };
}
export async function secreta() {
  const env = await leerEnv();
  const llave = env.SUPABASE_SECRET_KEY || '';
  if (!/^sb_secret_[\w-]+$/.test(llave)) throw new Error('Falta SUPABASE_SECRET_KEY (sb_secret_…) en .env');
  return llave;
}
export const carpetaProyecto = ruta => path.join(root, 'private/interno', ruta);
// Palabra clave del proyecto: vive solo en private/interno/<ruta>/nube.json (fuera de Git). Nunca se imprime.
// Misma normalización que la base (privado.normalizar): minúsculas, sin tildes, sin espacios, guiones ni puntos.
export const normalizar = p => String(p || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s.-]/g, '');
export const MINIMO_PALABRA = 8;
export const archivoNube = ruta => path.join(carpetaProyecto(ruta), 'nube.json');
export async function leerNube(ruta) {
  return JSON.parse(await readFile(archivoNube(ruta), 'utf8').catch(() => 'null')) || {};
}
export async function escribirNube(ruta, datos) {
  await mkdir(carpetaProyecto(ruta), { recursive: true });
  await writeFile(archivoNube(ruta), JSON.stringify(datos, null, 2) + '\n', { mode: 0o600 });
}
// Abre una sesión como lo hace el navegador. Devuelve { estado: 'ok'|'no'|'espera', token?, vence? }.
export async function entrar(url, llave, ruta, palabra) {
  const r = await pedir(url, '/rest/v1/rpc/entrar', { metodo: 'POST', cabeceras: { apikey: llave }, cuerpo: { p_ruta: ruta, p_palabra: palabra } });
  if (!r.ok) throw new Error(`entrar: ${r.status} ${r.texto.slice(0, 160)}`);
  return r.json;
}
// Id del proyecto con la llave secreta.
export async function idProyecto(url, S, ruta) {
  const r = await pedir(url, `/rest/v1/proyectos?ruta=eq.${encodeURIComponent(ruta)}&select=id`, { cabeceras: S });
  if (!r.ok || !r.json?.[0]) throw new Error(`No existe el proyecto ${ruta} en la base (${r.status})`);
  return r.json[0].id;
}
// Petición a Supabase. cabeceras: { apikey, x-clave? }. Devuelve { status, ok, json, texto }.
export async function pedir(url, ruta, { metodo = 'GET', cabeceras = {}, cuerpo, tipo } = {}) {
  const headers = { ...cabeceras };
  let body = cuerpo;
  if (cuerpo !== undefined && !(cuerpo instanceof Uint8Array) && !(cuerpo instanceof Blob)) { body = JSON.stringify(cuerpo); headers['Content-Type'] = 'application/json'; }
  if (tipo) headers['Content-Type'] = tipo;
  const r = await fetch(url + ruta, { method: metodo, headers, body });
  const texto = await r.text();
  let json = null;
  try { json = texto ? JSON.parse(texto) : null; } catch { /* no es JSON */ }
  return { status: r.status, ok: r.ok, json, texto };
}
export const tipoDe = archivo => ({ '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' })[path.extname(archivo).toLowerCase()];
export const fechaArchivo = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
