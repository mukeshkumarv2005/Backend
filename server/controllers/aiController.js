const Meeting = require('../models/Meeting');
const AISummary = require('../models/AISummary');
const Task = require('../models/Task');
const aiService = require('../services/aiService');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { notifyAISummaryReady } = require('../services/notificationService');

exports.generateSummary = asyncHandler(async (req, res) => {
  const meeting = await Meeting.findById(req.params.meetingId).populate('participants.user', 'name');
  if (!meeting) throw AppError.notFound('Meeting not found');

  let summary = await AISummary.findOne({ meeting: meeting._id });
  if (!summary) summary = new AISummary({ meeting: meeting._id });

  summary.processingStatus = 'processing';
  await summary.save();

  try {
    const participantNames = meeting.participants.map((p) => p.user?.name).filter(Boolean);
    const transcript = req.body.transcript || summary.transcript || '';
    if (!transcript) throw AppError.badRequest('No transcript available');

    const result = await aiService.generateMeetingSummary(transcript, participantNames);
    summary.transcript = transcript;
    summary.summary = result.summary;
    summary.actionItems = result.actionItems || [];
    summary.keyTopics = result.keyTopics || [];
    summary.decisions = result.decisions || [];
    summary.sentiment = result.sentiment || 'neutral';
    summary.processingStatus = 'completed';
    await summary.save();

    const participantIds = meeting.participants.map((p) => p.user?._id).filter(Boolean);
    await notifyAISummaryReady(meeting._id, participantIds);

    res.json({ success: true, data: { summary } });
  } catch (err) {
    summary.processingStatus = 'failed';
    summary.error = err.message;
    await summary.save();
    throw err;
  }
});

exports.getSummary = asyncHandler(async (req, res) => {
  const summary = await AISummary.findOne({ meeting: req.params.meetingId }).populate('actionItems.task');
  if (!summary) throw AppError.notFound('No summary found for this meeting');
  res.json({ success: true, data: { summary } });
});

exports.createTasksFromActionItems = asyncHandler(async (req, res) => {
  const summary = await AISummary.findOne({ meeting: req.params.meetingId });
  if (!summary) throw AppError.notFound('No summary found');
  const meeting = await Meeting.findById(req.params.meetingId);
  const { projectId } = req.body;

  const tasks = [];
  for (const item of summary.actionItems) {
    if (item.task) continue;
    const task = await Task.create({
      title: item.text, workspace: meeting.workspace, project: projectId,
      reporter: req.user._id, priority: item.priority || 'medium',
      dueDate: item.deadline !== 'TBD' ? new Date(item.deadline) : undefined,
      meeting: meeting._id, aiGenerated: true,
    });
    item.task = task._id;
    tasks.push(task);
  }
  await summary.save();
  res.json({ success: true, data: { tasks, count: tasks.length } });
});
