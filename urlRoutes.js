'use strict';

const { Router }                      = require('express');
const urlController                   = require('../controllers/urlController');
const { validateShorten, validateCode } = require('../middleware/validator');

const router = Router();

// ── Shorten a URL ──────────────────────────────────────────
// POST /shorten
// Body: { url: string, customCode?: string, expiresAt?: string }
router.post('/shorten', validateShorten, urlController.shorten);

// ── Retrieve stats for a short code ───────────────────────
// GET /stats/:code
router.get('/stats/:code', validateCode, urlController.stats);

// ── Redirect to original URL ───────────────────────────────
// GET /:code   ← keep this LAST so it doesn't shadow other routes
router.get('/:code', validateCode, urlController.redirect);

module.exports = router;
