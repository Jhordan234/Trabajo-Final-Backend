const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  // Usuario que realizó la orden
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Número de orden único
  orderNumber: {
    type: String,
    unique: true,
    required: true
  },

  // Items de la orden
  orderItems: [{
    game: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Game',
      required: true
    },
    title: {
      type: String,
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'La cantidad mínima es 1']
    },
    image: String,
    price: {
      type: Number,
      required: true
    },
    discount: {
      type: Number,
      default: 0
    },
    finalPrice: {
      type: Number,
      required: true
    }
  }],

  // Información de pago
  paymentInfo: {
    method: {
      type: String,
      enum: ['stripe', 'paypal', 'tarjeta', 'efectivo'],
      required: true
    },
    status: {
      type: String,
      enum: ['pendiente', 'completado', 'fallido', 'reembolsado'],
      default: 'pendiente'
    },
    transactionId: String,
    stripePaymentIntentId: String,
    paidAt: Date
  },

  // Dirección de facturación
  billingAddress: {
    firstName: String,
    lastName: String,
    email: String,
    phone: String,
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },

  // Precios
  itemsPrice: {
    type: Number,
    required: true,
    default: 0
  },
  taxPrice: {
    type: Number,
    required: true,
    default: 0
  },
  shippingPrice: {
    type: Number,
    required: true,
    default: 0
  },
  discountAmount: {
    type: Number,
    default: 0
  },
  totalPrice: {
    type: Number,
    required: true,
    default: 0
  },

  // Cupón de descuento
  coupon: {
    code: String,
    discountPercent: Number
  },

  // Estado de la orden
  status: {
    type: String,
    enum: ['pendiente', 'procesando', 'completado', 'cancelado', 'reembolsado'],
    default: 'pendiente'
  },

  // Estado de entrega (para juegos físicos)
  deliveryStatus: {
    type: String,
    enum: ['no aplica', 'pendiente', 'enviado', 'entregado'],
    default: 'no aplica'
  },
  deliveredAt: Date,

  // Códigos de activación de juegos digitales
  activationCodes: [{
    game: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Game'
    },
    code: String,
    platform: String,
    activated: {
      type: Boolean,
      default: false
    },
    activatedAt: Date
  }],

  // Notas
  notes: {
    customer: String,
    admin: String
  },

  // Información de cancelación/reembolso
  cancellation: {
    reason: String,
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    cancelledAt: Date
  },

  refund: {
    reason: String,
    amount: Number,
    refundedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    refundedAt: Date
  }

}, {
  timestamps: true
});

// ==========================================
// Middleware: Generar número de orden antes de guardar
// ==========================================
orderSchema.pre('save', async function(next) {
  if (this.isNew && !this.orderNumber) {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.orderNumber = `GV-${timestamp}-${random}`;
  }
  next();
});

// ==========================================
// Método Virtual: Total de items
// ==========================================
orderSchema.virtual('totalItems').get(function() {
  return this.orderItems.reduce((acc, item) => acc + item.quantity, 0);
});

// ==========================================
// Método: Marcar como pagado
// ==========================================
orderSchema.methods.markAsPaid = function(transactionId) {
  this.paymentInfo.status = 'completado';
  this.paymentInfo.transactionId = transactionId;
  this.paymentInfo.paidAt = Date.now();
  this.status = 'procesando';
  return this.save();
};

// ==========================================
// Método: Marcar como completado
// ==========================================
orderSchema.methods.markAsCompleted = function() {
  this.status = 'completado';
  this.deliveryStatus = 'entregado';
  this.deliveredAt = Date.now();
  return this.save();
};

// ==========================================
// Método: Cancelar orden
// ==========================================
orderSchema.methods.cancelOrder = function(userId, reason) {
  this.status = 'cancelado';
  this.cancellation = {
    reason: reason,
    cancelledBy: userId,
    cancelledAt: Date.now()
  };
  return this.save();
};

// ==========================================
// Método: Procesar reembolso
// ==========================================
orderSchema.methods.processRefund = function(userId, amount, reason) {
  this.status = 'reembolsado';
  this.paymentInfo.status = 'reembolsado';
  this.refund = {
    reason: reason,
    amount: amount,
    refundedBy: userId,
    refundedAt: Date.now()
  };
  return this.save();
};

// ==========================================
// Índices para optimizar consultas
// ==========================================
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ orderNumber: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ 'paymentInfo.status': 1 });
orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);