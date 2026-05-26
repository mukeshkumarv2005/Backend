const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const notificationService = require('../services/notificationService');
const asyncHandler = require('../utils/asyncHandler');

router.use(authenticate);

router.get('/', asyncHandler(async (req, res) => {
  const { page, limit, unreadOnly } = req.query;
  const data = await notificationService.getUserNotifications(req.user._id, {
    page: parseInt(page) || 1, limit: parseInt(limit) || 20,
    unreadOnly: unreadOnly === 'true',
  });
  res.json({ success: true, data });
}));

router.patch('/:id/read', asyncHandler(async (req, res) => {
  await notificationService.markAsRead(req.params.id, req.user._id);
  res.json({ success: true });
}));

router.patch('/read-all', asyncHandler(async (req, res) => {
  await notificationService.markAllAsRead(req.user._id);
  res.json({ success: true });
}));

module.exports = router;
