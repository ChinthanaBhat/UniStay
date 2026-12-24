const mongoose = require("mongoose");
const GeoCache = require("../models/GeoCache");

const memoryCache = new Map();

async function getCached(key) {
  const mem = memoryCache.get(key);
  if (mem && mem.expiresAt > Date.now()) return mem.value;

  if (mongoose.connection.readyState === 1) {
    try {
      const doc = await GeoCache.findOne({ key, expiresAt: { $gt: new Date() } }).lean();
      if (doc) {
        memoryCache.set(key, {
          value: doc.value,
          expiresAt: new Date(doc.expiresAt).getTime(),
        });
        return doc.value;
      }
    } catch (err) {
      // Fall back silently to memory cache.
    }
  }
  return null;
}

async function setCached(key, value, ttlMs) {
  const expiresAt = Date.now() + ttlMs;
  memoryCache.set(key, { value, expiresAt });

  if (mongoose.connection.readyState === 1) {
    try {
      await GeoCache.updateOne(
        { key },
        { key, value, expiresAt: new Date(expiresAt) },
        { upsert: true }
      );
    } catch (err) {
      // Ignore transient cache write errors.
    }
  }
}

module.exports = { getCached, setCached };

