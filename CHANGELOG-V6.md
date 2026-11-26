# Academia Numen CRM V6

Fecha de entrega: 20 de noviembre de 2026.

Se partió de la V5 entregada en este chat. Al comenzar se compararon los archivos de código de esa entrega con los proyectos instalados en `~/Work/numen-crm-backend` y `~/Work/numen-crm-frontend`: coincidían. La V6 se preparó en una carpeta independiente. No se reemplazó la instalación de Work, no se modificaron sus archivos de entorno y no se abrió su base de datos para estas pruebas.

## Seguimiento por secuencias

- Nueva pantalla **Secuencias de email** para perfiles con permiso de comunicaciones.
- Crear hasta ocho pasos por secuencia, con asunto, cuerpo y demora configurables. El primer paso admite cero horas; los siguientes, de una a 720 horas.
- Variables de nombre, apellido y curso, validadas con las mismas reglas de las plantillas anteriores.
- Vista previa personalizada sin generar envíos ni tokens reales de baja.
- Guardado como borrador; activación, pausa y reanudación. Pausar conserva los mensajes pendientes, pero impide su entrega mientras dure la pausa.
- La primera espera cuenta desde la inscripción. Las posteriores se calculan desde la aceptación del paso anterior por SMTP, no desde una fecha teórica. Si el backend estuvo apagado, no se envían todos los pasos vencidos de golpe.
- El avance requiere aceptación por SMTP. Un correo todavía en cola, fallido o en revisión no permite pasar al siguiente paso.
- Registro único por paso y participación para evitar crear el mismo mensaje en ejecuciones repetidas.
- Máximo de 100 pasos nuevos en cola por ejecución y cinco intentos SMTP por ejecución, compartidos con los emails anteriores.
- Las secuencias con participantes conservan sus pasos sin cambios. Para otra versión del contenido se crea una nueva secuencia.
- Una sola participación en curso por email, incluso si ese email tiene varios leads o la secuencia está pausada. Un mismo lead no vuelve a participar en la misma secuencia, aunque la haya completado o detenido.

## Preferencias, autorizaciones y baja

- Nueva pantalla **Preferencias y seguimiento**, accesible también desde el detalle del lead.
- Estado inicial sin autorización registrada para todos los destinatarios existentes; no se presume consentimiento por tener un registro en el CRM.
- Autorización para secuencias, origen del cambio y constancia obligatoria al registrar una autorización.
- Bloqueo opcional de todos los emails del CRM, incluyendo bienvenida y seguimiento pendiente.
- Preferencias compartidas por dirección de email normalizada y registro histórico de cambios.
- Inscripción explícita en secuencias activas, con validación de acceso al lead, autorización, ausencia de bloqueo y estado comercial elegible.
- Detención por registro de respuesta, cierre comercial, compra confirmada, cambio del email, baja o acción manual.
- Cancelación de mensajes de secuencia pendientes, fallidos o en revisión cuando se detiene la participación. No se puede retirar un mensaje ya en proceso de entrega a SMTP.
- Cada email de secuencia incorpora un enlace individual de baja. El token es aleatorio, se guarda como hash en una tabla separada y vence a los 90 días.
- Pantalla de baja sin inicio de sesión. Abrir el enlace muestra una confirmación: el cambio se realiza mediante POST al confirmarla, para evitar bajas causadas solamente por un escáner de enlaces.
- La baja pública retira la autorización, bloquea los emails y detiene las secuencias de esa dirección. Repetir la misma confirmación no duplica el evento.
- Antes de cada intento de entrega se vuelven a revisar las condiciones del destinatario y de la secuencia.

La autorización registrada es una constancia operativa, no una verificación independiente de que el destinatario la otorgó. El sistema no ofrece una garantía de cumplimiento legal ni de entrega en buzón.

## Convivencia con V5

El correo de seguimiento único de V5 se cancela al inscribir al lead en una secuencia. No se reinicia después de completar o detener la secuencia. Las alertas internas por falta de asignación pueden seguir generándose según sus reglas. La bienvenida conserva su función previa, salvo que la dirección esté bloqueada. Retirar solo la autorización para secuencias no equivale a bloquear todos los emails; el bloqueo es un control separado. La baja pública sí activa ambos.

Las respuestas no se detectan desde un buzón externo: hay que registrar el contacto o actualizar el estado en el CRM. La lectura automática de email y WhatsApp sigue pendiente de integración.

## Agenda

- Reprogramar tareas pendientes desde la agenda, sin crear otra tarea.
- Validación de zona horaria y conservación de la fecha en UTC.
- Nueva revisión de recordatorio: una tarea reprogramada puede generar un aviso al vencer su nueva fecha, sin repetirlo en cada ejecución.
- Registro del cambio de fecha en la actividad del lead.
- Respeto de los permisos y de la cartera del vendedor. Las tareas finalizadas o canceladas deben reabrirse antes de reprogramarlas.

## Compatibilidad y entrega

Tablas nuevas, sin eliminar ni renombrar columnas existentes. Se mantienen las rutas V3/V4/V5. SMTP y la IA conservan sus interruptores de activación previos; las secuencias no inscriben interesados automáticamente al instalar la versión. Nueva variable opcional: PUBLIC_CRM_URL.

Se entregan backend y frontend completos, instrucciones, detalle de pruebas, captura de verificación y manifiesto de integridad.
