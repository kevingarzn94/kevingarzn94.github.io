// Storyboard: mesa de montaje. Una escena a la vez: el cuadro en grande, la tira de cuadros, lo que pasa y cómo se
// graba, la conexión con la escena que sigue y la canción en el segundo que le toca. Aparte, la proyección completa.
// Todo sale de doc.storyboard; aquí no hay datos de nadie.
import { $, $$, el, RM, fuente, guardar, exigirQuien, iniciar, ruta, toast } from './nucleo.js';
import { ficha, casilla, boton, nuevoId, abrirFicha, hiloDe, ordenar, paletaDe, muestra, cambiar, alternar } from './fichas.js';
import { comprimir, guardarImagen, urlDe, notasDe } from './notas.js';
import { alIr, avisoPreguntas } from './charla.js';
import { crearRadio, laRadio, pista, botonCancion, mmss } from './musica.js';

const caja = $('[data-storyboard]');
let D = null, S = null, fijo = null, abierta = null, sel = null, parte = 'escena', enRef = false;
const memoria = { get: k => { try { return sessionStorage.getItem(`interno.sb.${ruta}.${k}`); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(`interno.sb.${ruta}.${k}`, v); } catch { /* sin memoria */ } } };
const svg = (tag, props = {}, ...hijos) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) n.setAttribute(k, v); n.append(...hijos); return n; };
const vivos = e => e.apagado ? [] : (e.planos || []).filter(p => !p.apagado);
const segundos = e => vivos(e).reduce((t, p) => t + (Number(p.seg) || 0), 0);
const reloj = mmss;
const escena = id => S.escenas.find(e => e.id === id);
const planoEn = id => { for (const e of S.escenas) { const i = (e.planos || []).findIndex(p => p.id === id); if (i >= 0) return { e, i, p: e.planos[i] }; } return null; };
const numero = id => { const x = planoEn(id); return x ? `${x.e.num}.${x.i + 1}` : ''; };
const imagen = (src, alt, extra = {}) => { const url = fuente(src); return url ? el('img', { src: url, alt, loading: 'lazy', decoding: 'async', ...extra }) : el('span', { class: 'sin-img', text: 'Sin imagen todavía' }); };
// El cuadro de un plano: la imagen que alguien subió, si la hay; si no, el estudio pintado.
function cuadro(p, extra = {}) {
  if (!p.propia) return imagen(p.boceto, `Cuadro pintado. ${p.accion}`, extra);
  const img = el('img', { alt: p.accion, decoding: 'async', ...extra });
  urlDe(p.propia).then(u => { if (u) img.src = u; else if (fuente(p.boceto)) img.src = fuente(p.boceto); });
  return img;
}
const OSCUROS = new Set(['noche', 'iglesia', 'azul']);

// ── El cuadro grande ─────────────────────────────────────────────────────
function pantalla() {
  const n = fijo.pantalla;
  if (sel === 'conexion') {
    const e = escena(abierta);
    n.replaceChildren(puenteLienzo(e));
    return;
  }
  const x = planoEn(sel); if (!x) return;
  const { p } = x, ref = enRef && p.ref;
  n.replaceChildren(ref ? imagen(p.ref, `Referencia para «${p.titulo}»`, { class: 'entera', loading: 'eager' }) : cuadro(p, { loading: 'eager' }),
    el('div', { class: 'pant-b' }, p.ref ? el('div', { class: 'pills mini', role: 'group', 'aria-label': 'Qué se ve' }, ...[['Cuadro', false], ['Referencia', true]].map(([t, v]) => el('button', { type: 'button', class: Boolean(ref) === v ? 'on' : null, 'aria-pressed': String(Boolean(ref) === v), text: t, onclick: () => { enRef = v; pantalla(); } }))) : null,
      ref ? null : boton(p.propia ? 'Cambiar o quitar imagen' : 'Poner otra imagen', () => exigirQuien(() => { if (p.propia) { cambiar(planoEn(sel).p, { propia: '' }, 'Volvió el cuadro pintado'); } else fijo.archivo.click(); }), 'pant-c')));
}
async function reemplazar(archivo) {
  const id = sel; if (!archivo) return;
  try { const { blob } = await comprimir(archivo); const img = nuevoId(); await guardarImagen(img, blob); cambiar(planoEn(id).p, { propia: img }, 'Imagen nueva en el cuadro'); }
  catch { toast('No se pudo abrir esa imagen. Prueben con JPEG, PNG o WebP'); }
}

