// controllers/waste.controller.js
// Inserting here fires trg_high_wastage_alert in MySQL, which writes
// to `alerts` automatically — the API does not duplicate that logic.

const { pool } = require('../config/db');
const { ok, fail } = require('../utils/response');

// GET /api/waste/meal/:mealId
const getWasteForMeal = async (req, res) => {
  const [rows] = await pool.query(
    `SELECT fw.waste_id, fi.item_name, fw.quantity_wasted, fw.reason, fw.recorded_at
     FROM food_waste fw JOIN food_items fi ON fi.food_item_id = fw.food_item_id
     WHERE fw.meal_id = ?
     ORDER BY fw.quantity_wasted DESC`,
    [req.params.mealId]
  );
  return ok(res, rows);
};

// POST /api/waste   { meal_id, food_item_id, quantity_wasted, reason }
const recordWaste = (req,res) => require('../utils/stock')(req,res,true);

module.exports = { getWasteForMeal, recordWaste };
