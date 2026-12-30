// Música: las canciones suenan desde su video oficial de YouTube (sin copiar audio) y una se funde con la siguiente.
// No se carga la API de YouTube: el iframe se maneja con postMessage, así ningún código ajeno corre en esta página
// (donde vive la sesión). El iframe solo se crea cuando alguien toca reproducir. Al reproductor viaja el dominio, nunca la ruta.
import { $, el } from './nucleo.js';

const YT = 'https://www.youtube-nocookie.com';
export const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const idValido = id => /^[\w-]{11}$/.test(id || '');

export function crearRadio(caja, { flota = false } = {}) {
  const platos = new Map(), oyentes = new Set();
  let actual = null, tope = 80, fundiendo = 0, alarma = 0, vivo = true;
  const titulo = el('p', { class: 'radio-t', role: 'status' }), tiempo = el('span', { class: 'radio-h' });
  const pausa = el('button', { type: 'button', class: 'radio-b', onclick: () => sonando() ? pausar() : seguir() });
  const videos = el('div', { class: 'radio-v' });
  const vol = el('input', { type: 'range', min: '0', max: '100', value: String(tope), 'aria-label': 'Volumen', oninput: e => { tope = Number(e.target.value); if (!fundiendo) volumen(actual, tope); } });
  const nodo = el('aside', { class: `radio${flota ? ' flota' : ''}`, 'aria-label': 'Música', hidden: true }, videos, el('div', { class: 'radio-c' }, titulo, el('div', { class: 'radio-f' }, pausa, tiempo, vol, flota ? el('button', { type: 'button', class: 'radio-b', text: 'Cerrar', onclick: () => { parar(); nodo.hidden = true; } }) : null)));
  caja.append(nodo);
  const mandar = (p, func, ...args) => p?.marco.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args, id: p.clave, channel: 'widget' }), YT);
  const volumen = (p, v) => { if (p) { p.vol = v; mandar(p, 'setVolume', Math.round(v)); } };
  const sonando = () => Boolean(actual?.quiere);
  const avisar = () => { pausa.textContent = sonando() ? 'Pausa' : 'Seguir'; for (const f of oyentes) f(sonando() ? actual.c.id : null); };

  function plato(c) {
    let p = platos.get(c.id);
    if (p) return p;
    const clave = `r${Math.random().toString(36).slice(2, 8)}`;
    const marco = el('iframe', { title: `${c.titulo}, ${c.artista}`, allow: 'autoplay; encrypted-media; picture-in-picture', referrerpolicy: 'strict-origin-when-cross-origin',
      src: `${YT}/embed/${c.yt}?enablejsapi=1&playsinline=1&rel=0&controls=1&origin=${encodeURIComponent(location.origin)}` });
    p = { c, clave, marco, listo: false, quiere: false, t: 0, vol: tope, cola: null };
    marco.addEventListener('load', () => { let n = 0; const saludo = setInterval(() => { if (p.listo || ++n > 40 || !vivo) return clearInterval(saludo); marco.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: clave, channel: 'widget' }), YT); }, 250); });
    platos.set(c.id, p); videos.append(marco);
    return p;
  }
  const oir = e => {
    if (e.origin !== YT) return;
    const p = [...platos.values()].find(x => x.marco.contentWindow === e.source);
    if (!p) return;
    let d; try { d = JSON.parse(e.data); } catch { return; }
    if (!p.listo && ['onReady', 'initialDelivery', 'infoDelivery'].includes(d.event)) { p.listo = true; const f = p.cola; p.cola = null; f?.(); }
    if (typeof d.info?.currentTime === 'number') p.t = d.info.currentTime;
    const estado = d.event === 'onStateChange' ? d.info : d.info?.playerState;
    if (estado === 1) { p.suena = true; if (p === actual && !p.quiere) { p.quiere = true; avisar(); } }
    if (estado === 2 || estado === 0) { p.suena = false; if (p === actual && p.quiere && !fundiendo && Date.now() - p.desde > 1500) { p.quiere = false; avisar(); } }
    if (d.event === 'onError') { titulo.textContent = `«${p.c.titulo}» no se deja reproducir aquí.`; titulo.append(' ', el('a', { href: `https://www.youtube.com/watch?v=${p.c.yt}`, target: '_blank', rel: 'noopener noreferrer', text: 'Abrirla en YouTube' })); }
    if (p === actual) tiempo.textContent = mmss(p.t);
  };
  addEventListener('message', oir);
  const cuandoListo = (p, f) => { if (p.listo) f(); else p.cola = f; };
  function arrancar(p, seg, v) { p.quiere = true; p.desde = Date.now(); cuandoListo(p, () => { mandar(p, 'unMute'); volumen(p, v); mandar(p, 'seekTo', Math.max(0, seg), true); mandar(p, 'playVideo'); }); }
  const mostrar = p => { for (const x of platos.values()) x.marco.classList.toggle('atras', x !== p); titulo.textContent = `${p.c.titulo} · ${p.c.artista}`; };
  const cortar = () => { clearInterval(fundiendo); fundiendo = 0; clearTimeout(alarma); };

  // Toca una canción desde un segundo. Si ya hay otra sonando, la nueva entra mientras la anterior se va.
  function sonar(c, seg = 0, fundido = 2.5) {
    if (!idValido(c?.yt)) return;
    cortar(); nodo.hidden = false;
    const antes = actual, p = plato(c);
    actual = p; mostrar(p);
    if (!antes || antes === p || !antes.quiere) { for (const x of platos.values()) if (x !== p) { x.quiere = false; mandar(x, 'pauseVideo'); } arrancar(p, seg, tope); avisar(); return; }
    arrancar(p, seg, 0); avisar();
    let k = 0; const pasos = Math.max(1, fundido * 12), v0 = antes.vol;
    fundiendo = setInterval(() => { if (!p.suena && k === 0 && Date.now() - p.desde < 6000) return; k++; const x = Math.min(1, k / pasos); volumen(p, tope * Math.sin(x * Math.PI / 2)); volumen(antes, v0 * Math.cos(x * Math.PI / 2)); if (x >= 1) { cortar(); antes.quiere = false; mandar(antes, 'pauseVideo'); } }, 1000 / 12);
  }
  // Solo el enlace: los últimos segundos de una y cómo entra la otra.
  function enlace(a, segA, b, segB, previo = 7) { plato(b); pausar(); sonar(a, Math.max(0, segA - previo)); const espera = () => { if (actual?.c.id !== a.id) return; if (!actual.suena) { alarma = setTimeout(espera, 200); return; } alarma = setTimeout(() => { if (actual?.c.id === a.id && actual.quiere) sonar(b, segB, 4); }, previo * 1000); }; alarma = setTimeout(espera, 600); }
  function pausar() { cortar(); for (const p of platos.values()) { p.quiere = false; mandar(p, 'pauseVideo'); } avisar(); }
  function seguir() { if (!actual) return; actual.quiere = true; actual.desde = Date.now(); volumen(actual, tope); mandar(actual, 'playVideo'); avisar(); }
  function parar() { pausar(); }
  const ponerTope = v => { tope = v; vol.value = String(v); if (!fundiendo) volumen(actual, v); };
  const destruir = () => { vivo = false; cortar(); removeEventListener('message', oir); nodo.remove(); platos.clear(); };
  return { nodo, sonar, enlace, pausar, seguir, parar, destruir, ponerTope, preparar: c => { if (idValido(c?.yt)) { nodo.hidden = false; plato(c); } }, get id() { return sonando() ? actual.c.id : null; }, get cancion() { return actual?.c || null; }, alCambiar: f => oyentes.add(f) };
}

