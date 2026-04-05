const mysql = require('mysql2/promise');
require('dotenv').config();

async function initDb() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || 'system',
      multipleStatements: true,
    });

    const dbName = process.env.DB_NAME || 'dgsmart_db';

    console.log(`Creating database ${dbName} if not exists...`);
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`);
    await connection.query(`USE \`${dbName}\`;`);
    console.log(`Using database: ${dbName}`);

    // ─── 1. USERS ────────────────────────────────────────────────────────────
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        phone VARCHAR(20),
        password VARCHAR(255) NOT NULL,
        role ENUM('student', 'teacher', 'admin', 'parent') NOT NULL,
        avatarInitials VARCHAR(5),
        mappedId VARCHAR(50) COMMENT 'employeeId / studentId / parentOf',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      );
    `);
    console.log('✔ users');

    // ─── 2. ATTENDANCE ───────────────────────────────────────────────────────
    await connection.query(`
      CREATE TABLE IF NOT EXISTS attendance (
        id VARCHAR(60) PRIMARY KEY,
        studentId VARCHAR(50) NOT NULL,
        date DATE NOT NULL,
        status ENUM('present', 'absent', 'late', 'holiday') NOT NULL DEFAULT 'present',
        checkInTime VARCHAR(20),
        className VARCHAR(20),
        subject VARCHAR(50) DEFAULT 'All',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_att (studentId, date, className),
        FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE
      );
    `);
    console.log('✔ attendance');

    // ─── 3. HOMEWORK ─────────────────────────────────────────────────────────
    await connection.query(`
      CREATE TABLE IF NOT EXISTS homework (
        id VARCHAR(50) PRIMARY KEY,
        title VARCHAR(200) NOT NULL,
        subject VARCHAR(50),
        teacherId VARCHAR(50),
        teacherName VARCHAR(100),
        className VARCHAR(20),
        description TEXT,
        dueDate DATE,
        totalStudents INT DEFAULT 0,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (teacherId) REFERENCES users(id) ON DELETE SET NULL
      );
    `);
    console.log('✔ homework');

    // ─── 4. HOMEWORK SUBMISSIONS ─────────────────────────────────────────────
    await connection.query(`
      CREATE TABLE IF NOT EXISTS homework_submissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        homeworkId VARCHAR(50) NOT NULL,
        studentId VARCHAR(50) NOT NULL,
        submittedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_sub (homeworkId, studentId),
        FOREIGN KEY (homeworkId) REFERENCES homework(id) ON DELETE CASCADE,
        FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE
      );
    `);
    console.log('✔ homework_submissions');

    // ─── 5. EXAM RESULTS ─────────────────────────────────────────────────────
    await connection.query(`
      CREATE TABLE IF NOT EXISTS exam_results (
        id VARCHAR(100) PRIMARY KEY,
        examName VARCHAR(100) NOT NULL,
        studentId VARCHAR(50) NOT NULL,
        studentName VARCHAR(100),
        className VARCHAR(20),
        avgPercentage DECIMAL(5,2) DEFAULT 0,
        grade VARCHAR(5),
        \`rank\` INT DEFAULT 0,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE
      );
    `);
    console.log('✔ exam_results');

    // ─── 6. SUBJECT MARKS ────────────────────────────────────────────────────
    await connection.query(`
      CREATE TABLE IF NOT EXISTS subject_marks (
        id VARCHAR(120) PRIMARY KEY,
        examResultId VARCHAR(100) NOT NULL,
        subject VARCHAR(50) NOT NULL,
        marks INT DEFAULT 0,
        maxMarks INT DEFAULT 100,
        grade VARCHAR(5),
        remarks VARCHAR(200),
        color VARCHAR(10) DEFAULT '#3b9ef5',
        FOREIGN KEY (examResultId) REFERENCES exam_results(id) ON DELETE CASCADE
      );
    `);
    console.log('✔ subject_marks');

    // ─── 7. TIMETABLE ────────────────────────────────────────────────────────
    await connection.query(`
      CREATE TABLE IF NOT EXISTS timetable (
        id INT AUTO_INCREMENT PRIMARY KEY,
        subject VARCHAR(50) NOT NULL,
        teacherId VARCHAR(50),
        teacherName VARCHAR(100),
        room VARCHAR(50),
        startTime VARCHAR(20),
        endTime VARCHAR(20),
        className VARCHAR(20),
        dayOfWeek VARCHAR(15),
        bgColor VARCHAR(10) DEFAULT '#E3F2FD',
        textColor VARCHAR(10) DEFAULT '#1E293B',
        icon VARCHAR(10) DEFAULT '📖',
        FOREIGN KEY (teacherId) REFERENCES users(id) ON DELETE SET NULL
      );
    `);
    console.log('✔ timetable');

    // ─── 8. NOTICES ──────────────────────────────────────────────────────────
    await connection.query(`
      CREATE TABLE IF NOT EXISTS notices (
        id VARCHAR(50) PRIMARY KEY,
        title VARCHAR(200) NOT NULL,
        description TEXT,
        date DATETIME DEFAULT CURRENT_TIMESTAMP,
        icon VARCHAR(10) DEFAULT '📢',
        dotColor VARCHAR(10) DEFAULT '#FF5252',
        targetAudience VARCHAR(100) DEFAULT 'All',
        deliveredCount INT DEFAULT NULL
      );
    `);
    console.log('✔ notices');

    // ─── 9. FEE ITEMS ────────────────────────────────────────────────────────
    await connection.query(`
      CREATE TABLE IF NOT EXISTS fee_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        studentId VARCHAR(50) NOT NULL,
        name VARCHAR(200) NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        status ENUM('paid', 'pending', 'overdue') DEFAULT 'pending',
        paidDate VARCHAR(30),
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE
      );
    `);
    console.log('✔ fee_items');

    // ─── 10. FEE TRANSACTIONS ────────────────────────────────────────────────
    await connection.query(`
      CREATE TABLE IF NOT EXISTS fee_transactions (
        id VARCHAR(50) PRIMARY KEY,
        studentId VARCHAR(50) NOT NULL,
        title VARCHAR(200),
        subtitle VARCHAR(200),
        amount DECIMAL(10,2) NOT NULL,
        date DATE,
        isCredit TINYINT(1) DEFAULT 1,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE
      );
    `);
    console.log('✔ fee_transactions');

    // ─── 11. LEAVE REQUESTS ──────────────────────────────────────────────────
    await connection.query(`
      CREATE TABLE IF NOT EXISTS leave_requests (
        id VARCHAR(50) PRIMARY KEY,
        teacherName VARCHAR(100),
        teacherId VARCHAR(50),
        leaveType VARCHAR(50),
        fromDate DATE,
        toDate DATE,
        reason TEXT,
        status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
        days INT DEFAULT 1,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (teacherId) REFERENCES users(id) ON DELETE CASCADE
      );
    `);
    console.log('✔ leave_requests');

    // ─── 12. MEETINGS ────────────────────────────────────────────────────────
    await connection.query(`
      CREATE TABLE IF NOT EXISTS meetings (
        id VARCHAR(50) PRIMARY KEY,
        parentId VARCHAR(50),
        parentName VARCHAR(100),
        teacherId VARCHAR(50),
        teacherName VARCHAR(100),
        subject VARCHAR(50),
        date DATE,
        time VARCHAR(20),
        room VARCHAR(50),
        status VARCHAR(20) DEFAULT 'Confirmed',
        message TEXT,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (parentId) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (teacherId) REFERENCES users(id) ON DELETE SET NULL
      );
    `);
    console.log('✔ meetings');

    // ─── SEED DEFAULT ADMIN USER ─────────────────────────────────────────────
    const bcrypt = require('bcryptjs');
    const salt = await bcrypt.genSalt(10);
    const hashedPw = await bcrypt.hash('admin123', salt);

    await connection.query(`
      INSERT IGNORE INTO users (id, name, email, phone, password, role, avatarInitials, mappedId)
      VALUES ('admin001', 'Admin User', 'admin@dgsmart.in', '+91 20 2745 6789', ?, 'admin', 'AD', 'ADMIN');
    `, [hashedPw]);
    console.log('✔ default admin seeded (admin@dgsmart.in / admin123)');

    console.log('\\n✅ Database initialization complete — 12 tables ready.');
    await connection.end();
    process.exit(0);

  } catch (error) {
    console.error('❌ Error initializing database:', error);
    process.exit(1);
  }
}

initDb();
