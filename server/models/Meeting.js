const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const meetingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Meeting title is required'],
      trim: true,
      maxlength: 128,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    participants: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        joinedAt: { type: Date, default: Date.now },
        leftAt: Date,
        role: { type: String, enum: ['host', 'co-host', 'participant'], default: 'participant' },
      },
    ],
    status: {
      type: String,
      enum: ['scheduled', 'active', 'ended', 'cancelled'],
      default: 'scheduled',
    },
    scheduledStart: {
      type: Date,
      default: Date.now,
    },
    scheduledEnd: Date,
    actualStart: Date,
    actualEnd: Date,
    roomCode: {
      type: String,
      unique: true,
      default: () => uuidv4().split('-')[0].toUpperCase(),
    },
    recordingUrl: String,
    isRecording: {
      type: Boolean,
      default: false,
    },
    settings: {
      muteOnJoin: { type: Boolean, default: false },
      cameraOffOnJoin: { type: Boolean, default: false },
      allowScreenShare: { type: Boolean, default: true },
      maxParticipants: { type: Number, default: 50 },
      waitingRoom: { type: Boolean, default: false },
    },
    tags: [String],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

meetingSchema.index({ workspace: 1, status: 1 });
meetingSchema.index({ host: 1 });
meetingSchema.index({ roomCode: 1 });
meetingSchema.index({ scheduledStart: -1 });

meetingSchema.virtual('duration').get(function () {
  if (!this.actualStart || !this.actualEnd) return null;
  return Math.round((this.actualEnd - this.actualStart) / 60000);
});

meetingSchema.virtual('aiSummary', {
  ref: 'AISummary',
  localField: '_id',
  foreignField: 'meeting',
  justOne: true,
});

module.exports = mongoose.model('Meeting', meetingSchema);
