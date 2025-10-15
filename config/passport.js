const GoogleStrategy = require('passport-google-oauth20').Strategy;
const GitHubStrategy = require('passport-github2').Strategy;
const JwtStrategy = require('passport-jwt').Strategy;
const ExtractJwt = require('passport-jwt').ExtractJwt;
const User = require('../models/User');

module.exports = (passport) => {
  
  // ==========================================
  // JWT Strategy
  // ==========================================
  const jwtOptions = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: process.env.JWT_SECRET
  };

  passport.use(new JwtStrategy(jwtOptions, async (jwt_payload, done) => {
    try {
      const user = await User.findById(jwt_payload.id).select('-password');
      
      if (user) {
        return done(null, user);
      }
      return done(null, false);
    } catch (error) {
      return done(error, false);
    }
  }));

  // ==========================================
  // Google OAuth Strategy
  // ==========================================
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      // Buscar usuario existente
      let user = await User.findOne({ 
        $or: [
          { googleId: profile.id },
          { email: profile.emails[0].value }
        ]
      });

      if (user) {
        // Si existe pero no tiene googleId, actualizarlo
        if (!user.googleId) {
          user.googleId = profile.id;
          await user.save();
        }
        return done(null, user);
      }

      // Crear nuevo usuario
      user = await User.create({
        googleId: profile.id,
        email: profile.emails[0].value,
        username: profile.displayName || profile.emails[0].value.split('@')[0],
        firstName: profile.name.givenName,
        lastName: profile.name.familyName,
        avatar: profile.photos[0]?.value,
        provider: 'google',
        isVerified: true
      });

      done(null, user);
    } catch (error) {
      console.error('Error en Google Strategy:', error);
      done(error, null);
    }
  }));

  // ==========================================
  // GitHub OAuth Strategy
  // ==========================================
  passport.use(new GitHubStrategy({
    clientID: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    callbackURL: process.env.GITHUB_CALLBACK_URL,
    scope: ['user:email']
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      // Buscar usuario existente
      let user = await User.findOne({ 
        $or: [
          { githubId: profile.id },
          { email: profile.emails?.[0]?.value }
        ]
      });

      if (user) {
        // Si existe pero no tiene githubId, actualizarlo
        if (!user.githubId) {
          user.githubId = profile.id;
          await user.save();
        }
        return done(null, user);
      }

      // Crear nuevo usuario
      user = await User.create({
        githubId: profile.id,
        email: profile.emails?.[0]?.value || `${profile.username}@github.local`,
        username: profile.username || profile.displayName,
        firstName: profile.displayName?.split(' ')[0] || profile.username,
        lastName: profile.displayName?.split(' ')[1] || '',
        avatar: profile.photos?.[0]?.value,
        provider: 'github',
        isVerified: true
      });

      done(null, user);
    } catch (error) {
      console.error('Error en GitHub Strategy:', error);
      done(error, null);
    }
  }));

  // ==========================================
  // Serialize/Deserialize User
  // ==========================================
  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id, done) => {
    try {
      const user = await User.findById(id).select('-password');
      done(null, user);
    } catch (error) {
      done(error, null);
    }
  });
};