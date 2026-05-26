const logger = require('../utils/logger');

const meetingRooms = new Map();

function setupMeetingSocket(io, socket) {
  socket.on('meeting:join', ({ meetingId }) => {
    const room = `meeting:${meetingId}`;
    socket.join(room);

    if (!meetingRooms.has(meetingId)) meetingRooms.set(meetingId, new Map());
    const participants = meetingRooms.get(meetingId);
    participants.set(socket.userId, { socketId: socket.id, user: socket.user, joinedAt: Date.now() });

    socket.to(room).emit('meeting:user-joined', { user: socket.user, socketId: socket.id });
    io.to(room).emit('meeting:participants', Array.from(participants.values()));
    logger.debug(`${socket.user.name} joined meeting ${meetingId}`);
  });

  socket.on('meeting:leave', ({ meetingId }) => {
    handleMeetingLeave(io, socket, meetingId);
  });

  socket.on('meeting:offer', ({ to, offer, meetingId }) => {
    io.to(to).emit('meeting:offer', { from: socket.id, offer, user: socket.user });
  });

  socket.on('meeting:answer', ({ to, answer }) => {
    io.to(to).emit('meeting:answer', { from: socket.id, answer });
  });

  socket.on('meeting:ice-candidate', ({ to, candidate }) => {
    io.to(to).emit('meeting:ice-candidate', { from: socket.id, candidate });
  });

  socket.on('meeting:toggle-audio', ({ meetingId, enabled }) => {
    socket.to(`meeting:${meetingId}`).emit('meeting:audio-toggled', { userId: socket.userId, enabled });
  });

  socket.on('meeting:toggle-video', ({ meetingId, enabled }) => {
    socket.to(`meeting:${meetingId}`).emit('meeting:video-toggled', { userId: socket.userId, enabled });
  });

  socket.on('meeting:screen-share-start', ({ meetingId }) => {
    socket.to(`meeting:${meetingId}`).emit('meeting:screen-share-started', { userId: socket.userId, socketId: socket.id });
  });

  socket.on('meeting:screen-share-stop', ({ meetingId }) => {
    socket.to(`meeting:${meetingId}`).emit('meeting:screen-share-stopped', { userId: socket.userId });
  });

  socket.on('disconnect', () => {
    meetingRooms.forEach((participants, meetingId) => {
      if (participants.has(socket.userId)) handleMeetingLeave(io, socket, meetingId);
    });
  });
}

function handleMeetingLeave(io, socket, meetingId) {
  const room = `meeting:${meetingId}`;
  socket.leave(room);
  const participants = meetingRooms.get(meetingId);
  if (participants) {
    participants.delete(socket.userId);
    if (participants.size === 0) meetingRooms.delete(meetingId);
    else io.to(room).emit('meeting:participants', Array.from(participants.values()));
  }
  socket.to(room).emit('meeting:user-left', { userId: socket.userId, user: socket.user });
}

module.exports = setupMeetingSocket;
