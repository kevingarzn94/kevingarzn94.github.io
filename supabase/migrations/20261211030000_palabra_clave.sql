-- Entrada con link limpio + palabra clave (reemplaza la clave en el link, #k=…).
-- · La palabra se guarda solo como hash lento con sal (pgcrypto, crypt + bf), normalizada: minúsculas, sin tildes,
--   sin espacios, guiones ni puntos. Mínimo 8 letras.
-- · entrar(ruta, palabra) devuelve un token de sesión largo y aleatorio; en la base va solo su SHA-256, con
--   vencimiento a 90 días. El token viaja en la cabecera x-clave: RLS y Storage siguen igual.
-- · Límite: 10 fallos por proyecto en 15 minutos; después responde «espera». Se registra cada intento (cuándo y
--   si acertó), nunca lo que se escribió.
-- · Cambiar la palabra (admin_palabra, solo con la llave secreta) cierra todas las sesiones.
-- · La clave del link (clave_hash) se elimina: los links con #k= dejan de abrir.
-- Se ejecuta después de las tres anteriores. Sin secretos ni datos; se puede repetir.

create extension if not exists pgcrypto with schema extensions;

-- ── Palabra, sesiones e intentos ────────────────────────────────────────────
alter table public.proyectos add column if not exists palabra_hash text check (palabra_hash ~ '^\$2[abxy]\$\d\d\$.{53}$');
alter table public.proyectos add column if not exists palabra_cambiada timestamptz;

create table if not exists privado.sesiones (
  proyecto_id uuid not null references public.proyectos(id) on delete cascade,
  token_hash text not null check (token_hash ~ '^[0-9a-f]{64}$'),
  creada timestamptz not null default now(),
  vence timestamptz not null,
  primary key (proyecto_id, token_hash)
);
create table if not exists privado.intentos (
  proyecto_id uuid not null references public.proyectos(id) on delete cascade,
  id bigint generated always as identity,
  cuando timestamptz not null default now(),
  acierto boolean not null,
  bloqueado boolean not null default false,
  primary key (proyecto_id, id)
);
alter table privado.sesiones enable row level security;
alter table privado.intentos enable row level security;
drop policy if exists "sin acceso desde la API" on privado.sesiones;
drop policy if exists "sin acceso desde la API" on privado.intentos;
create policy "sin acceso desde la API" on privado.sesiones as restrictive for all to anon, authenticated using (false) with check (false);
create policy "sin acceso desde la API" on privado.intentos as restrictive for all to anon, authenticated using (false) with check (false);
revoke all on privado.sesiones, privado.intentos from public, anon, authenticated;
grant all on privado.sesiones, privado.intentos to service_role;

-- Normalización única (la misma en el navegador y en los scripts): «Dos Palabras» = «dos-palabras» = «dospalabras».
create or replace function privado.normalizar(p text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(normalize(lower(coalesce(p, '')), NFD), '[̀-ͯ]', '', 'g'), '[[:space:].-]', '', 'g')
$$;
revoke all on function privado.normalizar(text) from public;
grant execute on function privado.normalizar(text) to service_role;

-- ── Proyecto de la petición: ahora por sesión vigente ───────────────────────
create or replace function privado.proyecto_por_clave() returns uuid
language sql stable security definer set search_path = '' as $$
  select s.proyecto_id from privado.sesiones s
  where length(public.clave_enviada()) >= 32
    and s.token_hash = encode(sha256(convert_to(public.clave_enviada(), 'UTF8')), 'hex')
    and s.vence > now()
  limit 1
$$;
alter table public.proyectos drop column if exists clave_hash;

-- ── Entrar ──────────────────────────────────────────────────────────────────
create or replace function privado.entrar(p_ruta text, p_palabra text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_pid uuid;
  v_hash text;
  v_fallos int;
  v_token text;
  v_vence timestamptz;
begin
  select id, palabra_hash into v_pid, v_hash from public.proyectos where ruta = p_ruta;
  if v_pid is null or v_hash is null then
    perform extensions.crypt('x', extensions.gen_salt('bf', 10)); -- mismo tiempo de respuesta
    return json_build_object('estado', 'no');
  end if;
  select count(*) into v_fallos from privado.intentos
  where proyecto_id = v_pid and not acierto and not bloqueado and cuando > now() - interval '15 minutes';
  if v_fallos >= 10 then
    insert into privado.intentos (proyecto_id, acierto, bloqueado) values (v_pid, false, true);
    return json_build_object('estado', 'espera');
  end if;
  if extensions.crypt(privado.normalizar(p_palabra), v_hash) = v_hash then
    v_token := translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/=', '-_');
    v_vence := now() + interval '90 days';
    insert into privado.sesiones (proyecto_id, token_hash, vence)
    values (v_pid, encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), v_vence);
    insert into privado.intentos (proyecto_id, acierto) values (v_pid, true);
    delete from privado.sesiones where vence < now();
    delete from privado.intentos where cuando < now() - interval '7 days';
    return json_build_object('estado', 'ok', 'token', v_token, 'vence', v_vence);
  end if;
  insert into privado.intentos (proyecto_id, acierto) values (v_pid, false);
  return json_build_object('estado', 'no');
end $$;
revoke all on function privado.entrar(text, text) from public;
grant execute on function privado.entrar(text, text) to anon, service_role;

-- Salir: cierra solo la sesión de quien lo pide.
create or replace function privado.salir() returns void
language sql volatile security definer set search_path = '' as $$
  delete from privado.sesiones
  where token_hash = encode(sha256(convert_to(coalesce(public.clave_enviada(), ''), 'UTF8')), 'hex')
$$;
revoke all on function privado.salir() from public;
grant execute on function privado.salir() to anon, service_role;

-- Envolturas mínimas expuestas por la API (security invoker).
create or replace function public.entrar(p_ruta text, p_palabra text) returns json
language sql volatile security invoker set search_path = '' as $$ select privado.entrar(p_ruta, p_palabra) $$;
revoke all on function public.entrar(text, text) from public;
grant execute on function public.entrar(text, text) to anon, service_role;
create or replace function public.salir() returns void
language sql volatile security invoker set search_path = '' as $$ select privado.salir() $$;
revoke all on function public.salir() from public;
grant execute on function public.salir() to anon, service_role;

-- ── Administración (solo la llave secreta: service_role) ────────────────────
-- Fija o cambia la palabra: guarda el hash lento, cierra todas las sesiones y borra los intentos.
create or replace function public.admin_palabra(p_ruta text, p_palabra text) returns json
language plpgsql volatile security invoker set search_path = '' as $$
declare v_norm text := privado.normalizar(p_palabra); v_pid uuid; v_cerradas int;
begin
  if length(v_norm) < 8 then
    raise exception 'La palabra clave debe tener al menos 8 letras sin contar espacios, guiones ni puntos (tiene %).', length(v_norm);
  end if;
  update public.proyectos set palabra_hash = extensions.crypt(v_norm, extensions.gen_salt('bf', 10)), palabra_cambiada = now()
  where ruta = p_ruta returning id into v_pid;
  if v_pid is null then raise exception 'No existe el proyecto %', p_ruta; end if;
  delete from privado.sesiones where proyecto_id = v_pid;
  get diagnostics v_cerradas = row_count;
  delete from privado.intentos where proyecto_id = v_pid;
  return json_build_object('ok', true, 'sesiones_cerradas', v_cerradas);
end $$;
-- Estado y limpieza para pruebas: «desde» limita a lo creado desde ese momento (lo de una prueba).
create or replace function public.admin_sesiones(p_ruta text, p_accion text, p_desde timestamptz default null) returns json
language plpgsql volatile security invoker set search_path = '' as $$
declare v_pid uuid; v_n int := 0; v_m int := 0;
begin
  select id into v_pid from public.proyectos where ruta = p_ruta;
  if v_pid is null then raise exception 'No existe el proyecto %', p_ruta; end if;
  if p_accion = 'estado' then
    return json_build_object(
      'palabra_configurada', (select palabra_hash is not null from public.proyectos where id = v_pid),
      'palabra_cambiada', (select palabra_cambiada from public.proyectos where id = v_pid),
      'sesiones_vigentes', (select count(*) from privado.sesiones where proyecto_id = v_pid and vence > now()),
      'fallos_15_min', (select count(*) from privado.intentos where proyecto_id = v_pid and not acierto and not bloqueado and cuando > now() - interval '15 minutes'),
      'intentos_total', (select count(*) from privado.intentos where proyecto_id = v_pid));
  elsif p_accion = 'vencer' then
    update privado.sesiones set vence = now() - interval '1 second' where proyecto_id = v_pid and creada >= coalesce(p_desde, '-infinity');
    get diagnostics v_n = row_count;
    return json_build_object('vencidas', v_n);
  elsif p_accion = 'intentos' then
    delete from privado.intentos where proyecto_id = v_pid and cuando >= coalesce(p_desde, '-infinity');
    get diagnostics v_m = row_count;
    return json_build_object('intentos', v_m);
  elsif p_accion = 'limpiar' then
    delete from privado.sesiones where proyecto_id = v_pid and creada >= coalesce(p_desde, '-infinity');
    get diagnostics v_n = row_count;
    delete from privado.intentos where proyecto_id = v_pid and cuando >= coalesce(p_desde, '-infinity');
    get diagnostics v_m = row_count;
    return json_build_object('sesiones', v_n, 'intentos', v_m);
  end if;
  raise exception 'Acción desconocida: %', p_accion;
end $$;
revoke all on function public.admin_palabra(text, text) from public, anon, authenticated;
revoke all on function public.admin_sesiones(text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.admin_palabra(text, text) to service_role;
grant execute on function public.admin_sesiones(text, text, timestamptz) to service_role;

notify pgrst, 'reload schema';

-- ── Verificación (resultado visible en el SQL Editor) ───────────────────────
select
  (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'proyectos' and column_name = 'clave_hash') = 0 as clave_link_eliminada,
  privado.normalizar('Dós Palábras-Ñandú. X') = 'dospalabrasnandux' as normaliza_bien,
  extensions.crypt('prueba', extensions.gen_salt('bf', 10)) like '$2a$10$%' as hash_lento_bf,
  has_function_privilege('anon', 'public.entrar(text,text)', 'execute') as anon_puede_entrar,
  not has_function_privilege('anon', 'public.admin_palabra(text,text)', 'execute') as anon_no_administra,
  not has_function_privilege('authenticated', 'public.admin_palabra(text,text)', 'execute') as authenticated_no_administra,
  not has_table_privilege('anon', 'privado.sesiones', 'select') as anon_no_ve_sesiones,
  not has_table_privilege('anon', 'privado.intentos', 'select') as anon_no_ve_intentos,
  (select count(*) from public.proyectos where palabra_hash is not null) as proyectos_con_palabra;
