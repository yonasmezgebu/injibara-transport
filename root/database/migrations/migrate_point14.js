const pool = require('../../backEnd/src/config/database');

async function migrate() {
    try {
        console.log('Starting Point 14 migration: Driver Assignment Confirmation...');
        
        // Add columns to trip_assignments
        console.log('Adding acknowledgement columns to trip_assignments...');
        await pool.query(`
            ALTER TABLE trip_assignments 
            ADD COLUMN acknowledgement_status ENUM('pending', 'accepted', 'declined') DEFAULT 'pending',
            ADD COLUMN acknowledged_at TIMESTAMP NULL
        `);
        
        // Update notifications type ENUM
        console.log('Updating notifications type ENUM...');
        await pool.query(`
            ALTER TABLE notifications 
            MODIFY COLUMN type ENUM('schedule_change', 'approval', 'maintenance', 'document_expiry', 'hour_warning', 'incident_reported', 'trip_assignment') NOT NULL
        `);

        console.log('Migration completed successfully.');
    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        process.exit();
    }
}

migrate();
