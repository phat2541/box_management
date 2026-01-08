const db = require('./config/db');

const id = process.argv[2];

if (!id) {
    console.log('Please provide an ID to delete.');
    console.log('Usage: node delete_history_item.js <ID>');
    process.exit(1);
}

const readline = require('readline').createInterface({
    input: process.stdin,
    output: process.stdout
});

async function deleteItem() {
    try {
        // 1. Check if item exists first to show details before deleting
        const [rows] = await db.query('SELECT * FROM shipped_history WHERE id = ?', [id]);

        if (rows.length === 0) {
            console.log(`❌ No item found with ID: ${id}`);
            process.exit(0);
        }

        const item = rows[0];
        console.log('\n⚠️  YOU ARE ABOUT TO DELETE THIS ITEM:');
        console.log('----------------------------------------');
        console.log(`ID:        ${item.id}`);
        console.log(`Box No:    ${item.box_no}`);
        console.log(`Dept:      ${item.dept}`);
        console.log(`Ship Date: ${item.ship_date}`);
        console.log(`Note:      ${item.note}`);
        console.log('----------------------------------------');

        // 2. Confirm with user
        readline.question('Are you sure you want to delete this item? (yes/no): ', async (answer) => {
            if (answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y') {
                const [result] = await db.query('DELETE FROM shipped_history WHERE id = ?', [id]);
                console.log(`\n✅ Successfully deleted item ID ${id}.`);
            } else {
                console.log('\n🚫 Operation cancelled.');
            }
            process.exit(0);
        });

    } catch (err) {
        console.error('\n❌ Error:', err);
        process.exit(1);
    }
}

deleteItem();
