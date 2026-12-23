// routes/foodItems.routes.js
const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/foodItems.controller');

router.use(requireAuth);
router.get('/', asyncHandler(ctrl.listFoodItems));
router.post('/', asyncHandler(ctrl.createFoodItem));

module.exports = router;
