const cloudinary = require('cloudinary').v2;
const env = require('./env');
const logger = require('../utils/logger');

let configured = false;

function initCloudinary() {
  if (!env.cloudinary.cloudName || !env.cloudinary.apiKey) {
    logger.warn('Cloudinary credentials not configured – file uploads will be stored locally');
    return false;
  }

  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });

  configured = true;
  logger.info('Cloudinary configured successfully');
  return true;
}

async function uploadToCloudinary(filePath, options = {}) {
  if (!configured) {
    throw new Error('Cloudinary is not configured');
  }

  const defaults = {
    folder: 'intellimeet',
    resource_type: 'auto',
    transformation: options.isAvatar
      ? [{ width: 256, height: 256, crop: 'fill', gravity: 'face' }]
      : undefined,
  };

  return cloudinary.uploader.upload(filePath, { ...defaults, ...options });
}

async function deleteFromCloudinary(publicId) {
  if (!configured) return;
  return cloudinary.uploader.destroy(publicId);
}

module.exports = {
  initCloudinary,
  uploadToCloudinary,
  deleteFromCloudinary,
  get isConfigured() { return configured; },
};
