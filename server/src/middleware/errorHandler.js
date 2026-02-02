export function errorHandler(err, req, res, next) {
  console.error('Error:', err);

  if (err.code === 'SQLITE_CONSTRAINT') {
    return res.status(400).json({
      error: {
        code: 'CONSTRAINT_ERROR',
        message: 'Database constraint violation',
      },
    });
  }

  res.status(err.status || 500).json({
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: err.message || 'An unexpected error occurred',
    },
  });
}
