// routes/predictions.routes.js
const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/predictions.controller');

router.use(requireAuth);
router.post('/generate/:mealId', asyncHandler(ctrl.generatePrediction));
router.get('/meal/:mealId', asyncHandler(ctrl.getPredictionHistory));
router.get('/accuracy', asyncHandler(ctrl.getPredictionAccuracy));

module.exports = router;
