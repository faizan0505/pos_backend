const { errorResponse } = require("../utils/response");

/**
 * Role-based access control middleware factory
 * @param  {...string} roles - Allowed roles
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 401, "Unauthorized");
    }
    if (!roles.includes(req.user.role)) {
      return errorResponse(res, 403, "Forbidden: Insufficient permissions");
    }
    next();
  };
};

module.exports = { authorize };
