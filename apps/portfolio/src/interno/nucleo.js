import { fusionar, semillaSupuesta, ponerEn, canon } from './fusion.js';
import { filasADoc, diferencias, rutasMedia } from './filas.js';
import { crearNube } from './nube.js';
// Núcleo del espacio privado de proyecto. Cascarón genérico: los datos de cada pareja NO están en el
// repositorio. Llegan de Supabase con la sesión que abre la palabra clave o, solo en local, con #local
// desde datos-local.json (lo sirve scripts/dev.mjs desde private/interno/<ruta>/).
// Regla: todo dato se pinta con nodos y textContent, nunca con innerHTML (los cuatro editan).

// ── Utilidades ───────────────────────────────────────────────────────────
import { vigilarPintura, revelar } from './pintura.js';
export const $ = (selector, scope = document) => scope.querySelector(selector);
export const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
export const el = (tag, props = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'style') for (const [prop, v] of Object.entries(value)) node.style.setProperty(prop, v);
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) if (child != null && child !== false) node.append(child);
  return node;
};
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); return true; } catch { return false; } },
  remove(key) { try { localStorage.removeItem(key); } catch { /* sin almacenamiento */ } }
};
export const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Las apariciones solo esconden contenido si pueden mostrarlo: sin observador o con movimiento reducido, todo se ve.
const ANIM = !RM && 'IntersectionObserver' in window;
if (ANIM) document.documentElement.classList.add('anim');
addEventListener('beforeprint', () => document.documentElement.classList.remove('anim'));
addEventListener('afterprint', () => { if (ANIM) document.documentElement.classList.add('anim'); });
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const dias = iso => Math.round((new Date(`${iso}T00:00:00`) - new Date(`${hoyISO()}T00:00:00`)) / 864e5);
export const fechaLarga = iso => { if (!iso) return ''; const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return `${d} de ${MESES[m - 1]} de ${y}`; };
export const fdots = iso => { if (!iso) return ''; const [y, m, d] = iso.slice(0, 10).split('-'); return `${d} · ${m} · ${y}`; };
export const cuandoCorto = iso => iso ? new Date(iso).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
export const ahora = () => new Date().toISOString();

// ── Contexto: ruta del proyecto, sesión y modo ───────────────────────────
// Se entra con el link limpio y la palabra clave del proyecto: la base devuelve un token de sesión (90 días) que
// queda en este navegador y viaja en la cabecera x-clave. La palabra nunca se guarda en el navegador.
export const ruta = location.pathname.split('/').filter(Boolean)[0] || '';
export const slug = document.body.dataset.seccion;
const params = new URLSearchParams(location.hash.slice(1));
// #local solo en este computador o en la red de la casa (`npm start -- --red`); nunca en kevingarzon.com.
const esLocal = ['127.0.0.1', 'localhost'].includes(location.hostname) || /^(192\.168|10)\.\d+\.\d+\.\d+$|^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(location.hostname);
export const modo = params.has('local') && esLocal ? 'local' : 'nube';
const sesionKey = `interno.sesion.${ruta}`;
function leerSesion() {
  try {
    const s = JSON.parse(store.get(sesionKey) || 'null');
    return s?.token && (!s.vence || new Date(s.vence) > new Date()) ? s : null;
  } catch { return null; }
}
let sesion = modo === 'nube' ? leerSesion() : null;
// Los links antiguos con clave (#k=…) ya no abren: se limpian de la barra y de este navegador.
if (params.has('k')) history.replaceState(null, '', location.pathname + location.search);
store.remove(`interno.clave.${ruta}`);
const fragmento = modo === 'local' ? '#local' : '';
if (fragmento) for (const link of $$('a[href]')) {
  const href = link.getAttribute('href');
  if (/^[\w-]+\.html$/.test(href)) link.setAttribute('href', href + fragmento);
}
addEventListener('hashchange', () => {
  const nuevo = new URLSearchParams(location.hash.slice(1));
  if (nuevo.has('local')) location.reload();
});
// Anclas internas («Saltar al contenido», «Desliza para empezar») sin tocar el # de la vista local.
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  const destino = document.getElementById(link.getAttribute('href').slice(1));
  if (!destino) return;
  event.preventDefault();
  destino.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
  if (!destino.hasAttribute('tabindex')) destino.setAttribute('tabindex', '-1');
  destino.focus({ preventScroll: true });
});

