'use strict';

const express    = require('express');
const cors       = require('cors');
const morgan     = require('morgan');

const urlRoutes    = require('./routes/urlRoutes');
const errorHandler = require('./middleware/errorHandler');
const rateLimiter  = require('./middleware/rateLimiter');
const logger       = require('./utils/logger');

const app = express();

// ── Core middleware ────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ── HTTP request logging ───────────────────────────────────
app.use(morgan('combined', {
  stream: { write: (msg) => logger.http(msg.trim()) },
}));

// ── Rate limiter (applies globally) ───────────────────────
app.use(rateLimiter);

// ── Health check ───────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── API routes ─────────────────────────────────────────────
app.use('/', urlRoutes);

// ── 404 handler ────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
});

// ── Global error handler ───────────────────────────────────
app.use(errorHandler);

module.exports = app;
