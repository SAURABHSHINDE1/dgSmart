const express = require('express');
const router = express.Router();
const { getUserProfile, getStudents, getTeachers } = require('../controllers/userController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.get('/profile', protect, getUserProfile);
router.get('/students', protect, authorize('admin', 'teacher'), getStudents);
router.get('/teachers', protect, authorize('admin', 'student', 'parent'), getTeachers);

module.exports = router;
