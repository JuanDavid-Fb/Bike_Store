# BIKESTORE

Tienda web de bicicletas (proyecto didáctico SENA – ADSO). **React + Vite** (frontend) · **Node.js + Express** (backend) · **MySQL/MariaDB** (base de datos) · seguridad con **bcrypt + JWT**.

## Estructura
```
bikestore/
├── database/   schema.sql (tablas) + seed.sql (datos iniciales)
├── backend/    API REST (routes → controllers → services → repositories)
└── frontend/   Aplicación React
```

## Requisitos
Node.js 20+ y MySQL 8 (o MariaDB 10.6+).

## Instalación
1. **Base de datos**
   ```bash
   mysql -u root -p < database/schema.sql
   mysql -u root -p < database/seed.sql
   ```
2. **Backend**
   ```bash
   cd backend
   cp .env.example .env     # ajustar DB_USER, DB_PASSWORD y JWT_SECRET
   npm install
   npm run dev              # http://localhost:4000
   npm test                 # pruebas de integración de la API
   ```
3. **Frontend**
   ```bash
   cd frontend
   npm install
   npm run dev              # http://localhost:5173 (proxy /api → :4000)
   ```

## Credenciales de prueba
- Administrador: `admin@bikestore.co` / `Admin2026`
- Clientes: se registran desde la página.
- Tarjeta aprobada `4111 1111 1111 1111`; rechazada `4000 0000 0000 0002`. Celular terminado en `0000` = rechazo.

## Seguridad
Contraseñas con bcrypt (bcryptjs, algoritmo bcrypt, 10 rondas) · JWT con expiración · rol verificado en BD en cada petición · consultas parametrizadas · helmet, CORS y límite de intentos · carga de imágenes validada (JPG/PNG/WEBP ≤ 5 MB) · enlace de recuperación de un solo uso, 15 min, guardado como hash SHA-256.

## Recuperación de contraseña
Con SMTP configurado en `.env` se envía el correo. Sin SMTP y con `EXPONER_ENLACE_DEV=true` el enlace se muestra en pantalla (solo desarrollo; ponerlo en `false` en producción).

## Contenido de la tienda
8 bicicletas con ficha técnica (componentes, materiales, aptitud por terreno, tallas, descuentos), 13 accesorios (cascos, protección, guantes, luces, candado, hidratación, herramientas) y **taller** con agenda de citas (tabla `cita`).

## Historias de usuario cubiertas
HU-01/02 catálogo y filtros · HU-03/04/05 registro, ingreso, recuperación · HU-06…09 carrito, pago simulado y comprobante · HU-10…12 administración de productos y usuarios · HU-13 dashboard e informes Excel/PDF.
