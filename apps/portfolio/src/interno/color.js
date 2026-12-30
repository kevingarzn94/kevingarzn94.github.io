// Color: la página de paletas completa, editable y para elegir entre los cuatro.
// Todo sale de los datos del proyecto (doc.color): portada, paletas con sus colores, boceto de Save the Date,
// monograma, referentes, textos y notas. Cada acto se arma una vez y en cada cambio se actualiza en su sitio
// (no se pierde el foco ni se repiten las animaciones). Los colores viven en variables CSS del acto: cambiar un
// HEX recolorea el acto entero con transición. ♡ por persona, resumen de favoritas y coincidencias, «Paleta elegida».
import { fuente, $, $$, el, RM, fdots, cuandoCorto, ahora, guardar, quien, esEquipo, exigirQuien, original, toast, animar, iniciar } from './nucleo.js';
import { hilo } from './notas.js';

const caja = $('[data-color]');
let D = null, C = null;
const HEX = /^#[0-9A-F]{6}$/i;
const luz = hex => { const h = hex.replace('#', ''); return (0.299 * parseInt(h.slice(0, 2), 16) + 0.587 * parseInt(h.slice(2, 4), 16) + 0.114 * parseInt(h.slice(4, 6), 16)) / 255; };
const tinta = hex => luz(hex) > 0.62 ? '#1b1712' : '#ffffff';
const iniciales = nombre => nombre.split(/\s+/).map(w => w[0]).join('').toUpperCase();
const nombreDe = p => `${p.titulo} ${p.enfasis}`.trim();
const paleta = id => C.paletas.find(p => p.id === id);
const paletaOriginal = id => original()?.color?.paletas?.find(p => p.id === id);
const votantes = id => (D.personas || []).filter(p => (C.votos?.[p.nombre] || []).includes(id));
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const iguales = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ── Cambios: firmados, con historial por paleta ──────────────────────────
function cambiar(pid, que, mutar) {
  exigirQuien(persona => {
    const p = paleta(pid);
    if (!p) return;
    const antes = structuredClone(p);
    mutar(p);
    if (iguales(antes, p)) { pintar(); return; }
    (C.historial ||= []).push({ id: nuevoId(), pid, que, antes, por: persona.nombre, cuando: ahora() });
    guardar(que);
  });
}
const reemplazar = (p, version) => { for (const k of Object.keys(p)) delete p[k]; Object.assign(p, structuredClone(version)); };

function votar(pid, boton) {
  exigirQuien(persona => {
    C.votos ||= {};
    const lista = C.votos[persona.nombre] ||= [];
    const i = lista.indexOf(pid);
    if (i >= 0) lista.splice(i, 1); else lista.push(pid);
    boton?.classList.remove('pop');
    void boton?.offsetWidth;
    boton?.classList.add('pop');
    guardar(i >= 0 ? 'Quitaste tu ♡' : `♡ ${persona.nombre}`);
  });
}
function elegir(pid) {
  exigirQuien(persona => {
    if (!esEquipo()) { toast('La paleta elegida la marcan Paula o Kevin'); return; }
    const p = paleta(pid);
    const quitar = C.elegida?.id === pid;
    D.avances ||= {};
    const anterior = D.avances.color || {};
    const pctAntes = C.elegida?.pctAntes ?? anterior.pct ?? 0;
    C.elegida = quitar ? null : { id: pid, por: persona.nombre, cuando: ahora(), pctAntes };
    // Elegir paleta lleva Color a 100 %; quitarla devuelve el % que tenía antes.
    D.avances.color = { ...anterior, pct: quitar ? pctAntes : 100, nota: quitar ? 'Se quitó la paleta elegida' : `Paleta elegida: ${nombreDe(p)}`, por: persona.nombre, cuando: ahora(),
      historial: [...(anterior.historial || []), { pct: anterior.pct ?? 0, nota: anterior.nota || '', por: anterior.por || '', cuando: anterior.cuando || '' }] };
    guardar(quitar ? 'Se quitó la paleta elegida' : `Paleta elegida: ${nombreDe(p)} ✓`);
  });
}
function duplicar(pid) {
  exigirQuien(persona => {
    const p = paleta(pid);
    const raiz = p.base || p.id;
    const base = paleta(raiz) || p;
    const hermanas = C.paletas.filter(x => x.base === raiz);
    const v = structuredClone(p);
    Object.assign(v, { id: `${raiz}-v${nuevoId()}`, base: raiz, num: `${base.num}.${hermanas.length + 1}`, etiqueta: `Variante de la ${base.num} · la creó ${persona.nombre}`, creadaPor: persona.nombre });
    const ultima = hermanas.at(-1) || base;
    C.paletas.splice(C.paletas.indexOf(ultima) + 1, 0, v);
    (C.historial ||= []).push({ id: nuevoId(), pid: v.id, que: `Variante creada desde la ${p.num}`, antes: null, por: persona.nombre, cuando: ahora() });
    guardar('Variante creada: edítenla a su gusto');
    requestAnimationFrame(() => $(`#pal-${CSS.escape(v.id)}`)?.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }));
  });
}
function borrarVariante(pid, boton) {
  if (!boton.dataset.arm) { boton.dataset.arm = '1'; boton.textContent = '¿Borrar la variante?'; setTimeout(() => { delete boton.dataset.arm; boton.textContent = 'Borrar variante'; }, 3000); return; }
  exigirQuien(persona => {
    const p = paleta(pid);
    if (!p || !(esEquipo() || p.creadaPor === persona.nombre)) return;
    C.paletas = C.paletas.filter(x => x.id !== pid);
    for (const lista of Object.values(C.votos || {})) { const i = lista.indexOf(pid); if (i >= 0) lista.splice(i, 1); }
    if (C.elegida?.id === pid) C.elegida = null;
    guardar('Variante borrada');
  });
}

