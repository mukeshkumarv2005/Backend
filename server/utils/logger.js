const winston = require('winston');
const path = require('path');
const env = require('../config/env');

const { combine, timestamp, printf, colorize, errors } = winston.format;

const devFormat = printf(({ level, message, timestamp: ts, stack }) => {
  return `${ts} [${level}]: ${stack || message}`;
});

const prodFormat = printf(({ level, message, timestamp: ts, stack, ...meta }) => {
  const base = { timestamp: ts, level, message: stack || message };
  if (Object.keys(meta).length) base.meta = meta;
  return JSON.stringify(base);
});

const transports = [
  new winston.transports.Console({
    format: combine(colorize(), timestamp({ format: 'HH:mm:ss' }), errors({ stack: true }), devFormat),
    silent: process.env.NODE_ENV === 'test',
  }),
];

if (env.isProd) {
  transports.push(
    new winston.transports.File({
      filename: path.join(__dirname, '..', 'logs', 'error.log'),
      level: 'error',
      maxsize: 5 * 1024 * 1024,
      maxFiles: 5,
      format: combine(timestamp(), errors({ stack: true }), prodFormat),
    }),
    new winston.transports.File({
      filename: path.join(__dirname, '..', 'logs', 'combined.log'),
      maxsize: 10 * 1024 * 1024,
      maxFiles: 5,
      format: combine(timestamp(), errors({ stack: true }), prodFormat),
    })
  );
}

const logger = winston.createLogger({
  level: env.isDev ? 'debug' : 'info',
  transports,
  exitOnError: false,
});

module.exports = logger;
