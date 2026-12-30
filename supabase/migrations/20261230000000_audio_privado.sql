-- Narraciones del concepto (mp3) en el mismo bucket privado de las fotos. Solo se suma el tipo de archivo:
-- las políticas de lectura por proyecto y de escritura (solo en notas/) no cambian.
update storage.buckets
set allowed_mime_types = array(select distinct unnest(allowed_mime_types || array['audio/mpeg']))
where id = 'proyectos';
