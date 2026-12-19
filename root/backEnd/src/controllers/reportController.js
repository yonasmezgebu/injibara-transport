const pool = require('../config/database');

const getOperationalReport = async (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        const [trips] = await pool.query(`
            SELECT 
                COUNT(*) as total_trips,
                COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) as completed_trips,
                COALESCE(SUM(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END), 0) as scheduled_trips,
                COALESCE(SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END), 0) as in_progress_trips,
                COALESCE(SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END), 0) as cancelled_trips,
                COALESCE(SUM(CASE WHEN status = 'delayed' THEN 1 ELSE 0 END), 0) as delayed_trips,
                COALESCE(ROUND(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0) * 100, 2), 0) as completion_rate
            FROM trips
            WHERE trip_date BETWEEN ? AND ?
        `, [start_date, end_date]);

        const [routeBreakdown] = await pool.query(`
            SELECT route, COUNT(*) as trip_count
            FROM trips
            WHERE trip_date BETWEEN ? AND ?
            GROUP BY route
            ORDER BY trip_count DESC, route ASC
        `, [start_date, end_date]);

        const [dailyStats] = await pool.query(`
            SELECT 
                DATE_FORMAT(trip_date, '%Y-%m-%d') as trip_date,
                COUNT(*) as trips,
                COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) as completed,
                COALESCE(SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END), 0) as cancelled,
                COALESCE(SUM(CASE WHEN status = 'delayed' THEN 1 ELSE 0 END), 0) as \`delayed\`
            FROM trips
            WHERE trip_date BETWEEN ? AND ?
            GROUP BY trip_date
            ORDER BY trip_date ASC
        `, [start_date, end_date]);

        const raw = trips[0] || {};
        res.json({
            period: { start_date, end_date },
            summary: {
                total_trips: Number(raw.total_trips) || 0,
                completed_trips: Number(raw.completed_trips) || 0,
                scheduled_trips: Number(raw.scheduled_trips) || 0,
                in_progress_trips: Number(raw.in_progress_trips) || 0,
                cancelled_trips: Number(raw.cancelled_trips) || 0,
                delayed_trips: Number(raw.delayed_trips) || 0,
                completion_rate: Number(raw.completion_rate) || 0
            },
            route_breakdown: routeBreakdown.map(r => ({
                route: r.route,
                trip_count: Number(r.trip_count) || 0
            })),
            daily_stats: dailyStats.map(d => ({
                trip_date: d.trip_date,
                trips: Number(d.trips) || 0,
                completed: Number(d.completed) || 0,
                cancelled: Number(d.cancelled) || 0,
                delayed: Number(d.delayed) || 0
            }))
        });
    } catch (error) {
        console.error('getOperationalReport error:', error);
        res.status(500).json({ error: 'Failed to generate operational report' });
    }
};

const getFinancialReport = async (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        const [fuel] = await pool.query(`
            SELECT 
                COALESCE(SUM(cost_etb), 0) as total_fuel_cost, 
                COALESCE(SUM(liters), 0) as total_liters,
                COUNT(*) as refill_count,
                COALESCE(ROUND(SUM(cost_etb) / NULLIF(SUM(liters), 0), 2), 0) as avg_cost_per_liter
            FROM fuel_logs
            WHERE log_date BETWEEN ? AND ?
        `, [start_date, end_date]);

        const [maintenance] = await pool.query(`
            SELECT 
                type,
                COUNT(*) as total_maintenance_activities,
                COALESCE(SUM(cost_etb), 0) as total_maintenance_cost,
                COALESCE(SUM(cost_etb), 0) as cost_by_type
            FROM maintenance_records
            WHERE maintenance_date BETWEEN ? AND ?
            GROUP BY type
            ORDER BY cost_by_type DESC
        `, [start_date, end_date]);

        const [vehicleCosts] = await pool.query(`
            SELECT 
                v.vehicle_id,
                v.registration_number,
                v.model,
                COALESCE(f.total_fuel, 0) as fuel_cost,
                COALESCE(m.total_maintenance, 0) as maintenance_cost,
                COALESCE(f.total_fuel, 0) + COALESCE(m.total_maintenance, 0) as total_cost
            FROM vehicles v
            LEFT JOIN (
                SELECT vehicle_id, SUM(cost_etb) as total_fuel
                FROM fuel_logs
                WHERE log_date BETWEEN ? AND ?
                GROUP BY vehicle_id
            ) f ON v.vehicle_id = f.vehicle_id
            LEFT JOIN (
                SELECT vehicle_id, SUM(cost_etb) as total_maintenance
                FROM maintenance_records
                WHERE maintenance_date BETWEEN ? AND ?
                GROUP BY vehicle_id
            ) m ON v.vehicle_id = m.vehicle_id
            ORDER BY total_cost DESC, v.registration_number ASC
        `, [start_date, end_date, start_date, end_date]);

        const formattedMaintenance = maintenance.map(m => ({
            type: m.type,
            total_maintenance_activities: Number(m.total_maintenance_activities) || 0,
            total_maintenance_cost: Number(m.total_maintenance_cost) || 0,
            cost_by_type: Number(m.cost_by_type) || 0
        }));

        const formattedVehicles = vehicleCosts.map(v => ({
            vehicle_id: v.vehicle_id,
            registration_number: v.registration_number,
            model: v.model,
            fuel_cost: Number(v.fuel_cost) || 0,
            maintenance_cost: Number(v.maintenance_cost) || 0,
            total_cost: Number(v.total_cost) || 0
        }));

        const fuelTotal = Number(fuel[0]?.total_fuel_cost) || 0;
        const maintenanceTotal = formattedMaintenance.reduce((sum, m) => sum + m.total_maintenance_cost, 0);

        res.json({
            period: { start_date, end_date },
            fuel: {
                total_fuel_cost: fuelTotal,
                total_liters: Number(fuel[0]?.total_liters) || 0,
                refill_count: Number(fuel[0]?.refill_count) || 0,
                avg_cost_per_liter: Number(fuel[0]?.avg_cost_per_liter) || 0
            },
            maintenance: formattedMaintenance,
            maintenance_total: maintenanceTotal,
            vehicle_costs: formattedVehicles,
            total: Math.round((fuelTotal + maintenanceTotal) * 100) / 100
        });
    } catch (error) {
        console.error('getFinancialReport error:', error);
        res.status(500).json({ error: 'Failed to generate financial report' });
    }
};

