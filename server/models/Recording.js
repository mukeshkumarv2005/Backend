const mongoose = require('mongoose');

const recordingSchema = new mongoose.Schema(
  {
    meeting: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Meeting',
      required: true,
    },
    url: {
      type: String,
      required: true,
    },
    publicId: String,
    duration: {
      type: Number,
      default: 0,
    },
    size: {
      type: Number,
      default: 0,
    },
    format: {
      type: String,
      default: 'webm',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['processing', 'ready', 'failed'],
      default: 'processing',
    },
  },
  { timestamps: true }
);

recordingSchema.index({ meeting: 1 });

module.exports = mongoose.model('Recording', recordingSchema);
