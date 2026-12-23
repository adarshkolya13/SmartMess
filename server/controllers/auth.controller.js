// controllers/auth.controller.js

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { ok, fail } = require('../utils/response');

function signToken(admin) {
  return jwt.sign(
    { adminId: admin.admin_id, email: admin.email, role: admin.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return fail(res, 'email and password are required.');
  }

  const [rows] = await pool.query('SELECT * FROM admins WHERE email = ?', [email]);
  if (rows.length === 0) {
    return fail(res, 'Invalid credentials.', 401);
  }

  const admin = rows[0];
  const match = await bcrypt.compare(password, admin.password_hash);
  if (!match) {
    return fail(res, 'Invalid credentials.', 401);
  }

  return ok(res, {
    token: signToken(admin),
    admin: { admin_id: admin.admin_id, name: admin.name, email: admin.email, role: admin.role },
  });
};

// GET /api/auth/me
const me = async (req, res) => {
  const [rows] = await pool.query(
    'SELECT admin_id, name, email, role, created_at FROM admins WHERE admin_id = ?',
    [req.admin.adminId]
  );
  if (rows.length === 0) return fail(res, 'Admin not found.', 404);
  return ok(res, rows[0]);
};

module.exports = { login, me };
