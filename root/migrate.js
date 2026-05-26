const pool = require('./backEnd/src/config/database');

// Helper: check if a column exists before adding
async function addColumnIfNotExists(table, column, definition) {
    const [rows] = await pool.query(
        `SELECT COUNT(*) as cnt FROM information_schema.COLUMNS 
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [table, column]
    );
    if (rows[0].cnt === 0) {
        await pool.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
        console.log(`✅ Added ${table}.${column}`);
    } else {
        console.log(`⏭  ${table}.${column} already exists, skipping`);
    }
}

async function migrate() {
    // 2FA columns on users
    await addColumnIfNotExists('users', 'two_factor_code', 'VARCHAR(10) NULL');
    await addColumnIfNotExists('users', 'two_factor_expiry', 'TIMESTAMP NULL');

    // Password reset columns on users
    await addColumnIfNotExists('users', 'reset_token', 'VARCHAR(500) NULL');
    await addColumnIfNotExists('users', 'reset_expiry', 'TIMESTAMP NULL');

    // Real-time location on trips
    await addColumnIfNotExists('trips', 'current_location', 'VARCHAR(200) NULL');

    // Trip assignment acknowledgement columns
    await addColumnIfNotExists('trip_assignments', 'acknowledgement_status', "ENUM('pending', 'accepted', 'declined') DEFAULT 'pending'");
    await addColumnIfNotExists('trip_assignments', 'acknowledged_at', 'TIMESTAMP NULL');

    // location_history table (already created above if not exists - but let's ensure)
    await pool.query(`
        CREATE TABLE IF NOT EXISTS location_history (
            history_id INT PRIMARY KEY AUTO_INCREMENT,
            trip_id INT NOT NULL,
            checkpoint VARCHAR(200) NOT NULL,
            recorded_by INT NOT NULL,
            recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (trip_id) REFERENCES trips(trip_id) ON DELETE CASCADE,
            FOREIGN KEY (recorded_by) REFERENCES users(user_id) ON DELETE CASCADE
        )
    `);
    console.log('✅ location_history table OK');

    console.log('\n✅ All migrations applied!');
    process.exit(0);
}

migrate().catch(e => { console.error('Migration error:', e.message); process.exit(1); });
