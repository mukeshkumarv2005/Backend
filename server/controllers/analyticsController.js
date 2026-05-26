const Meeting = require('../models/Meeting');
const Task = require('../models/Task');
const Message = require('../models/Message');
const asyncHandler = require('../utils/asyncHandler');

exports.getMeetingStats = asyncHandler(async (req, res) => {
  const { workspace } = req.query;
  const filter = workspace ? { workspace } : { 'participants.user': req.user._id };
  const [totalMeetings, activeMeetings, totalDuration, recentMeetings] = await Promise.all([
    Meeting.countDocuments(filter),
    Meeting.countDocuments({ ...filter, status: 'active' }),
    Meeting.aggregate([
      { $match: { ...filter, actualStart: { $exists: true }, actualEnd: { $exists: true } } },
      { $group: { _id: null, total: { $sum: { $subtract: ['$actualEnd', '$actualStart'] } } } },
    ]),
    Meeting.find(filter).sort({ createdAt: -1 }).limit(7).select('title scheduledStart actualStart actualEnd participants status').lean(),
  ]);
  const avgDuration = totalMeetings > 0 && totalDuration[0] ? Math.round(totalDuration[0].total / totalMeetings / 60000) : 0;
  const meetingsPerWeek = recentMeetings.length;
  res.json({ success: true, data: { totalMeetings, activeMeetings, avgDuration, meetingsPerWeek, recentMeetings } });
});

exports.getProductivityMetrics = asyncHandler(async (req, res) => {
  const { workspace } = req.query;
  const taskFilter = workspace ? { workspace } : { $or: [{ assignee: req.user._id }, { reporter: req.user._id }] };
  const [statusCounts, priorityCounts, completionRate] = await Promise.all([
    Task.aggregate([{ $match: taskFilter }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Task.aggregate([{ $match: taskFilter }, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Task.aggregate([
      { $match: taskFilter },
      { $group: { _id: null, total: { $sum: 1 }, done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } } } },
    ]),
  ]);
  const rate = completionRate[0] ? Math.round((completionRate[0].done / completionRate[0].total) * 100) : 0;
  res.json({ success: true, data: { tasksByStatus: statusCounts, tasksByPriority: priorityCounts, completionRate: rate } });
});

exports.getEngagementData = asyncHandler(async (req, res) => {
  const { workspace, days = 30 } = req.query;
  const since = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);
  const filter = { createdAt: { $gte: since } };
  if (workspace) filter.workspace = workspace;
  const [messagesByDay, meetingsByDay] = await Promise.all([
    Message.aggregate([
      { $match: filter },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Meeting.aggregate([
      { $match: { ...filter, status: { $in: ['active', 'ended'] } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$scheduledStart' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
  ]);
  res.json({ success: true, data: { messagesByDay, meetingsByDay } });
});
