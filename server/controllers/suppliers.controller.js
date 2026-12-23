// controllers/suppliers.controller.js

const { pool } = require('../config/db');
const { ok, fail } = require('../utils/response');

// GET /api/suppliers
const listSuppliers = async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM supplier_purchase_summary ORDER BY supplier_name');
  return ok(res, rows);
};

// POST /api/suppliers
const createSupplier = async (req, res) => {
  const { supplier_name, contact_person, phone, email, address } = req.body;
  if (!supplier_name) return fail(res, 'supplier_name is required.');

  const [result] = await pool.query(
    'INSERT INTO suppliers (supplier_name, contact_person, phone, email, address) VALUES (?, ?, ?, ?, ?)',
    [supplier_name, contact_person || null, phone || null, email || null, address || null]
  );
  return ok(res, { supplier_id: result.insertId }, 201);
};

module.exports = { listSuppliers, createSupplier };
