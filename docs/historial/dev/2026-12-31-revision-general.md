# Revisión general, correcciones y dependencias

Integración en `main` y publicación autorizadas por el usuario el 31 de diciembre de 2026. Sin migraciones ni cambios de datos.

## Correcciones

- **Asignación:** desasignar devuelve el ticket a "Abierto" con su historial; también se puede tomar un ticket "En progreso" sin responsable. No se desasignan tickets cerrados o pendientes de validación.
- **Notificaciones:** `getNotificationRecipients()` reemplaza siete consultas repetidas y excluye agentes y observadores desactivados. El flujo antiguo de recordatorios aplica el mismo filtro.
- **Observadores:** el formulario de ticket nuevo ya no ofrece cuentas desactivadas.
- **Fechas:** hora de Lima en el correo de ticket creado, el Excel de proveedores, el aviso de límite y el panel de administración.
- **Rutas:** `revalidatePath` apunta a páginas existentes.

## Seguridad

- El HTML de los correos se limpia con `sanitize-html` y conserva el formato del editor. El contenido guardado no cambia.
- `ALLOWED_EMAIL_DOMAINS` (opcional) limita el registro de cuentas nuevas. Vacío conserva el comportamiento anterior. No afecta a cuentas existentes, que se gestionan desactivándolas. El usuario confirmó que la pantalla de consentimiento de Google es interna, por lo que no hace falta definirla.

## Dependencias

Actualizadas a la última versión compatible, incluido Next.js 16.5.3 y Googleapis 191. Se retiraron las excepciones de antigüedad del 5 de noviembre, ya innecesarias. La auditoría pasa de 13 avisos a uno.

| Paquete | Se mantiene en | Motivo |
|---|---|---|
| `typescript` | 6.0.3 | `typescript-eslint` y `eslint-config-next` exigen <6.1 |
| `eslint` | 9.39.5 | Los complementos `import`, `react` y `jsx-a11y` no admiten ESLint 10 |
| `filepond` | 4.32.12 | `react-filepond` y sus complementos exigen <5 |

Aviso restante: `unzipper` (alto), dependencia de ExcelJS. Afecta a la extracción de ZIP y la aplicación solo escribe Excel. Forzar 0.12.5 rompe el build porque requiere `@aws-sdk/client-s3`.

## Node.js 26 LTS

`engines.node` fija `26.x` en `package.json`, con prioridad sobre la configuración del proyecto en Vercel, y `@types/node` sube a 26.6.12. En Vercel, el `fetch` de Node 26 negocia HTTP/2 y deja `statusText` vacío; el código propio no usa ninguno de los dos. Si un servicio externo fallara por ese motivo, Vercel permite volver a HTTP/1.1 con `VERCEL_FETCH_DISABLE_H2=1`.

## Verificación

Tipos, ESLint y build aprobados. La aplicación compilada se ejecutó con una base local desechable y datos ficticios: 35 comprobaciones de páginas por rol, accesos, asignación e historial, más pruebas de destinatarios, dominios, limpieza de HTML y escritura de Excel.

No se probaron el acceso con Google, Gmail ni Drive reales. PostgreSQL se emuló con PGlite, que no acredita concurrencia.

## Pendiente

- Unificar las pantallas de categorías y subcategorías de administrador y agente.
