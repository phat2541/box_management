const db = require('./config/db');

async function fixBoxesSchema() {
    try {
        console.log('Fixing boxes table schema...');

        const alterQueries = [
            "ALTER TABLE boxes ADD COLUMN IF NOT EXISTS org_id VARCHAR(50)",
            "ALTER TABLE boxes ADD COLUMN IF NOT EXISTS org_name VARCHAR(255)",
            "ALTER TABLE boxes ADD COLUMN IF NOT EXISTS doc_year VARCHAR(10)",
            "ALTER TABLE boxes ADD COLUMN IF NOT EXISTS retention VARCHAR(10)",
            "ALTER TABLE boxes ADD COLUMN IF NOT EXISTS destroy_year VARCHAR(10)"
        ];

        for (const query of alterQueries) {
            // MySQL 5.7+ supports IF NOT EXISTS in ALTER via specific syntax or we just ignore duplicate column errors.
            // Simplified approach: try catch each.
            try {
                await db.query(query);
                console.log('Executed:', query);
            } catch (e) {
                // If column exists error, ignore.
                if (e.code === 'ER_DUP_FIELDNAME') {
                    console.log('Column already exists, skipping.');
                } else {
                    // Some MariaDB versions support IF NOT EXISTS in ADD COLUMN directly.
                    // If syntax fails, we just try without IF NOT EXISTS logic handled by DB?
                    // No, let's keep it simple. Standard SQL often doesn't have IF NOT EXISTS for column.
                    // Let's rely on catch.
                    // Retrying with standard syntax if syntax error:
                    if (e.errno === 1064) { // Syntax error
                        const simpleQuery = query.replace('IF NOT EXISTS ', '');
                        try {
                            await db.query(simpleQuery);
                            console.log('Executed (retry):', simpleQuery);
                        } catch (ex) {
                            if (ex.code === 'ER_DUP_FIELDNAME') console.log('Column already exists.');
                            else console.error('Failed:', ex);
                        }
                    } else {
                        throw e;
                    }
                }
            }
        }

        console.log('Schema fix completed.');
        process.exit(0);
    } catch (err) {
        console.error('Fix failed:', err);
        process.exit(1);
    }
}

fixBoxesSchema();
