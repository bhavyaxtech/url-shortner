'use strict';

const db = require('../config/db');

const urlModel = {
  /**
   * Find a URL record by its short code.
   */
  async findByCode(shortCode) {
    const { rows } = await db.query(
      `SELECT id, short_code, original_url, clicks, created_at, expires_at
         FROM urls
        WHERE short_code = $1
        LIMIT 1`,
      [shortCode]
    );
    return rows[0] || null;
  },

  /**
   * Find a URL record by the original URL (to avoid duplicates).
   */
  async findByOriginalUrl(originalUrl) {
    const { rows } = await db.query(
      `SELECT id, short_code, original_url, clicks, created_at
         FROM urls
        WHERE original_url = $1
        LIMIT 1`,
      [originalUrl]
    );
    return rows[0] || null;
  },

  /**
   * Insert a new short URL mapping.
   */
  async create({ shortCode, originalUrl, expiresAt = null }) {
    const { rows } = await db.query(
      `INSERT INTO urls (short_code, original_url, expires_at)
            VALUES ($1, $2, $3)
         RETURNING id, short_code, original_url, clicks, created_at, expires_at`,
      [shortCode, originalUrl, expiresAt]
    );
    return rows[0];
  },

  /**
   * Atomically increment the click counter and return updated row.
   */
  async incrementClicks(id) {
    const { rows } = await db.query(
      `UPDATE urls
          SET clicks = clicks + 1
        WHERE id = $1
        RETURNING clicks`,
      [id]
    );
    return rows[0] || null;
  },

  /**
   * Log an individual click for audit purposes.
   */
  async logClick({ urlId, ipAddress, userAgent, referer }) {
    await db.query(
      `INSERT INTO click_logs (url_id, ip_address, user_agent, referer)
            VALUES ($1, $2, $3, $4)`,
      [urlId, ipAddress || null, userAgent || null, referer || null]
    );
  },

  /**
   * Retrieve stats for a short code.
   */
  async getStats(shortCode) {
    const { rows } = await db.query(
      `SELECT u.id,
              u.short_code,
              u.original_url,
              u.clicks,
              u.created_at,
              u.expires_at,
              COUNT(cl.id)::int AS log_count,
              MAX(cl.clicked_at)  AS last_clicked_at
         FROM urls u
    LEFT JOIN click_logs cl ON cl.url_id = u.id
        WHERE u.short_code = $1
     GROUP BY u.id`,
      [shortCode]
    );
    return rows[0] || null;
  },
};

module.exports = urlModel;
