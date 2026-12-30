// Referentes: un tablero de corcho por tema. Cada pieza se arrastra, se agranda, se prioriza, se comenta y se puede
// subir, pegar o soltar una nueva. La posición (x, y, w en % del ancho del tablero) viaja con cada pieza, así dos
// personas pueden mover cosas distintas a la vez. «Los elegidos» reúne las priorizadas: su orden es la prioridad.
import { $, $$, el, RM, fuente, guardar, quien, exigirQuien, iniciar, toast, ruta, modo, ahora } from './nucleo.js';
import { alIr } from './charla.js';
import { ficha, nuevoId, hiloDe, boton } from './fichas.js';
import { comprimir, guardarImagen, borrarImagen, urlDe, enlaceSeguro, etiquetaEnlace, origenDe } from './notas.js';

const caja = $('[data-referentes]');
let D = null, R = null, hoja = null, fijo = null;
const llave = `interno.hoja.${ruta}.referentes`;
const pieza = id => R.piezas.find(p => p.id === id);
const chico = matchMedia('(max-width:760px)');
const num = (v, d) => Number.isFinite(Number(v)) ? Number(v) : d;
// Dónde está cada pieza en la hoja abierta: las elegidas tienen además su lugar en «Los elegidos».
const lugar = p => (hoja === 'elegidos' ? p.e : p) || { x: p.x, y: p.y, w: p.w };
const alto = (p, w) => (p.t === 'nota' ? w * 0.8 : w / Math.max(0.3, num(p.ar, 1))) + (p.t === 'nota' ? 0 : 2.6);
const CAJON = 'cajon', vivas = () => R.piezas.filter(p => !p.apagado);
const deLaHoja = () => hoja === CAJON ? R.piezas.filter(p => p.apagado) : vivas().filter(p => hoja === 'elegidos' ? p.prio : p.hoja === hoja);
const lectura = ps => [...ps].sort((a, b) => { const A = lugar(a), B = lugar(b); return Math.round(A.y / 9) - Math.round(B.y / 9) || A.x - B.x; });

// ── Qué es cada cosa que se pega ─────────────────────────────────────────
function leerLink(texto) {
  const u = enlaceSeguro(texto.trim());
  if (!u) return null;
  const h = u.hostname.replace(/^(www|m)\./, '');
  const yt = h === 'youtu.be' ? u.pathname.slice(1, 12) : /youtube(-nocookie)?\.com$/.test(h) ? u.searchParams.get('v') || u.pathname.match(/\/(?:shorts|embed)\/([\w-]{11})/)?.[1] : null;
  const tt = h.endsWith('tiktok.com') ? u.pathname.match(/\/video\/(\d+)/)?.[1] : null;
  return { url: u.href, ...(yt && /^[\w-]{11}$/.test(yt) ? { yt } : {}), ...(tt ? { tt } : {}), titulo: yt ? 'Video de YouTube' : h.endsWith('tiktok.com') ? 'Video de TikTok' : etiquetaEnlace(u) };
}
const libre = () => { const ps = deLaHoja(), fondo = Math.max(0, ...ps.map(p => lugar(p).y + alto(p, lugar(p).w))); return { x: 4 + Math.random() * 60, y: ps.length ? fondo - 6 : 3 }; };
function sumar(datos) {
  const l = libre(), destino = hoja === 'elegidos' ? 'nuevos' : hoja, w = datos.t === 'nota' ? 16 : 20;
  if (!R.hojas.some(h => h.id === destino)) R.hojas.push({ id: destino, titulo: 'Recién llegados', idea: 'Lo último que subimos, por acomodar.' });
  const p = { id: `n${nuevoId()}`, hoja: destino, ...l, w, r: Math.round((Math.random() * 6 - 3) * 10) / 10, ar: 1, sujeta: ['pin', 'clip', 'cinta'][Math.floor(Math.random() * 3)], titulo: '', nota: '', de: origenDe(quien()) === 'dijeron' ? 'ellos' : 'nosotros', por: quien().nombre, creada: ahora(), ...datos };
  if (hoja === 'elegidos') { p.prio = true; p.e = { ...l, w }; }
  R.piezas.push(p);
  return p;
}
const subir = archivos => exigirQuien(async () => {
  const fotos = [...archivos].filter(f => f.type.startsWith('image/') || f.type === '');
  if (!fotos.length) { toast('Aquí van imágenes. Para un video, peguen su link'); return; }
  let ultima = null;
  for (const f of fotos) {
    try { const { blob, ancho, alto: a } = await comprimir(f); const id = nuevoId(); await guardarImagen(id, blob); ultima = sumar({ t: 'imagen', img: id, ar: Math.round(ancho / a * 1000) / 1000 }); }
    catch { toast('No se pudo abrir esa imagen. Prueben con JPEG, PNG o WebP'); }
  }
  if (ultima) { guardar(fotos.length > 1 ? 'Referentes colgados' : 'Referente colgado'); mostrarPieza(ultima.id); }
});
const pegar = texto => { const l = leerLink(texto); if (!l) return false; exigirQuien(() => { const p = sumar({ t: l.yt || l.tt ? 'video' : 'link', ar: l.tt ? 0.7 : 1.6, ...l }); guardar('Link colgado'); mostrarPieza(p.id); }); return true; };
const mostrarPieza = id => setTimeout(() => { const n = fijo.nodos.get(id); n?.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }); n?.classList.add('recien'); setTimeout(() => n?.classList.remove('recien'), 1600); }, 80);

