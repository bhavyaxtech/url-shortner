'use strict';

const urlService = require('../services/urlService');
const logger     = require('../utils/logger');

const BASE_URL = () => process.env.BASE_URL || 'http://localhost:3000';

const urlController = {
  /**
   * POST /shorten
   * Body: { url, customCode?, expiresAt? }
   */
  async shorten(req, res, next) {
    try {
      const { url, customCode, expiresAt } = req.body;

      const record = await urlService.shorten({
        originalUrl: url,
        customCode:  customCode || undefined,
        expiresAt:   expiresAt  || undefined,
      });

      const shortUrl = `${BASE_URL()}/${record.short_code}`;

      logger.info(`Shortened: ${url} → ${shortUrl}`);

      return res.status(201).json({
        success:      true,
        short_url:    shortUrl,
        short_code:   record.short_code,
        original_url: record.original_url,
        clicks:       record.clicks,
        created_at:   record.created_at,
        expires_at:   record.expires_at || null,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /:code
   * Redirects to the original URL.
   */
  async redirect(req, res, next) {
    try {
      const { code } = req.params;
      const meta = {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'] || null,
        referer:   req.headers['referer']    || null,
      };

      const originalUrl = await urlService.resolve(code, meta);

      // 301 = permanent (cached by browsers) | 302 = temporary (tracking-friendly)
      return res.redirect(302, originalUrl);
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /stats/:code
   * Returns click stats for a short code.
   */
  async stats(req, res, next) {
    try {
      const { code } = req.params;
      const stats    = await urlService.getStats(code);

      return res.json({
        success:        true,
        short_code:     stats.short_code,
        short_url:      `${BASE_URL()}/${stats.short_code}`,
        original_url:   stats.original_url,
        clicks:         stats.clicks,
        last_clicked_at: stats.last_clicked_at || null,
        created_at:     stats.created_at,
        expires_at:     stats.expires_at || null,
      });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = urlController;
