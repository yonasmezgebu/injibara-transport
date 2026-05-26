const pool = require('../src/config/database');

async function migrate() {
    try {
        console.log('Starting Point 12 migration: Recurring Trips...');

        await pool.query(`
            CREATE TABLE IF NOT EXISTS recurring_trip_rules (
                rule_id INT PRIMARY KEY AUTO_INCREMENT,
                route VARCHAR(100) NOT NULL,
                trip_time TIME NOT NULL,
                purpose TEXT,
                category ENUM('regular', 'special_event', 'field_trip', 'weekend_program', 'evening_class') NOT NULL,
                expected_passenger_count INT DEFAULT 0,
                driver_id INT NOT NULL,
                vehicle_id INT NOT NULL,
                recurrence_pattern ENUM('daily', 'weekly', 'monthly') NOT NULL,
                recurrence_interval INT DEFAULT 1,
                days_of_week VARCHAR(20),
                day_of_month INT,
                start_date DATE NOT NULL,
                end_date DATE,
                max_occurrences INT,
                generated_count INT DEFAULT 0,
                last_generated_date DATE,
                created_by INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                status ENUM('active', 'paused', 'completed') DEFAULT 'active',
                FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE CASCADE,
                FOREIGN KEY (driver_id) REFERENCES drivers(driver_id),
                FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id)
            )
        `);
        console.log('Successfully created recurring_trip_rules table.');

        console.log('Migration completed successfully.');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
}

migrate();
