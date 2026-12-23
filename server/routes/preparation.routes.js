// routes/preparation.routes.js
const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/preparation.controller');

router.use(requireAuth);
router.get('/meal/:mealId', asyncHandler(ctrl.getPreparationForMeal));
router.post('/', asyncHandler(ctrl.recordPreparation));

module.exports = router;
