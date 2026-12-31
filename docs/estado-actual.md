# Estado actual del proyecto

Actualizado el 31 de diciembre de 2026. Es el único resumen vigente; los registros anteriores están en [historial](historial/README.md).

## Situación

La aplicación está en [producción](https://requerimientos-hub.vercel.app), con Next.js 16, Node.js 26 LTS y dependencias al día. Vercel publica cada cambio de `main`. El responsable probó la aplicación con cuentas reales el 31 de diciembre de 2026, antes de la última entrega, sin incidencias.

## Última entrega

- **Categorías y subcategorías:** administradores y agentes usan la misma pantalla (`src/components/catalog/`). Solo la administración elige área y cambia el orden.
- **Archivos grandes:** el formulario de tickets y la lista de tickets de proveedores se dividieron en componentes más pequeños.
- **Usuarios y ajustes generales:** validación con Zod. Un administrador no puede cambiar su propio rol, y la base de conocimiento solo admite enlaces `http` o `https`.
- **Áreas de atención:** el código (TSI, DIF, FED) ya no se puede cambiar y solo se admiten esos tres.
- **Validaciones:** horarios, áreas y proveedores comparten los esquemas de `src/lib/validation/schemas.ts`.
- **Limpieza:** se retiraron un gráfico, funciones sin uso y los scripts de la puesta en marcha.

Sin migraciones ni cambios de datos. La entrega anterior está en [Revisión general](historial/dev/2026-12-31-revision-general.md).

## Pendientes

| Tema | Qué falta |
|---|---|
| TypeScript 7 | `typescript-eslint` y `eslint-config-next` exigen una versión menor que 6.1. |
| ESLint 10 | Los complementos `import`, `react` y `jsx-a11y` aún no lo admiten. |
| FilePond 5 | `react-filepond` y sus complementos exigen una versión menor que 5. |
| pnpm 13 | Hay que cambiar `ignoredOptionalDependencies` por `overrides` con `:optional`. pnpm 10 y 11 no lo admiten y el despliegue de Vercel falla; esperar a que Vercel use pnpm 12. |
| Aviso de `unzipper` | Llega con ExcelJS y afecta a la lectura de ZIP. La aplicación solo escribe Excel. |

## Decisiones vigentes

- Sin tests automáticos ni CI: se verifica en local con tipos, ESLint y build.
- Sin despliegues de Preview.
- Sin base de desarrollo separada: se trabaja directamente con la de producción (decisión del usuario).
- Adjuntos sin límite de cantidad, con un máximo de 4 MB por archivo.
- El registro de cuentas se limita con la pantalla de consentimiento interna de Google; `ALLOWED_EMAIL_DOMAINS` queda vacío.
