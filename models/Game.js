const mongoose = require('mongoose');

const gameSchema = new mongoose.Schema({
  // Información básica
  title: {
    type: String,
    required: [true, 'El título del juego es requerido'],
    trim: true,
    maxlength: [100, 'El título no puede exceder 100 caracteres']
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true
  },
  description: {
    type: String,
    required: [true, 'La descripción es requerida'],
    maxlength: [2000, 'La descripción no puede exceder 2000 caracteres']
  },
  
  // Categoría y género
  category: {
    type: String,
    required: [true, 'La categoría es requerida'],
    enum: ['Acción', 'RPG', 'Aventura', 'Carreras', 'Deportes', 'Estrategia', 'Shooter', 'MMORPG', 'Battle Royale', 'Sigilo', 'Supervivencia']
  },
  tags: [{
    type: String,
    trim: true
  }],

  // Precios
  price: {
    type: Number,
    required: [true, 'El precio es requerido'],
    min: [0, 'El precio no puede ser negativo'],
    default: 0
  },
  discount: {
    type: Number,
    min: [0, 'El descuento no puede ser negativo'],
    max: [100, 'El descuento no puede ser mayor a 100%'],
    default: 0
  },
  discountedPrice: {
    type: Number
  },

  // Imágenes y multimedia
  image: {
    type: String,
    required: [true, 'La imagen principal es requerida']
  },
  images: [{
    type: String
  }],
  videoUrl: String,
  trailerUrl: String,

  // Plataformas
  platforms: [{
    type: String,
    enum: ['PC', 'PS5', 'Xbox', 'Switch', 'PS4', 'Xbox One']
  }],

  // Valoración
  rating: {
    type: Number,
    min: [0, 'La valoración mínima es 0'],
    max: [5, 'La valoración máxima es 5'],
    default: 0
  },
  numReviews: {
    type: Number,
    default: 0
  },
  reviews: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    username: String,
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    comment: {
      type: String,
      maxlength: 500
    },
    date: {
      type: Date,
      default: Date.now
    }
  }],

  // Información adicional
  releaseDate: {
    type: String,
    default: '2024'
  },
  developer: {
    type: String,
    default: 'Epic Studios'
  },
  publisher: {
    type: String,
    default: 'GameVerse Publishing'
  },
  ageRating: {
    type: String,
    enum: ['E', 'E10+', 'T', 'M', 'AO', 'PEGI 3', 'PEGI 7', 'PEGI 12', 'PEGI 16', 'PEGI 18'],
    default: 'PEGI 16'
  },
  languages: [{
    type: String,
    default: ['Español', 'Inglés']
  }],
  fileSize: {
    type: String,
    default: '45 GB'
  },

  // Requisitos del sistema (PC)
  requirements: {
    minimum: {
      os: String,
      processor: String,
      memory: String,
      graphics: String,
      storage: String
    },
    recommended: {
      os: String,
      processor: String,
      memory: String,
      graphics: String,
      storage: String
    }
  },

  // Estado y stock
  isActive: {
    type: Boolean,
    default: true
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  isPreOrder: {
    type: Boolean,
    default: false
  },
  stock: {
    type: Number,
    required: [true, 'El stock es requerido'],
    min: [0, 'El stock no puede ser negativo'],
    default: 1000
  },
  lowStockThreshold: {
    type: Number,
    default: 10
  },

  // Estadísticas
  stats: {
    views: {
      type: Number,
      default: 0
    },
    purchases: {
      type: Number,
      default: 0
    },
    wishlistCount: {
      type: Number,
      default: 0
    }
  },

  // SEO
  metaTitle: String,
  metaDescription: String,
  metaKeywords: [String],

  // Creado por (admin)
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }

}, {
  timestamps: true
});

// ==========================================
// Middleware: Calcular precio con descuento
// ==========================================
gameSchema.pre('save', function(next) {
  if (this.discount > 0) {
    this.discountedPrice = this.price * (1 - this.discount / 100);
  } else {
    this.discountedPrice = this.price;
  }
  next();
});

// ==========================================
// Middleware: Generar slug automáticamente
// ==========================================
gameSchema.pre('save', function(next) {
  if (this.isModified('title') && !this.slug) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  next();
});

// ==========================================
// Método: Verificar si hay bajo stock
// ==========================================
gameSchema.methods.isLowStock = function() {
  return this.stock <= this.lowStockThreshold;
};

// ==========================================
// Método: Incrementar vistas
// ==========================================
gameSchema.methods.incrementViews = async function() {
  this.stats.views += 1;
  await this.save();
};

// ==========================================
// Método Virtual: Estado del stock
// ==========================================
gameSchema.virtual('stockStatus').get(function() {
  if (this.stock === 0) return 'Agotado';
  if (this.isLowStock()) return 'Stock Bajo';
  return 'Disponible';
});

// ==========================================
// Índices para optimizar búsquedas
// ==========================================
gameSchema.index({ title: 'text', description: 'text' });
gameSchema.index({ category: 1 });
gameSchema.index({ price: 1 });
gameSchema.index({ rating: -1 });
gameSchema.index({ createdAt: -1 });
gameSchema.index({ slug: 1 });
gameSchema.index({ isActive: 1, isFeatured: 1 });

module.exports = mongoose.model('Game', gameSchema);