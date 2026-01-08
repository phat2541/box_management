require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function setupDatabase() {
    const config = {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        multipleStatements: true // Essential for running schema.sql
    };

    try {
        const connection = await mysql.createConnection(config);
        console.log('Connected to MySQL server.');

        const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');

        await connection.query(schemaSql);
        console.log('Database and tables created successfully.');

        await connection.end();
    } catch (err) {
        console.error('Error setting up database:', err);
    }
}

setupDatabase();
