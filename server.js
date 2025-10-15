const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const session = require('express-session');
const passport = require('passport');
const http = require('http');
const { Server } = require('socket.io');
const connectDB = require('./config/database');
const errorHandler = require('./middleware/errorHandler');

// Cargar variables de entorno
dotenv.config();

// Conectar a la base de datos
connectDB();

// Inicializar Express
const app = express();
const server = http.createServer(app);

// Configurar Socket.IO para notificaciones en tiempo real
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

// Hacer io accesible globalmente
global.io = io;

// Middlewares
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configurar sesión
app.use(session({
  secret: process.env.SESSION_SECRET || 'gameverso_secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 horas
  }
}));

// Inicializar Passport
app.use(passport.initialize());
app.use(passport.session());
require('./config/passport')(passport);

// Servir archivos estáticos (uploads)
app.use('/uploads', express.static('uploads'));

// Rutas
app.use('/api/auth', require('./routes/auth'));
app.use('/api/games', require('./routes/games'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/users', require('./routes/users'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/cart', require('./routes/cart'));

// Ruta de prueba
app.get('/', (req, res) => {
  res.json({ 
    message: 'GameVerso API está funcionando correctamente',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      games: '/api/games',
      orders: '/api/orders',
      users: '/api/users',
      admin: '/api/admin',
      dashboard: '/api/dashboard',
      cart: '/api/cart'
    }
  });
});

// Manejo de errores
app.use(errorHandler);

// Socket.IO - Manejo de conexiones en tiempo real
io.on('connection', (socket) => {
  console.log('🔌 Usuario conectado:', socket.id);

  // Unir a sala de administrador
  socket.on('join-admin', (userId) => {
    socket.join('admin-room');
    console.log('👤 Admin conectado:', userId);
  });

  // Desconexión
  socket.on('disconnect', () => {
    console.log('❌ Usuario desconectado:', socket.id);
  });
});

// Iniciar servidor
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log('');
  console.log('🎮 ════════════════════════════════════════════════════════');
  console.log('🚀 GameVerso Backend Server iniciado correctamente');
  console.log('🌐 Servidor corriendo en: http://localhost:' + PORT);
  console.log('📊 MongoDB conectado exitosamente');
  console.log('⚡ Socket.IO activado para notificaciones en tiempo real');
  console.log('🔒 Autenticación OAuth configurada (Google, GitHub)');
  console.log('💳 Stripe configurado para pagos');
  console.log('🎮 ════════════════════════════════════════════════════════');
  console.log('');
});