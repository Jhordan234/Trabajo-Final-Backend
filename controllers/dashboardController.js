const Game = require('../models/Game');
const Order = require('../models/Order');
const User = require('../models/User');
const Analytics = require('../models/Analytics');

// ==========================================
// @desc    Obtener estadísticas públicas del dashboard
// @route   GET /api/dashboard/stats
// @access  Public
// ==========================================
exports.getPublicStats = async (req, res) => {
  try {
    // Total de juegos activos
    const totalGames = await Game.countDocuments({ isActive: true });

    // Total de usuarios registrados
    const totalUsers = await User.countDocuments();

    // Juegos más vendidos (top 5)
    const topGames = await Game.find({ isActive: true })
      .sort({ 'stats.purchases': -1 })
      .limit(5)
      .select('title image price discount rating stats.purchases category');

    // Categorías más populares
    const categoryStats = await Game.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalPurchases: { $sum: '$stats.purchases' }
        }
      },
      { $sort: { totalPurchases: -1 } },
      { $limit: 6 }
    ]);

    // Juegos mejor valorados
    const topRatedGames = await Game.find({ isActive: true, numReviews: { $gte: 5 } })
      .sort({ rating: -1 })
      .limit(5)
      .select('title image rating numReviews price discount');

    // Estadísticas generales
    const stats = {
      totalGames,
      totalUsers,
      totalReviews: await Game.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: null, total: { $sum: '$numReviews' } } }
      ]).then(result => result[0]?.total || 0),
      averageRating: await Game.aggregate([
        { $match: { isActive: true, numReviews: { $gte: 1 } } },
        { $group: { _id: null, avg: { $avg: '$rating' } } }
      ]).then(result => result[0]?.avg?.toFixed(1) || 0)
    };

    res.status(200).json({
      success: true,
      stats,
      topGames,
      topRatedGames,
      categoryStats
    });

  } catch (error) {
    console.error('Error en getPublicStats:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener estadísticas'
    });
  }
};

// ==========================================
// @desc    Obtener juegos por lanzarse (upcoming)
// @route   GET /api/dashboard/upcoming
// @access  Public
// ==========================================
exports.getUpcomingGames = async (req, res) => {
  try {
    const upcomingGames = await Game.find({ 
      isActive: true, 
      isPreOrder: true 
    })
      .sort({ releaseDate: 1 })
      .limit(8)
      .select('title image price discount releaseDate developer platforms tags');

    res.status(200).json({
      success: true,
      count: upcomingGames.length,
      games: upcomingGames
    });

  } catch (error) {
    console.error('Error en getUpcomingGames:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener juegos próximos'
    });
  }
};

// ==========================================
// @desc    Obtener ofertas especiales
// @route   GET /api/dashboard/deals
// @access  Public
// ==========================================
exports.getDeals = async (req, res) => {
  try {
    const deals = await Game.find({ 
      isActive: true,
      discount: { $gte: 20 } // Descuentos de 20% o más
    })
      .sort({ discount: -1 })
      .limit(8)
      .select('title image price discount discountedPrice rating category');

    res.status(200).json({
      success: true,
      count: deals.length,
      deals
    });

  } catch (error) {
    console.error('Error en getDeals:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener ofertas'
    });
  }
};

// ==========================================
// @desc    Obtener nuevos lanzamientos
// @route   GET /api/dashboard/new-releases
// @access  Public
// ==========================================
exports.getNewReleases = async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const newReleases = await Game.find({ 
      isActive: true,
      createdAt: { $gte: thirtyDaysAgo }
    })
      .sort({ createdAt: -1 })
      .limit(8)
      .select('title image price discount rating category createdAt');

    res.status(200).json({
      success: true,
      count: newReleases.length,
      games: newReleases
    });

  } catch (error) {
    console.error('Error en getNewReleases:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener nuevos lanzamientos'
    });
  }
};

// ==========================================
// @desc    Obtener juegos por categoría
// @route   GET /api/dashboard/category/:category
// @access  Public
// ==========================================
exports.getGamesByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const limit = parseInt(req.query.limit) || 8;

    const games = await Game.find({ 
      isActive: true,
      category: category
    })
      .sort({ rating: -1, 'stats.purchases': -1 })
      .limit(limit)
      .select('title image price discount rating category');

    res.status(200).json({
      success: true,
      category,
      count: games.length,
      games
    });

  } catch (error) {
    console.error('Error en getGamesByCategory:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener juegos por categoría'
    });
  }
};

// ==========================================
// @desc    Búsqueda rápida de juegos
// @route   GET /api/dashboard/search
// @access  Public
// ==========================================
exports.quickSearch = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'La búsqueda debe tener al menos 2 caracteres'
      });
    }

    const games = await Game.find({
      isActive: true,
      $or: [
        { title: { $regex: q, $options: 'i' } },
        { tags: { $in: [new RegExp(q, 'i')] } }
      ]
    })
      .limit(10)
      .select('title image price discount category');

    res.status(200).json({
      success: true,
      count: games.length,
      results: games
    });

  } catch (error) {
    console.error('Error en quickSearch:', error);
    res.status(500).json({
      success: false,
      message: 'Error en la búsqueda'
    });
  }
};

// ==========================================
// @desc    Obtener tendencias de ventas (últimos 7 días)
// @route   GET /api/dashboard/trends
// @access  Public
// ==========================================
exports.getSalesTrends = async (req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Obtener órdenes de los últimos 7 días
    const recentOrders = await Order.find({
      createdAt: { $gte: sevenDaysAgo },
      'paymentInfo.status': 'completado'
    });

    // Agrupar por día
    const dailyData = {};
    recentOrders.forEach(order => {
      const date = order.createdAt.toISOString().split('T')[0];
      if (!dailyData[date]) {
        dailyData[date] = {
          date,
          orders: 0,
          revenue: 0
        };
      }
      dailyData[date].orders += 1;
      dailyData[date].revenue += order.totalPrice;
    });

    const trends = Object.values(dailyData).sort((a, b) => 
      new Date(a.date) - new Date(b.date)
    );

    res.status(200).json({
      success: true,
      trends
    });

  } catch (error) {
    console.error('Error en getSalesTrends:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener tendencias'
    });
  }
};