# Actualizar Academia Numen CRM a V5

Los dos ZIP contienen proyectos completos en carpetas `back` y `front`. No incluyen contraseñas, archivos `.env` reales, bases de datos, historial `.git`, dependencias instaladas ni compilaciones temporales.

## Actualización de tu instalación en ~/Work

1. Detené frontend y backend con Control+C en sus terminales. Conservá ambos proyectos actuales.
2. Descomprimí los dos ZIP en una misma carpeta, por ejemplo `~/Downloads/numen-v5/`. Dentro deben quedar `back/` y `front/`.
3. Abrí Terminal y ejecutá lo siguiente. Ajustá únicamente la primera ruta si descomprimiste en otro lugar.

```bash
cd ~/Downloads/numen-v5
mkdir -p ~/Work/respaldo-numen-pre-v5
rsync -a --exclude=node_modules --exclude=.next --exclude=.venv --exclude=__pycache__ ~/Work/numen-crm-backend/ ~/Work/respaldo-numen-pre-v5/backend/
rsync -a --exclude=node_modules --exclude=.next --exclude=.venv ~/Work/numen-crm-frontend/ ~/Work/respaldo-numen-pre-v5/frontend/
rsync -av --exclude='.git' --exclude='.env' --exclude='.env.*' --exclude='.venv' --exclude='*.db*' --exclude='__pycache__' --exclude='.pytest_cache' back/ ~/Work/numen-crm-backend/
rsync -av --exclude='.git' --exclude='.env' --exclude='.env.*' --exclude='node_modules' --exclude='.next' front/ ~/Work/numen-crm-frontend/
```

No usar `--delete`. La copia conserva `.git`, los remotos GitHub, `.env`, `.env.local` y la base SQLite actual. El respaldo contiene configuración privada: mantenerlo local. Los Python de backend que estaban por error en el frontend pueden permanecer allí sin intervenir en Next.js; no forman parte del ZIP V5.

4. En una terminal:

```bash
cd ~/Work/numen-crm-backend
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pytest -q
python -m uvicorn app.main:app --reload
```

5. En otra terminal:

```bash
cd ~/Work/numen-crm-frontend
npm ci
npm run typecheck
npm test
npm run build
npm run dev
```

6. Abrí http://localhost:3000 e ingresá con tu usuario existente. La API está en http://localhost:8000/docs. El primer inicio crea solamente las tablas nuevas que faltan y las plantillas predeterminadas. No reemplaza usuarios, contraseña, leads, notas, cursos, ventas ni eventos existentes. Usá la misma DATABASE_URL de V3 y el mismo directorio del backend; una ruta SQLite relativa depende de ese directorio.

## Funciones nuevas

Después de actualizar, aparecen Tareas y agenda, Contactos, Métricas, Importar y duplicados, Reglas comerciales y Asistente IA según los permisos del usuario.

En Reglas comerciales se puede activar reparto automático y ajustar el plazo. Si no hay vendedores activos, no se asigna ningún lead. Al activar reparto, los leads distribuidos dejan de cumplir la condición de escalación sin asignación. Los supervisores pueden administrar las reglas y las tareas.

Para importar: CSV UTF-8 separado por comas, cabecera `first_name,email`. Opcionales: `last_name,phone,source,course_id`. Primero Vista previa, después Importar filas válidas. Las filas inválidas y los emails repetidos se omiten, no se sobrescriben. No se envían emails por la importación. La importación es parcial por filas válidas: revisar el informe para conocer qué se creó.

Para tareas: seleccionar un lead y fecha/hora local del navegador. Los vendedores pueden crear tareas para sí mismos sobre sus leads; un administrador o supervisor puede crear tareas para el vendedor asignado. La fecha enviada debe incluir zona horaria en la API. Las notificaciones de vencimiento se generan cuando corre el trabajador; no hay avisos del sistema operativo.

## Asistente IA opcional

Funciona sin campus, pero necesita internet y una cuenta del proveedor configurada. En `.env` del backend, agregar las siguientes variables sin publicar la clave en Git:

```dotenv
AI_ENABLED=false
OPENAI_API_KEY=
OPENAI_MODEL=
AI_DAILY_CALL_LIMIT=20
```

