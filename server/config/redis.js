const logger = require('../utils/logger');
const env = require('./env');

let redisClient = null;
let useMemoryFallback = false;

const memoryStore = new Map();

function createMemoryFallback() {
  return {
    get: async (key) => {
      const item = memoryStore.get(key);
      if (!item) return null;
      if (item.expiresAt && Date.now() > item.expiresAt) {
        memoryStore.delete(key);
        return null;
      }
      return item.value;
    },
    set: async (key, value, mode, duration) => {
      const expiresAt = mode === 'EX' ? Date.now() + duration * 1000 : null;
      memoryStore.set(key, { value, expiresAt });
      return 'OK';
    },
    setex: async (key, seconds, value) => {
      memoryStore.set(key, { value, expiresAt: Date.now() + seconds * 1000 });
      return 'OK';
    },
    del: async (key) => {
      memoryStore.delete(key);
      return 1;
    },
    keys: async (pattern) => {
      const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
      return [...memoryStore.keys()].filter((k) => regex.test(k));
    },
    flushall: async () => {
      memoryStore.clear();
      return 'OK';
    },
    quit: async () => 'OK',
    status: 'ready',
    duplicate: function () { return this; },
  };
}

async function connectRedis() {
  if (!env.redis.url) {
    logger.info('No REDIS_URL configured – using in-memory cache fallback');
    useMemoryFallback = true;
    redisClient = createMemoryFallback();
    return redisClient;
  }

  try {
    const Redis = require('ioredis');
    redisClient = new Redis(env.redis.url, {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        if (times > 5) return null;
        return Math.min(times * 200, 2000);
      },
      lazyConnect: true,
    });

    await redisClient.connect();
    logger.info('Redis connected successfully');

    redisClient.on('error', (err) => {
      logger.error('Redis error:', err.message);
    });

    return redisClient;
  } catch (err) {
    logger.warn(`Redis connection failed: ${err.message}. Falling back to in-memory cache.`);
    useMemoryFallback = true;
    redisClient = createMemoryFallback();
    return redisClient;
  }
}

function getRedis() {
  if (!redisClient) {
    throw new Error('Redis not initialized. Call connectRedis() first.');
  }
  return redisClient;
}

module.exports = { connectRedis, getRedis, get isMemoryFallback() { return useMemoryFallback; } };
