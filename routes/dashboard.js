const express = require('express');
const {
  getPublicStats,
  getUpcomingGames,
  getDeals,
  getNewReleases,
  getGamesByCategory,
  quickSearch,
  getSalesTrends
} = require('../controllers/dashboardController');
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  getUnreadCount
} = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// ==========================================
// Rutas públicas del dashboard
// ==========================================
router.get('/stats', getPublicStats);
router.get('/upcoming', getUpcomingGames);
router.get('/deals', getDeals);
router.get('/new-releases', getNewReleases);
router.get('/category/:category', getGamesByCategory);
router.get('/search', quickSearch);
router.get('/trends', getSalesTrends);

// ==========================================
// Rutas de notificaciones (requieren auth)
// ==========================================
router.use('/notifications', protect);
router.get('/notifications', getNotifications);
router.put('/notifications/:id/read', markAsRead);
router.put('/notifications/read-all', markAllAsRead);
router.delete('/notifications/:id', deleteNotification);
router.get('/notifications/unread-count', getUnreadCount);

module.exports = router;