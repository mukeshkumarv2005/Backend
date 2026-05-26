const router = require('express').Router();
const ctrl = require('../controllers/aiController');
const { authenticate } = require('../middleware/auth');
router.use(authenticate);
router.post('/meetings/:meetingId/summary', ctrl.generateSummary);
router.get('/meetings/:meetingId/summary', ctrl.getSummary);
router.post('/meetings/:meetingId/create-tasks', ctrl.createTasksFromActionItems);
module.exports = router;
