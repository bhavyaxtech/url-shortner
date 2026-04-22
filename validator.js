'use strict';

const validator = require('validator');

/**
 * Validates POST /shorten request body.
 */
const validateShorten = (req, res, next) => {
  const { url, customCode, expiresAt } = req.body;

  // ── url ──────────────────────────────────────────────────
  if (!url || typeof url !== 'string') {
    return res.status(400).json({
      success: false,
      error:   'Field "url" is required and must be a string',
    });
  }

  const trimmed = url.trim();

  if (!validator.isURL(trimmed, {
    protocols:             ['http', 'https'],
    require_protocol:      true,
    require_tld:           true,
    allow_underscores:     false,
    allow_trailing_dot:    false,
    allow_protocol_relative_urls: false,
  })) {
    return res.status(400).json({
      success: false,
      error:   'Invalid URL — must include http:// or https://',
    });
  }

  if (trimmed.length > 2048) {
    return res.status(400).json({
      success: false,
      error:   'URL exceeds the maximum length of 2048 characters',
    });
  }

  // ── customCode (optional) ─────────────────────────────────
  if (customCode !== undefined) {
    if (typeof customCode !== 'string') {
      return res.status(400).json({ success: false, error: '"customCode" must be a string' });
    }
    if (!/^[a-zA-Z0-9_-]{3,30}$/.test(customCode.trim())) {
      return res.status(400).json({
        success: false,
        error:   '"customCode" must be 3–30 characters and contain only letters, digits, _ or -',
      });
    }
  }

  // ── expiresAt (optional) ──────────────────────────────────
  if (expiresAt !== undefined) {
    if (!validator.isISO8601(String(expiresAt))) {
      return res.status(400).json({
        success: false,
        error:   '"expiresAt" must be a valid ISO 8601 date string (e.g. 2025-12-31T23:59:59Z)',
      });
    }
    if (new Date(expiresAt) <= new Date()) {
      return res.status(400).json({
        success: false,
        error:   '"expiresAt" must be a future date',
      });
    }
  }

  // Normalise before passing downstream
  req.body.url        = trimmed;
  req.body.customCode = customCode ? customCode.trim() : undefined;

  next();
};

/**
 * Validates /:code and /stats/:code route parameter.
 */
const validateCode = (req, res, next) => {
  const { code } = req.params;
  if (!code || !/^[a-zA-Z0-9_-]{1,30}$/.test(code)) {
    return res.status(400).json({ success: false, error: 'Invalid short code format' });
  }
  next();
};

module.exports = { validateShorten, validateCode };
