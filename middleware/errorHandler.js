// ==========================================
// Middleware: Manejo centralizado de errores
// ==========================================
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log del error en consola (desarrollo)
  if (process.env.NODE_ENV === 'development') {
    console.error('❌ Error:', err);
  }

  // Error de CastError de Mongoose (ID inválido)
  if (err.name === 'CastError') {
    const message = 'Recurso no encontrado';
    error = {
      statusCode: 404,
      message
    };
  }

  // Error de duplicado en Mongoose (11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const message = `El ${field} ya está en uso`;
    error = {
      statusCode: 400,
      message
    };
  }

  // Error de validación de Mongoose
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(val => val.message).join(', ');
    error = {
      statusCode: 400,
      message
    };
  }

  // Error de JWT inválido
  if (err.name === 'JsonWebTokenError') {
    const message = 'Token inválido';
    error = {
      statusCode: 401,
      message
    };
  }

  // Error de JWT expirado
  if (err.name === 'TokenExpiredError') {
    const message = 'Token expirado';
    error = {
      statusCode: 401,
      message
    };
  }

  // Error de Multer (subida de archivos)
  if (err.name === 'MulterError') {
    let message = 'Error al subir el archivo';
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'El archivo es demasiado grande';
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'Demasiados archivos';
    }
    error = {
      statusCode: 400,
      message
    };
  }

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || 'Error del servidor',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = errorHandler;