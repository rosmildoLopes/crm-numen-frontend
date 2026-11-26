# Academia Numen — Alcance y próximas etapas

Esta referencia recoge las ideas de las capturas compartidas por el usuario. Las sugerencias de herramientas y plazos de aquella conversación no se adoptan como compromisos de compra ni fechas de entrega.

## Disponible en V5 sin conectar el campus

Usuarios y roles, cursos, leads, pipeline, notas, actividad, exportación CSV, importación con vista previa, revisión de emails duplicados, seguimiento por antigüedad configurable, reparto por carga, tareas y agenda, contactos, notificaciones, ventas con confirmación manual, métricas comerciales y plantillas de correo. Correo SMTP e IA comercial tienen integración implementada pero requieren configuración externa y prueba real.

## Requiere integración o preparación adicional

1. **Operación con datos reales:** instalar V5 en los proyectos de Work, revisar la configuración, respaldo y aceptación por los usuarios. La entrega no fue instalada automáticamente sobre los repositorios originales.
2. **Correo real:** configurar un proveedor SMTP, revisar mensajes pendientes y comprobar recepción. Las preferencias de comunicación, consentimiento y bajas de campañas necesitan una función específica antes de lanzar campañas promocionales.
3. **IA comercial real:** configurar clave, modelo compatible y controles de cuenta del proveedor; evaluar calidad con consultas aprobadas, definir presupuesto y medir resultados antes de aumentar autonomía. El límite local es por cantidad de llamadas, no por importe de facturación.
4. **WhatsApp:** cuenta/número y API oficial, recepción de mensajes, preferencias, plantillas y derivación humana. El registro manual de contactos V5 no hace esta integración.
5. **Web y captación:** conectar formularios reales, conservar procedencia y campañas, antispam y protección del punto de captura. La importación CSV no sustituye esa conexión.
6. **Pagos:** integrar proveedor, validar eventos y conciliar pagos. Actualmente la confirmación sigue siendo manual y no acredita una verificación bancaria.
7. **Campus:** inspeccionar campusback y campusfront; identificar cursos y alumnos; crear matrícula y consultar su resultado con autenticación, reintentos e idempotencia. Después, recuperar actividad y progreso académico.
8. **IA académica:** biblioteca aprobada con versiones, autores y fuentes; tutor con acceso al curso autorizado; preguntas y devoluciones con revisión docente según el caso.
9. **Retención:** actividad real del campus, alertas por inactividad, seguimiento de continuidad y recomendaciones de módulos. No se puede inferir abandono académico a partir de los leads del CRM.
10. **Producción académica:** generación de borradores de clases, materiales, evaluaciones y guiones; revisión y aprobación antes de publicar.
11. **Administración y dirección:** cuotas, conciliación, comprobantes, liquidaciones y reportes; información verificada antes de automatizar decisiones y operaciones financieras.

## Decisiones todavía abiertas

La elección de n8n, Brevo, PostHog, Power BI/Metabase u otros servicios se evaluará al definir cada conexión, evitando duplicar funciones existentes. No hay un coordinador de ocho agentes ni una automatización integral ya instalada. Las tareas de V5 usan reglas del propio backend; la IA incorporada es un asistente de borradores a solicitud del usuario.

Las métricas V5 usan la cartera y los atributos actuales del lead, no una atribución histórica de campañas o comisiones. La detección de duplicados no consolida registros. El seguimiento envía como máximo una escalación por lead y no constituye una secuencia de marketing de múltiples pasos. Cada ampliación debe conservar trazabilidad, permisos y pruebas.
