// Pruebas de seguridad del espacio privado contra Supabase. Sale con código 1 si alguna falla.
//   npm run interno:seguridad [-- --ruta <Ruta>] [--disruptivas]
// Usa la palabra de private/interno/<ruta>/nube.json (nunca la imprime) y la llave secreta de .env (solo para
// consultar el estado y limpiar al final las sesiones e intentos que crearon las pruebas). No toca los datos del
// proyecto: las escrituras que intenta deben ser rechazadas, y la imagen de prueba en notas/ se borra.
// --disruptivas: además cambia la palabra por la misma (cierra TODAS las sesiones) y prueba el bloqueo por intentos
// (deja el proyecto bloqueado ~15 minutos y espera a que se libere). Solo antes de que el espacio esté en uso.
import { configuracion, secreta, leerNube, entrar, pedir, idProyecto, normalizar, BUCKET } from './interno-nube.mjs';
import { TABLAS } from '../apps/portfolio/src/interno/filas.js';
import { randomBytes, randomUUID } from 'node:crypto';

const args = process.argv.slice(2);
const disruptivas = args.includes('--disruptivas');
const { url, llave, proyectos } = await configuracion();
const ruta = args.includes('--ruta') ? args[args.indexOf('--ruta') + 1] : proyectos[0].ruta;
const S = { apikey: await secreta() };
const { palabra } = await leerNube(ruta);
if (!palabra) throw new Error(`No hay palabra en private/interno/${ruta}/nube.json (npm run interno:rotar-clave)`);
const inicio = new Date(Date.now() - 2000).toISOString();
const resultados = [];
const prueba = (nombre, ok, detalle = '') => resultados.push({ ok, nombre, detalle });
const vacio = r => r.ok && Array.isArray(r.json) && r.json.length === 0;
const negado = r => !r.ok || (Array.isArray(r.json) && r.json.length === 0);
const tokens = [];
const abrir = async p => { const r = await entrar(url, llave, ruta, p); if (r.token) tokens.push(r.token); return r; };
const pid = await idProyecto(url, S, ruta);
const proyectoCon = async C => (await pedir(url, '/rest/v1/rpc/proyecto_actual', { metodo: 'POST', cabeceras: C, cuerpo: {} })).json;
const admin = async (accion, desde = inicio) => (await pedir(url, '/rest/v1/rpc/admin_sesiones', { metodo: 'POST', cabeceras: S, cuerpo: { p_ruta: ruta, p_accion: accion, p_desde: desde } })).json;
const webp = new Uint8Array([82, 73, 70, 70, 26, 0, 0, 0, 87, 69, 66, 80, 86, 80, 56, 76, 13, 0, 0, 0, 47, 0, 0, 0, 16, 7, 16, 17, 17, 136, 136, 254, 7, 0]);

