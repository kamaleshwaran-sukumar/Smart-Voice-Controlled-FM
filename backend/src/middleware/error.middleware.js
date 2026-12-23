export function errorHandler(err, req, res, next) {
  console.error('[API ERROR]:', err);
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    error: err.message || 'Internal Server Error',
    code: err.code || 'INTERNAL_ERROR',
  });
}
