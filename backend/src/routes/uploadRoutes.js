
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const {
  uploadMedia,
  createSignedUrl,
  deleteMedia,
} = require('../services/mediaStorageService');

const router = express.Router();

const uploadDirectory = path.join(__dirname, '../../uploads');

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

// Existing local upload configuration — kept for YouTube.
const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, uploadDirectory);
  },
  filename: (req, file, callback) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`;
    callback(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024,
  },
  fileFilter: (req, file, callback) => {
    if (file.mimetype.startsWith('video/')) {
      callback(null, true);
    } else {
      callback(new Error('Only video files are allowed.'));
    }
  },
});

// New temporary Supabase upload configuration.
const temporaryUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024,
  },
  fileFilter: (req, file, callback) => {
    const allowedTypes = [
      'video/mp4',
      'video/quicktime',
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (allowedTypes.includes(file.mimetype)) {
      callback(null, true);
    } else {
      callback(new Error('Unsupported media type.'));
    }
  },
});

// Existing YouTube upload endpoint — unchanged.
router.post('/video', upload.single('video'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'Please select a video file.',
    });
  }

  res.status(201).json({
    success: true,
    message: 'Video uploaded successfully.',
    video: {
      filename: req.file.filename,
      originalName: req.file.originalname,
      size: req.file.size,
      path: req.file.path,
    },
  });
});

// New temporary upload endpoint for Instagram and Facebook.
router.post('/temporary-media', temporaryUpload.single('media'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'Please select an image or video file.',
    });
  }

  let filePath;

  try {
    filePath = await uploadMedia(req.file);
    const signedUrl = await createSignedUrl(filePath, 3600);

    return res.status(201).json({
      success: true,
      message: 'Temporary media uploaded successfully.',
      media: {
        path: filePath,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        signedUrl,
      },
    });
  } catch (error) {
    if (filePath) {
      await deleteMedia(filePath).catch((cleanupError) => {
        console.error('Temporary media cleanup failed:', cleanupError.message);
      });
    }

    console.error('Temporary media upload failed:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Temporary media upload failed.',
    });
  }
});

module.exports = router;
