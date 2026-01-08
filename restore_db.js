const fs = require('fs');
const path = require('path');
const db = require('./config/db');

async function restoreDatabase() {
    try {
        console.log('Restoring database from schema.sql...');

        const schemaPath = path.join(__dirname, 'schema.sql');
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');

        // Split by semicolon, but handle cases roughly
        // Better to use a client that supports multiple statements, 
        // but db.query might handle it if enabled, or loop.
        // Let's loop clean statements.
        const statements = schemaSql
            .split(';')
            .map(stmt => stmt.trim())
            .filter(stmt => stmt.length > 0);

        for (const statement of statements) {
            console.log('Executing:', statement.substring(0, 50) + '...');
            await db.query(statement);
        }

        console.log('Database restored successfully.');
        process.exit(0);
    } catch (err) {
        console.error('Restore failed:', err);
        process.exit(1);
    }
}

restoreDatabase();
