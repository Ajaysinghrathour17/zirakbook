export const errorHandler = (error, req, res, next) => {
  console.error('Error:', error);

  // Default error
  let status = 500;
  let message = 'Internal server error';

  // Handle specific errors
  if (error.code === 'ER_DUP_ENTRY') {
    status = 400;
    message = 'Duplicate entry. Resource already exists.';
  } else if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    status = 400;
    message = 'Referenced resource not found.';
  } else if (error.name === 'ValidationError') {
    status = 400;
    message = error.message;
  } else if (error.name === 'CastError') {
    status = 400;
    message = 'Invalid ID format.';
  } else if (error.message) {
    message = error.message;
  }

  res.status(status).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
};

export const notFound = (req, res, next) => {
  const error = new Error(`Route ${req.originalUrl} not found`);
  error.status = 404;
  next(error);
};