const getDriverPerformanceReport = async (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        // Use separate sub-aggregations to avoid Cartesian fan-out between feedback & incidents
        const [drivers] = await pool.query(`
            SELECT 
                d.driver_id,
                u.full_name,
                u.email,
                COALESCE(ts.trips_completed, 0) as trips_completed,
                COALESCE(ts.total_hours, 0) as total_hours,
                COALESCE(fs.avg_rating, 0) as avg_rating,
                COALESCE(fs.review_count, 0) as review_count,
                COALESCE(ins.incident_count, 0) as incident_count
            FROM drivers d
            JOIN users u ON d.user_id = u.user_id
            LEFT JOIN (
                SELECT 
                    ta.driver_id,
                    COUNT(DISTINCT t.trip_id) as trips_completed,
                    COUNT(DISTINCT t.trip_id) * 2 as total_hours
                FROM trip_assignments ta
                JOIN trips t ON ta.trip_id = t.trip_id
                WHERE t.status = 'completed' AND t.trip_date BETWEEN ? AND ?
                GROUP BY ta.driver_id
            ) ts ON d.driver_id = ts.driver_id
            LEFT JOIN (
                SELECT 
                    ta.driver_id,
                    ROUND(AVG(f.rating), 2) as avg_rating,
                    COUNT(f.feedback_id) as review_count
                FROM trip_assignments ta
                JOIN trips t ON ta.trip_id = t.trip_id
                JOIN feedback f ON t.trip_id = f.trip_id
                WHERE t.status = 'completed' AND t.trip_date BETWEEN ? AND ?
                GROUP BY ta.driver_id
            ) fs ON d.driver_id = fs.driver_id
            LEFT JOIN (
                SELECT 
                    driver_id,
                    COUNT(*) as incident_count
                FROM incident_reports
                WHERE incident_date BETWEEN ? AND ?
                GROUP BY driver_id
            ) ins ON d.driver_id = ins.driver_id
            ORDER BY avg_rating DESC, trips_completed DESC, u.full_name ASC
        `, [start_date, end_date, start_date, end_date, start_date, end_date]);

        res.json(drivers.map(d => ({
            driver_id: d.driver_id,
            full_name: d.full_name,
            email: d.email,
            trips_completed: Number(d.trips_completed) || 0,
            total_hours: Number(d.total_hours) || 0,
            avg_rating: Number(d.avg_rating) || 0,
            review_count: Number(d.review_count) || 0,
            incident_count: Number(d.incident_count) || 0
        })));
    } catch (error) {
        console.error('getDriverPerformanceReport error:', error);
        res.status(500).json({ error: 'Failed to generate driver performance report' });
    }
};

const getVehicleUtilizationReport = async (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        const [utilization] = await pool.query(`
            SELECT 
                v.vehicle_id,
                v.registration_number,
                v.model,
                v.capacity,
                v.status,
                COUNT(t.trip_id) as total_trips,
                COALESCE(SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END), 0) as completed_trips,
                COALESCE(ROUND(AVG(t.expected_passenger_count / NULLIF(v.capacity, 0) * 100), 2), 0) as avg_occupancy
            FROM vehicles v
            LEFT JOIN trip_assignments ta ON v.vehicle_id = ta.vehicle_id
            LEFT JOIN trips t ON ta.trip_id = t.trip_id AND t.trip_date BETWEEN ? AND ?
            GROUP BY v.vehicle_id, v.registration_number, v.model, v.capacity, v.status
            ORDER BY total_trips DESC, v.registration_number ASC
        `, [start_date, end_date]);

        res.json(utilization.map(u => ({
            vehicle_id: u.vehicle_id,
            registration_number: u.registration_number,
            model: u.model,
            capacity: Number(u.capacity) || 0,
            status: u.status,
            total_trips: Number(u.total_trips) || 0,
            completed_trips: Number(u.completed_trips) || 0,
            avg_occupancy: Number(u.avg_occupancy) || 0
        })));
    } catch (error) {
        console.error('getVehicleUtilizationReport error:', error);
        res.status(500).json({ error: 'Failed to generate vehicle utilization report' });
    }
};

module.exports = { getOperationalReport, getFinancialReport, getDriverPerformanceReport, getVehicleUtilizationReport };
