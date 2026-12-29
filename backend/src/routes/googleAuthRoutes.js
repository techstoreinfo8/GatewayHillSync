
const express = require('express');
const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

const router = express.Router();

const TOKEN_DIR = path.join(__dirname, '../../.tokens');
const TOKEN_PATH = path.join(TOKEN_DIR, 'youtube-token.json');

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_CALLBACK_URL
);

// Start Google authorization
router.get('/google', (req, res) => {
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: ['https://www.googleapis.com/auth/youtube.upload'],
  });

  res.redirect(authUrl);
});

// Handle Google's OAuth callback
router.get('/google/callback', async (req, res) => {
  try {
    const { code } = req.query;

    if (!code) {
      return res.status(400).send('Google authorization code is missing.');
    }

    const { tokens } = await oauth2Client.getToken(code);

    fs.mkdirSync(TOKEN_DIR, { recursive: true });
    fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));

    res.send('YouTube authorization successful! You can close this page.');
  } catch (error) {
    console.error('Google OAuth error:', error.message);
    res.status(500).send('YouTube authorization failed. Check backend logs.');
  }
});

module.exports = router;
