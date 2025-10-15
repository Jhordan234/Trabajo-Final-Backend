const express = require('express');
const {
  getDashboardStats,
  getSalesChart,
  createGame,
  updateGame,
  deleteGame,
  getLowStockGames,
  getAllUsers,
  updateUserRole,
  toggleUserActive,
  getAllOrders,
  updateOrderStatus,
  getTopGames,
  getCategoryReport,
  getRevenueReport,
  getTopCustomers,
  getAdminNotifications,
  createNotification
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const { isAdmin, logAdminAction } = require('../middleware/adminAuth');
const { uploadGameImage } = require('../middleware/upload');

const router = express.Router();

// ==========================================
// Todas las rutas requieren autenticación y rol admin
// ==========================================
router.use(protect);
router.use(authorize('admin'));
router.use(isAdmin);

// ==========================================
// Dashboard Admin
// ==========================================
router.get('/dashboard/stats', getDashboardStats);
router.get('/dashboard/sales-chart', getSalesChart);

// ==========================================
// Gestión de Juegos
// ==========================================
router.post('/games', 
  logAdminAction('Crear juego'),
  uploadGameImage, 
  createGame
);

router.put('/games/:id', 
  logAdminAction('Actualizar juego'),
  uploadGameImage, 
  updateGame
);

router.delete('/games/:id', 
  logAdminAction('Eliminar juego'),
  deleteGame
);

router.get('/games/low-stock', getLowStockGames);

// ==========================================
// Gestión de Usuarios
// ==========================================
router.get('/users', getAllUsers);

router.put('/users/:id/role', 
  logAdminAction('Cambiar rol de usuario'),
  updateUserRole
);

router.put('/users/:id/toggle-active', 
  logAdminAction('Activar/Desactivar usuario'),
  toggleUserActive
);

// ==========================================
// Gestión de Órdenes
// ==========================================
router.get('/orders', getAllOrders);

router.put('/orders/:id/status', 
  logAdminAction('Actualizar estado de orden'),
  updateOrderStatus
);

// ==========================================
// Reportes y Analíticas
// ==========================================
router.get('/reports/top-games', getTopGames);
router.get('/reports/categories', getCategoryReport);
router.get('/reports/revenue', getRevenueReport);
router.get('/reports/top-customers', getTopCustomers);

// ==========================================
// Notificaciones Admin
// ==========================================
router.get('/notifications', getAdminNotifications);
router.post('/notifications/create', 
  logAdminAction('Crear notificación'),
  createNotification
);

module.exports = router;