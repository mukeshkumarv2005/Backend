const router = require('express').Router();
const ctrl = require('../controllers/meetingController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createMeetingRules, joinMeetingRules, meetingQueryRules } = require('../validators/meetingValidators');

router.use(authenticate);
router.post('/', validate(createMeetingRules), ctrl.createMeeting);
router.get('/', validate(meetingQueryRules), ctrl.getMeetings);
router.get('/:id', ctrl.getMeeting);
router.post('/join/:roomCode', validate(joinMeetingRules), ctrl.joinMeeting);
router.post('/:id/leave', ctrl.leaveMeeting);
router.post('/:id/end', ctrl.endMeeting);
router.delete('/:id', ctrl.deleteMeeting);

module.exports = router;
