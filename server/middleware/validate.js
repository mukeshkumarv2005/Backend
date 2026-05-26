const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

const validate = (validations) => {
  return async (req, res, next) => {
    for (const validation of validations) {
      const result = await validation.run(req);
      if (result.errors.length) break;
    }

    const errors = validationResult(req);
    if (errors.isEmpty()) return next();

    const extracted = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));

    next(AppError.badRequest('Validation failed', extracted));
  };
};

module.exports = validate;
