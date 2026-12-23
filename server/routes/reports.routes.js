// routes/reports.routes.js
const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/reports.controller');

router.use(requireAuth);
router.get('/daily-summary', asyncHandler(ctrl.getDailySummary));
router.get('/weekly-waste', asyncHandler(ctrl.getWeeklyWasteReport));
router.get('/most-wasted', asyncHandler(ctrl.getMostWastedItems));
router.get('/least-wasted', asyncHandler(ctrl.getLeastWastedItems));
router.get('/meal-popularity', asyncHandler(ctrl.getMealPopularity));
router.get('/preparation-efficiency', asyncHandler(ctrl.getPreparationEfficiency));
router.get('/supplier-expenditure', asyncHandler(ctrl.getSupplierExpenditure));
router.get('/smart-waste-score', asyncHandler(ctrl.getSmartWasteScore));
router.get('/waste-heatmap', asyncHandler(ctrl.getWasteHeatmap));

module.exports = router;
