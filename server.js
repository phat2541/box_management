const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./config/db');
const cors = require('cors');
const axios = require('axios'); // For external API calls

// Live Reload Dependencies
const livereload = require("livereload");
const connectLivereload = require("connect-livereload");

const app = express();
const PORT = 3000;

// Live Reload Setup (Watch views and public)
const liveReloadServer = livereload.createServer();
liveReloadServer.watch(path.join(__dirname, 'views'));
liveReloadServer.watch(path.join(__dirname, 'public'));

// Ping browser on refresh
liveReloadServer.server.once("connection", () => {
    setTimeout(() => {
        liveReloadServer.refresh("/");
    }, 100);
});

// Middleware
app.use(connectLivereload());

app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// View Engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Routes
app.get('/', (req, res) => {
    res.render('index');
});

// API Routes

// Get Pending Items
app.get('/api/pending', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM pending_shipments ORDER BY created_at DESC');
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Save Box (Add to Pending)
app.post('/api/save-box', async (req, res) => {
    const { boxNo, dept, date, note, orgId, orgName, docYear, retention, destroyYear } = req.body;
    try {
        // 1. Save to Master 'boxes' table
        const [boxResult] = await db.query(
            'INSERT INTO boxes (box_no, dept, box_date, note, org_id, org_name, doc_year, retention, destroy_year) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [boxNo, dept, date, note, orgId, orgName, docYear, retention, destroyYear]
        );

        // 2. Add to 'pending_shipments'
        const [pendingResult] = await db.query(
            'INSERT INTO pending_shipments (box_no, dept, ship_date, note, org_id, org_name, doc_year, retention, destroy_year) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [boxNo, dept, date, note, orgId, orgName, docYear, retention, destroyYear]
        );

        res.json({
            message: 'Box saved and added to pending list',
            boxId: boxResult.insertId,
            pendingId: pendingResult.insertId
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Add Detail
app.post('/api/add-detail', async (req, res) => {
    const { boxNo, desc, note } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO box_details (box_no, description, note) VALUES (?, ?, ?)',
            [boxNo, desc, note]
        );
        res.json({ message: 'Detail added successfully', id: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Delete Pending Item
app.delete('/api/pending/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM pending_shipments WHERE id = ?', [id]);
        res.json({ message: 'Item deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Get Single Pending Item
app.get('/api/pending/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await db.query('SELECT * FROM pending_shipments WHERE id = ?', [id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Item not found' });
        }
        res.json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Update Pending Item
app.put('/api/pending/:id', async (req, res) => {
    const { id } = req.params;
    const { boxNo, dept, date, note } = req.body;
    try {
        await db.query(
            'UPDATE pending_shipments SET box_no = ?, dept = ?, ship_date = ?, note = ?, org_id = ?, org_name = ?, doc_year = ?, retention = ?, destroy_year = ? WHERE id = ?',
            [boxNo, dept, date, note, req.body.orgId, req.body.orgName, req.body.docYear, req.body.retention, req.body.destroyYear, id]
        );
        res.json({ message: 'Item updated successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Confirm Shipping (Move to History, Clear Pending)
app.post('/api/confirm-shipping', async (req, res) => {
    try {
        // 1. Get all pending items
        const [pendingItems] = await db.query('SELECT * FROM pending_shipments');

        if (pendingItems.length === 0) {
            return res.json({ message: 'No items to confirm' });
        }

        // ============================================================
        // [EXTERNAL SYNC] Send data to PHP Website
        // ============================================================
        // เเก้ไข เพิ่มส่วนส่งข้อมูลไปยัง PHP Website
        // 1. EDIT URL HERE: ใส่ URL ของเว็บ PHP
        const EXTERNAL_PHP_API_URL = 'http://yard.pylon.co.th:1435/ton/index.php/HrBox_Number';

        // 2. DATA MAPPING (Optional): แปลงชื่อตัวแปรให้ตรงกับฝั่ง PHP
        // ถ้าฝั่งนู้นใช้ชื่อเหมือนเรา (box_no, dept, ...) ก็ไม่ต้องแก้ข้างล่างนี้
        const dataToSend = pendingItems.map(item => ({
            // 'ชื่อที่ PHP ต้องการ': item.ชื่อในฐานข้อมูลเรา
            box_no: item.box_no,         // ถ้าเขาใช้ 'box_id' ก็แก้เป็น box_id: item.box_no
            dept: item.dept,             // ถ้าเขาใช้ 'department' ก็แก้เป็น department: item.dept
            ship_date: item.ship_date,
            note: item.note,
            org_id: item.org_id,
            org_name: item.org_name,
            doc_year: item.doc_year,
            retention: item.retention,
            destroy_year: item.destroy_year
        }));

        try {
            // Sending the mapped data
            await axios.post(EXTERNAL_PHP_API_URL, {
                items: dataToSend,
                confirmedAt: new Date().toISOString()
            }, { timeout: 5000 }); // Timeout 5 seconds
            console.log(`[SYNC SUCCESS] Sent ${pendingItems.length} items to ${EXTERNAL_PHP_API_URL}`);
        } catch (syncErr) {
            console.error('[SYNC FAILED] Could not send data to external PHP site:', syncErr.message);
        }
        // ============================================================

        // 2. Insert into shipped_history
        for (const item of pendingItems) {
            await db.query(
                `INSERT INTO shipped_history 
                (box_no, dept, ship_date, note, org_id, org_name, doc_year, retention, destroy_year) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [item.box_no, item.dept, item.ship_date, item.note, item.org_id, item.org_name, item.doc_year, item.retention, item.destroy_year]
            );
        }

        // 3. Clear pending
        await db.query('DELETE FROM pending_shipments');

        res.json({ message: 'Items confirmed and moved to history' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Get Shipping History
app.get('/api/history', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM shipped_history ORDER BY confirmed_at DESC');
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Get Single History Item
app.get('/api/history/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await db.query('SELECT * FROM shipped_history WHERE id = ?', [id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Item not found' });
        }
        res.json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Delete History Item
app.delete('/api/history/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM shipped_history WHERE id = ?', [id]);
        res.json({ message: 'Item deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Get Full Box Details (Details + Attachments)
app.get('/api/box-full-details/:boxNo', async (req, res) => {
    const { boxNo } = req.params;
    try {
        const [details] = await db.query('SELECT * FROM box_details WHERE box_no = ?', [boxNo]);
        const [attachments] = await db.query('SELECT id, box_no, file_name, file_type, created_at, description FROM attachments WHERE box_no = ?', [boxNo]);
        // Note: We exclude file_data from list to keep it light, or include if needed for preview immediately.
        // For this demo, let's include it so the frontend can show images easily without separate fetch.
        const [attachmentsWithData] = await db.query('SELECT * FROM attachments WHERE box_no = ?', [boxNo]);

        res.json({ details, attachments: attachmentsWithData });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Upload Attachment
app.post('/api/upload', async (req, res) => {
    // Expecting JSON body with base64 data for simplicity in this node-mysql setup without multer
    const { boxNo, fileName, fileType, fileData, description } = req.body;
    try {
        await db.query(
            'INSERT INTO attachments (box_no, file_name, file_type, file_data, description) VALUES (?, ?, ?, ?, ?)',
            [boxNo, fileName, fileType, fileData, description || '']
        );
        res.json({ message: 'Attachment saved' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Delete Attachment
app.delete('/api/attachment/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM attachments WHERE id = ?', [id]);
        res.json({ message: 'Attachment deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// --- Detail CRUD ---

// Get Single Detail
app.get('/api/detail/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await db.query('SELECT * FROM box_details WHERE id = ?', [id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Detail not found' });
        res.json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Update Detail
app.put('/api/detail/:id', async (req, res) => {
    const { id } = req.params;
    const { boxNo, desc, note } = req.body;
    try {
        await db.query(
            'UPDATE box_details SET box_no = ?, description = ?, note = ? WHERE id = ?',
            [boxNo, desc, note, id]
        );
        res.json({ message: 'Detail updated' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Delete Detail
app.delete('/api/detail/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM box_details WHERE id = ?', [id]);
        res.json({ message: 'Detail deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});


// Start Server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
