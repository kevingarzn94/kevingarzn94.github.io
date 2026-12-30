// Fichas editables compartidas por Storyboard y Producción: cada una se ve, se edita en su lugar con un formulario,
// se comenta y se puede deshacer. Los cambios quedan firmados dentro del propio dato (hist, últimos 12), así viajan
// con su fila y se fusionan campo por campo. Una ficha abierta no se vuelve a pintar mientras alguien escribe en ella.
import { el, doc, guardar, quien, exigirQuien, esEquipo, cuandoCorto, ahora, toast } from './nucleo.js';
import { hilo } from './notas.js';
import { canon } from './fusion.js';

export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const hilos = new Map();
export const hiloDe = (clave, opciones) => { if (!hilos.has(clave)) hilos.set(clave, hilo(clave, opciones)); return hilos.get(clave); };

// Cambia un dato, lo firma y deja cómo estaba para poder deshacer.
export function cambiar(objeto, nuevos, motivo) {
  const antes = {};
  for (const [k, v] of Object.entries(nuevos)) if (canon(objeto[k]) !== canon(v)) antes[k] = objeto[k] ?? null;
  if (!Object.keys(antes).length) return false;
  Object.assign(objeto, nuevos);
  objeto.hist = [...(objeto.hist || []), { id: nuevoId(), antes, por: quien().nombre, cuando: ahora() }].slice(-12);
  guardar(motivo);
  return true;
}
function deshacer(objeto) {
  const ultimo = objeto.hist?.at(-1);
  if (!ultimo) return;
  for (const [k, v] of Object.entries(ultimo.antes)) if (v === null) delete objeto[k]; else objeto[k] = v;
  objeto.hist = objeto.hist.slice(0, -1);
  guardar('Se deshizo el último cambio');
}
// «listo» y «apagado»: quién y cuándo, con historial. Lo apagado no se borra, solo deja de contar.
export function alternar(objeto, campo) {
  exigirQuien(p => { const pone = !objeto[campo]; cambiar(objeto, { [campo]: pone ? { por: p.nombre, cuando: ahora() } : null }, campo === 'listo' ? (pone ? 'Marcado como listo' : 'Vuelve a estar abierto') : pone ? 'Apagado. Lo pueden volver a encender' : 'Encendido otra vez'); });
}
document.addEventListener('click', e => { for (const d of document.querySelectorAll('.mas-f[open]')) if (!d.contains(e.target) || e.target.closest('button')) d.open = false; });
export function casilla(objeto, texto, { campo = 'hecho', motivo = ['Marcado ✓', 'Desmarcado'] } = {}) {
  const entrada = el('input', { type: 'checkbox' });
  entrada.checked = Boolean(objeto()?.[campo]);
  entrada.addEventListener('change', () => {
    const valor = entrada.checked;
    entrada.checked = !valor;
    exigirQuien(persona => {
      const o = objeto();
      if (!o) return;
      entrada.checked = valor;
      if (campo === 'hecho') o.hecho = valor; else if (valor) o[campo] = { por: persona.nombre, cuando: ahora() }; else delete o[campo];
      guardar(motivo[valor ? 0 : 1]);
    });
  });
  return el('label', { class: 'casilla' }, entrada, el('span', { class: 'casilla-m', 'aria-hidden': 'true' }), el('span', { class: 'casilla-t' }, texto));
}

function formulario(f) {
  const { campos, mover, quitar } = f.op, objeto = f.op.obtener(), entradas = new Map();
  const cerrar = () => { f.editando = false; f.firma = null; f.pintar(); f.nodo.querySelector('[data-editar]')?.focus({ preventScroll: true }); };
  const filas = campos.map(c => {
    const valor = objeto[c.k] ?? '';
    const entrada = c.tipo === 'area' ? el('textarea', { rows: '3' }) : el('input', { type: c.tipo || 'text', ...(c.tipo === 'number' ? { min: '1', max: '60', step: '1', inputmode: 'numeric' } : {}) });
    if (c.tipo === 'checkbox') entrada.checked = Boolean(valor); else entrada.value = String(valor);
    entradas.set(c, { entrada, inicial: c.tipo === 'checkbox' ? Boolean(valor) : String(valor) });
    return el('label', { class: `campo${c.tipo ? ` campo-${c.tipo}` : ''}` }, el('span', { text: c.n }), entrada);
  });
  const enviar = event => {
    event?.preventDefault();
    const actual = f.op.obtener();
    if (!actual) { toast('Alguien quitó esto mientras lo editabas'); f.editando = false; return; }
    const nuevos = {};
    for (const [c, { entrada, inicial }] of entradas) {
      const v = c.tipo === 'checkbox' ? entrada.checked : entrada.value.trim();
      if (v === inicial) continue;
      nuevos[c.k] = c.tipo === 'number' ? Math.max(1, Math.min(60, Math.round(Number(v)) || Number(inicial) || 1)) : v;
    }
    f.editando = false; f.firma = null;
    if (!Object.keys(nuevos).length || !cambiar(actual, nuevos, 'Cambio guardado')) f.pintar();
    f.nodo.querySelector('[data-editar]')?.focus({ preventScroll: true });
  };
  const form = el('form', { class: 'ficha-form', onsubmit: enviar }, ...filas,
    el('div', { class: 'ficha-acciones' }, el('button', { type: 'submit', class: 'btn solid', text: 'Guardar' }), el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: cerrar }),
      mover ? el('button', { type: 'button', class: 'tool', text: '← Antes', onclick: () => { enviar(); mover(-1); } }) : null,
      mover ? el('button', { type: 'button', class: 'tool', text: 'Después →', onclick: () => { enviar(); mover(1); } }) : null,
      quitar ? el('button', { type: 'button', class: 'tool', text: 'Quitar', onclick: e => {
        const b = e.currentTarget;
        if (!b.dataset.arm) { b.dataset.arm = '1'; b.textContent = '¿Quitar de verdad?'; setTimeout(() => { delete b.dataset.arm; b.textContent = 'Quitar'; }, 3000); return; }
        f.editando = false; quitar(); guardar('Se quitó');
      } }) : null));
  form.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) enviar(e); });
  return form;
}

