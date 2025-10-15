const Game = require('../models/Game');
const User = require('../models/User');
const Order = require('../models/Order');
const Analytics = require('../models/Analytics');
const Notification = require('../models/Notification');

// ==========================================
// DASHBOARD ADMIN - ESTADÍSTICAS GENERALES
// ==========================================

// @desc    Obtener estadísticas del dashboard admin
// @route   GET /api/admin/dashboard/stats
// @access  Private/Admin
exports.getDashboardStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);

    // Órdenes de hoy
    const todayOrders = await Order.countDocuments({
      createdAt: { $gte: today },
      'paymentInfo.status': 'completado'
    });

    // Ingresos de hoy
    const todayRevenue = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: today },
          'paymentInfo.status': 'completado'
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$totalPrice' }
        }
      }
    ]);

    // Nuevos usuarios hoy
    const todayUsers = await User.countDocuments({
      createdAt: { $gte: today }
    });

    // Estadísticas del mes actual
    const thisMonthStats = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: thisMonth },
          'paymentInfo.status': 'completado'
        }
      },
      {
        $group: {
          _id: null,
          orders: { $sum: 1 },
          revenue: { $sum: '$totalPrice' }
        }
      }
    ]);

    // Estadísticas del mes anterior
    const lastMonthStats = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: lastMonth, $lt: thisMonth },
          'paymentInfo.status': 'completado'
        }
      },
      {
        $group: {
          _id: null,
          orders: { $sum: 1 },
          revenue: { $sum: '$totalPrice' }
        }
      }
    ]);

    // Calcular crecimiento
    const thisMonthRevenue = thisMonthStats[0]?.revenue || 0;
    const lastMonthRevenue = lastMonthStats[0]?.revenue || 0;
    const revenueGrowth = lastMonthRevenue > 0
      ? (((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100).toFixed(1)
      : 0;

    // Total general
    const totalUsers = await User.countDocuments();
    const totalGames = await Game.countDocuments({ isActive: true });
    const totalOrders = await Order.countDocuments({ 'paymentInfo.status': 'completado' });
    const totalRevenue = await Order.aggregate([
      { $match: { 'paymentInfo.status': 'completado' } },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } }
    ]);

    // Stock bajo
    const lowStockGames = await Game.countDocuments({
      isActive: true,
      $expr: { $lte: ['$stock', '$lowStockThreshold'] }
    });

    // Sin stock
    const outOfStockGames = await Game.countDocuments({
      isActive: true,
      stock: 0
    });

    res.status(200).json({
      success: true,
      stats: {
        today: {
          orders: todayOrders,
          revenue: todayRevenue[0]?.total || 0,
          newUsers: todayUsers
        },
        thisMonth: {
          orders: thisMonthStats[0]?.orders || 0,
          revenue: thisMonthRevenue
        },
        growth: {
          revenue: parseFloat(revenueGrowth)
        },
        totals: {
          users: totalUsers,
          games: totalGames,
          orders: totalOrders,
          revenue: totalRevenue[0]?.total || 0
        },
        inventory: {
          lowStock: lowStockGames,
          outOfStock: outOfStockGames
        }
      }
    });

  } catch (error) {
    console.error('Error en getDashboardStats:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener estadísticas'
    });
  }
};

// @desc    Obtener gráfica de ventas (últimos 30 días)
// @route   GET /api/admin/dashboard/sales-chart
// @access  Private/Admin
exports.getSalesChart = async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const salesData = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
          'paymentInfo.status': 'completado'
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          orders: { $sum: 1 },
          revenue: { $sum: '$totalPrice' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.status(200).json({
      success: true,
      data: salesData
    });

  } catch (error) {
    console.error('Error en getSalesChart:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener gráfica de ventas'
    });
  }
};

// ==========================================
// GESTIÓN DE JUEGOS
// ==========================================

// @desc    Crear nuevo juego
// @route   POST /api/admin/games
// @access  Private/Admin
exports.createGame = async (req, res) => {
  try {
    const gameData = {
      ...req.body,
      createdBy: req.user.id
    };

    // Si se subió imagen
    if (req.file) {
      gameData.image = `${req.protocol}://${req.get('host')}/uploads/games/${req.file.filename}`;
    }

    const game = await Game.create(gameData);

    res.status(201).json({
      success: true,
      message: 'Juego creado exitosamente',
      game
    });

  } catch (error) {
    console.error('Error en createGame:', error);
    res.status(500).json({
      success: false,
      message: 'Error al crear juego',
      error: error.message
    });
  }
};

