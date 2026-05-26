const cron = require('node-cron');
const pool = require('../config/database');
const { createNotification } = require('../controllers/notificationController');

const checkPendingAssignments = async () => {
    try {
        console.log('[Trip Scheduler] Checking for expired pending assignments...');
        const [expiredAssignments] = await pool.query(`
            SELECT ta.trip_id, ta.driver_id, d.user_id as driver_user_id, t.created_by
            FROM trip_assignments ta
            JOIN trips t ON ta.trip_id = t.trip_id
            JOIN drivers d ON ta.driver_id = d.driver_id
            WHERE t.trip_date <= DATE_ADD(CURDATE(), INTERVAL 1 DAY)
            AND ta.acknowledgement_status = 'pending'
            AND ta.assigned_at < DATE_SUB(NOW(), INTERVAL 2 HOUR)
            AND t.status != 'cancelled'
        `);
        
        for (const assignment of expiredAssignments) {
            // Auto decline
            await pool.query(`
                UPDATE trip_assignments 
                SET acknowledgement_status = 'declined', acknowledged_at = CURRENT_TIMESTAMP
                WHERE trip_id = ?
            `, [assignment.trip_id]);
            
            // Notify transport manager
            const message = `System Auto-Decline: Driver did not acknowledge the assignment for Trip ID ${assignment.trip_id} within 2 hours.`;
            await createNotification(assignment.created_by, 'Trip Assignment Auto-Declined', message, 'schedule_change');
        }
        
        if (expiredAssignments.length > 0) {
            console.log(`[Trip Scheduler] Auto-declined ${expiredAssignments.length} expired assignments.`);
        }
    } catch (error) {
        console.error('[Trip Scheduler] Error checking pending assignments:', error);
    }
};

// Run every hour to generate upcoming trips
const initializeTripScheduler = () => {
    cron.schedule('0 * * * *', async () => {
        console.log('[Trip Scheduler] Running background job to generate recurring trips...');
        await generateRecurringTrips();
        await checkPendingAssignments();
    });
    
    // Also run once on startup
    generateRecurringTrips();
    checkPendingAssignments();
};

const generateRecurringTrips = async () => {
    try {
        const [rules] = await pool.query('SELECT * FROM recurring_trip_rules WHERE status = "active"');
        
        for (const rule of rules) {
            let currentDate = new Date(rule.last_generated_date || rule.start_date);
            const endDateLimit = rule.end_date ? new Date(rule.end_date) : null;
            const lookaheadDate = new Date();
            lookaheadDate.setDate(lookaheadDate.getDate() + 30); // Generate 30 days in advance
            
            let generatedCount = rule.generated_count;
            let newlyGenerated = 0;
            
            while (currentDate <= lookaheadDate) {
                // Check end date
                if (endDateLimit && currentDate > endDateLimit) break;
                
                // Check max occurrences
                if (rule.max_occurrences && generatedCount >= rule.max_occurrences) break;
                
                // Is this a valid day according to the pattern?
                let isValidDay = false;
                
                if (rule.recurrence_pattern === 'daily') {
                    isValidDay = true;
                } else if (rule.recurrence_pattern === 'weekly') {
                    const daysOfWeek = rule.days_of_week ? rule.days_of_week.split(',').map(Number) : [];
                    if (daysOfWeek.includes(currentDate.getDay())) {
                        isValidDay = true;
                    }
                } else if (rule.recurrence_pattern === 'monthly') {
                    if (currentDate.getDate() === rule.day_of_month) {
                        isValidDay = true;
                    }
                }
                
                if (isValidDay) {
                    // Check if trip already exists to avoid duplicates
                    const dateStr = currentDate.toISOString().split('T')[0];
                    const [existing] = await pool.query(`
                        SELECT * FROM trips 
                        WHERE route = ? AND trip_time = ? AND trip_date = ? AND created_by = ?
                    `, [rule.route, rule.trip_time, dateStr, rule.created_by]);
                    
                    if (existing.length === 0) {
                        // Create trip
                        const [result] = await pool.query(`
                            INSERT INTO trips (trip_date, trip_time, route, purpose, category, expected_passenger_count, created_by, status)
                            VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled')
                        `, [dateStr, rule.trip_time, rule.route, rule.purpose, rule.category, rule.expected_passenger_count, rule.created_by]);
                        
                        const trip_id = result.insertId;
                        
                        // Create assignment
                        await pool.query(`
                            INSERT INTO trip_assignments (trip_id, driver_id, vehicle_id)
                            VALUES (?, ?, ?)
                        `, [trip_id, rule.driver_id, rule.vehicle_id]);
                        
                        generatedCount++;
                        newlyGenerated++;
                    }
                }
                
                // Advance date
                currentDate.setDate(currentDate.getDate() + 1);
            }
            
            if (newlyGenerated > 0) {
                // Update rule tracking
                await pool.query(`
                    UPDATE recurring_trip_rules 
                    SET generated_count = ?, last_generated_date = ?
                    WHERE rule_id = ?
                `, [generatedCount, lookaheadDate.toISOString().split('T')[0], rule.rule_id]);
                
                console.log(`[Trip Scheduler] Generated ${newlyGenerated} instances for rule ${rule.rule_id}.`);
            }
            
            // Mark completed if max_occurrences or end_date is strictly reached
            if ((rule.max_occurrences && generatedCount >= rule.max_occurrences) || 
                (endDateLimit && lookaheadDate >= endDateLimit)) {
                await pool.query('UPDATE recurring_trip_rules SET status = "completed" WHERE rule_id = ?', [rule.rule_id]);
            }
        }
    } catch (error) {
        console.error('[Trip Scheduler] Error generating recurring trips:', error);
    }
};

module.exports = { initializeTripScheduler, generateRecurringTrips };