// ── Capa de datos ────────────────────────────────────────────────────────
// Modo local: el archivo de private/ es la base y los cambios se guardan en este navegador.
// Modo Supabase: la misma forma de datos, leída y escrita con la sesión abierta con la palabra clave.
const enNube = modo === 'nube';
const docKey = enNube ? `interno.nube.doc.${ruta}` : `interno.doc.${ruta}`;
const semillaKey = `interno.semilla.${ruta}`;
const respaldoKey = enNube ? `interno.nube.respaldo.${ruta}` : `interno.respaldo.${ruta}`;
// Lo último que se sincronizó con la base (para fusionar sin pérdidas lo que cambió mientras tanto).
const remotoKey = `interno.nube.base.${ruta}`;
// Para abrir al instante: las direcciones firmadas de las imágenes (sirven 4 horas) y la versión original.
const mediosKey = `interno.nube.medios.${ruta}`;
const originalKey = `interno.nube.original.${ruta}`;
const meta = nombre => document.querySelector(`meta[name="${nombre}"]`)?.content || '';
const nubeConfig = { url: meta('interno-nube'), llave: meta('interno-llave') };
let nube = null;
export const nubeActiva = () => nube;
const leerJSON = texto => { try { return texto ? JSON.parse(texto) : null; } catch { return null; } };
// Respaldo automático antes de cualquier cambio de fondo (fusión, abrir copia, volver al original): últimos 3.
function respaldar(motivo, texto = store.get(docKey)) {
  if (!texto) return;
  let lista = [];
  try { lista = JSON.parse(store.get(respaldoKey) || '[]'); } catch { /* se rehace */ }
  lista.unshift({ cuando: ahora(), motivo, texto });
  while (lista.length && !store.set(respaldoKey, JSON.stringify(lista.slice(0, 3)))) lista.pop();
}
const respaldos = () => { try { return JSON.parse(store.get(respaldoKey) || '[]'); } catch { return []; } };
let base = null;
export let doc = null;
// Copia de la versión original (el archivo de private/ en local; la carga inicial en Supabase).
export const original = () => base;
async function cargar() {
  if (modo === 'local') {
    const respuesta = await fetch('datos-local.json', { cache: 'no-store' }).catch(() => null);
    if (!respuesta?.ok) throw new Error('sin-local');
    base = await respuesta.json();
    const guardado = store.get(docKey);
    const textoBase = JSON.stringify(base);
    let copia = null;
    try { copia = guardado && JSON.parse(guardado); } catch { respaldar('copia ilegible', guardado); }
    if (!copia) { store.set(semillaKey, textoBase); return structuredClone(base); }
    const semillaGuardada = store.get(semillaKey);
    if (semillaGuardada === textoBase || (!semillaGuardada && copia.version === base.version)) { store.set(semillaKey, textoBase); return copia; }
    // La semilla cambió: se respalda la copia y se fusiona. Nunca se descarta lo que alguien editó.
    respaldar('antes de actualizar con el archivo nuevo', guardado);
    let antes = null;
    try { antes = semillaGuardada && JSON.parse(semillaGuardada); } catch { /* se reconstruye */ }
    const { doc: fusion, conflictos } = fusionar(antes || semillaSupuesta(copia, base), copia, base);
    if (conflictos.length) fusion.conflictos = [...(copia.conflictos || []), ...conflictos.map(c => ({ ...c, cuando: ahora() }))];
    store.set(docKey, JSON.stringify(fusion));
    store.set(semillaKey, textoBase);
    setTimeout(() => toast(conflictos.length
      ? `Archivo actualizado. ${conflictos.length} ${conflictos.length === 1 ? 'dato tenía' : 'datos tenían'} dos versiones: se conservaron las dos (abajo, en «Datos»)`
      : 'Archivo actualizado; sus cambios se conservaron'), 700);
    return fusion;
  }
  if (!nubeConfig.url || !nubeConfig.llave) throw new Error('sin-conexion');
  if (!sesion) throw new Error('sin-sesion');
  return cargarNube();
}

// ── Modo Supabase: los cuatro ven lo mismo ───────────────────────────────
// Cada cambio se guarda primero en este navegador y luego se sincroniza fila por fila. Antes de subir se lee
// lo que hay en la base y se fusiona en tres vías (lo sincronizado la última vez, lo propio y lo de la base):
// nada de nadie se pierde; si dos cambiaron lo mismo, queda la versión propia y la otra va a «conflictos».
// Sin conexión: se sigue trabajando en el navegador y se sincroniza al volver.
let remoto = null;
let enLinea = true;
// Lo que solo vive en este navegador (conflictos) no viaja a la base ni cuenta como cambio remoto.
const sinLocal = d => { const x = structuredClone(d); delete x.conflictos; delete x.actualizado; return x; };
const esObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
// Actualiza el documento conservando la identidad de sus objetos y listas: las páginas guardan referencias
// (p. ej. doc.brief, doc.color) y deben seguir escribiendo en el mismo documento.
function enSitio(destino, origen) {
  for (const k of Object.keys(destino)) if (!(k in origen)) delete destino[k];
  for (const [k, v] of Object.entries(origen)) {
    if (esObj(v) && esObj(destino[k])) enSitio(destino[k], v);
    else if (Array.isArray(v) && Array.isArray(destino[k])) destino[k].splice(0, destino[k].length, ...v);
    else destino[k] = v;
  }
}
let medios = new Map();
let mediosVencen = 0;
let alInstante = false;
const separar = filas => {
  const sistema = filas.contenido.filter(f => f.seccion === 'sistema');
  return { filas: { ...filas, contenido: filas.contenido.filter(f => f.seccion !== 'sistema') }, original: sistema.find(f => f.clave === 'original')?.valor || null };
};
async function cargarNube() {
  const copia = leerJSON(store.get(docKey));
  const anterior = leerJSON(store.get(remotoKey));
  // Si este navegador ya abrió el espacio hace poco, se muestra lo que tiene y se pone al día por detrás (iniciar llama
  // a sincronizar, que valida la sesión y fusiona igual que esta carga). Así pasar de una sección a otra no espera.
  const visto = leerJSON(store.get(mediosKey)), semillaVista = leerJSON(store.get(originalKey));
  if (copia && anterior && semillaVista && visto?.pid && visto.vencen - Date.now() > 45 * 60000) {
    nube = crearNube({ ...nubeConfig, clave: sesion.token, proyecto: visto.pid });
    medios = new Map(visto.mapa); mediosVencen = visto.vencen;
    base = semillaVista; remoto = anterior; alInstante = true;
    return copia;
  }
  nube = crearNube({ ...nubeConfig, clave: sesion.token });
  try {
    const [proyecto, leidas] = await Promise.all([nube.proyecto(), nube.leer()]);
    if (!proyecto) throw new Error('sesion-invalida');
    const { filas, original: semilla } = separar(leidas);
    base = semilla;
    store.set(originalKey, JSON.stringify(base));
    remoto = filasADoc(filas);
    let actual = structuredClone(remoto);
    if (copia) {
      const { doc: fusion, conflictos } = fusionar(anterior || remoto, sinLocal(copia), remoto);
      actual = fusion;
      if (copia.conflictos) actual.conflictos = copia.conflictos;
      anotarConflictos(actual, copia, conflictos);
      const cambios = diferencias(remoto, actual, canon);
      if (Object.keys(cambios).length) { await nube.aplicar(cambios); toast('Se subieron los cambios guardados en este navegador'); }
    }
    remoto = sinLocal(actual);
    store.set(remotoKey, JSON.stringify(remoto));
    store.set(docKey, JSON.stringify(actual));
    await firmarMedios(actual);
    return actual;
  } catch (error) {
    if (error.message === 'sesion-invalida') { store.remove(sesionKey); throw error; }
    if (error.status) { console.error('Base de datos:', error.status, error.detalle); throw new Error('error-datos'); }
    // Sin conexión: se trabaja con la copia de este navegador.
    if (!copia) throw new Error('sin-red');
    enLinea = false;
    remoto = anterior;
    setTimeout(() => toast('Sin conexión: los cambios se guardan en este navegador y se sincronizan al volver'), 800);
    return copia;
  }
}
function anotarConflictos(destino, copia, conflictos) {
  if (!conflictos.length) return;
  destino.conflictos = [...(copia?.conflictos || []), ...conflictos.map(c => ({ ...c, cuando: ahora() }))];
  setTimeout(() => toast(`${conflictos.length} ${conflictos.length === 1 ? 'dato cambió' : 'datos cambiaron'} también en otro lado: se conservaron las dos versiones (abajo, en «Datos»)`), 700);
}
// Se firman solo las que faltan: con la misma dirección, el navegador reutiliza las imágenes que ya bajó.
async function firmarMedios(d) {
  try {
    const visto = leerJSON(store.get(mediosKey));
    if (!medios.size && visto?.pid === nube.pid) { medios = new Map(visto.mapa); mediosVencen = visto.vencen; }
    const vigentes = mediosVencen - Date.now() > 45 * 60000;
    const faltan = [...new Set([...rutasMedia(d), ...rutasMedia(base || {})])].filter(r => !vigentes || !medios.has(r));
    if (!faltan.length) return;
    const pedido = Date.now(), nuevas = await nube.firmar(faltan);
    medios = vigentes ? new Map([...medios, ...nuevas]) : nuevas;
    if (!vigentes) mediosVencen = pedido + 4 * 3600000;
    store.set(mediosKey, JSON.stringify({ pid: nube.pid, vencen: mediosVencen, mapa: [...medios] }));
  } catch { /* las imágenes esperan a la conexión */ }
}
// Ruta de una foto o referente («media/…»): tal cual en local; URL firmada que caduca en la nube.
export const fuente = src => !enNube || !/^media\//.test(src || '') ? src : (medios.get(src) || '');

