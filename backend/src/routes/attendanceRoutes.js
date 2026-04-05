const express = require('express');
const router = express.Router();
const { getAttendanceSummary, getRecentAttendance, markAttendance, getClassAttendance } = require('../controllers/attendanceController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.get('/summary', protect, authorize('student', 'parent'), getAttendanceSummary);
router.get('/recent', protect, authorize('student', 'parent'), getRecentAttendance);
router.post('/mark', protect, authorize('teacher'), markAttendance);
router.get('/class', protect, authorize('teacher', 'admin'), getClassAttendance);

module.exports = router;
