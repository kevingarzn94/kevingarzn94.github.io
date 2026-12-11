// Brief: el cuestionario completo, con las respuestas de la pareja cargadas y editables en el mismo lugar.
// La estructura (capítulos, preguntas, opciones) llega con los datos del proyecto, no vive en el repositorio.
// Sobre cada respuesta: editar, profundizar (notas), historial y volver a la original. Por capítulo: complementar
// (ideas, datos, links) y la capa «Nuestra lectura», siempre aparte de lo que dijeron ellos.
import { fuente, $, $$, el, RM, fechaLarga, fdots, dias, cuandoCorto, ahora, guardar, quien, esEquipo, exigirQuien, original, toast, animar, iniciar, hoyISO } from './nucleo.js';
import { hilo, enlaceSeguro, enlace } from './notas.js';

const caja = $('[data-brief]');
const ruta = location.pathname.split('/').filter(Boolean)[0] || '';
let B = null; // doc.brief
let construido = false;
const refrescos = [];

// ── Datos ────────────────────────────────────────────────────────────────
const R = () => B.respuestas;
const iguales = (a, b) => JSON.stringify(a ?? '') === JSON.stringify(b ?? '');
const vacio = v => Array.isArray(v) ? !v.filter(Boolean).length : v == null || v === '' || v === '0';
const respuestaOriginal = k => original()?.brief?.respuestas?.[k];
const nuevoId = () => Math.random().toString(36).slice(2, 9);
const nombres = () => { const [a = 'Ella', b = 'Él'] = doc().proyecto?.pareja || []; return [a, b]; };
const iniciales = n => n.split(/\s+/).map(p => p[0]).join('').toUpperCase();
let docRef = null;
const doc = () => docRef;
const d0 = () => docRef;

function cambiar(k, valor) {
  const persona = quien();
  if (!persona) { exigirQuien(); return false; }
  const antes = R()[k];
  if (iguales(antes, valor)) return false;
  R()[k] = valor;
  B.historial.push({ id: nuevoId(), k, antes: antes ?? '', despues: valor, por: persona.nombre, cuando: ahora() });
  guardar(`Guardado · ${persona.nombre}`);
  return true;
}
const clavesDe = q => [q.k, ...(q.claves || []), ...(q.campos || []).map(c => c.k), q.estado?.k, q.extra?.k, q.texto?.k].filter(Boolean);
const respondida = q => clavesDe(q).some(k => !vacio(R()[k]));

// ── Piezas comunes ───────────────────────────────────────────────────────
// Texto con *énfasis* (en serif itálica, como el cuestionario).
const conEnfasis = texto => String(texto).split('*').map((parte, i) => i % 2 ? el('em', { text: parte }) : parte).filter(p => p !== '');
const origen = valor => el('span', { class: 'origin', 'data-origen': valor, text: valor === 'dijeron' ? 'Lo que dijeron' : 'Nuestra lectura' });
const firma = (por, cuando) => el('span', { class: 'firma', text: `${por}${cuando ? ` · ${cuandoCorto(cuando)}` : ''}` });
// Controles que no se pisan mientras alguien escribe en ellos.
const libre = nodo => !nodo.contains(document.activeElement);
// Los textos largos crecen con su contenido: nativo donde existe (field-sizing), y si no, medido tras dibujar.
const NATIVO = CSS.supports?.('field-sizing', 'content');
const areas = new Set();
const autoalto = area => {
  if (NATIVO) return;
  areas.add(area);
  requestAnimationFrame(() => { area.style.height = 'auto'; area.style.height = `${area.scrollHeight + 2}px`; });
};
if (!NATIVO) addEventListener('resize', () => { for (const a of areas) autoalto(a); }, { passive: true });
function campoTexto(k, { area = false, tipo = 'text', placeholder = '', clase = null, etiqueta } = {}) {
  const campo = el(area ? 'textarea' : 'input', { class: clase, placeholder, 'aria-label': etiqueta, 'data-k': k, ...(area ? { rows: '3' } : { type: tipo }) });
  campo.addEventListener('change', () => { if (!cambiar(k, campo.value.trim())) campo.value = R()[k] ?? ''; });
  if (area) campo.addEventListener('input', () => autoalto(campo));
  refrescos.push(() => { if (document.activeElement !== campo) { campo.value = R()[k] ?? ''; if (area) autoalto(campo); } });
  return campo;
}
// Botones de opción: única (vuelve a tocar para quitar) o múltiple (lista).
function alternar(k, v, multi) {
  const actual = R()[k];
  if (multi) { const lista = Array.isArray(actual) ? actual : []; return cambiar(k, lista.includes(v) ? lista.filter(x => x !== v) : [...lista, v]); }
  return cambiar(k, actual === v ? '' : v);
}
const elegido = (k, v) => { const a = R()[k]; return Array.isArray(a) ? a.includes(v) : a === v; };
function pintarOpciones(grupo, k) { for (const b of $$('button[data-v]', grupo)) { const on = elegido(k, b.dataset.v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); } }
function agregarPropia(k, placeholder) {
  const entrada = el('input', { type: 'text', placeholder, 'aria-label': placeholder });
  const sumar = () => { const v = entrada.value.trim(); if (!v) return; const lista = Array.isArray(R()[k]) ? R()[k] : []; if (lista.includes(v) || cambiar(k, [...lista, v])) entrada.value = ''; };
  entrada.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); sumar(); } });
  return el('div', { class: 'add' }, entrada, el('button', { class: 'btn', type: 'button', onclick: sumar, text: 'Agregar' }));
}

