const express = require('express');
const crypto = require('crypto');
const { rateLimit } = require('express-rate-limit');
const router = express.Router();
const allowedOrigins = new Set([
  'https://gatewayhill-sync.onrender.com',
  'http://localhost:5173',
]);

router.use((req, res, next) => {
  if (req.method !== 'POST') return next();

  const origin = req.get('Origin');

  if (!origin || !allowedOrigins.has(origin)) {
    return res.status(403).json({
      success: false,
      message: 'Request origin not allowed.',
    });
  }

  next();
});
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },
});
function passwordsMatch(input, expected) {
  if (typeof input !== 'string' || !expected) return false;

  const inputBuffer = Buffer.from(input);
  const expectedBuffer = Buffer.from(expected);

  return (
    inputBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(inputBuffer, expectedBuffer)
  );
}

// Admin login
router.post('/login', loginLimiter, (req, res, next) => {
  const adminPassword = process.env.ADMIN_PASSWORD;
  const { password } = req.body || {};

  if (!adminPassword) {
    return res.status(500).json({
      success: false,
      message: 'Admin authentication is not configured.',
    });
  }

  if (!passwordsMatch(password, adminPassword)) {
    return res.status(401).json({
      success: false,
      message: 'Invalid password.',
    });
  }

  req.session.regenerate((error) => {
    if (error) return next(error);

    req.session.authenticated = true;

    req.session.save((saveError) => {
      if (saveError) return next(saveError);

      res.json({
        success: true,
        message: 'Login successful.',
      });
    });
  });
});

// Check login status
router.get('/me', (req, res) => {
  res.json({
    authenticated: req.session?.authenticated === true,
  });
});

// Admin logout
router.post('/logout', (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);

    res.clearCookie('gatewayhill.sid');
    res.json({
      success: true,
      message: 'Logged out successfully.',
    });
  });
});

module.exports = router;