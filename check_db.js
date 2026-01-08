const db = require('./config/db');

async function checkTables() {
    try {
        console.log('Checking tables...');
        const [rows] = await db.query('SHOW TABLES');
        console.log('Tables:', rows);

        console.log('Checking shipped_history columns...');
        const [cols] = await db.query('DESCRIBE shipped_history');
        console.log('Columns:', cols);

        process.exit(0);
    } catch (err) {
        console.error('Check failed:', err);
        process.exit(1);
    }
}

checkTables();