// ── Controles por tipo de pregunta (los mismos del cuestionario) ─────────
const controles = {
  texto: q => campoTexto(q.k, { area: true, placeholder: q.placeholder, etiqueta: q.etiqueta }),
  linea: q => campoTexto(q.k, { placeholder: q.placeholder, etiqueta: q.etiqueta }),
  palabras: q => el('div', { class: 'words' }, ...q.claves.map((k, i) => el('label', {}, el('span', { text: String(i + 1).padStart(2, '0') }), campoTexto(k, { placeholder: 'palabra', etiqueta: `Palabra ${i + 1}` })))),
  tarjetas: q => el('div', { class: 'cards' }, ...q.campos.map(c => el('label', { class: 'card static' }, el('span', { class: 'label', text: c.label }), campoTexto(c.k, { area: true, clase: 'en-tarjeta', placeholder: '—', etiqueta: c.label })))),
  lista(q) {
    const ul = el('ul', { class: 'terr opts stag', 'data-k': q.k });
    const marca = i => q.marcas === 'letras' ? String.fromCharCode(65 + i) : String(i + 1).padStart(2, '0');
    const boton = (v, i, propia) => el('li', {}, el('button', { type: 'button', 'data-v': v, onclick: () => { alternar(q.k, v, q.multi); } }, el('span', { text: marca(i) }), propia ? el('em', { text: v }) : v, el('small', { text: '✓', 'aria-hidden': 'true' })));
    let firmaLista = null;
    const pintar = () => {
      const base = q.opciones.map(o => o.v);
      const propias = (Array.isArray(R()[q.k]) ? R()[q.k] : [R()[q.k]]).filter(v => v && !base.includes(v));
      const nueva = JSON.stringify(propias);
      if (nueva === firmaLista) { pintarOpciones(ul, q.k); return; }
      firmaLista = nueva;
      ul.replaceChildren(...base.map((v, i) => boton(v, i)), ...propias.map((v, i) => boton(v, base.length + i, true)));
      [...ul.children].forEach((li, i) => li.style.setProperty('--d', String(i)));
      pintarOpciones(ul, q.k);
    };
    refrescos.push(pintar);
    return el('div', {}, ul, q.agregar ? agregarPropia(q.k, q.agregar) : null);
  },
  pills(q) {
    const grupo = el('div', { class: 'pills opts', 'data-k': q.k }, ...q.opciones.map(o => el('button', { type: 'button', 'data-v': o.v, onclick: () => alternar(q.k, o.v), text: o.t || o.v })));
    refrescos.push(() => pintarOpciones(grupo, q.k));
    return el('div', {}, grupo, q.extra ? campoTexto(q.extra.k, { placeholder: q.extra.placeholder, clase: 'sub-in', etiqueta: q.extra.placeholder }) : null);
  },
  cielo(q) {
    const cielo = el('div', { class: 'sky opts', 'data-k': q.k }, ...q.cielo.map(o => el('button', { type: 'button', class: o.c, 'data-v': o.v, onclick: () => alternar(q.k, o.v) }, o.t, el('small', { text: o.s }))));
    const extra = el('div', { class: 'pills opts', 'data-k': q.k }, ...q.opciones.map(o => el('button', { type: 'button', 'data-v': o.v, onclick: () => alternar(q.k, o.v), text: o.t || o.v })));
    refrescos.push(() => { pintarOpciones(cielo, q.k); pintarOpciones(extra, q.k); });
    return el('div', {}, cielo, extra);
  },
  fecha(q) {
    const fecha = campoTexto(q.k, { tipo: 'date', etiqueta: 'Fecha de la boda' });
    const estado = el('div', { class: 'pills opts', 'data-k': q.estado.k }, ...q.estado.opciones.map(o => el('button', { type: 'button', 'data-v': o.v, onclick: () => alternar(q.estado.k, o.v), text: o.v })));
    const cuenta = el('div', { class: 'count' });
    refrescos.push(() => {
      pintarOpciones(estado, q.estado.k);
      const f = R()[q.k], n = f ? dias(f) : null;
      cuenta.replaceChildren(...(n > 0 ? [el('b', {}, String(n), el('em', { text: '.' })), el('span', { text: `días para el sí${R()[q.estado.k] === 'Tentativa' ? ' (si se confirma)' : ''}. ${fechaLarga(f)}` })] : f ? [el('span', { text: fechaLarga(f) })] : []));
    });
    return el('div', {}, fecha, estado, cuenta);
  },
  invitados(q) {
    const numero = el('b', {});
    const rango = el('input', { type: 'range', min: '0', max: '400', step: '10', 'aria-label': 'Invitados aproximados', 'data-k': q.k });
    const puntos = el('div', { class: 'dots', 'aria-hidden': 'true' });
    const vista = g => {
      numero.replaceChildren(...(g ? [g >= 400 ? '400+' : String(g), el('small', { text: 'invitados' })] : ['—']));
      const quiero = Math.round(g / 5);
      if (puntos.children.length !== quiero) puntos.replaceChildren(...Array.from({ length: quiero }, (_, i) => el('i', { style: { 'animation-delay': `${i * 5}ms` } })));
    };
    rango.addEventListener('input', () => vista(Number(rango.value)));
    rango.addEventListener('change', () => { if (!cambiar(q.k, rango.value)) { rango.value = R()[q.k] || 0; vista(Number(rango.value)); } });
    refrescos.push(() => { if (document.activeElement !== rango) { rango.value = R()[q.k] || 0; vista(Number(R()[q.k]) || 0); } });
    return el('div', { class: 'guests' }, numero, rango, puntos);
  },
  tono(q) {
    const lectura = t => t == null || t === '' ? 'Muevan el punto' : t < 20 ? 'Muy sobrio, silencioso, elegante' : t < 42 ? 'Elegante, con un toque de carácter' : t < 59 ? 'Justo en el medio' : t < 80 ? 'Con personalidad, se nota' : 'Expresivo: que se sienta la fiesta';
    const rango = el('input', { type: 'range', min: '0', max: '100', 'aria-label': 'De sobrio a expresivo', 'data-k': q.k });
    const texto = el('p', { class: 'tone-read' });
    rango.addEventListener('input', () => { texto.textContent = lectura(Number(rango.value)); });
    rango.addEventListener('change', () => { if (!cambiar(q.k, rango.value)) rango.value = R()[q.k] ?? 50; texto.textContent = lectura(R()[q.k] === '' ? null : Number(R()[q.k])); });
    refrescos.push(() => { if (document.activeElement !== rango) { const v = R()[q.k]; rango.value = v ?? 50; texto.textContent = lectura(v == null || v === '' ? null : Number(v)); } });
    return el('div', {}, el('div', { class: 'tone-ends' }, el('span', { text: 'Sobrio' }), el('span', { text: 'Expresivo' })), rango, texto);
  },
  estilos(q) {
    const [n1, n2] = nombres();
    const muestra = t => t.replaceAll('{n1}', n1).replaceAll('{n2}', n2).replaceAll('{i1}', iniciales(n1)).replaceAll('{i2}', iniciales(n2));
    const grupo = el('div', { class: 'cards styles opts stag', 'data-k': q.k }, ...q.opciones.map((o, i) => el('button', { type: 'button', class: 'card', 'data-v': o.v, style: { '--d': String(i) }, onclick: () => alternar(q.k, o.v, true) },
      el('span', { class: 'spec', style: o.css, text: muestra(o.muestra) }), el('span', { class: 'label', text: o.v }))));
    refrescos.push(() => pintarOpciones(grupo, q.k));
    return grupo;
  },
  tipografia(q) {
    const [n1, n2] = nombres();
    const grupo = el('div', { class: 'cards types opts stag', 'data-k': q.k }, ...q.opciones.map((o, i) => el('button', { type: 'button', class: 'card', 'data-v': o.v, style: { '--d': String(i) }, onclick: () => alternar(q.k, o.v) },
      el('span', { class: 'sample', style: o.css }, ...(o.mezcla ? [`${n1} `, el('em', { text: '&' }), ` ${n2}`] : [`${n1} & ${n2}`])), el('span', { class: 'label', text: o.v }))));
    refrescos.push(() => pintarOpciones(grupo, q.k));
    return grupo;
  },
  paleta(q) {
    const SUG = ['#f4efe6', '#e8dcc8', '#c9b08a', '#9a7a52', '#5e4433', '#2e241e', '#c7cfb7', '#7d8b6a', '#3f4d38', '#efd3cf', '#d99a92', '#c2335a', '#7a2236', '#cdd7df', '#7f97a8', '#26364a', '#0d0d0d', '#c9a45c'];
    const lista = () => Array.isArray(R()[q.k]) ? R()[q.k] : [];
    const caja = el('div', { class: 'pal', 'data-k': q.k });
    const sumar = c => { if (!lista().includes(c)) cambiar(q.k, [...lista(), c]); };
    const pintar = () => {
      const selector = el('input', { type: 'color', value: '#c9b08a', 'aria-label': 'Elegir un color' });
      selector.addEventListener('change', () => sumar(selector.value));
      caja.replaceChildren(...lista().map((c, i) => el('div', { class: `sw${q.evitar ? ' no' : ''}`, style: { background: c, color: luz(c) > 0.55 ? '#151515' : '#fff' } },
        el('span', { text: c.toUpperCase() }), el('button', { type: 'button', title: 'Quitar', 'aria-label': `Quitar ${c}`, text: '×', onclick: () => cambiar(q.k, lista().filter((_, j) => j !== i)) }))),
        el('label', { class: 'sw addc', title: q.evitar ? 'Agregar un color que no quieren' : 'Agregar un color' }, el('b', { 'aria-hidden': 'true', text: '+' }), el('span', { text: q.evitar ? 'Agregar un color que no' : 'Agregar un color' }), selector));
    };
    refrescos.push(pintar);
    const sug = q.sugeridos ? el('div', { class: 'sug' }, ...SUG.map(c => el('button', { type: 'button', title: c, 'aria-label': `Agregar ${c}`, style: { background: c }, onclick: () => sumar(c) }))) : null;
    return el('div', {}, caja, sug, campoTexto(q.texto.k, { placeholder: q.texto.placeholder, clase: 'sub-in', etiqueta: q.texto.placeholder }));
  },
  enlaces(q) {
    const lista = () => Array.isArray(R()[q.k]) ? R()[q.k] : [];
    const entrada = el('input', { type: 'url', placeholder: 'Peguen un enlace y presionen Enter', 'aria-label': 'Enlace de referencia' });
    const sumar = () => { const v = entrada.value.trim(); if (v && cambiar(q.k, [...lista(), v])) entrada.value = ''; };
    entrada.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); sumar(); } });
    const links = el('div', { class: 'links', 'data-k': q.k });
    refrescos.push(() => links.replaceChildren(...lista().map((u, i) => {
      const url = enlaceSeguro(u);
      return el('div', {}, url ? enlace(url) : el('p', { text: u }),
        el('button', { type: 'button', title: 'Quitar', 'aria-label': `Quitar ${u}`, text: '×', onclick: () => cambiar(q.k, lista().filter((_, j) => j !== i)) }));
    })));
    return el('div', {}, el('div', { class: 'add wide' }, entrada, el('button', { class: 'btn', type: 'button', onclick: sumar, text: 'Agregar' })), links,
      campoTexto(q.texto.k, { area: true, placeholder: q.texto.placeholder, clase: 'corto', etiqueta: q.texto.placeholder }));
  },
  frase(q) {
    const area = campoTexto(q.k, { area: true, placeholder: q.placeholder, etiqueta: 'Lo que les gustaría que dijeran' });
    const susurros = el('div', { class: 'whisper stag' }, ...q.susurros.map((t, i) => el('button', { type: 'button', style: { '--d': String(i) }, text: t, onclick: () => {
      const actual = (R()[q.k] || '').trim();
      if (actual.includes(t)) return toast('Esa frase ya está');
      cambiar(q.k, `${actual ? `${actual} ` : ''}${t}.`);
    } })));
    return el('div', { class: 'frase' }, area, susurros);
  }
};
const luz = h => { h = h.replace('#', ''); return (0.299 * parseInt(h.slice(0, 2), 16) + 0.587 * parseInt(h.slice(2, 4), 16) + 0.114 * parseInt(h.slice(4, 6), 16)) / 255; };
// ── Sobre cada respuesta: notas (editor compartido), historial y volver a la original ──
function herramientas(q) {
  const claves = clavesDe(q);
  const barra = el('div', { class: 'q-tools' });
  const historia = el('ol', { class: 'historia', hidden: true });
  const notas = hilo(`brief:${q.id}`);
  const volver = (k, valor, texto) => { if (cambiar(k, structuredClone(valor ?? ''))) toast(texto); };
  const aOriginal = () => exigirQuien(() => {
    for (const k of claves) if (!iguales(R()[k], respuestaOriginal(k))) cambiar(k, structuredClone(respuestaOriginal(k) ?? ''));
    toast('Volvió la respuesta original');
  });
  refrescos.push(() => {
    const cambios = B.historial.filter(h => claves.includes(h.k));
    const distinta = claves.some(k => !iguales(R()[k], respuestaOriginal(k)));
    const ultimo = cambios.at(-1);
    barra.replaceChildren(...[
      notas.boton,
      cambios.length ? el('button', { type: 'button', class: 'tool', 'aria-expanded': String(!historia.hidden), onclick: e => { historia.hidden = !historia.hidden; e.currentTarget.setAttribute('aria-expanded', String(!historia.hidden)); }, text: `Historial · ${cambios.length}` }) : null,
      distinta && original() ? el('button', { type: 'button', class: 'tool', onclick: aOriginal, text: 'Volver a la original' }) : null,
      ultimo ? el('span', { class: 'editado', text: `Editado por ${ultimo.por} · ${cuandoCorto(ultimo.cuando)}` }) : null].filter(Boolean));
    historia.replaceChildren(...cambios.slice().reverse().map(h => el('li', {},
      el('span', { class: 'firma', text: `${h.por} · ${cuandoCorto(h.cuando)}` }),
      el('span', { class: 'h-cambio' }, el('s', { text: resumirValor(h.antes) || 'vacío' }), ' → ', el('b', { text: resumirValor(h.despues) || 'vacío' })),
      el('button', { type: 'button', class: 'tool', onclick: () => volver(h.k, h.antes, 'Volvió la versión anterior'), text: 'Volver a la anterior' }))));
    notas.refrescar();
  });
  return [barra, notas.editor, historia, notas.lista];
}
const resumirValor = v => { const t = Array.isArray(v) ? v.join(', ') : String(v ?? ''); return t.length > 90 ? `${t.slice(0, 88)}…` : t; };