// @desc    Actualizar juego
// @route   PUT /api/admin/games/:id
// @access  Private/Admin
exports.updateGame = async (req, res) => {
  try {
    let game = await Game.findById(req.params.id);

    if (!game) {
      return res.status(404).json({
        success: false,
        message: 'Juego no encontrado'
      });
    }

    // Si se subió nueva imagen
    if (req.file) {
      req.body.image = `${req.protocol}://${req.get('host')}/uploads/games/${req.file.filename}`;
    }

    game = await Game.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      message: 'Juego actualizado exitosamente',
      game
    });

  } catch (error) {
    console.error('Error en updateGame:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar juego',
      error: error.message
    });
  }
};

// @desc    Eliminar juego (soft delete)
// @route   DELETE /api/admin/games/:id
// @access  Private/Admin
exports.deleteGame = async (req, res) => {
  try {
    const game = await Game.findById(req.params.id);

    if (!game) {
      return res.status(404).json({
        success: false,
        message: 'Juego no encontrado'
      });
    }

    // Soft delete (desactivar en lugar de eliminar)
    game.isActive = false;
    await game.save();

    res.status(200).json({
      success: true,
      message: 'Juego eliminado exitosamente'
    });

  } catch (error) {
    console.error('Error en deleteGame:', error);
    res.status(500).json({
      success: false,
      message: 'Error al eliminar juego'
    });
  }
};

// @desc    Obtener juegos con stock bajo
// @route   GET /api/admin/games/low-stock
// @access  Private/Admin
exports.getLowStockGames = async (req, res) => {
  try {
    const games = await Game.find({
      isActive: true,
      $expr: { $lte: ['$stock', '$lowStockThreshold'] }
    }).sort({ stock: 1 });

    res.status(200).json({
      success: true,
      count: games.length,
      games
    });

  } catch (error) {
    console.error('Error en getLowStockGames:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener juegos con stock bajo'
    });
  }
};

// ==========================================
// GESTIÓN DE USUARIOS
// ==========================================

// @desc    Obtener todos los usuarios
// @route   GET /api/admin/users
// @access  Private/Admin
exports.getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const users = await User.find()
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    const total = await User.countDocuments();

    res.status(200).json({
      success: true,
      count: users.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      users
    });

  } catch (error) {
    console.error('Error en getAllUsers:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener usuarios'
    });
  }
};

// @desc    Actualizar rol de usuario
// @route   PUT /api/admin/users/:id/role
// @access  Private/Admin
exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!['cliente', 'admin'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Rol inválido'
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      message: 'Rol actualizado exitosamente',
      user
    });

  } catch (error) {
    console.error('Error en updateUserRole:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar rol'
    });
  }
};

// @desc    Activar/Desactivar usuario
// @route   PUT /api/admin/users/:id/toggle-active
// @access  Private/Admin
exports.toggleUserActive = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.status(200).json({
      success: true,
      message: `Usuario ${user.isActive ? 'activado' : 'desactivado'} exitosamente`,
      user: user.getPublicProfile()
    });

  } catch (error) {
    console.error('Error en toggleUserActive:', error);
    res.status(500).json({
      success: false,
      message: 'Error al cambiar estado del usuario'
    });
  }
};

// ==========================================
// GESTIÓN DE ÓRDENES
// ==========================================

// @desc    Obtener todas las órdenes
// @route   GET /api/admin/orders
// @access  Private/Admin
exports.getAllOrders = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const orders = await Order.find()
      .populate('user', 'username email')
      .populate('orderItems.game', 'title image')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    const total = await Order.countDocuments();

    res.status(200).json({
      success: true,
      count: orders.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      orders
    });

  } catch (error) {
    console.error('Error en getAllOrders:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener órdenes'
    });
  }
};

// @desc    Actualizar estado de orden
// @route   PUT /api/admin/orders/:id/status
// @access  Private/Admin
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const validStatuses = ['pendiente', 'procesando', 'completado', 'cancelado'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Estado inválido'
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Orden no encontrada'
      });
    }

    // Si se marca como completado, notificar al usuario
    if (status === 'completado') {
      await Notification.create({
        recipient: order.user,
        type: 'order_completed',
        title: '¡Orden Completada!',
        message: `Tu orden ${order.orderNumber} ha sido completada.`,
        data: { orderId: order._id },
        priority: 'media'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Estado de orden actualizado',
      order
    });

  } catch (error) {
    console.error('Error en updateOrderStatus:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar estado'
    });
  }
};

