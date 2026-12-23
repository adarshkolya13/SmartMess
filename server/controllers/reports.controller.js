// controllers/reports.controller.js

const { pool } = require('../config/db');
const { ok, fail } = require('../utils/response');

// GET /api/reports/daily-summary?date=YYYY-MM-DD
const getDailySummary = async (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  const [result] = await pool.query('CALL GetDailyMessSummary(?)', [date]);
  return ok(res, result[0][0]);
};

// GET /api/reports/weekly-waste?start=&end=
const getWeeklyWasteReport = async (req, res) => {
  const { start, end } = req.query;
  if (!start || !end) return fail(res, 'start and end query params (YYYY-MM-DD) are required.');

  const [result] = await pool.query('CALL GetWeeklyWasteReport(?, ?)', [start, end]);
  // result[0] = per-day rows, result[1] = grand total row
  return ok(res, { days: result[0], grand_total_wasted_kg: result[1][0].grand_total_wasted_kg });
};

// GET /api/reports/most-wasted?limit=10
const getMostWastedItems = async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 10, 50);
  const [rows] = await pool.query(
    `SELECT item_name, category, total_wasted_kg, waste_events
     FROM item_wastage_summary WHERE total_wasted_kg > 0
     ORDER BY total_wasted_kg DESC LIMIT ?`,
    [limit]
  );
  return ok(res, rows);
};

// GET /api/reports/least-wasted?limit=10
const getLeastWastedItems = async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 10, 50);
  const [rows] = await pool.query(
    `SELECT item_name, category, total_wasted_kg, waste_events
     FROM item_wastage_summary WHERE total_wasted_kg > 0
     ORDER BY total_wasted_kg ASC LIMIT ?`,
    [limit]
  );
  return ok(res, rows);
};

// GET /api/reports/meal-popularity
const getMealPopularity = async (req, res) => {
  const [rows] = await pool.query(
    `SELECT fi.item_name, ROUND(AVG(f.rating), 2) AS avg_rating, COUNT(f.feedback_id) AS num_ratings
     FROM food_items fi
     JOIN feedback f ON f.food_item_id = fi.food_item_id
     GROUP BY fi.item_name
     HAVING num_ratings >= 3
     ORDER BY avg_rating DESC
     LIMIT 15`
  );
  return ok(res, rows);
};

// GET /api/reports/preparation-efficiency?days=30
// How close preparation lands to what attendance actually required.
const getPreparationEfficiency = async (req, res) => {
  const days = Number(req.query.days) || 30;
  const [rows] = await pool.query(
    `SELECT meal_date, meal_type, total_prepared_portions, actual_students,
            ROUND(100 - (ABS(total_prepared_portions - actual_students) / GREATEST(actual_students, 1) * 100), 1) AS efficiency_pct
     FROM meal_performance_view
     WHERE meal_date BETWEEN DATE_SUB(CURDATE(), INTERVAL ? DAY) AND CURDATE()
       AND actual_students > 0
     ORDER BY meal_date DESC`,
    [days]
  );
  return ok(res, rows);
};

// GET /api/reports/supplier-expenditure
const getSupplierExpenditure = async (req, res) => {
  const [rows] = await pool.query(
    'SELECT supplier_name, total_purchases, total_expenditure, last_purchase_date FROM supplier_purchase_summary ORDER BY total_expenditure DESC'
  );
  return ok(res, rows);
};

