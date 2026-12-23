// controllers/alerts.controller.js

const { pool } = require('../config/db');
const { ok, fail } = require('../utils/response');

// GET /api/alerts?unreadOnly=true&limit=20
const listAlerts = async (req, res) => {
  const { unreadOnly } = req.query;
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const where = unreadOnly === 'true' ? 'WHERE is_read = FALSE' : '';

  const [rows] = await pool.query(
    `SELECT a.*, m.meal_date, m.meal_type
     FROM alerts a LEFT JOIN meals m ON m.meal_id = a.meal_id
     ${where} ORDER BY a.created_at DESC LIMIT ?`,
    [limit]
  );
  return ok(res, rows);
};

// PATCH /api/alerts/:id/read
const markAlertRead = async (req, res) => {
  const [result] = await pool.query('UPDATE alerts SET is_read = TRUE WHERE alert_id = ?', [req.params.id]);
  if (result.affectedRows === 0) return fail(res, 'Alert not found.', 404);
  return ok(res, { alert_id: Number(req.params.id), is_read: true });
};

// PATCH /api/alerts/read-all
const markAllAlertsRead = async (req, res) => {
  await pool.query('UPDATE alerts SET is_read = TRUE WHERE is_read = FALSE');
  return ok(res, { message: 'All alerts marked as read.' });
};

module.exports = { listAlerts, markAlertRead, markAllAlertsRead };