// ── Qué pasa en el plano ─────────────────────────────────────────────────
const CAMPOS = [{ k: 'titulo', n: 'Título' }, { k: 'accion', n: 'Qué pasa', tipo: 'area' }, { k: 'sonido', n: 'Sonido o texto', tipo: 'area' }, { k: 'camara', n: 'Cámara y movimiento', tipo: 'area' }, { k: 'luz', n: 'Luz', tipo: 'area' }, { k: 'truco', n: 'Cómo lograrlo', tipo: 'area' }, { k: 'seg', n: 'Segundos en la película', tipo: 'number' }, { k: 'prio', n: 'Imprescindible', tipo: 'checkbox' }];
function vistaPlano(p) {
  const dato = (n, v) => v ? el('div', {}, el('dt', { text: n }), el('dd', { text: v })) : null;
  return [el('p', { class: 'plano-n' }, el('b', { text: numero(p.id) }), `${p.seg} s`, p.prio ? el('span', { class: 'sello', text: '✱ Imprescindible' }) : null, p.teaser ? el('span', { class: 'sello', text: 'Teaser' }) : null, p.grabado ? el('span', { class: 'sello', text: '● Grabado' }) : null, p.mp ? el('span', { class: 'sello lleno', text: `Ilustra ${S.ilustra || 'la pareja'}` }) : null),
    el('h3', { text: p.titulo }), el('p', { class: 'plano-a', text: p.accion }), p.sonido ? el('p', { class: 'plano-s', text: `♪ ${p.sonido}` }) : null,
    el('details', { class: 'plano-g', open: memoria.get('rodaje') ? memoria.get('rodaje') === '1' : innerWidth > 1000, ontoggle: e => memoria.set('rodaje', e.currentTarget.open ? '1' : '0') }, el('summary', { text: 'Cómo se graba' }), el('dl', {}, dato('Cámara', p.camara), dato('Luz', p.luz), dato('Cómo lograrlo', p.truco)))];
}
const fichaPlano = p => ficha(`plano:${p.id}`, { obtener: () => planoEn(p.id)?.p, vista: vistaPlano, campos: CAMPOS, hilo: `plano:${p.id}`, estado: true, clase: 'plano', firma: numero(p.id),
  mover: paso => { const { e, i } = planoEn(p.id); const j = i + paso; if (j < 0 || j >= e.planos.length) return; const [x] = e.planos.splice(i, 1); e.planos.splice(j, 0, x); guardar('Plano movido'); },
  quitar: () => { const { e, i } = planoEn(p.id); if (e.planos.length > 1) { e.planos.splice(i, 1); sel = e.planos[Math.max(0, i - 1)].id; } else toast('La escena necesita al menos un plano'); } });

// ── Conexión: el corte entre dos escenas, en movimiento ──
function puenteLienzo(e) {
  const c = e.conecta, a = planoEn(c.de), b = planoEn(c.a);
  return el('button', { type: 'button', class: 'puente-l viva', 'data-tipo': c.tipo || 'corte', 'aria-label': 'Pausar o seguir el movimiento', onclick: ev => ev.currentTarget.classList.toggle('quieta') },
    el('span', { class: 'pa' }, a ? cuadro(a.p) : ''), el('span', { class: 'pb' }, b ? cuadro(b.p) : ''));
}

