const express = require('express');
const router = express.Router();
const { getTimetable } = require('../controllers/timetableController');
const { protect } = require('../middlewares/authMiddleware');

router.get('/', protect, getTimetable);

module.exports = router;
