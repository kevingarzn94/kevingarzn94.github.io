// Concepto y guion: la historia contada de principio a fin, capítulo por capítulo, con un trazo muy básico que se
// dibuja al llegar. Se puede leer, oír con su canción y vivir en pantalla completa (modo cuento).
// Los textos y los trazos salen de doc.concepto; aquí no hay datos de nadie.
import { $, $$, el, RM, fuente, guardar, exigirQuien, iniciar, ruta, modo } from './nucleo.js';
import { ficha, boton, nuevoId, abrirFicha, hiloDe, ordenar } from './fichas.js';
import { laRadio, crearRadio, pista, botonCancion } from './musica.js';
import { alIr } from './charla.js';

const caja = $('[data-concepto]');
let D = null, C = null, fijo = null;
const cap = id => C.capitulos.find(c => c.id === id);
const NS = 'http://www.w3.org/2000/svg';
const COLORES = new Set(['tinta', 'rojo', 'sol', 'rosa', 'menta']);
// Trazo: [{ d, c }]; solo se acepta geometría, nunca marcado.
function trazo(c) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 400 300'); s.setAttribute('class', 'trazo'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', c.trazoAlt || `Boceto de «${c.titulo}»`);
  (c.trazo || []).forEach((t, i) => { if (!/^[MLHVCQSTAZmlhvcqstaz0-9\s,.-]+$/.test(t.d || '')) return; const p = document.createElementNS(NS, 'path'); p.setAttribute('d', t.d); p.setAttribute('pathLength', '1'); p.setAttribute('class', `t-${COLORES.has(t.c) ? t.c : 'tinta'}${t.f ? ' lleno' : ''}`); p.style.setProperty('--d', String(i)); s.append(p); });
  return s;
}
const vigia = !RM && 'IntersectionObserver' in window ? new IntersectionObserver(xs => { for (const x of xs) if (x.isIntersecting) x.target.classList.add('dibuja'); }, { threshold: 0.3 }) : null;
const cancion = c => { const S = D.storyboard, x = pista(S).get(c.escena); const m = (S?.musica || []).find(y => y.id === c.musica) || x?.c; return m ? { c: m, seg: x?.c.id === m.id ? x.seg : Number(m.desde) || 0 } : null; };

