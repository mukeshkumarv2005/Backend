const Message = require('../models/Message');

function setupChatSocket(io, socket) {
  socket.on('chat:join', ({ workspaceId, meetingId }) => {
    const room = meetingId ? `chat:meeting:${meetingId}` : `chat:workspace:${workspaceId}`;
    socket.join(room);
  });

  socket.on('chat:leave', ({ workspaceId, meetingId }) => {
    const room = meetingId ? `chat:meeting:${meetingId}` : `chat:workspace:${workspaceId}`;
    socket.leave(room);
  });

  socket.on('chat:send', async ({ content, workspaceId, meetingId, replyTo }) => {
    try {
      const message = await Message.create({
        content, sender: socket.userId, workspace: workspaceId,
        meeting: meetingId || null, channel: meetingId ? 'meeting' : 'workspace',
        replyTo: replyTo || null,
      });
      const populated = await Message.findById(message._id).populate('sender', 'name avatar').lean();
      const room = meetingId ? `chat:meeting:${meetingId}` : `chat:workspace:${workspaceId}`;
      io.to(room).emit('chat:message', populated);
    } catch (err) {
      socket.emit('chat:error', { message: 'Failed to send message' });
    }
  });

  socket.on('chat:typing-start', ({ workspaceId, meetingId }) => {
    const room = meetingId ? `chat:meeting:${meetingId}` : `chat:workspace:${workspaceId}`;
    socket.to(room).emit('chat:typing', { user: socket.user, isTyping: true });
  });

  socket.on('chat:typing-stop', ({ workspaceId, meetingId }) => {
    const room = meetingId ? `chat:meeting:${meetingId}` : `chat:workspace:${workspaceId}`;
    socket.to(room).emit('chat:typing', { user: socket.user, isTyping: false });
  });
}

module.exports = setupChatSocket;
