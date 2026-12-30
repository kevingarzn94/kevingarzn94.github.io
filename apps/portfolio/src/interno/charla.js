// Lo que está siempre a mano en cualquier página: «Por responder» (preguntas abiertas para la pareja), «Novedades»
// (todo lo que alguien respondió, cambió, comentó o apagó) y el listado de secciones en celular. Es una ventana de chat
// sobre la burbuja: no tapa la página, así se puede mirar y responder a la vez. Los textos de las preguntas llegan con los datos: doc.preguntas.lista.
import { $, $$, el, fuente, guardar, quien, exigirQuien, cuandoCorto, ahora, ruta, modo, slug, toast, alCambiar, RM } from './nucleo.js';
import { cambiar, hiloDe, ordenar, nuevoId } from './fichas.js';
import { comprimir, guardarImagen, urlDe } from './notas.js';
import { novedades, textoDe } from './novedades.js';

let D = null, panel = null, abierto = null, filtro = 'faltan', cual = null, irA = null;
const lista = () => (D?.preguntas?.lista || []).filter(q => !q.apagado);
export const faltan = d => (d?.preguntas?.lista || []).filter(q => !q.apagado && !q.resp);
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin memoria */ } } };
const vistoKey = () => `interno.visto.${ruta}.${quien()?.nombre || ''}`;
const nuevas = () => { const v = store.get(vistoKey()) || '', yo = quien()?.nombre; return novedades(D).filter(x => x.cuando > v && x.por !== yo); };
const enlace = s => `${s}.html${modo === 'local' ? '#local' : ''}`;

// ── Ir a un punto exacto, en esta página o en otra ───────────────────────
export function llevarA(clave, pagina) {
  if (pagina === slug || !pagina) { cerrar(); irA?.(clave); setTimeout(() => destacar(clave), 120); return; }
  try { sessionStorage.setItem(`interno.ir.${ruta}`, clave); } catch { /* sin memoria */ }
  const a = el('a', { href: enlace(pagina), hidden: true }); document.body.append(a); cerrar(); a.click();
}
export const alIr = fn => { irA = fn; };
function destacar(clave) {
  const n = $(`[data-ficha="${CSS.escape(clave)}"]`) || $(`[data-id="${CSS.escape(clave.split(':')[1] || '')}"]`);
  if (!n) return;
  n.scrollIntoView({ block: 'center', behavior: RM ? 'auto' : 'smooth' }); n.classList.add('aqui'); setTimeout(() => n.classList.remove('aqui'), 2600);
}

