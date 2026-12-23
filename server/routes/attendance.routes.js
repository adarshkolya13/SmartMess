// routes/attendance.routes.js
const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const ctrl = require('../controllers/attendance.controller');

router.get('/meal/:mealId', requireAuth, asyncHandler(ctrl.getAttendanceForMeal));
router.get('/student/:studentId', requireAuth, asyncHandler(ctrl.getAttendanceForStudent));
router.post('/', requireAuth, asyncHandler(ctrl.markAttendance));
router.patch('/:id', requireAuth, asyncHandler(ctrl.updateAttendanceStatus));

module.exports = router;
