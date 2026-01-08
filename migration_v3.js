const db = require('./config/db');

async function migrate() {
    try {
        console.log('Migrating: create shipped_history table...');

        await db.query(`
            CREATE TABLE IF NOT EXISTS shipped_history (
                id INT AUTO_INCREMENT PRIMARY KEY,
                box_no VARCHAR(50) NOT NULL,
                dept VARCHAR(100),
                ship_date DATE,
                note TEXT,
                org_id VARCHAR(50),
                org_name VARCHAR(255),
                doc_year VARCHAR(10),
                retention VARCHAR(10),
                destroy_year VARCHAR(10),
                confirmed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        console.log('Migration completed.');
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
}

migrate();
