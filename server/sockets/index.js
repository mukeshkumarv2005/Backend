const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const logger = require('../utils/logger');
const { setIO } = require('../services/notificationService');
const setupMeetingSocket = require('./meetingSocket');
const setupChatSocket = require('./chatSocket');
const setupPresenceSocket = require('./presenceSocket');

function initializeSockets(io) {
  setIO(io);

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) return next(new Error('Authentication required'));
      const decoded = jwt.verify(token, env.jwt.secret);
      const user = await User.findById(decoded.id).select('name email avatar role');
      if (!user) return next(new Error('User not found'));
      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    logger.debug(`Socket connected: ${socket.user.name} (${socket.id})`);
    socket.join(`user:${socket.userId}`);

    setupPresenceSocket(io, socket);
    setupChatSocket(io, socket);
    setupMeetingSocket(io, socket);

    socket.on('disconnect', (reason) => {
      logger.debug(`Socket disconnected: ${socket.user.name} - ${reason}`);
    });

    socket.on('error', (err) => {
      logger.error(`Socket error for ${socket.user.name}:`, err);
    });
  });

  logger.info('Socket.io initialized');
}

module.exports = initializeSockets;
