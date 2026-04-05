const express = require('express');
const router = express.Router();
const { getLeaveRequests, submitLeaveRequest, updateLeaveStatus } = require('../controllers/leaveController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.get('/requests', protect, authorize('teacher', 'admin'), getLeaveRequests);
router.post('/request', protect, authorize('teacher'), submitLeaveRequest);
router.put('/request/:id', protect, authorize('admin'), updateLeaveStatus);

module.exports = router;
