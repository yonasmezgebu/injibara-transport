const pool = require('../config/database');
const { generateRecurringTrips } = require('../services/tripScheduler');
const { createNotification } = require('./notificationController');
const EmailService = require('../services/emailService');

// --- SSE Clients Array ---
let sseClients = [];

// --- SSE Live Updates Endpoint ---
const liveUpdates = (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    // Send an initial connected message
    res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);

    sseClients.push(res);

    req.on('close', () => {
        sseClients = sseClients.filter(client => client !== res);
    });
};

// --- Helper: fetch all staff users (email only) ---
const getAllStaff = async () => {
    const [staff] = await pool.query(`
        SELECT u.user_id, u.full_name as name, u.email
        FROM users u
        JOIN roles r ON u.role_id = r.role_id
        WHERE u.is_active = 1
          AND r.role_name NOT IN ('driver')
          AND u.email IS NOT NULL
    `);
    return staff;
};

// --- Helper: fire email to driver AND all staff (non-blocking) ---
const fireAssignmentNotifications = (tripId, tripDetails, driverInfo) => {
    // 1. Driver email
    if (driverInfo.email) {
        EmailService.sendDriverAssignment(driverInfo.email, driverInfo.name, tripDetails)
            .then(r => console.log(`📧 Driver email → ${driverInfo.email}: ${r.success ? '✅' : '❌ ' + r.error}`))
            .catch(e => console.error('Driver email error:', e.message));
    }

    // 2. All staff email (background — does NOT block response)
    getAllStaff()
        .then(staff => {
            const recipients = staff.filter(s => s.email !== driverInfo.email);
            return EmailService.sendStaffTripNotice(recipients, tripDetails, 'SCHEDULED');
        })
        .then(results => {
            const ok = results.filter(r => r.success).length;
            console.log(`📧 Staff emails sent: ${ok}/${results.length}`);
        })
        .catch(e => console.error('Staff email error:', e.message));
};

// --- Helper: fire cancellation emails to driver + all staff ---
const fireCancellationNotifications = (tripDetails, cancelReason) => {
    const tripWithReason = { ...tripDetails, cancelReason };

    // Email all staff
    getAllStaff()
        .then(staff => EmailService.sendStaffTripNotice(staff, tripWithReason, 'CANCELLED'))
        .then(results => {
            const ok = results.filter(r => r.success).length;
            console.log(`📧 Cancellation emails sent: ${ok}/${results.length}`);
        })
        .catch(e => console.error('Cancellation staff email error:', e.message));

    // Also notify assigned driver
    if (tripDetails.driverEmail) {
        EmailService.sendStaffTripNotice(
            [{ email: tripDetails.driverEmail, name: tripDetails.driverName || 'Driver' }],
            tripWithReason,
            'CANCELLED'
        ).catch(e => console.error('Driver cancel email error:', e.message));
    }
};

// --- GET all trips ---
const getAllTrips = async (req, res) => {
    try {
        const { date, route, status } = req.query;
        let query = `
            SELECT t.*, 
                   DATE_FORMAT(t.trip_date, '%Y-%m-%d') as trip_date,
                   d.driver_id, u.full_name as driver_name,
                   v.vehicle_id, v.registration_number, v.model, v.capacity,
                   f.feedback_id, f.rating, f.comment, f.submitted_at as feedback_submitted_at,
                   ta.acknowledgement_status, ta.acknowledged_at
            FROM trips t
            LEFT JOIN trip_assignments ta ON t.trip_id = ta.trip_id
            LEFT JOIN drivers d ON ta.driver_id = d.driver_id
            LEFT JOIN users u ON d.user_id = u.user_id
            LEFT JOIN vehicles v ON ta.vehicle_id = v.vehicle_id
            LEFT JOIN feedback f ON t.trip_id = f.trip_id AND f.user_id = ?
            WHERE 1=1
        `;
        const params = [req.user.user_id];

        if (date) { query += ` AND t.trip_date = ?`; params.push(date); }
        if (route) { query += ` AND t.route LIKE ?`; params.push(`%${route}%`); }
        if (status) { query += ` AND t.status = ?`; params.push(status); }
        if (req.query.vehicle_id) { query += ` AND ta.vehicle_id = ?`; params.push(req.query.vehicle_id); }

        if (req.user.role_name === 'driver') {
            query += ` AND d.user_id = ?`;
            params.push(req.user.user_id);
        }

        query += ` ORDER BY t.trip_date, t.trip_time`;

        const [trips] = await pool.query(query, params);
        res.json(trips);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch trips' });
    }
};

