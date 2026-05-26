const Meeting = require('../models/Meeting');
const Workspace = require('../models/Workspace');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getRedis } = require('../config/redis');

exports.createMeeting = asyncHandler(async (req, res) => {
  const { title, description, workspace, scheduledStart, scheduledEnd, settings } = req.body;

  const ws = await Workspace.findById(workspace);
  if (!ws) throw AppError.notFound('Workspace not found');

  const isMember = ws.members.some((m) => m.user.toString() === req.user._id.toString());
  if (!isMember) throw AppError.forbidden('Not a member of this workspace');

  const meeting = await Meeting.create({
    title,
    description,
    host: req.user._id,
    workspace,
    scheduledStart: scheduledStart || new Date(),
    scheduledEnd,
    settings,
    participants: [{ user: req.user._id, role: 'host' }],
  });

  const populated = await Meeting.findById(meeting._id)
    .populate('host', 'name email avatar')
    .populate('participants.user', 'name email avatar');

  res.status(201).json({ success: true, data: { meeting: populated } });
});

exports.getMeetings = asyncHandler(async (req, res) => {
  const { workspace, status, page = 1, limit = 20, search } = req.query;

  const filter = {};
  if (workspace) filter.workspace = workspace;
  if (status) filter.status = status;
  if (search) filter.title = { $regex: search, $options: 'i' };

  filter.$or = [
    { host: req.user._id },
    { 'participants.user': req.user._id },
  ];

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [meetings, total] = await Promise.all([
    Meeting.find(filter)
      .populate('host', 'name email avatar')
      .populate('participants.user', 'name avatar')
      .sort({ scheduledStart: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean(),
    Meeting.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      meetings,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    },
  });
});

exports.getMeeting = asyncHandler(async (req, res) => {
  const meeting = await Meeting.findById(req.params.id)
    .populate('host', 'name email avatar')
    .populate('participants.user', 'name email avatar status')
    .populate('aiSummary');

  if (!meeting) throw AppError.notFound('Meeting not found');

  res.json({ success: true, data: { meeting } });
});

exports.joinMeeting = asyncHandler(async (req, res) => {
  const { roomCode } = req.params;

  const meeting = await Meeting.findOne({ roomCode })
    .populate('host', 'name email avatar')
    .populate('participants.user', 'name email avatar');

  if (!meeting) throw AppError.notFound('Meeting not found');
  if (meeting.status === 'ended') throw AppError.badRequest('This meeting has ended');
  if (meeting.status === 'cancelled') throw AppError.badRequest('This meeting was cancelled');

  const alreadyJoined = meeting.participants.some(
    (p) => p.user._id.toString() === req.user._id.toString() && !p.leftAt
  );

  if (!alreadyJoined) {
    const currentCount = meeting.participants.filter((p) => !p.leftAt).length;
    if (currentCount >= meeting.settings.maxParticipants) {
      throw AppError.badRequest('Meeting is full');
    }
    meeting.participants.push({ user: req.user._id, role: 'participant' });
  }

  if (meeting.status === 'scheduled') {
    meeting.status = 'active';
    meeting.actualStart = new Date();
  }

  await meeting.save();
  const updated = await Meeting.findById(meeting._id)
    .populate('host', 'name email avatar')
    .populate('participants.user', 'name email avatar');

  res.json({ success: true, data: { meeting: updated } });
});

exports.leaveMeeting = asyncHandler(async (req, res) => {
  const meeting = await Meeting.findById(req.params.id);
  if (!meeting) throw AppError.notFound('Meeting not found');

  const participant = meeting.participants.find(
    (p) => p.user.toString() === req.user._id.toString() && !p.leftAt
  );

  if (participant) {
    participant.leftAt = new Date();
    await meeting.save();
  }

  res.json({ success: true, message: 'Left the meeting' });
});

exports.endMeeting = asyncHandler(async (req, res) => {
  const meeting = await Meeting.findById(req.params.id);
  if (!meeting) throw AppError.notFound('Meeting not found');

  if (meeting.host.toString() !== req.user._id.toString()) {
    throw AppError.forbidden('Only the host can end the meeting');
  }

  meeting.status = 'ended';
  meeting.actualEnd = new Date();
  meeting.participants.forEach((p) => {
    if (!p.leftAt) p.leftAt = new Date();
  });
  await meeting.save();

  res.json({ success: true, data: { meeting } });
});

exports.deleteMeeting = asyncHandler(async (req, res) => {
  const meeting = await Meeting.findById(req.params.id);
  if (!meeting) throw AppError.notFound('Meeting not found');

  if (meeting.host.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw AppError.forbidden('Not authorized to delete this meeting');
  }

  await meeting.deleteOne();
  res.json({ success: true, message: 'Meeting deleted' });
});