// ── El rollo: cada escena es una imagen que se abre; debajo, el pulso de la película con su cabezal ──
const rollo = new Map();
function pintarRollo() {
  let t0 = 0;
  ordenar(fijo.rollo, S.escenas.map(e => {
    let r = rollo.get(e.id); const ini = t0, seg = segundos(e), p = vivos(e)[1] || vivos(e)[0] || e.planos?.[0]; t0 += seg;
    if (!r) { r = { li: el('li'), firma: '' }; rollo.set(e.id, r); }
    const firma = JSON.stringify([e.num, e.titulo, e.enfasis, ini, seg, p?.id, p?.propia, fuente(p?.boceto), Boolean(e.listo), Boolean(e.apagado)]);
    if (firma !== r.firma) { r.firma = firma; r.li.replaceChildren(el('button', { type: 'button', class: `ro${e.apagado ? ' apagada' : ''}`, onclick: () => ver(e.id) }, p ? cuadro(p, { alt: '' }) : null, el('b', { text: e.num }), el('span', { class: 'ro-t' }, el('span', { text: `${e.titulo} ${e.enfasis}` }), el('small', { text: `${reloj(ini)} · ${seg} s${e.listo ? ' · listo ✓' : ''}` })))); }
    r.li.className = `sb-${e.tema}${e.id === abierta ? ' on' : ''}`; r.li.firstElementChild.setAttribute('aria-pressed', String(e.id === abierta));
    return r.li;
  }));
}
function pintarPulso() {
  const total = S.escenas.reduce((t, e) => t + segundos(e), 0) || 1, y = v => 60 - v * 0.52, pts = [];
  let x = 0, donde = 0;
  for (const e of S.escenas) { const w = segundos(e) / total * 1000, m = Math.min(10, w * 0.2); pts.push([x + m, y(e.energia[0])], [x + w - m, y(e.energia[1])]); if (e.id === abierta) { const ps = vivos(e), i = ps.findIndex(p => p.id === sel), hasta = sel === 'conexion' ? segundos(e) : ps.slice(0, Math.max(0, i)).reduce((s, p) => s + Number(p.seg), 0) + (Number(ps[i]?.seg) || 0) / 2; donde = x + hasta / total * 1000; } x += w; }
  let d = `M0 ${pts[0][1]}`;
  pts.forEach(([px, py], i) => { const [ax, ay] = pts[i - 1] || [0, pts[0][1]], m = (ax + px) / 2; d += `C${m} ${ay} ${m} ${py} ${px} ${py}`; });
  d += `L1000 ${pts.at(-1)[1]}`;
  if (!fijo.pulso.firstChild) {
    fijo.trazo = svg('path', { class: 'pulso-l' }); fijo.trazoYa = svg('path', { class: 'pulso-l ya', pathLength: '1' }); fijo.bola = el('i', { class: 'pulso-b' }); fijo.barras = el('div', { class: 'pulso-e' });
    fijo.pulso.append(el('div', { class: 'pulso-c' }, svg('svg', { viewBox: '0 0 1000 64', preserveAspectRatio: 'none' }, fijo.trazo, fijo.trazoYa), fijo.bola), fijo.barras);
  }
  fijo.trazo.setAttribute('d', d); fijo.trazoYa.setAttribute('d', d);
  let a = 0, b = fijo.trazo.getTotalLength(); const largo = b || 1;
  for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (fijo.trazo.getPointAtLength(m).x < donde) a = m; else b = m; }
  fijo.trazoYa.style.clipPath = `inset(-10% ${100 - donde / 10}% -10% 0)`;
  fijo.bola.style.left = `${donde / 10}%`; fijo.bola.style.top = `${fijo.trazo.getPointAtLength(Math.min(a, largo)).y / 64 * 100}%`;
  fijo.barras.replaceChildren(...S.escenas.flatMap(e => vivos(e).map(p => el('i', { class: `sb-${e.tema}${p.id === sel ? ' va' : ''}`, style: { flex: `${Number(p.seg) || 1} 1 0` } }))));
}
function ver(id, plano = null) {
  const e = escena(id); if (!e) return;
  abierta = id; parte = 'escena'; sel = plano || e.planos?.[0]?.id; memoria.set('escena', id); pintar(D);
}
// Al cambiar de escena, su color sale de la imagen que se tocó y llena la mesa.
function banar(antes) {
  const m = fijo.mesa, r = rollo.get(abierta)?.li.getBoundingClientRect(), q = m.getBoundingClientRect(), nuevo = getComputedStyle(m).backgroundColor;
  if (RM || !antes || antes === nuevo || !r) return;
  const x = Math.round(r.left + r.width / 2 - q.left), alcance = Math.ceil(Math.hypot(q.width, q.height));
  fijo.ola.style.background = nuevo; m.style.backgroundColor = antes;
  fijo.olaA?.cancel();
  const an = fijo.ola.animate([{ clipPath: `circle(0px at ${x}px 0px)` }, { clipPath: `circle(${alcance}px at ${x}px 0px)` }], { duration: 850, easing: 'cubic-bezier(.3,.7,.2,1)' }); fijo.olaA = an;
  const fin = () => { if (fijo.olaA === an) { m.style.backgroundColor = ''; fijo.ola.style.background = 'none'; } };
  an.finished.then(fin, () => {});
  for (const n of m.querySelectorAll(':scope>:not(.mesa-fondo)')) n.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 0, transform: 'translateY(18px)', offset: 0.25 }, { opacity: 1, transform: 'none' }], { duration: 760, easing: 'cubic-bezier(.16,1,.3,1)' });
}
function paso(k) {
  const e = escena(abierta), ids = [...e.planos.map(p => p.id), ...(e.conecta ? ['conexion'] : [])], i = ids.indexOf(sel) + k;
  if (i >= 0 && i < ids.length) { sel = ids[i]; pintar(D); return; }
  const j = S.escenas.indexOf(e) + (k > 0 ? 1 : -1), otra = S.escenas[j];
  if (otra) ver(otra.id, k > 0 ? null : otra.planos.at(-1)?.id);
}

