const express = require('express');
const passport = require('passport');
const {
  register,
  login,
  getMe,
  logout,
  updateProfile,
  updatePassword,
  forgotPassword,
  resetPassword,
  googleCallback,
  githubCallback
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// ==========================================
// Rutas de autenticación local
// ==========================================
router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.put('/updateprofile', protect, updateProfile);
router.put('/updatepassword', protect, updatePassword);
router.post('/forgotpassword', forgotPassword);
router.put('/resetpassword/:resettoken', resetPassword);

// ==========================================
// OAuth - Google
// ==========================================
router.get('/google',
  passport.authenticate('google', { 
    scope: ['profile', 'email'] 
  })
);

router.get('/google/callback',
  passport.authenticate('google', { 
    failureRedirect: '/login',
    session: false 
  }),
  googleCallback
);

// ==========================================
// OAuth - GitHub
// ==========================================
router.get('/github',
  passport.authenticate('github', { 
    scope: ['user:email'] 
  })
);

router.get('/github/callback',
  passport.authenticate('github', { 
    failureRedirect: '/login',
    session: false 
  }),
  githubCallback
);

module.exports = router;