const pool = require('../config/db');

// @desc    Get notices filtered by role
// @route   GET /api/notices
// @access  Private
const getNotices = async (req, res) => {
    try {
        const [notices] = await pool.query(
            `SELECT * FROM notices
             WHERE targetAudience IN ('All', ?)
                OR targetAudience LIKE ?
             ORDER BY date DESC`,
            [req.user.role, `%${req.user.role}%`]
        );

        res.json(notices);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Create a new notice (Admin only)
// @route   POST /api/notices
// @access  Private (Admin)
const createNotice = async (req, res) => {
    try {
        const { title, description, icon, dotColor, targetAudience } = req.body;
        const id = `n_${Date.now()}`;

        await pool.query(
            `INSERT INTO notices (id, title, description, date, icon, dotColor, targetAudience)
             VALUES (?, ?, ?, NOW(), ?, ?, ?)`,
            [id, title, description, icon || '📢', dotColor || '#FF5252', targetAudience || 'All']
        );

        res.status(201).json({ message: 'Notice created', id });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getNotices,
    createNotice,
};
