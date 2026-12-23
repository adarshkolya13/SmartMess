// controllers/dashboard.controller.js
//
// Backs every widget on the main dashboard (spec sections 4-10).
// Every number returned here comes from a live query against the
// database — nothing is hardcoded on the frontend or in this file.

const { pool } = require('../config/db');
const { ok } = require('../utils/response');

// Picks the "current" meal type by time of day unless the caller
// overrides it with ?mealType=Breakfast|Lunch|Dinner.
function resolveMealType(req) {
  if (req.query.mealType) return req.query.mealType;
  const hour = new Date().getHours();
  if (hour < 11) return 'Breakfast';
  if (hour < 17) return 'Lunch';
  return 'Dinner';
}

// ---------------------------------------------------------------------
// GET /api/dashboard/kpis
// Students Expected / Food Prepared / Food Wasted / Wastage %
// each compared against yesterday.
// ---------------------------------------------------------------------
const getKpis = async (req, res) => {
  const [[today]] = await pool.query(
    `SELECT
        COALESCE(SUM(m.expected_students), 0) AS students_expected,
        COALESCE((SELECT SUM(fp.portions_prepared) FROM food_preparation fp
                  JOIN meals mm ON mm.meal_id = fp.meal_id WHERE mm.meal_date = CURDATE()), 0) AS food_prepared_portions,
        COALESCE((SELECT SUM(fw.quantity_wasted) FROM food_waste fw
                  JOIN meals mm ON mm.meal_id = fw.meal_id WHERE mm.meal_date = CURDATE()), 0) AS food_wasted_kg
     FROM meals m WHERE m.meal_date = CURDATE()`
  );

  const [[yesterday]] = await pool.query(
    `SELECT
        COALESCE(SUM(m.expected_students), 0) AS students_expected,
        COALESCE((SELECT SUM(fp.portions_prepared) FROM food_preparation fp
                  JOIN meals mm ON mm.meal_id = fp.meal_id WHERE mm.meal_date = DATE_SUB(CURDATE(), INTERVAL 1 DAY)), 0) AS food_prepared_portions,
        COALESCE((SELECT SUM(fw.quantity_wasted) FROM food_waste fw
                  JOIN meals mm ON mm.meal_id = fw.meal_id WHERE mm.meal_date = DATE_SUB(CURDATE(), INTERVAL 1 DAY)), 0) AS food_wasted_kg
     FROM meals m WHERE m.meal_date = DATE_SUB(CURDATE(), INTERVAL 1 DAY)`
  );

  const [[todayPrep]] = await pool.query(
    `SELECT COALESCE(SUM(fp.quantity_prepared), 0) AS prepared_kg
     FROM food_preparation fp JOIN meals m ON m.meal_id = fp.meal_id WHERE m.meal_date = CURDATE()`
  );
  const [[yesterdayPrep]] = await pool.query(
    `SELECT COALESCE(SUM(fp.quantity_prepared), 0) AS prepared_kg
     FROM food_preparation fp JOIN meals m ON m.meal_id = fp.meal_id WHERE m.meal_date = DATE_SUB(CURDATE(), INTERVAL 1 DAY)`
  );

  const pctChange = (curr, prev) => (prev === 0 ? null : Number((((curr - prev) / prev) * 100).toFixed(1)));

  const todayWastagePct = todayPrep.prepared_kg === 0 ? 0 : (today.food_wasted_kg / todayPrep.prepared_kg) * 100;
  const yesterdayWastagePct = yesterdayPrep.prepared_kg === 0 ? 0 : (yesterday.food_wasted_kg / yesterdayPrep.prepared_kg) * 100;

  return ok(res, {
    students_expected: {
      value: today.students_expected,
      change_pct: pctChange(today.students_expected, yesterday.students_expected),
      vs_yesterday: yesterday.students_expected,
    },
    food_prepared: {
      value: today.food_prepared_portions,
      vs_yesterday: yesterday.food_prepared_portions,
    },
    food_wasted: {
      value: Number(today.food_wasted_kg.toFixed?.(1) ?? today.food_wasted_kg),
      change_pct: pctChange(today.food_wasted_kg, yesterday.food_wasted_kg),
      vs_yesterday: yesterday.food_wasted_kg,
    },
    wastage_percentage: {
      value: Number(todayWastagePct.toFixed(2)),
      change_pct: pctChange(todayWastagePct, yesterdayWastagePct),
      vs_yesterday: Number(yesterdayWastagePct.toFixed(2)),
    },
  });
};

