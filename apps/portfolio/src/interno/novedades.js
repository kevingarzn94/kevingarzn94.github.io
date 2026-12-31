// Todo lo que alguien respondió, editó, comentó, marcó o apagó, en una sola lista. Módulo puro: lo usan el panel
// «Novedades» y scripts/interno-novedades.mjs, para retomar el trabajo desde lo que dejaron escrito.
const corto = (v, n = 160) => { const t = v == null ? '' : typeof v === 'string' ? v : Array.isArray(v) ? v.join(', ') : JSON.stringify(v); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
const NOMBRES = { titulo: 'el título', enfasis: 'el título', accion: 'qué pasa', camara: 'la cámara', luz: 'la luz', sonido: 'el sonido', truco: 'cómo lograrlo', seg: 'la duración', idea: 'la idea', texto: 'el texto', nota: 'la nota', lugar: 'el lugar', momento: 'el momento', estado: 'el estado', ella: 'el vestuario', el: 'el vestuario', detalle: 'el detalle', propia: 'la imagen', cita: 'la cita', frase: 'la frase', etapa: 'la etapa', imgs: 'las imágenes', hora: 'la hora', fin: 'la hora', prio: 'la prioridad' };
const legible = v => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(v || ''); return m ? `${Number(m[1]) % 12 || 12}:${m[2]} ${Number(m[1]) < 12 ? 'a. m.' : 'p. m.'}` : v; };
export const textoDe = r => r == null ? '' : [Array.isArray(r.valor) ? r.valor.join(', ') : legible(r.valor), r.nota, r.imgs?.length ? `${r.imgs.length} ${r.imgs.length === 1 ? 'imagen' : 'imágenes'}` : ''].filter(Boolean).join(' · ');
export function partes(d) {
  const s = [], pon = (clave, slug, x, nombre) => { if (x) s.push({ clave, slug, x, nombre: nombre || [x.titulo, x.enfasis].filter(Boolean).join(' ') || x.texto || x.dia || 'Sin título' }); };
  for (const q of d.preguntas?.lista || []) pon(`pregunta:${q.id}`, 'index', q, q.titulo);
  for (const e of d.storyboard?.escenas || []) { pon(`escena:${e.id}`, 'storyboard', e, `Escena ${e.num}: ${e.titulo} ${e.enfasis}`); pon(`conecta:${e.id}`, 'storyboard', e.conecta); (e.planos || []).forEach((p, i) => pon(`plano:${p.id}`, 'storyboard', p, `${e.num}.${i + 1} ${p.titulo}`)); }
  for (const p of d.storyboard?.piezas || []) pon(`pieza:${p.id}`, 'ilustracion', p);
  for (const c of d.storyboard?.colores || []) pon(`tinte:${c.id}`, 'ilustracion', c, 'Un color de la paleta');
  for (const p of d.referentes?.piezas || []) pon(`ref:${p.id}`, 'referentes', p, p.titulo || 'Un referente');
  pon('concepto-idea', 'concepto', d.concepto?.idea, 'La idea'); for (const c of d.concepto?.capitulos || []) pon(`capitulo:${c.id}`, 'concepto', c);
  const P = d.produccion || {};
  for (const j of P.jornadas || []) { pon(`jornada:${j.id}`, 'produccion', j); for (const b of j.bloques || []) pon(`bloque:${b.id}`, 'produccion', b); }
  for (const [l, k] of [['locaciones', 'loc'], ['equipo', 'equipo'], ['hitos', 'hito'], ['reglas', 'regla']]) for (const x of P[l] || []) pon(`${k}:${x.id}`, 'produccion', x);
  for (const v of P.vestuario || []) pon(`ropa:${v.id}`, 'produccion', v, `Vestuario: ${(d.storyboard?.escenas || []).find(e => e.id === v.escena)?.titulo || ''}`);
  return s;
}
export const paginaDe = clave => { const k = String(clave).split(':')[0]; return { plano: 'storyboard', escena: 'storyboard', conecta: 'storyboard', storyboard: 'storyboard', pieza: 'ilustracion', tinte: 'ilustracion', ref: 'referentes', capitulo: 'concepto', concepto: 'concepto', 'concepto-idea': 'concepto', 'concepto-facil': 'concepto', color: 'color', pregunta: 'index', bloque: 'produccion', jornada: 'produccion', loc: 'produccion', hito: 'produccion', vestuario: 'produccion', ropa: 'produccion', referentes: 'referentes' }[k] || 'brief'; };
export function novedades(d) {
  const s = [], todo = partes(d), nombre = new Map(todo.map(p => [p.clave, p.nombre]));
  for (const p of todo) {
    const h = p.x.hist || [];
    h.forEach((c, i) => {
      const ks = Object.keys(c.antes || {}), luego = k => { for (const z of h.slice(i + 1)) if (k in (z.antes || {})) return z.antes[k]; return p.x[k]; };
      let tipo = 'edito', que = `cambió ${[...new Set(ks.map(k => NOMBRES[k] || k))].join(', ')} en`, texto = ks.length === 1 && typeof luego(ks[0]) === 'string' && ks[0] !== 'propia' ? corto(luego(ks[0])) : '';
      if (ks.includes('resp')) { tipo = 'respondio'; que = 'respondió'; texto = corto(textoDe(luego('resp')), 300); }
      else if (ks.includes('grabado')) { tipo = 'listo'; que = luego('grabado') ? 'marcó como grabado' : 'volvió a dejar por grabar'; texto = ''; }
      else if (ks.includes('hecho')) { tipo = 'listo'; que = luego('hecho') ? 'chuleó' : 'desmarcó'; texto = ''; }
      else if (ks.includes('etapa')) { que = `pasó a «${['Idea', 'Boceto', 'Revisión entre todos', 'Final pintado', 'Lista para animar'][luego('etapa')] || 'otra etapa'}»:`; texto = ''; }
      else if (ks.includes('listo')) { tipo = 'listo'; que = luego('listo') ? 'marcó como listo' : 'volvió a abrir'; texto = ''; }
      else if (ks.includes('apagado')) { tipo = 'apago'; que = luego('apagado') ? 'apagó' : 'volvió a encender'; texto = ''; }
      s.push({ cuando: c.cuando, por: c.por, tipo, que, titulo: p.nombre, texto, clave: p.clave, slug: p.slug });
    });
    if (p.x.creada) s.push({ cuando: p.x.creada, por: p.x.por, tipo: 'sumo', que: 'sumó', titulo: p.nombre, texto: '', clave: p.clave, slug: p.slug });
  }
  for (const [k, notas] of Object.entries(d.hilos || {})) for (const n of notas || []) s.push({ cuando: n.cuando, por: n.por, tipo: 'comento', que: 'comentó en', titulo: nombre.get(k) || (k.startsWith('color:') ? (d.color?.paletas || []).find(p => p.id === k.slice(6))?.titulo || 'Color' : k.startsWith('vestuario:') ? 'Vestuario' : 'la página'), texto: corto(n.texto || (n.img ? 'Una imagen' : ''), 300), clave: k, slug: paginaDe(k) });
  for (const [slug, t] of [['brief', 'Brief'], ['color', 'Color']]) for (const h of d[slug]?.historial || []) s.push({ cuando: h.cuando, por: h.por, tipo: 'edito', que: 'cambió', titulo: `${t}: ${h.que || h.campo || h.clave || h.k || 'una respuesta'}`, texto: '', clave: slug === 'color' && h.pid ? `color:${h.pid}` : slug, slug });
  return s.filter(x => x.cuando && x.por).sort((a, b) => String(b.cuando).localeCompare(String(a.cuando)));
}
