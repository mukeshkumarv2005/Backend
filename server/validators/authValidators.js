const { body } = require('express-validator');

const signupRules = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 64 }).withMessage('Name must be 2-64 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/).withMessage('Password must contain an uppercase letter')
    .matches(/[0-9]/).withMessage('Password must contain a number'),
];

const loginRules = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required'),
];

const updateProfileRules = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 64 }).withMessage('Name must be 2-64 characters'),
  body('preferences.theme')
    .optional()
    .isIn(['light', 'dark', 'system']).withMessage('Invalid theme value'),
  body('preferences.notifications')
    .optional()
    .isBoolean().withMessage('notifications must be boolean'),
];

module.exports = { signupRules, loginRules, updateProfileRules };
