// Fija o cambia la palabra clave de un espacio privado. Cierra todas las sesiones abiertas: todos vuelven a entrar
// con la palabra nueva. Los datos no se tocan.
//   npm run interno:rotar-clave [-- --ruta <Ruta>]
// Pide la palabra dos veces, sin mostrarla en pantalla. Se valida normalizada (minúsculas, sin tildes, sin espacios,
// guiones ni puntos) y debe tener al menos 8 letras. En la base queda solo un hash lento con sal; la palabra se
// guarda únicamente en private/interno/<ruta>/nube.json (fuera de Git). Nunca se imprime.
// Necesita la llave secreta en .env. Sin terminal (entrada por tubería) lee las dos primeras líneas.
import { configuracion, secreta, normalizar, MINIMO_PALABRA, leerNube, escribirNube, entrar, pedir } from './interno-nube.mjs';
import path from 'node:path';

const args = process.argv.slice(2);
const { url, llave, proyectos } = await configuracion();
const ruta = args.includes('--ruta') ? args[args.indexOf('--ruta') + 1] : proyectos[0].ruta;
if (!proyectos.some(p => p.ruta === ruta)) throw new Error(`La ruta ${ruta} no está en interno.json`);
const S = { apikey: await secreta() };

let lineas = null;
async function preguntar(texto) {
  if (!process.stdin.isTTY) {
    if (!lineas) { let todo = ''; for await (const parte of process.stdin) todo += parte; lineas = todo.split(/\r?\n/); }
    return lineas.shift() ?? '';
  }
  return new Promise(resolve => {
    const stdin = process.stdin;
    process.stdout.write(texto);
    stdin.setRawMode(true);
    stdin.setEncoding('utf8');
    stdin.resume();
    let valor = '';
    const alTeclear = trozo => {
      for (const c of trozo) {
        if (c === '\r' || c === '\n') {
          stdin.off('data', alTeclear); stdin.setRawMode(false); stdin.pause();
          process.stdout.write('\n');
          resolve(valor);
          return;
        }
        if (c === '\u0003') { stdin.setRawMode(false); process.stdout.write('\nCancelado: no se cambió nada.\n'); process.exit(130); }
        if (c === '\u007f' || c === '\b') valor = [...valor].slice(0, -1).join('');
        else if (c >= ' ') valor += c;
      }
    };
    stdin.on('data', alTeclear);
  });
}

console.log(`Palabra clave para ${ruta}. No se verá mientras la escribes.`);
const palabra = await preguntar('Palabra clave: ');
const otra = await preguntar('Repítela: ');
if (normalizar(palabra) !== normalizar(otra)) { console.error('Las dos no coinciden. No se cambió nada.'); process.exit(1); }
const letras = normalizar(palabra).length;
if (letras < MINIMO_PALABRA) {
  console.error(`Muy corta: tiene ${letras} letras sin contar espacios, guiones ni puntos, y el mínimo es ${MINIMO_PALABRA}. No se cambió nada.`);
  process.exit(1);
}

// 1. Hash en la base y cierre de todas las sesiones.
const r = await pedir(url, '/rest/v1/rpc/admin_palabra', { metodo: 'POST', cabeceras: S, cuerpo: { p_ruta: ruta, p_palabra: palabra } });
if (!r.ok) { console.error(`La base no aceptó el cambio (${r.status}): ${(r.json?.message || r.texto).slice(0, 200)}. No se cambió nada.`); process.exit(1); }

// 2. La palabra, solo en private/.
const anterior = await leerNube(ruta);
delete anterior.clave;
await escribirNube(ruta, {
  ...anterior,
  palabra,
  link: `https://kevingarzon.com/${ruta}/`,
  cambiada: new Date().toISOString(),
  nota: 'Palabra clave del espacio privado (se entra con el link limpio y esta palabra). Compartirla solo con los cuatro y por un canal distinto al del link. Nunca al repo.'
});

// 3. Comprobación: la palabra entra (y esa sesión de prueba se cierra enseguida).
const prueba = await entrar(url, llave, ruta, palabra);
let ok = prueba.estado === 'ok';
if (ok) await pedir(url, '/rest/v1/rpc/salir', { metodo: 'POST', cabeceras: { apikey: llave, 'x-clave': prueba.token }, cuerpo: {} });
console.log(`${ok ? 'OK   ' : 'FALLA'} palabra configurada (${letras} letras normalizada); sesiones cerradas: ${r.json.sesiones_cerradas}.`);
console.log(`Guardada solo en ${path.relative(process.cwd(), path.join('private/interno', ruta, 'nube.json'))}. Entrada: https://kevingarzon.com/${ruta}/`);
process.exit(ok ? 0 : 1);
