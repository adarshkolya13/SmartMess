// routes/waste.routes.js
const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/waste.controller');

router.use(requireAuth);
router.get('/meal/:mealId', asyncHandler(ctrl.getWasteForMeal));
router.post('/', asyncHandler(ctrl.recordWaste));

module.exports = router;
