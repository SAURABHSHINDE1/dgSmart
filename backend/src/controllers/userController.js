const pool = require('../config/db');

// Helper to augment user with role-specific fields to match frontend expectations
const augmentUser = (user) => {
    if (user.role === 'student') {
        return {
            ...user,
            rollNo: user.mappedId || 'STD-001',
            className: 'Class 10',
            division: 'A',
            parentName: 'Parent of ' + user.name,
            parentPhone: '+91 9876543210',
            dob: '2008-05-14',
            address: '123 School Lane, City',
            admissionNo: 'ADM-' + (user.mappedId ? user.mappedId.split('-')[1] : '001'),
            classTeacher: 'Mr. Teacher',
            feeStatus: 'paid',
            attendance: 92.5,
            avgScore: 88.4,
            classRank: 2,
            activities: 4
        };
    } else if (user.role === 'teacher') {
        return {
            ...user,
            employeeId: user.mappedId || 'EMP-001',
            subject: 'Mathematics',
            department: 'Science',
            qualification: 'M.Sc. Mathematics, B.Ed',
            classes: ['10-A', '10-B', '9-A'],
            attendance: 98.5,
            status: 'Active',
            experience: 8
        };
    }
    return user;
};

// @desc    Get current user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res) => {
    try {
        const [users] = await pool.query('SELECT id, name, email, phone, role, avatarInitials, mappedId FROM users WHERE id = ?', [req.user.id]);
        
        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json(augmentUser(users[0]));
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get all students
// @route   GET /api/users/students
// @access  Private (Admin/Teacher)
const getStudents = async (req, res) => {
    try {
        const [students] = await pool.query("SELECT id, name, email, phone, role, avatarInitials, mappedId FROM users WHERE role = 'student'");
        res.json(students.map(augmentUser));
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get all teachers
// @route   GET /api/users/teachers
// @access  Private
const getTeachers = async (req, res) => {
    try {
        const [teachers] = await pool.query("SELECT id, name, email, phone, role, avatarInitials, mappedId FROM users WHERE role = 'teacher'");
        res.json(teachers.map(augmentUser));
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getUserProfile,
    getStudents,
    getTeachers
};
