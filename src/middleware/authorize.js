const ApiError = require('../utils/ApiError');

// Usage: authorize('admin')  or  authorize('admin', 'org_admin')
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    throw new ApiError(403, 'Profile not found. Please complete your profile first');
  }
  const allowed = req.user.roles.some((role) => allowedRoles.includes(role));
  if (!allowed) {
    throw new ApiError(403, 'You do not have permission to perform this action');
  }
  next();
};

module.exports = authorize;