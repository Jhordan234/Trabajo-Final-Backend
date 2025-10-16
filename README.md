# 🎮 GameVerso Backend API

Backend completo para la tienda de videojuegos GameVerso.

## 🚀 Tecnologías

- **Node.js** - Entorno de ejecución
- **Express** - Framework web
- **MongoDB** - Base de datos NoSQL
- **Mongoose** - ODM para MongoDB
- **JWT** - Autenticación
- **Passport** - OAuth (Google, GitHub)
- **Stripe** - Pasarela de pagos
- **Socket.IO** - Notificaciones en tiempo real
- **Nodemailer** - Envío de emails
- **Multer** - Subida de archivos

## 📦 Instalación

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar variables de entorno

Crea un archivo `.env` en la raíz del backend con las siguientes variables:

```env
# Server
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

# MongoDB
MONGODB_URI=mongodb://localhost:27017/gameverso

# JWT
JWT_SECRET=tu_clave_secreta_super_segura
JWT_EXPIRE=7d

# Google OAuth
GOOGLE_CLIENT_ID=tu_google_client_id
GOOGLE_CLIENT_SECRET=tu_google_client_secret

# GitHub OAuth
GITHUB_CLIENT_ID=tu_github_client_id
GITHUB_CLIENT_SECRET=tu_github_client_secret

# Stripe
STRIPE_SECRET_KEY=tu_stripe_secret_key

# Email (Gmail example)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=tu_email@gmail.com
EMAIL_PASSWORD=tu_password_aplicacion

# Admin
ADMIN_EMAIL=admin@gameverso.com
ADMIN_PASSWORD=Admin123!
```

### 3. Instalar MongoDB

**Windows/Mac:**
- Descarga desde: https://www.mongodb.com/try/download/community
- Instala y ejecuta el servicio

**Linux:**
```bash
sudo apt-get install mongodb
sudo systemctl start mongodb
```

### 4. Seed de la base de datos

Este comando crea el usuario administrador y juegos de ejemplo:

```bash
npm run seed
```

### 5. Iniciar el servidor

**Desarrollo:**
```bash
npm run dev
```

**Producción:**
```bash
npm start
```

El servidor estará corriendo en: `http://localhost:5000`

## 📚 Endpoints de la API

### Autenticación (`/api/auth`)

```
POST   /register                 - Registrar usuario
POST   /login                    - Iniciar sesión
POST   /logout                   - Cerrar sesión
GET    /me                       - Obtener usuario actual
PUT    /updateprofile            - Actualizar perfil
PUT    /updatepassword           - Cambiar contraseña
POST   /forgotpassword           - Recuperar contraseña
PUT    /resetpassword/:token     - Resetear contraseña
GET    /google                   - Login con Google
GET    /github                   - Login con GitHub
```

### Juegos (`/api/games`)

```
GET    /                         - Obtener todos los juegos
GET    /featured                 - Juegos destacados
GET    /upcoming                 - Próximos lanzamientos
GET    /:id                      - Obtener juego por ID
POST   /:id/reviews              - Agregar reseña (Auth)
POST   /:id/wishlist             - Toggle wishlist (Auth)
```

### Órdenes (`/api/orders`)

```
POST   /                         - Crear orden (Auth)
GET    /myorders                 - Mis órdenes (Auth)
GET    /:id                      - Obtener orden (Auth)
POST   /create-payment-intent    - Crear intención de pago (Auth)
PUT    /:id/pay                  - Marcar como pagada (Auth)
PUT    /:id/cancel               - Cancelar orden (Auth)
```

### Carrito (`/api/cart`)

```
GET    /                         - Obtener carrito (Auth)
POST   /items                    - Agregar item (Auth)
PUT    /items/:gameId            - Actualizar cantidad (Auth)
DELETE /items/:gameId            - Eliminar item (Auth)
DELETE /                         - Vaciar carrito (Auth)
POST   /coupon                   - Aplicar cupón (Auth)
```

### Dashboard Público (`/api/dashboard`)

```
GET    /stats                    - Estadísticas públicas
GET    /upcoming                 - Juegos por lanzarse
GET    /deals                    - Ofertas especiales
GET    /new-releases             - Nuevos lanzamientos
GET    /category/:category       - Juegos por categoría
GET    /search                   - Búsqueda rápida
GET    /trends                   - Tendencias de ventas
```

### Admin (`/api/admin`) - Solo Administradores

