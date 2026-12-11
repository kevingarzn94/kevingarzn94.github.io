// Sección en expectativa: qué va a tener, fecha estimada, qué se necesita de la pareja y notas desde ya.
// Fecha y «Qué necesitamos» los editan Paula o Kevin (rol equipo); cada cambio queda firmado en el historial.
import { $, $$, el, iniciar, guardar, quien, esEquipo, exigirQuien, ahora, cuandoCorto } from './nucleo.js';
import { hilo } from './notas.js';

const slug = document.body.dataset.seccion;
const lista = $('[data-necesitamos]');
const genericos = $$('li', lista).map(li => li.textContent.trim());
const fechaCaja = el('div', { class: 'fecha-edit' });
$('.espera-act').append(fechaCaja);
const necesitamosCaja = el('div', { class: 'nec-tools' });
lista.after(necesitamosCaja);
let notas = null;
let docRef = null;

const propio = () => { docRef.secciones ||= {}; return docRef.secciones[slug] ||= {}; };
function registrar(campo, antes, despues) {
  const p = propio();
  (p.historial ||= []).push({ campo, antes, despues, por: quien().nombre, cuando: ahora() });
}
function cambiarFecha(texto, confirmar) {
  exigirQuien(() => {
    if (!esEquipo()) return;
    const p = propio();
    const antes = { fecha: p.fecha || '', fechaConfirmada: Boolean(p.fechaConfirmada) };
    p.fecha = texto.trim() || p.fecha;
    p.fechaConfirmada = confirmar;
    registrar('fecha', antes, { fecha: p.fecha, fechaConfirmada: confirmar });
    guardar(confirmar ? 'Fecha confirmada' : 'Fecha guardada');
  });
}
function cambiarNecesitamos(nueva, motivo) {
  exigirQuien(() => {
    if (!esEquipo()) return;
    const p = propio();
    const antes = p.necesitamos?.length ? [...p.necesitamos] : [...genericos];
    p.necesitamos = nueva.map(t => t.trim()).filter(Boolean);
    registrar('necesitamos', antes, p.necesitamos);
    guardar(motivo);
  });
}

function pintar(doc) {
  docRef = doc;
  const p = doc.secciones?.[slug] || {};
  for (const f of $$('[data-fecha-seccion]')) f.textContent = `${p.fecha || 'Fecha por definir'}${p.fecha && !p.fechaConfirmada ? ' · propuesta' : ''}`;

  // Fecha estimada
  const edita = esEquipo();
  const ultimoFecha = (p.historial || []).filter(h => h.campo === 'fecha').at(-1);
  const entrada = el('input', { type: 'text', value: p.fecha || '', 'aria-label': 'Fecha estimada', placeholder: 'Ej.: 19–20 dic' });
  fechaCaja.replaceChildren(...[
    el('p', { class: 'label' }, 'Fecha estimada ', el('b', { text: '/' }), ' ', p.fechaConfirmada ? 'confirmada' : 'propuesta'),
    edita
      ? el('div', { class: 'add wide' }, entrada,
          el('button', { class: 'btn', type: 'button', text: 'Guardar', onclick: () => cambiarFecha(entrada.value, false) }),
          el('button', { class: 'btn solid', type: 'button', text: p.fechaConfirmada ? 'Confirmada ✓' : 'Confirmar fecha', onclick: () => cambiarFecha(entrada.value, true) }))
      : el('p', { class: 'fecha-grande', text: p.fecha || 'Por definir' }),
    ultimoFecha ? el('p', { class: 'editado', text: `${ultimoFecha.despues.fechaConfirmada ? 'Confirmó' : 'Cambió'} ${ultimoFecha.por} · ${cuandoCorto(ultimoFecha.cuando)}` }) : null
  ].filter(Boolean));

  // Qué necesitamos
  const items = p.necesitamos?.length ? p.necesitamos : genericos;
  lista.replaceChildren(...items.map((texto, i) => {
    const li = el('li', {}, el('span', { class: 'nec-texto', text: texto }));
    if (edita) {
      const span = $('span', li);
      span.contentEditable = 'plaintext-only';
      span.setAttribute('role', 'textbox');
      span.setAttribute('aria-label', 'Qué necesitamos, punto ' + (i + 1));
      span.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); span.blur(); } });
      span.addEventListener('blur', () => {
        const nuevo = span.textContent.trim();
        if (nuevo === texto) return;
        const copia = [...items];
        if (nuevo) copia[i] = nuevo; else copia.splice(i, 1);
        cambiarNecesitamos(copia, 'Guardado');
      });
      li.append(el('button', { type: 'button', class: 'quitar', 'aria-label': 'Quitar este punto', text: '×', onclick: () => cambiarNecesitamos(items.filter((_, j) => j !== i), 'Punto quitado') }));
    }
    return li;
  }));
  const ultimo = (p.historial || []).filter(h => h.campo === 'necesitamos').at(-1);
  necesitamosCaja.replaceChildren(...[
    edita ? el('button', { type: 'button', class: 'tool', text: '+ Agregar punto', onclick: () => {
      cambiarNecesitamos([...items, 'Nuevo punto: escríbelo aquí.'], 'Punto agregado');
      requestAnimationFrame(() => { const ultimoSpan = $$('.nec-texto', lista).at(-1); ultimoSpan?.focus({ preventScroll: true }); });
    } }) : el('p', { class: 'note', text: 'Paula y Kevin mantienen esta lista al día.' }),
    ultimo ? el('span', { class: 'editado', text: `Editado por ${ultimo.por} · ${cuandoCorto(ultimo.cuando)}` }) : null,
    edita && (p.historial || []).some(h => h.campo === 'necesitamos') ? el('button', { type: 'button', class: 'tool', text: 'Volver a la anterior', onclick: () => cambiarNecesitamos(ultimo.antes, 'Volvió la versión anterior') }) : null
  ].filter(Boolean));

  if (!notas) {
    notas = hilo(`seccion:${slug}`, { boton: '+ Dejar una nota', vacio: 'Todavía no hay notas. La primera puede ser suya.' });
    notas.boton.classList.add('tool-grande');
    $('[data-hilo-seccion]').append(notas.lista, notas.editor, el('div', {}, notas.boton));
  }
  notas.refrescar();
}

await iniciar(doc => { if (doc) pintar(doc); });
