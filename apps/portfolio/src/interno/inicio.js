// Inicio: la portada de siempre (nombres y abanico de fotos), lo que se necesita ahora, el camino del proyecto y las
// fechas. Desde Referentes en adelante el espacio cambia de diseño; aquí las filas ya lo anuncian con sus colores.
import { fuente, $, $$, el, RM, dias, hoyISO, fechaLarga, cuandoCorto, general, pctDe, contar, dividir, iniciar } from './nucleo.js';
import { abrir, faltan, alIr } from './charla.js';
import { novedades } from './novedades.js';

// El último marco va por encima de su vecino: ahí va la foto de la pedida, que no debe quedar tapada.
const FAN = [{ i: -2, a: 2, z: 8 }, { i: -1, a: 0.6, z: 9 }, { i: 0, a: 0, z: 11 }, { i: 1, a: 0.6, z: 9 }, { i: 2, a: 2, z: 10 }];
const fan = $('[data-fan]');
const h1 = $('#h1');

// Abanico: cinco marcos «35 MM / FRAME 0N». Las fotos llegan con los datos (nunca del repositorio).
function pintarAbanico(fotos = []) {
  fan.replaceChildren(...FAN.map((p, n) => {
    const foto = fotos[n];
    const ph = el('div', { class: 'ph' });
    if (foto?.src) ph.append(el('img', { src: fuente(foto.src), alt: foto.alt || '', loading: n === 2 ? 'eager' : 'lazy', decoding: 'async', style: { 'object-position': foto.pos || '50% 50%' } }));
    else ph.append(el('span', { text: 'una foto' }), el('br'), el('span', { text: 'de ustedes' }));
    return el('figure', { class: 'frame', 'data-n': String(n + 1), style: { '--i': String(p.i), '--a': String(p.a), 'z-index': String(p.z) } }, ph);
  }));
}

function repartir() {
  if (RM) { fan.classList.add('dealt', 'open', 'ready'); h1.classList.add('in'); return; }
  setTimeout(() => h1.classList.add('in'), 250);
  setTimeout(() => fan.classList.add('dealt'), 550);
  setTimeout(() => fan.classList.add('open'), 1500);
  setTimeout(() => fan.classList.add('ready'), 3000);
  // El brillo sigue al cursor y el abanico se abre un poco al bajar.
  const hero = $('#inicio');
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    hero.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
    hero.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
    fan.style.setProperty('--mx', ((x - 0.5) * 2).toFixed(3));
  });
  hero.addEventListener('pointerleave', () => fan.style.setProperty('--mx', '0'));
  let pendiente = false;
  addEventListener('scroll', () => {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => { pendiente = false; fan.style.setProperty('--spx', (1 + Math.min(scrollY / innerHeight, 1) * 0.4).toFixed(3)); });
  }, { passive: true });
}

const marca = hecho => [el('span', { class: 'check', 'aria-hidden': 'true' }), el('span', { class: 'visually-hidden', text: hecho ? 'Hecho: ' : 'Pendiente: ' })];
const origenes = { dijeron: 'Lo que dijeron', lectura: 'Nuestra lectura' };
const origen = valor => origenes[valor] ? el('span', { class: 'origin', 'data-origen': valor, text: origenes[valor] }) : null;
const itemLista = item => el('li', { class: item.hecho ? 'is-done' : 'is-open' }, ...marca(item.hecho), el('span', { class: 'item-text' }, item.texto, item.origen ? ' ' : null, origen(item.origen)));

