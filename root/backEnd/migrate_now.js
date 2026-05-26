const mysql = require('mysql2/promise');

async function migrate() {
    const pool = await mysql.createPool({
        host: 'localhost',
        user: 'root',
        password: 'root',
        database: 'transport-system'
    });

    try {
        // Check if column already exists first to avoid error on re-run
        const [cols] = await pool.query(
            `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
             WHERE TABLE_SCHEMA = 'transport-system' 
             AND TABLE_NAME = 'fuel_logs' 
             AND COLUMN_NAME = 'efficiency_kml'`
        );

        if (cols.length === 0) {
            await pool.query(`ALTER TABLE fuel_logs ADD COLUMN efficiency_kml DECIMAL(10,2) NULL`);
            console.log('Migration successful: efficiency_kml column added to fuel_logs.');
        } else {
            console.log('Column already exists, skipping.');
        }
    } catch (e) {
        console.error('Migration failed:', e.message);
    } finally {
        await pool.end();
    }
}

migrate();
