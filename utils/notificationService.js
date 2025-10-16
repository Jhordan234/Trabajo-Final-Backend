const Notification = require('../models/Notification');
const User = require('../models/User');

// ==========================================
// Servicio de Notificaciones en Tiempo Real
// ==========================================

class NotificationService {
  
  // ==========================================
  // Enviar notificación a un usuario específico
  // ==========================================
  static async sendToUser(userId, notificationData) {
    try {
      const notification = await Notification.create({
        recipient: userId,
        ...notificationData
      });

      // Emitir notificación en tiempo real via Socket.IO
      if (global.io) {
        global.io.to(`user-${userId}`).emit('notification', {
          notification,
          timestamp: new Date()
        });
      }

      return notification;
    } catch (error) {
      console.error('Error al enviar notificación:', error);
      throw error;
    }
  }

  // ==========================================
  // Enviar notificación a todos los admins
  // ==========================================
  static async sendToAllAdmins(notificationData) {
    try {
      const admins = await User.find({ role: 'admin', isActive: true });

      const notifications = await Promise.all(
        admins.map(admin => 
          Notification.create({
            recipient: admin._id,
            ...notificationData
          })
        )
      );

      // Emitir a sala de admins
      if (global.io) {
        global.io.to('admin-room').emit('notification', {
          type: notificationData.type,
          message: notificationData.message,
          timestamp: new Date()
        });
      }

      return notifications;
    } catch (error) {
      console.error('Error al notificar admins:', error);
      throw error;
    }
  }

  // ==========================================
  // Notificar nueva venta al admin
  // ==========================================
  static async notifyNewSale(order) {
    try {
      const notificationData = {
        type: 'sale_notification',
        title: '💰 Nueva Venta Realizada',
        message: `Nueva orden ${order.orderNumber} por $${order.totalPrice.toFixed(2)}`,
        data: {
          orderId: order._id,
          amount: order.totalPrice
        },
        priority: 'media',
        actionUrl: `/admin/orders/${order._id}`
      };

      await this.sendToAllAdmins(notificationData);

      // Emitir evento específico de venta
      if (global.io) {
        global.io.to('admin-room').emit('new-sale', {
          orderId: order._id,
          orderNumber: order.orderNumber,
          total: order.totalPrice,
          items: order.orderItems.length,
          timestamp: new Date()
        });
      }

      console.log('✅ Notificación de venta enviada a admins');
    } catch (error) {
      console.error('Error al notificar venta:', error);
    }
  }

  // ==========================================
  // Notificar stock bajo al admin
  // ==========================================
  static async notifyLowStock(game) {
    try {
      const notificationData = {
        type: 'low_stock',
        title: '⚠️ Stock Bajo',
        message: `El juego "${game.title}" tiene solo ${game.stock} unidades disponibles`,
        data: {
          gameId: game._id,
          stockLevel: game.stock
        },
        priority: 'alta',
        actionUrl: `/admin/games/${game._id}`
      };

      await this.sendToAllAdmins(notificationData);

      // Emitir evento específico de stock bajo
      if (global.io) {
        global.io.to('admin-room').emit('low-stock', {
          gameId: game._id,
          title: game.title,
          stock: game.stock,
          threshold: game.lowStockThreshold,
          timestamp: new Date()
        });
      }

      console.log(`⚠️  Notificación de stock bajo enviada: ${game.title}`);
    } catch (error) {
      console.error('Error al notificar stock bajo:', error);
    }
  }

  // ==========================================
  // Notificar sin stock al admin
  // ==========================================
  static async notifyOutOfStock(game) {
    try {
      const notificationData = {
        type: 'out_of_stock',
        title: '🚨 Sin Stock',
        message: `El juego "${game.title}" se ha agotado`,
        data: {
          gameId: game._id,
          stockLevel: 0
        },
        priority: 'urgente',
        actionUrl: `/admin/games/${game._id}`
      };

      await this.sendToAllAdmins(notificationData);

      // Emitir evento específico de sin stock
      if (global.io) {
        global.io.to('admin-room').emit('out-of-stock', {
          gameId: game._id,
          title: game.title,
          timestamp: new Date()
        });
      }

      console.log(`🚨 Notificación de sin stock enviada: ${game.title}`);
    } catch (error) {
      console.error('Error al notificar sin stock:', error);
    }
  }

