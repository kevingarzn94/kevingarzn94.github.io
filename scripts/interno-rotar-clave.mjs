// Cambia la clave del link de un espacio privado sin tocar sus datos: el link anterior deja de abrir.
//   npm run interno:rotar-clave [-- --ruta <Ruta>] [--guardar-anterior archivo]
// Necesita la llave secreta en .env. Nunca imprime claves: solo sus últimos 4 caracteres.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { configuracion, secreta, carpetaProyecto, hashClave, pedir } from './interno-nube.mjs';
import { TABLAS } from '../apps/portfolio/src/interno/filas.js';

const args = process.argv.slice(2);
const valor = n => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const { url, llave, proyectos } = await configuracion();
const ruta = valor('--ruta') || proyectos[0].ruta;
const S = { apikey: await secreta() };
const fin = c => `…${c.slice(-4)}`;

const archivo = path.join(carpetaProyecto(ruta), 'nube.json');
const actual = JSON.parse(await readFile(archivo, 'utf8'));
const vieja = actual.clave;
const nueva = randomBytes(32).toString('base64url');
const datos = { ...actual, clave: nueva, link: `https://kevingarzon.com/${ruta}/#k=${nueva}`, creada: new Date().toISOString(), rotada: `reemplaza a la clave ${fin(vieja)}` };

// 1. La nueva queda escrita antes de cambiar la base (si algo falla, no se pierde el acceso).
await writeFile(`${archivo}.nueva`, JSON.stringify(datos, null, 2) + '\n', { mode: 0o600 });
// 2. Nuevo hash en la base.
const r = await pedir(url, `/rest/v1/proyectos?ruta=eq.${encodeURIComponent(ruta)}`, { metodo: 'PATCH', cabeceras: { ...S, Prefer: 'return=representation' }, cuerpo: { clave_hash: hashClave(nueva) } });
if (!r.ok || r.json?.length !== 1) throw new Error(`No se actualizó el hash (${r.status} ${r.texto.slice(0, 160)}). La clave vigente sigue siendo ${fin(vieja)}; la nueva sin usar quedó en nube.json.nueva.`);
await rename(`${archivo}.nueva`, archivo);
if (valor('--guardar-anterior')) await writeFile(valor('--guardar-anterior'), vieja, { mode: 0o600 });

// 3. Prueba explícita: la nueva abre, la vieja no.
const abre = async c => (await pedir(url, '/rest/v1/rpc/proyecto_actual', { metodo: 'POST', cabeceras: { apikey: llave, 'x-clave': c }, cuerpo: {} })).json;
const conNueva = await abre(nueva);
const conVieja = await abre(vieja);
let filasVieja = 0;
for (const t of TABLAS) filasVieja += (await pedir(url, `/rest/v1/${t}?select=proyecto_id`, { cabeceras: { apikey: llave, 'x-clave': vieja } })).json?.length ?? 0;
console.log(`Clave nueva ${fin(nueva)} guardada en ${path.relative(process.cwd(), archivo)}.`);
console.log(`${conNueva ? 'OK   ' : 'FALLA'} la clave nueva abre el proyecto`);
console.log(`${conVieja === null && filasVieja === 0 ? 'OK   ' : 'FALLA'} la clave anterior ${fin(vieja)} ya no abre nada (${filasVieja} filas visibles)`);
process.exit(conNueva && conVieja === null && filasVieja === 0 ? 0 : 1);