// ---------------------------------------------------------------------
// GET /api/dashboard/wastage-overview?range=week|month&start=&end=
// Line chart data from the daily_wastage_summary view.
// ---------------------------------------------------------------------
const getWastageOverview = async (req, res) => {
  const { range = 'week', start, end } = req.query;

  let startDate, endDate;
  if (range === 'custom' && start && end) {
    startDate = start;
    endDate = end;
  } else if (range === 'month') {
    startDate = 'DATE_SUB(CURDATE(), INTERVAL 29 DAY)';
    endDate = 'CURDATE()';
  } else {
    startDate = 'DATE_SUB(CURDATE(), INTERVAL 6 DAY)';
    endDate = 'CURDATE()';
  }

  const usingLiterals = range === 'custom' && start && end;
  const sql = `SELECT meal_date, total_prepared_kg, total_wasted_kg, wastage_percentage
               FROM daily_wastage_summary
               WHERE meal_date BETWEEN ${usingLiterals ? '?' : startDate} AND ${usingLiterals ? '?' : endDate}
               ORDER BY meal_date`;
  const params = usingLiterals ? [startDate, endDate] : [];

  const [rows] = await pool.query(sql, params);
  return ok(res, rows);
};

// ---------------------------------------------------------------------
// GET /api/dashboard/prediction?mealType=Lunch
// Latest stored prediction for today's meal of the given type.
// If none exists yet, generates one on the fly via the stored procedure.
// ---------------------------------------------------------------------
const getTodaysPrediction = async (req, res) => {
  const mealType = resolveMealType(req);

  const [[meal]] = await pool.query(
    `SELECT meal_id FROM meals WHERE meal_date = CURDATE() AND meal_type = ?`,
    [mealType]
  );

  if (!meal) {
    return ok(res, null); // no meal scheduled for that slot today
  }

  let [predictions] = await pool.query(
    `SELECT * FROM predictions WHERE meal_id = ? ORDER BY generated_at DESC, prediction_id DESC LIMIT 1`,
    [meal.meal_id]
  );

  if (predictions.length === 0) {
    await pool.query('CALL GenerateMealRecommendation(?)', [meal.meal_id]);
    [predictions] = await pool.query(
      `SELECT * FROM predictions WHERE meal_id = ? ORDER BY generated_at DESC, prediction_id DESC LIMIT 1`,
      [meal.meal_id]
    );
  }

  return ok(res, predictions[0] || null);
};

// ---------------------------------------------------------------------
// GET /api/dashboard/todays-menu?mealType=Lunch
// ---------------------------------------------------------------------
const getTodaysMenu = async (req, res) => {
  const mealType = resolveMealType(req);

  const [rows] = await pool.query(
    `SELECT fi.food_item_id, fi.item_name, fi.category, fi.unit,
            mm.planned_quantity, mm.planned_portions
     FROM meal_menu mm
     JOIN meals m ON m.meal_id = mm.meal_id
     JOIN food_items fi ON fi.food_item_id = mm.food_item_id
     WHERE m.meal_date = CURDATE() AND m.meal_type = ?
     ORDER BY fi.category, fi.item_name`,
    [mealType]
  );

  return ok(res, { meal_type: mealType, items: rows });
};

// ---------------------------------------------------------------------
// GET /api/dashboard/meal-wise-wastage
// Donut chart: today's waste split across Breakfast/Lunch/Dinner.
// ---------------------------------------------------------------------
const getMealWiseWastage = async (req, res) => {
  const [rows] = await pool.query(
    `SELECT m.meal_type, COALESCE(SUM(fw.quantity_wasted), 0) AS total_wasted_kg
     FROM meals m
     LEFT JOIN food_waste fw ON fw.meal_id = m.meal_id
     WHERE m.meal_date = CURDATE()
     GROUP BY m.meal_type`
  );

  const total = rows.reduce((sum, r) => sum + Number(r.total_wasted_kg), 0);
  const withPct = rows.map((r) => ({
    ...r,
    percentage: total === 0 ? 0 : Number(((r.total_wasted_kg / total) * 100).toFixed(1)),
  }));

  return ok(res, { total_wasted_kg: Number(total.toFixed(1)), breakdown: withPct });
};

// ---------------------------------------------------------------------
// GET /api/dashboard/top-wasted-items?range=week
// ---------------------------------------------------------------------
const getTopWastedItems = async (req, res) => {
  const days = req.query.range === 'month' ? 29 : 6;

  const [rows] = await pool.query(
    `SELECT fi.item_name, SUM(fw.quantity_wasted) AS total_wasted_kg
     FROM food_waste fw
     JOIN food_items fi ON fi.food_item_id = fw.food_item_id
     JOIN meals m ON m.meal_id = fw.meal_id
     WHERE m.meal_date BETWEEN DATE_SUB(CURDATE(), INTERVAL ? DAY) AND CURDATE()
     GROUP BY fi.item_name
     ORDER BY total_wasted_kg DESC
     LIMIT 5`,
    [days]
  );

  return ok(res, rows);
};

// ---------------------------------------------------------------------
// GET /api/dashboard/alerts?limit=5
// ---------------------------------------------------------------------
const getRecentAlerts = async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 5, 50);
  const [rows] = await pool.query(
    `SELECT * FROM alerts ORDER BY created_at DESC LIMIT ?`,
    [limit]
  );
  return ok(res, rows);
};

module.exports = {
  getKpis,
  getWastageOverview,
  getTodaysPrediction,
  getTodaysMenu,
  getMealWiseWastage,
  getTopWastedItems,
  getRecentAlerts,
};
