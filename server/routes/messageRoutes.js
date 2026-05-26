const router = require('express').Router();
const ctrl = require('../controllers/messageController');
const { authenticate } = require('../middleware/auth');
router.use(authenticate);
router.get('/', ctrl.getMessages);
router.delete('/:id', ctrl.deleteMessage);
module.exports = router;
