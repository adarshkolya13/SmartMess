// routes/meals.routes.js
const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/meals.controller');

router.get('/', requireAuth, asyncHandler(ctrl.listMeals));
router.get('/:id', requireAuth, asyncHandler(ctrl.getMeal));
router.post('/', requireAuth, asyncHandler(ctrl.createMeal));
router.patch('/:id/status', requireAuth, asyncHandler(ctrl.updateMealStatus));
router.patch('/:id/actual-students', requireAuth, asyncHandler(ctrl.updateActualStudents));
router.post('/:id/menu', requireAuth, asyncHandler(ctrl.addMenuItem));

module.exports = router;
