# Supabase · espacios privados de proyecto

Base de datos de los espacios privados (`kevingarzon.com/<Ruta>/` + palabra clave). Este directorio solo tiene el esquema: **ni secretos ni datos**.

## Cómo funciona el acceso

- No hay cuentas. Se entra con el link limpio (`/<Ruta>/`) y la **palabra clave** del proyecto, que eligen Paula y Kevin.
- La palabra se valida normalizada: minúsculas, sin tildes y sin espacios, guiones ni puntos («Dos Palabras» = «dos-palabras» = «dospalabras»). Mínimo 8 letras. En la base queda solo un hash lento con sal (`pgcrypto`, `crypt` con `bf`), en `proyectos.palabra_hash`.
- `entrar(ruta, palabra)` devuelve un **token de sesión** largo y aleatorio. En la base va solo su SHA-256 (`privado.sesiones`), con vencimiento a 90 días. El navegador lo guarda y lo manda en la cabecera `x-clave` junto con la llave publicable (`sb_publishable_…`, pública por diseño, en `apps/portfolio/content/interno.json`).
- `proyecto_actual()` devuelve el proyecto de la sesión vigente que coincide con el token. Todas las políticas RLS y de Storage filtran por esa función.
- **Límite de intentos:** 10 fallos por proyecto en 15 minutos; después `entrar` responde «espera» («Demasiados intentos, esperen unos minutos»), incluso con la palabra correcta. Cada intento queda registrado (cuándo y si acertó), nunca lo que se escribió.
- «Salir» (menú ¿Quién eres?) cierra esa sesión en la base y borra la sesión y los datos guardados en ese navegador.
- Cambiar la palabra (`npm run interno:rotar-clave`) cierra **todas** las sesiones: todos vuelven a entrar con la nueva.
- Las funciones con privilegios (`entrar`, `salir`, `proyecto_por_clave`) viven en el esquema `privado`, que la API no expone; en `public` solo hay envolturas mínimas. `admin_palabra` y `admin_sesiones` solo las puede llamar la llave secreta.
- Sin sesión, con un token equivocado o vencido, o solo con la llave publicable, no se ve nada, tampoco el bucket.
- Fotos, referentes e imágenes de notas están en el bucket privado `proyectos`, en las rutas `<proyecto_id>/media/…` y `<proyecto_id>/notas/<id>`. Se ven con URL firmadas que caducan a las 4 horas. Desde el navegador solo se puede subir o borrar en `notas/`.
- El historial solo se agrega: no se edita ni se borra desde el navegador.

## Instalar o actualizar el esquema

1. Abrir el panel de Supabase → **SQL Editor** → **New query**.
2. Pegar y ejecutar (**Run**), en orden, cada archivo de `migrations/`:
   - `20261211000000_espacios_privados.sql`: tablas, funciones, bucket y políticas.
   - `20261211010000_politicas_rendimiento.sql`: la clave se valida una vez por consulta (`(select …)` en las políticas); la función *security definer* pasa a un esquema no expuesto (`privado`), y `proyectos` queda sin acceso explícito desde la API.
   - `20261211020000_rls_auto_sin_rpc.sql`: quita el permiso de ejecutar por RPC a `rls_auto_enable()` (la función que Supabase crea para el RLS automático), tras comprobar que es de un event trigger, y verifica que una tabla nueva sigue naciendo con RLS.
   - `20261211030000_palabra_clave.sql`: entrada con palabra clave, sesiones, límite de intentos y administración; elimina la clave del link (`clave_hash`). Termina con una fila de verificación.

   Para instalar desde cero se ejecutan todas, en orden. Cada una se puede repetir, pero una vez aplicada la 4.ª no se deben volver a correr la 1.ª ni la 2.ª (reponen la clave del link, que ya no existe).
3. Revisar **Advisors → Security** y **Advisors → Performance** en el panel: no deberían quedar avisos de estas tablas.

El proyecto se configuró sin conceder acceso automático de la API a las tablas nuevas y con RLS automática. El SQL da los permisos explícitos a `anon` y `service_role`.

## Llaves

- **Publicable** (`sb_publishable_…`): en `interno.json`; es pública.
- **Secreta** (`sb_secret_…`): solo en `.env`, como `SUPABASE_SECRET_KEY`. `.env` está en `.gitignore` y `npm run check` falla si encuentra una llave secreta en un archivo versionable o en `dist/`. Se usa solo en los scripts locales (carga, respaldo, palabra y pruebas), nunca en el navegador.
- **Palabra clave de cada proyecto**: solo en `private/interno/<ruta>/nube.json`, fuera de Git. Para fijarla o cambiarla sin tocar los datos: `npm run interno:rotar-clave` en una terminal. La pide dos veces sin mostrarla, exige 8 letras, guarda el hash en la base, cierra todas las sesiones y comprueba que entra. Nunca la imprime. Compartirla con la pareja por un canal distinto al del link.

## Scripts

- `npm run interno:carga [-- --ruta X] [--reemplazar] [--con-copia archivo.json]`: carga inicial. Sube la semilla de `private/interno/<ruta>/datos-local.json` y las imágenes de `private/interno/<ruta>/media/`. Si el proyecto ya tiene datos, no toca nada salvo con `--reemplazar`, y conviene hacer antes un respaldo.
- `npm run respaldo`: descarga datos e imágenes a `private/respaldos/<ruta>-<fecha>/`, nunca al repo. El `documento.json` se puede abrir en la vista local con «Abrir copia .json».
- `npm run interno:seguridad`: pruebas contra la base real (usa la palabra de `nube.json` sin imprimirla y borra al final las sesiones e intentos que creó).
  - La palabra entra también con mayúsculas, tildes, espacios, guiones o puntos; una equivocada no.
  - Sin sesión, con token equivocado, corto, de 31 caracteres, vencido o cerrado con «Salir», o solo con la publicable, no se lee ni se escribe nada, tampoco el bucket.
  - Con sesión se ve todo y Storage sube, firma y borra en `notas/`; pero no se tocan `proyectos`, `sesiones`, `intentos`, las funciones de administración, otro proyecto ni el historial.
  - `-- --disruptivas`: además cambia la palabra por la misma (cierra todas las sesiones) y prueba el bloqueo de 10 fallos esperando los 15 minutos. Solo antes de que el espacio esté en uso.

## Pausa del plan gratis

- Supabase pausa un proyecto gratis tras **7 días sin actividad** y avisa antes por correo. El workflow `.github/workflows/supabase-latido.yml` llama cada 3 días a `latido()`, una función que no lee ni devuelve datos y solo cuenta como actividad.
- GitHub desactiva los workflows programados de un repo sin actividad en 60 días y avisa por correo. Para reactivarlo: pestaña **Actions** → «Latido de Supabase» → **Enable workflow**. También se puede lanzar a mano con **Run workflow**.
- **Si igual se pausa:**
  1. Abrir el panel de Supabase → proyecto → **Restore project**.
  2. Esperar unos minutos. Los datos, las imágenes y las sesiones se conservan.
  3. Mientras tanto, el espacio muestra «Sin conexión» y cada persona sigue trabajando en su navegador. Al volver, se sincroniza sin pérdidas.
- Un proyecto pausado se puede restaurar desde el panel durante **1 año**. Pasado ese plazo ya no se restaura desde Studio: solo se pueden descargar el respaldo de la base y los archivos de Storage y llevarlos a un proyecto nuevo. Fuente: [Free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing) y [Upgrading](https://supabase.com/docs/guides/platform/upgrading) (consultadas el 11/12/2026). Por eso conviene correr `npm run respaldo` de vez en cuando.