// ── La escena abierta ────────────────────────────────────────────────────
function pintarEscena() {
  const e = escena(abierta), pistas = pista(S), x = pistas.get(e.id), i = S.escenas.indexOf(e), sig = S.escenas[i + 1], y = sig && pistas.get(sig.id);
  const antes = fijo.escena && fijo.escena !== e.id ? fijo.mesa.style.backgroundColor || getComputedStyle(fijo.mesa).backgroundColor : null; fijo.escena = e.id;
  fijo.mesa.className = `mesa-m sb-${e.tema} ${OSCUROS.has(e.tema) ? 'ink' : 'paper'}`; fijo.numero.textContent = e.num;
  ordenar(fijo.cabeza, [ficha(`escena:${e.id}`, { obtener: () => escena(e.id), clase: 'esc-ficha', estado: true, hilo: `escena:${e.id}`,
    campos: [{ k: 'titulo', n: 'Título' }, { k: 'enfasis', n: 'Final del título' }, { k: 'idea', n: 'La idea', tipo: 'area' }, { k: 'lugar', n: 'Lugar' }, { k: 'momento', n: 'Momento' }, { k: 'entra', n: 'La canción entra en el segundo… (vacío: sigue donde iba)' }],
    vista: v => [el('p', { class: 'esc-donde', text: [`Escena ${v.num}`, v.lugar, v.momento].filter(Boolean).join(' · ') }), el('h2', {}, `${v.titulo} `, el('em', { text: v.enfasis })), el('p', { class: 'esc-idea', text: v.idea })] })]);
  fijo.musica.replaceChildren(...[x ? botonCancion(x.c, () => pista(S).get(e.id).seg, x.c.titulo) : null,
    x && y && y.c.id !== x.c.id ? el('button', { type: 'button', class: 'tocar enlaza', onclick: () => laRadio().enlace(x.c, x.fin, y.c, y.seg) }, el('i', { 'aria-hidden': 'true' }), el('span', {}, el('b', { text: 'Oír cómo enlaza' }), el('small', { text: `con «${y.c.titulo}»` }))) : null, e.cancionNota ? el('p', { class: 'note', text: e.cancionNota }) : null].filter(Boolean));
  if (sel !== 'conexion' && planoEn(sel)?.e !== e) sel = e.planos?.[0]?.id;
  if (sel === 'conexion' && !e.conecta) sel = e.planos?.[0]?.id;
  pantalla();
  if (sel === 'conexion') ordenar(fijo.lado, [ficha(`conecta:${e.id}`, { obtener: () => escena(e.id)?.conecta, clase: 'plano', hilo: `conecta:${e.id}`, campos: [{ k: 'titulo', n: 'La conexión' }, { k: 'texto', n: 'Cómo pasa', tipo: 'area' }], firma: numero(e.conecta.de), vista: c => [el('p', { class: 'plano-n' }, el('b', { text: `${numero(c.de)} → ${numero(c.a)}` }), 'Conexión'), el('h3', { text: c.titulo }), el('p', { class: 'plano-a', text: c.texto })] })]);
  else ordenar(fijo.lado, [fichaPlano(planoEn(sel).p)]);
  const mini = (id, hijo, texto, clase = '', p = null) => el('div', { class: `tira-c1 ${clase}${id === sel ? ' on' : ''}` }, el('button', { type: 'button', class: 'tira-b', 'aria-pressed': String(id === sel), onclick: () => { sel = id; pintar(D); } }, el('span', { class: 'tira-i' }, hijo), el('span', { class: 'tira-t', text: texto })),
    p && !p.apagado ? el('button', { type: 'button', class: 'mp-ok', 'data-ok': p.id, 'aria-pressed': String(Boolean(p.listo)), 'aria-label': `${numero(p.id)} listo`, title: p.listo ? `Listo · ${p.listo.por}` : 'Marcar listo', onclick: () => alternar(planoEn(p.id).p, 'listo') }) : null);
  const foco = fijo.tira.contains(document.activeElement) && document.activeElement.dataset.ok;
  fijo.tira.replaceChildren(...e.planos.map(p => mini(p.id, cuadro(p), `${numero(p.id)} ${p.titulo}`, `${notasDe(`plano:${p.id}`).length ? 'con-notas ' : ''}${p.apagado ? 'apagado ' : p.listo ? 'hecho ' : ''}`, p)), e.conecta ? mini('conexion', el('span', { class: 'tira-c', text: '→' }), 'Cómo conecta') : '',
    el('button', { type: 'button', class: 'tira-c1 tira-b tira-mas', onclick: () => exigirQuien(() => { const p = { id: `n${nuevoId()}`, titulo: 'Plano nuevo', accion: '', camara: '', sonido: '', luz: '', truco: '', seg: 4 }; escena(e.id).planos.push(p); sel = p.id; guardar(); abrirFicha(`plano:${p.id}`); }) }, el('span', { class: 'tira-i' }, '+'), el('span', { class: 'tira-t', text: 'Agregar plano' })));
  if (foco) $(`[data-ok="${CSS.escape(foco)}"]`, fijo.tira)?.focus({ preventScroll: true });
  const on = $('.on', fijo.tira); if (on) fijo.tira.scrollTo({ left: on.offsetLeft - fijo.tira.clientWidth / 2 + on.offsetWidth / 2, behavior: RM ? 'auto' : 'smooth' });
  if (antes) banar(antes);
  const ropa = D.produccion?.vestuario?.find(v => v.escena === e.id), colores = paletaDe(D), [uno, dos] = D.proyecto?.pareja || [];
  ordenar(fijo.pie, [
    ropa ? ficha(`sb-ropa:${e.id}`, { obtener: () => D.produccion.vestuario.find(v => v.escena === e.id), hilo: `vestuario:${ropa.id}`, clase: 'esc-ropa', firma: colores.length, campos: [{ k: 'ella', n: uno }, { k: 'el', n: dos }, { k: 'detalle', n: 'Detalle', tipo: 'area' }],
      vista: v => [el('h3', { text: 'Qué se ponen' }), el('p', {}, el('b', { text: `${uno}: ` }), v.ella), el('p', {}, el('b', { text: `${dos}: ` }), v.el), el('p', { class: 'note', text: v.detalle }), el('div', { class: 'muestras' }, ...(v.colores || []).map(k => muestra(colores[k])).filter(Boolean))] }) : null,
].filter(Boolean));
}

