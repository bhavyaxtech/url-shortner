'use strict';

const rateLimit = require('express-rate-limit');

/**
 * Global rate limiter — 100 requests per 15 minutes per IP by default.
 * Override via environment variables.
 */
const rateLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || String(15 * 60 * 1000), 10),
  max:      parseInt(process.env.RATE_LIMIT_MAX        || '100', 10),
  standardHeaders: true,   // Return rate limit info in `RateLimit-*` headers
  legacyHeaders:   false,  // Disable `X-RateLimit-*` headers
  message: {
    success: false,
    error:   'Too many requests — please try again later',
  },
  skip: (req) => req.path === '/health', // never rate-limit the health check
});

module.exports = rateLimiter;
