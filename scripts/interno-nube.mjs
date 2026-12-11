// Utilidades compartidas por los scripts de los espacios de proyecto (carga, respaldo, seguridad).
// La llave secreta se lee solo de .env (SUPABASE_SECRET_KEY) y nunca se imprime ni se escribe en otro lado.
// La clave de cada proyecto vive solo en private/interno/<ruta>/nube.json (fuera de Git).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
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
export const hashClave = clave => createHash('sha256').update(clave, 'utf8').digest('hex');
// Clave del proyecto: 32 bytes aleatorios (43 caracteres). Se crea una sola vez y queda en private/.
export async function claveProyecto(ruta, { crear = false } = {}) {
  const archivo = path.join(carpetaProyecto(ruta), 'nube.json');
  const guardado = JSON.parse(await readFile(archivo, 'utf8').catch(() => 'null'));
  if (guardado?.clave) return guardado.clave;
  if (!crear) throw new Error(`No hay clave para ${ruta} (private/interno/${ruta}/nube.json). Corre primero la carga.`);
  const clave = randomBytes(32).toString('base64url');
  await mkdir(carpetaProyecto(ruta), { recursive: true });
  await writeFile(archivo, JSON.stringify({ clave, link: `https://kevingarzon.com/${ruta}/#k=${clave}`, creada: new Date().toISOString(), nota: 'Clave del espacio privado. No compartir fuera de los cuatro; nunca al repo.' }, null, 2) + '\n', { mode: 0o600 });
  return clave;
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