```
# Dashboard
GET    /dashboard/stats          - Estadísticas admin
GET    /dashboard/sales-chart    - Gráfica de ventas

# Juegos
POST   /games                    - Crear juego
PUT    /games/:id                - Actualizar juego
DELETE /games/:id                - Eliminar juego
GET    /games/low-stock          - Juegos con stock bajo

# Usuarios
GET    /users                    - Listar usuarios
PUT    /users/:id/role           - Cambiar rol
PUT    /users/:id/toggle-active  - Activar/Desactivar

# Órdenes
GET    /orders                   - Listar órdenes
PUT    /orders/:id/status        - Actualizar estado

# Reportes
GET    /reports/top-games        - Top juegos vendidos
GET    /reports/categories       - Reporte de categorías
GET    /reports/revenue          - Reporte de ingresos
GET    /reports/top-customers    - Mejores clientes
```

## 🔐 Autenticación

### Local (Email/Password)

```javascript
// Register
POST /api/auth/register
{
  "username": "usuario123",
  "email": "usuario@email.com",
  "password": "password123",
  "firstName": "Juan",
  "lastName": "Pérez"
}

// Login
POST /api/auth/login
{
  "email": "usuario@email.com",
  "password": "password123"
}
```

### OAuth (Google/GitHub)

1. Redirigir usuario a: `GET /api/auth/google` o `GET /api/auth/github`
2. El usuario autoriza la aplicación
3. Callback automático con token JWT

## 💳 Integración con Stripe

### 1. Crear intención de pago

```javascript
POST /api/orders/create-payment-intent
{
  "amount": 59.99
}

// Respuesta
{
  "success": true,
  "clientSecret": "pi_xxx_secret_xxx"
}
```

### 2. Procesar pago en el frontend con Stripe.js

### 3. Confirmar pago

```javascript
PUT /api/orders/:orderId/pay
{
  "transactionId": "ch_xxx",
  "paymentIntentId": "pi_xxx"
}
```

## 🔔 Notificaciones en Tiempo Real

El backend usa Socket.IO para notificaciones en tiempo real:

```javascript
// Cliente se conecta
socket.on('connect', () => {
  console.log('Conectado al servidor');
});

// Admin se une a sala
socket.emit('join-admin', userId);

// Escuchar nuevas ventas (Admin)
socket.on('new-sale', (data) => {
  console.log('Nueva venta:', data);
});

// Escuchar stock bajo (Admin)
socket.on('low-stock', (data) => {
  console.log('Stock bajo:', data);
});
```

## 📧 Configurar Gmail para Emails

1. Habilitar "Verificación en 2 pasos" en tu cuenta de Google
2. Generar "Contraseña de aplicación":
   - Ve a: https://myaccount.google.com/apppasswords
   - Selecciona "Correo" y "Otro (nombre personalizado)"
   - Copia la contraseña generada
3. Usa esa contraseña en `EMAIL_PASSWORD` del `.env`

## 🛡️ Roles y Permisos

### Cliente
- Ver juegos
- Comprar juegos
- Gestionar carrito
- Ver órdenes propias
- Agregar reseñas
- Lista de deseos

### Administrador
- Todas las funciones de Cliente
- Crear/editar/eliminar juegos
- Ver todas las órdenes
- Gestionar usuarios
- Ver reportes y analíticas
- Recibir notificaciones de ventas

## 📊 Estructura de la Base de Datos

### Collections
- **users** - Usuarios del sistema
- **games** - Catálogo de juegos
- **orders** - Órdenes de compra
- **carts** - Carritos de compra
- **notifications** - Notificaciones
- **analytics** - Análisis y métricas

## 🐛 Debugging

### Ver logs en desarrollo
```bash
npm run dev
```

### Verificar conexión MongoDB
```bash
mongo
> show dbs
> use gameverso
> show collections
```

### Probar endpoints con Postman/Insomnia
Importa la colección de Postman (próximamente)

## 📝 Notas Importantes

1. **No subir `.env` al repositorio**
2. Cambiar `JWT_SECRET` en producción
3. Configurar CORS correctamente para producción
4. Usar HTTPS en producción
5. Configurar rate limiting para evitar abusos
6. Hacer backups regulares de MongoDB

## 🤝 Contribución

1. Fork el proyecto
2. Crea tu rama (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add: AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto es privado y confidencial.

## 👥 Soporte

Para soporte, contacta a: support@gameverso.com

---

**Desarrollado con 💜 por el equipo de GameVerso**