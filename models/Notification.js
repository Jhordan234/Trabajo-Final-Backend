const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  // Destinatario
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Tipo de notificación
  type: {
    type: String,
    enum: [
      'order_placed',        // Orden realizada
      'order_completed',     // Orden completada
      'order_cancelled',     // Orden cancelada
      'payment_received',    // Pago recibido
      'low_stock',          // Stock bajo
      'out_of_stock',       // Sin stock
      'new_user',           // Nuevo usuario registrado
      'game_added',         // Nuevo juego agregado
      'sale_notification',  // Notificación de venta
      'system'              // Notificación del sistema
    ],
    required: true
  },

  // Contenido
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },

  // Datos adicionales
  data: {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order'
    },
    gameId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Game'
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    amount: Number,
    stockLevel: Number
  },

  // Estado
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: Date,

  // Prioridad
  priority: {
    type: String,
    enum: ['baja', 'media', 'alta', 'urgente'],
    default: 'media'
  },

  // Link de acción
  actionUrl: String,

  // Expiración (opcional)
  expiresAt: Date

}, {
  timestamps: true
});

// ==========================================
// Método: Marcar como leída
// ==========================================
notificationSchema.methods.markAsRead = async function() {
  this.isRead = true;
  this.readAt = Date.now();
  await this.save();
  return this;
};

// ==========================================
// Método estático: Crear notificación de orden
// ==========================================
notificationSchema.statics.createOrderNotification = async function(userId, orderId, orderNumber, total) {
  return await this.create({
    recipient: userId,
    type: 'order_placed',
    title: '¡Orden realizada con éxito!',
    message: `Tu orden ${orderNumber} por $${total.toFixed(2)} ha sido procesada.`,
    data: { orderId, amount: total },
    priority: 'media',
    actionUrl: `/orders/${orderId}`
  });
};

// ==========================================
// Método estático: Crear notificación de stock bajo (para admin)
// ==========================================
notificationSchema.statics.createLowStockNotification = async function(adminId, gameId, gameTitle, stockLevel) {
  return await this.create({
    recipient: adminId,
    type: 'low_stock',
    title: '⚠️ Stock Bajo',
    message: `El juego "${gameTitle}" tiene solo ${stockLevel} unidades disponibles.`,
    data: { gameId, stockLevel },
    priority: 'alta',
    actionUrl: `/admin/games/${gameId}`
  });
};

// ==========================================
// Método estático: Crear notificación de nuevo usuario (para admin)
// ==========================================
notificationSchema.statics.createNewUserNotification = async function(adminId, userId, username) {
  return await this.create({
    recipient: adminId,
    type: 'new_user',
    title: '👤 Nuevo Usuario Registrado',
    message: `${username} se ha registrado en la plataforma.`,
    data: { userId },
    priority: 'baja',
    actionUrl: `/admin/users/${userId}`
  });
};

// ==========================================
// Método estático: Crear notificación de venta (para admin)
// ==========================================
notificationSchema.statics.createSaleNotification = async function(adminId, orderId, orderNumber, total, gameTitle) {
  return await this.create({
    recipient: adminId,
    type: 'sale_notification',
    title: '💰 Nueva Venta Realizada',
    message: `Venta de "${gameTitle}" por ${total.toFixed(2)}. Orden: ${orderNumber}`,
    data: { orderId, amount: total },
    priority: 'media',
    actionUrl: `/admin/orders/${orderId}`
  });
};

// ==========================================
// Índices
// ==========================================
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ isRead: 1 });
notificationSchema.index({ type: 1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Notification', notificationSchema);