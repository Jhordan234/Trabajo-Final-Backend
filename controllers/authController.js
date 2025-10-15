const User = require('../models/User');
const Notification = require('../models/Notification');
const { generateToken, sendTokenResponse } = require('../middleware/auth');
const crypto = require('crypto');

// ==========================================
// @desc    Registrar nuevo usuario
// @route   POST /api/auth/register
// @access  Public
// ==========================================
exports.register = async (req, res) => {
  try {
    const { username, email, password, firstName, lastName, birthdate } = req.body;

    // Verificar si el usuario ya existe
    const userExists = await User.findOne({ 
      $or: [{ email }, { username }] 
    });

    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'El email o nombre de usuario ya está en uso'
      });
    }

    // Crear usuario
    const user = await User.create({
      username,
      email,
      password,
      firstName,
      lastName,
      birthdate,
      provider: 'local'
    });

    // Notificar al admin sobre nuevo usuario
    const admin = await User.findOne({ role: 'admin' });
    if (admin) {
      await Notification.createNewUserNotification(admin._id, user._id, username);
      
      // Emitir notificación en tiempo real
      if (global.io) {
        global.io.to('admin-room').emit('new-user', {
          userId: user._id,
          username: username,
          timestamp: new Date()
        });
      }
    }

    // Enviar respuesta con token
    sendTokenResponse(user, 201, res, 'Usuario registrado exitosamente');

  } catch (error) {
    console.error('Error en register:', error);
    res.status(500).json({
      success: false,
      message: 'Error al registrar usuario',
      error: error.message
    });
  }
};

// ==========================================
// @desc    Login de usuario
// @route   POST /api/auth/login
// @access  Public
// ==========================================
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validar email y password
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Por favor proporciona email y contraseña'
      });
    }

    // Buscar usuario (incluir password)
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    // Verificar contraseña
    const isMatch = await user.matchPassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    // Verificar si está activo
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Tu cuenta ha sido desactivada. Contacta al administrador.'
      });
    }

    // Actualizar último login
    user.lastLogin = Date.now();
    await user.save();

    // Enviar respuesta con token
    sendTokenResponse(user, 200, res, 'Inicio de sesión exitoso');

  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({
      success: false,
      message: 'Error al iniciar sesión',
      error: error.message
    });
  }
};

// ==========================================
// @desc    Obtener usuario actual
// @route   GET /api/auth/me
// @access  Private
// ==========================================
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('wishlist', 'title image price discount')
      .select('-password');

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    console.error('Error en getMe:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener usuario'
    });
  }
};

// ==========================================
// @desc    Logout de usuario
// @route   POST /api/auth/logout
// @access  Private
// ==========================================
exports.logout = (req, res) => {
  res.cookie('token', 'none', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true
  });

  res.status(200).json({
    success: true,
    message: 'Logout exitoso'
  });
};

// ==========================================
// @desc    Actualizar perfil de usuario
// @route   PUT /api/auth/updateprofile
// @access  Private
// ==========================================
exports.updateProfile = async (req, res) => {
  try {
    const fieldsToUpdate = {
      username: req.body.username,
      email: req.body.email,
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      phone: req.body.phone,
      birthdate: req.body.birthdate
    };

    // Eliminar campos undefined
    Object.keys(fieldsToUpdate).forEach(key => 
      fieldsToUpdate[key] === undefined && delete fieldsToUpdate[key]
    );

    const user = await User.findByIdAndUpdate(
      req.user.id,
      fieldsToUpdate,
      {
        new: true,
        runValidators: true
      }
    ).select('-password');

    res.status(200).json({
      success: true,
      message: 'Perfil actualizado exitosamente',
      user
    });

  } catch (error) {
    console.error('Error en updateProfile:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar perfil',
      error: error.message
    });
  }
};

// ==========================================
// @desc    Cambiar contraseña
// @route   PUT /api/auth/updatepassword
// @access  Private
// ==========================================
exports.updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Por favor proporciona la contraseña actual y la nueva'
      });
    }

    const user = await User.findById(req.user.id).select('+password');

    // Verificar contraseña actual
    const isMatch = await user.matchPassword(currentPassword);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Contraseña actual incorrecta'
      });
    }

    user.password = newPassword;
    await user.save();

    sendTokenResponse(user, 200, res, 'Contraseña actualizada exitosamente');

  } catch (error) {
    console.error('Error en updatePassword:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar contraseña',
      error: error.message
    });
  }
};

// ==========================================
// @desc    Recuperar contraseña
// @route   POST /api/auth/forgotpassword
// @access  Public
// ==========================================
exports.forgotPassword = async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No existe usuario con ese email'
      });
    }

    // Generar token de reseteo
    const resetToken = crypto.randomBytes(20).toString('hex');

    // Hash token y guardarlo
    user.resetPasswordToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutos

    await user.save();

    // Crear URL de reseteo
    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

    // TODO: Enviar email con el link de reseteo
    // await sendEmail({ ... });

    res.status(200).json({
      success: true,
      message: 'Email de recuperación enviado',
      resetToken // Remover en producción
    });

  } catch (error) {
    console.error('Error en forgotPassword:', error);
    res.status(500).json({
      success: false,
      message: 'Error al procesar recuperación de contraseña'
    });
  }
};

// ==========================================
// @desc    Resetear contraseña
// @route   PUT /api/auth/resetpassword/:resettoken
// @access  Public
// ==========================================
exports.resetPassword = async (req, res) => {
  try {
    // Hash del token de la URL
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(req.params.resettoken)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Token inválido o expirado'
      });
    }

    // Establecer nueva contraseña
    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    sendTokenResponse(user, 200, res, 'Contraseña restablecida exitosamente');

  } catch (error) {
    console.error('Error en resetPassword:', error);
    res.status(500).json({
      success: false,
      message: 'Error al resetear contraseña'
    });
  }
};

// ==========================================
// @desc    Callback de Google OAuth
// @route   GET /api/auth/google/callback
// @access  Public
// ==========================================
exports.googleCallback = (req, res) => {
  const token = generateToken(req.user._id);
  
  // Actualizar último login
  req.user.lastLogin = Date.now();
  req.user.save();

  // Redirigir al frontend con el token
  res.redirect(`${process.env.CLIENT_URL}/auth/success?token=${token}`);
};

// ==========================================
// @desc    Callback de GitHub OAuth
// @route   GET /api/auth/github/callback
// @access  Public
// ==========================================
exports.githubCallback = (req, res) => {
  const token = generateToken(req.user._id);
  
  // Actualizar último login
  req.user.lastLogin = Date.now();
  req.user.save();

  // Redirigir al frontend con el token
  res.redirect(`${process.env.CLIENT_URL}/auth/success?token=${token}`);
};