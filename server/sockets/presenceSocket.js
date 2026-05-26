const User = require('../models/User');

const onlineUsers = new Map();

function setupPresenceSocket(io, socket) {
  onlineUsers.set(socket.userId, { socketId: socket.id, user: socket.user, connectedAt: Date.now() });

  User.findByIdAndUpdate(socket.userId, { status: 'online', lastSeen: new Date() }).catch(() => {});

  io.emit('presence:user-online', { userId: socket.userId, user: socket.user });
  socket.emit('presence:online-users', Array.from(onlineUsers.values()));

  socket.on('presence:status-change', async ({ status }) => {
    if (!['online', 'busy', 'away'].includes(status)) return;
    await User.findByIdAndUpdate(socket.userId, { status });
    const entry = onlineUsers.get(socket.userId);
    if (entry) entry.status = status;
    io.emit('presence:status-changed', { userId: socket.userId, status });
  });

  socket.on('disconnect', async () => {
    onlineUsers.delete(socket.userId);
    await User.findByIdAndUpdate(socket.userId, { status: 'offline', lastSeen: new Date() }).catch(() => {});
    io.emit('presence:user-offline', { userId: socket.userId });
  });
}

module.exports = setupPresenceSocket;
