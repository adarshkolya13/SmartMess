// utils/response.js
// Keeps every endpoint's JSON envelope consistent:
//   { success: true, data: ... }
//   { success: false, message: ... }

function ok(res, data, status = 200) {
  return res.status(status).json({ success: true, data });
}

function fail(res, message, status = 400) {
  return res.status(status).json({ success: false, message });
}

module.exports = { ok, fail };