// ── Por capítulo: complementar (el mismo editor, con tipo) y nuestra lectura ──
function complementos(cap) {
  const extras = hilo(`brief:extras:${cap.id}`, { tipos: ['Idea', 'Dato', 'Link', 'Imagen'], boton: '+ Agregar al capítulo' });
  refrescos.push(extras.refrescar);
  extras.boton.classList.add('tool-grande');
  return el('div', { class: 'extras' },
    el('p', { class: 'label' }, 'Complementar ', el('b', { text: '/' }), ` ${cap.corto}`),
    el('p', { class: 'note', text: 'Una idea, un dato, un link o una imagen que no cabía en las preguntas.' }),
    extras.lista, extras.editor, el('div', {}, extras.boton));
}
const LECTURA = `interno.lectura.${ruta}`;
const lecturaVisible = () => { try { return localStorage.getItem(LECTURA) !== 'oculta'; } catch { return true; } };
function alternarLectura() {
  const visible = !lecturaVisible();
  try { localStorage.setItem(LECTURA, visible ? 'visible' : 'oculta'); } catch { /* sin almacenamiento */ }
  pintarLectura();
  toast(visible ? 'Nuestra lectura visible' : 'Nuestra lectura oculta');
}
function pintarLectura() {
  document.body.classList.toggle('sin-lectura', !lecturaVisible());
  for (const b of $$('[data-alternar-lectura]')) { b.textContent = lecturaVisible() ? 'Ocultar nuestra lectura' : 'Mostrar nuestra lectura'; b.setAttribute('aria-pressed', String(lecturaVisible())); }
}
function lectura(cap) {
  const lista = () => B.lectura[cap.id] || [];
  const items = el('ul', { class: 'lectura-lista' });
  refrescos.push(() => {
    const edita = esEquipo();
    items.replaceChildren(...lista().map(item => {
      const texto = el('p', { text: item.texto });
      if (edita) {
        texto.setAttribute('contenteditable', 'plaintext-only');
        texto.setAttribute('role', 'textbox');
        texto.setAttribute('aria-label', 'Editar esta lectura');
        texto.addEventListener('blur', () => {
          const nuevo = texto.textContent.trim();
          if (nuevo === item.texto) return;
          if (!nuevo) { texto.textContent = item.texto; return; }
          item.historial = [...(item.historial || []), { texto: item.texto, por: item.por, cuando: item.cuando }];
          Object.assign(item, { texto: nuevo, por: quien().nombre, cuando: ahora() });
          guardar('Lectura guardada');
        });
      }
      return el('li', {}, texto, el('p', { class: 'nota-pie' }, firma(item.por, item.cuando),
        edita && item.historial?.length ? el('button', { type: 'button', class: 'tool', onclick: () => { const previo = item.historial.pop(); Object.assign(item, previo); guardar('Volvió la lectura anterior'); }, text: 'Volver a la anterior' }) : null,
        edita ? el('button', { type: 'button', class: 'quitar', 'aria-label': 'Quitar esta lectura', text: '×', onclick: () => { B.lectura[cap.id] = lista().filter(x => x.id !== item.id); guardar('Lectura quitada'); } }) : null));
    }), ...(edita ? [el('li', { class: 'lectura-nueva' }, el('button', { type: 'button', class: 'tool', text: '+ Agregar lectura', onclick: () => { (B.lectura[cap.id] ||= []).push({ id: nuevoId(), texto: 'Nueva lectura: escríbela aquí.', por: quien().nombre, cuando: ahora() }); guardar('Lectura agregada'); requestAnimationFrame(() => $$('.lectura-lista li:not(.lectura-nueva) p[contenteditable]', items).at(-1)?.focus()); } }))] : []));
  });
  return el('aside', { class: 'lectura', 'aria-label': `Nuestra lectura · ${cap.corto}` },
    el('div', { class: 'lectura-cabeza' }, el('p', { class: 'lectura-titulo' }, origen('lectura'), ' Paula & Kevin'),
      el('button', { type: 'button', class: 'tool lectura-toggle', 'data-alternar-lectura': '', onclick: alternarLectura })),
    el('div', { class: 'lectura-cuerpo' }, items));
}