// ── Piezas ───────────────────────────────────────────────────────────────
const SVG = 'http://www.w3.org/2000/svg';
function filtroRugoso() {
  if ($('#cl-rough')) return;
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute';
  const f = document.createElementNS(SVG, 'filter'); f.id = 'cl-rough';
  const t = document.createElementNS(SVG, 'feTurbulence');
  for (const [k, v] of Object.entries({ type: 'fractalNoise', baseFrequency: '.035', numOctaves: '2', seed: '4' })) t.setAttribute(k, v);
  const m = document.createElementNS(SVG, 'feDisplacementMap');
  m.setAttribute('in', 'SourceGraphic'); m.setAttribute('scale', '14');
  f.append(t, m); svg.append(f); document.body.append(svg);
}
function aplicarColores(nodo, p) {
  p.colores.forEach((c, i) => { nodo.style.setProperty(`--c${i}`, c.hex); nodo.style.setProperty(`--t${i}`, tinta(c.hex)); });
  nodo.style.setProperty('--bg', p.colores[p.fondo]?.hex || p.colores[0].hex);
  nodo.style.setProperty('--ac', p.colores[p.acento]?.hex || p.colores[1].hex);
  nodo.style.setProperty('--fg', p.texto);
  nodo.style.setProperty('--bgt', tinta(p.colores[p.fondo]?.hex || p.colores[0].hex));
}
const mini = (p, clase = 'cl-mini') => el('span', { class: clase, 'aria-hidden': 'true' }, ...p.colores.map(c => el('i', { style: { background: c.hex } })));
const chips = (personas, clase = 'cl-chips') => el('span', { class: clase }, ...personas.map(p => el('b', { class: `chip ${p.rol}`, title: p.nombre, text: iniciales(p.nombre) })));

// Texto editable en su sitio: solo en modo edición; al salir se guarda (si cambió).
function editable(tag, props, valor, guardarTexto) {
  const nodo = el(tag, { ...props, 'data-editable': '' });
  nodo.textContent = valor;
  nodo.addEventListener('keydown', e => { if (e.key === 'Enter' && tag !== 'p') { e.preventDefault(); nodo.blur(); } if (e.key === 'Escape') { nodo.textContent = nodo.dataset.valor; nodo.blur(); } });
  nodo.addEventListener('blur', () => { const t = nodo.textContent.replace(/\s+/g, ' ').trim(); if (!t) { nodo.textContent = nodo.dataset.valor; return; } if (t !== nodo.dataset.valor) guardarTexto(t); });
  nodo.dataset.valor = valor;
  return nodo;
}
const ponerTexto = (nodo, valor) => { nodo.dataset.valor = valor; if (document.activeElement !== nodo) nodo.textContent = valor; };

