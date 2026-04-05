const express = require('express');
const router = express.Router();
const { getStudentHomework, getTeacherHomework, createHomework } = require('../controllers/homeworkController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.get('/', protect, authorize('student'), getStudentHomework);
router.get('/teacher', protect, authorize('teacher'), getTeacherHomework);
router.post('/', protect, authorize('teacher'), createHomework);

module.exports = router;
