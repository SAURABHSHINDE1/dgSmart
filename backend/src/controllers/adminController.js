const pool = require('../config/db');

// @desc    Get admin dashboard aggregate stats
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
const getDashboardStats = async (req, res) => {
    try {
        const [[studentCount]] = await pool.query("SELECT COUNT(*) as count FROM users WHERE role = 'student'");
        const [[teacherCount]] = await pool.query("SELECT COUNT(*) as count FROM users WHERE role = 'teacher'");

        // Fee stats
        const [[feeCollected]] = await pool.query(
            "SELECT COALESCE(SUM(amount), 0) as total FROM fee_transactions WHERE isCredit = 1"
        );
        const [[feePending]] = await pool.query(
            "SELECT COUNT(*) as count FROM fee_items WHERE status = 'pending'"
        );

        // Average attendance (last 30 days)
        const [[avgAtt]] = await pool.query(
            `SELECT ROUND(
                (SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) * 100.0) / 
                NULLIF(SUM(CASE WHEN status IN ('present','absent','late') THEN 1 ELSE 0 END), 0)
             , 1) as avg
             FROM attendance
             WHERE date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`
        );

        // Distinct classes
        const [[classCount]] = await pool.query(
            "SELECT COUNT(DISTINCT className) as count FROM timetable"
        );

        // Class-wise attendance overview
        const [classAttendance] = await pool.query(
            `SELECT className as class,
                    ROUND(
                        (SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) * 100.0) /
                        NULLIF(SUM(CASE WHEN status IN ('present','absent','late') THEN 1 ELSE 0 END), 0)
                    , 1) as attendance
             FROM attendance
             WHERE date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
             GROUP BY className
             ORDER BY attendance DESC`
        );

        res.json({
            totalStudents: studentCount.count,
            totalTeachers: teacherCount.count,
            feeCollected: feeCollected.total,
            feePending: feePending.count,
            avgAttendance: avgAtt.avg || 0,
            totalClasses: classCount.count,
            classAttendanceOverview: classAttendance,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getDashboardStats,
};
