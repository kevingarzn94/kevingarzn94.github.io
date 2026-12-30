// Editor de notas compartido: Brief (cada respuesta y «Complementar»), secciones en expectativa y Color.
// Cada hilo vive en doc.hilos[clave]. Las notas se escriben en su lugar (sin saltos de página ni tocar el #),
// se firman con quien las escribe y quedan marcadas «Lo que dijeron» (la pareja) o «Nuestra lectura» (el equipo).
// Imágenes: se comprimen en el navegador (máx. 1600 px, ~0,8, meta < 300 KB) y al redibujarlas en un lienzo se
// pierden los metadatos EXIF, GPS incluido. Sin base de datos en línea se guardan en IndexedDB de este navegador.
import { $, el, doc, guardar, quien, esEquipo, exigirQuien, cuandoCorto, ahora, toast, ruta, modo, nubeActiva } from './nucleo.js';

export const origenDe = persona => persona?.rol === 'pareja' ? 'dijeron' : 'lectura';
export const marcaOrigen = valor => el('span', { class: 'origin', 'data-origen': valor, text: valor === 'dijeron' ? 'Lo que dijeron' : 'Nuestra lectura' });
const nuevoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

// ── Links: solo http y https, mostrados limpios (dominio y ruta corta) ────
const URLS = /\b((?:https?:\/\/|www\.)[^\s<>"']+[^\s<>"'.,;:!?)\]])/gi;
export function enlaceSeguro(texto) {
  try {
    const u = new URL(/^https?:\/\//i.test(texto) ? texto : `https://${texto}`);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u : null;
  } catch { return null; }
}
export const etiquetaEnlace = u => { const ruta = u.pathname.replace(/\/$/, ''); const corta = ruta.length > 28 ? `${ruta.slice(0, 26)}…` : ruta; return `${u.hostname.replace(/^www\./, '')}${corta}`; };
export function enlace(u) { return el('a', { class: 'enlace', href: u.href, target: '_blank', rel: 'noopener noreferrer', title: u.href }, el('span', { 'aria-hidden': 'true', text: '↗ ' }), etiquetaEnlace(u)); }
export function textoConEnlaces(texto) {
  const partes = [];
  let ultimo = 0;
  for (const m of texto.matchAll(URLS)) {
    const u = enlaceSeguro(m[1]);
    if (!u) continue;
    if (m.index > ultimo) partes.push(texto.slice(ultimo, m.index));
    partes.push(enlace(u));
    ultimo = m.index + m[1].length;
  }
  if (ultimo < texto.length) partes.push(texto.slice(ultimo));
  return partes;
}

// ── Imágenes: compresión en el navegador y almacén local ─────────────────
const MAX_LADO = 1600, META = 300 * 1024;
const lienzoABlob = (lienzo, tipo, calidad) => new Promise(listo => lienzo.toBlob(listo, tipo, calidad));
async function decodificar(archivo) {
  try { return await createImageBitmap(archivo, { imageOrientation: 'from-image' }); } catch { /* sigue con un elemento de imagen: así Safari lee HEIC */ }
  const url = URL.createObjectURL(archivo);
  try { const imagen = new Image(); imagen.src = url; await imagen.decode(); return imagen; } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
export async function comprimir(archivo) {
  let fuente;
  try { fuente = await decodificar(archivo); } catch { throw new Error('formato'); }
  const ancho = fuente.width || fuente.naturalWidth, alto = fuente.height || fuente.naturalHeight;
  let lado = Math.min(MAX_LADO, Math.max(ancho, alto));
  for (let intento = 0; intento < 4; intento++) {
    const k = lado / Math.max(ancho, alto);
    const lienzo = el('canvas', { width: String(Math.round(ancho * k)), height: String(Math.round(alto * k)) });
    lienzo.getContext('2d').drawImage(fuente, 0, 0, lienzo.width, lienzo.height);
    // WebP si el navegador sabe escribirlo; si no, JPEG. El lienzo no lleva EXIF.
    let tipo = 'image/webp';
    let blob = await lienzoABlob(lienzo, tipo, 0.8);
    if (!blob || blob.type !== tipo) { tipo = 'image/jpeg'; blob = await lienzoABlob(lienzo, tipo, 0.8); }
    for (let calidad = 0.7; blob.size > META && calidad >= 0.45; calidad -= 0.1) blob = await lienzoABlob(lienzo, tipo, calidad);
    if (blob.size <= META || intento === 3) { fuente.close?.(); return { blob, ancho: lienzo.width, alto: lienzo.height, tipo }; }
    lado = Math.round(lado * 0.8);
  }
  throw new Error('formato');
}
let baseImagenes = null;
const abrirBase = () => baseImagenes ||= new Promise((listo, falla) => {
  const pedido = indexedDB.open(`interno-imagenes-${ruta}`, 1);
  pedido.onupgradeneeded = () => pedido.result.createObjectStore('imagenes');
  pedido.onsuccess = () => listo(pedido.result);
  pedido.onerror = () => falla(pedido.error);
});
const operar = async (forma, accion) => { const base = await abrirBase(); return new Promise((listo, falla) => { const t = base.transaction('imagenes', forma); const r = accion(t.objectStore('imagenes')); t.oncomplete = () => listo(r?.result); t.onerror = () => falla(t.error); }); };
// En la nube: además del navegador (copia rápida), al bucket privado en <proyecto>/notas/<id>.
// Si no hay conexión, queda pendiente y se sube al volver.
const PENDIENTES = `interno.nube.imagenes.${ruta}`;
const pendientes = () => { try { return JSON.parse(localStorage.getItem(PENDIENTES) || '[]'); } catch { return []; } };
const ponerPendientes = lista => { try { localStorage.setItem(PENDIENTES, JSON.stringify([...new Set(lista)])); } catch { /* sin almacenamiento */ } };
async function subirPendientes() {
  const nube = nubeActiva();
  if (!nube?.pid) return;
  const quedan = [];
  for (const id of pendientes()) {
    const blob = await leerImagen(id).catch(() => null);
    if (!blob) continue;
    try { await nube.subir(`notas/${id}`, blob); } catch { quedan.push(id); }
  }
  ponerPendientes(quedan);
}
addEventListener('online', subirPendientes);
setTimeout(subirPendientes, 3000);
export async function guardarImagen(id, blob) {
  await operar('readwrite', almacen => almacen.put(blob, id));
  const nube = nubeActiva();
  if (nube?.pid) { try { await nube.subir(`notas/${id}`, blob); } catch { ponerPendientes([...pendientes(), id]); } }
}
export const leerImagen = id => operar('readonly', almacen => almacen.get(id));
export async function borrarImagen(id) {
  await operar('readwrite', almacen => almacen.delete(id));
  ponerPendientes(pendientes().filter(x => x !== id));
  await nubeActiva()?.borrar(`notas/${id}`).catch(() => {});
}
const urls = new Map();
export async function urlDe(id) {
  if (urls.has(id)) return urls.get(id);
  const blob = await leerImagen(id).catch(() => null);
  let url = blob ? URL.createObjectURL(blob) : null;
  if (!url && nubeActiva()?.pid) url = (await nubeActiva().firmar([`notas/${id}`]).catch(() => new Map())).get(`notas/${id}`) || null;
  if (url) urls.set(id, url);
  return url;
}
function miniatura(img, alQuitar) {
  const figura = el('figure', { class: 'mini' });
  const boton = el('button', { type: 'button', class: 'mini-ver', 'aria-label': 'Ver la imagen en grande', onclick: () => ver(img) });
  figura.append(boton);
  urlDe(img.id).then(url => { if (url) boton.append(el('img', { src: url, alt: img.alt || '', loading: 'lazy', decoding: 'async' })); else boton.append(el('span', { class: 'mini-falta', text: modo === 'local' ? 'Imagen en otro navegador' : 'Imagen sin conexión' })); });
  if (alQuitar) figura.append(el('button', { type: 'button', class: 'quitar mini-quitar', 'aria-label': 'Quitar la imagen', text: '×', onclick: alQuitar }));
  return figura;
}
let visor = null;
async function ver(img) {
  const url = await urlDe(img.id);
  if (!url) return toast('Esa imagen está guardada en otro navegador');
  visor ||= (() => {
    const d = el('dialog', { class: 'visor', 'aria-label': 'Imagen' });
    d.addEventListener('click', () => d.close());
    document.body.append(d);
    return d;
  })();
  visor.replaceChildren(el('img', { src: url, alt: img.alt || '' }), el('button', { type: 'button', class: 'visor-cerrar', 'aria-label': 'Cerrar', text: '×' }));
  visor.showModal();
}

// ── El hilo ──────────────────────────────────────────────────────────────
const puedeEditar = nota => quien() && (quien().nombre === nota.por || esEquipo());
export const notasDe = clave => doc.hilos?.[clave] || [];
export function hilo(clave, { tipos = null, boton = '+ Nota', vacio = '' } = {}) {
  const lista = el('div', { class: 'notas' });
  const editor = el('div', { class: 'nota-form', hidden: true });
  const abrir = (previa = null) => exigirQuien(() => abrirEditor(previa));
  function abrirEditor(previa) {
    const persona = quien();
    let tipo = previa?.tipo || tipos?.[0] || null;
    const pendientes = [...(previa?.imagenes || [])];
    const area = el('textarea', { rows: '3', placeholder: persona.rol === 'pareja' ? 'Algo más que quieran contar…' : 'Lo que nos llama la atención, ideas, preguntas…', 'aria-label': 'Texto de la nota' });
    area.value = previa?.texto || '';
    const miniaturas = el('div', { class: 'minis' });
    const pintarMinis = () => miniaturas.replaceChildren(...pendientes.map((img, i) => miniatura(img, () => { pendientes.splice(i, 1); pintarMinis(); })));
    pintarMinis();
    const estado = el('p', { class: 'nota-estado', role: 'status' });
    const sumarArchivos = async archivos => {
      for (const archivo of archivos) {
        if (!archivo.type.startsWith('image/') && archivo.type !== '') continue;
        estado.textContent = 'Preparando la imagen…';
        try {
          const { blob, ancho, alto, tipo: formato } = await comprimir(archivo);
          const id = nuevoId();
          await guardarImagen(id, blob);
          pendientes.push({ id, ancho, alto, bytes: blob.size, tipo: formato, nueva: true });
          pintarMinis();
          estado.textContent = `Imagen lista: ${Math.round(blob.size / 1024)} KB, sin datos de ubicación.${modo === 'local' ? ' Se guarda solo en este navegador.' : ' Se guarda en el espacio privado del proyecto.'}`;
        } catch {
          estado.textContent = 'Este navegador no pudo abrir esa imagen. Prueben con JPEG, PNG o WebP (las HEIC del iPhone se abren en Safari).';
        }
      }
    };
    const entrada = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true });
    entrada.addEventListener('change', () => { sumarArchivos([...entrada.files]); entrada.value = ''; });
    area.addEventListener('paste', e => { const archivos = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith('image/')); if (archivos.length) { e.preventDefault(); sumarArchivos(archivos); } });
    editor.addEventListener('dragover', e => e.preventDefault());
    editor.ondrop = e => { e.preventDefault(); sumarArchivos([...(e.dataTransfer?.files || [])]); };
    const cerrar = () => {
      for (const img of pendientes) if (img.nueva) borrarImagen(img.id).catch(() => {});
      editor.hidden = true;
      editor.replaceChildren();
    };
    const enviar = () => {
      const texto = area.value.trim();
      if (!texto && !pendientes.length) { area.focus({ preventScroll: true }); return; }
      const limpias = pendientes.map(({ nueva, ...img }) => img);
      doc.hilos ||= {};
      const hilo = doc.hilos[clave] ||= [];
      if (previa) {
        for (const img of previa.imagenes || []) if (!limpias.some(x => x.id === img.id)) borrarImagen(img.id).catch(() => {});
        Object.assign(previa, { texto, tipo, imagenes: limpias, editado: { por: persona.nombre, cuando: ahora() } });
      } else {
        hilo.push({ id: nuevoId(), texto, ...(tipo ? { tipo } : {}), imagenes: limpias, por: persona.nombre, cuando: ahora(), origen: origenDe(persona) });
      }
      for (const img of pendientes) delete img.nueva;
      editor.hidden = true;
      editor.replaceChildren();
      guardar(previa ? 'Nota editada' : 'Nota guardada');
    };
    area.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); enviar(); } if (e.key === 'Escape') cerrar(); });
    const selector = tipos ? el('div', { class: 'pills opts mini', role: 'group', 'aria-label': 'Tipo' }, ...tipos.map(t => el('button', { type: 'button', 'data-v': t, class: t === tipo ? 'on' : null, 'aria-pressed': String(t === tipo), text: t, onclick: e => {
      tipo = t;
      for (const b of e.currentTarget.parentElement.children) { b.classList.toggle('on', b.dataset.v === t); b.setAttribute('aria-pressed', String(b.dataset.v === t)); }
      if (t === 'Imagen') entrada.click();
    } }))) : null;
    editor.replaceChildren(...[
      el('p', { class: 'nota-quien' }, `${persona.nombre} · `, marcaOrigen(previa?.origen || origenDe(persona)), previa ? ' · editando' : ''),
      selector, area, miniaturas, estado,
      el('div', { class: 'nota-acciones' },
        el('button', { class: 'btn solid', type: 'button', onclick: enviar, text: previa ? 'Guardar cambios' : 'Guardar' }),
        el('button', { class: 'btn ghost', type: 'button', onclick: cerrar, text: 'Cancelar' }),
        el('button', { class: 'btn ghost', type: 'button', onclick: () => entrada.click(), text: '+ Imagen' }), entrada),
      el('p', { class: 'nota-ayuda', text: 'Pueden pegar un link o una imagen. ⌘/Ctrl + Enter guarda.' })
    ].filter(Boolean));
    editor.hidden = false;
    area.focus({ preventScroll: true });
    if (editor.getBoundingClientRect().bottom > innerHeight - 90) editor.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function borrar(nota, boton) {
    if (!boton.dataset.arm) {
      boton.dataset.arm = '1';
      boton.textContent = '¿Borrar?';
      setTimeout(() => { delete boton.dataset.arm; boton.textContent = 'Borrar'; }, 3000);
      return;
    }
    for (const img of nota.imagenes || []) borrarImagen(img.id).catch(() => {});
    doc.hilos[clave] = notasDe(clave).filter(n => n.id !== nota.id);
    guardar('Nota borrada');
  }
  function refrescar() {
    const notas = notasDe(clave);
    lista.replaceChildren(...notas.map(nota => el('article', { class: 'nota', 'data-origen': nota.origen, 'data-id': nota.id },
      nota.tipo ? el('span', { class: 'x-tipo', text: nota.tipo }) : null,
      nota.texto ? el('p', { class: 'nota-texto' }, ...textoConEnlaces(nota.texto)) : null,
      nota.imagenes?.length ? el('div', { class: 'minis' }, ...nota.imagenes.map(img => miniatura(img))) : null,
      el('p', { class: 'nota-pie' }, marcaOrigen(nota.origen), ' ',
        el('span', { class: 'firma', text: `${nota.por} · ${cuandoCorto(nota.cuando)}${nota.editado ? ` · editada por ${nota.editado.por}` : ''}` }),
        puedeEditar(nota) ? el('button', { type: 'button', class: 'tool', text: 'Editar', onclick: () => abrir(nota) }) : null,
        puedeEditar(nota) ? el('button', { type: 'button', class: 'tool', text: 'Borrar', onclick: e => borrar(nota, e.currentTarget) }) : null))));
    if (!notas.length && vacio) lista.append(el('p', { class: 'vacia', text: vacio }));
  }
  const botonAbrir = el('button', { type: 'button', class: 'tool', text: boton, onclick: () => abrir() });
  return { lista, editor, boton: botonAbrir, abrir, refrescar, cuantas: () => notasDe(clave).length };
}
