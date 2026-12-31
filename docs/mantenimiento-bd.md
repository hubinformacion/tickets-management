# Mantenimiento seguro de la base de datos

La aplicación sigue usando `DATABASE_URL`. Los scripts de mantenimiento no la aceptan como destino implícito y no cargan `.env.local` para decidir dónde ejecutarse. La configuración por defecto de Drizzle no contiene credenciales y permite preparar SQL sin conectarse.

## Comportamiento por defecto

- `setup`, `db:push`, `db:seed` y `db:studio` terminan con error si no reciben una ejecución local confirmada.
- El seed de FED aplica el mismo control incluso si se invoca directamente con `tsx`.
- `db:drop` y `db:reset` están retirados. No contienen una ruta de ejecución que borre esquema, tickets ni historial, aunque se solicite `--execute`.
- Los scripts de la puesta en marcha (importación de la base anterior, backfill de historial y limpieza de FED) se retiraron el 31 de diciembre de 2026. Siguen disponibles en el historial de Git.
- `--dry-run` muestra el alcance sin importar el cliente de BD, leer archivos de credenciales, conectarse, contar filas ni ejecutar subprocesos. Es una simulación del comando, no un diff de datos o esquema.
- Los errores del control no imprimen URLs con contraseñas. Un fallo real de mantenimiento devuelve código distinto de cero y detiene los pasos posteriores.

## Simulación sin conexión

```bash
pnpm setup --dry-run
pnpm db:push --dry-run
pnpm db:seed --dry-run
pnpm db:studio --dry-run
pnpm db:drop --dry-run
pnpm db:reset --dry-run
pnpm exec tsx src/scripts/seed-fed-categories.ts --dry-run
```

Sin argumentos o con una combinación de flags desconocida, el comando falla antes de importar el cliente de BD. `--dry-run` no se combina con `--execute`.

## Ejecución sobre una BD local nueva

Instalar dependencias por separado con `pnpm install --frozen-lockfile`. `setup` ya no instala paquetes.

Solo se admite `MAINTENANCE_DATABASE_URL` explícita con protocolo PostgreSQL, IP literal `127.0.0.1` o `[::1]`, nombre de BD y ningún parámetro de consulta o fragmento. No se admiten dominios, `localhost`, destinos remotos, sustituciones de host por query string ni entornos `NODE_ENV=production`/Vercel.

Ejemplo únicamente para una BD local nueva con datos desechables:

```bash
export MAINTENANCE_DATABASE_URL='postgresql://usuario:clave@127.0.0.1:5432/tickets_local'
pnpm setup --execute --confirm setup@127.0.0.1:5432/tickets_local
```

El formato de confirmación es `<operación>@<host>:<puerto>/<bd>`; el puerto omitido en la URL equivale a 5432. Las operaciones son `setup`, `push`, `seed`, `studio` y `seed-fed`. La confirmación de una operación no autoriza otra. El runner fija `DATABASE_URL` al destino validado antes de importar el cliente y transmite la confirmación al config local de Drizzle.

El seed principal solo se admite para una BD nueva, pues repetirlo puede duplicar categorías.

La validación comprueba el destino de la URL, no el servidor detrás de un túnel local: no apuntar estas variables a túneles o proxies hacia producción. Herramientas externas con credenciales explícitas quedan fuera del control de estos scripts.

## Base de desarrollo separada

`pnpm dev` y `pnpm start` usan la `DATABASE_URL` de `.env.local`. Si apunta a producción, cualquier prueba local modifica datos reales. Para evitarlo, usar una rama de Neon:

1. En la consola de Neon, abrir el proyecto y crear una rama desde la rama de producción, por ejemplo `desarrollo`. La rama es una copia independiente: escribir en ella no cambia producción.
2. Copiar la cadena de conexión de la rama nueva y ponerla en `DATABASE_URL` de `.env.local`. No cambiar las variables de Vercel.
3. Dejar vacío `GMAIL_REFRESH_TOKEN` en `.env.local`. Así las pruebas no envían correos a usuarios reales ni acceden a los archivos de Drive de producción; a cambio, no se pueden probar adjuntos.
4. Para probar adjuntos, usar credenciales de otra cuenta de Google y otra carpeta en `GOOGLE_DRIVE_FOLDER_ID`.

La rama copia también los datos personales, así que requiere el mismo cuidado que producción. Si se elige crearla solo con el esquema, hay que cargar datos de ejemplo aparte.

## Producción

No usar estos comandos sobre producción. Un merge o despliegue de código no autoriza operar sobre datos.

Los cambios de esquema se preparan como migraciones revisables, aditivas y compatibles con registros existentes. Usar columnas nullable o valores predeterminados cuando corresponda y comprobar datos antes de constraints nuevos. Las migraciones y backfills requieren revisión, respaldo restaurable y autorización específica; no se ejecutan como parte de un build o despliegue de código. No eliminar ni reescribir historial.
