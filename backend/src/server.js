
const express = require('express');
const cors = require('cors');
const session = require('express-session');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

const uploadRoutes = require('./routes/uploadRoutes');
const googleAuthRoutes = require('./routes/googleAuthRoutes');
const adminAuthRoutes = require('./routes/adminAuthRoutes');
const youtubeRoutes = require('./routes/youtubeRoutes');
const instagramRoutes = require('./routes/instagramRoutes');

const SupabaseSessionStore = require('./config/supabaseSessionStore');
const requireAdmin = require('./middleware/requireAdmin');

// Render runs behind a reverse proxy.
app.set('trust proxy', 1);

// Allow only the frontend origins.
app.use(cors({
  origin: [
    'https://gatewayhill-sync.onrender.com',
    'http://localhost:5173',
  ],
  credentials: true,
}));

app.use(express.json());

// Session configuration.
if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET environment variable is missing.');
}

app.use(session({
  name: 'gatewayhill.sid',
  secret: process.env.SESSION_SECRET,
  store: new SupabaseSessionStore(),
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 24 * 60 * 60 * 1000,
},
}));

// Admin authentication routes.
app.use('/api/auth', adminAuthRoutes);

// Existing Google OAuth routes remain public.
app.use('/api/auth', googleAuthRoutes);

// Protect video upload routes.
app.use('/api/upload', requireAdmin, uploadRoutes);

// Protect YouTube publishing routes.
app.use('/api/youtube', requireAdmin, youtubeRoutes);

// Instagram OAuth routes remain public.
app.use('/api/instagram', instagramRoutes);

// Health check.
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'GatewayHillSync API is running!',
    timestamp: new Date().toISOString(),
  });
});

app.listen(PORT, () => {
  console.log(`GatewayHillSync server running on port ${PORT}`);
});
