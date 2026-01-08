const db = require('./config/db');

async function resetDatabase() {
    try {
        console.log('Clearing all data...');
        // Disable foreign key checks to allow truncation
        await db.query('SET FOREIGN_KEY_CHECKS = 0');

        await db.query('TRUNCATE TABLE attachments');
        await db.query('TRUNCATE TABLE box_details');
        await db.query('TRUNCATE TABLE pending_shipments');
        await db.query('TRUNCATE TABLE shipped_history');
        await db.query('TRUNCATE TABLE boxes'); // If used, but seemingly unused in current flow?

        await db.query('SET FOREIGN_KEY_CHECKS = 1');
        console.log('Database cleared successfully.');
        process.exit(0);
    } catch (err) {
        console.error('Reset failed:', err);
        process.exit(1);
    }
}

resetDatabase();
