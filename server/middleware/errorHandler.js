const AppError = require('../utils/AppError');
const logger = require('../utils/logger');
const env = require('../config/env');

const handleCastError = (err) => {
  return AppError.badRequest(`Invalid ${err.path}: ${err.value}`);
};

const handleDuplicateKey = (err) => {
  const field = Object.keys(err.keyValue)[0];
  return AppError.conflict(`A record with this ${field} already exists`);
};

const handleValidationError = (err) => {
  const messages = Object.values(err.errors).map((e) => e.message);
  return AppError.badRequest('Validation failed', messages);
};

const errorHandler = (err, req, res, _next) => {
  let error = { ...err, message: err.message, stack: err.stack };

  if (err.name === 'CastError') error = handleCastError(err);
  if (err.code === 11000) error = handleDuplicateKey(err);
  if (err.name === 'ValidationError') error = handleValidationError(err);

  const statusCode = error.statusCode || 500;
  const status = error.status || 'error';

  if (statusCode >= 500) {
    logger.error(`${statusCode} - ${error.message}`, {
      url: req.originalUrl,
      method: req.method,
      stack: error.stack,
    });
  }

  const response = {
    success: false,
    status,
    message: statusCode === 500 && env.isProd ? 'Something went wrong' : error.message,
  };

  if (error.details) response.details = error.details;
  if (env.isDev && error.stack) response.stack = error.stack;

  res.status(statusCode).json(response);
};

module.exports = errorHandler;
