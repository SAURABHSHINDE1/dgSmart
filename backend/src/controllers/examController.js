const pool = require('../config/db');

// @desc    Get exam results for a student
// @route   GET /api/exams/results
// @access  Private (Student/Parent)
const getExamResults = async (req, res) => {
    try {
        const studentId = req.user.role === 'parent' ? req.query.studentId : req.user.id;

        const [exams] = await pool.query(
            `SELECT * FROM exam_results WHERE studentId = ? ORDER BY createdAt DESC`,
            [studentId]
        );

        // For each exam, fetch subject marks
        const results = [];
        for (const exam of exams) {
            const [subjects] = await pool.query(
                `SELECT subject, marks, maxMarks, grade, remarks, color
                 FROM subject_marks WHERE examResultId = ?`,
                [exam.id]
            );

            results.push({
                id: exam.id,
                examName: exam.examName,
                studentName: exam.studentName,
                className: exam.className,
                subjects,
                avgPercentage: exam.avgPercentage,
                grade: exam.grade,
                rank: exam.rank,
            });
        }

        res.json(results);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Enter / update marks for students
// @route   POST /api/exams/marks
// @access  Private (Teacher)
const enterMarks = async (req, res) => {
    try {
        const { examName, className, subject, maxMarks, students } = req.body;
        // students: [{ studentId, studentName, marks, grade, remarks }]

        if (!students || students.length === 0) {
            return res.status(400).json({ message: 'No student marks provided' });
        }

        for (const s of students) {
            // Upsert exam_results
            const examId = `ex_${s.studentId}_${examName.replace(/\s+/g, '_')}`;
            await pool.query(
                `INSERT INTO exam_results (id, examName, studentId, studentName, className, avgPercentage, grade, \`rank\`)
                 VALUES (?, ?, ?, ?, ?, 0, '', 0)
                 ON DUPLICATE KEY UPDATE examName = VALUES(examName)`,
                [examId, examName, s.studentId, s.studentName, className]
            );

            // Upsert subject marks
            const smId = `sm_${examId}_${subject.replace(/\s+/g, '_')}`;
            await pool.query(
                `INSERT INTO subject_marks (id, examResultId, subject, marks, maxMarks, grade, remarks, color)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE marks = VALUES(marks), grade = VALUES(grade), remarks = VALUES(remarks)`,
                [smId, examId, subject, s.marks, maxMarks, s.grade || '', s.remarks || '', s.color || '#3b9ef5']
            );
        }

        res.json({ message: `Marks entered for ${students.length} students` });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getExamResults,
    enterMarks,
};
