const Analytics = require('../models/Analytics');
const Order = require('../models/Order');
const User = require('../models/User');
const Game = require('../models/Game');

// ==========================================
// Servicio de Análisis y Métricas
// ==========================================

class AnalyticsService {

  // ==========================================
  // Actualizar analíticas diarias automáticamente
  // ==========================================
  static async updateDailyAnalytics() {
    try {
      console.log('📊 Actualizando analíticas diarias...');
      
      const analytics = await Analytics.updateDailyAnalytics();
      
      console.log('✅ Analíticas diarias actualizadas');
      return analytics;
    } catch (error) {
      console.error('Error al actualizar analíticas:', error);
      throw error;
    }
  }

  // ==========================================
  // Obtener métricas de ventas por período
  // ==========================================
  static async getSalesMetrics(startDate, endDate) {
    try {
      const orders = await Order.find({
        createdAt: { $gte: startDate, $lte: endDate },
        'paymentInfo.status': 'completado'
      });

      const totalRevenue = orders.reduce((sum, order) => sum + order.totalPrice, 0);
      const totalOrders = orders.length;
      const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

      // Agrupar por día
      const dailySales = {};
      orders.forEach(order => {
        const date = order.createdAt.toISOString().split('T')[0];
        if (!dailySales[date]) {
          dailySales[date] = {
            date,
            orders: 0,
            revenue: 0
          };
        }
        dailySales[date].orders += 1;
        dailySales[date].revenue += order.totalPrice;
      });

      return {
        totalRevenue,
        totalOrders,
        averageOrderValue,
        dailySales: Object.values(dailySales).sort((a, b) => 
          new Date(a.date) - new Date(b.date)
        )
      };
    } catch (error) {
      console.error('Error al obtener métricas de ventas:', error);
      throw error;
    }
  }

  // ==========================================
  // Obtener productos más vendidos
  // ==========================================
  static async getTopSellingGames(limit = 10, startDate = null, endDate = null) {
    try {
      const matchQuery = {
        'paymentInfo.status': 'completado'
      };

      if (startDate && endDate) {
        matchQuery.createdAt = { $gte: startDate, $lte: endDate };
      }

      const topGames = await Order.aggregate([
        { $match: matchQuery },
        { $unwind: '$orderItems' },
        {
          $group: {
            _id: '$orderItems.game',
            title: { $first: '$orderItems.title' },
            totalSold: { $sum: '$orderItems.quantity' },
            totalRevenue: { $sum: { $multiply: ['$orderItems.finalPrice', '$orderItems.quantity'] } }
          }
        },
        { $sort: { totalRevenue: -1 } },
        { $limit: limit }
      ]);

      return topGames;
    } catch (error) {
      console.error('Error al obtener top juegos:', error);
      throw error;
    }
  }

