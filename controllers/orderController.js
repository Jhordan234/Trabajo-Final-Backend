const Order = require('../models/Order');
const Game = require('../models/Game');
const User = require('../models/User');
const Cart = require('../models/Cart');
const Notification = require('../models/Notification');
const stripe = require('../config/stripe');

// ==========================================
// @desc    Crear nueva orden
// @route   POST /api/orders
// @access  Private
// ==========================================
exports.createOrder = async (req, res) => {
  try {
    const {
      orderItems,
      billingAddress,
      paymentMethod,
      itemsPrice,
      taxPrice,
      shippingPrice,
      totalPrice
    } = req.body;

    if (!orderItems || orderItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No hay items en la orden'
      });
    }

    // Verificar stock de cada juego
    for (const item of orderItems) {
      const game = await Game.findById(item.game);
      if (!game) {
        return res.status(404).json({
          success: false,
          message: `Juego no encontrado: ${item.title}`
        });
      }
      if (game.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Stock insuficiente para: ${game.title}`
        });
      }
    }

    // Crear orden
    const order = await Order.create({
      user: req.user.id,
      orderItems,
      billingAddress,
      paymentInfo: {
        method: paymentMethod,
        status: 'pendiente'
      },
      itemsPrice,
      taxPrice,
      shippingPrice,
      totalPrice
    });

    // Actualizar stock de juegos
    for (const item of orderItems) {
      const game = await Game.findById(item.game);
      game.stock -= item.quantity;
      game.stats.purchases += item.quantity;
      await game.save();

      // Verificar si hay stock bajo y notificar al admin
      if (game.isLowStock()) {
        const admin = await User.findOne({ role: 'admin' });
        if (admin) {
          await Notification.createLowStockNotification(
            admin._id,
            game._id,
            game.title,
            game.stock
          );

          // Emitir notificación en tiempo real
          if (global.io) {
            global.io.to('admin-room').emit('low-stock', {
              gameId: game._id,
              title: game.title,
              stock: game.stock
            });
          }
        }
      }
    }

    // Actualizar estadísticas del usuario
    const user = await User.findById(req.user.id);
    user.stats.totalOrders += 1;
    user.stats.totalSpent += totalPrice;
    user.stats.totalGames += orderItems.reduce((acc, item) => acc + item.quantity, 0);
    user.purchaseHistory.push({ order: order._id });
    await user.save();

    // Vaciar carrito del usuario
    await Cart.findOneAndUpdate(
      { user: req.user.id },
      { $set: { items: [] } }
    );

    // Notificar al usuario
    await Notification.createOrderNotification(
      req.user.id,
      order._id,
      order.orderNumber,
      totalPrice
    );

    // Notificar al admin sobre la venta
    const admin = await User.findOne({ role: 'admin' });
    if (admin) {
      await Notification.createSaleNotification(
        admin._id,
        order._id,
        order.orderNumber,
        totalPrice,
        orderItems[0].title
      );

      // Emitir notificación en tiempo real
      if (global.io) {
        global.io.to('admin-room').emit('new-sale', {
          orderId: order._id,
          orderNumber: order.orderNumber,
          total: totalPrice,
          timestamp: new Date()
        });
      }
    }

    res.status(201).json({
      success: true,
      message: 'Orden creada exitosamente',
      order
    });

  } catch (error) {
    console.error('Error en createOrder:', error);
    res.status(500).json({
      success: false,
      message: 'Error al crear orden',
      error: error.message
    });
  }
};

// ==========================================
// @desc    Obtener orden por ID
// @route   GET /api/orders/:id
// @access  Private
// ==========================================
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user', 'username email')
      .populate('orderItems.game', 'title image');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Orden no encontrada'
      });
    }

    // Verificar que sea el dueño de la orden o admin
    if (order.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'No autorizado para ver esta orden'
      });
    }

    res.status(200).json({
      success: true,
      order
    });

  } catch (error) {
    console.error('Error en getOrderById:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener orden'
    });
  }
};

// ==========================================
// @desc    Obtener órdenes del usuario actual
// @route   GET /api/orders/myorders
// @access  Private
// ==========================================
exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .populate('orderItems.game', 'title image')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      orders
    });

  } catch (error) {
    console.error('Error en getMyOrders:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener órdenes'
    });
  }
};

// ==========================================
// @desc    Crear Payment Intent de Stripe
// @route   POST /api/orders/create-payment-intent
// @access  Private
// ==========================================
exports.createPaymentIntent = async (req, res) => {
  try {
    const { amount } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Monto inválido'
      });
    }

    // Crear Payment Intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Stripe usa centavos
      currency: 'usd',
      metadata: {
        userId: req.user.id,
        username: req.user.username
      }
    });

    res.status(200).json({
      success: true,
      clientSecret: paymentIntent.client_secret
    });

  } catch (error) {
    console.error('Error en createPaymentIntent:', error);
    res.status(500).json({
      success: false,
      message: 'Error al crear intención de pago',
      error: error.message
    });
  }
};

// ==========================================
// @desc    Actualizar orden a pagada
// @route   PUT /api/orders/:id/pay
// @access  Private
// ==========================================
exports.updateOrderToPaid = async (req, res) => {
  try {
    const { transactionId, paymentIntentId } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Orden no encontrada'
      });
    }

    // Verificar que sea el dueño de la orden
    if (order.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'No autorizado para actualizar esta orden'
      });
    }

    await order.markAsPaid(transactionId);
    order.paymentInfo.stripePaymentIntentId = paymentIntentId;
    await order.save();

    res.status(200).json({
      success: true,
      message: 'Orden marcada como pagada',
      order
    });

  } catch (error) {
    console.error('Error en updateOrderToPaid:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar orden'
    });
  }
};

// ==========================================
// @desc    Cancelar orden
// @route   PUT /api/orders/:id/cancel
// @access  Private
// ==========================================
exports.cancelOrder = async (req, res) => {
  try {
    const { reason } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Orden no encontrada'
      });
    }

    // Verificar que sea el dueño de la orden
    if (order.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'No autorizado para cancelar esta orden'
      });
    }

    // Verificar que la orden pueda ser cancelada
    if (order.status === 'completado' || order.status === 'cancelado') {
      return res.status(400).json({
        success: false,
        message: `No se puede cancelar una orden ${order.status}`
      });
    }

    // Restaurar stock
    for (const item of order.orderItems) {
      await Game.findByIdAndUpdate(item.game, {
        $inc: { stock: item.quantity }
      });
    }

    await order.cancelOrder(req.user.id, reason);

    res.status(200).json({
      success: true,
      message: 'Orden cancelada exitosamente',
      order
    });

  } catch (error) {
    console.error('Error en cancelOrder:', error);
    res.status(500).json({
      success: false,
      message: 'Error al cancelar orden'
    });
  }
};