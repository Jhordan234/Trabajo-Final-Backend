const express = require('express');
const Cart = require('../models/Cart');
const Game = require('../models/Game');
const { protect } = require('../middleware/auth');

const router = express.Router();

// ==========================================
// Todas las rutas requieren autenticación
// ==========================================
router.use(protect);

// @desc    Obtener carrito del usuario
// @route   GET /api/cart
// @access  Private
router.get('/', async (req, res) => {
  try {
    let cart = await Cart.findOne({ user: req.user.id })
      .populate('items.game', 'title image price discount stock');

    if (!cart) {
      cart = await Cart.create({ user: req.user.id, items: [] });
    }

    res.status(200).json({
      success: true,
      cart
    });

  } catch (error) {
    console.error('Error al obtener carrito:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener carrito'
    });
  }
});

// @desc    Agregar item al carrito
// @route   POST /api/cart/items
// @access  Private
router.post('/items', async (req, res) => {
  try {
    const { gameId, quantity = 1 } = req.body;

    const game = await Game.findById(gameId);
    if (!game) {
      return res.status(404).json({
        success: false,
        message: 'Juego no encontrado'
      });
    }

    if (game.stock < quantity) {
      return res.status(400).json({
        success: false,
        message: 'Stock insuficiente'
      });
    }

    let cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      cart = await Cart.create({ user: req.user.id, items: [] });
    }

    await cart.addItem(gameId, quantity, game.price, game.discount);
    await cart.populate('items.game', 'title image price discount stock');

    res.status(200).json({
      success: true,
      message: 'Juego agregado al carrito',
      cart
    });

  } catch (error) {
    console.error('Error al agregar al carrito:', error);
    res.status(500).json({
      success: false,
      message: 'Error al agregar al carrito'
    });
  }
});

// @desc    Actualizar cantidad de item
// @route   PUT /api/cart/items/:gameId
// @access  Private
router.put('/items/:gameId', async (req, res) => {
  try {
    const { quantity } = req.body;

    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Carrito no encontrado'
      });
    }

    await cart.updateItemQuantity(req.params.gameId, quantity);
    await cart.populate('items.game', 'title image price discount stock');

    res.status(200).json({
      success: true,
      message: 'Cantidad actualizada',
      cart
    });

  } catch (error) {
    console.error('Error al actualizar cantidad:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar cantidad'
    });
  }
});

// @desc    Eliminar item del carrito
// @route   DELETE /api/cart/items/:gameId
// @access  Private
router.delete('/items/:gameId', async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Carrito no encontrado'
      });
    }

    await cart.removeItem(req.params.gameId);
    await cart.populate('items.game', 'title image price discount stock');

    res.status(200).json({
      success: true,
      message: 'Item eliminado del carrito',
      cart
    });

  } catch (error) {
    console.error('Error al eliminar item:', error);
    res.status(500).json({
      success: false,
      message: 'Error al eliminar item'
    });
  }
});

// @desc    Vaciar carrito
// @route   DELETE /api/cart
// @access  Private
router.delete('/', async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Carrito no encontrado'
      });
    }

    await cart.clearCart();

    res.status(200).json({
      success: true,
      message: 'Carrito vaciado',
      cart
    });

  } catch (error) {
    console.error('Error al vaciar carrito:', error);
    res.status(500).json({
      success: false,
      message: 'Error al vaciar carrito'
    });
  }
});

// @desc    Aplicar cupón
// @route   POST /api/cart/coupon
// @access  Private
router.post('/coupon', async (req, res) => {
  try {
    const { code } = req.body;

    // TODO: Validar cupón en base de datos
    // Por ahora, cupón de ejemplo
    const validCoupons = {
      'WELCOME10': 10,
      'CYBER20': 20,
      'MEGA30': 30
    };

    if (!validCoupons[code]) {
      return res.status(400).json({
        success: false,
        message: 'Cupón inválido o expirado'
      });
    }

    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Carrito no encontrado'
      });
    }

    await cart.applyCoupon(code, validCoupons[code]);
    await cart.populate('items.game', 'title image price discount stock');

    res.status(200).json({
      success: true,
      message: 'Cupón aplicado exitosamente',
      cart
    });

  } catch (error) {
    console.error('Error al aplicar cupón:', error);
    res.status(500).json({
      success: false,
      message: 'Error al aplicar cupón'
    });
  }
});

module.exports = router;