const supabase = require('../config/supabase');
const { randomUUID } = require('crypto');
const path = require('path');

const BUCKET = process.env.SUPABASE_BUCKET || 'publishing-temp';

const ALLOWED_TYPES = [
  'video/mp4',
  'video/quicktime',
  'image/jpeg',
  'image/png',
  'image/webp',
];

async function uploadMedia(file) {
  if (!file || !file.buffer) {
    throw new Error('A valid media file is required.');
  }

  if (!ALLOWED_TYPES.includes(file.mimetype)) {
    throw new Error('Unsupported media type.');
  }

  const extension = path.extname(file.originalname).toLowerCase();
  const filePath = `${randomUUID()}${extension}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) {
    throw new Error(`Supabase upload failed: ${error.message}`);
  }

  return filePath;
}

async function createSignedUrl(filePath, expiresIn = 3600) {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(filePath, expiresIn);

  if (error) {
    throw new Error(`Signed URL creation failed: ${error.message}`);
  }

  return data.signedUrl;
}

async function deleteMedia(filePath) {
  const { error } = await supabase.storage
    .from(BUCKET)
    .remove([filePath]);

  if (error) {
    throw new Error(`Supabase cleanup failed: ${error.message}`);
  }

  return true;
}

module.exports = {
  uploadMedia,
  createSignedUrl,
  deleteMedia,
};
