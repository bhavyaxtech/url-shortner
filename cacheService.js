'use strict';

/**
 * Simple in-memory TTL cache for URL lookups.
 * Keeps the hot path (redirect) as fast as possible without Redis.
 *
 * Swap this module for a Redis client if you scale to multiple instances.
 */

const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_SIZE       = 1_000;          // evict LRU when over this limit

class CacheService {
  constructor(ttlMs = DEFAULT_TTL_MS, maxSize = MAX_SIZE) {
    this.ttlMs   = ttlMs;
    this.maxSize = maxSize;
    // Map preserves insertion order → easy LRU eviction
    this.store   = new Map();
  }

  /** @returns {any|null} */
  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    // Refresh position (LRU touch)
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key, value, ttlMs = this.ttlMs) {
    // Evict oldest entry if at capacity
    if (this.store.size >= this.maxSize) {
      const firstKey = this.store.keys().next().value;
      this.store.delete(firstKey);
    }
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  delete(key) {
    this.store.delete(key);
  }

  clear() {
    this.store.clear();
  }

  get size() {
    return this.store.size;
  }
}

// Export a singleton used across the app
module.exports = new CacheService();