// ── Un acto por paleta ───────────────────────────────────────────────────
const actos = new Map();
const editando = new Set();
function crearActo(p0) {
  const id = p0.id;
  const seccion = el('section', { class: 'cl-act', id: `pal-${id}`, 'data-pal': id, 'aria-labelledby': `pal-${id}-t` });
  const num = el('span', { class: 'cl-num', 'aria-hidden': 'true' });
  const etiqueta = editable('span', { 'aria-label': 'Etiqueta de la paleta' }, '', t => cambiar(id, 'Etiqueta editada', p => { p.etiqueta = t; }));
  const titulo = editable('span', { 'aria-label': 'Nombre de la paleta' }, '', t => cambiar(id, 'Nombre editado', p => { p.titulo = t; }));
  const enfasis = editable('em', { 'aria-label': 'Final del nombre' }, '', t => cambiar(id, 'Nombre editado', p => { p.enfasis = t; }));
  const propuesta = el('span', { class: 'cl-prop' });
  const cabeza = el('div', { class: 'cl-head rv' }, num, el('p', { class: 'label' }, propuesta, ' ', el('b', { text: '/' }), ' ', etiqueta),
    el('h2', { class: 'cl-h2', id: `pal-${id}-t` }, titulo, ' ', enfasis));

  // Tira de colores
  const tira = el('div', { class: 'cl-strip stag', role: 'list' });
  const muestras = p0.colores.map((c, i) => {
    const rol = editable('span', { class: 'r', 'aria-label': `Uso del color ${i + 1}` }, '', t => cambiar(id, 'Uso del color editado', p => { p.colores[i].rol = t; }));
    const nombre = editable('b', { 'aria-label': `Nombre del color ${i + 1}` }, '', t => cambiar(id, 'Nombre de color editado', p => { p.colores[i].nombre = t; }));
    const hx = el('span', { class: 'hx' });
    const selector = el('input', { type: 'color', 'aria-label': `Elegir el color ${i + 1}` });
    const campo = el('input', { type: 'text', class: 'hx-in', maxlength: '7', spellcheck: 'false', autocomplete: 'off', 'aria-label': `HEX del color ${i + 1}`, pattern: '#[0-9A-Fa-f]{6}' });
    const vistaPrevia = hex => { seccion.style.setProperty(`--c${i}`, hex); seccion.style.setProperty(`--t${i}`, tinta(hex)); const p = paleta(id); if (p.fondo === i) { seccion.style.setProperty('--bg', hex); seccion.style.setProperty('--bgt', tinta(hex)); } if (p.acento === i) seccion.style.setProperty('--ac', hex); };
    const fijar = hex => cambiar(id, `Color «${paleta(id).colores[i].nombre}» → ${hex}`, p => { p.colores[i].hex = hex.toUpperCase(); });
    selector.addEventListener('input', () => { campo.value = selector.value.toUpperCase(); vistaPrevia(selector.value); });
    selector.addEventListener('change', () => fijar(selector.value));
    campo.addEventListener('input', () => { let v = campo.value.trim(); if (v && v[0] !== '#') v = `#${v}`; const ok = HEX.test(v); campo.setAttribute('aria-invalid', String(!ok && v.length >= 7)); if (ok) { selector.value = v.toLowerCase(); vistaPrevia(v); } });
    campo.addEventListener('change', () => {
      let v = campo.value.trim(); if (v && v[0] !== '#') v = `#${v}`;
      if (HEX.test(v)) fijar(v); else { toast('Usen el formato #RRGGBB, por ejemplo #D63F7A'); const hex = paleta(id).colores[i].hex; campo.value = hex; campo.removeAttribute('aria-invalid'); selector.value = hex.toLowerCase(); vistaPrevia(hex); }
    });
    campo.addEventListener('keydown', e => { if (e.key === 'Enter') campo.blur(); });
    const nodo = el('div', { class: 'cl-sw', role: 'listitem', style: { background: `var(--c${i})`, color: `var(--t${i})` } },
      rol, nombre, hx, el('span', { class: 'sw-edit' }, el('label', { class: 'pick' }, selector), campo));
    nodo.addEventListener('click', e => {
      if (seccion.classList.contains('editando') || e.target.closest('input')) return;
      const hex = paleta(id).colores[i].hex;
      navigator.clipboard?.writeText(hex).catch(() => {});
      nodo.classList.add('copied'); setTimeout(() => nodo.classList.remove('copied'), 1200);
    });
    tira.append(nodo);
    return { rol, nombre, hx, selector, campo };
  });

  // Fondo, acento y texto del acto (en edición)
  const roles = el('div', { class: 'cl-roles' });
  const herramientas = el('div', { class: 'cl-tools' });
  const historia = el('ol', { class: 'historia cl-historia', hidden: true });

  // Boceto de Save the Date y monograma
  const manchas = el('div', { class: 'cl-blobs', 'aria-hidden': 'true' }, ...[[1, 8, 12, 90], [2, 88, 8, 70], [3, 92, 78, 110], [4, 4, 84, 80], [5, 70, 92, 60], [1, 18, 52, 46], [2, 80, 40, 40]]
    .map(([c, x, y, s], k) => el('i', { style: { '--b': `var(--c${c})`, '--x': `${x}%`, '--y': `${y}%`, '--s': `${s}px`, '--k': String(k) } })));
  const [uno = '', dos = ''] = D.proyecto?.pareja || [];
  const fecha = el('span'), lugar = el('small');
  const frase = editable('small', { 'aria-label': 'Frase del monograma' }, '', t => cambiar(id, 'Frase editada', p => { p.frase = t; }));
  const [m1, m2] = (C.monograma || '&').split('&').map(t => t.trim());
  const std = el('div', { class: 'cl-card' }, manchas, el('span', { class: 'k', text: 'Save the date' }),
    el('div', { class: 'nm' }, uno, el('i', { text: '&' }), dos), el('div', { class: 'dt' }, fecha, lugar));
  const mono = el('div', { class: 'cl-card inv' }, el('span', { class: 'k' }, `${m1} `, el('i', { text: '&' }), ` ${m2}`),
    el('div', { class: 'mono' }, m1, el('i', { text: '&' }), m2), frase);
  const porque = editable('p', { class: 'why', 'aria-label': 'Por qué esta paleta' }, '', t => cambiar(id, 'Texto editado', p => { p.porque = t; }));
  const refs = el('div', { class: 'cl-refs' }, ...(p0.refs || []).map(r => el('figure', {}, el('img', { src: fuente(r.src), alt: r.alt || '', loading: 'lazy', decoding: 'async' }), el('figcaption', { text: r.cap || '' }))));
  const notas = hilo(`color:${id}`, { boton: '+ Nota sobre esta paleta' });
  seccion.append(cabeza, tira, herramientas, roles, historia,
    el('div', { class: 'cl-grid' },
      el('div', { class: 'cl-app rv' }, std, mono),
      el('div', { class: 'cl-txt rv' }, porque, refs, el('div', { class: 'cl-notas' }, notas.lista, notas.editor, el('div', {}, notas.boton)))));

  function actualizar() {
    const p = paleta(id);
    const persona = quien();
    seccion.classList.toggle('variante', Boolean(p.base));
    seccion.classList.toggle('elegida', C.elegida?.id === id);
    const enEdicion = editando.has(id);
    seccion.classList.toggle('editando', enEdicion);
    for (const n of $$('[data-editable]', seccion)) { if (enEdicion) n.contentEditable = 'plaintext-only'; else n.removeAttribute('contenteditable'); }
    aplicarColores(seccion, p);
    num.textContent = p.num;
    propuesta.textContent = p.base ? `Variante ${p.num}` : `Propuesta ${p.num}`;
    ponerTexto(etiqueta, p.etiqueta); ponerTexto(titulo, p.titulo); ponerTexto(enfasis, p.enfasis);
    ponerTexto(porque, p.porque); ponerTexto(frase, p.frase || '');
    fecha.textContent = D.proyecto?.boda?.fecha ? fdots(D.proyecto.boda.fecha) : '';
    lugar.textContent = p.lugar || '';
    p.colores.forEach((c, i) => {
      const m = muestras[i];
      if (!m) return;
      ponerTexto(m.rol, c.rol); ponerTexto(m.nombre, c.nombre);
      m.hx.textContent = c.hex;
      if (document.activeElement !== m.campo) { m.campo.value = c.hex; m.campo.removeAttribute('aria-invalid'); }
      m.selector.value = c.hex.toLowerCase();
    });
    // Herramientas
    const quienes = votantes(id);
    const mio = persona && quienes.some(x => x.nombre === persona.nombre);
    const cambios = (C.historial || []).filter(h => h.pid === id && h.antes);
    const orig = paletaOriginal(id);
    const distinta = orig && !iguales(orig, p);
    const elegida = C.elegida?.id === id;
    herramientas.replaceChildren(...[
      el('button', { type: 'button', class: `like${mio ? ' on' : ''}`, 'aria-pressed': String(Boolean(mio)), onclick: e => votar(id, e.currentTarget) },
        el('span', { class: 'heart', 'aria-hidden': 'true', text: mio ? '♥' : '♡' }), mio ? ' Te gusta' : ' Me gusta'),
      quienes.length ? el('span', { class: 'cl-quienes' }, chips(quienes), el('span', { class: 'cl-quienes-t', text: quienes.length === (D.personas || []).length ? 'les gusta a los cuatro' : `${quienes.map(x => x.nombre).join(', ')}` })) : null,
      el('span', { class: 'cl-sep' }),
      el('button', { type: 'button', class: 'tool', 'aria-pressed': String(enEdicion), text: enEdicion ? 'Listo' : 'Editar colores y textos', onclick: () => { if (editando.has(id)) editando.delete(id); else editando.add(id); actualizar(); } }),
      el('button', { type: 'button', class: 'tool', text: 'Duplicar como variante', onclick: () => duplicar(id) }),
      cambios.length ? el('button', { type: 'button', class: 'tool', 'aria-expanded': String(!historia.hidden), text: `Historial · ${cambios.length}`, onclick: e => { historia.hidden = !historia.hidden; e.currentTarget.setAttribute('aria-expanded', String(!historia.hidden)); } }) : null,
      distinta ? el('button', { type: 'button', class: 'tool', text: 'Volver a la original', onclick: () => cambiar(id, 'Volvió la paleta original', x => reemplazar(x, orig)) }) : null,
      esEquipo() ? el('button', { type: 'button', class: `tool elegir${elegida ? ' on' : ''}`, 'aria-pressed': String(elegida), text: elegida ? '★ Paleta elegida' : 'Marcar como elegida', onclick: () => elegir(id) }) : (elegida ? el('span', { class: 'tool elegir on', text: '★ Paleta elegida' }) : null),
      p.base && persona && (esEquipo() || p.creadaPor === persona.nombre) ? el('button', { type: 'button', class: 'tool', text: 'Borrar variante', onclick: e => borrarVariante(id, e.currentTarget) }) : null,
      (() => { const u = cambios.at(-1); return u ? el('span', { class: 'editado', text: `${u.que} · ${u.por} · ${cuandoCorto(u.cuando)}` }) : null; })()
    ].filter(Boolean));
    // Roles del acto
    const opciones = sel => p.colores.map((c, i) => el('option', { value: String(i), selected: i === sel ? true : null, text: c.nombre }));
    const fondo = el('select', { 'aria-label': 'Color de fondo del acto', onchange: e => cambiar(id, 'Fondo cambiado', x => { x.fondo = Number(e.target.value); }) }, ...opciones(p.fondo));
    const acento = el('select', { 'aria-label': 'Color de acento', onchange: e => cambiar(id, 'Acento cambiado', x => { x.acento = Number(e.target.value); }) }, ...opciones(p.acento));
    const textoSel = el('input', { type: 'color', value: p.texto.toLowerCase(), 'aria-label': 'Color del texto del acto' });
    const textoHex = el('input', { type: 'text', class: 'hx-in', value: p.texto, maxlength: '7', 'aria-label': 'HEX del texto del acto' });
    textoSel.addEventListener('input', () => { seccion.style.setProperty('--fg', textoSel.value); textoHex.value = textoSel.value.toUpperCase(); });
    textoSel.addEventListener('change', () => cambiar(id, 'Color de texto cambiado', x => { x.texto = textoSel.value.toUpperCase(); }));
    textoHex.addEventListener('change', () => { let v = textoHex.value.trim(); if (v[0] !== '#') v = `#${v}`; if (HEX.test(v)) cambiar(id, 'Color de texto cambiado', x => { x.texto = v.toUpperCase(); }); else { toast('Usen el formato #RRGGBB'); textoHex.value = p.texto; } });
    roles.replaceChildren(el('label', {}, el('span', { text: 'Fondo del acto' }), fondo), el('label', {}, el('span', { text: 'Acento' }), acento),
      el('label', {}, el('span', { text: 'Texto' }), el('span', { class: 'sw-edit' }, el('span', { class: 'pick' }, textoSel), textoHex)),
      el('p', { class: 'cl-ayuda', text: 'Toquen un nombre o un texto para cambiarlo. Los colores se ven en vivo; se guardan al soltar.' }));
    historia.replaceChildren(...cambios.slice().reverse().map(h => el('li', {},
      el('span', { class: 'firma', text: `${h.por} · ${cuandoCorto(h.cuando)}` }),
      el('span', { class: 'h-cambio' }, mini(h.antes), ' ', h.que),
      el('button', { type: 'button', class: 'tool', text: 'Volver a como estaba', onclick: () => cambiar(id, 'Volvió una versión anterior', x => reemplazar(x, h.antes)) }))));
    notas.refrescar();
  }
  return { nodo: seccion, actualizar };
}

