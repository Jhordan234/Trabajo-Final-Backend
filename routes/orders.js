const express = require('express');
const {
  createOrder,
  getOrderById,
  getMyOrders,
  createPaymentIntent,
  updateOrderToPaid,
  cancelOrder
} = require('../controllers/orderController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// ==========================================
// Todas las rutas requieren autenticación
// ==========================================
router.use(protect);

router.post('/', createOrder);
router.get('/myorders', getMyOrders);
router.post('/create-payment-intent', createPaymentIntent);
router.get('/:id', getOrderById);
router.put('/:id/pay', updateOrderToPaid);
router.put('/:id/cancel', cancelOrder);

module.exports = router;