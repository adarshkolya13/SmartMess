// middleware/errorHandler.js

function notFound(req, res, next) {
  res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (process.env.DEMO_TEST==='1' || !err.code || err.status >= 500) console.error('[error]', err.code || err.name);

  // MySQL trigger-raised errors (SIGNAL SQLSTATE '45000') surface here
  if (err.sqlState === '45000') {
    return res.status(409).json({ success: false, message: err.sqlMessage });
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ success: false, message: 'Duplicate record — this entry already exists.' });
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({ success: false, message: 'This operation violates a foreign-key relationship.' });
  }

  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: status >= 500 ? 'Unable to process the request.' : err.message,
  });
}

module.exports = { notFound, errorHandler };
