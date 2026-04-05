const pool = require('../config/db');

// @desc    Get meetings for a parent or teacher
// @route   GET /api/meetings
// @access  Private (Parent/Teacher)
const getMeetings = async (req, res) => {
    try {
        let query, params;

        if (req.user.role === 'parent') {
            query = `SELECT * FROM meetings WHERE parentId = ? ORDER BY date DESC`;
            params = [req.user.id];
        } else if (req.user.role === 'teacher') {
            query = `SELECT * FROM meetings WHERE teacherId = ? ORDER BY date DESC`;
            params = [req.user.id];
        } else {
            // Admin can see all
            query = `SELECT * FROM meetings ORDER BY date DESC`;
            params = [];
        }

        const [meetings] = await pool.query(query, params);
        res.json(meetings);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Schedule a new meeting
// @route   POST /api/meetings
// @access  Private (Parent/Admin)
const scheduleMeeting = async (req, res) => {
    try {
        const { parentName, teacherName, teacherId, subject, date, time, room, message } = req.body;
        const id = `m_${Date.now()}`;

        await pool.query(
            `INSERT INTO meetings (id, parentId, parentName, teacherId, teacherName, subject, date, time, room, status, message)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed', ?)`,
            [id, req.user.id, parentName || '', teacherId, teacherName || '', subject, date, time, room || '', message || '']
        );

        res.status(201).json({ message: 'Meeting scheduled', id });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getMeetings,
    scheduleMeeting,
};