let cola = Promise.resolve();
let temporizador = null;
const editandoAlgo = () => { const a = document.activeElement; return Boolean(a && a !== document.body && (a.matches('input, textarea, select, [contenteditable]') || a.closest('.nota-form'))); };
let repintarPendiente = false;
export function sincronizar() {
  if (!nube) return cola;
  cola = cola.then(async () => {
    try {
      const { filas, original: semilla } = separar(await nube.leer());
      // Sin la fila del original, la base no reconoce la sesión (las tablas llegan vacías): no se toca nada.
      if (!semilla) { if (!await nube.proyecto()) { sesionCaida(); return; } }
      else { base = semilla; store.set(originalKey, JSON.stringify(base)); }
      const nuevo = filasADoc(filas), alEmpezar = sinLocal(doc);
      const { doc: subido, conflictos } = fusionar(remoto || nuevo, alEmpezar, nuevo);
      let fusion = subido;
      if (doc.conflictos) fusion.conflictos = doc.conflictos;
      anotarConflictos(fusion, doc, conflictos);
      const cambios = diferencias(nuevo, fusion, canon);
      if (Object.keys(cambios).length) { estadoGuardado('sincronizando…'); await nube.aplicar(cambios); }
      // Lo que alguien cambió aquí mientras se subía se conserva, y sale en la próxima sincronización.
      const enLaBase = sinLocal(fusion);
      if (canon(sinLocal(doc)) !== canon(alEmpezar)) { fusion = fusionar(alEmpezar, sinLocal(doc), enLaBase).doc; if (doc.conflictos) fusion.conflictos = doc.conflictos; }
      if (doc.actualizado) fusion.actualizado = doc.actualizado;
      const cambioAjeno = conflictos.length > 0 || canon(sinLocal(fusion)) !== canon(sinLocal(doc));
      if (cambioAjeno) enSitio(doc, fusion);
      remoto = enLaBase;
      store.set(remotoKey, JSON.stringify(remoto));
      store.set(docKey, JSON.stringify(doc));
      if (!enLinea) toast('Conexión de vuelta: todo sincronizado');
      enLinea = true;
      estadoGuardado('sincronizado');
      if (cambioAjeno) {
        const faltan = rutasMedia(doc).filter(r => !medios.has(r));
        if (faltan.length) await firmarMedios(doc);
        if (editandoAlgo()) repintarPendiente = true; else for (const fn of repintores) fn(doc);
      }
    } catch {
      if (enLinea) toast('Sin conexión: los cambios quedan en este navegador y se sincronizan al volver');
      enLinea = false;
      estadoGuardado('sin conexión · guardado en este navegador');
    }
  });
  return cola;
}
// La sesión dejó de valer a mitad de uso: los cambios se quedan en este navegador y se pide la palabra.
// Al volver a entrar, la carga fusiona esta copia con la base (nada se pierde).
function sesionCaida() {
  store.remove(sesionKey); store.remove(mediosKey);
  nube = null;
  estadoGuardado('sesión cerrada · cambios guardados en este navegador');
  mostrarAcceso('sesion-invalida');
  $('[data-acceso]')?.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
}
// Salir: se sube lo pendiente, se cierra la sesión en la base y se olvidan la sesión y los datos de este navegador.
async function salir() {
  if (nube) {
    await sincronizar();
    if (!enLinea) { toast('Sin conexión: hay cambios sin subir. Conéctense antes de salir'); return; }
    const token = sesion?.token;
    if (token) await fetch(`${nubeConfig.url}/rest/v1/rpc/salir`, { method: 'POST', headers: { apikey: nubeConfig.llave, 'x-clave': token, 'Content-Type': 'application/json' }, body: '{}' }).catch(() => {});
  }
  for (const k of [sesionKey, docKey, remotoKey, mediosKey, originalKey, respaldoKey, `interno.nube.imagenes.${ruta}`]) store.remove(k);
  try { indexedDB.deleteDatabase(`interno-imagenes-${ruta}`); } catch { /* nada que borrar */ }
  location.replace(location.pathname);
}
function vigilarNube() {
  if (!nube) return;
  const pronto = () => { clearTimeout(temporizador); temporizador = setTimeout(sincronizar, 400); };
  addEventListener('online', pronto);
  addEventListener('focus', pronto);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pronto(); });
  document.addEventListener('focusout', () => setTimeout(() => { if (repintarPendiente && !editandoAlgo()) { repintarPendiente = false; for (const fn of repintores) fn(doc); } }, 50));
  setInterval(() => { if (!document.hidden) sincronizar(); }, 30000);
  setInterval(() => firmarMedios(doc), 15 * 60000);
}
const repintores = [];
export const alCambiar = fn => repintores.push(fn);
export function guardar(motivo) {
  doc.actualizado = ahora();
  const ok = store.set(docKey, JSON.stringify(doc));
  if (nube) { estadoGuardado(ok ? 'guardando…' : 'no se pudo guardar: descarga una copia'); clearTimeout(temporizador); temporizador = setTimeout(sincronizar, 600); }
  else estadoGuardado(ok ? 'guardado en este navegador' : 'no se pudo guardar: descarga una copia');
  if (motivo) toast(motivo);
  for (const fn of repintores) fn(doc);
}
function estadoGuardado(texto) {
  const span = $('[data-guardado]');
  if (span) span.textContent = texto ? ` · ${texto}` : '';
}

