// routes/purchases.routes.js
const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/purchases.controller');

router.use(requireAuth);
router.get('/', asyncHandler(ctrl.listPurchases));
router.post('/', asyncHandler(ctrl.recordPurchase));

module.exports = router;
