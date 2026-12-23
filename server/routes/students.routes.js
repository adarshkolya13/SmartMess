// routes/students.routes.js
const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/students.controller');

router.use(requireAuth);
router.get('/', asyncHandler(ctrl.listStudents));
router.get('/:id', asyncHandler(ctrl.getStudent));
router.post('/', asyncHandler(ctrl.createStudent));

module.exports = router;
