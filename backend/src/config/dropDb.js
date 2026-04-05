const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
    const c = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || 'system',
    });
    await c.query('DROP DATABASE IF EXISTS dgsmart_db');
    console.log('Database dropped successfully');
    await c.end();
    process.exit(0);
})();