// ── Modo proyección ──
let cine = null;
function proyectar(modo = 'pelicula', desde = null) {
  const lista = S.escenas.flatMap(e => vivos(e).map(p => ({ e, p, seg: modo === 'teaser' ? Number(p.teaser) || 0 : Number(p.seg) || 1 }))).filter(x => x.seg);
  if (!lista.length) return;
  const total = lista.reduce((t, x) => t + x.seg, 0);
  laRadio().parar();
  let i = Math.max(0, desde ? lista.findIndex(x => x.e.id === desde) : 0), t = 0, corre = !RM, ref = false, previo = 0, reloj2 = 0;
  const pantalla = el('div', { class: 'cine-p' }), titulo = el('p', { class: 'cine-t' }), accion = el('p', { class: 'cine-a' }), cancion = el('p', { class: 'cine-c' }), tiempo = el('span', { class: 'cine-h' });
  const barras = lista.map((x, k) => el('button', { type: 'button', class: 'cine-s', style: { '--s': String(x.seg) }, 'aria-label': `Ir a ${numero(x.p.id)}, ${x.p.titulo}`, onclick: () => ir(k) }, el('i')));
  const play = boton('', () => { corre = !corre; previo = performance.now(); estado(); if (corre) musica(true); else radio.pausar(); }, 'btn solid');
  const cual = boton('', () => { ref = !ref; mostrar(true); estado(); }, 'btn');
  // Música de cada escena, fundida con la siguiente. En el teaser suena solo la suya.
  const pistas = pista(S), caja2 = el('div', { class: 'cine-r' }), radio = crearRadio(caja2);
  let conMusica = true, ultimaEscena = null;
  const musica = (forzar = false) => {
    const { e, p } = lista[i], x = pistas.get(e.id);
    if (!conMusica || !corre || !x) return;
    if (!forzar && ultimaEscena && (radio.id === x.c.id)) { ultimaEscena = e.id; return; }
    const dentro = modo === 'teaser' ? 0 : vivos(e).slice(0, vivos(e).indexOf(p)).reduce((s, y) => s + Number(y.seg), 0) + t;
    radio.sonar(x.c, x.seg + dentro, forzar ? 0.8 : 3); ultimaEscena = e.id;
  };
  const sonido = boton('', () => { conMusica = !conMusica; if (conMusica) musica(true); else radio.pausar(); estado(); }, 'btn');
  const estado = () => { play.textContent = corre ? 'Pausa' : 'Seguir'; cual.textContent = ref ? 'Ver cuadros' : 'Ver referencias'; sonido.textContent = conMusica ? '♪ Con música' : '♪ Sin música'; cine.classList.toggle('pausa', !corre); };
  const mostrar = (mismo = false) => {
    const { e, p } = lista[i], antes = lista[i - 1];
    const nuevo = el('div', { class: 'cine-i', 'data-entra': !mismo && antes && antes.e !== e ? antes.e.conecta?.tipo || 'corte' : 'corte', style: { '--dur': `${lista[i].seg}s` } }, ref && p.ref ? imagen(p.ref, p.accion, { loading: 'eager' }) : cuadro(p, { loading: 'eager' }));
    pantalla.append(nuevo);
    while (pantalla.children.length > 2) pantalla.firstElementChild.remove();
    titulo.textContent = `${numero(p.id)} · ${p.titulo}`; accion.textContent = p.accion; cancion.textContent = `Escena ${e.num} · ${e.titulo} ${e.enfasis}`;
    barras.forEach((b, k) => { b.firstElementChild.style.width = k < i ? '100%' : '0'; if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    const sig = lista[i + 1]?.p; if (sig) { const u = fuente(ref && sig.ref ? sig.ref : sig.boceto); if (u) new Image().src = u; }
  };
  const ir = (k, salto = true) => { i = Math.max(0, Math.min(lista.length - 1, k)); t = 0; mostrar(); musica(salto); };
  const paso = ahora => {
    if (corre) t += Math.min(0.25, (ahora - previo) / 1000);
    previo = ahora;
    if (t >= lista[i].seg) { if (i < lista.length - 1) ir(i + 1, false); else { t = lista[i].seg; if (corre) { corre = false; radio.pausar(); estado(); } } }
    barras[i].firstElementChild.style.width = `${Math.min(100, t / lista[i].seg * 100)}%`;
    tiempo.textContent = `${reloj(lista.slice(0, i).reduce((s, x) => s + x.seg, 0) + t)} / ${reloj(total)}`;
    reloj2 = requestAnimationFrame(paso);
  };
  cine?.remove();
  cine = el('dialog', { class: `cine ${modo}`, 'aria-label': modo === 'teaser' ? 'Teaser en proyección' : 'Película en proyección' },
    el('div', { class: 'cine-arriba' }, cancion, el('span', { class: 'cine-nota', text: 'Los cuadros pasan a su duración real.' }), boton('Cerrar', () => cine.close(), 'btn')),
    pantalla, caja2, el('div', { class: 'cine-abajo' }, el('div', { class: 'cine-barras' }, ...barras),
      el('div', { class: 'cine-fila' }, el('div', { class: 'cine-txt' }, titulo, accion), el('div', { class: 'cine-bot' }, tiempo, boton('←', () => ir(i - 1), 'btn'), play, boton('→', () => ir(i + 1), 'btn'), sonido, cual))));
  const [atras, , adelante] = $$('.cine-bot button', cine); atras.setAttribute('aria-label', 'Plano anterior'); adelante.setAttribute('aria-label', 'Plano siguiente');
  cine.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); ir(i + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); ir(i - 1); } if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); play.click(); } });
  const este = cine;
  este.addEventListener('close', () => { cancelAnimationFrame(reloj2); radio.destruir(); este.remove(); document.documentElement.classList.remove('en-cine'); });
  document.body.append(cine);
  document.documentElement.classList.add('en-cine');
  cine.showModal(); play.focus();
  estado(); mostrar(); musica(true); previo = performance.now(); reloj2 = requestAnimationFrame(paso);
}

