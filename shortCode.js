'use strict';

const ALPHABET =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const BASE = ALPHABET.length; // 62

/**
 * Generate a cryptographically-random base62 short code.
 * @param {number} [length=7] - desired code length
 * @returns {string}
 */
const generateShortCode = (length = parseInt(process.env.SHORT_CODE_LENGTH || '7', 10)) => {
  // Use crypto.getRandomValues for better randomness than Math.random
  const bytes  = require('crypto').randomBytes(length);
  let   result = '';
  for (let i = 0; i < length; i++) {
    result += ALPHABET[bytes[i] % BASE];
  }
  return result;
};

/**
 * Encode a positive integer to base62 (deterministic, for future use).
 * @param {number} num
 * @returns {string}
 */
const encodeBase62 = (num) => {
  if (num === 0) return ALPHABET[0];
  let result = '';
  while (num > 0) {
    result = ALPHABET[num % BASE] + result;
    num    = Math.floor(num / BASE);
  }
  return result;
};

module.exports = { generateShortCode, encodeBase62 };
