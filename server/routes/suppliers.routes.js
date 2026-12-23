// routes/suppliers.routes.js
const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/suppliers.controller');

router.use(requireAuth);
router.get('/', asyncHandler(ctrl.listSuppliers));
router.post('/', asyncHandler(ctrl.createSupplier));

module.exports = router;