// ── Portada, resumen y notas ─────────────────────────────────────────────
let destacada = null, portada = null, resumen = null, comparar = null, lista = null, cierreNotas = null;
function crearFijos() {
  const i = C.intro || {};
  comparar = el('div', { class: 'cl-comp' });
  portada = el('section', { class: 'act ink cl-portada', 'aria-labelledby': 'cl-portada-t' },
    el('div', { class: 'act-head' }, el('p', { class: 'label rv' }, ...(i.label || 'Color').split(' / ').flatMap((t, k) => k ? [' ', el('b', { text: '/' }), ` ${t}`] : [t])),
      el('h2', { class: 'display', id: 'cl-portada-t' }, `${i.titulo || 'Caminos de'} `, el('em', { text: `${i.enfasis || 'color'}.` }))),
    el('div', { class: 'lede rv cl-lede' }, el('p', { class: 'big', text: i.big || '' }),
      el('div', {}, el('p', { text: i.texto || '' }), el('div', { class: 'cl-reglas stag' }, ...(i.reglas || []).map(r => el('span', { class: r.no ? 'no' : null, text: r.t }))))),
    comparar);
  resumen = el('section', { class: 'act paper cl-resumen', id: 'cl-resumen', 'aria-labelledby': 'cl-resumen-t' });
  lista = el('div', { class: 'cl-actos' });
  cierreNotas = el('section', { class: 'cl-notas-fin', 'aria-label': 'Notas para conversar' },
    el('p', { class: 'label rv' }, 'Notas ', el('b', { text: '/' }), ' para conversar'),
    el('div', { class: 'cols stag' }, ...(C.notas || []).map(n => el('article', {}, el('h3', {}, `${n.titulo} `, el('em', { text: n.enfasis })), el('p', { text: n.texto })))));
  destacada = el('div', { class: 'cl-destacada' });
  caja.append(destacada, portada, resumen, lista, cierreNotas);
}
function pintarComparar() {
  comparar.replaceChildren(...C.paletas.map(p => {
    const quienes = votantes(p.id);
    return el('a', { class: `row${p.base ? ' var' : ''}${C.elegida?.id === p.id ? ' elegida' : ''}`, href: `#pal-${p.id}` },
      el('span', { class: 'n', text: p.num }), el('b', { text: nombreDe(p) }), mini(p, 'cl-mini grande'),
      el('span', { class: 'mark' }, C.elegida?.id === p.id ? el('span', { class: 'star', text: '★ elegida' }) : null, quienes.length ? chips(quienes) : null));
  }));
}
function pintarResumen() {
  const personas = D.personas || [];
  const elegida = C.elegida && paleta(C.elegida.id);
  const conteo = C.paletas.map(p => ({ p, q: votantes(p.id) })).filter(x => x.q.length >= 2).sort((a, b) => b.q.length - a.q.length);
  resumen.replaceChildren(
    el('div', { class: 'act-head' }, el('p', { class: 'label' }, 'Entre los cuatro ', el('b', { text: '/' }), ' ♡'),
      el('h2', { class: 'cl-h2 oscuro' }, 'Quién eligió ', el('em', { text: 'qué.' }))),
    el('div', { class: 'cl-personas' }, ...personas.map(persona => {
      const suyas = (C.votos?.[persona.nombre] || []).map(paleta).filter(Boolean);
      return el('article', { class: `cl-persona ${persona.rol}${quien()?.nombre === persona.nombre ? ' yo' : ''}` },
        el('p', { class: 'cl-persona-t' }, el('b', { class: `chip ${persona.rol}`, text: iniciales(persona.nombre) }), ` ${persona.nombre}`),
        suyas.length ? el('ul', {}, ...suyas.map(p => el('li', {}, mini(p), el('a', { href: `#pal-${p.id}`, text: nombreDe(p) })))) : el('p', { class: 'vacia', text: 'Aún sin ♡' }));
    })),
    el('div', { class: 'cl-coinciden' }, el('p', { class: 'label' }, 'Dónde ', el('b', { text: '/' }), ' coinciden'),
      conteo.length ? el('ul', {}, ...conteo.map(({ p, q }) => el('li', { class: q.length === personas.length ? 'todos' : null }, mini(p), el('a', { href: `#pal-${p.id}`, text: nombreDe(p) }), chips(q),
        el('span', { class: 'cl-cuantos', text: q.length === personas.length ? 'los cuatro' : `${q.length} de ${personas.length}` }))))
        : el('p', { class: 'vacia', text: 'Todavía no hay coincidencias. Cada uno marque sus ♡ en las paletas de abajo.' })),
    el('div', { class: `cl-elegida${elegida ? ' on' : ''}` }, el('p', { class: 'label' }, 'Paleta ', el('b', { text: '/' }), ' elegida'),
      elegida
        ? el('div', {}, mini(elegida, 'cl-mini enorme'), el('p', { class: 'cl-elegida-n' }, el('a', { href: `#pal-${elegida.id}`, text: nombreDe(elegida) })),
            el('p', { class: 'editado', text: `La marcó ${C.elegida.por} · ${cuandoCorto(C.elegida.cuando)} · Color pasa a 100 %` }))
        : el('p', { class: 'vacia', text: 'Aún sin elegir. Paula o Kevin la marcan cuando haya acuerdo. Puede ser una mezcla: dupliquen la más cercana como variante y ajusten sus colores.' })));
}

function pintar() {
  if (!D) return;
  const manda = C.elegida?.id, firma = C.paletas.map(p => p.id).join('|') + `>${manda || ''}`; // la elegida abre la página
  if (lista.dataset.firma !== firma) {
    lista.dataset.firma = firma;
    const nuevos = [];
    for (const p of C.paletas) if (!actos.has(p.id)) { const a = crearActo(p); actos.set(p.id, a); nuevos.push(a.nodo); }
    for (const [pid, a] of actos) if (!paleta(pid)) { a.nodo.remove(); actos.delete(pid); }
    destacada.replaceChildren(...(actos.has(manda) ? [actos.get(manda).nodo] : []));
    lista.replaceChildren(...C.paletas.filter(p => p.id !== manda).map(p => actos.get(p.id).nodo));
    for (const n of nuevos) animar(n);
  }
  for (const a of actos.values()) a.actualizar();
  pintarComparar();
  pintarResumen();
}

await iniciar(doc => {
  if (!doc?.color?.paletas?.length) return;
  D = doc; C = doc.color;
  if (!portada) { filtroRugoso(); crearFijos(); pintar(); animar(caja); return; }
  pintar();
});
