 const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function seedUsers() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'system',
    database: process.env.DB_NAME || 'dgsmart_db',
  });

  const salt = await bcrypt.genSalt(10);

  const users = [
    // ─── STUDENTS ──────────────────────────────────────────────
    {
      id: 's001', name: 'Aryan Mehta', email: 'aryan@school.in',
      phone: '+91 98765 43210', password: await bcrypt.hash('student123', salt),
      role: 'student', avatarInitials: 'AM', mappedId: 'STU-089',
    },
    {
      id: 's002', name: 'Priya Rathi', email: 'priya@school.in',
      phone: '+91 98711 23456', password: await bcrypt.hash('student123', salt),
      role: 'student', avatarInitials: 'PR', mappedId: 'STU-090',
    },

    // ─── TEACHERS ──────────────────────────────────────────────
    {
      id: 't001', name: 'Mr. R. Sharma', email: 'sharma@dgsmart.in',
      phone: '+91 98765 11111', password: await bcrypt.hash('teacher123', salt),
      role: 'teacher', avatarInitials: 'RS', mappedId: 'EMP-001',
    },
    {
      id: 't002', name: 'Mrs. Sneha Desai', email: 'sneha@dgsmart.in',
      phone: '+91 98765 22222', password: await bcrypt.hash('teacher123', salt),
      role: 'teacher', avatarInitials: 'SD', mappedId: 'EMP-002',
    },

    // ─── PARENTS ───────────────────────────────────────────────
    {
      id: 'p001', name: 'Mrs. Sunita Mehta', email: 'sunita@gmail.com',
      phone: '+91 98765 43210', password: await bcrypt.hash('parent123', salt),
      role: 'parent', avatarInitials: 'SM', mappedId: 'Aryan Mehta',
    },
    {
      id: 'p002', name: 'Sunita Rathi', email: 'srathi@gmail.com',
      phone: '+91 98711 23456', password: await bcrypt.hash('parent123', salt),
      role: 'parent', avatarInitials: 'SR', mappedId: 'Priya Rathi',
    },
  ];

  for (const u of users) {
    await connection.query(
      `INSERT INTO users (id, name, email, phone, password, role, avatarInitials, mappedId)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name=VALUES(name), password=VALUES(password)`,
      [u.id, u.name, u.email, u.phone, u.password, u.role, u.avatarInitials, u.mappedId]
    );
    console.log(`✔ ${u.role.padEnd(7)} | ${u.name}`);
  }

  console.log('\n✅ All users seeded successfully!');
  await connection.end();
  process.exit(0);
}

seedUsers();
