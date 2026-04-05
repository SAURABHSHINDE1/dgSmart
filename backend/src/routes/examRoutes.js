const express = require('express');
const router = express.Router();
const { getExamResults, enterMarks } = require('../controllers/examController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.get('/results', protect, authorize('student', 'parent'), getExamResults);
router.post('/marks', protect, authorize('teacher'), enterMarks);

module.exports = router;
