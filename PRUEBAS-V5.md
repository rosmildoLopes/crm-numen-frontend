# Verificación V5

Fecha: 13 de noviembre de 2026.

## Ejecutado

- **Backend:** `python -m pytest -q` desde back: 28 pruebas aprobadas. Incluye las 14 de V4 y 14 nuevas. Una advertencia de deprecación de Starlette/AnyIO.
- **Frontend:** `npm run typecheck` sin errores; `npm test` con 2 pruebas aprobadas; `npm run build` de Next.js 15.3.0 completado con 20 páginas estáticas contando rutas internas.
- **Navegador local:** ingreso; vista previa de CSV con una fila válida, una duplicada y una inválida; confirmación de una sola alta; creación de tarea, finalización y consulta en Completadas; registro de respuesta por teléfono; asistente IA visible como pendiente de configuración y botón deshabilitado. Todo sobre SQLite temporal. Captura del control de agenda antes del ajuste final de zona horaria: VERIFICACION-UI-V5.png.
- **Archivo:** comprobación de integridad CRC y contenido esperado de ambos ZIP.

Las nuevas pruebas de backend cubren autorización y fechas de tareas, notificaciones vencidas sin duplicación, traslado de tareas por reasignación, contactos y cancelación de seguimiento, reglas configurables, reparto equilibrado e idempotente, CSV con vista previa/errores/repetición, grupos de duplicados sin fusión, métricas con monedas separadas y restricciones de acceso, IA desactivada/autorización/cupo, contrato HTTP simulado de Responses, ampliación de esquema V4 sin perder su notificación existente y acceso del administrador heredado admin@numen.local.

La prueba de zona horaria valida que una tarea a las 15:00 de Buenos Aires (-03:00) vuelva como 18:00 UTC, y que leads, contactos, notificaciones y comunicaciones incluyan zona UTC. Después de este ajuste se volvió a ejecutar la suite completa del backend. La interfaz usa la zona horaria del navegador al presentar fechas.

## Cómo reproducir

Desde back, con Python 3.12 y requirements.txt instalados: `python -m pytest -q`. Las pruebas fuerzan SQLite temporal y desactivan SMTP/IA reales. Desde front, después de `npm ci`: `npm run typecheck`, `npm test`, `npm run build`.

En este entorno se usaron dependencias ya instaladas en los proyectos originales mediante el intérprete y un enlace local a node_modules, sin modificar esas dependencias. Los ZIP excluyen ese enlace. No se probó una instalación desde cero de dependencias.

## No ejecutado

No se llamó a OpenAI con una clave real ni se evaluó la calidad de respuestas de un modelo. Las pruebas de IA usan respuestas simuladas y no consumieron crédito. No se probó SMTP real ni recepción en buzón. Tampoco Docker, PostgreSQL, despliegue público, carga distribuida, WhatsApp, pagos de proveedor o campus. No hay una suite completa de pruebas automatizadas de navegador; la comprobación descrita fue interactiva.

No se reemplazaron los proyectos originales de Work, ni su SQLite o archivos .env; no se hizo commit ni push.
