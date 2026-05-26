const pool = require('../config/database');

const recordFuelPurchase = async (req, res) => {
    try {
        const { vehicle_id, log_date, liters, cost_etb, mileage } = req.body;
        
        // Fetch the previous mileage reading for this vehicle
        const [lastLog] = await pool.query(`
            SELECT mileage FROM fuel_logs 
            WHERE vehicle_id = ? 
            ORDER BY log_date DESC, created_at DESC LIMIT 1
        `, [vehicle_id]);
        
        if (lastLog.length > 0 && mileage <= lastLog[0].mileage) {
            return res.status(400).json({ error: 'Mileage must be greater than previous reading' });
        }
        
        // Calculate fuel efficiency: (current_mileage - previous_mileage) / liters_filled
        let efficiency_kml = null;
        if (lastLog.length > 0 && liters > 0) {
            const distanceTravelled = mileage - lastLog[0].mileage;
            efficiency_kml = Math.round((distanceTravelled / parseFloat(liters)) * 100) / 100;
        }
        
        const [result] = await pool.query(`
            INSERT INTO fuel_logs (vehicle_id, log_date, liters, cost_etb, mileage, efficiency_kml, created_by, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
        `, [vehicle_id, log_date, liters, cost_etb, mileage, efficiency_kml, req.user.user_id]);
        
        // Update vehicle mileage
        await pool.query('UPDATE vehicles SET current_mileage = ? WHERE vehicle_id = ?', [mileage, vehicle_id]);
        
        res.status(201).json({ 
            message: 'Fuel purchase recorded', 
            fuel_log_id: result.insertId,
            efficiency_kml
        });
    } catch (error) {
        console.error('Fuel record error:', error);
        res.status(500).json({ error: 'Failed to record fuel purchase' });
    }
};

const getFuelLogs = async (req, res) => {
    try {
        const { vehicle_id } = req.params;
        const [logs] = await pool.query(`
            SELECT f.fuel_log_id, f.log_date, f.liters, f.cost_etb, f.mileage, 
                   f.efficiency_kml, f.created_at, f.status, f.created_by, f.approved_by,
                   v.registration_number,
                   u1.full_name as creator_name,
                   u2.full_name as approver_name
            FROM fuel_logs f
            JOIN vehicles v ON f.vehicle_id = v.vehicle_id
            LEFT JOIN users u1 ON f.created_by = u1.user_id
            LEFT JOIN users u2 ON f.approved_by = u2.user_id
            WHERE f.vehicle_id = ?
            ORDER BY f.log_date DESC
        `, [vehicle_id]);
        
        res.json(logs);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch fuel logs' });
    }
};

const getFuelReport = async (req, res) => {
    try {
        const { start_date, end_date } = req.query;
        
        const [report] = await pool.query(`
            SELECT v.registration_number, 
                   SUM(f.liters) as total_liters,
                   SUM(f.cost_etb) as total_cost,
                   COUNT(*) as refill_count,
                   ROUND(SUM(f.cost_etb) / SUM(f.liters), 2) as avg_cost_per_liter
            FROM fuel_logs f
            JOIN vehicles v ON f.vehicle_id = v.vehicle_id
            WHERE f.log_date BETWEEN ? AND ?
            GROUP BY v.vehicle_id
        `, [start_date, end_date]);
        
        const [summary] = await pool.query(`
            SELECT 
                SUM(liters) as total_liters,
                SUM(cost_etb) as total_cost,
                COUNT(*) as total_refills
            FROM fuel_logs
            WHERE log_date BETWEEN ? AND ?
        `, [start_date, end_date]);
        
        res.json({ report, summary: summary[0] });
    } catch (error) {
        res.status(500).json({ error: 'Failed to generate fuel report' });
    }
};

const getFuelEfficiency = async (req, res) => {
    try {
        const { vehicle_id } = req.params;
        
        const [efficiency] = await pool.query(`
            SELECT 
                f1.log_date,
                f1.mileage as start_mileage,
                f2.mileage as end_mileage,
                f2.liters,
                ROUND((f2.mileage - f1.mileage) / f2.liters, 2) as km_per_liter
            FROM fuel_logs f1
            JOIN fuel_logs f2 ON f1.vehicle_id = f2.vehicle_id 
                AND f2.log_date > f1.log_date
            WHERE f1.vehicle_id = ?
            ORDER BY f2.log_date DESC
            LIMIT 5
        `, [vehicle_id]);
        
        res.json(efficiency);
    } catch (error) {
        res.status(500).json({ error: 'Failed to calculate fuel efficiency' });
    }
};

const approveFuelRecord = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body; // 'approved' or 'rejected'
        
        const newStatus = status === 'rejected' ? 'rejected' : 'approved';
        
        // Fetch the record to check who created it
        const [logs] = await pool.query('SELECT * FROM fuel_logs WHERE fuel_log_id = ?', [id]);
        
        if (logs.length === 0) {
            return res.status(404).json({ error: 'Fuel record not found' });
        }
        
        const record = logs[0];
        
        // Authorization check: User cannot approve their own record
        if (record.created_by === req.user.user_id) {
            return res.status(403).json({ 
                error: `Authorization Denied: You cannot ${newStatus} a fuel record that you created. Please ask the Transport Manager or another Fleet Officer.` 
            });
        }
        
        // Update the record
        await pool.query(`
            UPDATE fuel_logs 
            SET status = ?, approved_by = ? 
            WHERE fuel_log_id = ?
        `, [newStatus, req.user.user_id, id]);
        
        res.json({ message: `Fuel record ${newStatus} successfully` });
    } catch (error) {
        console.error('Approve fuel record error:', error);
        res.status(500).json({ error: 'Failed to update fuel record status' });
    }
};

module.exports = { recordFuelPurchase, getFuelLogs, getFuelReport, getFuelEfficiency, approveFuelRecord };