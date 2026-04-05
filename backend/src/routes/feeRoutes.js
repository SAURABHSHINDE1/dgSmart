const express = require('express');
const router = express.Router();
const { getFees, getFeeTransactions } = require('../controllers/feeController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.get('/', protect, authorize('parent', 'admin'), getFees);
router.get('/transactions', protect, authorize('parent', 'admin'), getFeeTransactions);

module.exports = router;