// ── Construcción ─────────────────────────────────────────────────────────
function pregunta(q) {
  const ask = el('div', { class: 'q-ask' },
    el('span', { class: 'q-n' }, el('i', { 'aria-hidden': 'true' }), q.id),
    q.pregunta ? el('p', { class: 'big', id: `q-${q.id}` }, ...conEnfasis(q.pregunta)) : null,
    q.nota ? el('p', { class: 'note', text: q.nota }) : null);
  const invitacion = el('p', { class: 'vacia', text: 'Aún sin respuesta: agréguenla aquí cuando quieran.' });
  const nodo = el('div', { class: 'q', 'data-q': q.id, role: 'group', 'aria-labelledby': q.pregunta ? `q-${q.id}` : null }, ask, el('div', { class: 'q-a' }, invitacion, controles[q.tipo](q), ...herramientas(q)));
  refrescos.push(() => { const hecha = respondida(q); nodo.classList.toggle('done', hecha); invitacion.hidden = hecha; });
  return nodo;
}
function capitulo(cap) {
  const grande = cap.pregunta_grande;
  const cuerpo = grande
    ? cap.preguntas.map(q => { const n = pregunta(q); n.classList.add('q-grande'); return n; })
    : [el('div', { class: 'qs' }, ...cap.preguntas.map(pregunta))];
  return el('section', { class: `act ${cap.tema}${grande ? ' ask' : ''} cap`, id: cap.id, 'aria-labelledby': `${cap.id}-t` },
    el('div', { class: 'act-head' },
      el('span', { class: 'act-num', 'aria-hidden': 'true', text: cap.num }),
      el('p', { class: 'label rv' }, ...rotulo(cap.label)),
      el('h2', { class: 'display', id: `${cap.id}-t` }, ...conEnfasis(cap.titulo))),
    ...cuerpo, complementos(cap), lectura(cap));
}
const rotulo = texto => { const [a, ...b] = texto.split(' / '); return b.length ? [`${a} `, el('b', { text: '/' }), ` ${b.join(' / ')}`] : [texto]; };
function intro() {
  const i = B.intro;
  return el('section', { class: 'act paper', id: 'intro', 'aria-labelledby': 'intro-t' },
    el('div', { class: 'act-head' }, el('p', { class: 'label rv' }, ...rotulo(i.label)), el('h2', { class: 'display', id: 'intro-t' }, ...conEnfasis(i.titulo))),
    el('div', { class: 'lede rv' }, el('p', { class: 'big' }, ...conEnfasis(i.big)),
      el('div', { class: 'intro-textos' }, ...i.textos.map(t => el('p', { text: t })), el('p', { class: 'firma-intro', text: i.firma }))),
    el('div', { class: 'leyenda rv' },
      el('p', {}, origen('dijeron'), ' Sus respuestas y todo lo que ustedes agreguen.'),
      el('p', {}, origen('lectura'), ' Lo que pensamos Paula y Kevin, siempre aparte.'),
      el('button', { type: 'button', class: 'btn', 'data-alternar-lectura': '', onclick: alternarLectura }),
      el('p', { class: 'note', text: 'Cada respuesta se puede editar donde está. Debajo: + Nota para profundizar, el historial de cambios y volver a la original. Al final de cada capítulo pueden complementar con ideas, datos o links.' })));
}

