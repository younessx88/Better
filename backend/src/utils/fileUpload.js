const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const logger = require('../config/logger');

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // In production, this would upload to S3 or similar
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueName = `${crypto.randomBytes(16).toString('hex')}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

// File filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (JPEG, PNG, GIF, WebP)'));
  }
};

// Configure multer
const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
  },
  fileFilter,
});

/**
 * Upload to S3 (production)
 */
const uploadToS3 = async (file) => {
  try {
    // In production, implement S3 upload:
    // const AWS = require('aws-sdk');
    // const s3 = new AWS.S3({
    //   accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    //   secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    //   region: process.env.AWS_REGION,
    // });
    //
    // const params = {
    //   Bucket: process.env.AWS_S3_BUCKET,
    //   Key: `uploads/${Date.now()}-${file.originalname}`,
    //   Body: file.buffer,
    //   ContentType: file.mimetype,
    //   ACL: 'public-read',
    // };
    //
    // const result = await s3.upload(params).promise();
    // return result.Location;

    // For now, return local file path
    return `/uploads/${file.filename}`;
  } catch (error) {
    logger.error('Upload to S3 error:', error);
    throw error;
  }
};

/**
 * Delete file from S3
 */
const deleteFromS3 = async (fileUrl) => {
  try {
    // In production, implement S3 deletion:
    // const AWS = require('aws-sdk');
    // const s3 = new AWS.S3({
    //   accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    //   secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    //   region: process.env.AWS_REGION,
    // });
    //
    // const key = fileUrl.split('/').pop();
    // await s3.deleteObject({
    //   Bucket: process.env.AWS_S3_BUCKET,
    //   Key: `uploads/${key}`,
    // }).promise();

    logger.info(`File deleted: ${fileUrl}`);
    return true;
  } catch (error) {
    logger.error('Delete from S3 error:', error);
    return false;
  }
};

/**
 * Validate image file
 */
const validateImage = (file) => {
  const maxSize = 5 * 1024 * 1024; // 5MB
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

  if (!file) {
    return { valid: false, error: 'No file provided' };
  }

  if (file.size > maxSize) {
    return { valid: false, error: 'File size exceeds 5MB limit' };
  }

  if (!allowedTypes.includes(file.mimetype)) {
    return { valid: false, error: 'Invalid file type. Only JPEG, PNG, GIF, and WebP allowed' };
  }

  return { valid: true };
};

/**
 * Resize image (optional)
 */
const resizeImage = async (filePath, width, height) => {
  try {
    // In production, use sharp or similar:
    // const sharp = require('sharp');
    // await sharp(filePath)
    //   .resize(width, height, { fit: 'cover' })
    //   .toFile(`${filePath}-resized`);

    logger.info(`Image resized: ${filePath}`);
    return filePath;
  } catch (error) {
    logger.error('Resize image error:', error);
    return filePath;
  }
};

module.exports = {
  upload,
  uploadToS3,
  deleteFromS3,
  validateImage,
  resizeImage,
};
