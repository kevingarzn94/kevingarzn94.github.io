# Supabase · espacios privados de proyecto

Base de datos de los espacios privados (`/<Ruta>/#k=…`). Este directorio solo tiene el esquema: **ni secretos ni datos**.

## Cómo funciona el acceso

- No hay cuentas. Cada proyecto tiene una clave larga y aleatoria que va en el link después de `#` (lo que va tras `#` no viaja al servidor web).
- El navegador manda la clave en la cabecera `x-clave` junto con la llave publicable (`sb_publishable_…`, pública por diseño, en `apps/portfolio/content/interno.json`).
- La base guarda solo el hash SHA-256 de la clave (`proyectos.clave_hash`). La función `proyecto_actual()` devuelve el proyecto cuyo hash coincide con la clave enviada. Todas las políticas RLS filtran por esa función.
- Sin clave, con una clave equivocada o solo con la llave publicable, no se ve nada, tampoco el bucket.
- Fotos, referentes e imágenes de notas están en el bucket privado `proyectos`, en las rutas `<proyecto_id>/media/…` y `<proyecto_id>/notas/<id>`. Se ven con URL firmadas que caducan a las 4 horas. Desde el navegador solo se puede subir o borrar en `notas/`.
- El historial solo se agrega: no se edita ni se borra desde el navegador.

## Instalar o actualizar el esquema

1. Abrir el panel de Supabase → **SQL Editor** → **New query**.
2. Pegar y ejecutar (**Run**), en orden, cada archivo de `migrations/`:
   - `20261211000000_espacios_privados.sql`: tablas, funciones, bucket y políticas.
   - `20261211010000_politicas_rendimiento.sql`: la clave se valida una vez por consulta (`(select …)` en las políticas); la función *security definer* pasa a un esquema no expuesto (`privado`), y `proyectos` queda sin acceso explícito desde la API.
   - `20261211020000_rls_auto_sin_rpc.sql`: quita el permiso de ejecutar por RPC a `rls_auto_enable()` (la función que Supabase crea para el RLS automático), tras comprobar que es de un event trigger, y verifica que una tabla nueva sigue naciendo con RLS.

   Se pueden ejecutar más de una vez sin problema.
3. Revisar **Advisors → Security** y **Advisors → Performance** en el panel: no deberían quedar avisos de estas tablas.

El proyecto se configuró sin conceder acceso automático de la API a las tablas nuevas y con RLS automática. El SQL da los permisos explícitos a `anon` y `service_role`.

## Llaves

- **Publicable** (`sb_publishable_…`): en `interno.json`; es pública.
- **Secreta** (`sb_secret_…`): solo en `.env`, como `SUPABASE_SECRET_KEY`. `.env` está en `.gitignore` y `npm run check` falla si encuentra una llave secreta en un archivo versionable o en `dist/`. Se usa solo en los scripts locales (carga y respaldo), nunca en el navegador.
- **Clave de cada proyecto**: en `private/interno/<ruta>/nube.json`, fuera de Git. Para cambiarla sin tocar los datos: `npm run interno:rotar-clave`. Guarda la nueva en ese archivo, cambia el hash en la base y comprueba que la anterior ya no abre nada; solo muestra los últimos 4 caracteres.

## Scripts

- `npm run interno:carga [-- --ruta X] [--reemplazar] [--con-copia archivo.json]`: carga inicial. Sube la semilla de `private/interno/<ruta>/datos-local.json` y las imágenes de `private/interno/<ruta>/media/`. Si el proyecto ya tiene datos, no toca nada salvo con `--reemplazar`, y conviene hacer antes un respaldo.
- `npm run respaldo`: descarga datos e imágenes a `private/respaldos/<ruta>-<fecha>/`, nunca al repo. El `documento.json` se puede abrir en la vista local con «Abrir copia .json».
- `npm run interno:seguridad`: pruebas contra la base real.
  - Sin clave, con clave equivocada o solo con la publicable no se lee ni se escribe nada, tampoco el bucket.
  - La URL firmada caduca.
  - Con la clave correcta se ve todo, pero no se toca la tabla `proyectos`, otro proyecto ni el historial.

## Pausa del plan gratis

- Supabase pausa un proyecto gratis tras **7 días sin actividad** y avisa antes por correo. El workflow `.github/workflows/supabase-latido.yml` llama cada 3 días a `latido()`, una función que no lee ni devuelve datos y solo cuenta como actividad.
- GitHub desactiva los workflows programados de un repo sin actividad en 60 días y avisa por correo. Para reactivarlo: pestaña **Actions** → «Latido de Supabase» → **Enable workflow**. También se puede lanzar a mano con **Run workflow**.
- **Si igual se pausa:**
  1. Abrir el panel de Supabase → proyecto → **Restore project**.
  2. Esperar unos minutos. Los datos y las imágenes se conservan.
  3. Mientras tanto, el espacio muestra «Sin conexión» y cada persona sigue trabajando en su navegador. Al volver, se sincroniza sin pérdidas.
- Un proyecto pausado se puede restaurar desde el panel durante **1 año**. Pasado ese plazo ya no se restaura desde Studio: solo se pueden descargar el respaldo de la base y los archivos de Storage y llevarlos a un proyecto nuevo. Fuente: [Free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing) y [Upgrading](https://supabase.com/docs/guides/platform/upgrading) (consultadas el 11/12/2026). Por eso conviene correr `npm run respaldo` de vez en cuando.