// Capítulo 05: todo junto, con el boceto automático.
function esencia() {
  const e = B.esencia;
  const std = el('div', { class: 'std' }, el('div', { class: 'shade' }), el('div', { class: 'k', text: 'Save the date' }), el('div', { class: 'nm' }), el('div', {}, el('div', { class: 'dt' }), el('div', { class: 'pl' })), el('div', { class: 'strip' }));
  if (e.boceto) std.style.backgroundImage = `url("${String(fuente(e.boceto)).replace(/["\\\n]/g, '')}")`;
  const marco = el('div', { class: 'std-frame rv' }, std);
  const resumen = el('dl', { class: 'sum' });
  refrescos.push(() => {
    const [n1, n2] = nombres();
    const letra = B.capitulos.flatMap(c => c.preguntas).find(q => q.tipo === 'tipografia');
    const opcion = letra?.opciones.find(o => o.v === R()[letra.k]);
    const nm = $('.nm', std);
    nm.replaceChildren(n1, el('i', { text: '&' }), n2);
    for (const [prop, v] of Object.entries(opcion?.css || { 'font-family': 'Georgia, serif' })) nm.style.setProperty(prop, v);
    $('.dt', std).textContent = R().fecha ? fdots(R().fecha) : 'LA FECHA · MUY PRONTO';
    $('.pl', std).textContent = R().donde || '';
    $('.strip', std).replaceChildren(...(Array.isArray(R().paleta) ? R().paleta : []).map(c => el('i', { style: { background: c } })));
    resumen.replaceChildren(...B.capitulos.flatMap(c => c.preguntas).map(q => {
      const valor = textoRespuesta(q);
      return el('div', {}, el('dt', { text: q.etiqueta || q.id }), el('dd', {}, valor ? (q.tipo === 'palabras' ? el('span', { class: 'w3' }, ...valor.split(' · ').flatMap((p, i) => i ? [el('em', { text: ' · ' }), p] : [p])) : q.tipo === 'frase' ? el('span', { class: 'cita', text: `“${valor}”` }) : valor) : el('span', { class: 'empty', text: 'Aún sin respuesta' })));
    }));
  });
  return el('section', { class: 'act ink cap', id: e.id, 'aria-labelledby': `${e.id}-t` },
    el('div', { class: 'act-head' }, el('span', { class: 'act-num', 'aria-hidden': 'true', text: e.num }), el('p', { class: 'label rv' }, ...rotulo(e.label)), el('h2', { class: 'display', id: `${e.id}-t` }, ...conEnfasis(e.titulo))),
    el('div', { class: 'ess-grid' }, el('div', { class: 'std-wrap' }, marco, el('p', { class: 'std-cap', text: 'Boceto automático con sus respuestas. No es el diseño, es el punto de partida.' })), resumen),
    el('div', { class: 'actions' },
      el('button', { type: 'button', class: 'btn solid', onclick: descargarResumen, text: 'Descargar resumen' }),
      el('button', { type: 'button', class: 'btn', onclick: () => print(), text: 'PDF' })));
}
function textoRespuesta(q) {
  const v = k => R()[k];
  const lista = k => (Array.isArray(v(k)) ? v(k) : []).filter(Boolean);
  switch (q.tipo) {
    case 'palabras': return q.claves.map(v).filter(Boolean).join(' · ');
    case 'tarjetas': return q.campos.filter(c => v(c.k)).map(c => `${c.label}: ${v(c.k)}`).join(' · ');
    case 'lista': case 'estilos': return q.multi ? lista(q.k).join(q.tipo === 'estilos' ? ' + ' : ', ') : v(q.k) || '';
    case 'fecha': return v(q.k) ? `${fechaLarga(v(q.k))}${v(q.estado.k) ? ` · ${v(q.estado.k).toLowerCase()}` : ''}` : '';
    case 'pills': return [v(q.k), q.extra && v(q.extra.k)].filter(Boolean).join(' · ');
    case 'invitados': return Number(v(q.k)) ? `~${v(q.k)}` : '';
    case 'tono': { const t = v(q.k); return t == null || t === '' ? '' : `${t}/100`; }
    case 'paleta': return [lista(q.k).join(' '), q.texto && v(q.texto.k)].filter(Boolean).join(' · ');
    case 'enlaces': return [lista(q.k).join(' · '), q.texto && v(q.texto.k)].filter(Boolean).join(' · ');
    default: return v(q.k) || '';
  }
}
function descargarResumen() {
  const [n1, n2] = nombres();
  const lineas = [`# ${n1} & ${n2} · Brief`, `Paula & Kevin · ${new Date().toLocaleString('es-CO')}`, ''];
  for (const c of B.capitulos) {
    lineas.push(`## ${c.num} · ${c.corto}`, '', '### Lo que dijeron');
    for (const q of c.preguntas) {
      lineas.push(`- ${q.etiqueta}: ${textoRespuesta(q) || '—'}`);
      for (const n of d0().hilos?.[`brief:${q.id}`] || []) lineas.push(`  - Nota (${n.origen === 'dijeron' ? 'lo que dijeron' : 'nuestra lectura'}, ${n.por}): ${n.texto}`);
    }
    for (const x of d0().hilos?.[`brief:extras:${c.id}`] || []) lineas.push(`- ${x.tipo || 'Nota'} (${x.origen === 'dijeron' ? 'lo que dijeron' : 'nuestra lectura'}, ${x.por}): ${x.texto}${x.imagenes?.length ? ` [${x.imagenes.length} imagen(es) en el navegador]` : ''}`);
    if ((B.lectura[c.id] || []).length) lineas.push('', '### Nuestra lectura', ...(B.lectura[c.id]).map(l => `- ${l.texto}`));
    lineas.push('');
  }
  const a = el('a', { href: URL.createObjectURL(new Blob([lineas.join('\n')], { type: 'text/markdown' })), download: `brief-${ruta}-${hoyISO()}.md` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  toast('Resumen descargado');
}

// ── Cápsula: los capítulos viven dentro de «Brief» ───────────────────────
function capsulaCapitulos() {
  const capsula = $('[data-capsula]');
  const brief = $('a[data-avance="brief"]', capsula);
  if (!brief) return;
  const caps = [...B.capitulos, B.esencia];
  const sub = el('ol', { class: 'sub', 'aria-label': 'Capítulos del brief' }, ...caps.map((c, i) => el('li', {}, el('a', { href: `#${c.id}`, 'data-cap': c.id }, el('span', { text: String(i + 1) }), el('b', { text: c.corto })))));
  brief.parentElement.after(el('li', { class: 'sub-li' }, sub));
  capsula.classList.add('con-sub');
  const marcar = id => {
    for (const a of $$('a[data-cap]', sub)) { const on = a.dataset.cap === id; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); }
    capsula.classList.toggle('en-cap', Boolean(id));
    if (id) $(`a[data-cap="${id}"]`, sub)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  const vistos = new Map();
  const espia = new IntersectionObserver(entradas => {
    for (const e of entradas) vistos.set(e.target.id, e.isIntersecting);
    marcar(caps.map(c => c.id).find(id => vistos.get(id)) || null);
  }, { rootMargin: '-45% 0px -50% 0px' });
  for (const c of caps) { const s = document.getElementById(c.id); if (s) espia.observe(s); }
  // Sin portada grande: la cápsula aparece desde que el encabezado sale de pantalla.
  const cabeza = $('.page-head');
  capsula.classList.remove('show');
  new IntersectionObserver(([e]) => capsula.classList.toggle('show', !e.isIntersecting), { threshold: 0.35 }).observe(cabeza);
}

function construir(d) {
  docRef = d;
  B = d.brief;
  if (!B?.capitulos) { caja.replaceChildren(el('section', { class: 'act paper' }, el('p', { class: 'big', text: 'Este proyecto todavía no tiene cuestionario cargado.' }))); return; }
  B.historial ||= []; B.lectura ||= {}; d.hilos ||= {};
  caja.replaceChildren(intro(), ...B.capitulos.map(capitulo), esencia());
  // Para editar hay que decir quién eres: así cada cambio queda firmado.
  caja.addEventListener('focusin', e => {
    if (quien() || !e.target.matches('input, textarea')) return;
    const campo = e.target;
    campo.blur();
    exigirQuien(() => campo.focus({ preventScroll: true }));
  });
  capsulaCapitulos();
  pintarLectura();
  construido = true;
}

await iniciar(d => {
  if (!d) return;
  if (!construido) construir(d);
  else docRef = d;
  if (!B?.capitulos) return;
  for (const fn of refrescos) fn();
  if (!caja.dataset.animado) { caja.dataset.animado = '1'; animar(caja); }
  if (RM) for (const n of $$('.std-frame', caja)) n.classList.add('in');
});