let primeraVez = true;
const horaDe = d => { const v = (d.preguntas?.lista || []).find(q => q.tipo === 'hora' && q.dato === 'ceremonia')?.resp?.valor, m = /^(\d\d):(\d\d)$/.exec(v || ''); return m ? `${Number(m[1]) % 12 || 12}:${m[2]} ${Number(m[1]) < 12 ? 'a. m.' : 'p. m.'}` : null; };
alIr(clave => { if (clave.startsWith('pregunta:')) abrir('responder', clave.slice(9)); });
// Una línea discreta bajo los nombres: días, horas y minutos en vivo, siempre en hora de Colombia. Cuenta hasta la hora
// de la ceremonia si ya la respondieron; si no, hasta que empiece ese día.
let meta = null, reloj = 0;
function pintarFaltan() {
  const linea = $('[data-faltan]'); clearTimeout(reloj);
  if (!meta) { linea.replaceChildren(); return; }
  const min = Math.ceil((meta.hora - Date.now()) / 60000), dia = Math.floor((Date.now() - meta.dia) / 864e5);
  if (min > 0) {
    const partes = [[Math.floor(min / 1440), 'día'], [Math.floor(min / 60) % 24, 'hora'], [min % 60, 'minuto']], desde = partes.findIndex(([n]) => n), ver = partes.slice(desde);
    linea.replaceChildren(ver[0][0] === 1 ? 'Falta ' : 'Faltan ', ...ver.flatMap(([n, t], k) => [k ? (k === ver.length - 1 ? ' y ' : ', ') : '', el('b', { text: String(n) }), ` ${t}${n === 1 ? '' : 's'}`]));
  } else linea.textContent = dia < 1 ? 'Hoy es el gran día' : `Casados hace ${dia} ${dia === 1 ? 'día' : 'días'}`;
  reloj = setTimeout(pintarFaltan, 60000 - (Date.now() % 60000) + 50);
}
function ponerMeta(d) {
  const f = d.proyecto?.boda?.fecha, h = (d.preguntas?.lista || []).find(q => q.tipo === 'hora' && q.dato === 'ceremonia')?.resp?.valor;
  meta = /^\d{4}-\d\d-\d\d$/.test(f || '') ? { dia: Date.parse(`${f}T00:00:00-05:00`), hora: Date.parse(`${f}T${/^([01]\d|2[0-3]):[0-5]\d$/.test(h || '') ? h : '00:00'}:00-05:00`) } : null;
  pintarFaltan();
}
function pintarPortada(doc) {
  const p = doc.proyecto || {};
  if (p.lema) $('[data-campo="lema"]').textContent = p.lema;
  const [uno, dos] = p.pareja || [];
  if (uno && dos && primeraVez) {
    h1.replaceChildren(`${uno} `, el('em', { text: '&' }), ` ${dos}`);
    dividir(h1);
    h1.querySelectorAll('.w').forEach((w, i) => w.style.setProperty('--d', String(i * 2 + 2)));
  }
  const boda = p.boda || {};
  ponerMeta(doc);
  const hechos = {
    fecha: boda.fecha ? [fechaLarga(boda.fecha), boda.estado && boda.estado !== 'Confirmada' ? el('small', { text: boda.estado.toLowerCase() }) : null] : null,
    lugar: boda.lugar ? [boda.lugar] : null,
    ceremonia: (r => r ? [r] : null)(horaDe(doc) || boda.ceremonia),
    invitados: boda.invitados ? [`~${boda.invitados} personas`] : null
  };
  for (const dd of $$('[data-f]')) {
    const valor = hechos[dd.dataset.f];
    dd.classList.toggle('empty', !valor);
    dd.replaceChildren(...(valor || ['Por conversar']).filter(Boolean));
  }
  if (primeraVez) pintarAbanico(doc.hero?.fotos);
}

