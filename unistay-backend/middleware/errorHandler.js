function notFound(req, res, next) {
  res.status(404);
  next(new Error(`Route not found: ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  const isProd = process.env.NODE_ENV === "production";

  res.status(statusCode).json({
    success: false,
    message: err.message || "Server error",
    // Stack traces are only included outside production; in production they go to server logs only.
    ...(isProd ? {} : { stack: err.stack }),
  });

  if (isProd) {
    console.error(err.stack);
  }
}

module.exports = { notFound, errorHandler };
