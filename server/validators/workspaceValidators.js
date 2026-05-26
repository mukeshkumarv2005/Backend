const { body, param } = require('express-validator');

const createWorkspaceRules = [
  body('name')
    .trim()
    .notEmpty().withMessage('Workspace name is required')
    .isLength({ max: 64 }).withMessage('Name must be under 64 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 300 }),
];

const inviteMemberRules = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format'),
  body('role')
    .optional()
    .isIn(['admin', 'member', 'viewer']).withMessage('Invalid role'),
];

const workspaceIdRule = [
  param('id').isMongoId().withMessage('Invalid workspace ID'),
];

module.exports = { createWorkspaceRules, inviteMemberRules, workspaceIdRule };
