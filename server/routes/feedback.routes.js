// routes/feedback.routes.js
const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const ctrl = require('../controllers/feedback.controller');

router.get('/meal/:mealId', requireAuth, asyncHandler(ctrl.getFeedbackForMeal));
router.get('/item/:foodItemId', requireAuth, asyncHandler(ctrl.getFeedbackForItem));
router.post('/', requireAuth, asyncHandler(ctrl.submitFeedback));

module.exports = router;