// ── Modo cuento: pantalla completa, frase por frase, con el trazo que se dibuja y la canción de cada momento ──
// Si un capítulo tiene narración (c.voz, archivo privado), la voz marca el ritmo; si no, el ritmo es el de leer.
let cuentoN = null;
function contar(desde = 0) {
  const caps = C.capitulos.filter(c => !c.apagado); if (!caps.length) return;
  laRadio().parar();
  const caja2 = el('div', { class: 'cine-r' }), radio = crearRadio(caja2), dibujo = el('div', { class: 'cu-d' }), titulo = el('p', { class: 'cu-t' }), texto = el('p', { class: 'cu-f', 'aria-live': 'polite' }), voz = new Audio();
  let i = Math.min(desde, caps.length - 1), k = 0, frases = [], t = 0, previo = 0, corre = true, musica = true, reloj = 0, ultima = null, conVoz = false;
  const largo = f => 1500 + f.length * 62, barras = caps.map((c, n) => el('button', { type: 'button', 'aria-label': `Capítulo ${n + 1}, ${c.titulo} ${c.enfasis}`, onclick: () => ir(n) }, el('i')));
  const play = boton('Pausa', () => { corre = !corre; previo = performance.now(); if (corre) { if (musica) radio.seguir(); if (conVoz) voz.play().catch(() => {}); } else { radio.pausar(); voz.pause(); } play.textContent = corre ? 'Pausa' : 'Seguir'; }, 'btn solid');
  const son = boton('♪ Música', () => { musica = !musica; son.setAttribute('aria-pressed', String(musica)); if (musica) suena(true); else radio.pausar(); }, 'btn'); son.setAttribute('aria-pressed', 'true');
  const suena = (otra = false) => { const x = cancion(caps[i]); if (!musica || !x || (!otra && ultima === x.c.id)) return; radio.ponerTope(caps[i].voz ? 22 : 60); radio.sonar(x.c, x.seg, 3.5); ultima = x.c.id; };
  const frase = n => { k = n; t = 0; texto.classList.remove('entra'); void texto.offsetWidth; texto.textContent = frases[k]; texto.classList.add('entra'); };
  const ir = n => {
    if (n < 0) n = 0; if (n >= caps.length) { fin(); return; }
    i = n; const c = caps[i]; cuentoN.dataset.k = String(C.capitulos.indexOf(c) % 5); cuentoN.classList.remove('final');
    titulo.replaceChildren(`${c.titulo} `, el('em', { text: c.enfasis }));
    const s = trazo(c); dibujo.replaceChildren(s); requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add('dibuja')));
    frases = String(c.texto).split(/\n\s*\n/).flatMap(p => p.match(/[^.!?…]+(?:[.!?…]+[»"]?|$)/g) || []).map(x => x.trim()).filter(Boolean).reduce((a, x) => { if (a.length && (a.at(-1).length + x.length) < 78) a[a.length - 1] += ` ${x}`; else a.push(x); return a; }, []);
    voz.pause(); conVoz = false; const src = c.voz && fuente(c.voz); if (src) { voz.src = src; conVoz = true; if (corre) voz.play().catch(() => { conVoz = false; }); }
    frase(0); suena(); barras.forEach((b, n2) => { b.firstElementChild.style.width = n2 < i ? '100%' : '0'; });
  };
  const fin = () => { corre = false; voz.pause(); cuentoN.classList.add('final'); titulo.textContent = ''; dibujo.replaceChildren(); frases = [C.idea?.frase || C.frase || '']; texto.textContent = frases[0]; play.textContent = 'Otra vez'; play.onclick = e => { e.stopImmediatePropagation(); play.onclick = null; corre = true; play.textContent = 'Pausa'; ir(0); }; };
  const paso = ahora => {
    const dt = Math.min(250, ahora - previo); previo = ahora;
    if (corre) {
      const total = frases.reduce((s, f) => s + largo(f), 0), antes = frases.slice(0, k).reduce((s, f) => s + largo(f), 0);
      if (conVoz && voz.duration) { const p = voz.currentTime / voz.duration * total; let n = 0, s = 0; while (n < frases.length - 1 && s + largo(frases[n]) < p) s += largo(frases[n++]); if (n !== k) frase(n); barras[i].firstElementChild.style.width = `${p / total * 100}%`; if (voz.ended) ir(i + 1); }
      else { t += dt; barras[i].firstElementChild.style.width = `${Math.min(100, (antes + t) / total * 100)}%`; if (t >= largo(frases[k])) { if (k < frases.length - 1) frase(k + 1); else ir(i + 1); } }
    }
    reloj = requestAnimationFrame(paso);
  };
  cuentoN = el('dialog', { class: 'cuento', 'aria-label': 'La historia, contada' }, el('div', { class: 'cu-a' }, el('div', { class: 'cu-b' }, ...barras), boton('Cerrar', () => cuentoN.close(), 'btn')),
    el('div', { class: 'cu-m' }, dibujo, el('div', {}, titulo, texto)), el('div', { class: 'cu-p' }, boton('←', () => ir(i - 1), 'btn'), play, boton('→', () => ir(i + 1), 'btn'), son), caja2);
  const [atras, , sigue] = $$('.cu-p .btn', cuentoN); atras.setAttribute('aria-label', 'Capítulo anterior'); sigue.setAttribute('aria-label', 'Capítulo siguiente');
  cuentoN.addEventListener('keydown', e => { if (e.key === 'ArrowRight') ir(i + 1); if (e.key === 'ArrowLeft') ir(i - 1); if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); play.click(); } });
  const este = cuentoN; este.addEventListener('close', () => { cancelAnimationFrame(reloj); voz.pause(); radio.destruir(); este.remove(); document.documentElement.classList.remove('en-cine'); });
  document.body.append(este); document.documentElement.classList.add('en-cine'); este.showModal(); play.focus(); ir(i); previo = performance.now(); reloj = requestAnimationFrame(paso);
}

