const pool = require('../src/config/database');

async function migratePoint27() {
    try {
        console.log('Running Point 27 Migration (Location Tracking)...');

        // 1. Add current_location to trips table
        console.log('Adding current_location to trips...');
        try {
            await pool.query(`
                ALTER TABLE trips 
                ADD COLUMN current_location VARCHAR(100) NULL
            `);
            console.log('Column current_location added successfully.');
        } catch (err) {
            if (err.code === 'ER_DUP_FIELDNAME') {
                console.log('Column current_location already exists, skipping.');
            } else {
                throw err;
            }
        }

        // 2. Create location_history table
        console.log('Creating location_history table...');
        await pool.query(`
            CREATE TABLE IF NOT EXISTS location_history (
                history_id INT PRIMARY KEY AUTO_INCREMENT,
                trip_id INT NOT NULL,
                checkpoint VARCHAR(100) NOT NULL,
                recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                recorded_by INT NOT NULL,
                FOREIGN KEY (trip_id) REFERENCES trips(trip_id) ON DELETE CASCADE,
                FOREIGN KEY (recorded_by) REFERENCES users(user_id) ON DELETE CASCADE
            )
        `);

        console.log('Migration completed successfully!');
    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        await pool.end();
    }
}

migratePoint27();
