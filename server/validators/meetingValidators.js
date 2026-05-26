const { body, param, query } = require('express-validator');

const createMeetingRules = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ max: 128 }).withMessage('Title must be under 128 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }),
  body('workspace')
    .notEmpty().withMessage('Workspace is required')
    .isMongoId().withMessage('Invalid workspace ID'),
  body('scheduledStart')
    .optional()
    .isISO8601().withMessage('Invalid date format'),
  body('scheduledEnd')
    .optional()
    .isISO8601().withMessage('Invalid date format'),
];

const joinMeetingRules = [
  param('roomCode')
    .trim()
    .notEmpty().withMessage('Room code is required')
    .isLength({ min: 4, max: 12 }),
];

const meetingQueryRules = [
  query('workspace').optional().isMongoId(),
  query('status').optional().isIn(['scheduled', 'active', 'ended', 'cancelled']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
];

module.exports = { createMeetingRules, joinMeetingRules, meetingQueryRules };
