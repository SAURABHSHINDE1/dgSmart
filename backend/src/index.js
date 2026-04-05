const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Load env vars
dotenv.config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// ─── Import Routes ───────────────────────────────────────────────────────────
const authRoutes       = require('./routes/authRoutes');
const userRoutes       = require('./routes/userRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const homeworkRoutes   = require('./routes/homeworkRoutes');
const examRoutes       = require('./routes/examRoutes');
const timetableRoutes  = require('./routes/timetableRoutes');
const noticeRoutes     = require('./routes/noticeRoutes');
const feeRoutes        = require('./routes/feeRoutes');
const leaveRoutes      = require('./routes/leaveRoutes');
const meetingRoutes    = require('./routes/meetingRoutes');
const adminRoutes      = require('./routes/adminRoutes');

// ─── Register Routes ─────────────────────────────────────────────────────────
app.use('/api/auth',       authRoutes);
app.use('/api/users',      userRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/homework',   homeworkRoutes);
app.use('/api/exams',      examRoutes);
app.use('/api/timetable',  timetableRoutes);
app.use('/api/notices',    noticeRoutes);
app.use('/api/fees',       feeRoutes);
app.use('/api/leave',      leaveRoutes);
app.use('/api/meetings',   meetingRoutes);
app.use('/api/admin',      adminRoutes);

// Health check
app.get('/', (req, res) => {
    res.json({
        status: 'running',
        message: 'DG Smart API is running...',
        endpoints: [
            'POST   /api/auth/login',
            'POST   /api/auth/register',
            'POST   /api/auth/logout',
            'GET    /api/users/profile',
            'GET    /api/users/students',
            'GET    /api/users/teachers',
            'GET    /api/attendance/summary',
            'GET    /api/attendance/recent',
            'POST   /api/attendance/mark',
            'GET    /api/attendance/class',
            'GET    /api/homework',
            'GET    /api/homework/teacher',
            'POST   /api/homework',
            'GET    /api/exams/results',
            'POST   /api/exams/marks',
            'GET    /api/timetable',
            'GET    /api/notices',
            'POST   /api/notices',
            'GET    /api/fees',
            'GET    /api/fees/transactions',
            'GET    /api/leave/requests',
            'POST   /api/leave/request',
            'PUT    /api/leave/request/:id',
            'GET    /api/meetings',
            'POST   /api/meetings',
            'GET    /api/admin/dashboard',
        ]
    });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`🚀 DG Smart API running on http://localhost:${PORT}`);
    console.log(`📦 26 endpoints registered across 11 route groups`);
});
