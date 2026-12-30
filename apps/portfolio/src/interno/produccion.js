// Producción: la mesa de rodaje. «Resumen» muestra todo de un vistazo y cada tarjeta abre su parte: días, planos,
// lugares, ropa, lo que se lleva y calendario. «Modo rodaje» es para el día de grabar, plano por plano en el celular.
// Los planos son los mismos del storyboard: lo que se edita en un lado se ve en el otro.
import { $, $$, el, RM, fuente, guardar, exigirQuien, iniciar, dias, fechaLarga, hoyISO, ruta } from './nucleo.js';
import { ficha, casilla, boton, nuevoId, abrirFicha, cambiar, paletaDe, hiloDe } from './fichas.js';
import { urlDe } from './notas.js';
import { alIr, avisoPreguntas, faltan, abrir as abrirPanel } from './charla.js';

const caja = $('[data-produccion]');
let D = null, P = null, fijo = null, vista = 'resumen', dia = null, filtro = 'todos';
const recuerdo = { get: k => { try { return sessionStorage.getItem(`interno.pr.${ruta}.${k}`); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(`interno.pr.${ruta}.${k}`, v); } catch { /* sin memoria */ } } };
const escenas = () => (D.storyboard?.escenas || []).filter(e => !e.apagado);
const buscar = id => { for (const e of escenas()) { const i = (e.planos || []).findIndex(p => p.id === id); if (i >= 0 && !e.planos[i].apagado) return { e, p: e.planos[i], num: `${e.num}.${i + 1}` }; } return null; };
const min = h => { const m = /^(\d{1,2}):(\d{2})$/.exec(h || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const hora = h => { const m = min(h); if (m === null) return h || ''; const H = Math.floor(m / 60); return `${H % 12 || 12}:${String(m % 60).padStart(2, '0')} ${H < 12 ? 'a. m.' : 'p. m.'}`; };
const durar = (a, b) => { const n = min(b) - min(a); return n > 0 ? n >= 60 ? `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60}` : ''}` : `${n} min` : ''; };
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
function foto(p, alt = '') { const i = el('img', { alt, loading: 'lazy', decoding: 'async' }); if (p?.propia) urlDe(p.propia).then(u => { i.src = u || fuente(p.boceto) || ''; }); else { const u = fuente(p?.boceto); if (!u) return el('span', { class: 'sin-img', text: 'Sin imagen' }); i.src = u; } return i; }
const enLista = (l, id) => () => P[l].find(x => x.id === id), quitar = (l, id) => () => { P[l] = P[l].filter(x => x.id !== id); };
const agregar = (l, nuevo, clave, texto) => boton(texto, () => exigirQuien(() => { const x = { id: nuevoId(), ...nuevo }; P[l].push(x); guardar(); abrirFicha(`${clave}:${x.id}`); }), 'tool tool-grande');
const jornada = id => P.jornadas.find(j => j.id === id), bloquesDe = j => [...j.bloques].sort((a, b) => (min(a.hora) ?? 9999) - (min(b.hora) ?? 9999));
// Los dibujados o animados no se graban: son los de las escenas que casi no aparecen en los días de rodaje.
function porGrabar() { const enDias = new Set(P.jornadas.flatMap(j => j.bloques.flatMap(b => b.planos || []))); return escenas().flatMap(e => { const n = e.planos.filter(p => enDias.has(p.id)).length; return e.planos.filter(p => enDias.has(p.id) || n * 2 >= e.planos.length).map(p => buscar(p.id)).filter(Boolean); }); }
const planosDe = j => bloquesDe(j).filter(b => !b.apagado).flatMap(b => (b.planos || []).map(buscar).filter(Boolean));
const portada = (ids, n = 0) => { const e = escenas().find(x => (ids || []).includes(x.id)); return e?.planos?.[n] || e?.planos?.[0]; };

// ── Anillo de avance ─────────────────────────────────────────────────────
function anillo(ya, total) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = total ? ya / total : 0;
  s.setAttribute('viewBox', '0 0 64 64'); s.setAttribute('class', 'anillo'); s.setAttribute('aria-hidden', 'true');
  for (const [c, d] of [['a', 1], ['b', p]]) { const x = document.createElementNS(NS, 'circle'); for (const [k, v] of Object.entries({ cx: 32, cy: 32, r: 27, pathLength: 1, class: c, 'stroke-dasharray': `${d} 2` })) x.setAttribute(k, v); s.append(x); }
  return el('div', { class: 'anillo-c' }, s, el('b', { text: String(ya) }), el('small', { text: `de ${total}` }));
}
// ── El cielo del día ─────────────────────────────────────────────────────
function cielo(j, tocar) {
  const xs = bloquesDe(j).filter(b => !b.apagado).map(b => ({ b, a: min(b.hora), z: min(b.fin) })).filter(x => x.a !== null && x.z > x.a);
  if (!xs.length) return el('div');
  const a = Math.floor(Math.min(...xs.map(x => x.a)) / 60) * 60, z = Math.ceil(Math.max(...xs.map(x => x.z)) / 60) * 60, pc = m => (m - a) / (z - a) * 100, pone = min(P.sol?.pone) ?? 1080;
  const fondo = [[360, '#f3b27a'], [480, '#cfe8f5'], [840, '#a8d8ef'], [pone - 90, '#f7cb3d'], [pone, '#e0503a'], [pone + 45, '#2a3566'], [1440, '#141a36']].map(([m, c]) => `${c} ${pc(m).toFixed(1)}%`).join(',');
  return el('div', { class: 'cielo' }, el('div', { class: 'cielo-f', style: { background: `linear-gradient(90deg,${fondo})` } }, pone > a && pone < z ? el('i', { class: 'cielo-s', style: { left: `${pc(pone)}%` } }) : null,
    ...xs.map(x => el(tocar ? 'button' : 'span', { ...(tocar ? { type: 'button', onclick: () => tocar(x.b), 'aria-label': `${x.b.titulo}, ${hora(x.b.hora)}` } : {}), class: `cielo-b${x.b.planos?.length ? ' rueda' : ''}`, style: { left: `${pc(x.a)}%`, width: `${pc(x.z) - pc(x.a)}%` } }))),
    el('div', { class: 'cielo-h' }, ...Array.from({ length: Math.floor((z - a) / 120) + 1 }, (_, k) => a + k * 120).filter(m => m < z).map(m => el('span', { style: { left: `${pc(m)}%` }, text: `${(m / 60) % 12 || 12} ${m < 720 ? 'am' : 'pm'}` }))));
}
// Grabado o por grabar: se marca igual desde la miniatura y desde la ficha del plano.
const marcar = id => exigirQuien(q => { const o = buscar(id)?.p; if (!o) return; const pone = !o.grabado; cambiar(o, { grabado: pone ? { por: q.nombre, cuando: new Date().toISOString() } : null }, pone ? 'Plano grabado ✓' : 'Vuelve a estar por grabar'); });
const miniPlano = (x, tocar) => el('div', { class: `mp${x.p.grabado ? ' ya' : ''}`, 'data-plano': x.p.id },
  el('button', { type: 'button', class: 'mp-a', 'aria-label': `Abrir ${x.num}, ${x.p.titulo}`, onclick: tocar || (() => verToma(x.p.id)) }, el('span', { class: 'mp-i' }, foto(x.p)), el('span', { class: 'mp-t' }, el('b', { text: x.num }), ` ${x.p.titulo}`), x.p.prio ? el('i', { class: 'mp-s', title: 'Imprescindible', text: '✱' }) : null),
  el('button', { type: 'button', class: 'mp-ok', 'data-ok': x.p.id, 'aria-pressed': String(Boolean(x.p.grabado)), 'aria-label': `${x.num} grabado`, title: x.p.grabado ? `Grabado · ${x.p.grabado.por}` : 'Marcar como grabado', onclick: () => marcar(x.p.id) }));

// ── El plano por dentro y el modo rodaje ─────────────────────────────────
const TRAZOS = { camara: 'M3 7h11v10H3zM14 11l7-4v10l-7-4', luz: 'M12 4V2M12 22v-2M4 12H2M22 12h-2M6 6 4.6 4.6M19.4 19.4 18 18M18 6l1.4-1.400M4.6 19.4 6 18M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', truco: 'M9 18h6M10 21h4M8.5 15a6 6 0 1 1 7 0v0h-7z', sonido: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z' };
function trazo(k) { const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', TRAZOS[k]); s.append(p); return s; }
let toma = null;
function verToma(id, lista = null) {
  lista ||= porGrabar().filter(pasa).map(x => x.p.id); if (!lista.includes(id)) lista = [id];
  let k = lista.indexOf(id), ref = false;
  const n = c => el('div', { class: c }), escenaT = el('p', { class: 'to-e' }), cuenta = el('p', { class: 'to-n', 'aria-live': 'polite' }), segs = n('to-segs'), marco = n('to-foto'), tira = n('to-tira c-tira'), info = n('to-info'), ya = el('button', { type: 'button', class: 'to-ya', onclick: () => marcar(lista[k]) });
  segs.setAttribute('aria-hidden', 'true'); info.tabIndex = -1;
  const pintaFoto = () => {
    const { p } = buscar(lista[k]), r = p.ref && fuente(p.ref), i = ref && r ? el('img', { src: r, alt: `Referencia para ${p.titulo}`, class: 'entera' }) : foto(p, p.accion);
    i.loading = 'eager';
    marco.replaceChildren(...[i, r ? el('div', { class: 'to-ver', role: 'group', 'aria-label': 'Qué se ve' }, ...[['Cuadro', false], ['Referencia', true]].map(([t, v]) => el('button', { type: 'button', 'aria-pressed': String(ref === v), text: t, onclick: () => { ref = v; pintaFoto(); } }))) : null].filter(Boolean));
  };
  // Lo que cambia al marcar. No toca el resto, así no se pierde un comentario a medias.
  const marcas = () => {
    const x = buscar(lista[k]); if (!x) { toma.close(); return; }
    const g = x.p.grabado, hechos = lista.filter(i => buscar(i)?.p.grabado).length, foco = document.activeElement?.dataset?.ok, sx = tira.scrollLeft;
    cuenta.replaceChildren(el('b', { text: String(hechos) }), ` de ${lista.length} grabados`);
    segs.replaceChildren(...lista.map((i, j) => el('i', { class: [buscar(i)?.p.grabado && 'ya', j === k && 'va'].filter(Boolean).join(' ') || null })));
    ya.setAttribute('aria-pressed', String(Boolean(g))); ya.replaceChildren(el('i', { 'aria-hidden': 'true' }), el('span', {}, g ? 'Grabado' : 'Marcar como grabado', g ? el('small', { text: `${g.por} · toquen para deshacer` }) : null));
    tira.replaceChildren(...lista.map((i, j) => { const y = buscar(i); if (!y) return null; const m = miniPlano(y, () => a(j)); if (j === k) { m.classList.add('va'); m.firstElementChild.setAttribute('aria-current', 'true'); } return m; }).filter(Boolean));
    tira.scrollLeft = sx; if (foco) $(`[data-ok="${CSS.escape(foco)}"]`, tira)?.focus({ preventScroll: true });
    hiloDe(`plano:${lista[k]}`, { boton: 'Comentar' }).refrescar();
  };
  const pinta = () => {
    const x = buscar(lista[k]); if (!x) { toma.close(); return; }
    const { p, e, num } = x, dato = (c, t, v) => v ? el('div', { class: `to-d ${c}` }, el('dt', {}, trazo(c), t), el('dd', { text: v })) : null, h = hiloDe(`plano:${p.id}`, { boton: 'Comentar' });
    if (!p.ref) ref = false;
    escenaT.replaceChildren(el('b', { text: `Escena ${e.num}` }), ` ${e.titulo} ${e.enfasis}`); pintaFoto();
    info.replaceChildren(el('p', { class: 'plano-n' }, el('b', { text: num }), `${p.seg} s`, p.prio ? el('span', { class: 'sello', text: '✱ Imprescindible' }) : null), el('h2', { text: p.titulo }), el('p', { class: 'to-a', text: p.accion }),
      el('dl', {}, dato('camara', 'Cámara', p.camara), dato('luz', 'Luz', p.luz), dato('truco', 'Cómo lograrlo', p.truco), dato('sonido', 'Sonido', p.sonido)), el('div', { class: 'to-c' }, h.boton, h.lista, h.editor));
    info.scrollTop = 0; atras.disabled = k === 0; sigue.disabled = k === lista.length - 1; marcas();
    const on = $('.va', tira); if (on) tira.scrollTo({ left: on.offsetLeft - tira.clientWidth / 2 + on.offsetWidth / 2, behavior: RM ? 'auto' : 'smooth' });
    if (!RM) for (const q of [marco.firstElementChild, info]) q.animate([{ opacity: 0, transform: 'translateX(16px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' });
  };
  const a = j => { k = Math.max(0, Math.min(lista.length - 1, j)); pinta(); }, flecha = (t, texto, d) => el('button', { type: 'button', class: 'to-f', 'aria-label': texto, text: t, onclick: () => a(k + d) });
  const atras = flecha('←', 'Plano anterior', -1), sigue = flecha('→', 'Plano siguiente', 1);
  toma = el('dialog', { class: 'to', 'aria-label': 'Plano por dentro' }, el('header', {}, escenaT, cuenta, el('button', { type: 'button', class: 'pan-x', 'aria-label': 'Cerrar', text: '×', onclick: () => toma.close() })), segs, el('div', { class: 'to-izq' }, marco, tira), info, el('footer', {}, atras, ya, sigue));
  const este = toma; let x0 = null;
  marco.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true }); marco.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - (x0 ?? 0); if (x0 !== null && Math.abs(dx) > 60) a(k + (dx < 0 ? 1 : -1)); x0 = null; });
  este.addEventListener('keydown', e => { if (e.target.matches('input,textarea,select')) return; if (e.key === 'ArrowRight') a(k + 1); if (e.key === 'ArrowLeft') a(k - 1); });
  este.addEventListener('click', e => { if (e.target === este) este.close(); });
  este.addEventListener('close', () => { este.remove(); if (toma === este) toma = null; $(`[data-plano="${CSS.escape(lista[k])}"] .mp-a`, fijo.cuerpo)?.focus({ preventScroll: true }); });
  este._marcas = marcas; document.body.append(este); este.showModal(); pinta(); info.focus({ preventScroll: true });
}

// ── Vistas ───────────────────────────────────────────────────────────────
const carta = (clase, a, titulo, ...hijos) => el('button', { type: 'button', class: `carta ${clase}`, onclick: () => ir(a) }, el('span', { class: 'carta-t', text: titulo }), ...hijos);
function resumen() {
  const todos = porGrabar(), ya = todos.filter(x => x.p.grabado).length, falta = P.inicio ? dias(P.inicio) : null, llevar = P.equipo.filter(x => !x.apagado), listos = llevar.filter(x => x.hecho).length, hoy = hoyISO();
  const sigue = [...P.hitos].filter(h => !h.hecho && !h.apagado).sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 3), qs = faltan(D).filter(q => q.donde === 'produccion'), colores = paletaDe(D);
  const lugares = P.locaciones.filter(l => !l.apagado);
  return el('div', { class: 'bento' },
    el('div', { class: 'carta c-cuenta' }, el('span', { class: 'carta-t', text: falta > 0 ? 'Empezamos a grabar en' : 'Rodaje' }), el('p', { class: 'c-num' }, el('b', { text: falta === null ? '—' : String(Math.max(0, falta)) }), falta === 1 ? ' día' : ' días'), P.intro?.big ? el('p', { text: P.intro.big }) : null, el('div', { class: 'carta-b' }, boton('Modo rodaje', () => { const j = P.jornadas.find(x => planosDe(x).some(y => !y.p.grabado)) || P.jornadas[0], l = planosDe(j).map(x => x.p.id); if (l.length) verToma(l.find(i => !buscar(i).p.grabado) || l[0], l); }, 'btn solid'))),
    ...P.jornadas.filter(j => planosDe(j).length).map((j, i) => el('div', { class: `carta c-dia d${i}` }, el('button', { type: 'button', class: 'carta-l', onclick: () => { dia = j.id; ir('dias'); } }, el('span', { class: 'carta-t', text: j.dia }), el('span', { class: 'c-que', text: j.enfasis })), cielo(j), el('div', { class: 'c-tira' }, ...planosDe(j).filter(x => x.p.prio).slice(0, 5).map(x => miniPlano(x, () => verToma(x.p.id, planosDe(j).map(y => y.p.id))))))),
    carta('c-planos', 'planos', 'Planos grabados', anillo(ya, todos.length)),
    carta('c-llevar', 'llevar', 'Para llevar', anillo(listos, llevar.length)),
    qs.length ? el('button', { type: 'button', class: 'carta c-preg', onclick: () => abrirPanel('responder', qs[0].id) }, el('span', { class: 'carta-t', text: 'Por responder' }), el('span', { class: 'c-que', text: qs[0].titulo }), el('span', { class: 'c-mas', text: qs.length > 1 ? `y ${qs.length - 1} más →` : 'Responder →' })) : null,
    carta('c-lugares', 'lugares', 'Lugares', el('span', { class: 'c-lug' }, ...lugares.map(l => el('span', {}, el('i', { 'data-e': /confirm|listo/i.test(l.estado) ? 'si' : 'no' }), `${l.titulo}: ${l.lugar.split(',')[0]}`)))),
    carta('c-ropa', 'ropa', 'Ropa', el('span', { class: 'c-fotos' }, ...P.vestuario.filter(v => !v.apagado).slice(0, 4).map(v => foto(portada([v.escena], v.muestra))) ), el('span', { class: 'c-colores' }, ...colores.map(c => el('i', { style: { background: /^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : 'transparent' } })))),
    carta('c-cal', 'calendario', 'Lo que sigue', el('span', { class: 'c-hitos' }, ...sigue.map(h => el('span', { class: h.fecha < hoy ? 'tarde' : null }, el('b', { text: fechaLarga(h.fecha).replace(/ de \d{4}$/, '') }), h.titulo)))));
}
const pasa = x => filtro === 'todos' || (filtro === 'prio' ? x.p.prio : filtro === 'faltan' ? !x.p.grabado : x.e.id === filtro);
function verDias() {
  const j = jornada(dia) || P.jornadas[0]; dia = j.id; const lista = planosDe(j).map(x => x.p.id);
  const cab = ficha(`jornada:${j.id}`, { obtener: () => jornada(j.id), hilo: `jornada:${j.id}`, clase: 'dia-f', campos: [{ k: 'dia', n: 'Día' }, { k: 'mes', n: 'Mes' }, { k: 'enfasis', n: 'De qué se trata' }, { k: 'aviso', n: 'Para tener en cuenta', tipo: 'area' }], vista: x => [el('h2', {}, `${x.dia}, `, el('em', { text: x.enfasis })), x.aviso ? el('p', { text: x.aviso }) : null] });
  return [el('div', { class: 'dia-p', role: 'group', 'aria-label': 'Día' }, ...P.jornadas.map(x => el('button', { type: 'button', 'aria-pressed': String(x.id === j.id), onclick: () => { dia = x.id; pintar(D); } }, el('b', { text: x.dia }), el('small', { text: planosDe(x).length ? `${planosDe(x).length} planos` : x.enfasis })))),
    el('div', { class: 'dia-c' }, cab, lista.length ? boton('Modo rodaje', () => verToma(lista.find(i => !buscar(i).p.grabado) || lista[0], lista), 'btn solid') : null), cielo(j, b => { const n = $(`[data-ficha="bloque:${b.id}"]`); n?.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }); n?.classList.add('aqui'); setTimeout(() => n?.classList.remove('aqui'), 2000); }),
    el('ol', { class: 'horario' }, ...bloquesDe(j).map(b => el('li', { 'data-tipo': b.tipo }, el('p', { class: 'hor-h' }, el('b', { text: hora(b.hora) }), el('small', { text: durar(b.hora, b.fin) })), el('div', {}, ficha(`bloque:${b.id}`, { obtener: () => jornada(j.id)?.bloques.find(x => x.id === b.id), hilo: `bloque:${b.id}`, estado: true, clase: 'bloq', firma: JSON.stringify((b.planos || []).map(i => { const x = buscar(i); return [x?.num, x?.p.titulo, x?.p.grabado, x?.p.propia, fuente(x?.p.boceto)]; })), quitar: () => { const x = jornada(j.id); x.bloques = x.bloques.filter(y => y.id !== b.id); },
      campos: [{ k: 'hora', n: 'Empieza', tipo: 'time' }, { k: 'fin', n: 'Termina', tipo: 'time' }, { k: 'titulo', n: 'Título' }, { k: 'detalle', n: 'Detalle', tipo: 'area' }], vista: (x, edita) => [el('h3', { text: x.titulo }), x.detalle ? el('p', { text: x.detalle }) : null, !edita && x.planos?.length ? el('div', { class: 'c-tira' }, ...x.planos.map(buscar).filter(Boolean).map(y => miniPlano(y, () => verToma(y.p.id, lista)))) : null] }))))),
    boton('+ Agregar un bloque', () => exigirQuien(() => { const b = { id: nuevoId(), hora: '12:00', fin: '13:00', titulo: 'Bloque nuevo', detalle: '', planos: [], tipo: 'montaje' }; jornada(j.id).bloques.push(b); guardar(); abrirFicha(`bloque:${b.id}`); }), 'tool tool-grande')];
}
function verPlanos() {
  const todos = porGrabar(), f = todos.filter(pasa), pel = todos.reduce((t, x) => t + Number(x.p.seg), 0), mat = todos.reduce((t, x) => t + (Number(x.p.seg) + 6) * 3, 0);
  return [el('div', { class: 'filtros', role: 'group', 'aria-label': 'Filtrar planos' }, ...[['todos', `Todos ${todos.length}`], ['faltan', `Por grabar ${todos.filter(x => !x.p.grabado).length}`], ['prio', `Imprescindibles ${todos.filter(x => x.p.prio).length}`], ...escenas().filter(e => todos.some(x => x.e.id === e.id)).map(e => [e.id, `${e.num} · ${e.titulo} ${e.enfasis}`])].map(([v, t]) => el('button', { type: 'button', 'aria-pressed': String(filtro === v), text: t, onclick: () => { filtro = v; pintar(D); } }))),
    f.length ? el('div', { class: 'paredes' }, ...escenas().filter(e => f.some(x => x.e.id === e.id)).map(e => { const de = f.filter(x => x.e.id === e.id), todas = todos.filter(x => x.e.id === e.id), g = todas.filter(x => x.p.grabado).length; return el('section', { class: `pared-e${g === todas.length ? ' completa' : ''}` }, el('header', {}, el('h3', {}, `${e.num}. ${e.titulo} `, el('em', { text: e.enfasis })), el('p', { text: `${g} de ${todas.length} grabados` }), el('span', { class: 'pared-b', 'aria-hidden': 'true' }, el('i', { style: { width: `${g / todas.length * 100}%` } }))), el('div', { class: 'pared' }, ...de.map(x => miniPlano(x, () => verToma(x.p.id, f.map(y => y.p.id)))))); })) : el('p', { class: 'big', text: 'Nada por aquí. Todo grabado.' }),
    el('p', { class: 'nota-m', text: `La película dura ${mmss(pel)}. Con tres tomas por plano y seis segundos de aire en cada una, hay que grabar unos ${Math.round(mat / 60)} minutos de material.` })];
}
const ESTADOS = ['Por ver', 'Preguntado', 'Confirmado'];
const verLugares = () => [el('div', { class: 'lugares' }, ...P.locaciones.map(l => { const p = portada(l.escenas, 1); return ficha(`loc:${l.id}`, { obtener: enLista('locaciones', l.id), hilo: `loc:${l.id}`, estado: true, clase: 'lug', firma: fuente(p?.boceto), quitar: quitar('locaciones', l.id), campos: [{ k: 'titulo', n: 'Para qué' }, { k: 'lugar', n: 'Lugar' }, { k: 'buscar', n: 'Qué buscar o preguntar', tipo: 'area' }],
  vista: x => [el('div', { class: 'lug-f' }, p ? foto(p) : null), el('p', { class: 'plano-n', text: (x.escenas || []).map(i => escenas().find(e => e.id === i)).filter(Boolean).map(e => `Escena ${e.num}`).join(' · ') }), el('h3', { text: x.titulo }), el('p', { class: 'lug-l', text: x.lugar }), el('p', { text: x.buscar }),
    el('div', { class: 'preg-o chico', role: 'group', 'aria-label': 'Estado' }, ...[...new Set([...ESTADOS, ...(ESTADOS.includes(x.estado) ? [] : [x.estado])])].filter(Boolean).map(t => el('button', { type: 'button', 'aria-pressed': String(x.estado === t), text: t, onclick: () => exigirQuien(() => cambiar(enLista('locaciones', l.id)(), { estado: t }, `${x.titulo}: ${t.toLowerCase()}`)) })))] }); })), agregar('locaciones', { titulo: 'Lugar nuevo', lugar: '', estado: 'Por ver', buscar: '', escenas: [] }, 'loc', '+ Agregar un lugar')];
function verRopa() {
  const colores = paletaDe(D), [uno, dos] = D.proyecto?.pareja || [];
  return [el('div', { class: 'ropas' }, ...P.vestuario.map(v => { const e = escenas().find(x => x.id === v.escena), b = e?.planos?.[v.muestra || 0]; return ficha(`ropa:${v.id}`, { obtener: enLista('vestuario', v.id), hilo: `vestuario:${v.id}`, estado: true, clase: 'ropa-f', firma: `${fuente(b?.boceto)}|${colores.map(c => c.hex).join()}`, campos: [{ k: 'ella', n: uno }, { k: 'el', n: dos }, { k: 'detalle', n: 'Detalle', tipo: 'area' }],
    vista: x => [el('div', { class: 'lug-f' }, b ? foto(b) : null, el('div', { class: 'ropa-c' }, ...(x.colores || []).map(k => colores[k] && el('i', { title: colores[k].nombre, style: { background: /^#[0-9a-f]{6}$/i.test(colores[k].hex) ? colores[k].hex : 'transparent' } })).filter(Boolean))), el('h3', { text: e ? `${e.titulo} ${e.enfasis}` : '' }), el('dl', { class: 'ropa-d' }, el('div', {}, el('dt', { text: uno }), el('dd', { text: x.ella })), el('div', {}, el('dt', { text: dos }), el('dd', { text: x.el }))), el('p', { class: 'note', text: x.detalle })] }); }))];
}
function verLlevar() {
  const grupos = [...new Set(P.equipo.map(x => x.grupo))];
  return [el('div', { class: 'maletas' }, ...grupos.map(g => { const xs = P.equipo.filter(x => x.grupo === g), v = xs.filter(x => !x.apagado); return el('section', { class: 'maleta' }, el('div', { class: 'maleta-t' }, el('h3', { text: g }), anillo(v.filter(x => x.hecho).length, v.length)), ...xs.map(x => ficha(`equipo:${x.id}`, { obtener: enLista('equipo', x.id), estado: false, clase: 'renglon', quitar: quitar('equipo', x.id), campos: [{ k: 'texto', n: 'Qué' }, { k: 'grupo', n: 'Grupo' }], vista: y => casilla(enLista('equipo', x.id), y.texto) }))); })), agregar('equipo', { grupo: 'Que no falte', texto: 'Cosa nueva', hecho: false }, 'equipo', '+ Agregar'),
    el('details', { class: 'consejos' }, el('summary', { text: 'Trucos para que se vea muy bien' }), el('div', {}, ...(P.reglas || []).map(r => ficha(`regla:${r.id}`, { obtener: enLista('reglas', r.id), clase: 'regla', campos: [{ k: 'titulo', n: 'Truco' }, { k: 'texto', n: 'Por qué', tipo: 'area' }], vista: x => [el('h3', { text: x.titulo }), el('p', { text: x.texto })] }))))];
}
const verCalendario = () => { const hoy = hoyISO(); let puesto = false; return [el('ol', { class: 'cal' }, ...[...P.hitos].sort((a, b) => a.fecha.localeCompare(b.fecha)).flatMap(h => { const li = el('li', { class: [h.clave && 'clave', h.hecho && 'hecho', h.fecha < hoy && !h.hecho && 'tarde'].filter(Boolean).join(' ') || null }, el('p', { class: 'cal-f' }, el('b', { text: String(Number(h.fecha.slice(8))) }), el('small', { text: fechaLarga(h.fecha).split(' de ')[1]?.slice(0, 3) })), ficha(`hito:${h.id}`, { obtener: enLista('hitos', h.id), hilo: `hito:${h.id}`, clase: 'hito-f', quitar: quitar('hitos', h.id), campos: [{ k: 'fecha', n: 'Fecha', tipo: 'date' }, { k: 'titulo', n: 'Qué' }, { k: 'quien', n: 'Quién' }], vista: x => casilla(enLista('hitos', h.id), el('span', {}, el('b', { text: x.titulo }), el('small', { text: x.quien }))) })); if (!puesto && h.fecha >= hoy) { puesto = true; return [el('li', { class: 'cal-hoy' }, el('span', { text: 'Hoy' })), li]; } return [li]; })), agregar('hitos', { fecha: hoy, titulo: 'Fecha nueva', quien: '', hecho: false }, 'hito', '+ Agregar una fecha')]; };

const VISTAS = [['resumen', 'Resumen', () => [resumen()]], ['dias', 'Días', verDias], ['planos', 'Planos', verPlanos], ['lugares', 'Lugares', verLugares], ['ropa', 'Ropa', verRopa], ['llevar', 'Para llevar', verLlevar], ['calendario', 'Calendario', verCalendario]];
function ir(v) { vista = v; recuerdo.set('vista', v); pintar(D); if (caja.getBoundingClientRect().top < 0) scrollTo({ top: caja.getBoundingClientRect().top + scrollY - 60, behavior: 'instant' }); fijo.cuerpo.animate?.([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: RM ? 0 : 380, easing: 'cubic-bezier(.16,1,.3,1)' }); }
function pintar(d) {
  D = d; P = d?.produccion;
  if (!P?.jornadas) { if (d) caja.replaceChildren(el('p', { class: 'act big', text: 'La producción todavía no tiene datos.' })); return; }
  if (!fijo) { vista = VISTAS.some(v => v[0] === recuerdo.get('vista')) ? recuerdo.get('vista') : 'resumen'; fijo = { tabs: el('nav', { class: 'indice', 'aria-label': 'Partes de la producción' }), aviso: el('div'), cuerpo: el('div', { class: 'prod' }) }; caja.append(fijo.tabs, fijo.aviso, fijo.cuerpo); }
  toma?._marcas();
  if (fijo.cuerpo.querySelector('.ficha-form') && fijo.vista === vista) return;
  const sx = $$('.c-tira', fijo.cuerpo).map(x => x.scrollLeft), igual = fijo.vista === vista, foco = fijo.cuerpo.contains(document.activeElement) && document.activeElement.dataset.ok;
  fijo.tabs.replaceChildren(...VISTAS.map(([v, t]) => el('button', { type: 'button', 'aria-current': v === vista ? 'true' : null, text: t, onclick: () => ir(v) })));
  const on = $('[aria-current]', fijo.tabs); fijo.tabs.scrollLeft = on.offsetLeft - fijo.tabs.clientWidth / 2 + on.offsetWidth / 2;
  fijo.aviso.replaceChildren(['dias', 'lugares'].includes(vista) && avisoPreguntas(d, 'produccion', q => String(q.ver).startsWith(vista === 'dias' ? 'jornada:' : 'loc:')) || '');
  fijo.cuerpo.dataset.vista = vista; fijo.vista = vista; fijo.cuerpo.replaceChildren(...VISTAS.find(v => v[0] === vista)[2]());
  if (igual) $$('.c-tira', fijo.cuerpo).forEach((x, i) => { x.scrollLeft = sx[i] || 0; });
  if (foco) $(`[data-ok="${CSS.escape(foco)}"]`, fijo.cuerpo)?.focus({ preventScroll: true });
}
alIr(clave => { const [t, id] = clave.split(':'); if (t === 'jornada') dia = id; if (t === 'bloque') dia = P.jornadas.find(j => j.bloques.some(b => b.id === id))?.id; ir({ jornada: 'dias', bloque: 'dias', loc: 'lugares', ropa: 'ropa', vestuario: 'ropa', equipo: 'llevar', regla: 'llevar', hito: 'calendario' }[t] || 'resumen'); });
iniciar(pintar);
