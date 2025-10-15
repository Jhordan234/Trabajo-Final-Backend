const User = require('../models/User');
const Order = require('../models/Order');

// ==========================================
// @desc    Obtener perfil de usuario
// @route   GET /api/users/:id
// @access  Private
// ==========================================
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('wishlist', 'title image price discount');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      user
    });

  } catch (error) {
    console.error('Error en getUserProfile:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener perfil'
    });
  }
};

// ==========================================
// @desc    Actualizar dirección de envío
// @route   PUT /api/users/shipping-address
// @access  Private
// ==========================================
exports.updateShippingAddress = async (req, res) => {
  try {
    const { street, city, state, zipCode, country } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        shippingAddress: {
          street,
          city,
          state,
          zipCode,
          country
        }
      },
      { new: true, runValidators: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      message: 'Dirección actualizada exitosamente',
      user
    });

  } catch (error) {
    console.error('Error en updateShippingAddress:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar dirección'
    });
  }
};

// ==========================================
// @desc    Actualizar preferencias de usuario
// @route   PUT /api/users/preferences
// @access  Private
// ==========================================
exports.updatePreferences = async (req, res) => {
  try {
    const { newsletter, notifications, favoriteGenres } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        preferences: {
          newsletter,
          notifications,
          favoriteGenres
        }
      },
      { new: true, runValidators: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      message: 'Preferencias actualizadas exitosamente',
      user
    });

  } catch (error) {
    console.error('Error en updatePreferences:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar preferencias'
    });
  }
};

// ==========================================
// @desc    Obtener lista de deseos del usuario
// @route   GET /api/users/wishlist
// @access  Private
// ==========================================
exports.getWishlist = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('wishlist', 'title image price discount rating category platforms');

    res.status(200).json({
      success: true,
      count: user.wishlist.length,
      wishlist: user.wishlist
    });

  } catch (error) {
    console.error('Error en getWishlist:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener lista de deseos'
    });
  }
};

// ==========================================
// @desc    Obtener historial de compras
// @route   GET /api/users/purchase-history
// @access  Private
// ==========================================
exports.getPurchaseHistory = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate({
        path: 'purchaseHistory.order',
        populate: {
          path: 'orderItems.game',
          select: 'title image'
        }
      });

    res.status(200).json({
      success: true,
      count: user.purchaseHistory.length,
      history: user.purchaseHistory
    });

  } catch (error) {
    console.error('Error en getPurchaseHistory:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener historial de compras'
    });
  }
};

// ==========================================
// @desc    Subir avatar de usuario
// @route   PUT /api/users/avatar
// @access  Private
// ==========================================
exports.uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No se proporcionó ningún archivo'
      });
    }

    const avatarUrl = `${req.protocol}://${req.get('host')}/uploads/profiles/${req.file.filename}`;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { avatar: avatarUrl },
      { new: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      message: 'Avatar actualizado exitosamente',
      avatar: avatarUrl,
      user
    });

  } catch (error) {
    console.error('Error en uploadAvatar:', error);
    res.status(500).json({
      success: false,
      message: 'Error al subir avatar'
    });
  }
};

// ==========================================
// @desc    Eliminar cuenta de usuario
// @route   DELETE /api/users/account
// @access  Private
// ==========================================
exports.deleteAccount = async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Por favor proporciona tu contraseña para confirmar'
      });
    }

    const user = await User.findById(req.user.id).select('+password');

    // Verificar contraseña
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Contraseña incorrecta'
      });
    }

    // Desactivar cuenta (no eliminar permanentemente)
    user.isActive = false;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Cuenta desactivada exitosamente'
    });

  } catch (error) {
    console.error('Error en deleteAccount:', error);
    res.status(500).json({
      success: false,
      message: 'Error al eliminar cuenta'
    });
  }
};