// controllers/foodItems.controller.js
// Small addition to Module 2: the frontend needs a way to list the
// food_items catalog to populate dropdowns (preparation, waste,
// feedback and menu forms all reference food_item_id). Nothing about
// the existing schema/routes changes — this only adds a read path.

const { pool } = require('../config/db');
const { ok, fail } = require('../utils/response');

// GET /api/food-items?category=
const listFoodItems = async (req, res) => {
  const { category } = req.query;
  const where = category ? 'WHERE category = ?' : '';
  const [rows] = await pool.query(
    `SELECT * FROM food_items ${where} ORDER BY category, item_name`,
    category ? [category] : []
  );
  return ok(res, rows);
};

// POST /api/food-items   { item_name, category, unit }
const createFoodItem = async (req, res) => {
  const { item_name, category, unit } = req.body;
  if (!item_name || !category || !unit) return fail(res, 'item_name, category and unit are required.');

  if (unit !== 'kg') return fail(res, 'Kitchen records require weights in kg.');
  const [result] = await pool.query(
    'INSERT INTO food_items (item_name, category, unit) VALUES (?, ?, ?)',
    [item_name, category, unit]
  );
  return ok(res, { food_item_id: result.insertId }, 201);
};

module.exports = { listFoodItems, createFoodItem };
