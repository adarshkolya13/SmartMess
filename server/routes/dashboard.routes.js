// routes/dashboard.routes.js
const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/dashboard.controller');

router.use(requireAuth);
router.get('/planner', asyncHandler(require('../controllers/planner').planner));
router.get('/kpis', asyncHandler(ctrl.getKpis));
router.get('/wastage-overview', asyncHandler(ctrl.getWastageOverview));
router.get('/prediction', asyncHandler(ctrl.getTodaysPrediction));
router.get('/todays-menu', asyncHandler(ctrl.getTodaysMenu));
router.get('/meal-wise-wastage', asyncHandler(ctrl.getMealWiseWastage));
router.get('/top-wasted-items', asyncHandler(ctrl.getTopWastedItems));
router.get('/alerts', asyncHandler(ctrl.getRecentAlerts));

module.exports = router;