// ── Personas: ¿quién eres? ───────────────────────────────────────────────
// Sin cuentas: cada persona elige su nombre una vez y queda recordado en su navegador.
export const quien = () => {
  const nombre = store.get(`interno.quien.${ruta}`);
  return doc?.personas?.find(p => p.nombre === nombre) || null;
};
export const esEquipo = () => quien()?.rol === 'equipo';
// Para editar hay que decir quién eres: así cada cambio queda firmado.
// Si falta, se pregunta ahí mismo (panel flotante, sin mover la página) y luego sigue con lo que iba a hacer.
export function exigirQuien(despues) {
  if (quien()) { despues?.(quien()); return quien(); }
  pedirQuien(despues);
  return null;
}
let pendiente = null;
export function pedirQuien(despues) {
  if (!doc?.personas?.length) return;
  pendiente = despues || null;
  const anterior = document.activeElement;
  let panel = $('[data-quien-flota]');
  if (!panel) {
    panel = el('div', { class: 'quien-flota', 'data-quien-flota': '', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'quien-flota-t' });
  }
  // Dentro del panel abierto, si hay uno: lo que está fuera de un diálogo modal no se puede tocar.
  ($$('dialog[open]').at(-1) || document.body).append(panel);
  const cerrar = () => { panel.hidden = true; pendiente = null; anterior?.focus?.({ preventScroll: true }); };
  panel.replaceChildren(
    el('p', { class: 'quien-flota-t', id: 'quien-flota-t', text: '¿Quién eres?' }),
    el('p', { class: 'quien-flota-n', text: 'Así cada cambio queda firmado. Se recuerda en este navegador.' }),
    el('div', { class: 'quien-flota-op' }, ...doc.personas.map(persona => el('button', { type: 'button', onclick: () => { panel.hidden = true; elegirPersona(persona); anterior?.focus?.({ preventScroll: true }); } },
      el('span', { text: persona.nombre }), el('small', { text: persona.rol === 'equipo' ? 'Paula & Kevin' : 'La pareja' })))),
    el('button', { type: 'button', class: 'quien-flota-x', 'aria-label': 'Cerrar', text: '×', onclick: cerrar }));
  panel.onkeydown = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(); } };
  panel.hidden = false;
  $('.quien-flota-op button', panel).focus({ preventScroll: true });
}
let alElegir = () => {};
function elegirPersona(persona) {
  store.set(`interno.quien.${ruta}`, persona.nombre);
  alElegir();
  toast(`Hola, ${persona.nombre}`);
  for (const fn of repintores) fn(doc);
  const accion = pendiente;
  pendiente = null;
  accion?.(persona);
}
function selectorQuien() {
  const caja = $('[data-quien]');
  if (!caja || !doc.personas?.length) return;
  const etiqueta = $('[data-quien-actual]', caja);
  const opciones = $('[data-quien-opciones]', caja);
  const pintar = () => {
    const actual = quien();
    etiqueta.textContent = actual ? actual.nombre : '¿Quién eres?';
    caja.classList.toggle('elegido', Boolean(actual));
    for (const boton of $$('button[data-nombre]', opciones)) boton.setAttribute('aria-pressed', String(boton.dataset.nombre === actual?.nombre));
  };
  alElegir = pintar;
  opciones.replaceChildren(...doc.personas.map(persona => el('button', { type: 'button', 'data-nombre': persona.nombre, onclick: () => {
    caja.open = false;
    $('summary', caja).focus({ preventScroll: true });
    elegirPersona(persona);
  } }, el('span', { text: persona.nombre }), el('small', { text: persona.rol === 'equipo' ? 'Paula & Kevin' : 'La pareja' }))));
  if (enNube) opciones.append(el('button', { type: 'button', class: 'quien-salir', 'data-salir': '', onclick: () => { caja.open = false; salir(); } },
    el('span', { text: 'Salir' }), el('small', { text: 'Olvidar en este navegador' })));
  pintar();
  caja.addEventListener('keydown', event => { if (event.key === 'Escape' && caja.open) { caja.open = false; $('summary', caja).focus(); } });
  document.addEventListener('click', event => { if (caja.open && !caja.contains(event.target)) caja.open = false; });
  caja.hidden = false;
}

