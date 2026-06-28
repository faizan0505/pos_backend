const { errorResponse } = require("../utils/response");

/**
 * Global error handling middleware
 */
const errorHandler = (err, req, res, next) => {
  console.error("❌ Error:", err);

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return errorResponse(res, 409, `${field} already exists`);
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return errorResponse(res, 422, "Validation failed", errors);
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === "CastError") {
    return errorResponse(res, 400, `Invalid ${err.path}: ${err.value}`);
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    return errorResponse(res, 401, "Invalid token");
  }
  if (err.name === "TokenExpiredError") {
    return errorResponse(res, 401, "Token expired");
  }

  // Custom app errors
  if (err.isOperational) {
    return errorResponse(res, err.statusCode || 400, err.message);
  }

  return errorResponse(res, 500, "Internal Server Error");
};

module.exports = { errorHandler };
