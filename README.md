# Academia Numen — CRM Frontend (MVP)

## Arranque

Requiere Node.js 20 o superior. Iniciar el backend antes.

```bash
cp .env.example .env.local
npm install
npm run dev
```

Abrir http://localhost:3000. Ingresar con el usuario administrador definido en `.env` del backend.

Incluye login, dashboard, leads, notas, asignación, pipeline visual, cursos y usuarios. **No** incluye aún interfaces de ventas, pagos, mensajería, IA ni automatizaciones reales. La sesión se guarda en `sessionStorage` para facilitar el prototipo; antes de producción debe migrarse a un patrón seguro con cookies HttpOnly/BFF, CSRF y políticas de sesión.