  // ==========================================
  // Notificar nuevo usuario registrado al admin
  // ==========================================
  static async notifyNewUser(user) {
    try {
      const notificationData = {
        type: 'new_user',
        title: '👤 Nuevo Usuario Registrado',
        message: `${user.username} se ha registrado en la plataforma`,
        data: {
          userId: user._id
        },
        priority: 'baja',
        actionUrl: `/admin/users/${user._id}`
      };

      await this.sendToAllAdmins(notificationData);

      // Emitir evento específico de nuevo usuario
      if (global.io) {
        global.io.to('admin-room').emit('new-user', {
          userId: user._id,
          username: user.username,
          email: user.email,
          timestamp: new Date()
        });
      }

      console.log(`👤 Notificación de nuevo usuario enviada: ${user.username}`);
    } catch (error) {
      console.error('Error al notificar nuevo usuario:', error);
    }
  }

  // ==========================================
  // Notificar al usuario sobre su orden
  // ==========================================
  static async notifyOrderStatus(userId, order, status) {
    try {
      let title, message;

      switch (status) {
        case 'completado':
          title = '✅ Orden Completada';
          message = `Tu orden ${order.orderNumber} ha sido completada y está lista`;
          break;
        case 'procesando':
          title = '⏳ Orden en Proceso';
          message = `Tu orden ${order.orderNumber} está siendo procesada`;
          break;
        case 'cancelado':
          title = '❌ Orden Cancelada';
          message = `Tu orden ${order.orderNumber} ha sido cancelada`;
          break;
        default:
          title = '📦 Actualización de Orden';
          message = `Tu orden ${order.orderNumber} ha sido actualizada`;
      }

      const notificationData = {
        type: 'order_completed',
        title,
        message,
        data: {
          orderId: order._id
        },
        priority: 'media',
        actionUrl: `/orders/${order._id}`
      };

      await this.sendToUser(userId, notificationData);

      console.log(`📦 Notificación de orden enviada al usuario: ${order.orderNumber}`);
    } catch (error) {
      console.error('Error al notificar estado de orden:', error);
    }
  }

  // ==========================================
  // Notificar al usuario sobre pago recibido
  // ==========================================
  static async notifyPaymentReceived(userId, order) {
    try {
      const notificationData = {
        type: 'payment_received',
        title: '💳 Pago Recibido',
        message: `Tu pago de $${order.totalPrice.toFixed(2)} ha sido procesado exitosamente`,
        data: {
          orderId: order._id,
          amount: order.totalPrice
        },
        priority: 'media',
        actionUrl: `/orders/${order._id}`
      };

      await this.sendToUser(userId, notificationData);

      console.log(`💳 Notificación de pago enviada al usuario`);
    } catch (error) {
      console.error('Error al notificar pago:', error);
    }
  }

  // ==========================================
  // Limpiar notificaciones antiguas (más de 30 días)
  // ==========================================
  static async cleanOldNotifications() {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const result = await Notification.deleteMany({
        createdAt: { $lt: thirtyDaysAgo },
        isRead: true
      });

      console.log(`🧹 ${result.deletedCount} notificaciones antiguas eliminadas`);
      return result.deletedCount;
    } catch (error) {
      console.error('Error al limpiar notificaciones:', error);
      throw error;
    }
  }

  // ==========================================
  // Obtener resumen de notificaciones no leídas
  // ==========================================
  static async getUnreadSummary(userId) {
    try {
      const unreadCount = await Notification.countDocuments({
        recipient: userId,
        isRead: false
      });

      const unreadByType = await Notification.aggregate([
        {
          $match: {
            recipient: userId,
            isRead: false
          }
        },
        {
          $group: {
            _id: '$type',
            count: { $sum: 1 }
          }
        }
      ]);

      return {
        total: unreadCount,
        byType: unreadByType.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {})
      };
    } catch (error) {
      console.error('Error al obtener resumen:', error);
      throw error;
    }
  }
}

module.exports = NotificationService;