const pool = require('../config/db');

// @desc    Get leave requests (Admin: all pending, Teacher: own history)
// @route   GET /api/leave/requests
// @access  Private (Teacher/Admin)
const getLeaveRequests = async (req, res) => {
    try {
        let query, params;

        if (req.user.role === 'admin') {
            // Admin sees all pending leave requests
            query = `SELECT * FROM leave_requests WHERE status = 'pending' ORDER BY fromDate ASC`;
            params = [];
        } else {
            // Teacher sees own leave history
            query = `SELECT * FROM leave_requests WHERE teacherId = ? ORDER BY fromDate DESC`;
            params = [req.user.id];
        }

        const [requests] = await pool.query(query, params);
        res.json(requests);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Submit a new leave request
// @route   POST /api/leave/request
// @access  Private (Teacher)
const submitLeaveRequest = async (req, res) => {
    try {
        const { leaveType, fromDate, toDate, reason } = req.body;
        const id = `lv_${Date.now()}`;

        // Calculate days
        const from = new Date(fromDate);
        const to = new Date(toDate);
        const days = Math.ceil((to - from) / (1000 * 60 * 60 * 24)) + 1;

        // Get teacher name
        const [user] = await pool.query('SELECT name FROM users WHERE id = ?', [req.user.id]);
        const teacherName = user.length > 0 ? user[0].name : '';

        await pool.query(
            `INSERT INTO leave_requests (id, teacherName, teacherId, leaveType, fromDate, toDate, reason, status, days)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
            [id, teacherName, req.user.id, leaveType, fromDate, toDate, reason, days]
        );

        res.status(201).json({ message: 'Leave request submitted', id });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Approve or reject a leave request
// @route   PUT /api/leave/request/:id
// @access  Private (Admin)
const updateLeaveStatus = async (req, res) => {
    try {
        const { status } = req.body; // 'approved' or 'rejected'
        const { id } = req.params;

        await pool.query(
            `UPDATE leave_requests SET status = ? WHERE id = ?`,
            [status, id]
        );

        res.json({ message: `Leave request ${status}` });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getLeaveRequests,
    submitLeaveRequest,
    updateLeaveStatus,
};
