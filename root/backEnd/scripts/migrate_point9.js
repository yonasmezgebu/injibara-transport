const pool = require('../src/config/database');

async function migrate() {
    try {
        console.log('Starting migration for Point 9...');
        
        // Check and alter fuel_logs
        try {
            await pool.query("ALTER TABLE fuel_logs ADD COLUMN created_by INT");
            await pool.query("ALTER TABLE fuel_logs ADD COLUMN approved_by INT");
            await pool.query("ALTER TABLE fuel_logs ADD COLUMN status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending'");
            console.log('Successfully altered fuel_logs table');
        } catch (e) {
            console.log('Columns might already exist in fuel_logs:', e.message);
        }

        // Check and alter maintenance_records
        try {
            await pool.query("ALTER TABLE maintenance_records ADD COLUMN created_by INT");
            await pool.query("ALTER TABLE maintenance_records ADD COLUMN approved_by INT");
            await pool.query("ALTER TABLE maintenance_records ADD COLUMN approval_status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending'");
            console.log('Successfully altered maintenance_records table');
        } catch (e) {
            console.log('Columns might already exist in maintenance_records:', e.message);
        }

        console.log('Migration complete.');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
}

migrate();
