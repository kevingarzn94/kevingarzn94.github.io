// Ilustración: el proceso de cada pieza que se pinta, de la idea a la animación. Cada una muestra en qué etapa va,
// guarda sus versiones (imágenes) y se comenta. Los datos son doc.storyboard.piezas; el estilo, doc.storyboard.estilo.
import { $, el, RM, fuente, guardar, exigirQuien, iniciar, toast, ruta, modo } from './nucleo.js';
import { ficha, boton, nuevoId, cambiar, abrirFicha, hiloDe, ordenar, paletaDe } from './fichas.js';
import { comprimir, guardarImagen, urlDe } from './notas.js';
import { crearPaleta, pincelazo, hexDe } from './paleta.js';
import { alIr, avisoPreguntas } from './charla.js';

const caja = $('[data-ilustracion]');
let D = null, S = null, fijo = null, sel = null;
const llave = `interno.il.${ruta}`;
const ETAPAS = ['Idea', 'Boceto', 'Revisión entre todos', 'Final pintado', 'Lista para animar'];
const pieza = id => S.piezas.find(p => p.id === id);
const etapa = p => Math.max(0, Math.min(ETAPAS.length - 1, Number(p.etapa) || 0));
async function subir(id, archivos) {
  const imgs = [];
  for (const a of [...archivos].slice(0, 8)) { try { const { blob } = await comprimir(a), n = nuevoId(); await guardarImagen(n, blob); imgs.push({ id: n, etapa: etapa(pieza(id)) }); } catch { toast('Una imagen no se pudo abrir'); } }
  if (imgs.length) cambiar(pieza(id), { imgs: [...(pieza(id).imgs || []), ...imgs] }, imgs.length > 1 ? 'Versiones guardadas' : 'Versión guardada');
}
function verGrande(url, texto) { const d = el('dialog', { class: 'visor', 'aria-label': texto, onclick: () => d.close() }, el('img', { src: url, alt: texto }), el('button', { type: 'button', class: 'pan-x', 'aria-label': 'Cerrar', text: '×' })); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); }
// Mientras llega el primer boceto, el lienzo muestra el cuadro del storyboard al que pertenece la pieza.
function estudio(p) { const m = /(\d+)\.(\d+)/.exec(p.para || ''), q = m && S.escenas?.find(e => e.num === m[1])?.planos?.[m[2] - 1]; return q ? { propia: q.propia, src: fuente(q.boceto) } : null; }
function imagenDe(p) {
  const u = p.imgs?.at(-1), q = estudio(p), i = el('img', { alt: '', decoding: 'async' });
  if (u || q?.propia) urlDe(u?.id || q.propia).then(x => { i.src = x || q?.src || ''; }); else if (q?.src) i.src = q.src; else return null;
  return i;
}
const lugar = p => S.piezas.indexOf(p) + 1;
function elegir(id) { const otra = id !== sel; sel = id; try { sessionStorage.setItem(llave, id); } catch { /* sin memoria */ } pintar(D); if (otra && !RM) fijo.piezas.firstElementChild?.animate([{ opacity: 0, transform: 'translateY(22px) rotate(.4deg)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' }); }
// ── La paleta: cada color cuenta para qué sirve, qué se pinta con él, dónde sale en la película y en qué obras suyas está ──
let color = null;
const infoDe = i => S.colores?.[i];
function tocarColor(i, desde) {
  const panel = fijo.estilo, r = desde.getBoundingClientRect(), q = panel.getBoundingClientRect(), antes = getComputedStyle(panel).backgroundColor;
  color = color === i ? null : i; pintar(D);
  const x = r.left + r.width / 2 - q.left, y = r.top + r.height / 2 - q.top;
  if (!RM) {
    const n = panel.getBoundingClientRect(), ola = fijo.ola, total = Math.hypot(Math.max(x, n.width - x), Math.max(y, n.height - y));
    ola.getAnimations().forEach(a => a.cancel());
    ola.style.background = getComputedStyle(panel).getPropertyValue('--tinte'); panel.style.backgroundColor = antes;
    ola.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${Math.ceil(total)}px at ${x}px ${y}px)` }], { duration: 800, easing: 'cubic-bezier(.3,.7,.2,1)' }).finished.then(() => { panel.style.backgroundColor = ''; ola.style.background = 'none'; }, () => {});
    fijo.izq.animate([{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
  if (color !== null) { const f = fijo.muestra.getBoundingClientRect(); if (f.top > innerHeight - 220) fijo.muestra.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' }); }
}
async function subirObra(i, archivos) {
  const imgs = [];
  for (const a of [...archivos].slice(0, 6)) { try { const { blob } = await comprimir(a), n = nuevoId(); await guardarImagen(n, blob); imgs.push({ id: n }); } catch { toast('Una imagen no se pudo abrir'); } }
  if (imgs.length) cambiar(infoDe(i), { imgs: [...(infoDe(i).imgs || []), ...imgs] }, 'Obra guardada en este color');
}
let firmaColor = '';
function pintarColor(colores) {
  const c = colores[color], k = infoDe(color), nombre = c?.nombre || '';
  const enPelicula = (D.produccion?.vestuario || []).filter(v => !v.apagado && v.colores?.includes(color)).map(v => S.escenas?.find(e => e.id === v.escena)).filter(e => e && !e.apagado);
  const firma = JSON.stringify([color, c, k, enPelicula.map(e => [e.id, e.titulo, fuente(e.planos?.[0]?.boceto)]), S.piezas.map(p => p.titulo)]);
  if (firma === firmaColor) return; firmaColor = firma;
  const pasos = (k?.pinta || []).map(([id, que]) => [pieza(id), que]).filter(([p]) => p);
  const f = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: e => subirObra(color, e.target.files) });
  const obras = (k?.imgs || []).map(v => { const i = el('img', { alt: `Una obra suya con ${nombre}` }), b = el('button', { type: 'button', class: 'ver-b', onclick: () => { if (i.src) verGrande(i.src, i.alt); } }, i); urlDe(v.id).then(u => { if (u) i.src = u; }); return b; });
  fijo.muestra.replaceChildren(
    el('div', { class: 'mu-c' }, pincelazo(hexDe(c)), el('button', { type: 'button', class: 'pan-x', 'aria-label': 'Cerrar este color', text: '×', onclick: () => { const b = $('.pasta[aria-pressed=true]', fijo.estilo); tocarColor(color, b); b.focus({ preventScroll: true }); } })),
    el('h2', { text: nombre }), k?.frase ? el('p', { class: 'mu-f', text: k.frase }) : null,
    pasos.length ? el('div', {}, el('h3', { text: 'Qué se pinta con él' }), el('ul', { class: 'mu-p' }, ...pasos.map(([p, que]) => el('li', {}, el('button', { type: 'button', onclick: () => { elegir(p.id); fijo.piezas.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); } }, el('i', { style: { background: hexDe(c) }, 'aria-hidden': 'true' }), el('span', {}, el('b', { text: que }), el('small', { text: p.titulo })), el('span', { class: 'mu-v', 'aria-hidden': 'true', text: '→' })))))) : null,
    enPelicula.length ? el('div', {}, el('h3', { text: 'Dónde lo llevan puesto' }), el('div', { class: 'mu-e' }, ...enPelicula.map(e => { const u = fuente(e.planos?.[0]?.boceto); return el('a', { href: `storyboard.html${modo === 'local' ? '#local' : ''}`, onclick: () => { try { sessionStorage.setItem(`interno.sb.${ruta}.escena`, e.id); } catch { /* sin memoria */ } } }, u ? el('img', { src: u, alt: '', loading: 'lazy' }) : null, el('span', { text: `${e.titulo} ${e.enfasis}` })); }))) : null,
    k ? el('div', {}, el('h3', { text: 'Sus obras con este color' }), el('div', { class: 'versiones' }, ...obras, el('button', { type: 'button', class: 'ver-mas', onclick: () => exigirQuien(() => f.click()) }, el('b', { text: '+' }), obras.length ? 'Subir otra' : 'Subir una obra'), f)) : null,
    el('button', { type: 'button', class: 'mu-h', onclick: () => navigator.clipboard?.writeText(hexDe(c).toUpperCase()).then(() => toast('Código copiado'), () => {}) }, `${hexDe(c).toUpperCase()} · copiar código`));
}
function vista(p) {
  const e = etapa(p), f = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: x => { subir(p.id, x.target.files); } }), pide = () => exigirQuien(() => f.click());
  const versiones = (p.imgs || []).map(v => { const i = el('img', { alt: `${p.titulo}, ${ETAPAS[v.etapa] || 'versión'}` }), b = el('button', { type: 'button', class: 'ver-b', onclick: () => { if (i.src) verGrande(i.src, i.alt); } }, i, el('small', { text: ETAPAS[v.etapa] || 'Versión' })); urlDe(v.id).then(u => { if (u) i.src = u; }); return b; });
  const grande = imagenDe(p), hay = versiones.length > 0, dato = (t, x) => x ? el('div', {}, el('dt', { text: t }), el('dd', { text: x })) : null;
  if (grande) grande.alt = hay ? `${p.titulo}, última versión` : 'Estudio del storyboard';
  return [el('div', { class: 'cab' },
    el('div', { class: 'cab-l' }, el('div', { class: `lienzo${grande ? '' : ' vacio'}` }, grande || el('p', { text: 'El lienzo está en blanco' }), grande ? el('span', { class: 'lienzo-e', text: hay ? `Última versión · ${ETAPAS[p.imgs.at(-1).etapa] || ''}` : 'Estudio nuestro, mientras llega el boceto' }) : null),
      el('div', { class: 'versiones' }, ...versiones, el('button', { type: 'button', class: 'ver-mas', onclick: pide }, el('b', { text: '+' }), hay ? 'Subir otra versión' : 'Subir el primer boceto'), f)),
    el('div', { class: 'cab-r' }, el('p', { class: 'pieza-f' }, el('b', { text: `${lugar(p)} de ${S.piezas.length}` }), p.cuando || ''), el('h2', { text: p.titulo }), el('p', { class: 'pieza-q', text: p.que }), el('dl', {}, dato('Para qué es', p.para), dato('Cómo se prepara', p.como)))),
    el('ol', { class: 'pincelada', 'aria-label': 'En qué va' }, ...ETAPAS.map((t, k) => el('li', { class: k < e ? 'pasada' : k === e ? 'va' : null }, el('button', { type: 'button', 'aria-current': k === e ? 'step' : null, onclick: () => exigirQuien(() => cambiar(pieza(p.id), { etapa: k }, `${p.titulo}: ${t}`)) }, el('i', { 'aria-hidden': 'true' }), el('span', { text: t })))))];
}
const cartel = (p, i) => el('button', { type: 'button', class: `cartel tono-${i % 6}${p.apagado ? ' apagado' : ''}`, 'data-pieza': p.id, 'aria-pressed': String(p.id === sel), onclick: () => elegir(p.id) }, el('span', { class: 'cartel-i' }, imagenDe(p) || el('i', { class: 'cartel-g' })), el('b', { text: p.titulo }), el('small', { text: p.listo ? 'Listo ✓' : ETAPAS[etapa(p)] }), el('span', { class: 'cartel-p', 'aria-hidden': 'true' }, ...ETAPAS.map((_, k) => el('i', { class: k <= etapa(p) ? 'si' : null }))));
function pintar(d) {
  D = d; S = d?.storyboard;
  if (!S?.piezas?.length) { if (d) caja.replaceChildren(el('p', { class: 'act big', text: 'Todavía no hay piezas por pintar.' })); return; }
  if (!sel) { try { sel = sessionStorage.getItem(llave); } catch { /* sin memoria */ } }
  if (!pieza(sel)) sel = S.piezas[0].id;
  if (!fijo) {
    fijo = { estilo: el('section', { class: 'il-estilo', 'aria-label': 'Estilo y colores' }), ola: el('div', { class: 'il-ola', 'aria-hidden': 'true' }), izq: el('div', { class: 'il-izq' }), idea: el('div', { class: 'il-idea' }), muestra: el('div', { class: 'muestra-c', 'aria-live': 'polite' }), paleta: crearPaleta(tocarColor), aviso: el('div'), carteles: el('div', { class: 'carteles', role: 'group', 'aria-label': 'Piezas' }), piezas: el('div', { class: 'il-piezas' }), general: el('div', { class: 'cap-g' }) };
    const h = hiloDe('ilustracion', { boton: 'Comentar el proceso' }); fijo.hilo = h; fijo.general.append(h.boton, h.lista, h.editor);
    fijo.izq.append(fijo.idea, fijo.muestra); fijo.estilo.append(fijo.ola, fijo.izq, fijo.paleta.nodo);
    caja.append(fijo.estilo, fijo.aviso, fijo.carteles, fijo.piezas, el('div', { class: 'cap-fin' }, boton('+ Agregar una pieza', () => exigirQuien(p => { const x = { id: nuevoId(), titulo: 'Pieza nueva', que: '', para: '', como: '', etapa: 0, por: p.nombre, creada: new Date().toISOString() }; S.piezas.push(x); sel = x.id; guardar(); abrirFicha(`pieza:${x.id}`); }), 'tool tool-grande'), fijo.general));
  }
  fijo.aviso.replaceChildren(avisoPreguntas(d, 'ilustracion') || '');
  const colores = paletaDe(D); if (color !== null && !colores[color]) color = null;
  if (S.estilo) ordenar(fijo.idea, [ficha('estilo-il', { obtener: () => S.estilo, hilo: 'estilo-il', campos: [{ k: 'titulo', n: 'Título' }, { k: 'texto', n: 'Cómo queremos que se vea', tipo: 'area' }], vista: x => [el('p', { class: 'idea-g', text: x.titulo }), el('p', { class: 'big', text: x.texto }), el('p', { class: 'il-toca', text: 'Toca un color de la paleta para ver para qué sirve.' })] })]);
  fijo.idea.hidden = color !== null; fijo.muestra.hidden = color === null;
  fijo.estilo.style.setProperty('--tinte', color === null ? 'var(--rosa)' : hexDe(colores[color]));
  if (color !== null) pintarColor(colores);
  fijo.paleta.pintar(colores, color); fijo.paleta.nodo.hidden = !colores.length;
  const sx = fijo.carteles.scrollLeft, foco = fijo.carteles.contains(document.activeElement);
  fijo.carteles.replaceChildren(...S.piezas.map(cartel)); fijo.carteles.scrollLeft = sx;
  const on = $('[aria-pressed=true]', fijo.carteles); if (foco) on.focus({ preventScroll: true });
  if (fijo.carteles.scrollWidth > fijo.carteles.clientWidth + 4) fijo.carteles.scrollTo({ left: on.offsetLeft - 20, behavior: RM ? 'auto' : 'smooth' });
  const p = pieza(sel);
  ordenar(fijo.piezas, [ficha(`pieza:${p.id}`, { obtener: () => pieza(p.id), hilo: `pieza:${p.id}`, estado: true, clase: `pieza tono-${(lugar(p) - 1) % 6}`, firma: `${estudio(p)?.src}|${estudio(p)?.propia}|${lugar(p)}|${S.piezas.length}`, campos: [{ k: 'titulo', n: 'Pieza' }, { k: 'que', n: 'Qué se pinta', tipo: 'area' }, { k: 'para', n: 'Para qué es' }, { k: 'como', n: 'Cómo se prepara', tipo: 'area' }, { k: 'cuando', n: 'Fechas' }], quitar: () => { S.piezas = S.piezas.filter(x => x.id !== p.id); }, vista })]);
  fijo.hilo.refrescar();
}
alIr(clave => { const [t, id] = clave.split(':'); if (t === 'pieza' && pieza(id)) elegir(id); });
iniciar(pintar);
