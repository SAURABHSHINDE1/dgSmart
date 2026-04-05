const pool = require('../config/db');

// @desc    Get timetable for student or teacher
// @route   GET /api/timetable
// @access  Private
const getTimetable = async (req, res) => {
    try {
        const { day } = req.query;
        const dayOfWeek = day || new Date().toLocaleDateString('en-US', { weekday: 'long' });

        let query, params;

        if (req.user.role === 'teacher') {
            query = `SELECT * FROM timetable WHERE teacherId = ? AND dayOfWeek = ? ORDER BY startTime ASC`;
            params = [req.user.id, dayOfWeek];
        } else {
            // Student — fetch by className
            query = `SELECT * FROM timetable WHERE className = (
                        SELECT mappedId FROM users WHERE id = ? LIMIT 1
                     ) AND dayOfWeek = ?
                     ORDER BY startTime ASC`;
            params = [req.user.id, dayOfWeek];
        }

        const [periods] = await pool.query(query, params);
        res.json(periods);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getTimetable,
};
