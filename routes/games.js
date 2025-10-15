const express = require('express');
const {
  getGames,
  getGameById,
  getFeaturedGames,
  addReview,
  toggleWishlist,
  getUpcomingGames
} = require('../controllers/gameController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// ==========================================
// Rutas públicas
// ==========================================
router.get('/', getGames);
router.get('/featured', getFeaturedGames);
router.get('/upcoming', getUpcomingGames);
router.get('/:id', getGameById);

// ==========================================
// Rutas protegidas
// ==========================================
router.post('/:id/reviews', protect, addReview);
router.post('/:id/wishlist', protect, toggleWishlist);

module.exports = router;