// ── Página ──
const PARTES = [['escena', 'Película'], ['teaser', 'Teaser']];
function armar() {
  const k = c => el('div', { class: c });
  fijo = { barra: k('sb-cab'), rollo: el('ol', { class: 'rollo', 'aria-label': 'Escenas' }), pulso: k('pulso'), numero: el('span', { class: 'mesa-n' }), ola: k('mesa-ola'), cabeza: k('esc-cab'), musica: k('esc-mus'), pantalla: k('pantalla'), tira: k('tira'), lado: k('lado'), pie: k('esc-pie'), general: k('sb-general'), aviso: k('aviso-c'), teaser: k('teaser'), teaserT: el('p', { class: 'big' }), piezas: k('rejilla'), estilo: k(''), decidir: k('lista-e'),
    archivo: el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: e => { reemplazar(e.target.files[0]); e.target.value = ''; } }) };
  const h = hiloDe('storyboard', { boton: 'Comentar todo el storyboard' }); fijo.hilo = h; fijo.general.append(h.boton, h.lista, h.editor);
  fijo.pulso.setAttribute('aria-hidden', 'true');
  fijo.mesa = el('div', { class: 'mesa-m' }, el('div', { class: 'mesa-fondo', 'aria-hidden': 'true' }, fijo.ola, el('i', { class: 'mancha a' }), el('i', { class: 'mancha b' }), fijo.numero), el('div', { class: 'mesa-t' }, fijo.cabeza, fijo.musica),
    el('div', { class: 'mesa-c' }, el('div', { class: 'mesa-p' }, el('button', { type: 'button', class: 'flecha', 'aria-label': 'Cuadro anterior', text: '←', onclick: () => paso(-1) }), fijo.pantalla, el('button', { type: 'button', class: 'flecha der', 'aria-label': 'Cuadro siguiente', text: '→', onclick: () => paso(1) })), fijo.lado),
    fijo.tira, el('details', { class: 'esc-mas' }, el('summary', { text: 'Qué se ponen en esta escena' }), fijo.pie));
  fijo.hojas = { escena: el('section', { class: 'hoja-sb', 'aria-label': 'Escena por escena' }, fijo.rollo, fijo.pulso, fijo.mesa, fijo.aviso, fijo.general, fijo.archivo),
    teaser: el('section', { class: 'act paper', 'aria-label': 'Teaser' }, fijo.teaserT, boton('▶ Ver el teaser con música', () => proyectar('teaser'), 'btn solid'), fijo.teaser) };
  caja.append(fijo.barra, ...Object.values(fijo.hojas));
  document.addEventListener('keydown', e => { if (parte !== 'escena' || $('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea,select,summary,[contenteditable]')) return; if (e.key === 'ArrowRight') { e.preventDefault(); paso(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); paso(-1); } });
}
function pintar(d) {
  D = d; S = d?.storyboard;
  if (!S?.escenas) { if (d) caja.replaceChildren(el('p', { class: 'act big', text: 'El storyboard todavía no tiene datos.' })); return; }
  if (!fijo) armar();
  if (!escena(abierta)) { abierta = escena(memoria.get('escena'))?.id || S.escenas[0].id; }
  const todos = S.escenas.flatMap(vivos), tea = todos.filter(p => p.teaser), total = S.escenas.reduce((t, e) => t + segundos(e), 0);
  fijo.barra.replaceChildren(el('div', { class: 'pills', role: 'group', 'aria-label': 'Partes del storyboard' }, ...PARTES.map(([v, t]) => el('button', { type: 'button', class: v === parte ? 'on' : null, 'aria-pressed': String(v === parte), text: t, onclick: () => { parte = v; pintar(D); } }))),
    boton(`▶ Ver la película con música · ${reloj(total)}`, () => proyectar('pelicula', parte === 'escena' && abierta !== S.escenas[0].id ? abierta : null), 'btn solid'));
  for (const [v, n] of Object.entries(fijo.hojas)) n.hidden = v !== parte;
  pintarRollo();
  fijo.aviso.replaceChildren(avisoPreguntas(d, 'storyboard') || '');
  if (fijo.rollo.scrollWidth > fijo.rollo.clientWidth + 4) { const i = S.escenas.findIndex(e => e.id === abierta); fijo.rollo.scrollTo({ left: i * 120 - 4, behavior: RM ? 'auto' : 'smooth' }); }
  pintarEscena(); pintarPulso();
  fijo.hilo.refrescar();
  fijo.teaserT.textContent = `${tea.reduce((t, p) => t + Number(p.teaser), 0)} segundos en vertical. Solo revela la fecha.`;
  fijo.teaser.replaceChildren(...tea.map(p => el('figure', {}, el('div', {}, cuadro(p)), el('figcaption', {}, el('b', { text: `${p.teaser} s` }), ` ${p.titulo}`))));
}
alIr(clave => { const [t, id] = clave.split(':'); if (t === 'escena') ver(id); else if (t === 'plano') { const x = planoEn(id); if (x) ver(x.e.id, id); } else if (t === 'conecta') { ver(id); sel = 'conexion'; pintar(D); } });
iniciar(pintar);