// ---------------------------------------------------------------------
// GET /api/reports/smart-waste-score?date=YYYY-MM-DD
// Composite 0-100 score (spec section 23):
//   - wastage %  -> lower is better        (weight 50%)
//   - preparation efficiency -> higher better (weight 30%)
//   - prediction accuracy -> higher better    (weight 20%)
// All three inputs are live-queried, none are hardcoded.
// ---------------------------------------------------------------------
const getSmartWasteScore = async (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10);

  const [[wastage]] = await pool.query(
    'SELECT wastage_percentage FROM daily_wastage_summary WHERE meal_date = ?',
    [date]
  );
  const wastagePct = wastage ? Number(wastage.wastage_percentage) : 0;
  const wastageScore = Math.max(0, 100 - wastagePct * 4); // 25%+ wastage floors the score

  const [effRows] = await pool.query(
    `SELECT ROUND(100 - (ABS(total_prepared_portions - actual_students) / GREATEST(actual_students, 1) * 100), 1) AS efficiency_pct
     FROM meal_performance_view WHERE meal_date = ? AND actual_students > 0`,
    [date]
  );
  const avgEfficiency = effRows.length
    ? effRows.reduce((s, r) => s + Number(r.efficiency_pct), 0) / effRows.length
    : 100;

  const [accRows] = await pool.query(
    `SELECT
        m.meal_id,
        p.predicted_students, m.actual_students,
        ROUND(100 - (ABS(p.predicted_students - m.actual_students) / GREATEST(m.actual_students, 1) * 100), 1) AS accuracy_pct
     FROM meals m
     JOIN (
        SELECT meal_id, predicted_students,
               ROW_NUMBER() OVER (PARTITION BY meal_id ORDER BY generated_at DESC) AS rn
        FROM predictions
     ) p ON p.meal_id = m.meal_id AND p.rn = 1
     WHERE m.meal_date = ? AND m.actual_students > 0`,
    [date]
  );
  const avgAccuracy = accRows.length
    ? accRows.reduce((s, r) => s + Number(r.accuracy_pct), 0) / accRows.length
    : 75; // neutral default when no prediction exists yet for that date

  const score = Math.round(wastageScore * 0.5 + Math.max(0, avgEfficiency) * 0.3 + Math.max(0, avgAccuracy) * 0.2);
  const rating = score >= 85 ? 'Excellent' : score >= 70 ? 'Good' : score >= 50 ? 'Needs Attention' : 'Poor';

  return ok(res, {
    date,
    score: Math.min(100, Math.max(0, score)),
    rating,
    components: {
      wastage_percentage: wastagePct,
      preparation_efficiency_pct: Number(avgEfficiency.toFixed(1)),
      prediction_accuracy_pct: Number(avgAccuracy.toFixed(1)),
    },
  });
};

// ---------------------------------------------------------------------
// GET /api/reports/waste-heatmap?days=35
// Grid of meal_type x weekday -> Low/Medium/High wastage bucket,
// bucketed off the actual distribution of wastage % in the window.
// ---------------------------------------------------------------------
const getWasteHeatmap = async (req, res) => {
  const days = Number(req.query.days) || 35;

  const [rows] = await pool.query(
    `SELECT meal_type, DAYNAME(meal_date) AS weekday, DAYOFWEEK(meal_date) AS weekday_num,
            AVG(wastage_percentage) AS avg_wastage_pct
     FROM meal_performance_view
     WHERE meal_date BETWEEN DATE_SUB(CURDATE(), INTERVAL ? DAY) AND CURDATE()
     GROUP BY meal_type, weekday, weekday_num`,
    [days]
  );

  if (rows.length === 0) return ok(res, []);

  const values = rows.map((r) => Number(r.avg_wastage_pct));
  const sorted = [...values].sort((a, b) => a - b);
  const lowCut = sorted[Math.floor(sorted.length * 0.33)];
  const highCut = sorted[Math.floor(sorted.length * 0.66)];

  const bucketed = rows.map((r) => {
    const v = Number(r.avg_wastage_pct);
    const level = v <= lowCut ? 'Low' : v <= highCut ? 'Medium' : 'High';
    return { meal_type: r.meal_type, weekday: r.weekday, weekday_num: r.weekday_num, avg_wastage_pct: Number(v.toFixed(1)), level };
  });

  return ok(res, bucketed);
};

module.exports = {
  getDailySummary,
  getWeeklyWasteReport,
  getMostWastedItems,
  getLeastWastedItems,
  getMealPopularity,
  getPreparationEfficiency,
  getSupplierExpenditure,
  getSmartWasteScore,
  getWasteHeatmap,
};