// ── La pieza en el tablero ───────────────────────────────────────────────
function imagen(p, grande = false) {
  const img = el('img', { alt: p.titulo || 'Referente', loading: grande ? 'eager' : 'lazy', decoding: 'async', draggable: 'false' });
  if (p.img) urlDe(p.img).then(u => { if (u) img.src = u; else img.replaceWith(el('span', { class: 'sin-img', text: modo === 'local' ? 'Imagen guardada en otro navegador' : 'Imagen sin conexión' })); });
  else { const u = fuente(grande && p.mov ? p.mov : p.src); if (!u) return el('span', { class: 'sin-img', text: 'Imagen en camino' }); img.src = u; if (p.mov && !grande && !RM) { const m = fuente(p.mov); img.addEventListener('pointerenter', () => { img.src = m; }); img.addEventListener('pointerleave', () => { img.src = u; }); } }
  return img;
}
function pintarPieza(p) {
  let n = fijo.nodos.get(p.id);
  const firma = JSON.stringify([p.t, p.src, p.img, p.titulo, p.nota, p.prio, p.de, p.sujeta, fuente(p.src)]);
  if (!n) {
    n = el('button', { type: 'button', class: 'pz', 'data-id': p.id });
    n.addEventListener('pointerdown', tomar);
    n.addEventListener('keydown', teclas);
    n.addEventListener('click', e => { if (n._movida) { n._movida = false; e.preventDefault(); return; } abrir(p.id); });
    fijo.nodos.set(p.id, n);
  }
  if (n._firma !== firma) {
    n._firma = firma;
    n.className = `pz pz-${p.t} s-${p.sujeta || 'pin'}${p.de === 'ellos' ? ' de-ellos' : ''}`;
    n.replaceChildren(...[el('span', { class: 'pz-s', 'aria-hidden': 'true' }),
      p.t === 'nota' ? el('span', { class: 'pz-n', text: p.nota || p.titulo }) : p.src || p.img ? el('span', { class: 'pz-i', style: { 'aspect-ratio': String(num(p.ar, 1)) } }, imagen(p), p.t === 'video' ? el('span', { class: 'pz-v', 'aria-hidden': 'true' }) : null) : el('span', { class: 'pz-i pz-l', style: { 'aspect-ratio': String(num(p.ar, 1.6)) } }, el('b', { text: p.t === 'video' ? '▶' : '↗' })),
      p.t === 'nota' ? null : el('span', { class: 'pz-t', text: p.titulo || '' }), el('span', { class: 'pz-p' }), el('span', { class: 'pz-g', 'aria-hidden': 'true' })].filter(Boolean));
  }
  const l = lugar(p);
  if (!n._tomada) { n.style.setProperty('--x', num(l.x, 2)); n.style.setProperty('--y', num(l.y, 2)); n.style.setProperty('--w', num(l.w, 18)); }
  n.style.setProperty('--r', `${num(p.r, 0)}deg`);
  n.style.zIndex = String(num(p.z, 1));
  return n;
}
// ── Mover, agrandar ──────────────────────────────────────────────────────
const unidad = () => fijo.tablero.clientWidth / 100;
const arriba = () => Math.min(900, Math.max(1, ...R.piezas.map(p => num(p.z, 1))) + 1);
function fijarLugar(id, nuevo) {
  const p = pieza(id); if (!p) return;
  const l = { ...lugar(p), ...nuevo }, red = v => Math.round(v * 100) / 100;
  const v = { x: red(Math.max(-3, Math.min(100 - l.w * 0.5, l.x))), y: red(Math.max(0, l.y)), w: red(Math.max(7, Math.min(60, l.w))) };
  fijo.antes = R.piezas.filter(x => x.id === id).map(x => ({ id: x.id, x: x.x, y: x.y, w: x.w, e: x.e, r: x.r }));
  if (hoja === 'elegidos') p.e = v; else Object.assign(p, v);
  p.z = arriba();
  guardar();
}
function tomar(e) {
  if (e.button || chico.matches) return;
  const n = e.currentTarget, id = n.dataset.id, p = pieza(id), l = { ...lugar(p) }, agranda = e.target.classList.contains('pz-g'), u = unidad(), x0 = e.clientX, y0 = e.clientY + scrollY;
  let nuevo = null, ultimoY = e.clientY, giro = 0;
  const mover = ev => {
    ultimoY = ev.clientY;
    const dx = (ev.clientX - x0) / u, dy = (ev.clientY + scrollY - y0) / u;
    if (!nuevo && Math.hypot(dx * u, dy * u) < 5) return;
    if (!nuevo) { n._tomada = true; n.setPointerCapture(ev.pointerId); n.classList.add('tomada'); n.style.zIndex = '999'; }
    nuevo = agranda ? { w: Math.max(7, Math.min(60, l.w + dx)) } : { x: l.x + dx, y: Math.max(0, l.y + dy) };
    if (agranda) n.style.setProperty('--w', nuevo.w); else { n.style.setProperty('--x', nuevo.x); n.style.setProperty('--y', nuevo.y); }
    const sobre = agranda ? null : document.elementsFromPoint(ev.clientX, ev.clientY).find(x => x.matches?.('.sep[data-hoja]'));
    for (const s of $$('.sep', fijo.separadores)) s.classList.toggle('suelta', s === sobre);
    n._sobre = sobre?.dataset.hoja || null;
    cancelAnimationFrame(giro); giro = requestAnimationFrame(orilla);
  };
  // Cerca del borde de la pantalla, la página se desplaza sola.
  const orilla = () => { const v = ultimoY < 130 ? -9 : ultimoY > innerHeight - 70 ? 9 : 0; if (v && n._tomada) { scrollBy(0, v); giro = requestAnimationFrame(orilla); } };
  const soltar = () => {
    removeEventListener('pointermove', mover); removeEventListener('pointerup', soltar); removeEventListener('pointercancel', soltar); cancelAnimationFrame(giro);
    n.classList.remove('tomada'); n._tomada = false; for (const s of $$('.sep', fijo.separadores)) s.classList.remove('suelta');
    if (!nuevo) return;
    n._movida = true; setTimeout(() => { n._movida = false; }, 60);
    const destino = n._sobre; n._sobre = null;
    if (!quien()) pintarPieza(p);
    exigirQuien(() => { if (destino && destino !== hoja) llevar(id, destino); else fijarLugar(id, nuevo); });
  };
  addEventListener('pointermove', mover); addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
}
function teclas(e) {
  const p = pieza(e.currentTarget.dataset.id), l = lugar(p), k = e.shiftKey ? 6 : 1.5;
  const m = { ArrowLeft: { x: l.x - k }, ArrowRight: { x: l.x + k }, ArrowUp: { y: l.y - k }, ArrowDown: { y: l.y + k }, '+': { w: l.w * 1.12 }, '-': { w: l.w / 1.12 } }[e.key];
  if (!m) return;
  e.preventDefault();
  exigirQuien(() => fijarLugar(p.id, m));
}
function priorizar(id) {
  const p = pieza(id), si = !p.prio;
  p.prio = si;
  if (si && !p.e) { const antes = hoja; hoja = 'elegidos'; const otros = deLaHoja().filter(x => x !== p); p.e = { x: 5 + Math.random() * 60, y: Math.max(0, ...otros.map(x => lugar(x).y + alto(x, lugar(x).w))) + 1, w: 18 }; hoja = antes; }
  guardar(si ? 'Va a «Los elegidos» ★' : 'Ya no está entre los elegidos');
}
function llevar(id, destino) {
  if (destino === 'elegidos') { if (!pieza(id).prio) priorizar(id); return; }
  const p = pieza(id), antes = hoja; hoja = destino;
  const l = libre(); hoja = antes;
  Object.assign(p, { hoja: destino, ...l, z: arriba() });
  guardar(`Pasó a «${R.hojas.find(h => h.id === destino)?.titulo}»`);
}
// Acomoda la hoja en filas parejas, en el orden en que se lee ahora.
function acomodar() {
  exigirQuien(() => {
    const ps = lectura(deLaHoja());
    fijo.antes = ps.map(x => ({ id: x.id, x: x.x, y: x.y, w: x.w, e: x.e, r: x.r }));
    let y = 2, fila = [];
    const ar = p => p.t === 'nota' ? 1.25 : Math.max(0.4, num(p.ar, 1));
    const cerrar = ultima => { const s = fila.reduce((t, p) => t + ar(p), 0), h = Math.min(ultima ? 24 : 99, (96 - 2 * (fila.length - 1)) / s); let x = 2; for (const p of fila) { const w = h * ar(p), v = { x: +x.toFixed(2), y: +(y + Math.random() * 1.2).toFixed(2), w: +w.toFixed(2) }; if (hoja === 'elegidos') p.e = v; else Object.assign(p, v); p.r = +(Math.random() * 3 - 1.5).toFixed(1); x += w + 2; } y += h + 5.5; fila = []; };
    for (const p of ps) { fila.push(p); if (fila.reduce((t, q) => t + ar(q), 0) >= 4.1) cerrar(false); }
    if (fila.length) cerrar(true);
    guardar('Tablero acomodado');
  });
}
function deshacer() { if (!fijo.antes) { toast('No hay nada que deshacer'); return; } for (const a of fijo.antes) { const p = pieza(a.id); if (p) Object.assign(p, a); } fijo.antes = null; guardar('Como estaba antes'); }

