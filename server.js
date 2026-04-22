'use strict';

require('dotenv').config();

const app    = require('./src/app');
const db     = require('./src/config/db');
const logger = require('./src/utils/logger');

const PORT = process.env.PORT || 3000;

// ── Verify DB connection, then start ──────────────────────
(async () => {
  try {
    await db.query('SELECT 1');
    logger.info('✅  PostgreSQL connected');

    const server = app.listen(PORT, () => {
      logger.info(`🚀  URL Shortener running on port ${PORT}  [${process.env.NODE_ENV}]`);
    });

    // ── Graceful shutdown ──────────────────────────────────
    const shutdown = async (signal) => {
      logger.info(`${signal} received — shutting down gracefully…`);
      server.close(async () => {
        await db.end();
        logger.info('💤  Server closed');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT',  () => shutdown('SIGINT'));

  } catch (err) {
    logger.error('❌  Failed to connect to PostgreSQL:', err.message);
    process.exit(1);
  }
})();
