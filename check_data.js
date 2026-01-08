const db = require('./config/db');

async function checkData() {
    try {
        const [rows] = await db.query('SELECT * FROM shipped_history');
        console.log('History Count:', rows.length);
        console.log('Rows:', rows);
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkData();
