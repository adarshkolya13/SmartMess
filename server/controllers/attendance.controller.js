// controllers/attendance.controller.js
// Duplicate protection is enforced twice: UNIQUE(student_id, meal_id)
// at the schema level, and trg_attendance_no_duplicate for a friendly
// error message — both are exercised here, not bypassed.

const { pool } = require('../config/db');
const { ok, fail } = require('../utils/response');

// GET /api/attendance/meal/:mealId
const getAttendanceForMeal = async (req, res) => {
  const [rows] = await pool.query(
    `SELECT a.attendance_id, a.student_id, s.name, s.department, a.attendance_status, a.timestamp
     FROM attendance a JOIN students s ON s.student_id = a.student_id
     WHERE a.meal_id = ?
     ORDER BY a.timestamp`,
    [req.params.mealId]
  );
  return ok(res, rows);
};

// GET /api/attendance/student/:studentId
const getAttendanceForStudent = async (req, res) => {
  const [rows] = await pool.query(
    `SELECT * FROM student_attendance_summary WHERE student_id = ?`,
    [req.params.studentId]
  );
  return ok(res, rows[0] || null);
};

// POST /api/attendance   { student_id, meal_id, attendance_status }
const markAttendance = async (req, res) => {
  const { student_id, meal_id, attendance_status = 'Confirmed' } = req.body;
  if (!student_id || !meal_id) return fail(res, 'student_id and meal_id are required.');

  // Errors thrown by trg_attendance_no_duplicate (or the UNIQUE index)
  // propagate to errorHandler.js and are returned as HTTP 409.
  const [result] = await pool.query(
    'INSERT INTO attendance (student_id, meal_id, attendance_status) VALUES (?, ?, ?)',
    [student_id, meal_id, attendance_status]
  );
  return ok(res, { attendance_id: result.insertId }, 201);
};

// PATCH /api/attendance/:id   { attendance_status }
const updateAttendanceStatus = async (req, res) => {
  const { attendance_status } = req.body;
  const allowed = ['Confirmed', 'Attended', 'Cancelled', 'No-show'];
  if (!allowed.includes(attendance_status)) return fail(res, `attendance_status must be one of ${allowed.join(', ')}`);

  const [result] = await pool.query(
    'UPDATE attendance SET attendance_status = ? WHERE attendance_id = ?',
    [attendance_status, req.params.id]
  );
  if (result.affectedRows === 0) return fail(res, 'Attendance record not found.', 404);
  return ok(res, { attendance_id: Number(req.params.id), attendance_status });
};

module.exports = { getAttendanceForMeal, getAttendanceForStudent, markAttendance, updateAttendanceStatus };
