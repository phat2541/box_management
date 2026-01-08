const db = require('./config/db');

async function migrate() {
    try {
        console.log('Starting migration...');

        // Add columns to 'boxes'
        // We use ADD COLUMN IF NOT EXISTS logic via catch or checking, but simpler to just try/catch individually or use a smart query
        // MySQL < 8.0 doesn't support IF NOT EXISTS in ALTER TABLE easily, so we just run it and ignore "Duplicate column" error
        
        const updates = [
            "ALTER TABLE boxes ADD COLUMN org_id VARCHAR(50)",
            "ALTER TABLE boxes ADD COLUMN org_name VARCHAR(255)",
            "ALTER TABLE boxes ADD COLUMN doc_year VARCHAR(20)",
            "ALTER TABLE boxes ADD COLUMN retention INT",
            "ALTER TABLE boxes ADD COLUMN destroy_year VARCHAR(20)",
            
            "ALTER TABLE pending_shipments ADD COLUMN org_id VARCHAR(50)",
            "ALTER TABLE pending_shipments ADD COLUMN org_name VARCHAR(255)",
            "ALTER TABLE pending_shipments ADD COLUMN doc_year VARCHAR(20)",
            "ALTER TABLE pending_shipments ADD COLUMN retention INT",
            "ALTER TABLE pending_shipments ADD COLUMN destroy_year VARCHAR(20)"
        ];

        for (const query of updates) {
            try {
                await db.query(query);
                console.log(`Executed: ${query}`);
            } catch (err) {
                if (err.code === 'ER_DUP_FIELDNAME') {
                    console.log(`Skipped (already exists): ${query}`);
                } else {
                    console.error(`Error executing ${query}:`, err.message);
                }
            }
        }

        console.log('Migration completed.');
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
}

migrate();
