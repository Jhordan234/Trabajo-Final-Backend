const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Crear directorios si no existen
const createDirIfNotExists = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

// ==========================================
// Configuración de almacenamiento
// ==========================================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadPath = 'uploads/';
    
    if (file.fieldname === 'gameImage') {
      uploadPath = 'uploads/games/';
    } else if (file.fieldname === 'avatar') {
      uploadPath = 'uploads/profiles/';
    }
    
    createDirIfNotExists(uploadPath);
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// ==========================================
// Filtro de archivos (solo imágenes)
// ==========================================
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Solo se permiten archivos de imagen (jpeg, jpg, png, gif, webp)'));
  }
};

// ==========================================
// Configuración de Multer
// ==========================================
const upload = multer({
  storage: storage,
  fileFilter: fileFilter
});

// ==========================================
// Exports
// ==========================================
module.exports = {
  uploadGameImage: upload.single('gameImage'),
  uploadGameImages: upload.array('gameImages', 5),
  uploadAvatar: upload.single('avatar')
};