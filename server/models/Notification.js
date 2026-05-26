const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: [
        'meeting_invite',
        'meeting_start',
        'meeting_end',
        'task_assigned',
        'task_updated',
        'message',
        'workspace_invite',
        'ai_summary_ready',
        'mention',
        'system',
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
      maxlength: 128,
    },
    message: {
      type: String,
      maxlength: 300,
      default: '',
    },
    metadata: {
      meetingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Meeting' },
      workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace' },
      taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
      senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      link: String,
    },
    read: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