// ==========================================
// REPORTES Y ANALÍTICAS
// ==========================================

// @desc    Obtener top juegos vendidos
// @route   GET /api/admin/reports/top-games
// @access  Private/Admin
exports.getTopGames = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    const topGames = await Game.find({ isActive: true })
      .sort({ 'stats.purchases': -1 })
      .limit(limit)
      .select('title image stats.purchases stats.views price discountedPrice category');

    res.status(200).json({
      success: true,
      count: topGames.length,
      games: topGames
    });

  } catch (error) {
    console.error('Error en getTopGames:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener top juegos'
    });
  }
};

// @desc    Obtener reporte de categorías
// @route   GET /api/admin/reports/categories
// @access  Private/Admin
exports.getCategoryReport = async (req, res) => {
  try {
    const categoryStats = await Game.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$category',
          totalGames: { $sum: 1 },
          totalPurchases: { $sum: '$stats.purchases' },
          totalRevenue: { $sum: { $multiply: ['$discountedPrice', '$stats.purchases'] } },
          avgPrice: { $avg: '$discountedPrice' },
          avgRating: { $avg: '$rating' }
        }
      },
      { $sort: { totalRevenue: -1 } }
    ]);

    res.status(200).json({
      success: true,
      count: categoryStats.length,
      categories: categoryStats
    });

  } catch (error) {
    console.error('Error en getCategoryReport:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener reporte de categorías'
    });
  }
};

// @desc    Obtener reporte de ingresos por período
// @route   GET /api/admin/reports/revenue
// @access  Private/Admin
exports.getRevenueReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const start = startDate ? new Date(startDate) : new Date(new Date().setDate(new Date().getDate() - 30));
    const end = endDate ? new Date(endDate) : new Date();

    const revenueData = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: start, $lte: end },
          'paymentInfo.status': 'completado'
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: '$totalPrice' },
          avgOrderValue: { $avg: '$totalPrice' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    // Calcular totales
    const totals = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: start, $lte: end },
          'paymentInfo.status': 'completado'
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalPrice' },
          totalOrders: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      period: { start, end },
      totals: totals[0] || { totalRevenue: 0, totalOrders: 0 },
      dailyData: revenueData
    });

  } catch (error) {
    console.error('Error en getRevenueReport:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener reporte de ingresos'
    });
  }
};

// @desc    Obtener usuarios más activos
// @route   GET /api/admin/reports/top-customers
// @access  Private/Admin
exports.getTopCustomers = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    const topCustomers = await User.find({ role: 'cliente' })
      .sort({ 'stats.totalSpent': -1 })
      .limit(limit)
      .select('username email stats avatar createdAt');

    res.status(200).json({
      success: true,
      count: topCustomers.length,
      customers: topCustomers
    });

  } catch (error) {
    console.error('Error en getTopCustomers:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener mejores clientes'
    });
  }
};

// ==========================================
// NOTIFICACIONES ADMIN
// ==========================================

// @desc    Obtener todas las notificaciones admin
// @route   GET /api/admin/notifications
// @access  Private/Admin
exports.getAdminNotifications = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const notifications = await Notification.find({ recipient: req.user.id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    const total = await Notification.countDocuments({ recipient: req.user.id });
    const unreadCount = await Notification.countDocuments({ 
      recipient: req.user.id, 
      isRead: false 
    });

    res.status(200).json({
      success: true,
      count: notifications.length,
      total,
      unreadCount,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      notifications
    });

  } catch (error) {
    console.error('Error en getAdminNotifications:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener notificaciones'
    });
  }
};

// @desc    Crear notificación manual
// @route   POST /api/admin/notifications/create
// @access  Private/Admin
exports.createNotification = async (req, res) => {
  try {
    const { recipient, title, message, type, priority } = req.body;

    const notification = await Notification.create({
      recipient,
      title,
      message,
      type: type || 'system',
      priority: priority || 'media'
    });

    // Emitir notificación en tiempo real
    if (global.io) {
      global.io.emit('new-notification', {
        userId: recipient,
        notification
      });
    }

    res.status(201).json({
      success: true,
      message: 'Notificación creada exitosamente',
      notification
    });

  } catch (error) {
    console.error('Error en createNotification:', error);
    res.status(500).json({
      success: false,
      message: 'Error al crear notificación'
    });
  }
};