const Notification = require('../models/Notification');

// ==========================================
// @desc    Obtener notificaciones del usuario
// @route   GET /api/notifications
// @access  Private
// ==========================================
exports.getNotifications = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const notifications = await Notification.find({ recipient: req.user.id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    const total = await Notification.countDocuments({ recipient: req.user.id });
    const unreadCount = await Notification.countDocuments({ 
      recipient: req.user.id, 
      isRead: false 
    });

    res.status(200).json({
      success: true,
      count: notifications.length,
      total,
      unreadCount,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      notifications
    });

  } catch (error) {
    console.error('Error en getNotifications:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener notificaciones'
    });
  }
};

// ==========================================
// @desc    Marcar notificación como leída
// @route   PUT /api/notifications/:id/read
// @access  Private
// ==========================================
exports.markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notificación no encontrada'
      });
    }

    // Verificar que sea el destinatario
    if (notification.recipient.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'No autorizado'
      });
    }

    await notification.markAsRead();

    res.status(200).json({
      success: true,
      message: 'Notificación marcada como leída',
      notification
    });

  } catch (error) {
    console.error('Error en markAsRead:', error);
    res.status(500).json({
      success: false,
      message: 'Error al marcar notificación'
    });
  }
};

// ==========================================
// @desc    Marcar todas las notificaciones como leídas
// @route   PUT /api/notifications/read-all
// @access  Private
// ==========================================
exports.markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user.id, isRead: false },
      { isRead: true, readAt: Date.now() }
    );

    res.status(200).json({
      success: true,
      message: 'Todas las notificaciones marcadas como leídas'
    });

  } catch (error) {
    console.error('Error en markAllAsRead:', error);
    res.status(500).json({
      success: false,
      message: 'Error al marcar notificaciones'
    });
  }
};

// ==========================================
// @desc    Eliminar notificación
// @route   DELETE /api/notifications/:id
// @access  Private
// ==========================================
exports.deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notificación no encontrada'
      });
    }

    // Verificar que sea el destinatario
    if (notification.recipient.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'No autorizado'
      });
    }

    await notification.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Notificación eliminada'
    });

  } catch (error) {
    console.error('Error en deleteNotification:', error);
    res.status(500).json({
      success: false,
      message: 'Error al eliminar notificación'
    });
  }
};

// ==========================================
// @desc    Obtener contador de notificaciones no leídas
// @route   GET /api/notifications/unread-count
// @access  Private
// ==========================================
exports.getUnreadCount = async (req, res) => {
  try {
    const count = await Notification.countDocuments({
      recipient: req.user.id,
      isRead: false
    });

    res.status(200).json({
      success: true,
      count
    });

  } catch (error) {
    console.error('Error en getUnreadCount:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener contador'
    });
  }
};