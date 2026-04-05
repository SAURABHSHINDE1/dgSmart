const pool = require('../config/db');

// @desc    Get monthly attendance summary for a student
// @route   GET /api/attendance/summary
// @access  Private (Student/Parent)
const getAttendanceSummary = async (req, res) => {
    try {
        const studentId = req.user.role === 'parent' ? req.query.studentId : req.user.id;
        const month = req.query.month || new Date().getMonth() + 1;
        const year = req.query.year || new Date().getFullYear();

        const [records] = await pool.query(
            `SELECT DAY(date) as day, status FROM attendance 
             WHERE studentId = ? AND MONTH(date) = ? AND YEAR(date) = ?
             ORDER BY date ASC`,
            [studentId, month, year]
        );

        // Build monthly map
        const monthlyData = {};
        let present = 0, absent = 0, holiday = 0, late = 0;
        records.forEach(r => {
            monthlyData[r.day] = r.status;
            if (r.status === 'present') present++;
            else if (r.status === 'absent') absent++;
            else if (r.status === 'holiday') holiday++;
            else if (r.status === 'late') late++;
        });

        const total = present + absent + late;
        const percentage = total > 0 ? Math.round((present / total) * 100 * 10) / 10 : 0;

        res.json({
            present,
            absent,
            holiday,
            late,
            percentage,
            monthlyData,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get recent attendance records for a student
// @route   GET /api/attendance/recent
// @access  Private (Student/Parent)
const getRecentAttendance = async (req, res) => {
    try {
        const studentId = req.user.role === 'parent' ? req.query.studentId : req.user.id;

        const [records] = await pool.query(
            `SELECT a.id, a.studentId, u.name as studentName, a.date, a.status, 
                    a.checkInTime, a.className, a.subject
             FROM attendance a
             JOIN users u ON a.studentId = u.id
             WHERE a.studentId = ?
             ORDER BY a.date DESC LIMIT 10`,
            [studentId]
        );

        res.json(records);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Mark attendance for a batch of students
// @route   POST /api/attendance/mark
// @access  Private (Teacher)
const markAttendance = async (req, res) => {
    try {
        const { date, className, subject, students } = req.body;
        // students is an array: [{ studentId, status, checkInTime }]

        if (!students || students.length === 0) {
            return res.status(400).json({ message: 'No student data provided' });
        }

        const values = students.map(s => [
            `att_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
            s.studentId,
            date,
            s.status,
            s.checkInTime || null,
            className,
            subject || 'All'
        ]);

        await pool.query(
            `INSERT INTO attendance (id, studentId, date, status, checkInTime, className, subject)
             VALUES ?
             ON DUPLICATE KEY UPDATE status = VALUES(status), checkInTime = VALUES(checkInTime)`,
            [values]
        );

        res.json({ message: `Attendance marked for ${students.length} students` });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get current attendance grid for a class
// @route   GET /api/attendance/class
// @access  Private (Teacher/Admin)
const getClassAttendance = async (req, res) => {
    try {
        const { className, date } = req.query;
        const targetDate = date || new Date().toISOString().split('T')[0];

        const [records] = await pool.query(
            `SELECT u.name, COALESCE(a.status, 'unmarked') as status
             FROM users u
             LEFT JOIN attendance a ON u.id = a.studentId AND a.date = ? AND a.className = ?
             WHERE u.role = 'student'
             ORDER BY u.name ASC`,
            [targetDate, className]
        );

        res.json(records);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getAttendanceSummary,
    getRecentAttendance,
    markAttendance,
    getClassAttendance,
};