// ficha('plano:p01', { obtener, vista, campos, hilo, quitar, mover, clase, tag, firma })
const fichas = new Map();
export function ficha(clave, op) {
  let f = fichas.get(clave);
  if (!f) {
    f = { nodo: el(op.tag || 'article', { class: `ficha ${op.clase || ''}`, 'data-ficha': clave }), editando: false, firma: null };
    f.editar = () => exigirQuien(() => {
      f.editando = true;
      const form = formulario(f);
      f.nodo.replaceChildren(...[f.op.vista(f.op.obtener(), true), form].flat().filter(Boolean));
      form.querySelector('input,textarea')?.focus({ preventScroll: true });
      if (form.getBoundingClientRect().bottom > innerHeight - 90) form.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    f.pintar = () => {
      const o = f.op.obtener();
      const h = f.op.hilo ? hiloDe(f.op.hilo, { boton: 'Comentar' }) : null;
      h?.refrescar();
      if (f.editando || !o) return;
      const firma = `${canon(o)}|${f.op.firma || ''}|${quien()?.nombre || ''}`;
      if (firma === f.firma) return;
      f.firma = firma;
      const ultimo = o.hist?.at(-1), E = f.op.estado, nombre = [o.titulo, o.enfasis].filter(Boolean).join(' ') || o.texto || o.dia || 'esto';
      f.nodo.classList.toggle('es-listo', Boolean(o.listo)); f.nodo.classList.toggle('apagada', Boolean(o.apagado));
      if (E && o.apagado) {
        f.nodo.replaceChildren(el('p', { class: 'apagada-t' }, el('s', { text: nombre }), el('small', { text: `Apagado por ${o.apagado.por} · no cuenta en el proyecto` })), el('button', { type: 'button', class: 'tool', text: 'Volver a encender', onclick: () => alternar(f.op.obtener(), 'apagado') }));
        return;
      }
      const mas = [E ? el('button', { type: 'button', text: 'Apagar: esto no va', onclick: () => alternar(f.op.obtener(), 'apagado') }) : null,
        ultimo && (esEquipo() || ultimo.por === quien()?.nombre) ? el('button', { type: 'button', text: 'Deshacer el último cambio', onclick: () => exigirQuien(() => deshacer(f.op.obtener())) }) : null,
        ultimo ? el('span', { class: 'firma', text: `Último cambio: ${ultimo.por} · ${cuandoCorto(ultimo.cuando)}` }) : null].filter(Boolean);
      f.nodo.replaceChildren(...[f.op.vista(o, false),
        el('div', { class: 'ficha-pie' },
          E ? el('button', { type: 'button', class: 'tool listo-b', 'aria-pressed': String(Boolean(o.listo)), title: o.listo ? `${o.listo.por} · ${cuandoCorto(o.listo.cuando)}` : null, text: o.listo ? 'Listo' : 'Marcar listo', onclick: () => alternar(f.op.obtener(), 'listo') }) : null,
          f.op.campos ? el('button', { type: 'button', class: 'tool', 'data-editar': '', 'aria-label': `Editar ${nombre}`, text: 'Editar', onclick: f.editar }) : null,
          h?.boton,
          mas.length ? el('details', { class: 'mas-f' }, el('summary', { class: 'tool', 'aria-label': 'Más opciones', text: '···' }), el('div', {}, ...mas)) : null),
        h ? el('div', { class: 'ficha-notas' }, h.lista, h.editor) : null].flat().filter(Boolean));
    };
    fichas.set(clave, f);
  }
  f.op = op;
  f.pintar();
  return f.nodo;
}
export const abrirFicha = clave => setTimeout(() => { const f = fichas.get(clave); f?.nodo.scrollIntoView({ block: 'center', behavior: 'smooth' }); f?.editar(); }, 60);
export const boton = (texto, onclick, clase = 'btn') => el('button', { type: 'button', class: clase, onclick }, texto);
// Pone los hijos en orden sin mover los que ya están en su sitio (no se pierde el foco ni se reinicia nada).
export function ordenar(padre, hijos) {
  hijos.forEach((h, i) => { if (padre.children[i] !== h) padre.insertBefore(h, padre.children[i] || null); });
  while (padre.children.length > hijos.length) padre.lastElementChild.remove();
}
export const paletaDe = D => D.color?.paletas?.find(p => p.id === (D.storyboard?.paleta || D.color?.elegida?.id))?.colores || [];
export const muestra = c => c ? el('span', { class: 'muestra' }, el('i', { style: { background: /^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : 'transparent' }, 'aria-hidden': 'true' }), c.nombre) : null;
export const vacio = () => !doc;
