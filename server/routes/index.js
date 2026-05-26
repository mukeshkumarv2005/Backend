const router = require('express').Router();

router.use('/auth', require('./authRoutes'));
router.use('/meetings', require('./meetingRoutes'));
router.use('/workspaces', require('./workspaceRoutes'));
router.use('/tasks', require('./taskRoutes'));
router.use('/messages', require('./messageRoutes'));
router.use('/analytics', require('./analyticsRoutes'));
router.use('/ai', require('./aiRoutes'));
router.use('/notifications', require('./notificationRoutes'));

router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), uptime: process.uptime() });
});

module.exports = router;