Definir una clave válida y un modelo disponible en la cuenta que admita Responses y salida JSON estructurada; después cambiar AI_ENABLED a true y reiniciar el backend. No se preseleccionó un modelo ni se probaron credenciales reales. La clave nunca lleva prefijo NEXT_PUBLIC_.

La pantalla permite seleccionar lead y pegar la consulta. Antes de generar muestra qué datos se enviarán a OpenAI y pide confirmarlo. El resultado es un borrador que se puede editar y guardar como nota. No se envía al interesado. Cada usuario tiene un máximo de solicitudes por día UTC; los intentos fallidos también cuentan. Configurar límites y alertas de presupuesto en la cuenta del proveedor además del límite de llamadas del CRM. No se promete un costo fijo.

## Automatizaciones y correo

Con tu `.env` actual funcionan los valores predeterminados:

```dotenv
AUTOMATION_ENABLED=true
AUTOMATION_POLL_SECONDS=60
EMAIL_DELIVERY_ENABLED=false
EMAIL_MAX_ATTEMPTS=3
```

La ejecución automática necesita que el backend permanezca encendido. No es una automatización del sistema operativo. Se puede ejecutar una pasada manual desde Comunicaciones; el reparto manual está en Reglas comerciales. Los leads recibidos o pendientes de contacto sin vendedor se escalan una vez al cumplir el umbral configurado (12 horas por defecto); la revisión periódica puede introducir aproximadamente un intervalo de demora.

Para correo real, configurar en el `.env` del backend:

```dotenv
SMTP_HOST=smtp.tu-proveedor.com
SMTP_PORT=587
SMTP_USER=tu_usuario
SMTP_PASSWORD=tu_clave
SMTP_FROM=crm@tu-dominio.com
SMTP_STARTTLS=true
EMAIL_DELIVERY_ENABLED=true
```

Reiniciá el backend después de cambiar configuración. Antes de habilitar envío, revisá destinatarios y mensajes pendientes en Comunicaciones: también se procesan los emails de bienvenida V3 que sigan en cola. Máximo cinco correos por pasada, en orden de ID. SMTP en puerto 465 con TLS implícito no está implementado; usar STARTTLS según el proveedor.

`sent` indica aceptación por el servidor SMTP, no entrega al buzón. `review` significa resultado incierto o interrupción: comprobar el proveedor antes de reintentar para evitar duplicados. `failed` requiere revisar configuración/destinatario y reintentar explícitamente. Hay un máximo de tres intentos por mensaje por defecto. Un ID estable ayuda a rastrear el correo, pero SMTP no garantiza entrega exactamente una vez.

Permisos de comunicaciones: super_admin, admin, direccion_administrativa y marketing. Las notificaciones de 12 horas llegan a usuarios activos que pueden asignar leads. Cada vendedor ve únicamente sus notificaciones y leads asignados.

## Instalación nueva

Backend: Python 3.12, crear `.venv`, instalar `requirements.txt`, copiar `.env.example` a `.env`, definir JWT_SECRET y credenciales administrativas y ejecutar Uvicorn. Frontend: Node 22 recomendado, `npm ci`, copiar `.env.example` a `.env.local`, compilar y ejecutar. No copiar los ejemplos sobre tus `.env` existentes. Los valores administrativos se usan para crear un usuario solo si su email no existe.

La configuración Docker de backend heredada usa PostgreSQL y requiere un `.env`; no apunta a tu SQLite local. No fue probada con Docker en esta entrega. La instalación local descrita arriba mantiene SQLite. El frontend Docker incorpora NEXT_PUBLIC_API_URL durante la compilación; debe ser una URL alcanzable por el navegador del usuario.

## Git y recuperación

Los ZIP no incluyen `.git`; al copiar sobre los repositorios existentes se mantiene todo el historial. Revisá `git status` y el diff antes de guardar y subir los cambios. No se hizo commit ni push automáticamente.

Para volver a V3: detener servidores, conservar una copia del estado V5 y restaurar las carpetas del respaldo. Si restaurás la base previa, se pierden los registros generados después del respaldo; guardá primero la base actual. No mezclar una restauración de datos antigua con nuevos registros sin revisar.

Ver `PRUEBAS-V5.md` para las verificaciones efectivamente ejecutadas y sus límites.
