
const express = require('express');
const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

const router = express.Router();

const TOKEN_PATH = path.join(__dirname, '../../.tokens/youtube-token.json');
const UPLOAD_DIR = path.join(__dirname, '../../uploads');

router.post('/publish', async (req, res) => {
  try {
    const {
  filename,
  title,
  description,
  privacyStatus = 'private',
} = req.body;
if (!['private', 'unlisted', 'public'].includes(privacyStatus)) {
  return res.status(400).json({
    success: false,
    message: 'Invalid YouTube privacy setting.',
  });
}

    if (!filename || !title) {
      return res.status(400).json({
        success: false,
        message: 'Video filename and title are required.',
      });
    }

    // Prevent path traversal and allow only a filename.
    if (path.basename(filename) !== filename) {
      return res.status(400).json({
        success: false,
        message: 'Invalid video filename.',
      });
    }

    const videoPath = path.join(UPLOAD_DIR, filename);

    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({
        success: false,
        message: 'Uploaded video not found.',
      });
    }

    if (!fs.existsSync(TOKEN_PATH)) {
      return res.status(401).json({
        success: false,
        message: 'Connect your YouTube account first.',
      });
    }

    const tokens = JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf8'));

    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_CALLBACK_URL
    );

    oauth2Client.setCredentials(tokens);

    const youtube = google.youtube({
      version: 'v3',
      auth: oauth2Client,
    });

    const response = await youtube.videos.insert({
      part: ['snippet', 'status'],
      requestBody: {
        snippet: {
          title: title.substring(0, 100),
          description: description || '',
          categoryId: '22',
        },
        status: {
          privacyStatus: privacyStatus,
          selfDeclaredMadeForKids: false,
        },
      },
      media: {
        body: fs.createReadStream(videoPath),
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Video uploaded to YouTube successfully.',
      videoId: response.data.id,
      privacyStatus: response.data.status.privacyStatus,
      videoUrl: `https://www.youtube.com/watch?v=${response.data.id}`,
    });
  } catch (error) {
    console.error('YouTube publishing error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'YouTube publishing failed.',
      error: error.message,
    });
  }
});

module.exports = router;
