'use strict';

const urlModel            = require('../models/urlModel');
const cache               = require('./cacheService');
const { generateShortCode } = require('../utils/shortCode');
const logger              = require('../utils/logger');

const MAX_RETRIES = 5; // collision retries

const urlService = {
  /**
   * Create (or return existing) short URL for the given original URL.
   *
   * @param {object} opts
   * @param {string}  opts.originalUrl
   * @param {string}  [opts.customCode]   - user-supplied alias
   * @param {string}  [opts.expiresAt]    - ISO date string
   * @returns {Promise<object>} URL record
   */
  async shorten({ originalUrl, customCode, expiresAt }) {
    // 1. Return existing mapping if the URL was already shortened
    if (!customCode) {
      const existing = await urlModel.findByOriginalUrl(originalUrl);
      if (existing) {
        logger.debug(`Cache hit (DB): reusing code "${existing.short_code}"`);
        return existing;
      }
    }

    // 2. Custom code — check availability
    if (customCode) {
      const taken = await urlModel.findByCode(customCode);
      if (taken) {
        const err = new Error(`Custom alias "${customCode}" is already taken`);
        err.status = 409;
        throw err;
      }
      const record = await urlModel.create({
        shortCode:   customCode,
        originalUrl,
        expiresAt:   expiresAt || null,
      });
      cache.set(customCode, record);
      return record;
    }

    // 3. Auto-generate unique code (retry on collision)
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      const shortCode = generateShortCode();
      try {
        const record = await urlModel.create({ shortCode, originalUrl, expiresAt });
        cache.set(shortCode, record);
        logger.debug(`Short code "${shortCode}" created (attempt ${attempt})`);
        return record;
      } catch (err) {
        // PostgreSQL unique-violation code = 23505
        if (err.code === '23505' && attempt < MAX_RETRIES) {
          logger.warn(`Collision on "${shortCode}", retrying…`);
          continue;
        }
        throw err;
      }
    }

    const fatalErr = new Error('Failed to generate a unique short code — please retry');
    fatalErr.status = 500;
    throw fatalErr;
  },

  /**
   * Resolve a short code to its original URL and track the click.
   *
   * @param {string} shortCode
   * @param {object} meta  - { ipAddress, userAgent, referer }
   * @returns {Promise<string>} originalUrl
   */
  async resolve(shortCode, meta = {}) {
    // 1. Cache hit
    const cached = cache.get(shortCode);
    if (cached) {
      logger.debug(`Cache hit (memory): "${shortCode}"`);
      // Fire-and-forget click tracking
      Promise.all([
        urlModel.incrementClicks(cached.id),
        urlModel.logClick({ urlId: cached.id, ...meta }),
      ]).catch((e) => logger.error('Click tracking error:', e.message));
      return cached.original_url;
    }

    // 2. DB lookup
    const record = await urlModel.findByCode(shortCode);
    if (!record) {
      const err = new Error('Short URL not found');
      err.status = 404;
      throw err;
    }

    // 3. Check expiry
    if (record.expires_at && new Date(record.expires_at) < new Date()) {
      const err = new Error('This short URL has expired');
      err.status = 410;
      throw err;
    }

    // 4. Populate cache for next hit
    cache.set(shortCode, record);

    // 5. Track click (fire-and-forget)
    Promise.all([
      urlModel.incrementClicks(record.id),
      urlModel.logClick({ urlId: record.id, ...meta }),
    ]).catch((e) => logger.error('Click tracking error:', e.message));

    return record.original_url;
  },

  /**
   * Return stats for a short code.
   */
  async getStats(shortCode) {
    const stats = await urlModel.getStats(shortCode);
    if (!stats) {
      const err = new Error('Short URL not found');
      err.status = 404;
      throw err;
    }
    return stats;
  },
};

module.exports = urlService;
