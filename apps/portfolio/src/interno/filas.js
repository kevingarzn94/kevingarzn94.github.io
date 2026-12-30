// Documento del proyecto ⇄ filas de la base de datos (Supabase). Módulo puro: lo usan el navegador y los scripts.
// Granularidad pensada para que cuatro personas editen a la vez sin pisarse: cada respuesta, lectura de capítulo,
// paleta, nota, voto, avance y sección es su propia fila. Solo viajan las filas que cambiaron.
//   contenido  (seccion, clave) → valor        inicio: proyecto, personas, fechas…; brief: respuesta:<k>, lectura:<cap>…;
//                                               color: paleta:<id> (con orden), intro, notas, elegida…
//                                               storyboard: escena:<id> (con orden), intro…; produccion: jornada:<id> (con orden), equipo…
//                                               referentes: ref:<id> (con orden), hojas; concepto: capitulo:<id> (con orden), frase…
//   notas      id → hilo, orden, datos         doc.hilos[hilo][]
//   historial  id → ambito, datos              doc.brief.historial[], doc.color.historial[] (solo se agrega)
//   votos      (persona, paleta)                doc.color.votos[persona][]
//   avances    seccion → datos                  doc.avances[seccion]
//   fechas     seccion → datos                  doc.secciones[seccion] (fecha estimada, qué necesitamos…)
export const TABLAS = ['contenido', 'notas', 'historial', 'votos', 'avances', 'fechas'];
// Secciones con una lista grande que se guarda elemento por elemento: { sección: [lista, prefijo de la clave] }.
const EN_PARTES = { preguntas: ['lista', 'pregunta:'], referentes: ['piezas', 'ref:'], concepto: ['capitulos', 'capitulo:'], storyboard: ['escenas', 'escena:'], produccion: ['jornadas', 'jornada:'] };
const SOLO_LOCAL = new Set(['conflictos', 'actualizado']);
export const claveDe = {
  contenido: f => `${f.seccion}|${f.clave}`,
  notas: f => f.id,
  historial: f => f.id,
  votos: f => `${f.persona}|${f.paleta}`,
  avances: f => f.seccion,
  fechas: f => f.seccion
};
// Columnas que identifican cada fila (para borrar y para «on_conflict»).
export const llavesDe = { contenido: ['seccion', 'clave'], notas: ['id'], historial: ['id'], votos: ['persona', 'paleta'], avances: ['seccion'], fechas: ['seccion'] };

export function docAFilas(doc) {
  const f = Object.fromEntries(TABLAS.map(t => [t, []]));
  const c = (seccion, clave, valor, orden = 0) => f.contenido.push({ seccion, clave, valor: valor ?? null, orden });
  for (const [k, v] of Object.entries(doc || {})) {
    if (SOLO_LOCAL.has(k) || v === undefined) continue;
    if (k === 'brief') {
      for (const [bk, bv] of Object.entries(v || {})) {
        if (bk === 'respuestas') for (const [rk, rv] of Object.entries(bv || {})) c('brief', `respuesta:${rk}`, rv);
        else if (bk === 'lectura') for (const [lk, lv] of Object.entries(bv || {})) c('brief', `lectura:${lk}`, lv);
        else if (bk === 'historial') for (const h of bv || []) f.historial.push({ id: h.id, ambito: 'brief', datos: h });
        else c('brief', bk, bv);
      }
    } else if (k === 'color') {
      for (const [ck, cv] of Object.entries(v || {})) {
        if (ck === 'paletas') (cv || []).forEach((p, i) => c('color', `paleta:${p.id}`, p, i));
        else if (ck === 'votos') for (const [persona, ids] of Object.entries(cv || {})) for (const paleta of ids || []) f.votos.push({ persona, paleta });
        else if (ck === 'historial') for (const h of cv || []) f.historial.push({ id: h.id, ambito: 'color', datos: h });
        else c('color', ck, cv);
      }
    } else if (EN_PARTES[k]) {
      const [lista, prefijo] = EN_PARTES[k];
      for (const [ck, cv] of Object.entries(v || {})) {
        if (ck === lista) (cv || []).forEach((x, i) => c(k, `${prefijo}${x.id}`, x, i));
        else c(k, ck, cv);
      }
    } else if (k === 'hilos') {
      for (const [hilo, notas] of Object.entries(v || {})) (notas || []).forEach((n, i) => f.notas.push({ id: n.id, hilo, orden: i, datos: n }));
    } else if (k === 'avances') {
      for (const [seccion, datos] of Object.entries(v || {})) f.avances.push({ seccion, datos });
    } else if (k === 'secciones') {
      for (const [seccion, datos] of Object.entries(v || {})) f.fechas.push({ seccion, datos });
    } else c('inicio', k, v);
  }
  return f;
}

export function filasADoc(f) {
  const doc = { hilos: {}, avances: {}, secciones: {} };
  const brief = () => doc.brief ||= { respuestas: {}, lectura: {}, historial: [] };
  const color = () => doc.color ||= { paletas: [], votos: {}, historial: [] };
  for (const fila of [...(f.contenido || [])].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))) {
    const { seccion, clave, valor } = fila;
    if (seccion === 'brief') {
      if (clave.startsWith('respuesta:')) brief().respuestas[clave.slice(10)] = valor;
      else if (clave.startsWith('lectura:')) brief().lectura[clave.slice(8)] = valor;
      else brief()[clave] = valor;
    } else if (seccion === 'color') {
      if (clave.startsWith('paleta:')) color().paletas.push(valor);
      else color()[clave] = valor;
    } else if (EN_PARTES[seccion]) {
      const [lista, prefijo] = EN_PARTES[seccion];
      const parte = doc[seccion] ||= { [lista]: [] };
      if (clave.startsWith(prefijo)) parte[lista].push(valor);
      else parte[clave] = valor;
    } else doc[clave] = valor;
  }
  const porFecha = (a, b) => String(a.datos?.cuando || '').localeCompare(String(b.datos?.cuando || ''));
  for (const h of [...(f.historial || [])].sort(porFecha)) (h.ambito === 'color' ? color() : brief()).historial.push(h.datos);
  for (const n of [...(f.notas || [])].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0) || porFecha(a, b))) (doc.hilos[n.hilo] ||= []).push(n.datos);
  for (const v of f.votos || []) (color().votos[v.persona] ||= []).push(v.paleta);
  for (const a of f.avances || []) doc.avances[a.seccion] = a.datos;
  for (const s of f.fechas || []) doc.secciones[s.seccion] = s.datos;
  return doc;
}

// Qué filas cambiaron entre dos documentos: { tabla: { subir: [...], borrar: [...] } }.
export function diferencias(antes, despues, canon) {
  const A = docAFilas(antes), D = docAFilas(despues);
  const salida = {};
  for (const t of TABLAS) {
    const previas = new Map(A[t].map(f => [claveDe[t](f), f]));
    const nuevas = new Map(D[t].map(f => [claveDe[t](f), f]));
    const subir = [...nuevas].filter(([k, f]) => !previas.has(k) || canon(previas.get(k)) !== canon(f)).map(([, f]) => f);
    const borrar = [...previas].filter(([k]) => !nuevas.has(k)).map(([, f]) => f);
    if (subir.length || borrar.length) salida[t] = { subir, borrar };
  }
  return salida;
}

// Todas las rutas de archivos privados que menciona el documento (fotos, referentes): «media/…».
export function rutasMedia(doc) {
  const rutas = new Set();
  JSON.stringify(doc, (_, v) => { if (typeof v === 'string' && /^media\/[\w./-]+$/.test(v)) rutas.add(v); return v; });
  return [...rutas];
}
