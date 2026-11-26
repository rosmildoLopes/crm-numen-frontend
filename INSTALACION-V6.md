# Actualizar a Academia Numen CRM V6

La V6 incluye lo desarrollado en V4 y V5. Se puede actualizar directamente desde la versión actual. Los ZIP contienen carpetas `back` y `front`; no contienen tus archivos .env reales, bases de datos, repositorios .git ni dependencias instaladas.

## 1. Detener y respaldar

Detené ambos servidores antes de copiar archivos y respaldar la base de datos. Conservá las carpetas actuales de Work. Descomprimí ambos ZIP en una carpeta común, por ejemplo `~/Downloads/numen-v6/`, con `back/` y `front/` adentro.

Los comandos siguientes crean un respaldo fechado y copian el código sin borrar archivos locales. Ajustá la primera ruta si descomprimiste en otro lugar.

```bash
cd ~/Downloads/numen-v6
NUMEN_V6_BACKUP="$HOME/Work/respaldo-numen-pre-v6-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$NUMEN_V6_BACKUP"
rsync -a --exclude=node_modules --exclude=.next --exclude=.venv --exclude=__pycache__ ~/Work/numen-crm-backend/ "$NUMEN_V6_BACKUP/backend/"
rsync -a --exclude=node_modules --exclude=.next --exclude=.venv ~/Work/numen-crm-frontend/ "$NUMEN_V6_BACKUP/frontend/"
rsync -av --exclude='.git' --exclude='.env' --exclude='.env.*' --exclude='.venv' --exclude='*.db*' --exclude='__pycache__' --exclude='.pytest_cache' back/ ~/Work/numen-crm-backend/
rsync -av --exclude='.git' --exclude='.env' --exclude='.env.*' --exclude='node_modules' --exclude='.next' front/ ~/Work/numen-crm-frontend/
```

No usar `--delete`, ni reemplazar las carpetas completas en Finder. El respaldo contiene configuración privada: mantenerlo local. Si tu DATABASE_URL apunta a una base fuera de la carpeta del backend, respaldá también esa ubicación antes de iniciar V6. Una base SQLite con ruta relativa requiere iniciar desde el mismo directorio que usabas antes.

## 2. Instalar y verificar

En la terminal del backend:

```bash
cd ~/Work/numen-crm-backend
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pytest -q
EMAIL_DELIVERY_ENABLED=false AUTOMATION_ENABLED=false python -m uvicorn app.main:app --reload
```

En otra terminal:

```bash
cd ~/Work/numen-crm-frontend
npm ci
npm run typecheck
npm test
npm run build
npm run dev
```

El comando de inicio anterior fuerza correo y ejecución periódica desactivados durante la primera prueba, aunque tu .env tenga otros valores. La pasada manual de Comunicaciones sigue disponible. Cuando quieras habilitar los valores de tu .env, detené el servidor y ejecutá `python -m uvicorn app.main:app --reload` sin esos prefijos.

Frontend: http://localhost:3000. API: http://localhost:8000/docs. Continuá con tus usuarios actuales. El primer inicio crea las tablas nuevas que falten y conserva los registros existentes.

Python 3.12 y Node 22 son los entornos de referencia. Para una instalación nueva, crear el entorno virtual y copiar .env.example a .env antes de configurar credenciales; no copiarlo sobre tu .env existente.

## 3. Configurar las secuencias en modo local

Agregar al .env del backend, manteniendo el resto de tus valores:

```dotenv
PUBLIC_CRM_URL=http://localhost:3000
EMAIL_DELIVERY_ENABLED=false
```

Reiniciar el backend. Esto permite probar creación, activación, inscripción, cola y baja sin enviar correos. Si no configurás PUBLIC_CRM_URL, se pueden crear y previsualizar borradores, pero no activarlos ni generar nuevos pasos de envío.

