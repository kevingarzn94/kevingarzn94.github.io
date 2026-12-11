// Fusión de la copia del navegador con una semilla nueva. Nunca se descarta lo que alguien editó.
// Tres versiones: la semilla con la que se armó la copia («antes»), la copia («mia») y la semilla nueva («nueva»).
// · Si nadie tocó un dato (mia = antes), entra el de la semilla nueva.
// · Si la semilla no cambió ese dato (nueva = antes), se queda lo editado.
// · Si cambiaron los dos y no coinciden: conflicto. Se queda lo editado y la versión del archivo se guarda aparte.
// Listas (notas, historial, opciones) se comparan enteras. Notas, imágenes, ♡ y avances nuevos viven solo en la copia,
// así que siempre se conservan.
const esObjeto = v => v !== null && typeof v === 'object' && !Array.isArray(v);
// Comparación canónica (claves ordenadas): la base de datos devuelve los objetos con otro orden de claves.
export const canon = v => JSON.stringify(v, (_, x) => esObjeto(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x);
const iguales = (a, b) => canon(a) === canon(b);
// Listas de objetos con id (notas, historial, lecturas, paletas): se fusionan elemento por elemento.
const conId = v => Array.isArray(v) && v.every(x => esObjeto(x) && typeof x.id === 'string');
const listaOVacia = v => v === undefined || conId(v);

export function fusionar(antes, mia, nueva) {
  const conflictos = [];
  const recorrer = (a, m, n, ruta) => {
    if (iguales(m, n)) return m;
    if (iguales(m, a)) return n;
    if (iguales(n, a)) return m;
    if (listaOVacia(a) && listaOVacia(m) && listaOVacia(n) && (conId(m) || conId(n))) {
      const mapa = lista => new Map((lista || []).map(x => [x.id, x]));
      const A = mapa(a), M = mapa(m), N = mapa(n);
      const orden = (n || []).map(x => x.id);
      let previo = -1;
      for (const x of m || []) {
        const i = orden.indexOf(x.id);
        if (i >= 0) { previo = i; continue; }
        orden.splice(previo + 1, 0, x.id); // lo nuevo propio queda junto a su anterior
        previo += 1;
      }
      const salida = [];
      for (const id of orden) {
        const v = recorrer(A.get(id), M.get(id), N.get(id), [...ruta, id]);
        if (v !== undefined) salida.push(v);
      }
      return salida;
    }
    if (esObjeto(m) && esObjeto(n)) {
      const salida = {};
      for (const k of new Set([...Object.keys(n), ...Object.keys(m)])) {
        const v = recorrer(esObjeto(a) ? a[k] : undefined, m[k], n[k], [...ruta, k]);
        if (v !== undefined) salida[k] = v;
      }
      return salida;
    }
    if (m === undefined) return n; // la persona no lo tenía y la semilla lo trae
    if (n === undefined) return m; // la semilla lo quitó, pero hay una versión propia
    conflictos.push({ ruta, tuya: m, archivo: n });
    return m;
  };
  return { doc: recorrer(antes, mia, nueva, []), conflictos };
}

// Copia sin la semilla anterior guardada (navegadores de antes de este cambio): se reconstruye «antes».
// Lo que antes no se podía editar (estructura, fechas, fotos, secciones) se da por no tocado y se actualiza.
// Lo editable (respuestas con historial, lectura, avances) se da por editado y se conserva.
export function semillaSupuesta(mia, nueva) {
  const antes = structuredClone(mia);
  for (const k of Object.keys(antes)) if (!(k in nueva)) delete antes[k];
  const editadas = new Set((mia.brief?.historial || []).map(h => h.k));
  if (antes.brief && nueva.brief) {
    for (const k of editadas) if (antes.brief.respuestas) antes.brief.respuestas[k] = nueva.brief.respuestas?.[k];
    antes.brief.lectura = nueva.brief.lectura;
  }
  if ('avances' in nueva) antes.avances = nueva.avances;
  return antes;
}

// Pone un valor en una ruta de claves (para «usar la versión del archivo» en un conflicto).
export function ponerEn(objeto, ruta, valor) {
  let nodo = objeto;
  for (const k of ruta.slice(0, -1)) nodo = nodo[k] ||= {};
  nodo[ruta.at(-1)] = valor;
}