// ── De cerca ─────────────────────────────────────────────────────────────
let cerca = null;
function abrir(id) {
  const p = pieza(id); if (!p) return;
  cerca?.close();
  const fila = lectura(deLaHoja()), i = fila.findIndex(x => x.id === id), ir = k => { const q = fila[(i + k + fila.length) % fila.length]; if (q) abrir(q.id); };
  const marco = src => el('iframe', { src, title: p.titulo || 'Video', allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' });
  const medio = el('div', { class: `cerca-m${p.tt ? ' alto' : ''}` });
  const tocar = () => medio.replaceChildren(marco(p.yt ? `https://www.youtube-nocookie.com/embed/${p.yt}?autoplay=1&playsinline=1&rel=0${p.seg ? `&start=${Number(p.seg) || 0}` : ''}` : `https://www.tiktok.com/player/v1/${p.tt}?autoplay=1&rel=0`));
  if (p.t === 'nota') medio.append(el('p', { class: 'cerca-nota', text: p.nota }));
  else if (p.src || p.img) medio.append(imagen(p, true)); else medio.append(el('p', { class: 'cerca-nota', text: p.titulo }));
  if (/^[\w-]{11}$/.test(p.yt || '') || /^\d+$/.test(p.tt || '')) medio.append(boton('▶ Ver el video aquí', tocar, 'btn solid cerca-play'));
  const fichero = el('div'), pintarF = () => { const q = pieza(id); if (!q) { cerca?.close(); return; } fichero.replaceChildren(ficha(`ref:${id}`, { obtener: () => pieza(id), estado: true, hilo: `ref:${id}`, clase: 'cerca-f', campos: [{ k: 'titulo', n: 'Título' }, { k: 'nota', n: q.t === 'nota' ? 'La nota' : 'Qué nos gusta', tipo: 'area' }],
    quitar: () => { const q2 = pieza(id); if (q2.img) borrarImagen(q2.img).catch(() => {}); R.piezas = R.piezas.filter(x => x.id !== id); cerca.close(); },
    vista: x => [el('p', { class: 'de', 'data-de': x.de }, x.de === 'ellos' ? 'Lo trajeron ellos' : 'Lo proponemos nosotros', x.por ? ` · ${x.por}` : ''), el('h2', { text: x.titulo || 'Sin título' }), x.t !== 'nota' && x.nota ? el('p', { text: x.nota }) : null, x.url && enlaceSeguro(x.url) ? el('a', { class: 'enlace', href: enlaceSeguro(x.url).href, target: '_blank', rel: 'noopener noreferrer', text: '↗ Abrir el original' }) : null] }));
    estrella.textContent = q.prio ? '★ Es de los elegidos' : '☆ Llevar a los elegidos'; estrella.setAttribute('aria-pressed', String(Boolean(q.prio))); };
  const estrella = boton('', () => exigirQuien(() => { priorizar(id); pintarF(); }), 'btn solid');
  const cambio = el('select', { 'aria-label': 'Pasar a otra hoja', onchange: e => { const v = e.target.value; exigirQuien(() => { llevar(id, v); cerca.close(); abrirHoja(v); mostrarPieza(id); }); } }, ...R.hojas.map(h => el('option', { value: h.id, selected: h.id === p.hoja, text: h.titulo })));
  const turno = k => exigirQuien(() => { const f = lectura(deLaHoja()), a = f.findIndex(x => x.id === id), otra = f[a + k]; if (!otra) return; const A = { ...lugar(pieza(id)) }, B = { ...lugar(otra) }; const pon = (q, l) => { const v = { x: l.x, y: l.y, w: lugar(q).w }; if (hoja === 'elegidos') q.e = v; else Object.assign(q, v); }; pon(pieza(id), B); pon(otra, A); guardar('Cambió de lugar'); });
  cerca = el('dialog', { class: 'cerca', 'aria-label': p.titulo || 'Referente' }, medio, el('div', { class: 'cerca-l' }, el('div', { class: 'cerca-nav' }, boton('← Anterior', () => ir(-1), 'tool'), boton('Siguiente →', () => ir(1), 'tool'), boton('Cerrar', () => cerca.close(), 'tool')), fichero, el('div', { class: 'cerca-a' }, estrella, el('label', { class: 'cerca-h' }, 'Está en ', cambio), el('div', { class: 'cerca-o' }, boton('Más importante ↑', () => turno(-1), 'tool'), boton('Menos ↓', () => turno(1), 'tool')))));
  const este = cerca;
  este._pintar = pintarF;
  este.addEventListener('click', e => { if (e.target === este) este.close(); });
  este.addEventListener('close', () => { este.remove(); if (cerca === este) cerca = null; fijo.nodos.get(id)?.focus({ preventScroll: true }); });
  este.addEventListener('keydown', e => { if (e.target.matches('input,textarea,select')) return; if (e.key === 'ArrowRight') ir(1); if (e.key === 'ArrowLeft') ir(-1); });
  pintarF(); document.body.append(este); este.showModal();
}

// ── La página ────────────────────────────────────────────────────────────
function abrirHoja(id) { hoja = id; fijo.antes = null; try { sessionStorage.setItem(llave, id); } catch { /* sin memoria */ } fijo.tablero.classList.add('cambia'); pintar(D); setTimeout(() => fijo.tablero.classList.remove('cambia'), 30); }
function armar() {
  const archivo = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: e => { subir([...e.target.files]); e.target.value = ''; } });
  const link = el('input', { type: 'text', inputmode: 'url', placeholder: 'Peguen aquí un link o una imagen', 'aria-label': 'Pegar un link o una imagen' });
  const form = el('form', { class: 'pegar', onsubmit: e => { e.preventDefault(); if (pegar(link.value)) link.value = ''; else toast('Eso no parece un link'); } }, link, el('button', { class: 'btn', type: 'submit', text: 'Colgar' }));
  fijo = { nodos: new Map(), separadores: el('div', { class: 'separadores', role: 'group', 'aria-label': 'Hojas del tablero' }), idea: el('div', { class: 'hoja-idea' }), tablero: el('div', { class: 'tablero' }), general: el('div', { class: 'tablero-g' }), antes: null };
  const h = hiloDe('referentes', { boton: 'Comentar el tablero' }); fijo.hilo = h; fijo.general.append(h.boton, h.lista, h.editor);
  caja.append(fijo.separadores, el('div', { class: 'mesa' }, el('div', { class: 'mesa-b' }, fijo.idea, el('div', { class: 'mesa-h' }, boton('+ Subir imagen', () => exigirQuien(() => archivo.click()), 'btn solid'), archivo, form, boton('+ Nota', () => exigirQuien(() => { const p = sumar({ t: 'nota', nota: 'Escriban aquí', ar: 1.25 }); guardar(); abrir(p.id); setTimeout(() => $('.cerca [data-editar]')?.click(), 60); }), 'btn'), boton('Acomodar', acomodar, 'btn ghost'), boton('Deshacer', deshacer, 'btn ghost'))), fijo.tablero,
    el('p', { class: 'mesa-ayuda' }, el('span', { class: 'solo-raton', text: 'Arrastren para mover. La esquina agranda. Suelten una pieza sobre un separador para cambiarla de hoja. Un clic la abre.' }), el('span', { class: 'solo-dedo', text: 'Toquen una pieza para verla, comentarla o cambiarla de lugar.' }))), fijo.general);
  document.addEventListener('paste', e => {
    if (e.target.matches?.('textarea,input') && e.target !== link || cerca) return;
    const fotos = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith('image/'));
    if (fotos.length) { e.preventDefault(); subir(fotos); return; }
    if (e.target !== link && pegar(e.clipboardData?.getData('text') || '')) e.preventDefault();
  });
  const mesa = $('.mesa', caja);
  mesa.addEventListener('dragover', e => { e.preventDefault(); mesa.classList.add('recibe'); });
  mesa.addEventListener('dragleave', e => { if (!mesa.contains(e.relatedTarget)) mesa.classList.remove('recibe'); });
  mesa.addEventListener('drop', e => { e.preventDefault(); mesa.classList.remove('recibe'); if (e.dataTransfer.files.length) subir(e.dataTransfer.files); else pegar(e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text')); });
  chico.addEventListener('change', () => pintar(D));
}
function pintar(d) {
  D = d; R = d?.referentes;
  if (!R?.piezas) { if (d) caja.replaceChildren(el('p', { class: 'act big', text: 'El tablero todavía no tiene datos.' })); return; }
  if (!hoja) { try { hoja = sessionStorage.getItem(llave); } catch { /* sin memoria */ } if (hoja !== 'elegidos' && hoja !== CAJON && !R.hojas.some(h => h.id === hoja)) hoja = 'elegidos'; }
  if (!fijo) armar();
  const fuera = R.piezas.filter(p => p.apagado).length; if (hoja === CAJON && !fuera) hoja = 'elegidos';
  const todas = [{ id: 'elegidos', titulo: '★ Los elegidos', idea: R.idea }, ...R.hojas, ...(fuera ? [{ id: CAJON, titulo: 'Cajón', idea: 'Lo que apagamos. No se borra: ábranlo y vuelvan a encenderlo si hace falta.' }] : [])];
  fijo.separadores.replaceChildren(...todas.map((h, i) => el('button', { type: 'button', class: `sep c${i % 6}`, 'data-hoja': h.id, 'aria-pressed': String(h.id === hoja), onclick: () => abrirHoja(h.id) }, h.titulo, el('small', { text: String(h.id === CAJON ? fuera : vivas().filter(p => h.id === 'elegidos' ? p.prio : p.hoja === h.id).length) }))));
  $(`[data-hoja="${hoja}"]`, fijo.separadores)?.classList.add('on');
  fijo.tablero.parentElement.dataset.c = String(todas.findIndex(h => h.id === hoja) % 6);
  const h = todas.find(x => x.id === hoja);
  fijo.idea.replaceChildren(hoja === 'elegidos' || hoja === CAJON ? el('p', { text: h?.idea || '' }) : ficha(`hoja:${hoja}`, { obtener: () => R.hojas.find(x => x.id === hoja), clase: 'hoja-f', campos: [{ k: 'titulo', n: 'Nombre de la hoja' }, { k: 'idea', n: 'Qué buscamos aquí', tipo: 'area' }], vista: x => el('p', { text: x.idea }) }));
  if (!h) return;
  const ps = lectura(deLaHoja());
  fijo.tablero.style.setProperty('--alto', String(Math.max(34, ...ps.map(p => lugar(p).y + alto(p, lugar(p).w))) + 4));
  const activo = document.activeElement;
  fijo.tablero.replaceChildren(...ps.map((p, i) => { const n = pintarPieza(p); $('.pz-p', n).textContent = hoja === 'elegidos' ? String(i + 1) : p.prio ? '★' : ''; n.setAttribute('aria-label', `${p.titulo || p.nota || 'Referente'}${p.de === 'ellos' ? ', lo trajeron ellos' : ''}${p.prio ? ', elegido' : ''}. Enter abre; las flechas mueven.`); return n; }));
  if (activo?.matches?.('.pz') && activo.isConnected) activo.focus({ preventScroll: true });
  if (!ps.length) fijo.tablero.append(el('p', { class: 'tablero-v', text: 'Esta hoja está vacía. Suban o peguen el primer referente.' }));
  fijo.hilo.refrescar();
  cerca?._pintar?.();
}
alIr(clave => { const [t, id] = clave.split(':'), p = t === 'ref' && pieza(id); if (p) { abrirHoja(p.apagado ? CAJON : p.hoja); setTimeout(() => abrir(id), 350); } });
iniciar(pintar);
