import { body, param, query, validationResult } from 'express-validator';

export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// Common validations
export const validateUUID = (field) => 
  param(field).isUUID().withMessage(`${field} must be a valid UUID`);

export const validateEmail = () => 
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required');

export const validatePassword = () => 
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters');

export const validateRequired = (field) => 
  body(field).notEmpty().withMessage(`${field} is required`);

export const validateOptionalEmail = () => 
  body('email').optional().isEmail().normalizeEmail().withMessage('Valid email is required');

export const validateOptionalPhone = () => 
  body('phone').optional().isMobilePhone().withMessage('Valid phone number is required');

export const validateAmount = (field) => 
  body(field).isFloat({ min: 0 }).withMessage(`${field} must be a positive number`);

export const validateDate = (field) => 
  body(field).isISO8601().withMessage(`${field} must be a valid date`);

// Pagination validation
export const validatePagination = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
];