// Ilustración: el proceso de cada pieza que se pinta, de la idea a la animación. Cada una muestra en qué etapa va,
// guarda sus versiones (imágenes) y se comenta. Los datos son doc.storyboard.piezas; el estilo, doc.storyboard.estilo.
import { $, el, RM, fuente, guardar, exigirQuien, iniciar, toast, ruta } from './nucleo.js';
import { ficha, boton, nuevoId, cambiar, abrirFicha, hiloDe, ordenar, paletaDe } from './fichas.js';
import { comprimir, guardarImagen, urlDe } from './notas.js';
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
    fijo = { estilo: el('div', { class: 'il-estilo' }), aviso: el('div'), carteles: el('div', { class: 'carteles', role: 'group', 'aria-label': 'Piezas' }), piezas: el('div', { class: 'il-piezas' }), general: el('div', { class: 'cap-g' }) };
    const h = hiloDe('ilustracion', { boton: 'Comentar el proceso' }); fijo.hilo = h; fijo.general.append(h.boton, h.lista, h.editor);
    caja.append(fijo.estilo, fijo.aviso, fijo.carteles, fijo.piezas, el('div', { class: 'cap-fin' }, boton('+ Agregar una pieza', () => exigirQuien(p => { const x = { id: nuevoId(), titulo: 'Pieza nueva', que: '', para: '', como: '', etapa: 0, por: p.nombre, creada: new Date().toISOString() }; S.piezas.push(x); sel = x.id; guardar(); abrirFicha(`pieza:${x.id}`); }), 'tool tool-grande'), fijo.general));
  }
  fijo.aviso.replaceChildren(avisoPreguntas(d, 'ilustracion') || '');
  const colores = paletaDe(D), seguro = c => /^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : 'transparent';
  if (S.estilo) ordenar(fijo.estilo, [ficha('estilo-il', { obtener: () => S.estilo, hilo: 'estilo-il', firma: colores.map(c => c.hex).join(), campos: [{ k: 'titulo', n: 'Título' }, { k: 'texto', n: 'Cómo queremos que se vea', tipo: 'area' }], vista: x => el('div', { class: 'il-g' }, el('div', { class: 'il-t' }, el('p', { class: 'idea-g', text: x.titulo }), el('p', { class: 'big', text: x.texto })), el('ul', { class: 'godete', 'aria-label': 'Colores' }, ...colores.map((c, i) => el('li', { style: { '--i': String(i) } }, el('i', { style: { background: seguro(c) }, 'aria-hidden': 'true' }), c.nombre)))) })]);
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