// Miniatura de cada parada del mapa, con lo que ya hay adentro.
function vista(slug, d) {
  const foto = src => src && fuente(src) ? el('img', { src: fuente(src), alt: '', loading: 'lazy', decoding: 'async' }) : null;
  const pal = d.color?.paletas?.find(p => p.id === d.color.elegida?.id) || d.color?.paletas?.[0];
  if (slug === 'color') return (pal?.colores || []).map(c => el('i', { style: { background: /^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : 'transparent' } }));
  if (slug === 'brief') return [foto(d.hero?.fotos?.[1]?.src)];
  if (slug === 'referentes') return (d.referentes?.piezas || []).filter(p => p.prio && p.src).slice(0, 3).map(p => foto(p.src));
  if (slug === 'concepto') return [el('span', { class: 'vista-frase', text: d.concepto?.frase || '' })];
  const planos = (d.storyboard?.escenas || []).flatMap(e => e.planos || []);
  if (slug === 'storyboard') return [foto((planos.find(p => p.id === d.storyboard?.portada) || planos[0])?.boceto)];
  if (slug === 'ilustracion') return [foto((d.referentes?.piezas || []).find(p => p.hoja === 'ilustracion' && p.src)?.src)];
  if (slug === 'produccion') return [foto(planos.find(p => p.id === d.produccion?.portada)?.boceto)];
  return [];
}
function pintarDebajo(doc) {
  const g = $('[data-general]'), pct = general();
  g.hidden = false; g.replaceChildren(el('b', { text: `${pct} %` }), ' del proceso');
  const fechas = (doc.fechas || []).filter(f => f.fecha), hoy = hoyISO(), boda = doc.proyecto?.boda;
  const siguiente = fechas.filter(f => !f.boda && f.fecha > hoy).sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
  // Lo que se necesita ahora: la próxima pregunta, y lo último que pasó.
  const qs = faltan(doc), todas = (doc.preguntas?.lista || []).filter(q => !q.apagado).length, nov = novedades(doc).slice(0, 3);
  $('[data-lista="ahora"]').replaceChildren(
    el('article', { class: 'ah ah-p' }, el('p', { class: 'ah-t' }, el('b', { text: String(qs.length) }), qs.length === 1 ? ' pregunta abierta' : ' preguntas abiertas', el('span', { class: 'pan-barra' }, el('i', { style: { width: `${todas ? (todas - qs.length) / todas * 100 : 0}%` } }))),
      qs[0] ? el('h3', { text: qs[0].titulo }) : el('h3', { text: 'Todo respondido. Gracias.' }), el('button', { type: 'button', class: 'btn solid', text: qs[0] ? 'Responder' : 'Ver las respuestas', onclick: () => abrir('responder', qs[0]?.id) })),
    el('article', { class: 'ah' }, el('p', { class: 'ah-t', text: 'Lo último' }), nov.length ? el('ul', {}, ...nov.map(n => el('li', {}, el('b', { text: n.por }), ` ${n.que} `, el('em', { text: n.titulo }), el('small', { text: cuandoCorto(n.cuando) })))) : el('p', { text: 'Aquí se ve lo que cada uno responda, cambie o comente.' }), el('button', { type: 'button', class: 'btn', text: 'Ver novedades', onclick: () => abrir('novedades') })));
  for (const c of $$('[data-vista]')) c.replaceChildren(...vista(c.dataset.vista, doc).filter(Boolean));
  for (const c of $$('[data-parada]')) { const p = pctDe(c.dataset.parada); c.textContent = p >= 100 ? '✓ Listo' : p ? `${p} %` : 'Para revisar'; }
  for (const f of $$('[data-fecha-seccion]')) { const p = doc.secciones?.[f.dataset.fechaSeccion] || {}; f.textContent = p.fecha || 'Fecha por definir'; }
  const contadores = [];
  if (siguiente) contadores.push([siguiente.corto || siguiente.que, dias(siguiente.fecha), siguiente.cuando || fechaLarga(siguiente.fecha)]);
  if (boda?.fecha && dias(boda.fecha) >= 0) contadores.push(['La boda', dias(boda.fecha), fechaLarga(boda.fecha)]);
  const lista = $('[data-lista="contadores"]');
  lista.replaceChildren(...contadores.map(([que, n, cuando]) => el('div', {}, el('dt', { text: que }), el('dd', {}, el('b', { 'data-cuenta': String(n), text: String(n) }, el('em', { text: '.' })), el('span', { text: `${n === 1 ? 'día' : 'días'} · ${cuando}` })))));
  if (primeraVez) for (const b of $$('[data-cuenta]', lista)) contar(b.firstChild, Number(b.dataset.cuenta));
  $('[data-lista="fechas"]').replaceChildren(...fechas.map(f => el('li', { class: [f.fecha < hoy && 'is-past', f.fecha === hoy && 'is-today', f === siguiente && 'is-next', f.boda && 'is-key'].filter(Boolean).join(' ') || null },
    el('span', { class: 'when', text: f.cuando || fechaLarga(f.fecha) }), el('span', { class: 'what' }, f.que, f === siguiente ? el('span', { class: 'pill', text: 'Siguiente' }) : null), f.nota ? el('span', { class: 'tl-note', text: f.nota }) : null)));
  $('[data-lista="estado"]').replaceChildren(...(doc.estado || []).map(itemLista));
  $('[data-lista="proximos"]').replaceChildren(...(doc.proximos || []).map(grupo =>
    el('div', { class: 'group' }, el('h3', { text: grupo.grupo }), el('ul', { class: 'checklist' }, ...(grupo.items || []).map(itemLista)))));
}

document.addEventListener('visibilitychange', () => { if (!document.hidden) pintarFaltan(); });
await iniciar(doc => {
  if (doc) { pintarPortada(doc); pintarDebajo(doc); }
  else pintarAbanico();
  if (primeraVez) repartir();
  primeraVez = false;
});
