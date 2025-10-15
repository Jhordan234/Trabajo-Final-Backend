const mongoose = require('mongoose');

const analyticsSchema = new mongoose.Schema({
  // Fecha del registro analítico
  date: {
    type: Date,
    required: true,
    default: Date.now
  },

  // Tipo de métrica
  type: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'yearly'],
    default: 'daily'
  },

  // Ventas
  sales: {
    totalRevenue: {
      type: Number,
      default: 0
    },
    totalOrders: {
      type: Number,
      default: 0
    },
    totalUnits: {
      type: Number,
      default: 0
    },
    averageOrderValue: {
      type: Number,
      default: 0
    }
  },

  // Usuarios
  users: {
    newUsers: {
      type: Number,
      default: 0
    },
    activeUsers: {
      type: Number,
      default: 0
    },
    totalUsers: {
      type: Number,
      default: 0
    }
  },

  // Juegos
  games: {
    totalGames: {
      type: Number,
      default: 0
    },
    newGames: {
      type: Number,
      default: 0
    },
    topSelling: [{
      game: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Game'
      },
      title: String,
      units: Number,
      revenue: Number
    }]
  },

  // Categorías más vendidas
  topCategories: [{
    category: String,
    units: Number,
    revenue: Number
  }],

  // Inventario
  inventory: {
    lowStockItems: {
      type: Number,
      default: 0
    },
    outOfStockItems: {
      type: Number,
      default: 0
    },
    totalStockValue: {
      type: Number,
      default: 0
    }
  },

  // Tráfico y conversión
  traffic: {
    visits: {
      type: Number,
      default: 0
    },
    uniqueVisitors: {
      type: Number,
      default: 0
    },
    conversionRate: {
      type: Number,
      default: 0
    }
  },

  // Comparación con periodo anterior
  comparison: {
    revenueGrowth: {
      type: Number,
      default: 0
    },
    ordersGrowth: {
      type: Number,
      default: 0
    },
    usersGrowth: {
      type: Number,
      default: 0
    }
  }

}, {
  timestamps: true
});

// ==========================================
// Método estático: Crear o actualizar analítica diaria
// ==========================================
analyticsSchema.statics.updateDailyAnalytics = async function() {
  const Order = mongoose.model('Order');
  const User = mongoose.model('User');
  const Game = mongoose.model('Game');
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Obtener órdenes del día
  const todayOrders = await Order.find({
    createdAt: { $gte: today },
    'paymentInfo.status': 'completado'
  }).populate('orderItems.game');

  // Calcular métricas de ventas
  const totalRevenue = todayOrders.reduce((sum, order) => sum + order.totalPrice, 0);
  const totalOrders = todayOrders.length;
  const totalUnits = todayOrders.reduce((sum, order) => 
    sum + order.orderItems.reduce((s, item) => s + item.quantity, 0), 0
  );
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  // Contar nuevos usuarios
  const newUsers = await User.countDocuments({
    createdAt: { $gte: today }
  });

  // Contar usuarios activos (con login en las últimas 24h)
  const activeUsers = await User.countDocuments({
    lastLogin: { $gte: today }
  });

  // Total de usuarios
  const totalUsers = await User.countDocuments();

  // Contar juegos
  const totalGames = await Game.countDocuments({ isActive: true });
  const newGames = await Game.countDocuments({
    createdAt: { $gte: today }
  });

  // Juegos más vendidos del día
  const gamesSales = {};
  todayOrders.forEach(order => {
    order.orderItems.forEach(item => {
      const gameId = item.game._id.toString();
      if (!gamesSales[gameId]) {
        gamesSales[gameId] = {
          game: item.game._id,
          title: item.title,
          units: 0,
          revenue: 0
        };
      }
      gamesSales[gameId].units += item.quantity;
      gamesSales[gameId].revenue += item.finalPrice * item.quantity;
    });
  });

  const topSelling = Object.values(gamesSales)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  // Categorías más vendidas
  const categorySales = {};
  todayOrders.forEach(order => {
    order.orderItems.forEach(item => {
      if (item.game && item.game.category) {
        const category = item.game.category;
        if (!categorySales[category]) {
          categorySales[category] = { category, units: 0, revenue: 0 };
        }
        categorySales[category].units += item.quantity;
        categorySales[category].revenue += item.finalPrice * item.quantity;
      }
    });
  });

  const topCategories = Object.values(categorySales)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  // Inventario
  const lowStockItems = await Game.countDocuments({
    isActive: true,
    $expr: { $lte: ['$stock', '$lowStockThreshold'] }
  });

  const outOfStockItems = await Game.countDocuments({
    isActive: true,
    stock: 0
  });

  // Crear o actualizar analítica
  const analytics = await this.findOneAndUpdate(
    { date: today, type: 'daily' },
    {
      date: today,
      type: 'daily',
      sales: {
        totalRevenue,
        totalOrders,
        totalUnits,
        averageOrderValue
      },
      users: {
        newUsers,
        activeUsers,
        totalUsers
      },
      games: {
        totalGames,
        newGames,
        topSelling
      },
      topCategories,
      inventory: {
        lowStockItems,
        outOfStockItems
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return analytics;
};

// ==========================================
// Índices
// ==========================================
analyticsSchema.index({ date: -1, type: 1 });

module.exports = mongoose.model('Analytics', analyticsSchema);