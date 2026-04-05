const express = require('express');
const router = express.Router();
const { getMeetings, scheduleMeeting } = require('../controllers/meetingController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.get('/', protect, authorize('parent', 'teacher', 'admin'), getMeetings);
router.post('/', protect, authorize('parent', 'admin'), scheduleMeeting);

module.exports = router;