// Radio de la página: una sola, flotante, compartida por todos los botones.
let radio = null;
export const laRadio = () => radio ||= crearRadio(document.body, { flota: true });

// Canción y segundo en que va cada escena: si la canción sigue de una escena a la otra, continúa donde iba.
export function pista(S) {
  const salida = new Map(), van = new Map();
  for (const e of S?.escenas || []) {
    const c = (S.musica || []).find(m => m.id === e.musica);
    if (!c) continue;
    const propio = e.entra === '' || e.entra == null ? null : Number(e.entra);
    const seg = Number.isFinite(propio) && propio !== null ? propio : van.get(c.id) ?? (Number(c.desde) || 0);
    const dura = e.apagado ? 0 : (e.planos || []).filter(p => !p.apagado).reduce((t, p) => t + (Number(p.seg) || 0), 0);
    salida.set(e.id, { c, seg, fin: seg + dura });
    van.set(c.id, seg + dura);
  }
  return salida;
}
// Botón «escuchar» que sabe si su canción está sonando.
export function botonCancion(c, seg, texto) {
  const b = el('button', { type: 'button', class: 'tocar', onclick: () => { const r = laRadio(); if (r.id === c.id && b.dataset.suena) r.pausar(); else { ultimo?.removeAttribute('data-suena'); ultimo = b; r.sonar(c, seg()); b.dataset.suena = '1'; } } }, el('i', { 'aria-hidden': 'true' }), el('span', {}, el('b', { text: texto || c.titulo }), el('small', { text: `${c.artista} · desde ${mmss(seg())}` })));
  laRadioEscucha();
  return b;
}
let ultimo = null, atenta = false;
function laRadioEscucha() { if (atenta) return; atenta = true; laRadio().alCambiar(id => { if (!id) for (const b of document.querySelectorAll('.tocar[data-suena]')) delete b.dataset.suena; }); }
export const hayRadio = () => $('.radio.flota:not([hidden])');