// ── La película en fácil: una frase por escena y cómo se pasa a la que sigue ──
// El texto es la idea de cada escena del storyboard: se corrige allá y cambia en los dos lados.
const irEscena = (e, ...hijos) => el('a', { class: 'facil-a', href: `storyboard.html${modo === 'local' ? '#local' : ''}`, onclick: () => { try { sessionStorage.setItem(`interno.sb.${ruta}.escena`, e.id); } catch { /* sin memoria */ } } }, ...hijos);
function pintarFacil() {
  const es = (D.storyboard?.escenas || []).filter(e => !e.apagado && e.resumen), firma = JSON.stringify([es.map(e => [e.id, e.num, e.titulo, e.enfasis, e.idea, e.resumen, e.cancion, e.planos.map(p => p.boceto)]), C.entregas, es.map(e => Boolean(fuente(e.planos[0]?.boceto)))]);
  fijo.facil.hidden = !es.length; if (fijo.firmaFacil === firma) return; fijo.firmaFacil = firma;
  fijo.pasos.replaceChildren(...es.map((e, i) => {
    const p = e.planos.find(x => x.id === e.resumen.plano) || e.planos[0], u = fuente(p?.boceto);
    return el('li', { 'data-k': String(i % 5) }, irEscena(e, el('span', { class: 'facil-i' }, u ? el('img', { src: u, alt: '', loading: 'lazy', decoding: 'async' }) : null, el('b', { text: e.num })),
      el('span', { class: 'facil-t' }, el('strong', {}, `${e.titulo} `, el('em', { text: e.enfasis })), el('span', { text: e.idea }), e.cancion && es[i - 1]?.cancion !== e.cancion ? el('small', { text: `♪ ${e.cancion}` }) : null)),
      e.resumen.luego ? el('p', { class: 'facil-l', text: e.resumen.luego }) : null);
  }));
  fijo.entregas.replaceChildren(...(C.entregas || []).map(x => { const e = es.find(y => y.id === x.ver); return el('li', {}, el('p', { class: 'ent-c', text: x.cuando }), el('h3', { text: x.titulo }), el('p', { class: 'ent-d', text: x.dura }), el('p', { text: x.texto }), e ? irEscena(e, 'Ver dónde empieza →') : null); }));
}