// ── 1. Entrar con la palabra ────────────────────────────────────────────────
prueba('Hay una palabra configurada', (await admin('estado', null))?.palabra_configurada === true);
const sesion = await abrir(palabra);
prueba('La palabra correcta entra', sesion.estado === 'ok' && sesion.token?.length >= 40, sesion.estado);
const dias = sesion.vence ? (new Date(sesion.vence) - Date.now()) / 864e5 : 0;
prueba('La sesión vence a los 90 días', dias > 89.9 && dias <= 90.01, `${dias.toFixed(2)} días`);
const conTilde = palabra.replace(/[aeiou]/, v => ({ a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' })[v]);
const variantes = {
  'en mayúsculas': palabra.toUpperCase(),
  'con tildes': conTilde !== palabra ? conTilde.toUpperCase() : `${palabra}́`,
  'con espacios, guiones y puntos': [...normalizar(palabra)].map((c, i) => (i && i % 3 === 0 ? ['-', ' ', '.'][(i / 3) % 3] : '') + c).join(''),
  'con espacios al inicio y al final': `  ${palabra}  `
};
for (const [nombre, v] of Object.entries(variantes)) {
  const r = await abrir(v);
  prueba(`La palabra ${nombre} entra`, r.estado === 'ok', r.estado);
}
const mala = await abrir(normalizar(palabra).slice(0, -1) + (normalizar(palabra).endsWith('z') ? 'y' : 'z'));
prueba('Una palabra equivocada no entra', mala.estado === 'no' && !mala.token, mala.estado);
const otroProyecto = await entrar(url, llave, `NoExiste${randomBytes(3).toString('hex')}`, palabra);
prueba('La palabra no abre un proyecto que no existe', otroProyecto.estado === 'no' && !otroProyecto.token);

// ── 2. Con la sesión: todo carga ────────────────────────────────────────────
const P = { apikey: llave, 'x-clave': sesion.token };
const eco = await pedir(url, '/rest/v1/rpc/clave_enviada', { metodo: 'POST', cabeceras: P, cuerpo: {} });
prueba('PostgREST ve la cabecera x-clave (request.headers)', eco.ok && eco.json === sesion.token, `HTTP ${eco.status}`);
prueba('Con la sesión se identifica el proyecto', (await proyectoCon(P)) === pid);
for (const t of TABLAS) {
  const r = await pedir(url, `/rest/v1/${t}?select=proyecto_id`, { cabeceras: P });
  if (['contenido', 'avances', 'fechas'].includes(t)) prueba(`Con la sesión se lee ${t}`, r.ok && r.json.length > 0, `HTTP ${r.status}`);
  else prueba(`Con la sesión ${t} responde`, r.ok, `HTTP ${r.status}`);
}
const carpeta = await pedir(url, `/storage/v1/object/list/${BUCKET}`, { metodo: 'POST', cabeceras: P, cuerpo: { prefix: `${pid}/media/fotos`, limit: 1 } });
prueba('Con la sesión se lista el bucket', carpeta.ok && carpeta.json?.length === 1);
const FOTO = `${pid}/media/fotos/${carpeta.json?.[0]?.name}`;
const firmado = await pedir(url, `/storage/v1/object/sign/${BUCKET}`, { metodo: 'POST', cabeceras: P, cuerpo: { expiresIn: 60, paths: [FOTO] } });
const urlFirmada = firmado.json?.[0]?.signedURL;
prueba('Con la sesión se firma una foto', Boolean(urlFirmada));
if (urlFirmada) {
  const foto = await fetch(`${url}/storage/v1${urlFirmada}`);
  prueba('La URL firmada entrega la foto', foto.ok && (foto.headers.get('content-type') || '').startsWith('image/'));
}
const corta = await pedir(url, `/storage/v1/object/sign/${BUCKET}`, { metodo: 'POST', cabeceras: P, cuerpo: { expiresIn: 1, paths: [FOTO] } });
if (corta.json?.[0]?.signedURL) {
  await new Promise(r => setTimeout(r, 2500));
  prueba('Una URL firmada caducada ya no entrega la foto', !(await fetch(`${url}/storage/v1${corta.json[0].signedURL}`)).ok);
}
// Storage ve la cabecera en sus políticas: sube a notas/, firma y borra (y se limpia).
const nombrePrueba = `notas/prueba-seguridad-${Date.now()}`;
const subida = await pedir(url, `/storage/v1/object/${BUCKET}/${pid}/${nombrePrueba}`, { metodo: 'POST', cabeceras: { ...P, 'x-upsert': 'true' }, cuerpo: webp, tipo: 'image/webp' });
prueba('Storage: con la sesión sube a notas/', subida.ok, `HTTP ${subida.status}`);
const firmaNota = await pedir(url, `/storage/v1/object/sign/${BUCKET}`, { metodo: 'POST', cabeceras: P, cuerpo: { expiresIn: 60, paths: [`${pid}/${nombrePrueba}`] } });
prueba('Storage: con la sesión firma la imagen de la nota', Boolean(firmaNota.json?.[0]?.signedURL));
const borrada = await pedir(url, `/storage/v1/object/${BUCKET}/${pid}/${nombrePrueba}`, { metodo: 'DELETE', cabeceras: P });
prueba('Storage: con la sesión borra en notas/', borrada.ok, `HTTP ${borrada.status}`);
const sigue = await pedir(url, `/storage/v1/object/list/${BUCKET}`, { metodo: 'POST', cabeceras: P, cuerpo: { prefix: `${pid}/notas`, limit: 100 } });
prueba('Storage: la imagen de prueba ya no está', sigue.ok && !(sigue.json || []).some(o => `notas/${o.name}` === nombrePrueba));

// ── 3. Sin sesión válida: nada ──────────────────────────────────────────────
const escenarios = {
  'solo la llave publicable': { apikey: llave },
  'token equivocado': { apikey: llave, 'x-clave': randomBytes(32).toString('base64url') },
  'token casi igual': { apikey: llave, 'x-clave': sesion.token.slice(0, -1) + (sesion.token.at(-1) === 'A' ? 'B' : 'A') },
  'token corto': { apikey: llave, 'x-clave': 'abc' },
  'token de 31 caracteres': { apikey: llave, 'x-clave': sesion.token.slice(0, 31) },
  'la palabra en la cabecera': { apikey: llave, 'x-clave': palabra }
};
for (const [nombre, C] of Object.entries(escenarios)) {
  const id = await pedir(url, '/rest/v1/rpc/proyecto_actual', { metodo: 'POST', cabeceras: C, cuerpo: {} });
  prueba(`${nombre}: no identifica el proyecto`, id.ok && id.json === null, id.texto.slice(0, 80));
  for (const t of TABLAS) prueba(`${nombre}: ${t} vacía`, vacio(await pedir(url, `/rest/v1/${t}?select=*&limit=1`, { cabeceras: C })));
  const s = await pedir(url, `/storage/v1/object/sign/${BUCKET}`, { metodo: 'POST', cabeceras: C, cuerpo: { expiresIn: 60, paths: [FOTO] } });
  prueba(`${nombre}: no firma fotos`, !s.json?.[0]?.signedURL, `HTTP ${s.status}`);
  const l = await pedir(url, `/storage/v1/object/list/${BUCKET}`, { metodo: 'POST', cabeceras: C, cuerpo: { prefix: `${pid}/media/fotos`, limit: 10 } });
  prueba(`${nombre}: no lista el bucket`, negado(l), `HTTP ${l.status}`);
  prueba(`${nombre}: no descarga fotos`, !(await fetch(`${url}/storage/v1/object/authenticated/${BUCKET}/${FOTO}`, { headers: C })).ok);
  const up = await pedir(url, `/storage/v1/object/${BUCKET}/${pid}/notas/prueba-intrusa`, { metodo: 'POST', cabeceras: { ...C, 'x-upsert': 'true' }, cuerpo: webp, tipo: 'image/webp' });
  prueba(`${nombre}: no sube imágenes a notas/`, !up.ok, `HTTP ${up.status}`);
  const n = await pedir(url, '/rest/v1/notas', { metodo: 'POST', cabeceras: { ...C, Prefer: 'return=minimal' }, cuerpo: [{ proyecto_id: pid, id: 'prueba-intrusa', hilo: 'x', datos: {} }] });
  prueba(`${nombre}: no puede escribir`, !n.ok, `HTTP ${n.status}`);
}
prueba('Sin llave: rechazado', !(await pedir(url, '/rest/v1/contenido?select=*', { cabeceras: {} })).ok);
prueba('El bucket no es público', !(await fetch(`${url}/storage/v1/object/public/${BUCKET}/${FOTO}`)).ok);
// Aun con sesión: ni proyectos, ni sesiones, ni intentos, ni administración, ni otro proyecto, ni borrar historial.
prueba('Con sesión: la tabla de proyectos no se lee', negado(await pedir(url, '/rest/v1/proyectos?select=*', { cabeceras: P })));
for (const t of ['sesiones', 'intentos']) {
  const r = await pedir(url, `/rest/v1/${t}?select=*`, { cabeceras: P });
  prueba(`Con sesión: ${t} no está expuesta`, negado(r), `HTTP ${r.status}`);
}
for (const [fn, cuerpo] of [['admin_palabra', { p_ruta: ruta, p_palabra: 'intrusaintrusa' }], ['admin_sesiones', { p_ruta: ruta, p_accion: 'estado' }], ['proyecto_por_clave', {}]]) {
  const r = await pedir(url, `/rest/v1/rpc/${fn}`, { metodo: 'POST', cabeceras: P, cuerpo });
  prueba(`Con sesión: ${fn}() no se puede llamar`, !r.ok, `HTTP ${r.status}`);
}
const ajeno = await pedir(url, '/rest/v1/notas', { metodo: 'POST', cabeceras: { ...P, Prefer: 'return=minimal' }, cuerpo: [{ proyecto_id: randomUUID(), id: 'prueba-ajena', hilo: 'x', datos: {} }] });
prueba('Con sesión: no escribe en otro proyecto', !ajeno.ok, `HTTP ${ajeno.status}`);
const hist = await pedir(url, '/rest/v1/historial?id=neq.__nada__', { metodo: 'DELETE', cabeceras: { ...P, Prefer: 'return=representation' } });
prueba('Con sesión: el historial no se borra', !hist.ok || (Array.isArray(hist.json) && hist.json.length === 0), `HTTP ${hist.status}`);
const media = await pedir(url, `/storage/v1/object/${BUCKET}/${FOTO.replace(/[^/]+$/, 'intrusa.webp')}`, { metodo: 'POST', cabeceras: { ...P, 'x-upsert': 'true' }, cuerpo: webp, tipo: 'image/webp' });
prueba('Con sesión: no reemplaza fotos ni referentes', !media.ok, `HTTP ${media.status}`);

// ── 4. Salir ────────────────────────────────────────────────────────────────
const paraSalir = await abrir(palabra);
await pedir(url, '/rest/v1/rpc/salir', { metodo: 'POST', cabeceras: { apikey: llave, 'x-clave': paraSalir.token }, cuerpo: {} });
prueba('Después de «Salir» el token no sirve', (await proyectoCon({ apikey: llave, 'x-clave': paraSalir.token })) === null);
prueba('«Salir» no cierra las demás sesiones', (await proyectoCon(P)) === pid);

// ── 5. Disruptivas: palabra cambiada y bloqueo por intentos ────────────────
if (disruptivas) {
  const antes = await abrir(palabra);
  const r = await pedir(url, '/rest/v1/rpc/admin_palabra', { metodo: 'POST', cabeceras: S, cuerpo: { p_ruta: ruta, p_palabra: palabra } });
  prueba('Cambiar la palabra cierra las sesiones', r.ok && r.json?.sesiones_cerradas >= 1 && (await proyectoCon({ apikey: llave, 'x-clave': antes.token })) === null);
  prueba('Con la palabra cambiada, el token anterior no lee nada', vacio(await pedir(url, '/rest/v1/contenido?select=*&limit=1', { cabeceras: { apikey: llave, 'x-clave': antes.token } })));
  const muyCorta = await pedir(url, '/rest/v1/rpc/admin_palabra', { metodo: 'POST', cabeceras: S, cuerpo: { p_ruta: ruta, p_palabra: 'Cor-ta. 7' } });
  prueba('La base rechaza una palabra de menos de 8 letras', !muyCorta.ok && /al menos 8 letras/.test(muyCorta.texto));
  await admin('intentos');
  const respuestas = [];
  for (let i = 0; i < 11; i++) respuestas.push((await entrar(url, llave, ruta, `equivocada${randomBytes(4).toString('hex')}`)).estado);
  prueba('10 fallos responden «no» y el 11.º «espera»', respuestas.slice(0, 10).every(e => e === 'no') && respuestas[10] === 'espera', respuestas.join(','));
  const bloqueada = await entrar(url, llave, ruta, palabra);
  prueba('Durante el bloqueo, ni la palabra correcta entra', bloqueada.estado === 'espera' && !bloqueada.token);
  const t0 = Date.now();
  let liberada = null;
  while (Date.now() - t0 < 17 * 60000) {
    await new Promise(res => setTimeout(res, 60000));
    if ((await admin('estado', null)).fallos_15_min < 10) { liberada = await abrir(palabra); break; }
  }
  prueba('Pasado el bloqueo se puede volver a entrar', liberada?.estado === 'ok', liberada?.estado || 'sigue bloqueado');
  if (liberada?.estado === 'ok') console.log(`(bloqueo liberado tras ${Math.round((Date.now() - t0) / 60000)} min de espera)`);
}

// Token vencido (al final: vence solo las sesiones creadas desde que empezaron estas pruebas).
const vencer = await abrir(palabra);
await admin('vencer');
prueba('Un token vencido no identifica el proyecto', (await proyectoCon({ apikey: llave, 'x-clave': vencer.token })) === null);
prueba('Un token vencido no lee nada', vacio(await pedir(url, '/rest/v1/contenido?select=*&limit=1', { cabeceras: { apikey: llave, 'x-clave': vencer.token } })));

// ── Limpieza: sesiones e intentos creados por estas pruebas ────────────────
for (const t of tokens) await pedir(url, '/rest/v1/rpc/salir', { metodo: 'POST', cabeceras: { apikey: llave, 'x-clave': t }, cuerpo: {} });
const limpio = await admin('limpiar');
const final = await admin('estado', null);
console.log(`Limpieza: ${limpio.sesiones} sesiones y ${limpio.intentos} intentos de prueba borrados · quedan ${final.sesiones_vigentes} sesiones vigentes y ${final.intentos_total} intentos registrados.`);

const fallas = resultados.filter(r => !r.ok);
for (const r of resultados) console.log(`${r.ok ? 'OK   ' : 'FALLA'} ${r.nombre}${r.ok ? '' : ` (${r.detalle})`}`);
console.log(`\n${resultados.length - fallas.length}/${resultados.length} pruebas de seguridad bien.`);
process.exit(fallas.length ? 1 : 0);
