-- Espacios privados de proyecto (kevingarzon.com/<Ruta>/#k=…).
-- Sin cuentas: el link lleva una clave larga y aleatoria después de «#» (no viaja en la URL al servidor web).
-- El navegador la manda en la cabecera «x-clave»; aquí solo se guarda su hash SHA-256. Cada fila pertenece a un
-- proyecto y solo se ve o se toca si el hash de la clave enviada coincide. La llave publicable sola no ve nada.
-- Este archivo no tiene secretos ni datos: la carga inicial la hace scripts/interno-carga.mjs con la llave secreta.

-- ── Proyecto y clave ────────────────────────────────────────────────────────
create table if not exists public.proyectos (
  id uuid primary key default gen_random_uuid(),
  ruta text not null unique check (ruta ~ '^[A-Za-z0-9-]{2,40}$'),
  clave_hash text not null check (clave_hash ~ '^[0-9a-f]{64}$'),
  creado timestamptz not null default now()
);
alter table public.proyectos enable row level security;
-- Sin políticas ni permisos para anon: nadie lee esta tabla desde el navegador.

-- Clave enviada en la cabecera (PostgREST y Storage exponen las cabeceras de la petición).
create or replace function public.clave_enviada() returns text
language sql stable set search_path = '' as $$
  select nullif(coalesce(current_setting('request.headers', true), '{}')::json ->> 'x-clave', '')
$$;

-- Proyecto al que da acceso la clave enviada (null si no hay clave, es corta o no coincide).
create or replace function public.proyecto_actual() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.id from public.proyectos p
  where length(public.clave_enviada()) >= 32
    and p.clave_hash = encode(sha256(convert_to(public.clave_enviada(), 'UTF8')), 'hex')
  limit 1
$$;
revoke all on function public.proyecto_actual() from public;
grant execute on function public.clave_enviada() to anon, service_role;
grant execute on function public.proyecto_actual() to anon, service_role;

-- Latido contra la pausa por inactividad del plan gratis: no lee ni devuelve datos.
create or replace function public.latido() returns void
language plpgsql stable set search_path = '' as $$ begin end $$;
revoke all on function public.latido() from public;
grant execute on function public.latido() to anon, service_role;

-- ── Contenido ───────────────────────────────────────────────────────────────
create table if not exists public.contenido (
  proyecto_id uuid not null default public.proyecto_actual() references public.proyectos(id) on delete cascade,
  seccion text not null check (length(seccion) <= 40),
  clave text not null check (length(clave) <= 120),
  valor jsonb check (pg_column_size(valor) < 300000),
  orden integer not null default 0,
  actualizado timestamptz not null default now(),
  primary key (proyecto_id, seccion, clave)
);
create table if not exists public.notas (
  proyecto_id uuid not null default public.proyecto_actual() references public.proyectos(id) on delete cascade,
  id text not null check (length(id) <= 60),
  hilo text not null check (length(hilo) <= 120),
  orden integer not null default 0,
  datos jsonb not null check (pg_column_size(datos) < 60000),
  actualizado timestamptz not null default now(),
  primary key (proyecto_id, id)
);
create table if not exists public.historial (
  proyecto_id uuid not null default public.proyecto_actual() references public.proyectos(id) on delete cascade,
  id text not null check (length(id) <= 60),
  ambito text not null check (ambito in ('brief', 'color')),
  datos jsonb not null check (pg_column_size(datos) < 60000),
  creado timestamptz not null default now(),
  primary key (proyecto_id, id)
);
create table if not exists public.votos (
  proyecto_id uuid not null default public.proyecto_actual() references public.proyectos(id) on delete cascade,
  persona text not null check (length(persona) <= 60),
  paleta text not null check (length(paleta) <= 80),
  creado timestamptz not null default now(),
  primary key (proyecto_id, persona, paleta)
);
create table if not exists public.avances (
  proyecto_id uuid not null default public.proyecto_actual() references public.proyectos(id) on delete cascade,
  seccion text not null check (length(seccion) <= 40),
  datos jsonb not null check (pg_column_size(datos) < 60000),
  actualizado timestamptz not null default now(),
  primary key (proyecto_id, seccion)
);
create table if not exists public.fechas (
  proyecto_id uuid not null default public.proyecto_actual() references public.proyectos(id) on delete cascade,
  seccion text not null check (length(seccion) <= 40),
  datos jsonb not null check (pg_column_size(datos) < 60000),
  actualizado timestamptz not null default now(),
  primary key (proyecto_id, seccion)
);

-- ── RLS: todo por proyecto ──────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['contenido', 'notas', 'votos', 'avances', 'fechas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "por clave" on public.%I', t);
    execute format('create policy "por clave" on public.%I for all to anon using (proyecto_id = public.proyecto_actual()) with check (proyecto_id = public.proyecto_actual())', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to anon', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
-- El historial solo se agrega: no se edita ni se borra desde el navegador.
alter table public.historial enable row level security;
drop policy if exists "leer por clave" on public.historial;
drop policy if exists "agregar por clave" on public.historial;
create policy "leer por clave" on public.historial for select to anon using (proyecto_id = public.proyecto_actual());
create policy "agregar por clave" on public.historial for insert to anon with check (proyecto_id = public.proyecto_actual());
revoke all on public.historial from anon, authenticated;
grant select, insert on public.historial to anon;
grant all on public.historial to service_role;
revoke all on public.proyectos from anon, authenticated;
grant all on public.proyectos to service_role;

-- ── Fotos, referentes e imágenes de notas: bucket privado ───────────────────
-- Rutas: <proyecto_id>/media/… (fotos y referentes) y <proyecto_id>/notas/<id> (imágenes de notas).
-- Se ven con URL firmadas que caducan; sin clave válida no se puede firmar, listar, subir ni borrar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proyectos', 'proyectos', false, 6291456, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "proyectos: ver por clave" on storage.objects;
drop policy if exists "proyectos: subir por clave" on storage.objects;
drop policy if exists "proyectos: cambiar por clave" on storage.objects;
drop policy if exists "proyectos: borrar por clave" on storage.objects;
create policy "proyectos: ver por clave" on storage.objects for select to anon
  using (bucket_id = 'proyectos' and (storage.foldername(name))[1] = public.proyecto_actual()::text);
create policy "proyectos: subir por clave" on storage.objects for insert to anon
  with check (bucket_id = 'proyectos' and (storage.foldername(name))[1] = public.proyecto_actual()::text and (storage.foldername(name))[2] = 'notas');
create policy "proyectos: cambiar por clave" on storage.objects for update to anon
  using (bucket_id = 'proyectos' and (storage.foldername(name))[1] = public.proyecto_actual()::text and (storage.foldername(name))[2] = 'notas');
create policy "proyectos: borrar por clave" on storage.objects for delete to anon
  using (bucket_id = 'proyectos' and (storage.foldername(name))[1] = public.proyecto_actual()::text and (storage.foldername(name))[2] = 'notas');

notify pgrst, 'reload schema';
