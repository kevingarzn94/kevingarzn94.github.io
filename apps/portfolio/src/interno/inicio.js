// Inicio del espacio de proyecto: la portada del cuestionario (nombres, abanico de polaroids, datos),
// los avances con su porcentaje, la cuenta regresiva, el calendario y lo que sigue.
import { fuente, $, $$, el, RM, dias, hoyISO, fechaLarga, general, contar, dividir, iniciar } from './nucleo.js';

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
function pintarPortada(doc) {
  const p = doc.proyecto || {};
  const [uno, dos] = p.pareja || [];
  if (uno && dos && primeraVez) {
    h1.replaceChildren(`${uno} `, el('em', { text: '&' }), ` ${dos}`);
    dividir(h1);
    h1.querySelectorAll('.w').forEach((w, i) => w.style.setProperty('--d', String(i * 2 + 2)));
  }
  if (p.lema) $('[data-campo="lema"]').textContent = p.lema;
  const boda = p.boda || {};
  const hechos = {
    fecha: boda.fecha ? [fechaLarga(boda.fecha), boda.estado && boda.estado !== 'Confirmada' ? el('small', { text: boda.estado.toLowerCase() }) : null] : null,
    lugar: boda.lugar ? [boda.lugar] : null,
    ceremonia: boda.ceremonia ? [boda.ceremonia] : null,
    invitados: boda.invitados ? [`~${boda.invitados} personas`] : null
  };
  for (const dd of $$('[data-f]')) {
    const valor = hechos[dd.dataset.f];
    dd.classList.toggle('empty', !valor);
    dd.replaceChildren(...(valor || ['Por conversar']).filter(Boolean));
  }
  if (primeraVez) pintarAbanico(doc.hero?.fotos);
}

function pintarDebajo(doc) {
  const pct = general();
  const caja = $('[data-general]');
  caja.hidden = false;
  const numero = $('[data-general-pct]');
  if (primeraVez) contar(numero, pct); else numero.textContent = String(pct);

  // Cuenta regresiva: el siguiente hito todavía por venir (no el de hoy) y la boda.
  const fechas = (doc.fechas || []).filter(f => f.fecha);
  const hoy = hoyISO();
  const siguiente = fechas.filter(f => !f.boda && f.fecha > hoy).sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
  const boda = doc.proyecto?.boda;
  const contadores = [];
  if (siguiente) contadores.push([`Siguiente hito · ${siguiente.corto || siguiente.que}`, dias(siguiente.fecha), siguiente.cuando || fechaLarga(siguiente.fecha)]);
  if (boda?.fecha && dias(boda.fecha) >= 0) contadores.push(['La boda', dias(boda.fecha), fechaLarga(boda.fecha)]);
  const lista = $('[data-lista="contadores"]');
  lista.replaceChildren(...contadores.map(([que, n, cuando]) => el('div', {},
    el('dt', { text: que }),
    el('dd', {}, el('b', { 'data-cuenta': String(n), text: String(n) }, el('em', { text: '.' })), el('span', { text: `${n === 1 ? 'día' : 'días'} · ${cuando}` })))));
  if (primeraVez) for (const b of $$('[data-cuenta]', lista)) contar(b.firstChild, Number(b.dataset.cuenta));

  $('[data-lista="fechas"]').replaceChildren(...(doc.fechas || []).map(f => {
    const esHoy = f.fecha === hoy, esSiguiente = siguiente && f === siguiente;
    const clases = [f.fecha && f.fecha < hoy && 'is-past', esHoy && 'is-today', esSiguiente && 'is-next', f.boda && 'is-key'].filter(Boolean).join(' ');
    return el('li', { class: clases || null },
      el('span', { class: 'when', text: f.cuando || fechaLarga(f.fecha) }),
      el('span', { class: 'what' }, f.que, esHoy ? el('span', { class: 'pill today', text: 'Hoy' }) : esSiguiente ? el('span', { class: 'pill', text: 'Siguiente' }) : null),
      f.nota ? el('span', { class: 'tl-note', text: f.nota }) : null);
  }));

  // Lo que viene: la fecha estimada de cada paso llega con los datos del proyecto.
  for (const f of $$('[data-fecha-seccion]')) { const p = doc.secciones?.[f.dataset.fechaSeccion] || {}; f.textContent = p.fecha || 'Fecha por definir'; f.dataset.propuesta = p.fecha && !p.fechaConfirmada ? 'propuesta' : ''; }

  $('[data-lista="estado"]').replaceChildren(...(doc.estado || []).map(itemLista));
  $('[data-lista="proximos"]').replaceChildren(...(doc.proximos || []).map(grupo =>
    el('div', { class: 'group' }, el('h3', { text: grupo.grupo }), el('ul', { class: 'checklist' }, ...(grupo.items || []).map(itemLista)))));
}

await iniciar(doc => {
  if (doc) { pintarPortada(doc); pintarDebajo(doc); }
  else pintarAbanico();
  if (primeraVez) repartir();
  primeraVez = false;
});
