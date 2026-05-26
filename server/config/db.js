const mongoose = require('mongoose');
const logger = require('../utils/logger');
const env = require('./env');

const RETRY_DELAY_MS = 5000;
const MAX_RETRIES = 5;

async function connectDB(attempt = 1) {
  try {
    const conn = await mongoose.connect(env.mongo.uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    logger.info(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);

    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected. Attempting reconnection...');
    });

    return conn;
  } catch (err) {
    logger.error(`MongoDB connection attempt ${attempt} failed: ${err.message}`);

    if (attempt >= MAX_RETRIES) {
      logger.error('Max MongoDB connection retries reached. Exiting.');
      process.exit(1);
    }

    logger.info(`Retrying in ${RETRY_DELAY_MS / 1000}s...`);
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    return connectDB(attempt + 1);
  }
}

module.exports = { connectDB };
