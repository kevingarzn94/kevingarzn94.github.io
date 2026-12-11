-- Aviso del Security Advisor: public.rls_auto_enable() es SECURITY DEFINER y anon/authenticated pueden
-- ejecutarla por RPC. La crea Supabase al activar «Habilitar RLS automáticamente en tablas nuevas»: es la
-- función de un event trigger, que Postgres llama solo (no necesita el permiso EXECUTE de nadie).
-- Aquí se le quita el EXECUTE a public, anon y authenticated, después de comprobar que es lo que parece,
-- y se verifica que el RLS automático sigue funcionando. Si algo no cuadra, aborta y no cambia nada.
-- Se puede repetir. Sin secretos ni datos.

do $$
declare
  f regprocedure;
  disparadores text;
  con_rls boolean;
begin
  select p.oid::regprocedure into f
  from pg_proc p
  where p.proname = 'rls_auto_enable' and p.pronamespace = 'public'::regnamespace;

  if f is null then
    raise notice 'public.rls_auto_enable() no existe en este proyecto: no hay nada que corregir.';
    return;
  end if;
  if f::text <> 'rls_auto_enable()' then
    raise exception 'Firma inesperada: % (se esperaba rls_auto_enable() sin argumentos). No se cambia nada.', f;
  end if;
  if pg_get_function_result(f) <> 'event_trigger' then
    raise exception 'rls_auto_enable() devuelve %, no event_trigger. No se cambia nada.', pg_get_function_result(f);
  end if;
  select string_agg(evtname || ' (' || evtevent || ')', ', ') into disparadores
  from pg_event_trigger where evtfoid = f and evtenabled <> 'D';
  if disparadores is null then
    raise exception 'Ningún event trigger activo usa rls_auto_enable(). No se cambia nada.';
  end if;

  revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

  -- Prueba: una tabla nueva en public debe nacer con RLS. Se borra enseguida.
  create table public.zz_prueba_rls_auto (id int);
  select c.relrowsecurity into con_rls from pg_class c where c.oid = 'public.zz_prueba_rls_auto'::regclass;
  drop table public.zz_prueba_rls_auto;
  if not con_rls then
    raise exception 'La tabla de prueba nació SIN RLS: se deshace todo.';
  end if;
  raise notice 'OK: % es la función de %; ya no se ejecuta por RPC y el RLS automático sigue funcionando.', f, disparadores;
end $$;

-- Resultado visible en el SQL Editor.
select
  p.oid::regprocedure as funcion,
  pg_get_function_result(p.oid) as devuelve,
  (select string_agg(evtname || ' (' || evtevent || ')', ', ') from pg_event_trigger where evtfoid = p.oid and evtenabled <> 'D') as event_trigger,
  has_function_privilege('anon', p.oid, 'execute') as anon_puede_ejecutar,
  has_function_privilege('authenticated', p.oid, 'execute') as authenticated_puede_ejecutar,
  to_regclass('public.zz_prueba_rls_auto') is null as tabla_de_prueba_borrada,
  'si llegó aquí, la tabla de prueba nació con RLS' as prueba_rls
from pg_proc p
where p.proname = 'rls_auto_enable' and p.pronamespace = 'public'::regnamespace;
