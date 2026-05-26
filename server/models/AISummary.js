const mongoose = require('mongoose');

const actionItemSchema = new mongoose.Schema({
  text: { type: String, required: true },
  assignee: String,
  deadline: String,
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
  completed: { type: Boolean, default: false },
});

const aiSummarySchema = new mongoose.Schema(
  {
    meeting: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Meeting',
      required: true,
      unique: true,
    },
    transcript: {
      type: String,
      default: '',
    },
    summary: {
      type: String,
      default: '',
    },
    actionItems: [actionItemSchema],
    keyTopics: [String],
    decisions: [String],
    sentiment: {
      type: String,
      enum: ['positive', 'neutral', 'negative', 'mixed'],
      default: 'neutral',
    },
    participantContributions: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        speakingTime: Number,
        messageCount: Number,
      },
    ],
    model: {
      type: String,
      default: 'gpt-4',
    },
    processingStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    error: String,
  },
  { timestamps: true }
);

aiSummarySchema.index({ meeting: 1 });

module.exports = mongoose.model('AISummary', aiSummarySchema);