// --- GET single trip ---
const getTripById = async (req, res) => {
    try {
        const { id } = req.params;
        const [trips] = await pool.query(`
            SELECT t.*, 
                   DATE_FORMAT(t.trip_date, '%Y-%m-%d') as trip_date,
                   d.driver_id, u.full_name as driver_name, d.license_number,
                   v.vehicle_id, v.registration_number, v.model, v.capacity,
                   f.feedback_id, f.rating, f.comment, f.submitted_at as feedback_submitted_at,
                   ta.acknowledgement_status, ta.acknowledged_at
            FROM trips t
            LEFT JOIN trip_assignments ta ON t.trip_id = ta.trip_id
            LEFT JOIN drivers d ON ta.driver_id = d.driver_id
            LEFT JOIN users u ON d.user_id = u.user_id
            LEFT JOIN vehicles v ON ta.vehicle_id = v.vehicle_id
            LEFT JOIN feedback f ON t.trip_id = f.trip_id AND f.user_id = ?
            WHERE t.trip_id = ?
        `, [req.user.user_id, id]);

        if (trips.length === 0) return res.status(404).json({ error: 'Trip not found' });
        res.json(trips[0]);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch trip' });
    }
};

// --- CREATE trip + immediate email notifications ---
const createTrip = async (req, res) => {
    try {
        const {
            trip_date, trip_time, route, purpose, category,
            expected_passenger_count, driver_id, vehicle_id
        } = req.body;

        // Check driver availability
        const [driverConflicts] = await pool.query(`
            SELECT * FROM trip_assignments ta
            JOIN trips t ON ta.trip_id = t.trip_id
            WHERE ta.driver_id = ? 
            AND t.trip_date = ?
            AND ABS(TIME_TO_SEC(TIMEDIFF(t.trip_time, ?))) < 3600
            AND t.status != 'cancelled'
        `, [driver_id, trip_date, trip_time]);

        if (driverConflicts.length > 0) {
            return res.status(409).json({ error: 'Driver is already assigned to another trip at this time' });
        }

        // Check vehicle availability
        const [vehicleConflicts] = await pool.query(`
            SELECT * FROM trip_assignments ta
            JOIN trips t ON ta.trip_id = t.trip_id
            WHERE ta.vehicle_id = ? 
            AND t.trip_date = ?
            AND ABS(TIME_TO_SEC(TIMEDIFF(t.trip_time, ?))) < 3600
            AND t.status != 'cancelled'
        `, [vehicle_id, trip_date, trip_time]);

        if (vehicleConflicts.length > 0) {
            return res.status(409).json({ error: 'Vehicle is already assigned to another trip at this time' });
        }

        // Check vehicle capacity
        const [vehicle] = await pool.query('SELECT capacity FROM vehicles WHERE vehicle_id = ?', [vehicle_id]);
        if (vehicle.length === 0) return res.status(404).json({ error: 'Vehicle not found' });
        if (vehicle[0].capacity < expected_passenger_count) {
            return res.status(400).json({ error: 'Vehicle capacity insufficient' });
        }

        // Check driver hours
        const [hours] = await pool.query(`
            SELECT COALESCE(SUM(TIMESTAMPDIFF(HOUR, t.trip_time, ADDTIME(t.trip_time, '02:00:00'))), 0) as weekly_hours
            FROM trip_assignments ta
            JOIN trips t ON ta.trip_id = t.trip_id
            WHERE ta.driver_id = ? 
            AND t.trip_date >= DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)
            AND t.status != 'cancelled'
        `, [driver_id]);

        if (hours[0].weekly_hours + 2 > 48) {
            return res.status(409).json({ error: 'Driver would exceed weekly hour limit (48 hours)' });
        }

        // Create trip
        const [result] = await pool.query(`
            INSERT INTO trips (trip_date, trip_time, route, purpose, category, expected_passenger_count, created_by, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled')
        `, [trip_date, trip_time, route, purpose, category, expected_passenger_count, req.user.user_id]);

        const trip_id = result.insertId;

        // Create assignment
        await pool.query(`
            INSERT INTO trip_assignments (trip_id, driver_id, vehicle_id, acknowledgement_status)
            VALUES (?, ?, ?, 'pending')
        `, [trip_id, driver_id, vehicle_id]);

        // Fetch driver details (simple direct query — no complex joins)
        const [driverRows] = await pool.query(`
            SELECT u.user_id, u.full_name, u.email
            FROM drivers d
            JOIN users u ON d.user_id = u.user_id
            WHERE d.driver_id = ?
        `, [driver_id]);

        const [vehicleData] = await pool.query(
            'SELECT registration_number FROM vehicles WHERE vehicle_id = ?', [vehicle_id]
        );

        const driverInfo = driverRows[0] || {};
        const vehicleReg = (vehicleData[0] && vehicleData[0].registration_number) || String(vehicle_id);

        // Build trip details object for notifications
        const tripDetails = {
            date: trip_date,
            time: trip_time,
            route,
            purpose,
            vehicle: vehicleReg,
            passengers: expected_passenger_count,
            driver: driverInfo.full_name || 'Assigned Driver',
            status: 'scheduled'
        };

        // In-app notification to driver
        if (driverInfo.user_id) {
            const inAppMsg = `You have been assigned to a new trip on ${trip_date} at ${trip_time}. Route: ${route}. Vehicle: ${vehicleReg}. Please accept or decline.`;
            await createNotification(driverInfo.user_id, 'New Trip Assignment', inAppMsg, 'trip_assignment');
        }

        // Audit log
        await pool.query(`
            INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_value, ip_address)
            VALUES (?, 'CREATE_TRIP', 'trip', ?, ?, ?)
        `, [req.user.user_id, trip_id, JSON.stringify(req.body), req.ip]);

        // ✅ Respond immediately — emails fire in background
        res.status(201).json({ message: 'Trip created successfully', trip_id });

        // 🔔 Fire emails to driver AND all staff (non-blocking)
        fireAssignmentNotifications(trip_id, tripDetails, {
            email: driverInfo.email,
            name: driverInfo.full_name || 'Driver'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to create trip' });
    }
};

// --- CREATE recurring trip ---
const createRecurringTrip = async (req, res) => {
    try {
        const {
            trip_time, route, purpose, category, expected_passenger_count, driver_id, vehicle_id,
            recurrence_pattern, recurrence_interval, days_of_week, day_of_month,
            start_date, end_date, max_occurrences
        } = req.body;

        const [result] = await pool.query(`
            INSERT INTO recurring_trip_rules 
            (route, trip_time, purpose, category, expected_passenger_count, driver_id, vehicle_id,
            recurrence_pattern, recurrence_interval, days_of_week, day_of_month,
            start_date, end_date, max_occurrences, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            route, trip_time, purpose, category, expected_passenger_count || 0, driver_id, vehicle_id,
            recurrence_pattern, recurrence_interval || 1, days_of_week || null, day_of_month || null,
            start_date, end_date || null, max_occurrences || null, req.user.user_id
        ]);

        generateRecurringTrips().catch(err => console.error('Background generation failed', err));

        res.status(201).json({ message: 'Recurring trip rule created successfully', rule_id: result.insertId });
    } catch (error) {
        console.error('Failed to create recurring trip:', error);
        res.status(500).json({ error: 'Failed to create recurring trip' });
    }
};

// --- UPDATE trip + email staff ---
const updateTrip = async (req, res) => {
    try {
        const { id } = req.params;
        const { trip_date, trip_time, route, purpose, category, expected_passenger_count, driver_id, vehicle_id } = req.body;

        await pool.query(`
            UPDATE trips 
            SET trip_date = ?, trip_time = ?, route = ?, purpose = ?, category = ?, expected_passenger_count = ?
            WHERE trip_id = ?
        `, [trip_date, trip_time, route, purpose, category, expected_passenger_count, id]);

        const [existingAssignment] = await pool.query(
            'SELECT assignment_id FROM trip_assignments WHERE trip_id = ?',
            [id]
        );
        if (existingAssignment.length > 0) {
            await pool.query(`
                UPDATE trip_assignments 
                SET driver_id = ?, vehicle_id = ?
                WHERE trip_id = ?
            `, [driver_id, vehicle_id, id]);
        } else {
            await pool.query(`
                INSERT INTO trip_assignments (trip_id, driver_id, vehicle_id, acknowledgement_status)
                VALUES (?, ?, ?, 'pending')
            `, [id, driver_id, vehicle_id]);
        }

        // Fetch the updated trip and broadcast via SSE so all clients refresh immediately
        const [updatedTrips] = await pool.query(`
            SELECT t.*,
                   d.driver_id, u.full_name as driver_name,
                   v.vehicle_id, v.registration_number, v.model, v.capacity,
                   ta.acknowledgement_status, ta.acknowledged_at
            FROM trips t
            LEFT JOIN trip_assignments ta ON t.trip_id = ta.trip_id
            LEFT JOIN drivers d ON ta.driver_id = d.driver_id
            LEFT JOIN users u ON d.user_id = u.user_id
            LEFT JOIN vehicles v ON ta.vehicle_id = v.vehicle_id
            WHERE t.trip_id = ?
        `, [id]);

        if (updatedTrips.length > 0) {
            sseClients.forEach(client => {
                client.write(`data: ${JSON.stringify({ type: 'trip_update', trip: updatedTrips[0] })}\n\n`);
            });
        }

        res.json({ message: 'Trip updated successfully' });

        // 🔔 Notify driver + staff of update (background)
        try {
            const [driverRows] = await pool.query(`
                SELECT u.full_name, u.email
                FROM drivers d
                JOIN users u ON d.user_id = u.user_id
                WHERE d.driver_id = ?
            `, [driver_id]);

            const [vehicleData] = await pool.query(
                'SELECT registration_number FROM vehicles WHERE vehicle_id = ?', [vehicle_id]
            );

            const driverInfo = driverRows[0] || {};
            const tripDetails = {
                date: trip_date,
                time: trip_time,
                route,
                purpose,
                vehicle: (vehicleData[0] && vehicleData[0].registration_number) || String(vehicle_id),
                driver: driverInfo.full_name || 'Assigned Driver',
                status: 'updated'
            };

            fireAssignmentNotifications(id, tripDetails, {
                email: driverInfo.email,
                name: driverInfo.full_name || 'Driver'
            });
        } catch (notifyErr) {
            console.error('Update notification error:', notifyErr.message);
        }

    } catch (error) {
        res.status(500).json({ error: 'Failed to update trip' });
    }
};

// --- UPDATE trip status ---
const updateTripStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        await pool.query('UPDATE trips SET status = ? WHERE trip_id = ?', [status, id]);

        await pool.query(`
            INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_value, ip_address)
            VALUES (?, 'UPDATE_TRIP_STATUS', 'trip', ?, ?, ?)
        `, [req.user.user_id, id, JSON.stringify({ status }), req.ip]);

        res.json({ message: 'Trip status updated successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update trip status' });
    }
};

// --- CANCEL trip + email notifications ---
const cancelTrip = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        if (!reason || reason.trim().length < 10) {
            return res.status(400).json({ error: 'A cancellation reason of at least 10 characters is required.' });
        }

        // Fetch trip + driver details before cancelling
        const [tripRows] = await pool.query(`
            SELECT t.trip_date, t.trip_time, t.route, t.purpose,
                   u.full_name as driver_name, u.email as driver_email,
                   v.registration_number as vehicle
            FROM trips t
            LEFT JOIN trip_assignments ta ON t.trip_id = ta.trip_id
            LEFT JOIN drivers d ON ta.driver_id = d.driver_id
            LEFT JOIN users u ON d.user_id = u.user_id
            LEFT JOIN vehicles v ON ta.vehicle_id = v.vehicle_id
            WHERE t.trip_id = ?
        `, [id]);

        await pool.query('UPDATE trips SET status = ? WHERE trip_id = ?', ['cancelled', id]);

        await pool.query(`
            INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_value, ip_address)
            VALUES (?, 'CANCEL_TRIP', 'trip', ?, ?, ?)
        `, [req.user.user_id, id, JSON.stringify({ reason: reason.trim() }), req.ip]);

        res.json({ message: 'Trip cancelled successfully' });

        // 🔔 Email driver + all staff (background)
        if (tripRows.length > 0) {
            const t = tripRows[0];
            fireCancellationNotifications({
                date: t.trip_date,
                time: t.trip_time,
                route: t.route,
                purpose: t.purpose,
                vehicle: t.vehicle,
                driverName: t.driver_name,
                driverEmail: t.driver_email,
                status: 'cancelled'
            }, reason.trim());
        }

    } catch (error) {
        res.status(500).json({ error: 'Failed to cancel trip' });
    }
};

// --- ACKNOWLEDGE assignment ---
const acknowledgeAssignment = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!['accepted', 'declined'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        const [assignment] = await pool.query(`
            SELECT ta.driver_id, d.user_id, t.created_by 
            FROM trip_assignments ta
            JOIN drivers d ON ta.driver_id = d.driver_id
            JOIN trips t ON ta.trip_id = t.trip_id
            WHERE ta.trip_id = ?
        `, [id]);

        if (assignment.length === 0) {
            return res.status(404).json({ error: 'Trip assignment not found' });
        }

        if (assignment[0].user_id !== req.user.user_id && req.user.role_name !== 'transport_manager') {
            return res.status(403).json({ error: 'Not authorized to acknowledge this assignment' });
        }

        await pool.query(`
            UPDATE trip_assignments 
            SET acknowledgement_status = ?, acknowledged_at = CURRENT_TIMESTAMP
            WHERE trip_id = ?
        `, [status, id]);

        await pool.query(`
            INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_value, ip_address)
            VALUES (?, 'ACKNOWLEDGE_ASSIGNMENT', 'trip_assignment', ?, ?, ?)
        `, [req.user.user_id, id, JSON.stringify({ status }), req.ip]);

        if (status === 'declined') {
            const message = `Driver ${req.user.full_name} has declined the assignment for Trip ID ${id}.`;
            await createNotification(assignment[0].created_by, 'Trip Assignment Declined', message, 'schedule_change');
        }

        res.json({ message: `Assignment ${status} successfully` });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to acknowledge assignment' });
    }
};

// --- UPDATE Trip Location ---
const updateTripLocation = async (req, res) => {
    try {
        const { id } = req.params;
        const { checkpoint } = req.body;

        const allowedCheckpoints = [
            'Main Gate', 
            'College Buildings', 
            'Staff Quarters', 
            'Fuel Station', 
            'Maintenance Garage', 
            'Off-Campus'
        ];

        if (!allowedCheckpoints.includes(checkpoint)) {
            return res.status(400).json({ error: 'Invalid checkpoint selected' });
        }

        // Verify trip belongs to driver (or user is admin/manager)
        const [trip] = await pool.query(`
            SELECT t.trip_id, ta.driver_id, d.user_id 
            FROM trips t
            LEFT JOIN trip_assignments ta ON t.trip_id = ta.trip_id
            LEFT JOIN drivers d ON ta.driver_id = d.driver_id
            WHERE t.trip_id = ?
        `, [id]);

        if (trip.length === 0) return res.status(404).json({ error: 'Trip not found' });
        
        if (trip[0].user_id !== req.user.user_id && req.user.role_name !== 'transport_manager') {
            return res.status(403).json({ error: 'Not authorized to update this trip location' });
        }

        // Insert into history
        await pool.query(`
            INSERT INTO location_history (trip_id, checkpoint, recorded_by)
            VALUES (?, ?, ?)
        `, [id, checkpoint, req.user.user_id]);

        // Update current_location on trip
        await pool.query(`
            UPDATE trips SET current_location = ? WHERE trip_id = ?
        `, [checkpoint, id]);

        // Broadcast real-time update
        sseClients.forEach(client => {
            client.write(`data: ${JSON.stringify({ type: 'location_update', trip_id: parseInt(id), current_location: checkpoint })}\n\n`);
        });

        res.json({ message: 'Location updated successfully', current_location: checkpoint });
    } catch (error) {
        console.error('Update location error:', error);
        res.status(500).json({ error: 'Failed to update location' });
    }
};

// --- GET Trip Location History ---
const getTripLocations = async (req, res) => {
    try {
        const { id } = req.params;
        const [history] = await pool.query(`
            SELECT lh.*, u.full_name as recorded_by_name 
            FROM location_history lh
            JOIN users u ON lh.recorded_by = u.user_id
            WHERE lh.trip_id = ?
            ORDER BY lh.recorded_at DESC
        `, [id]);
        
        res.json(history);
    } catch (error) {
        console.error('Fetch location history error:', error);
        res.status(500).json({ error: 'Failed to fetch location history' });
    }
};

module.exports = {
    getAllTrips,
    getTripById,
    createTrip,
    createRecurringTrip,
    updateTrip,
    updateTripStatus,
    cancelTrip,
    acknowledgeAssignment,
    updateTripLocation,
    getTripLocations,
    liveUpdates
};