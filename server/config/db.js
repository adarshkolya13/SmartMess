// config/db.js
// Single shared mysql2 promise pool used by every controller.
// Nothing in this app should open its own ad-hoc connection —
// always go through `pool` so connections are reused and released.

const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'smartmess_db',
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
  queueLimit: 0,
  dateStrings: ['DATE'],
  decimalNumbers: true, // return DECIMAL columns as JS numbers, not strings
});

async function testConnection() {
  const conn = await pool.getConnection();
  try {
    await conn.query('SELECT 1');
    console.log('[db] MySQL connection pool established.');
  } finally {
    conn.release();
  }
}

module.exports = { pool, testConnection };