Para una prueba manual controlada, podés mantener AUTOMATION_ENABLED=false y usar **Comunicaciones → Ejecutar ahora**. Con AUTOMATION_ENABLED=true, la revisión periódica funciona mientras el backend esté encendido, usando el intervalo configurado previamente.

## 4. Recorrido de prueba

1. Crear un lead de prueba con estado Recibido o Pendiente.
2. Entrar en Secuencias de email, crear uno o más pasos y guardar el borrador.
3. Elegir un lead en Vista previa y revisar el contenido sin enviar.
4. Activar la secuencia.
5. Entrar en Preferencias y seguimiento, seleccionar el lead y registrar una autorización de prueba con origen y constancia. En datos reales, registrar únicamente autorizaciones efectivamente obtenidas.
6. Incorporarlo a la secuencia. Solo se permite una secuencia en curso por dirección de email.
7. Ejecutar una pasada desde Comunicaciones. El primer paso queda en cola si ya venció su espera. Con SMTP desactivado no avanza al siguiente.
8. Revisar el mensaje en Comunicaciones. Su enlace de baja lleva a una pantalla de confirmación; al confirmar, el paso pendiente se cancela y la participación queda detenida.
9. En Tareas y agenda, crear una tarea pendiente y usar Reprogramar para cambiar la fecha. Revisar el historial de actividad del lead.

La creación/edición/pausa de secuencias requiere permiso communications.manage (super_admin, admin, direccion_administrativa y marketing). Los vendedores pueden consultar preferencias e incorporar o detener secuencias únicamente en leads de su cartera. Los roles de solo lectura no pueden registrar autorizaciones ni inscribir interesados.

## 5. Antes de utilizar correo real

Configurar SMTP y probar con destinatarios controlados. Mantener EMAIL_DELIVERY_ENABLED=false hasta terminar esa comprobación. Para envíos a personas fuera de tu computadora, PUBLIC_CRM_URL debe ser una dirección pública accesible del frontend: localhost no les permitirá solicitar la baja. El frontend debe poder comunicarse con la API desde el navegador del destinatario. No se publicó ningún servidor como parte de esta entrega.

Antes de habilitar envío, revisar también la cola de V4/V5: los mensajes anteriores que continúen pendientes pueden procesarse. No se realiza inscripción masiva automática al actualizar.

Un estado enviado indica aceptación por SMTP, no llegada al buzón. Ante una entrega incierta, revisar al proveedor antes de reintentar. Los mensajes en proceso de envío no pueden retirarse retroactivamente por una baja o una pausa. Los tokens de baja vencen a los 90 días; tras vencer, el destinatario debe solicitar la baja al equipo. Los tokens y los enlaces completos de mensajes no deben publicarse.

Las secuencias se detienen por respuestas registradas dentro del CRM; no hay lectura automática del buzón ni de WhatsApp. No se reinician participaciones detenidas ni completas. Para un seguimiento diferente se crea otra secuencia, con autorización vigente y estado del lead elegible.

El bloqueo total por email se aplica también a registros duplicados y futuros leads con esa misma dirección. Cambiar de email no traslada automáticamente su autorización al nuevo destinatario.

## 6. Git, recuperación y otras integraciones

Los ZIP no incluyen .git y la copia conserva los remotos y el historial. Revisar git status y los cambios antes de hacer commit/push. No se hicieron esos pasos automáticamente.

Para revertir: detener ambos servidores, guardar una copia del estado V6 y restaurar el respaldo previo. Restaurar una base antigua elimina de esa copia los movimientos posteriores al respaldo: conservar la base actual antes de hacerlo.

Docker y PostgreSQL siguen pendientes de prueba en esta entrega. La configuración Docker heredada del backend usa PostgreSQL; no apunta a tu SQLite local. La IA comercial de V5 mantiene su configuración opcional y no fue activada ni probada con un proveedor real. El campus, WhatsApp y la pasarela de pagos siguen pendientes de integración.