// ── Un capítulo ──────────────────────────────────────────────────────────
const nodos = new Map();
function pintarCap(c, i) {
  let n = nodos.get(c.id);
  if (!n) {
    n = { dibujo: el('div', { class: 'cap-d' }), texto: el('div', { class: 'cap-t' }), pie: el('div', { class: 'cap-p' }) };
    n.nodo = el('section', { class: 'capitulo', id: `cap-${c.id}`, 'aria-label': `${c.titulo} ${c.enfasis}` }, n.dibujo, el('div', { class: 'cap-c' }, n.texto, n.pie));
    nodos.set(c.id, n);
  }
  n.nodo.dataset.k = String(i % 5);
  const f = JSON.stringify(c.trazo || []);
  if (n.f !== f) { n.f = f; const s = trazo(c); n.dibujo.replaceChildren(s); if (vigia) vigia.observe(s); else s.classList.add('dibuja'); }
  ordenar(n.texto, [ficha(`capitulo:${c.id}`, { obtener: () => cap(c.id), hilo: `capitulo:${c.id}`, estado: true, clase: 'cap-f', campos: [{ k: 'titulo', n: 'Título' }, { k: 'enfasis', n: 'Final del título' }, { k: 'tiempo', n: 'Cuándo' }, { k: 'texto', n: 'El texto (una línea en blanco separa párrafos)', tipo: 'area' }, { k: 'cita', n: 'Sus palabras' }, { k: 'citaDe', n: 'De dónde salen' }, { k: 'video', n: 'En la película', tipo: 'area' }],
    quitar: () => { C.capitulos = C.capitulos.filter(x => x.id !== c.id); nodos.delete(c.id); },
    vista: x => [el('p', { class: 'cap-n', text: x.tiempo }), el('h2', {}, `${x.titulo} `, el('em', { text: x.enfasis })), ...String(x.texto || '').split(/\n\s*\n/).filter(Boolean).map((t, k) => el('p', { class: k ? null : 'cap-1', text: t })),
      x.cita ? el('blockquote', {}, el('p', { text: `«${x.cita}»` }), x.citaDe ? el('cite', { text: x.citaDe }) : null) : null, x.video ? el('p', { class: 'cap-v' }, el('b', { text: 'En la película: ' }), x.video) : null] })]);
  const x = cancion(c), e = D.storyboard?.escenas?.find(y => y.id === c.escena);
  const firma = JSON.stringify([x?.c.id, x?.seg, e?.titulo]);
  if (n.firma !== firma) { n.firma = firma; n.pie.replaceChildren(...[x ? fijo.tocar(x) : null, boton('▶ Desde aquí', () => contar(C.capitulos.filter(y => !y.apagado).findIndex(y => y.id === c.id)), 'btn'), e ? el('a', { class: 'btn', href: `storyboard.html${modo === 'local' ? '#local' : ''}`, text: `Ver la escena ${e.num} →`, onclick: () => { try { sessionStorage.setItem(`interno.sb.${ruta}.escena`, e.id); } catch { /* sin memoria */ } } }) : null].filter(Boolean)); }
  return n.nodo;
}
function pintar(d) {
  D = d; C = d?.concepto;
  if (!C?.capitulos) { if (d) caja.replaceChildren(el('p', { class: 'act big', text: 'El concepto todavía no tiene datos.' })); return; }
  if (!fijo) {
    fijo = { tocar: x => botonCancion(x.c, () => x.seg), frase: el('div'), indice: el('ol', { class: 'cap-i' }), caps: el('div', { class: 'capitulos' }), pasos: el('ol', { class: 'facil-p' }), entregas: el('ul', { class: 'entregas' }), general: el('div', { class: 'cap-g' }) };
    const h = hiloDe('concepto', { boton: 'Comentar la historia completa' }); fijo.hilo = h; fijo.general.append(h.boton, h.lista, h.editor);
    const hf = hiloDe('concepto-facil', { boton: 'Comentar' }); fijo.hiloFacil = hf;
    fijo.facil = el('section', { class: 'facil', 'aria-labelledby': 'facil-t' }, el('h2', { id: 'facil-t' }, 'La película, ', el('em', { text: 'contada fácil' })), fijo.pasos, el('h2', {}, 'De ahí salen ', el('em', { text: 'dos videos' })), fijo.entregas, el('div', { class: 'cap-g' }, hf.boton, hf.lista, hf.editor));
    fijo.larga = el('details', { class: 'larga' }, el('summary', {}, el('span', {}, 'La historia ', el('em', { text: 'escrita' })), el('small', { text: `${C.capitulos.length} capítulos, para leer con calma` })), fijo.indice, fijo.caps);
    caja.append(el('section', { class: 'portadilla', 'aria-label': 'La idea' }, fijo.frase, el('div', { class: 'portadilla-b' }, boton('▶ Vivir la historia', () => contar(0), 'btn solid grande'), el('p', { class: 'note', text: 'Pantalla completa, con su música. Dura unos cuatro minutos.' }))), fijo.facil, fijo.larga,
      el('section', { class: 'cap-fin', 'aria-label': 'Comentarios' }, boton('+ Agregar un capítulo', () => exigirQuien(() => { const c = { id: `n${nuevoId()}`, titulo: 'Capítulo', enfasis: 'nuevo', tiempo: '', texto: '', trazo: [] }; C.capitulos.push(c); guardar(); fijo.larga.open = true; abrirFicha(`capitulo:${c.id}`); }), 'tool tool-grande'), fijo.general));
  }
  ordenar(fijo.frase, [ficha('concepto-idea', { obtener: () => C.idea, hilo: 'concepto-idea', clase: 'idea-f', campos: [{ k: 'frase', n: 'La frase' }, { k: 'texto', n: 'La idea', tipo: 'area' }], vista: x => [el('p', { class: 'idea-g', text: x.frase }), ...String(x.texto || '').split(/\n\s*\n/).map(t => el('p', { text: t }))] })]);
  fijo.indice.replaceChildren(...C.capitulos.map((c, i) => el('li', {}, el('button', { type: 'button', onclick: () => $(`#cap-${c.id}`)?.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }) }, el('b', { text: String(i + 1) }), ` ${c.titulo} ${c.enfasis}`))));
  pintarFacil();
  ordenar(fijo.caps, C.capitulos.map(pintarCap));
  fijo.hilo.refrescar(); fijo.hiloFacil.refrescar();
}
alIr(clave => { if (clave.startsWith('capitulo:') && fijo) fijo.larga.open = true; });
iniciar(pintar);