// ── Una pregunta ─────────────────────────────────────────────────────────
const tarjetas = new Map();
function tarjeta(q, sola = false) {
  let t = tarjetas.get(q.id);
  if (!t) { t = { nodo: el('article', { class: 'preg', 'data-ficha': `pregunta:${q.id}` }), editando: false }; tarjetas.set(q.id, t); }
  const h = hiloDe(`pregunta:${q.id}`, { boton: 'Comentar' }); h.refrescar();
  const firma = JSON.stringify([q.resp, q.titulo, q.ayuda, t.editando, sola, quien()?.nombre]);
  if (t.firma === firma || (t.escribe && t.nodo.contains(document.activeElement))) return t.nodo;
  t.firma = firma;
  const obtener = () => D.preguntas.lista.find(x => x.id === q.id);
  const responder = resp => exigirQuien(p => { t.editando = false; t.escribe = false; const era = obtener(); cambiar(era, { resp: { ...resp, por: p.nombre, cuando: ahora() } }, 'Respuesta guardada, gracias'); t.nodo.classList.add('recien'); setTimeout(() => t.nodo.classList.remove('recien'), 900); });
  const r = q.resp, cuerpo = [];
  if (r && !t.editando) {
    cuerpo.push(el('div', { class: 'preg-r' }, el('p', { class: 'preg-v', text: textoDe({ valor: r.valor }) || (r.imgs?.length ? 'Imágenes compartidas' : '—') }), r.nota ? el('p', { text: r.nota }) : null, r.imgs?.length ? el('div', { class: 'preg-i' }, ...r.imgs.map(id => { const i = el('img', { alt: 'Imagen compartida' }); urlDe(id).then(u => { if (u) i.src = u; }); return i; })) : null, el('small', { text: `${r.por} · ${cuandoCorto(r.cuando)}` })),
      el('button', { type: 'button', class: 'tool', text: 'Cambiar', onclick: () => { t.editando = true; t.escribe = false; tarjeta(obtener(), sola); } }));
  } else {
    const nota = el('textarea', { rows: '2', class: 'preg-n', placeholder: q.tipo === 'texto' ? 'Escriban aquí, con sus palabras…' : 'Algo más que debamos saber (opcional)', 'aria-label': q.tipo === 'texto' ? q.titulo : 'Algo más' });
    nota.addEventListener('input', () => { t.escribe = true; });
    let valor = r?.valor ?? (q.tipo === 'varias' ? [] : ''), imgs = [...(r?.imgs || [])];
    if (q.tipo === 'texto') nota.value = r?.valor || ''; else nota.value = r?.nota || '';
    const ok = el('button', { type: 'button', class: 'btn solid', text: 'Guardar respuesta', onclick: () => {
      if (q.tipo === 'texto') { if (!nota.value.trim()) { nota.focus(); return; } responder({ valor: nota.value.trim() }); return; }
      if (!(Array.isArray(valor) ? valor.length : valor) && !nota.value.trim() && !imgs.length) { toast('Escojan una opción o escriban algo'); return; }
      responder({ valor, ...(nota.value.trim() ? { nota: nota.value.trim() } : {}), ...(imgs.length ? { imgs } : {}) });
    } });
    if (q.opciones) cuerpo.push(el('div', { class: 'preg-o', role: 'group', 'aria-label': 'Opciones' }, ...q.opciones.map(o => { const puesto = () => Array.isArray(valor) ? valor.includes(o) : valor === o; const b = el('button', { type: 'button', 'aria-pressed': String(puesto()), text: o, onclick: e => { if (Array.isArray(valor)) valor = puesto() ? valor.filter(x => x !== o) : [...valor, o]; else valor = o; for (const z of e.currentTarget.parentElement.children) z.setAttribute('aria-pressed', String(Array.isArray(valor) ? valor.includes(z.textContent) : valor === z.textContent)); } }); return b; })));
    if (q.tipo === 'hora') { const i = el('input', { type: 'time', value: valor || '', 'aria-label': q.titulo }); i.addEventListener('change', () => { valor = i.value; }); cuerpo.push(i); }
    if (q.tipo === 'imagen') { const tira = el('div', { class: 'preg-i' }), pinta = () => tira.replaceChildren(...imgs.map(id => { const i = el('img', { alt: 'Imagen lista para enviar' }); urlDe(id).then(u => { if (u) i.src = u; }); return i; }));
      const f = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: async e => { for (const a of [...e.target.files].slice(0, 8)) { try { const { blob } = await comprimir(a), id = nuevoId(); await guardarImagen(id, blob); imgs.push(id); t.escribe = true; } catch { toast('Una imagen no se pudo abrir'); } } pinta(); } });
      cuerpo.push(tira, el('button', { type: 'button', class: 'btn', text: '+ Subir imágenes', onclick: () => exigirQuien(() => f.click()) }), f); pinta(); }
    cuerpo.push(nota, el('div', { class: 'preg-b' }, ok, r ? el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: () => { t.editando = false; t.escribe = false; tarjeta(obtener(), sola); } }) : null));
  }
  const c = (D.storyboard?.musica || []).find(m => m.id === q.cancion);
  t.nodo.classList.toggle('lista', Boolean(r));
  t.nodo.replaceChildren(...[el('p', { class: 'preg-c' }, el('span', { text: q.tema }), q.para ? el('span', { class: 'preg-p', text: `Para ${q.para}` }) : null), el('h3', { text: q.titulo }), q.ayuda ? el('p', { class: 'preg-a', text: q.ayuda }) : null,
    q.ver ? el('button', { type: 'button', class: 'preg-ver', text: q.verTexto || 'Ver de qué hablamos', onclick: () => llevarA(q.ver, q.donde) }) : null, el('div', { class: 'preg-s' }), ...cuerpo, el('div', { class: 'preg-h' }, h.boton, h.lista, h.editor)].filter(Boolean));
  if (c) import('./musica.js').then(({ botonCancion }) => $('.preg-s', t.nodo)?.replaceChildren(botonCancion(c, () => Number(c.desde) || 0)));
  return t.nodo;
}
function pintarResponder(caja) {
  const qs = lista(), f = qs.filter(q => !q.resp), hechas = qs.filter(q => q.resp), pct = qs.length ? hechas.length / qs.length * 100 : 0;
  const pills = el('div', { class: 'seg', role: 'group', 'aria-label': 'Qué preguntas se ven' }, ...[['faltan', `Faltan ${f.length}`], ['hechas', `Respondidas ${hechas.length}`]].map(([v, t]) => el('button', { type: 'button', 'aria-pressed': String(filtro === v), text: t, onclick: () => { filtro = v; cual = null; pintarPanel(); } })));
  const cab = el('div', { class: 'pan-r' }, el('div', { class: 'pan-barra', role: 'img', 'aria-label': `${hechas.length} de ${qs.length} respondidas` }, el('i', { style: { width: `${pct}%` } })), pills);
  const n = filtro === 'faltan' ? f : hechas;
  let contenido;
  if (!n.length) contenido = [el('div', { class: 'pan-vacio' }, el('p', { class: 'pan-g', text: filtro === 'faltan' ? 'Todo respondido.' : 'Aún no hay respuestas.' }), el('p', { text: filtro === 'faltan' ? 'Gracias. Si algo cambia, busquen la respuesta y edítenla.' : 'Lo que respondan queda aquí y lo pueden cambiar cuando quieran.' }))];
  else if (filtro === 'faltan') {
    // De a una: menos ruido y se siente el avance.
    let k = Math.max(0, n.findIndex(q => q.id === cual)); const q = n[k]; cual = q.id;
    const mover = d => { cual = n[(k + d + n.length) % n.length].id; pintarPanel(); $('.pan-c', panel).scrollTop = 0; };
    contenido = [tarjeta(q, true), el('div', { class: 'pan-pasos' }, el('button', { type: 'button', class: 'btn', text: '← Anterior', onclick: () => mover(-1) }), el('span', { text: `${k + 1} de ${n.length}` }), el('button', { type: 'button', class: 'btn', text: 'Saltar →', onclick: () => mover(1) })),
      el('details', { class: 'pan-todas', open: store.get('interno.todas') === '1', ontoggle: e => store.set('interno.todas', e.currentTarget.open ? '1' : '0') }, el('summary', { text: 'Ver la lista completa' }), el('ol', {}, ...n.map(x => el('li', {}, el('button', { type: 'button', class: x.id === q.id ? 'on' : null, onclick: () => { cual = x.id; pintarPanel(); $('.pan-c', panel).scrollTop = 0; } }, el('small', { text: x.tema }), x.titulo)))))];
  } else contenido = n.map(q => tarjeta(q));
  caja.replaceChildren(cab, ...contenido);
}
const ICONO = { respondio: '✓', comento: '“', edito: '✎', listo: '✓', apago: '○', sumo: '+' };
function pintarNovedades(caja) {
  const todas = novedades(D), visto = store.get(vistoKey()) || '', yo = quien()?.nombre;
  if (!todas.length) { caja.replaceChildren(el('div', { class: 'pan-vacio' }, el('p', { class: 'pan-g', text: 'Todavía está tranquilo.' }), el('p', { text: 'Aquí aparece todo lo que alguno de los cuatro responda, cambie, comente o apague.' }))); return; }
  const gente = ['todos', ...new Set(todas.map(x => x.por))]; if (!gente.includes(pintarNovedades.f)) pintarNovedades.f = 'todos';
  const ver = todas.filter(x => pintarNovedades.f === 'todos' || x.por === pintarNovedades.f).slice(0, 80), dia = x => new Date(x.cuando).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
  let ultimo = '';
  caja.replaceChildren(el('div', { class: 'pan-r' }, el('div', { class: 'seg', role: 'group', 'aria-label': 'De quién' }, ...gente.map(g => el('button', { type: 'button', 'aria-pressed': String(g === pintarNovedades.f), text: g === 'todos' ? 'Todos' : g, onclick: () => { pintarNovedades.f = g; pintarPanel(); } })))),
    el('ol', { class: 'nov' }, ...ver.flatMap(x => { const d = dia(x), fila = el('li', { class: x.cuando > visto && x.por !== yo ? 'nueva' : null }, el('button', { type: 'button', onclick: () => { if (x.clave.startsWith('pregunta:')) { cual = x.clave.slice(9); filtro = lista().find(q => q.id === cual)?.resp ? 'hechas' : 'faltan'; abrir('responder'); } else llevarA(x.clave, x.slug); } },
      el('i', { 'data-t': x.tipo, 'aria-hidden': 'true', text: ICONO[x.tipo] }), el('span', {}, el('b', { text: x.por }), ` ${x.que} `, el('em', { text: x.titulo }), x.texto ? el('q', { text: x.texto }) : null, el('small', { text: new Date(x.cuando).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' }) })))); if (d === ultimo) return [fila]; ultimo = d; return [el('li', { class: 'nov-d', text: d }), fila]; })));
}
function pintarMapa(caja) {
  const de = sel => $$(`[data-capsula] ${sel} a[data-avance]`).map(a => el('li', {}, el('a', { href: a.getAttribute('href') + (modo === 'local' ? '#local' : ''), class: a.classList.contains('on') ? 'on' : null, 'aria-current': a.classList.contains('on') ? 'page' : null }, el('small', { text: $('span', a).textContent }), el('b', { text: $('b', a).textContent }), a.dataset.estado === 'finalizado' ? el('i', { text: '✓', 'aria-label': 'Listo' }) : null)));
  const espera = de('details');
  caja.replaceChildren(el('ol', { class: 'mapa-l' }, ...$$('[data-capsula]>ol a[data-avance]').map((a, i) => de('>ol')[i])), espera.length ? el('p', { class: 'mapa-t', text: 'Lo que viene' }) : '', el('ol', { class: 'mapa-l espera' }, ...espera));
}
const VISTAS = { responder: ['Por responder', pintarResponder], novedades: ['Novedades', pintarNovedades], mapa: ['Secciones', pintarMapa] };
function pintarPanel() {
  if (!panel?.open || !abierto) return;
  const [t, fn] = VISTAS[abierto]; $('h2', panel).textContent = t; panel.dataset.vista = abierto;
  const f = faltan(D).length;
  $('.pan-tabs', panel).replaceChildren(...(abierto === 'mapa' ? [el('span', { text: 'Todas las secciones' })] : [['responder', f ? `Por responder ${f}` : 'Respuestas'], ['novedades', 'Novedades']].map(([v, n]) => el('button', { type: 'button', 'aria-pressed': String(v === abierto), text: n, onclick: () => abrir(v) }))));
  fn($('.pan-c', panel));
}
const burbuja = () => $('.burbuja');
const cerrar = () => { if (panel?.open) panel.close(); };
export function abrir(vista, pregunta) {
  if (!D) return;
  if (pregunta) { cual = pregunta; filtro = lista().find(q => q.id === pregunta)?.resp ? 'hechas' : 'faltan'; }
  if (!panel) {
    panel = el('dialog', { class: 'panel', 'aria-labelledby': 'panel-t' }, el('header', {}, el('h2', { id: 'panel-t', class: 'visually-hidden' }), el('div', { class: 'pan-tabs' }), el('button', { type: 'button', class: 'pan-x', 'aria-label': 'Cerrar', text: '×', onclick: cerrar })), el('div', { class: 'pan-c' }));
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); cerrar(); burbuja()?.focus(); } });
    panel.addEventListener('close', () => { burbuja()?.setAttribute('aria-expanded', 'false'); if (abierto === 'novedades') { store.set(vistoKey(), ahora()); contar(); } abierto = null; });
    document.body.append(panel);
  }
  if (abierto === 'novedades' && vista !== 'novedades') store.set(vistoKey(), ahora());
  abierto = vista; const nueva = !panel.open; if (nueva) panel.show(); burbuja()?.setAttribute('aria-expanded', 'true'); pintarPanel(); if (nueva) $('.pan-x', panel).focus({ preventScroll: true }); $('.pan-c', panel).scrollTop = 0;
}
function contar() {
  const f = faltan(D).length, n = nuevas().length;
  for (const b of $$('[data-cuantas]')) { const x = b.dataset.cuantas === 'responder' ? f : n; b.textContent = x > 99 ? '99+' : String(x); b.hidden = !x; }
}
export function prepararCharla(d) {
  D = d;
  for (const b of $$('[data-abre]')) { b.hidden = false; b.addEventListener('click', () => { if (abierto === b.dataset.abre) cerrar(); else abrir(b.dataset.abre); }); }
  // El navegador se desliza en celular: que la sección actual quede a la vista.
  const on = $('[data-capsula]>ol .on'), ol = on?.closest('ol'); if (ol) ol.scrollLeft = on.offsetLeft - ol.clientWidth / 2 + on.offsetWidth / 2;
  alCambiar(x => { D = x; contar(); pintarPanel(); });
  contar();
  let clave = null; try { clave = sessionStorage.getItem(`interno.ir.${ruta}`); sessionStorage.removeItem(`interno.ir.${ruta}`); } catch { /* sin memoria */ }
  if (clave) setTimeout(() => { irA?.(clave); setTimeout(() => destacar(clave), 160); }, document.documentElement.classList.contains('gota') ? 900 : 200);
}
// Tarjetas cortas para poner las preguntas de un tema dentro de una página.
export const preguntasDe = (d, donde) => (d?.preguntas?.lista || []).filter(q => !q.apagado && q.donde === donde);
export function avisoPreguntas(d, donde, solo = () => true) {
  const qs = preguntasDe(d, donde).filter(solo), f = qs.filter(q => !q.resp);
  if (!qs.length) return null;
  return el('div', { class: `aviso-p${f.length ? '' : ' listo'}` }, el('p', {}, el('b', { text: f.length ? `${f.length === 1 ? 'Falta una respuesta' : `Faltan ${f.length} respuestas`} suyas aquí` : 'Todo respondido aquí' })), el('div', {}, ...(f.length ? f : qs).map(q => el('button', { type: 'button', onclick: () => abrir('responder', q.id) }, q.corto || q.titulo))));
}
