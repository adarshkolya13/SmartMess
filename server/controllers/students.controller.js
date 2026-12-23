// controllers/students.controller.js

const { pool } = require('../config/db');
const { ok, fail } = require('../utils/response');

// GET /api/students?department=&year=&search=
const listStudents = async (req, res) => {
  const { department, year, search } = req.query;
  const clauses = [];
  const params = [];
  if (department) { clauses.push('department = ?'); params.push(department); }
  if (year) { clauses.push('year = ?'); params.push(year); }
  if (search) { clauses.push('(name LIKE ? OR email LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  const [rows] = await pool.query(`SELECT * FROM students ${where} ORDER BY name LIMIT 200`, params);
  return ok(res, rows);
};

// GET /api/students/:id
const getStudent = async (req, res) => {
  const [[student]] = await pool.query('SELECT * FROM students WHERE student_id = ?', [req.params.id]);
  if (!student) return fail(res, 'Student not found.', 404);
  return ok(res, student);
};

// POST /api/students
const createStudent = async (req, res) => {
  const { name, email, department, year, hostel } = req.body;
  if (!name || !email || !department || !year) {
    return fail(res, 'name, email, department and year are required.');
  }

  const [result] = await pool.query(
    'INSERT INTO students (name, email, department, year, hostel) VALUES (?, ?, ?, ?, ?)',
    [name, email, department, year, hostel || null]
  );
  return ok(res, { student_id: result.insertId }, 201);
};

module.exports = { listStudents, getStudent, createStudent };