  // ==========================================
  // Obtener análisis de categorías
  // ==========================================
  static async getCategoryAnalysis() {
    try {
      const categoryStats = await Game.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: '$category',
            totalGames: { $sum: 1 },
            totalPurchases: { $sum: '$stats.purchases' },
            totalRevenue: { 
              $sum: { $multiply: ['$discountedPrice', '$stats.purchases'] } 
            },
            avgPrice: { $avg: '$discountedPrice' },
            avgRating: { $avg: '$rating' },
            totalViews: { $sum: '$stats.views' }
          }
        },
        { $sort: { totalRevenue: -1 } }
      ]);

      return categoryStats;
    } catch (error) {
      console.error('Error al obtener análisis de categorías:', error);
      throw error;
    }
  }

  // ==========================================
  // Obtener métricas de usuarios
  // ==========================================
  static async getUserMetrics(startDate = null, endDate = null) {
    try {
      const matchQuery = {};

      if (startDate && endDate) {
        matchQuery.createdAt = { $gte: startDate, $lte: endDate };
      }

      const totalUsers = await User.countDocuments(matchQuery);
      const activeUsers = await User.countDocuments({
        ...matchQuery,
        isActive: true
      });

      const usersByRole = await User.aggregate([
        { $match: matchQuery },
        {
          $group: {
            _id: '$role',
            count: { $sum: 1 }
          }
        }
      ]);

      const topCustomers = await User.find({ role: 'cliente' })
        .sort({ 'stats.totalSpent': -1 })
        .limit(10)
        .select('username email stats avatar');

      return {
        totalUsers,
        activeUsers,
        usersByRole,
        topCustomers
      };
    } catch (error) {
      console.error('Error al obtener métricas de usuarios:', error);
      throw error;
    }
  }

  // ==========================================
  // Obtener tasa de conversión
  // ==========================================
  static async getConversionRate(startDate, endDate) {
    try {
      // Simulación de visitas (en producción vendría de Google Analytics o similar)
      const totalVisits = 10000; // Este dato debería venir de un tracker real

      const totalOrders = await Order.countDocuments({
        createdAt: { $gte: startDate, $lte: endDate },
        'paymentInfo.status': 'completado'
      });

      const conversionRate = (totalOrders / totalVisits) * 100;

      return {
        totalVisits,
        totalOrders,
        conversionRate: conversionRate.toFixed(2)
      };
    } catch (error) {
      console.error('Error al obtener tasa de conversión:', error);
      throw error;
    }
  }

  // ==========================================
  // Obtener inventario y stock
  // ==========================================
  static async getInventoryMetrics() {
    try {
      const totalGames = await Game.countDocuments({ isActive: true });

      const lowStockGames = await Game.countDocuments({
        isActive: true,
        $expr: { $lte: ['$stock', '$lowStockThreshold'] }
      });

      const outOfStockGames = await Game.countDocuments({
        isActive: true,
        stock: 0
      });

      const totalStockValue = await Game.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: null,
            value: { $sum: { $multiply: ['$stock', '$discountedPrice'] } }
          }
        }
      ]);

      const stockByCategory = await Game.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: '$category',
            totalStock: { $sum: '$stock' },
            totalValue: { $sum: { $multiply: ['$stock', '$discountedPrice'] } }
          }
        },
        { $sort: { totalValue: -1 } }
      ]);

      return {
        totalGames,
        lowStockGames,
        outOfStockGames,
        totalStockValue: totalStockValue[0]?.value || 0,
        stockByCategory
      };
    } catch (error) {
      console.error('Error al obtener métricas de inventario:', error);
      throw error;
    }
  }

  // ==========================================
  // Obtener proyección de ventas
  // ==========================================
  static async getSalesProjection(days = 30) {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const salesData = await this.getSalesMetrics(startDate, new Date());

      // Calcular promedio diario
      const avgDailyRevenue = salesData.totalRevenue / days;
      const avgDailyOrders = salesData.totalOrders / days;

      // Proyección simple para los próximos 30 días
      const projection = {
        next30Days: {
          estimatedRevenue: (avgDailyRevenue * 30).toFixed(2),
          estimatedOrders: Math.round(avgDailyOrders * 30)
        },
        next90Days: {
          estimatedRevenue: (avgDailyRevenue * 90).toFixed(2),
          estimatedOrders: Math.round(avgDailyOrders * 90)
        },
        avgDailyRevenue: avgDailyRevenue.toFixed(2),
        avgDailyOrders: avgDailyOrders.toFixed(2)
      };

      return projection;
    } catch (error) {
      console.error('Error al obtener proyección de ventas:', error);
      throw error;
    }
  }

  // ==========================================
  // Generar reporte completo
  // ==========================================
  static async generateFullReport(startDate, endDate) {
    try {
      console.log('📊 Generando reporte completo...');

      const [
        salesMetrics,
        topGames,
        categoryAnalysis,
        userMetrics,
        inventoryMetrics,
        conversionRate
      ] = await Promise.all([
        this.getSalesMetrics(startDate, endDate),
        this.getTopSellingGames(10, startDate, endDate),
        this.getCategoryAnalysis(),
        this.getUserMetrics(startDate, endDate),
        this.getInventoryMetrics(),
        this.getConversionRate(startDate, endDate)
      ]);

      const report = {
        period: {
          start: startDate,
          end: endDate,
          days: Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24))
        },
        sales: salesMetrics,
        topGames,
        categories: categoryAnalysis,
        users: userMetrics,
        inventory: inventoryMetrics,
        conversion: conversionRate,
        generatedAt: new Date()
      };

      console.log('✅ Reporte completo generado');
      return report;
    } catch (error) {
      console.error('Error al generar reporte:', error);
      throw error;
    }
  }

  // ==========================================
  // Comparar períodos
  // ==========================================
  static async comparePeriods(period1Start, period1End, period2Start, period2End) {
    try {
      const [period1, period2] = await Promise.all([
        this.getSalesMetrics(period1Start, period1End),
        this.getSalesMetrics(period2Start, period2End)
      ]);

      const comparison = {
        period1: {
          ...period1,
          start: period1Start,
          end: period1End
        },
        period2: {
          ...period2,
          start: period2Start,
          end: period2End
        },
        growth: {
          revenue: period2.totalRevenue > 0 
            ? (((period1.totalRevenue - period2.totalRevenue) / period2.totalRevenue) * 100).toFixed(2)
            : 0,
          orders: period2.totalOrders > 0 
            ? (((period1.totalOrders - period2.totalOrders) / period2.totalOrders) * 100).toFixed(2)
            : 0
        }
      };

      return comparison;
    } catch (error) {
      console.error('Error al comparar períodos:', error);
      throw error;
    }
  }
}

// ==========================================
// Programar actualización automática diaria
// ==========================================
const scheduleDailyAnalytics = () => {
  // Ejecutar cada día a las 00:00
  setInterval(async () => {
    const now = new Date();
    if (now.getHours() === 0 && now.getMinutes() === 0) {
      await AnalyticsService.updateDailyAnalytics();
    }
  }, 60000); // Verificar cada minuto
};

// Iniciar programación si estamos en producción
if (process.env.NODE_ENV === 'production') {
  scheduleDailyAnalytics();
}

module.exports = AnalyticsService;