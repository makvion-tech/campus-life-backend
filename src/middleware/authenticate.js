const supabaseAdmin = require('../config/supabase');
const prisma = require('../config/database');
const ApiError = require('../utils/ApiError');

// Verifies the Supabase token. Sets req.auth (always) and req.user (if a profile exists).
const authenticate = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new ApiError(401, 'Missing or invalid Authorization header');
  }

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data || !data.user) {
    throw new ApiError(401, 'Invalid or expired token');
  }

  req.auth = { authUserId: data.user.id, email: data.user.email };

  // Roles come from OUR database, never from the browser.
  const profile = await prisma.profiles.findUnique({
    where: { auth_user_id: data.user.id },
    include: { roles: true },
  });

  req.user = profile
    ? { ...profile, roles: profile.roles.map((r) => r.role) }
    : null;

  next();
};

// Use after authenticate on routes that need an existing, active profile.
const requireProfile = (req, res, next) => {
  if (!req.user) {
    throw new ApiError(403, 'Profile not found. Please complete your profile first');
  }
  if (req.user.account_status !== 'active') {
    throw new ApiError(403, 'Your account is not active');
  }
  next();
};

module.exports = { authenticate, requireProfile };