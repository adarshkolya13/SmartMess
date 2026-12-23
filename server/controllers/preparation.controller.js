// controllers/preparation.controller.js

const { pool } = require('../config/db');
const { ok, fail } = require('../utils/response');

// GET /api/preparation/meal/:mealId
const getPreparationForMeal = async (req, res) => {
  const [rows] = await pool.query(
    `SELECT fp.preparation_id, fi.item_name, fp.quantity_prepared, fp.portions_prepared, fp.recorded_at
     FROM food_preparation fp JOIN food_items fi ON fi.food_item_id = fp.food_item_id
     WHERE fp.meal_id = ?
     ORDER BY fi.item_name`,
    [req.params.mealId]
  );
  return ok(res, rows);
};

// POST /api/preparation   { meal_id, food_item_id, quantity_prepared, portions_prepared }
// Upserts — recording prep twice for the same item just corrects the figure.
const recordPreparation = (req,res) => require('../utils/stock')(req,res,false);

module.exports = { getPreparationForMeal, recordPreparation };
