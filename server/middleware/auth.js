// middleware/auth.js
// Simple JWT bearer-token auth. Kept deliberately minimal since this
// is primarily a DBMS project, not an auth/security showcase.

const jwt = require('jsonwebtoken');
const { fail } = require('../utils/response');

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return fail(res, 'Authentication token missing.', 401);
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.admin = payload; // { adminId, email, role }
    next();
  } catch (err) {
    return fail(res, 'Invalid or expired token.', 401);
  }
}

// Optional auth: attaches req.admin if a valid token is present,
// but does not block the request if it's missing (useful for
// student-facing read endpoints like "today's menu").
function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    try {
      req.admin = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      // ignore invalid token on optional routes
    }
  }
  next();
}

module.exports = { requireAuth, optionalAuth };
