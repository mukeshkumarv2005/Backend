const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const env = require('./config/env');
const { connectDB } = require('./config/db');
const { connectRedis } = require('./config/redis');
const { initCloudinary } = require('./config/cloudinary');
const logger = require('./utils/logger');
const errorHandler = require('./middleware/errorHandler');
const { globalLimiter } = require('./middleware/rateLimiter');
const routes = require('./routes');
const initializeSockets = require('./sockets');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: env.clientUrl, credentials: true },
  pingTimeout: 60000,
  pingInterval: 25000,
});

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(globalLimiter);
app.use('/uploads', express.static('uploads'));

app.use('/api', routes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});
app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();
    await connectRedis();
    initCloudinary();
    initializeSockets(io);

    server.listen(env.port, () => {
      logger.info(`🚀 IntellMeet API running on port ${env.port} [${env.nodeEnv}]`);
    });
  } catch (err) {
    logger.error('Failed to start server:', err);
    process.exit(1);
  }
}

process.on('unhandledRejection', (err) => { logger.error('Unhandled rejection:', err); });
process.on('uncaughtException', (err) => { logger.error('Uncaught exception:', err); process.exit(1); });

startServer();

module.exports = { app, server, io };
