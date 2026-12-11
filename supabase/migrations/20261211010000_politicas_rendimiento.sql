-- Ajustes de rendimiento y de los asesores de Supabase (Security / Performance Advisors).
-- Se ejecuta después de 20261211000000_espacios_privados.sql. Sin secretos ni datos; se puede repetir.

-- 1. La función que valida la clave lee la tabla proyectos, así que corre como «security definer».
--    Se mueve a un esquema que la API no expone (privado): ya no se puede llamar como RPC suelta.
--    public.proyecto_actual() queda como envoltura normal (security invoker) con la misma respuesta.
create schema if not exists privado;
revoke all on schema privado from public;
grant usage on schema privado to anon, service_role;

create or replace function privado.proyecto_por_clave() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.id from public.proyectos p
  where length(public.clave_enviada()) >= 32
    and p.clave_hash = encode(sha256(convert_to(public.clave_enviada(), 'UTF8')), 'hex')
  limit 1
$$;
revoke all on function privado.proyecto_por_clave() from public;
grant execute on function privado.proyecto_por_clave() to anon, service_role;

create or replace function public.proyecto_actual() returns uuid
language sql stable security invoker set search_path = '' as $$
  select privado.proyecto_por_clave()
$$;
revoke all on function public.proyecto_actual() from public;
grant execute on function public.proyecto_actual() to anon, service_role;

-- 2. Políticas con (select …): la clave se valida una vez por consulta, no una vez por fila.
do $$
declare t text;
begin
  foreach t in array array['contenido', 'notas', 'votos', 'avances', 'fechas'] loop
    execute format('drop policy if exists "por clave" on public.%I', t);
    execute format('create policy "por clave" on public.%I for all to anon using (proyecto_id = (select public.proyecto_actual())) with check (proyecto_id = (select public.proyecto_actual()))', t);
  end loop;
end $$;
drop policy if exists "leer por clave" on public.historial;
drop policy if exists "agregar por clave" on public.historial;
create policy "leer por clave" on public.historial for select to anon using (proyecto_id = (select public.proyecto_actual()));
create policy "agregar por clave" on public.historial for insert to anon with check (proyecto_id = (select public.proyecto_actual()));

drop policy if exists "proyectos: ver por clave" on storage.objects;
drop policy if exists "proyectos: subir por clave" on storage.objects;
drop policy if exists "proyectos: cambiar por clave" on storage.objects;
drop policy if exists "proyectos: borrar por clave" on storage.objects;
create policy "proyectos: ver por clave" on storage.objects for select to anon
  using (bucket_id = 'proyectos' and (storage.foldername(name))[1] = (select public.proyecto_actual()::text));
create policy "proyectos: subir por clave" on storage.objects for insert to anon
  with check (bucket_id = 'proyectos' and (storage.foldername(name))[1] = (select public.proyecto_actual()::text) and (storage.foldername(name))[2] = 'notas');
create policy "proyectos: cambiar por clave" on storage.objects for update to anon
  using (bucket_id = 'proyectos' and (storage.foldername(name))[1] = (select public.proyecto_actual()::text) and (storage.foldername(name))[2] = 'notas')
  with check (bucket_id = 'proyectos' and (storage.foldername(name))[1] = (select public.proyecto_actual()::text) and (storage.foldername(name))[2] = 'notas');
create policy "proyectos: borrar por clave" on storage.objects for delete to anon
  using (bucket_id = 'proyectos' and (storage.foldername(name))[1] = (select public.proyecto_actual()::text) and (storage.foldername(name))[2] = 'notas');

-- 3. La tabla de proyectos (hashes de las claves) no se lee ni se toca desde la API: se deja explícito.
drop policy if exists "sin acceso desde la API" on public.proyectos;
create policy "sin acceso desde la API" on public.proyectos as restrictive for all to anon, authenticated using (false) with check (false);

notify pgrst, 'reload schema';
