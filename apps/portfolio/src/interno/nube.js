// Cliente mínimo de Supabase para los espacios de proyecto (sin librerías): REST + Storage con la llave
// publicable y el token de sesión (lo da entrar() con la palabra clave) en la cabecera «x-clave». Sin una sesión
// vigente, la base no devuelve nada.
import { TABLAS, llavesDe } from './filas.js';

export const BUCKET = 'proyectos';
const CON_FECHA = { contenido: 'actualizado', notas: 'actualizado', avances: 'actualizado', fechas: 'actualizado' };

export function crearNube({ url, llave, clave, proyecto = null }) {
  const cabeceras = (extra = {}) => ({ apikey: llave, 'x-clave': clave, ...extra });
  let pid = proyecto;
  async function pedir(ruta, opciones = {}) {
    const r = await fetch(url + ruta, { ...opciones, headers: cabeceras(opciones.headers), cache: 'no-store' });
    if (!r.ok) { const e = new Error(`http-${r.status}`); e.status = r.status; e.detalle = await r.text().catch(() => ''); throw e; }
    return r;
  }
  return {
    get pid() { return pid; },
    // Proyecto al que da acceso la sesión (null si no hay o venció).
    async proyecto() {
      const r = await pedir('/rest/v1/rpc/proyecto_actual', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      pid = await r.json();
      return pid;
    },
    async leer() {
      const partes = await Promise.all(TABLAS.map(t => pedir(`/rest/v1/${t}?select=*`).then(r => r.json())));
      return Object.fromEntries(TABLAS.map((t, i) => [t, partes[i]]));
    },
    // Aplica { tabla: { subir, borrar } } fila por fila (solo lo que cambió).
    async aplicar(cambios) {
      const ahora = new Date().toISOString();
      for (const [t, { subir, borrar }] of Object.entries(cambios)) {
        if (subir.length) {
          const filas = subir.map(f => ({ ...f, proyecto_id: pid, ...(CON_FECHA[t] ? { [CON_FECHA[t]]: ahora } : {}) }));
          // El historial solo se agrega (sin permiso de edición): lo repetido se ignora.
          const preferencia = t === 'historial' ? 'resolution=ignore-duplicates' : 'resolution=merge-duplicates';
          await pedir(`/rest/v1/${t}?on_conflict=${['proyecto_id', ...llavesDe[t]].join(',')}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: `${preferencia},return=minimal` }, body: JSON.stringify(filas)
          });
        }
        if (t === 'historial') continue;
        for (const f of borrar) {
          const filtro = llavesDe[t].map(k => `${k}=eq.${encodeURIComponent(f[k])}`).join('&');
          await pedir(`/rest/v1/${t}?${filtro}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
        }
      }
    },
    // URL firmadas que caducan, para fotos, referentes e imágenes de notas.
    async firmar(rutas, segundos = 4 * 3600) {
      const mapa = new Map();
      if (!rutas.length || !pid) return mapa;
      const r = await pedir(`/storage/v1/object/sign/${BUCKET}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: segundos, paths: rutas.map(x => `${pid}/${x}`) })
      });
      for (const item of await r.json()) if (item.signedURL) mapa.set(item.path.slice(pid.length + 1), `${url}/storage/v1${item.signedURL}`);
      return mapa;
    },
    async subir(ruta, blob) {
      await pedir(`/storage/v1/object/${BUCKET}/${pid}/${ruta}`, { method: 'POST', headers: { 'Content-Type': blob.type || 'image/webp', 'x-upsert': 'true' }, body: blob });
    },
    async borrar(ruta) {
      await pedir(`/storage/v1/object/${BUCKET}/${pid}/${ruta}`, { method: 'DELETE' });
    }
  };
}
