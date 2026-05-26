const { body, param } = require('express-validator');

const createTaskRules = [
  body('title')
    .trim()
    .notEmpty().withMessage('Task title is required')
    .isLength({ max: 200 }),
  body('project')
    .notEmpty().withMessage('Project is required')
    .isMongoId().withMessage('Invalid project ID'),
  body('workspace')
    .notEmpty().withMessage('Workspace is required')
    .isMongoId().withMessage('Invalid workspace ID'),
  body('assignee')
    .optional()
    .isMongoId().withMessage('Invalid assignee ID'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'urgent']),
  body('status')
    .optional()
    .isIn(['todo', 'in-progress', 'review', 'done']),
  body('dueDate')
    .optional()
    .isISO8601(),
];

const updateTaskRules = [
  param('id').isMongoId().withMessage('Invalid task ID'),
  body('title').optional().trim().isLength({ max: 200 }),
  body('status').optional().isIn(['todo', 'in-progress', 'review', 'done']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('assignee').optional().isMongoId(),
];

const moveTaskRules = [
  param('id').isMongoId().withMessage('Invalid task ID'),
  body('status')
    .notEmpty()
    .isIn(['todo', 'in-progress', 'review', 'done']).withMessage('Invalid status'),
  body('order')
    .optional()
    .isInt({ min: 0 }),
];

module.exports = { createTaskRules, updateTaskRules, moveTaskRules };
