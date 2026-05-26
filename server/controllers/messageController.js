const Message = require('../models/Message');
const asyncHandler = require('../utils/asyncHandler');

exports.getMessages = asyncHandler(async (req, res) => {
  const { workspace, meeting, page = 1, limit = 50 } = req.query;
  const filter = {};
  if (workspace) filter.workspace = workspace;
  if (meeting) filter.meeting = meeting;
  filter.deleted = { $ne: true };
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [messages, total] = await Promise.all([
    Message.find(filter).populate('sender', 'name avatar').populate('replyTo', 'content sender')
      .sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
    Message.countDocuments(filter),
  ]);
  res.json({ success: true, data: { messages: messages.reverse(), total, page: parseInt(page) } });
});

exports.deleteMessage = asyncHandler(async (req, res) => {
  const message = await Message.findById(req.params.id);
  if (!message) return res.status(404).json({ success: false, message: 'Not found' });
  if (message.sender.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: 'Forbidden' });
  message.deleted = true;
  message.content = '[Message deleted]';
  await message.save();
  res.json({ success: true });
});
