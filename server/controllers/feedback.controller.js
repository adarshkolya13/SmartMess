// controllers/feedback.controller.js

const { pool } = require('../config/db');
const { ok, fail } = require('../utils/response');

// GET /api/feedback/meal/:mealId
const getFeedbackForMeal = async (req, res) => {
  const [rows] = await pool.query(
    `SELECT f.feedback_id, s.name AS student_name, fi.item_name, f.rating, f.comments, f.submitted_at
     FROM feedback f
     JOIN students s ON s.student_id = f.student_id
     LEFT JOIN food_items fi ON fi.food_item_id = f.food_item_id
     WHERE f.meal_id = ?
     ORDER BY f.submitted_at DESC`,
    [req.params.mealId]
  );
  return ok(res, rows);
};

// GET /api/feedback/item/:foodItemId  — average rating + comments for one item
const getFeedbackForItem = async (req, res) => {
  const [[stats]] = await pool.query(
    `SELECT COUNT(*) AS total_ratings, ROUND(AVG(rating), 2) AS avg_rating
     FROM feedback WHERE food_item_id = ?`,
    [req.params.foodItemId]
  );
  return ok(res, stats);
};

// POST /api/feedback   { student_id, meal_id, food_item_id, rating, comments }
const submitFeedback = async (req, res) => {
  const { student_id, meal_id, food_item_id = null, rating, comments = null } = req.body;
  if (!student_id || !meal_id || rating == null) {
    return fail(res, 'student_id, meal_id and rating are required.');
  }
  if (rating < 1 || rating > 5) return fail(res, 'rating must be between 1 and 5.');

  const [result] = await pool.query(
    'INSERT INTO feedback (student_id, meal_id, food_item_id, rating, comments) VALUES (?, ?, ?, ?, ?)',
    [student_id, meal_id, food_item_id, rating, comments]
  );
  return ok(res, { feedback_id: result.insertId }, 201);
};

module.exports = { getFeedbackForMeal, getFeedbackForItem, submitFeedback };
