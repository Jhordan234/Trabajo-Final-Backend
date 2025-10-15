const Game = require('../models/Game');
const Notification = require('../models/Notification');
const User = require('../models/User');

// ==========================================
// @desc    Obtener todos los juegos
// @route   GET /api/games
// @access  Public
// ==========================================
exports.getGames = async (req, res) => {
  try {
    // Filtros
    const { category, search, minPrice, maxPrice, platforms, sort, page = 1, limit = 12 } = req.query;

    let query = { isActive: true };

    // Filtro por categoría
    if (category && category !== 'Todos') {
      query.category = category;
    }

    // Búsqueda por texto
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    // Filtro por rango de precio
    if (minPrice || maxPrice) {
      query.discountedPrice = {};
      if (minPrice) query.discountedPrice.$gte = parseFloat(minPrice);
      if (maxPrice) query.discountedPrice.$lte = parseFloat(maxPrice);
    }

    // Filtro por plataformas
    if (platforms) {
      const platformArray = platforms.split(',');
      query.platforms = { $in: platformArray };
    }

    // Configurar ordenamiento
    let sortOption = {};
    switch (sort) {
      case 'price-low':
        sortOption = { discountedPrice: 1 };
        break;
      case 'price-high':
        sortOption = { discountedPrice: -1 };
        break;
      case 'rating':
        sortOption = { rating: -1 };
        break;
      case 'name':
        sortOption = { title: 1 };
        break;
      case 'popular':
        sortOption = { 'stats.purchases': -1 };
        break;
      default:
        sortOption = { createdAt: -1 };
    }

    // Paginación
    const skip = (page - 1) * limit;

    // Ejecutar query
    const games = await Game.find(query)
      .sort(sortOption)
      .limit(parseInt(limit))
      .skip(skip)
      .select('-reviews');

    // Total de documentos
    const total = await Game.countDocuments(query);

    res.status(200).json({
      success: true,
      count: games.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      games
    });

  } catch (error) {
    console.error('Error en getGames:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener juegos',
      error: error.message
    });
  }
};

// ==========================================
// @desc    Obtener un juego por ID
// @route   GET /api/games/:id
// @access  Public
// ==========================================
exports.getGameById = async (req, res) => {
  try {
    const game = await Game.findById(req.params.id)
      .populate('reviews.user', 'username avatar');

    if (!game) {
      return res.status(404).json({
        success: false,
        message: 'Juego no encontrado'
      });
    }

    // Incrementar vistas
    await game.incrementViews();

    res.status(200).json({
      success: true,
      game
    });

  } catch (error) {
    console.error('Error en getGameById:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener juego'
    });
  }
};

// ==========================================
// @desc    Obtener juegos destacados
// @route   GET /api/games/featured
// @access  Public
// ==========================================
exports.getFeaturedGames = async (req, res) => {
  try {
    const games = await Game.find({ isActive: true, isFeatured: true })
      .limit(8)
      .sort({ rating: -1 })
      .select('-reviews');

    res.status(200).json({
      success: true,
      count: games.length,
      games
    });

  } catch (error) {
    console.error('Error en getFeaturedGames:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener juegos destacados'
    });
  }
};

// ==========================================
// @desc    Agregar reseña a un juego
// @route   POST /api/games/:id/reviews
// @access  Private
// ==========================================
exports.addReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;

    const game = await Game.findById(req.params.id);

    if (!game) {
      return res.status(404).json({
        success: false,
        message: 'Juego no encontrado'
      });
    }

    // Verificar si ya dejó una reseña
    const alreadyReviewed = game.reviews.find(
      r => r.user.toString() === req.user.id.toString()
    );

    if (alreadyReviewed) {
      return res.status(400).json({
        success: false,
        message: 'Ya has dejado una reseña para este juego'
      });
    }

    // Agregar reseña
    const review = {
      user: req.user.id,
      username: req.user.username,
      rating: Number(rating),
      comment
    };

    game.reviews.push(review);
    game.numReviews = game.reviews.length;

    // Calcular rating promedio
    game.rating = game.reviews.reduce((acc, item) => item.rating + acc, 0) / game.reviews.length;

    await game.save();

    res.status(201).json({
      success: true,
      message: 'Reseña agregada exitosamente',
      review
    });

  } catch (error) {
    console.error('Error en addReview:', error);
    res.status(500).json({
      success: false,
      message: 'Error al agregar reseña'
    });
  }
};

// ==========================================
// @desc    Agregar/Remover juego de lista de deseos
// @route   POST /api/games/:id/wishlist
// @access  Private
// ==========================================
exports.toggleWishlist = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const gameId = req.params.id;

    // Verificar si el juego existe
    const game = await Game.findById(gameId);
    if (!game) {
      return res.status(404).json({
        success: false,
        message: 'Juego no encontrado'
      });
    }

    const index = user.wishlist.indexOf(gameId);

    if (index > -1) {
      // Remover de wishlist
      user.wishlist.splice(index, 1);
      game.stats.wishlistCount = Math.max(0, game.stats.wishlistCount - 1);
      await game.save();
      await user.save();

      return res.status(200).json({
        success: true,
        message: 'Juego removido de la lista de deseos',
        inWishlist: false
      });
    } else {
      // Agregar a wishlist
      user.wishlist.push(gameId);
      game.stats.wishlistCount += 1;
      await game.save();
      await user.save();

      return res.status(200).json({
        success: true,
        message: 'Juego agregado a la lista de deseos',
        inWishlist: true
      });
    }

  } catch (error) {
    console.error('Error en toggleWishlist:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar lista de deseos'
    });
  }
};

// ==========================================
// @desc    Obtener juegos por lanzarse
// @route   GET /api/games/upcoming
// @access  Public
// ==========================================
exports.getUpcomingGames = async (req, res) => {
  try {
    const games = await Game.find({ 
      isActive: true, 
      isPreOrder: true 
    })
      .limit(6)
      .sort({ releaseDate: 1 })
      .select('-reviews');

    res.status(200).json({
      success: true,
      count: games.length,
      games
    });

  } catch (error) {
    console.error('Error en getUpcomingGames:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener juegos próximos'
    });
  }
};