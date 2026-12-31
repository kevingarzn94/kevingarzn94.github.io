// La paleta de pintor de Ilustración: seis montones de óleo que se tocan. El relieve es un filtro SVG quieto (se calcula
// una vez); solo se mueve la capa completa. No depende de los datos: recibe los colores y avisa cuál se tocó.
import { el } from './nucleo.js';
const NS = 'http://www.w3.org/2000/svg';
const nodo = (t, a = {}, ...h) => { const n = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) n.setAttribute(k, v); n.append(...h); return n; };
export const hexDe = c => /^#[0-9a-f]{6}$/i.test(c?.hex) ? c.hex : '#ffffff';
const azar = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const mezcla = (hex, con, p) => `#${[1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - p) + con * p).toString(16).padStart(2, '0')).join('')}`;
// Contorno cerrado y suave por los puntos dados.
const suave = q => { const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], f = v => v.map(x => x.toFixed(1)).join(' '), n = q.length; let d = `M${f(m(q[n - 1], q[0]))}`; q.forEach((p, i) => { d += `Q${f(p)} ${f(m(p, q[(i + 1) % n]))}`; }); return `${d}Z`; };
function filtro(id, fx, fy, relieve, base = 0.08) {
  const luz = { azimuth: 232, elevation: 48 };
  return nodo('filter', { id, x: '-15%', y: '-15%', width: '130%', height: '130%', 'color-interpolation-filters': 'sRGB' },
    nodo('feTurbulence', { type: 'fractalNoise', baseFrequency: `${fx} ${fy}`, numOctaves: 2, seed: 7, result: 'n' }),
    nodo('feDisplacementMap', { in: 'SourceGraphic', in2: 'n', scale: 13, xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' }),
    nodo('feColorMatrix', { in: 'd', type: 'matrix', values: '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .3 .5 .2 0 0', result: 'l' }),
    nodo('feGaussianBlur', { in: 'd', stdDeviation: 5, result: 'b' }),
    nodo('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.1 0 0 0 -.1', result: 'v' }),
    nodo('feComposite', { in: 'b', in2: 'v', operator: 'arithmetic', k1: 0.5, k2: 0.5, result: 'h0' }),
    nodo('feComposite', { in: 'h0', in2: 'l', operator: 'arithmetic', k2: 0.7, k3: 0.75, result: 'h' }),
    nodo('feDiffuseLighting', { in: 'h', surfaceScale: relieve, diffuseConstant: 1.25, 'lighting-color': '#fff', result: 'f' }, nodo('feDistantLight', luz)),
    nodo('feComposite', { in: 'd', in2: 'f', operator: 'arithmetic', k1: 1.03 - base, k2: base, result: 'c' }),
    nodo('feSpecularLighting', { in: 'h', surfaceScale: relieve, specularConstant: 0.5, specularExponent: 26, 'lighting-color': '#fff', result: 's' }, nodo('feDistantLight', luz)),
    nodo('feComposite', { in: 's', in2: 'd', operator: 'in', result: 's2' }),
    nodo('feComposite', { in: 'c', in2: 's2', operator: 'arithmetic', k2: 1, k3: 0.75, result: 'p' }),
    nodo('feComposite', { in: 'p', in2: 'd', operator: 'in' }));
}
// Un montón de pintura: la mancha y las vueltas que dejó la espátula.
function monton(hex, i) {
  const r = azar(91 + i * 37), n = 11, borde = Array.from({ length: n }, (_, k) => { const a = k / n * 6.283 + i, d = 66 + r() * 20; return [100 + Math.cos(a) * d, 100 + Math.sin(a) * d * 0.94]; });
  const vuelta = (r0, giro) => { let d = ''; for (let k = 0; k <= 22; k++) { const a = giro + k / 22 * 4.4, q = r0 * (1 - k / 22 * 0.62); d += `${k ? 'L' : 'M'}${(100 + Math.cos(a) * q).toFixed(1)} ${(100 + Math.sin(a) * q * 0.9).toFixed(1)}`; } return d; };
  const trazo = (r0, giro, c, w) => nodo('path', { d: vuelta(r0, giro), fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  return nodo('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true', focusable: 'false' }, nodo('g', { filter: 'url(#oleo)' }, nodo('path', { d: suave(borde), fill: hex }),
    trazo(58, i * 1.3, mezcla(hex, 0, 0.1), 13), trazo(50, i * 1.3 + 0.5, mezcla(hex, 255, 0.2), 9), trazo(34, i * 1.3 + 2.2, mezcla(hex, 255, 0.1), 11)));
}
export function pincelazo(hex) {
  const r = azar(311), y = k => 34 + k * 13;
  return nodo('svg', { viewBox: '0 0 600 110', class: 'pincelazo', 'aria-hidden': 'true', focusable: 'false', preserveAspectRatio: 'none' }, nodo('g', { filter: 'url(#cerda)' },
    ...[0, 1, 2, 3].map(k => nodo('path', { d: `M${18 + r() * 16} ${y(k)}C170 ${y(k) - 12} 380 ${y(k) + 12} ${540 + r() * 40} ${y(k) - 3}`, fill: 'none', stroke: mezcla(hex, k % 2 ? 255 : 0, 0.07), 'stroke-width': 21, 'stroke-linecap': 'round' }))));
}
const SITIOS = [[25, 31], [47, 19], [69, 23], [85, 50], [65, 73], [42, 70]];
export function crearPaleta(alTocar) {
  const tabla = nodo('svg', { viewBox: '0 0 600 480', class: 'pal-t', 'aria-hidden': 'true', focusable: 'false' }, nodo('defs', {}, filtro('oleo', 0.014, 0.03, 6), filtro('cerda', 0.006, 0.16, 2.2, 0.5)),
    // El hueco del pulgar es parte de la silueta (regla evenodd).
    nodo('path', { class: 'pal-f', 'fill-rule': 'evenodd', d: 'M300 14C468 8 592 104 590 236C588 372 470 470 330 466C262 464 250 430 204 424C150 417 112 440 66 398C16 352 4 288 12 226C28 98 146 20 300 14ZM118 262C88 264 76 292 84 316C92 340 120 350 146 342C172 334 180 308 168 286C158 268 140 260 118 262Z' }));
  const lista = el('ul', { class: 'pal-l', role: 'group', 'aria-label': 'Colores de la paleta. Toca uno para ver para qué sirve' }), caja = el('div', { class: 'pal' }, tabla, lista);
  let firma = '';
  return { nodo: caja, pintar(colores, cual) {
    const f = colores.map(c => c.hex + c.nombre).join();
    if (f !== firma) { firma = f; lista.replaceChildren(...colores.map((c, i) => { const s = SITIOS[i % 6]; return el('li', { style: { left: `${s[0]}%`, top: `${s[1]}%`, '--i': String(i) } }, el('button', { type: 'button', class: 'pasta', onclick: e => alTocar(i, e.currentTarget) }, monton(hexDe(c), i), el('span', { text: c.nombre }))); })); }
    [...lista.children].forEach((li, i) => { li.firstElementChild.setAttribute('aria-pressed', String(i === cual)); });
    caja.classList.toggle('con', cual !== null);
  } };
}
