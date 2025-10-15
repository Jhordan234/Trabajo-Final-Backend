const mongoose = require('mongoose');

const cartSchema = new mongoose.Schema({
  // Usuario dueño del carrito
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },

  // Items del carrito
  items: [{
    game: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Game',
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'La cantidad mínima es 1'],
      default: 1
    },
    price: {
      type: Number,
      required: true
    },
    discount: {
      type: Number,
      default: 0
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Cupón aplicado
  coupon: {
    code: String,
    discountPercent: Number,
    appliedAt: Date
  },

  // Totales
  subtotal: {
    type: Number,
    default: 0
  },
  tax: {
    type: Number,
    default: 0
  },
  discount: {
    type: Number,
    default: 0
  },
  total: {
    type: Number,
    default: 0
  },

  // Última actualización
  lastActivity: {
    type: Date,
    default: Date.now
  }

}, {
  timestamps: true
});

// ==========================================
// Middleware: Actualizar totales antes de guardar
// ==========================================
cartSchema.pre('save', function(next) {
  // Calcular subtotal
  this.subtotal = this.items.reduce((acc, item) => {
    const itemPrice = item.discount > 0 
      ? item.price * (1 - item.discount / 100) 
      : item.price;
    return acc + (itemPrice * item.quantity);
  }, 0);

  // Calcular descuento por cupón
  if (this.coupon && this.coupon.discountPercent) {
    this.discount = this.subtotal * (this.coupon.discountPercent / 100);
  } else {
    this.discount = 0;
  }

  // Calcular impuesto (18%)
  this.tax = (this.subtotal - this.discount) * 0.18;

  // Calcular total
  this.total = this.subtotal - this.discount + this.tax;

  // Actualizar última actividad
  this.lastActivity = Date.now();

  next();
});

// ==========================================
// Método: Agregar item al carrito
// ==========================================
cartSchema.methods.addItem = async function(gameId, quantity, price, discount) {
  const existingItem = this.items.find(
    item => item.game.toString() === gameId.toString()
  );

  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    this.items.push({
      game: gameId,
      quantity,
      price,
      discount: discount || 0
    });
  }

  await this.save();
  return this;
};

// ==========================================
// Método: Actualizar cantidad de un item
// ==========================================
cartSchema.methods.updateItemQuantity = async function(gameId, quantity) {
  const item = this.items.find(
    item => item.game.toString() === gameId.toString()
  );

  if (item) {
    if (quantity <= 0) {
      this.items = this.items.filter(
        i => i.game.toString() !== gameId.toString()
      );
    } else {
      item.quantity = quantity;
    }
    await this.save();
  }

  return this;
};

// ==========================================
// Método: Eliminar item del carrito
// ==========================================
cartSchema.methods.removeItem = async function(gameId) {
  this.items = this.items.filter(
    item => item.game.toString() !== gameId.toString()
  );
  await this.save();
  return this;
};

// ==========================================
// Método: Vaciar carrito
// ==========================================
cartSchema.methods.clearCart = async function() {
  this.items = [];
  this.coupon = undefined;
  await this.save();
  return this;
};

// ==========================================
// Método: Aplicar cupón
// ==========================================
cartSchema.methods.applyCoupon = async function(code, discountPercent) {
  this.coupon = {
    code,
    discountPercent,
    appliedAt: Date.now()
  };
  await this.save();
  return this;
};

// ==========================================
// Método: Remover cupón
// ==========================================
cartSchema.methods.removeCoupon = async function() {
  this.coupon = undefined;
  await this.save();
  return this;
};

// ==========================================
// Método Virtual: Total de items
// ==========================================
cartSchema.virtual('itemCount').get(function() {
  return this.items.reduce((acc, item) => acc + item.quantity, 0);
});

// ==========================================
// Índices
// ==========================================
cartSchema.index({ user: 1 });
cartSchema.index({ lastActivity: 1 });

module.exports = mongoose.model('Cart', cartSchema);