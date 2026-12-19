CREATE TABLE IF NOT EXISTS roles (
    role_id INT PRIMARY KEY AUTO_INCREMENT,
    role_name VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    role_id INT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    FOREIGN KEY (role_id) REFERENCES roles(role_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS drivers (
    driver_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL UNIQUE,
    license_number VARCHAR(50) NOT NULL UNIQUE,
    license_expiry DATE NOT NULL,
    hire_date DATE NOT NULL,
    weekly_hours DECIMAL(5,2) DEFAULT 0,
    rating DECIMAL(3,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS vehicles (
    vehicle_id INT PRIMARY KEY AUTO_INCREMENT,
    registration_number VARCHAR(20) NOT NULL UNIQUE,
    model VARCHAR(100) NOT NULL,
    capacity INT NOT NULL,
    fuel_type ENUM('petrol', 'diesel') NOT NULL,
    status ENUM('active', 'maintenance', 'retired') DEFAULT 'active',
    current_mileage INT DEFAULT 0,
    purchase_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS trips (
    trip_id INT PRIMARY KEY AUTO_INCREMENT,
    trip_date DATE NOT NULL,
    trip_time TIME NOT NULL,
    route VARCHAR(100) NOT NULL,
    purpose TEXT,
    category ENUM('regular', 'special_event', 'field_trip', 'weekend_program', 'evening_class') NOT NULL,
    status ENUM('scheduled', 'in_progress', 'completed', 'cancelled', 'delayed') DEFAULT 'scheduled',
    expected_passenger_count INT DEFAULT 0,
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE CASCADE
);

SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS trip_assignments (
    assignment_id INT PRIMARY KEY AUTO_INCREMENT,
    trip_id INT NOT NULL,
    driver_id INT NOT NULL,
    vehicle_id INT NOT NULL,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (trip_id) REFERENCES trips(trip_id) ON DELETE CASCADE,
    FOREIGN KEY (driver_id) REFERENCES drivers(driver_id) ON DELETE CASCADE,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE CASCADE,
    UNIQUE KEY unique_trip (trip_id)
);

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE IF NOT EXISTS department_requests (
    request_id INT PRIMARY KEY AUTO_INCREMENT,
    department_head_id INT NOT NULL,
    purpose TEXT NOT NULL,
    requested_date DATE NOT NULL,
    requested_time TIME NOT NULL,
    passenger_count INT NOT NULL,
    destination VARCHAR(200) NOT NULL,
    status ENUM('pending', 'approved', 'rejected', 'scheduled') DEFAULT 'pending',
    rejection_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (department_head_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS fuel_logs (
    fuel_log_id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_id INT NOT NULL,
    log_date DATE NOT NULL,
    liters DECIMAL(10,2) NOT NULL,
    cost_etb DECIMAL(10,2) NOT NULL,
    mileage INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS maintenance_records (
    maintenance_id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_id INT NOT NULL,
    type VARCHAR(50) NOT NULL,
    maintenance_date DATE NOT NULL,
    cost_etb DECIMAL(10,2) NOT NULL,
    mileage INT NOT NULL,
    description TEXT,
    next_due_date DATE,
    next_due_mileage INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE CASCADE
);

SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS incident_reports (
    incident_id INT PRIMARY KEY AUTO_INCREMENT,
    driver_id INT NOT NULL,
    trip_id INT NULL,
    type ENUM('traffic', 'road_damage', 'mechanical', 'breakdown') NOT NULL,
    location VARCHAR(200) NOT NULL,
    incident_date DATE NOT NULL,
    incident_time TIME NOT NULL,
    description TEXT NOT NULL,
    status ENUM('draft', 'submitted') DEFAULT 'draft',
    submitted_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (driver_id) REFERENCES drivers(driver_id) ON DELETE CASCADE,
    FOREIGN KEY (trip_id) REFERENCES trips(trip_id) ON DELETE SET NULL
);

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE IF NOT EXISTS incident_photos (
    photo_id INT PRIMARY KEY AUTO_INCREMENT,
    incident_id INT NOT NULL,
    photo_path VARCHAR(500) NOT NULL,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (incident_id) REFERENCES incident_reports(incident_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS feedback (
    feedback_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    trip_id INT NOT NULL,
    rating INT NOT NULL,
    comment TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (trip_id) REFERENCES trips(trip_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
    notification_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    type ENUM('schedule_change', 'approval', 'maintenance', 'document_expiry', 'hour_warning', 'incident_reported') NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    delivered_via_email BOOLEAN DEFAULT FALSE,
    delivered_via_sms BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS audit_logs (
    log_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id INT,
    old_value JSON,
    new_value JSON,
    ip_address VARCHAR(45),
    user_agent VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS vehicle_documents (
    document_id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_id INT NOT NULL,
    document_type ENUM('insurance', 'inspection', 'registration') NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    expiry_date DATE NOT NULL,
    uploaded_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_by) REFERENCES users(user_id)
);

-- =============================================================================
-- MIGRATION: migrate_now.js
-- Adds fuel efficiency tracking column to fuel_logs
-- =============================================================================
ALTER TABLE fuel_logs ADD COLUMN IF NOT EXISTS efficiency_kml DECIMAL(10,2) NULL;

-- =============================================================================
-- MIGRATION: migrate_point9.js
-- Adds approval workflow columns to fuel_logs and maintenance_records
-- Enables self-approval prevention and full audit trail for fleet operations
-- =============================================================================

-- fuel_logs: track who created and who approved each fuel entry
ALTER TABLE fuel_logs ADD COLUMN IF NOT EXISTS created_by INT NULL;
ALTER TABLE fuel_logs ADD COLUMN IF NOT EXISTS approved_by INT NULL;
ALTER TABLE fuel_logs ADD COLUMN IF NOT EXISTS status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending';

-- maintenance_records: track who created and who approved each maintenance record
ALTER TABLE maintenance_records ADD COLUMN IF NOT EXISTS created_by INT NULL;
ALTER TABLE maintenance_records ADD COLUMN IF NOT EXISTS approved_by INT NULL;
ALTER TABLE maintenance_records ADD COLUMN IF NOT EXISTS approval_status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending';

-- =============================================================================
-- MIGRATION: migrate_point12.js
-- Creates the recurring_trip_rules table for the automated trip scheduling engine
-- Supports daily, weekly, and monthly recurrence patterns
-- Background cron job (tripScheduler.js) reads this table every hour to
-- auto-generate trip + trip_assignment records up to 30 days in advance
-- =============================================================================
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
    days_of_week VARCHAR(20),        -- comma-separated day numbers (0=Sun ... 6=Sat), used for weekly pattern
    day_of_month INT,                -- day number (1-31), used for monthly pattern
    start_date DATE NOT NULL,
    end_date DATE,                   -- NULL = no end date (run indefinitely)
    max_occurrences INT,             -- NULL = unlimited occurrences
    generated_count INT DEFAULT 0,   -- total trips auto-generated by the scheduler
    last_generated_date DATE,        -- last lookahead date used by the scheduler
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('active', 'paused', 'completed') DEFAULT 'active',
    FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (driver_id) REFERENCES drivers(driver_id),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id)
);

-- =============================================================================
-- MIGRATION: migrate_point14.js
-- Adds acknowledgement tracking for driver assignments
-- Enforces assignment confirmation workflow (fr-drv-11, fr-drv-12)
-- =============================================================================
ALTER TABLE trip_assignments ADD COLUMN IF NOT EXISTS acknowledgement_status ENUM('pending', 'accepted', 'declined') DEFAULT 'pending';
ALTER TABLE trip_assignments ADD COLUMN IF NOT EXISTS acknowledged_at TIMESTAMP NULL;
ALTER TABLE notifications MODIFY COLUMN type ENUM('schedule_change', 'approval', 'maintenance', 'document_expiry', 'hour_warning', 'incident_reported', 'trip_assignment') NOT NULL;

-- =============================================================================
-- MIGRATION: migrate_point15.js
-- Adds Two-Factor Authentication (2FA) support columns to users table
-- Used by authController.initiateTwoFactor and verifyTwoFactor
-- =============================================================================
ALTER TABLE users ADD COLUMN IF NOT EXISTS two_factor_code VARCHAR(10) NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS two_factor_expiry TIMESTAMP NULL;

-- =============================================================================
-- MIGRATION: migrate_point16.js
-- Adds password reset token columns to users table
-- Used by authController.forgotPassword and confirmReset
-- =============================================================================
ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token VARCHAR(500) NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_expiry TIMESTAMP NULL;

-- =============================================================================
-- MIGRATION: migrate_point17.js
-- Adds real-time location tracking support to the trips table
-- Adds location_history table for GPS checkpoint logging
-- Used by tripController.updateTripLocation and getTripLocations
-- =============================================================================
ALTER TABLE trips ADD COLUMN IF NOT EXISTS current_location VARCHAR(200) NULL;

CREATE TABLE IF NOT EXISTS location_history (
    history_id INT PRIMARY KEY AUTO_INCREMENT,
    trip_id INT NOT NULL,
    checkpoint VARCHAR(200) NOT NULL,
    recorded_by INT NOT NULL,
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (trip_id) REFERENCES trips(trip_id) ON DELETE CASCADE,
    FOREIGN KEY (recorded_by) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS vehicle_reports (
    report_id INT PRIMARY KEY AUTO_INCREMENT,
    vehicle_id INT NOT NULL,
    trip_id INT NULL,
    reported_by INT NOT NULL,
    report_type ENUM('pre_trip', 'post_trip', 'issue') NOT NULL,
    issue_type VARCHAR(100) NULL,
    description TEXT NOT NULL,
    urgency ENUM('low', 'medium', 'high') DEFAULT 'medium',
    status ENUM('open', 'reviewed', 'resolved') DEFAULT 'open',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE CASCADE,
    FOREIGN KEY (trip_id) REFERENCES trips(trip_id) ON DELETE SET NULL,
    FOREIGN KEY (reported_by) REFERENCES users(user_id) ON DELETE CASCADE
);
