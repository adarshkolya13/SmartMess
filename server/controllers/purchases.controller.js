// controllers/purchases.controller.js

const { pool } = require('../config/db');
const { ok, fail } = require('../utils/response');

// GET /api/purchases?supplierId=&from=&to=
const listPurchases = async (req, res) => {
  const { supplierId, from, to } = req.query;
  const clauses = [];
  const params = [];
  if (supplierId) { clauses.push('p.supplier_id = ?'); params.push(supplierId); }
  if (from) { clauses.push('p.purchase_date >= ?'); params.push(from); }
  if (to) { clauses.push('p.purchase_date <= ?'); params.push(to); }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT p.*, s.supplier_name FROM purchases p JOIN suppliers s ON s.supplier_id = p.supplier_id
     ${where} ORDER BY p.purchase_date DESC LIMIT 200`,
    params
  );
  return ok(res, rows);
};

// POST /api/purchases   { supplier_id, item_name, quantity, unit, total_cost, purchase_date }
const recordPurchase = async (req, res) => {
  const { supplier_id, item_name, quantity, unit, total_cost, purchase_date } = req.body;
  if (!supplier_id || !item_name || quantity == null || !unit || total_cost == null || !purchase_date) {
    return fail(res, 'supplier_id, item_name, quantity, unit, total_cost and purchase_date are required.');
  }

  const [result] = await pool.query(
    `INSERT INTO purchases (supplier_id, item_name, quantity, unit, total_cost, purchase_date)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [supplier_id, item_name, quantity, unit, total_cost, purchase_date]
  );
  return ok(res, { purchase_id: result.insertId }, 201);
};

module.exports = { listPurchases, recordPurchase };