// ── Avances: porcentaje y estado ─────────────────────────────────────────
export const estadoDe = pct => pct >= 100 ? 'finalizado' : pct > 0 ? 'en-curso' : 'pendiente';
const estadoTexto = { pendiente: 'Por hacer', 'en-curso': 'En curso', finalizado: 'Finalizado' };
// Total del proceso: promedio ponderado de las secciones activas y en expectativa (estas cuentan 0 % hasta abrirse).
const enlaces = () => $$('[data-capsula] a[data-avance]').filter(a => a.dataset.avance !== 'index');
export const pctDe = slugAvance => Math.max(0, Math.min(100, Math.round(Number(doc?.avances?.[slugAvance]?.pct) || 0)));
export const pesoDe = slugAvance => { const a = $(`[data-capsula] a[data-avance="${slugAvance}"]`); const p = Number(doc?.avances?.[slugAvance]?.peso ?? a?.dataset.peso ?? 1); return p >= 0 ? p : 1; };
export const general = () => {
  let suma = 0, pesos = 0;
  for (const a of enlaces()) { const s = a.dataset.avance, p = pesoDe(s); suma += pctDe(s) * p; pesos += p; }
  return pesos ? Math.round(suma / pesos) : 0;
};

function pintarCapsula() {
  for (const link of $$('[data-capsula] a[data-avance]')) link.dataset.estado = link.dataset.avance === 'index' ? '' : estadoDe(pctDe(link.dataset.avance));
  const corto = $('[data-avance-corto]');
  if (corto && !$('.page-head.espera')) corto.textContent = pctDe(slug) ? `Avance ${pctDe(slug)} %` : 'Para revisar';
}

