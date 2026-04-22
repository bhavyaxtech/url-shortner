'use strict';

const logger = require('../utils/logger');

/**
 * Centralised Express error handler.
 * Any error passed to next(err) lands here.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
  // Determine status code
  const status = err.status || err.statusCode || 500;

  // Log server errors in full; client errors at warn level
  if (status >= 500) {
    logger.error(`[${req.method} ${req.originalUrl}] ${err.stack || err.message}`);
  } else {
    logger.warn(`[${req.method} ${req.originalUrl}] ${status} — ${err.message}`);
  }

  // Never leak stack traces to clients in production
  const body = {
    success: false,
    error:   err.message || 'An unexpected error occurred',
  };

  if (process.env.NODE_ENV !== 'production' && err.stack) {
    body.stack = err.stack;
  }

  res.status(status).json(body);
};

module.exports = errorHandler;
