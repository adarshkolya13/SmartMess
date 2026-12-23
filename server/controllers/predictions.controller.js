// controllers/predictions.controller.js

const { pool } = require('../config/db');
const { ok, fail } = require('../utils/response');

// POST /api/predictions/generate/:mealId
// Runs the weighted-average algorithm (stored procedure) and persists the result.
const generatePrediction = async (req, res) => {
  const [[meal]] = await pool.query('SELECT meal_id FROM meals WHERE meal_id = ?', [req.params.mealId]);
  if (!meal) return fail(res, 'Meal not found.', 404);

  const [result] = await pool.query('CALL GenerateMealRecommendation(?)', [req.params.mealId]);
  // mysql2 returns [ [rows_from_select], [OkPacket_from_insert] ] for CALL — first result set is the SELECT.
  return ok(res, result[0][0], 201);
};

// GET /api/predictions/meal/:mealId  — full prediction history for a meal
const getPredictionHistory = async (req, res) => {
  const [rows] = await pool.query(
    'SELECT * FROM predictions WHERE meal_id = ? ORDER BY generated_at DESC, prediction_id DESC',
    [req.params.mealId]
  );
  return ok(res, rows);
};

// GET /api/predictions/accuracy?days=30
// Compares each meal's latest prediction against what actually happened.
const getPredictionAccuracy = async (req, res) => {
  const days = Number(req.query.days) || 30;

  const [rows] = await pool.query(
    `SELECT
        m.meal_id, m.meal_date, m.meal_type,
        p.predicted_students, m.actual_students,
        ROUND(100 - (ABS(p.predicted_students - m.actual_students) / GREATEST(m.actual_students, 1) * 100), 1) AS accuracy_pct
     FROM meals m
     JOIN (
        SELECT meal_id, predicted_students,
               ROW_NUMBER() OVER (PARTITION BY meal_id ORDER BY generated_at DESC, prediction_id DESC) AS rn
        FROM predictions
     ) p ON p.meal_id = m.meal_id AND p.rn = 1
     WHERE m.meal_date BETWEEN DATE_SUB(CURDATE(), INTERVAL ? DAY) AND CURDATE()
       AND m.actual_students > 0
     ORDER BY m.meal_date DESC`,
    [days]
  );

  const avgAccuracy = rows.length
    ? Number((rows.reduce((s, r) => s + Number(r.accuracy_pct), 0) / rows.length).toFixed(1))
    : null;

  return ok(res, { average_accuracy_pct: avgAccuracy, meals: rows });
};

module.exports = { generatePrediction, getPredictionHistory, getPredictionAccuracy };