// Medidor de un avance: porcentaje, estado, quién lo fijó y cuándo. Solo Paula o Kevin lo ajustan.
export function medidor(contenedor, slugAvance) {
  const datos = doc.avances?.[slugAvance] || {};
  const pct = pctDe(slugAvance);
  const estado = estadoDe(pct);
  const numero = el('b', { class: 'med-pct' }, String(pct), el('span', { text: '%' }));
  const barra = el('i', { style: { width: `${pct}%` } });
  const insignia = el('span', { class: 'badge', 'data-estado': estado, text: estadoTexto[estado] });
  const partes = [
    el('div', { class: 'med-top' }, numero, insignia),
    el('div', { class: 'med-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct), 'aria-label': 'Avance' }, barra),
    datos.nota ? el('p', { class: 'med-nota', text: datos.nota }) : null,
    datos.por ? el('p', { class: 'med-por', text: `Lo marcó ${datos.por} · ${cuandoCorto(datos.cuando)}` }) : null
  ];
  if (esEquipo()) {
    const rango = el('input', { type: 'range', min: '0', max: '100', step: '5', value: String(pct), 'aria-label': 'Porcentaje del avance' });
    const nota = el('input', { type: 'text', value: datos.nota || '', placeholder: '¿Qué falta?', 'aria-label': 'Qué falta para terminar' });
    const peso = el('input', { type: 'number', min: '0', max: '10', step: '0.5', value: String(pesoDe(slugAvance)), 'aria-label': 'Peso en el total del proceso' });
    const vista = valor => {
      const e = estadoDe(valor);
      numero.firstChild.textContent = String(valor);
      barra.style.width = `${valor}%`;
      insignia.dataset.estado = e;
      insignia.textContent = estadoTexto[e];
    };
    const confirmar = () => {
      const valor = Number(rango.value), texto = nota.value.trim(), p = Number(peso.value);
      if (valor === pct && texto === (datos.nota || '') && p === pesoDe(slugAvance)) return;
      doc.avances ||= {};
      const anterior = doc.avances[slugAvance] || {};
      doc.avances[slugAvance] = { pct: valor, nota: texto, ...(p >= 0 && p !== Number($(`[data-capsula] a[data-avance="${slugAvance}"]`)?.dataset.peso ?? 1) ? { peso: p } : {}), por: quien().nombre, cuando: ahora(),
        historial: [...(anterior.historial || []), { pct: anterior.pct ?? 0, nota: anterior.nota || '', por: anterior.por || '', cuando: anterior.cuando || '' }] };
      guardar(valor >= 100 ? '¡Avance finalizado! ✓' : `Avance guardado: ${valor}%`);
    };
    rango.addEventListener('input', () => vista(Number(rango.value)));
    rango.addEventListener('change', confirmar);
    nota.addEventListener('change', confirmar);
    peso.addEventListener('change', confirmar);
    partes.push(el('div', { class: 'med-edit' }, el('span', { class: 'med-edit-label', text: `${quien().nombre}, ajusta el avance` }), rango, nota,
      el('label', { class: 'med-peso' }, 'Peso en el total ', peso)));
  } else if (quien()) {
    partes.push(el('p', { class: 'med-hint', text: 'Solo Paula o Kevin ajustan el porcentaje.' }));
  }
  contenedor.dataset.estado = estado;
  contenedor.replaceChildren(...partes.filter(Boolean));
}

// ── Avisos ───────────────────────────────────────────────────────────────
export function toast(texto) {
  const t = $('[data-toast]');
  if (!t) return;
  t.textContent = texto;
  try { if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); } catch { /* navegador sin popover: queda en la página */ }
  t.classList.add('show');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('show'), 2400);
}
const mensajes = {
  'sin-sesion': [['Este espacio es', 'privado.'], 'Escriban la palabra clave del proyecto. Se recuerda en este navegador; para olvidarla, «Salir» en el menú de ¿Quién eres?'],
  'sesion-invalida': [['Vuelvan a', 'entrar.'], 'La sesión se cerró: la palabra clave cambió o pasaron 90 días. Lo que hayan escrito quedó guardado en este navegador y se sube al entrar.'],
  'sin-conexion': ['Espacio sin conectar.', 'Este espacio todavía no está conectado a su base de datos. Avísale a Kevin.'],
  'sin-red': ['Sin conexión.', 'No pudimos traer los datos del proyecto. Revisa tu conexión y recarga la página.'],
  'sin-local': ['No hay datos locales.', 'Para la vista previa local falta private/interno/<ruta>/datos-local.json, o el servidor no es npm start.']
};
function mostrarAcceso(codigo) {
  const panel = $('[data-acceso]');
  if (!panel) return;
  const [titulo, texto] = mensajes[codigo] || ['No se pudo abrir el proyecto.', 'Recarga la página. Si sigue igual, avísale a Kevin.'];
  const h = $('[data-acceso-titulo]', panel);
  if (Array.isArray(titulo)) h.replaceChildren(`${titulo[0]} `, el('em', { text: titulo[1] })); else h.textContent = titulo;
  $('[data-acceso-texto]', panel).textContent = texto;
  const entrada = codigo === 'sin-sesion' || codigo === 'sesion-invalida';
  panel.classList.toggle('entrada', entrada);
  if (entrada) document.body.dataset.acceso = 'entrar';
  panel.hidden = false;
  if (entrada) formularioEntrar(panel);
}
// Entrar con la palabra clave: la base la valida (hash lento con sal, límite de intentos) y devuelve la sesión.
function formularioEntrar(panel) {
  const form = $('[data-entrar]', panel);
  if (!form || form.dataset.listo) { if (form) form.hidden = false; return; }
  form.dataset.listo = '1';
  form.hidden = false;
  const campo = $('input[name="palabra"]', form);
  const boton = $('button[type="submit"]', form);
  const aviso = $('[data-entrar-msg]', form);
  const ver = $('[data-ver]', form);
  ver?.addEventListener('click', () => {
    const oculto = campo.type === 'password';
    campo.type = oculto ? 'text' : 'password';
    ver.setAttribute('aria-pressed', String(oculto));
    ver.textContent = oculto ? 'Ocultar' : 'Ver';
    campo.focus();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const palabra = campo.value;
    if (!palabra.trim()) { aviso.textContent = 'Escriban la palabra clave.'; campo.focus(); return; }
    boton.disabled = true;
    aviso.textContent = 'Revisando…';
    try {
      const r = await fetch(`${nubeConfig.url}/rest/v1/rpc/entrar`, { method: 'POST', cache: 'no-store',
        headers: { apikey: nubeConfig.llave, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_ruta: ruta, p_palabra: palabra }) });
      if (!r.ok) throw new Error(`http-${r.status}`);
      const respuesta = await r.json();
      if (respuesta?.estado === 'ok' && respuesta.token) {
        store.set(sesionKey, JSON.stringify({ token: respuesta.token, vence: respuesta.vence }));
        campo.value = '';
        aviso.textContent = 'Listo, entrando…';
        location.reload();
        return;
      }
      aviso.textContent = respuesta?.estado === 'espera' ? 'Demasiados intentos, esperen unos minutos.' : 'Esa no es la palabra clave. Revisen e intenten de nuevo.';
      campo.select();
    } catch {
      aviso.textContent = 'No hay conexión con la base. Revisen el internet e intenten de nuevo.';
    }
    boton.disabled = false;
  });
  setTimeout(() => campo.focus({ preventScroll: true }), 300);
}

