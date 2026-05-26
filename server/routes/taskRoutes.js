const router = require('express').Router();
const ctrl = require('../controllers/taskController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createTaskRules, updateTaskRules, moveTaskRules } = require('../validators/taskValidators');

router.use(authenticate);
router.post('/', validate(createTaskRules), ctrl.createTask);
router.get('/', ctrl.getTasks);
router.get('/:id', ctrl.getTask);
router.patch('/:id', validate(updateTaskRules), ctrl.updateTask);
router.patch('/:id/move', validate(moveTaskRules), ctrl.moveTask);
router.delete('/:id', ctrl.deleteTask);

module.exports = router;
