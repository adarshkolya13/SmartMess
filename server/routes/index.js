// routes/index.js — mounts every module's router under /api/*
const express = require('express');
const router = express.Router();

router.use('/auth', require('./auth.routes'));
router.use('/dashboard', require('./dashboard.routes'));
router.use('/meals', require('./meals.routes'));
router.use('/food-items', require('./foodItems.routes'));
router.use('/students', require('./students.routes'));
router.use('/attendance', require('./attendance.routes'));
router.use('/preparation', require('./preparation.routes'));
router.use('/waste', require('./waste.routes'));
router.use('/feedback', require('./feedback.routes'));
router.use('/suppliers', require('./suppliers.routes'));
router.use('/purchases', require('./purchases.routes'));
router.use('/predictions', require('./predictions.routes'));
router.use('/alerts', require('./alerts.routes'));
router.use('/reports', require('./reports.routes'));

module.exports = router;
