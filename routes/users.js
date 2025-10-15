const express = require('express');
const {
  getUserProfile,
  updateShippingAddress,
  updatePreferences,
  getWishlist,
  getPurchaseHistory,
  uploadAvatar,
  deleteAccount
} = require('../controllers/userController');
const { protect, isSameUserOrAdmin } = require('../middleware/auth');
const { uploadAvatar: uploadAvatarMiddleware } = require('../middleware/upload');

const router = express.Router();

// ==========================================
// Todas las rutas requieren autenticación
// ==========================================
router.use(protect);

router.get('/:id', isSameUserOrAdmin, getUserProfile);
router.put('/shipping-address', updateShippingAddress);
router.put('/preferences', updatePreferences);
router.get('/wishlist', getWishlist);
router.get('/purchase-history', getPurchaseHistory);
router.put('/avatar', uploadAvatarMiddleware, uploadAvatar);
router.delete('/account', deleteAccount);

module.exports = router;