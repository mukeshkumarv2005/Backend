const router = require('express').Router();
const ctrl = require('../controllers/analyticsController');
const { authenticate } = require('../middleware/auth');
router.use(authenticate);
router.get('/meetings', ctrl.getMeetingStats);
router.get('/productivity', ctrl.getProductivityMetrics);
router.get('/engagement', ctrl.getEngagementData);
module.exports = router;
