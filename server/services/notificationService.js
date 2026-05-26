const Notification = require('../models/Notification');
const logger = require('../utils/logger');

let io = null;

function setIO(socketIO) {
  io = socketIO;
}

async function createNotification({ userId, type, title, message, metadata }) {
  try {
    const notification = await Notification.create({
      user: userId,
      type,
      title,
      message,
      metadata,
    });

    if (io) {
      io.to(`user:${userId}`).emit('notification', notification);
    }

    return notification;
  } catch (err) {
    logger.error('Failed to create notification:', err);
    return null;
  }
}

async function notifyMeetingStart(meeting, participants) {
  const promises = participants
    .filter((p) => p.user.toString() !== meeting.host.toString())
    .map((p) =>
      createNotification({
        userId: p.user,
        type: 'meeting_start',
        title: 'Meeting Started',
        message: `"${meeting.title}" has started`,
        metadata: { meetingId: meeting._id, senderId: meeting.host },
      })
    );
  return Promise.allSettled(promises);
}

async function notifyTaskAssigned(task, assignerId) {
  if (!task.assignee || task.assignee.toString() === assignerId.toString()) return;

  return createNotification({
    userId: task.assignee,
    type: 'task_assigned',
    title: 'Task Assigned',
    message: `You've been assigned: "${task.title}"`,
    metadata: { taskId: task._id, senderId: assignerId },
  });
}

async function notifyAISummaryReady(meetingId, participantIds) {
  const promises = participantIds.map((userId) =>
    createNotification({
      userId,
      type: 'ai_summary_ready',
      title: 'AI Summary Ready',
      message: 'Meeting summary and action items are now available',
      metadata: { meetingId },
    })
  );
  return Promise.allSettled(promises);
}

async function getUserNotifications(userId, { page = 1, limit = 20, unreadOnly = false } = {}) {
  const filter = { user: userId };
  if (unreadOnly) filter.read = false;

  const [notifications, total] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
  ]);

  const unreadCount = await Notification.countDocuments({ user: userId, read: false });

  return { notifications, total, unreadCount, page, totalPages: Math.ceil(total / limit) };
}

async function markAsRead(notificationId, userId) {
  return Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { read: true },
    { new: true }
  );
}

async function markAllAsRead(userId) {
  return Notification.updateMany({ user: userId, read: false }, { read: true });
}

module.exports = {
  setIO,
  createNotification,
  notifyMeetingStart,
  notifyTaskAssigned,
  notifyAISummaryReady,
  getUserNotifications,
  markAsRead,
  markAllAsRead,
};
