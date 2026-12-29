
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const uploadRoutes = require('./routes/uploadRoutes');
const googleAuthRoutes = require('./routes/googleAuthRoutes');
const youtubeRoutes = require('./routes/youtubeRoutes');
const instagramRoutes = require('./routes/instagramRoutes');
app.use(cors());
app.use(express.json());
app.use('/api/upload', uploadRoutes);
app.use('/api/auth', googleAuthRoutes);
app.use('/api/youtube', youtubeRoutes);
app.use('/api/instagram', instagramRoutes);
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
