const pool = require('../config/db');

// @desc    Get homework for a student (pending + completed)
// @route   GET /api/homework
// @access  Private (Student)
const getStudentHomework = async (req, res) => {
    try {
        const [homeworks] = await pool.query(
            `SELECT h.*, 
                    CASE WHEN hs.studentId IS NOT NULL THEN 1 ELSE 0 END as isCompleted
             FROM homework h
             LEFT JOIN homework_submissions hs ON h.id = hs.homeworkId AND hs.studentId = ?
             WHERE h.className = (SELECT mappedId FROM users WHERE id = ? LIMIT 1)
                OR h.className IS NULL
             ORDER BY h.dueDate DESC`,
            [req.user.id, req.user.id]
        );

        res.json(homeworks);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get homework assigned by a teacher
// @route   GET /api/homework/teacher
// @access  Private (Teacher)
const getTeacherHomework = async (req, res) => {
    try {
        const [homeworks] = await pool.query(
            `SELECT h.*, 
                    (SELECT COUNT(*) FROM homework_submissions hs WHERE hs.homeworkId = h.id) as submittedCount,
                    h.totalStudents as totalCount
             FROM homework h
             WHERE h.teacherId = ?
             ORDER BY h.dueDate DESC`,
            [req.user.id]
        );

        res.json(homeworks);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Create new homework
// @route   POST /api/homework
// @access  Private (Teacher)
const createHomework = async (req, res) => {
    try {
        const { title, subject, className, description, dueDate, totalStudents } = req.body;
        const id = `hw_${Date.now()}`;

        await pool.query(
            `INSERT INTO homework (id, title, subject, teacherId, teacherName, className, description, dueDate, totalStudents)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, title, subject, req.user.id, '', className, description, dueDate, totalStudents || 0]
        );

        // Fetch the teacher name
        const [teacher] = await pool.query('SELECT name FROM users WHERE id = ?', [req.user.id]);
        if (teacher.length > 0) {
            await pool.query('UPDATE homework SET teacherName = ? WHERE id = ?', [teacher[0].name, id]);
        }

        res.status(201).json({ message: 'Homework created successfully', id });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getStudentHomework,
    getTeacherHomework,
    createHomework,
};
