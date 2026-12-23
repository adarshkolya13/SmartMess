// controllers/meals.controller.js

const { pool } = require('../config/db');
const { ok, fail } = require('../utils/response');

// GET /api/meals?date=&type=
const listMeals = async (req, res) => {
  const { date, type } = req.query;
  const clauses = [];
  const params = [];
  if (date) { clauses.push('m.meal_date = ?'); params.push(date); }
  if (type) { clauses.push('m.meal_type = ?'); params.push(type); }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT * FROM meal_performance_view m ${where} ORDER BY meal_date DESC, meal_type LIMIT 200`,
    params
  );
  return ok(res, rows);
};

// GET /api/meals/:id
const getMeal = async (req, res) => {
  const [[meal]] = await pool.query('SELECT * FROM meal_performance_view WHERE meal_id = ?', [req.params.id]);
  if (!meal) return fail(res, 'Meal not found.', 404);

  const [menu] = await pool.query(
    `SELECT fi.item_name, mm.planned_quantity, mm.planned_portions
     FROM meal_menu mm JOIN food_items fi ON fi.food_item_id = mm.food_item_id
     WHERE mm.meal_id = ?`,
    [req.params.id]
  );

  return ok(res, { ...meal, menu });
};

// POST /api/meals   { meal_date, meal_type, expected_students }
const createMeal = async (req, res) => {
  const { meal_date, meal_type, expected_students = 0 } = req.body;
  if (!meal_date || !meal_type) return fail(res, 'meal_date and meal_type are required.');

  const [result] = await pool.query(
    'INSERT INTO meals (meal_date, meal_type, expected_students) VALUES (?, ?, ?)',
    [meal_date, meal_type, expected_students]
  );
  return ok(res, { meal_id: result.insertId }, 201);
};

// PATCH /api/meals/:id/status   { status }
const updateMealStatus = async (req, res) => {
  const { status } = req.body;
  const allowed = ['Planned', 'Prepared', 'Served', 'Completed'];
  if (!allowed.includes(status)) return fail(res, `status must be one of ${allowed.join(', ')}`);

  const [result] = await pool.query('UPDATE meals SET status = ? WHERE meal_id = ?', [status, req.params.id]);
  if (result.affectedRows === 0) return fail(res, 'Meal not found.', 404);
  return ok(res, { meal_id: Number(req.params.id), status });
};

// PATCH /api/meals/:id/actual-students   { actual_students }
const updateActualStudents = async (req, res) => {
  const { actual_students } = req.body;
  if (actual_students === undefined) return fail(res, 'actual_students is required.');

  const [result] = await pool.query(
    'UPDATE meals SET actual_students = ? WHERE meal_id = ?',
    [actual_students, req.params.id]
  );
  if (result.affectedRows === 0) return fail(res, 'Meal not found.', 404);
  return ok(res, { meal_id: Number(req.params.id), actual_students });
};

// POST /api/meals/:id/menu   { food_item_id, planned_quantity, planned_portions }
// Small addition to Module 2: the Menu Management page needs a way to
// add items to a meal's planned menu. Upserts, so re-adding an item
// just corrects its planned quantity/portions.
const addMenuItem = async (req, res) => {
  const { food_item_id, planned_quantity, planned_portions } = req.body;
  if (!food_item_id || planned_quantity == null || planned_portions == null) {
    return fail(res, 'food_item_id, planned_quantity and planned_portions are required.');
  }

  await pool.query(
    `INSERT INTO meal_menu (meal_id, food_item_id, planned_quantity, planned_portions)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE planned_quantity = VALUES(planned_quantity), planned_portions = VALUES(planned_portions)`,
    [req.params.id, food_item_id, planned_quantity, planned_portions]
  );
  return ok(res, { meal_id: Number(req.params.id), food_item_id }, 201);
};

module.exports = { listMeals, getMeal, createMeal, updateMealStatus, updateActualStudents, addMenuItem };