// ── Copias: descargar, abrir y volver al original ────────────────────────
const resumir = v => { const t = typeof v === 'string' ? v : JSON.stringify(v); return t && t.length > 160 ? `${t.slice(0, 158)}…` : (t ?? 'vacío'); };
function descargar(texto, nombre) {
  const a = el('a', { href: URL.createObjectURL(new Blob([texto], { type: 'application/json' })), download: nombre });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
function panelDatos() {
  const panel = $('[data-panel-datos]');
  if (!panel) return;
  $('[data-donde]', panel).textContent = modo === 'local'
    ? 'Dónde se guarda: solo en este navegador (vista previa local). Descarga una copia para no perder nada.'
    : 'Dónde se guarda: en la base de datos privada del proyecto; los cuatro ven lo mismo. Si no hay conexión, se guarda en este navegador y se sincroniza al volver.';
  if (enNube) { $('[data-importar]', panel).closest('label').hidden = true; $('[data-restablecer]', panel).hidden = true; }
  $('[data-exportar]', panel).addEventListener('click', () => {
    descargar(JSON.stringify(doc, null, 2), `proyecto-${ruta}-${hoyISO()}.json`);
    toast('Copia descargada');
  });
  $('[data-importar]', panel).addEventListener('change', async event => {
    const archivo = event.target.files[0];
    if (!archivo) return;
    try {
      const nuevo = JSON.parse(await archivo.text());
      if (!nuevo || typeof nuevo !== 'object' || !nuevo.proyecto) throw new Error();
      respaldar('antes de abrir otra copia');
      store.set(docKey, JSON.stringify(nuevo));
      location.reload();
    } catch { toast('Ese archivo no es una copia del proyecto'); }
  });
  const restablecer = $('[data-restablecer]', panel);
  restablecer.addEventListener('click', () => {
    if (!restablecer.dataset.arm) {
      restablecer.dataset.arm = '1';
      restablecer.textContent = '¿Seguro? Se borran los cambios de este navegador';
      setTimeout(() => { delete restablecer.dataset.arm; restablecer.textContent = 'Volver al archivo original'; }, 3500);
      return;
    }
    respaldar('antes de volver al archivo original');
    store.remove(docKey);
    location.reload();
  });
  const extra = el('div', { class: 'datos-extra' });
  $('.datos-acciones', panel).after(extra);
  const pintarExtra = () => {
    const lista = respaldos();
    const conflictos = doc.conflictos || [];
    extra.replaceChildren(...[
      lista.length ? el('div', { class: 'respaldos' }, el('p', { class: 'datos-t', text: 'Respaldos automáticos de este navegador' }),
        ...lista.map(r => el('button', { type: 'button', class: 'btn ghost', text: `Descargar respaldo · ${cuandoCorto(r.cuando)} · ${r.motivo}`, onclick: () => descargar(r.texto, `respaldo-${ruta}-${r.cuando.slice(0, 16).replace(/[:T]/g, '-')}.json`) }))) : null,
      conflictos.length ? el('div', { class: 'conflictos' }, el('p', { class: 'datos-t', text: `Datos con dos versiones (${conflictos.length}): se dejó la editada` }),
        ...conflictos.map((c, i) => el('div', { class: 'conflicto' },
          el('p', { class: 'c-ruta', text: c.ruta.join(' › ') }),
          el('p', {}, el('b', { text: 'Editada: ' }), resumir(c.tuya)),
          el('p', {}, el('b', { text: enNube ? 'La otra versión: ' : 'Archivo: ' }), resumir(c.archivo)),
          el('div', { class: 'datos-acciones' },
            el('button', { type: 'button', class: 'btn ghost', text: 'Quedarse con la editada', onclick: () => exigirQuien(() => { doc.conflictos.splice(i, 1); guardar('Listo'); }) }),
            el('button', { type: 'button', class: 'btn ghost', text: enNube ? 'Usar la otra versión' : 'Usar la del archivo', onclick: () => exigirQuien(() => { ponerEn(doc, c.ruta, structuredClone(c.archivo)); doc.conflictos.splice(i, 1); guardar(enNube ? 'Se usó la otra versión' : 'Se usó la versión del archivo'); }) }))))) : null
    ].filter(Boolean));
  };
  alCambiar(pintarExtra);
  pintarExtra();
  panel.hidden = false;
}

// ── Movimiento ───────────────────────────────────────────────────────────
// Títulos que suben palabra por palabra, apariciones al hacer scroll y números que cuentan.
export function dividir(nodo) {
  let d = 0;
  const partes = [...nodo.childNodes];
  nodo.textContent = '';
  const palabra = (texto, etiqueta) => {
    const w = el('span', { class: 'w', style: { '--d': String(d++) } });
    w.append(el(etiqueta || 'span', { text: texto }));
    nodo.append(w);
  };
  for (const parte of partes) {
    if (parte.nodeType === 3 || parte.tagName === 'EM') {
      const etiqueta = parte.nodeType === 3 ? null : 'em';
      for (const t of parte.textContent.split(/(\s+)/)) {
        if (!t) continue;
        if (/^\s+$/.test(t)) nodo.append(' '); else palabra(t, etiqueta);
      }
    } else nodo.append(parte);
  }
  nodo.classList.add('split');
}
const observador = ANIM ? new IntersectionObserver(entradas => {
  for (const e of entradas) if (e.isIntersecting) { e.target.classList.add('in'); observador.unobserve(e.target); e.target._alVer?.(); }
}, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }) : null;
export function animar(scope = document) {
  for (const titulo of $$('.display:not(.split)', scope)) dividir(titulo);
  for (const grupo of $$('.stag', scope)) [...grupo.children].forEach((hijo, i) => hijo.style.setProperty('--d', String(i)));
  for (const nodo of $$('.rv:not(.in), .split:not(.in), .stag:not(.in), .q:not(.in)', scope)) ANIM ? observador.observe(nodo) : nodo.classList.add('in');
}
// El número final queda escrito desde el principio; la cuenta desde cero es solo un efecto al entrar en pantalla.
export function contar(nodo, hasta) {
  nodo.textContent = String(hasta);
  if (!ANIM) return;
  const objetivo = (nodo.nodeType === 1 ? nodo : nodo.parentElement).closest('.counters, .general, section');
  const correr = () => {
    const t0 = performance.now();
    const paso = t => { const k = Math.min((t - t0) / 1400, 1); nodo.textContent = String(Math.round(hasta * (1 - Math.pow(1 - k, 4)))); if (k < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  };
  const vigia = new IntersectionObserver(([e]) => { if (e.isIntersecting) { vigia.disconnect(); correr(); } }, { threshold: 0.3 });
  vigia.observe(objetivo);
}
// Índice de la página: los títulos de sus partes, siempre a la vista bajo el menú. Con data-hojas en el contenedor,
// se ve una parte a la vez (como separadores de una libreta); si no, el índice desplaza hasta cada una.
function indicePagina() {
  if (['index', 'referentes', 'concepto', 'storyboard', 'produccion', 'ilustracion'].includes(slug)) return;
  const partes = $$('main section').filter(s => !s.matches('.page-head,[data-acceso]') && $('h2', s) && !s.parentElement.closest('section'));
  if (partes.length < 2) return;
  const hojas = Boolean($('[data-hojas]')), llave = `interno.hoja.${ruta}.${slug}`;
  const nombre = s => s.dataset.nombre || $('h2', s).textContent.trim().replace(/\s+/g, ' ').replace(/\.$/, '');
  const barra = el('nav', { class: 'indice', 'aria-label': 'En esta página' }, ...partes.map((s, i) => el('button', { type: 'button', text: nombre(s), onclick: () => { marcar(i); if (hojas) { mostrar(i); try { sessionStorage.setItem(llave, i); } catch { /* sin memoria */ } scrollTo({ top: barra.offsetTop - 60, behavior: 'instant' }); } else s.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); } })));
  const marcar = i => [...barra.children].forEach((b, k) => { if (k === i) { b.setAttribute('aria-current', 'true'); barra.scrollTo({ left: b.offsetLeft - barra.clientWidth / 2 + b.offsetWidth / 2, behavior: RM ? 'auto' : 'smooth' }); } else b.removeAttribute('aria-current'); });
  const mostrar = i => partes.forEach((s, k) => { s.hidden = k !== i; });
  partes[0].closest('[data-hojas]') ? $('[data-hojas]').before(barra) : partes[0].before(barra);
  if (hojas) { let i = 0; try { i = Math.min(partes.length - 1, Number(sessionStorage.getItem(llave)) || 0); } catch { /* sin memoria */ } mostrar(i); marcar(i); addEventListener('beforeprint', () => partes.forEach(s => { s.hidden = false; })); return; }
  const vigia = new IntersectionObserver(xs => { for (const x of xs) if (x.isIntersecting) marcar(partes.indexOf(x.target)); }, { rootMargin: '-30% 0px -65% 0px' });
  partes.forEach(s => vigia.observe(s));
  marcar(0);
}

// ── Arranque común ───────────────────────────────────────────────────────
// Cada página pasa su función de pintado; se vuelve a llamar con cada cambio (editar, elegir persona).
// Las imágenes que aún bajan muestran un velo suave en su lugar (interno-comun.css).
for (const tipo of ['load', 'error']) document.addEventListener(tipo, e => { if (e.target.tagName === 'IMG') e.target.dataset.ok = ''; }, true);
// Mientras llegan los datos, la página muestra su forma y qué está haciendo (viene en el HTML, no espera a nada).
function terminarCarga() { $('[data-carga]')?.remove(); delete document.body.dataset.cargando; }
export async function iniciar(pintarPagina) {
  vigilarPintura();
  const aviso = $('[data-carga-t]'), tardanza = [setTimeout(() => { if (aviso) aviso.textContent = 'Está tardando un poco más de lo normal. Ya casi…'; }, 6000), setTimeout(() => { if (aviso) aviso.textContent = 'La conexión está muy lenta. Revisen el internet y recarguen la página.'; }, 25000)];
  const menu = $('[data-capsula]'), mas = $('[data-mas]');
  const actual = $('a.on', menu || document);
  if (menu && actual) menu.firstElementChild.scrollLeft = actual.offsetLeft - 24;
  if (mas) {
    document.addEventListener('click', e => { if (mas.open && !mas.contains(e.target)) mas.open = false; });
    mas.addEventListener('keydown', e => { if (e.key === 'Escape') { mas.open = false; $('summary', mas).focus(); } });
  }
  // La pintura no espera a la base: si los datos no están ya, se abre sobre la página armándose.
  let destapa = null;
  const destapar = () => destapa ||= revelar();
  const reloj = setTimeout(destapar, 0);
  try {
    doc = await cargar();
  } catch (error) {
    tardanza.forEach(clearTimeout); terminarCarga();
    mostrarAcceso(error.message);
    animar();
    pintarPagina?.(null);
    destapar();
    return;
  }
  clearTimeout(reloj); tardanza.forEach(clearTimeout);
  const esperaba = Boolean(destapa);
  if (esperaba) await destapa; // pintar todo a mitad de la animación la haría saltar
  terminarCarga();
  const p = doc.proyecto || {};
  const [uno, dos] = p.pareja || [];
  if (uno && dos) document.title = document.title.replace('Espacio de proyecto', `${uno} & ${dos}`);
  if (p.contexto) $('[data-campo="contexto"]').textContent = p.contexto;
  for (const fecha of $$('[data-campo="fecha-corta"]')) fecha.textContent = p.boda?.fecha ? fdots(p.boda.fecha) : '';
  delete document.body.dataset.acceso;
  estadoGuardado(modo === 'local' ? (store.get(docKey) ? 'cambios guardados en este navegador' : 'solo en este navegador') : enLinea ? 'sincronizado' : 'sin conexión · guardado en este navegador');
  if (modo === 'local') document.body.dataset.modo = 'local';
  for (const bloque of $$('[data-requiere-datos]')) bloque.hidden = false;
  selectorQuien();
  panelDatos();
  const repintar = () => {
    pintarCapsula();
    for (const m of $$('[data-medidor]')) medidor(m, m.dataset.medidor);
    pintarPagina?.(doc);
  };
  alCambiar(repintar);
  repintar();
  animar();
  indicePagina();
  import('./charla.js').then(m => m.prepararCharla(doc));
  if (esperaba && !RM && document.body.dataset.tema === 'pincel') for (const bloque of $$('[data-requiere-datos]')) bloque.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });
  await destapar();
  vigilarNube();
  if (nube && (!enLinea || alInstante)) sincronizar();
}
