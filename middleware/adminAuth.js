// ==========================================
// Middleware: Verificar que el usuario sea administrador
// ==========================================
exports.isAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Acceso denegado. Solo administradores pueden acceder a este recurso.'
    });
  }

  next();
};

// ==========================================
// Middleware: Registrar acción de administrador
// ==========================================
exports.logAdminAction = (action) => {
  return (req, res, next) => {
    console.log(`[ADMIN ACTION] ${action} - Usuario: ${req.user?.username} - IP: ${req.ip} - Fecha: ${new Date().toISOString()}`);
    next();
  };
};