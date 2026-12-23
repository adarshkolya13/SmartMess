// routes/alerts.routes.js
const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/alerts.controller');

router.use(requireAuth);
router.get('/', asyncHandler(ctrl.listAlerts));
router.patch('/read-all', asyncHandler(ctrl.markAllAlertsRead));
router.patch('/:id/read', asyncHandler(ctrl.markAlertRead));

module.exports = router;
