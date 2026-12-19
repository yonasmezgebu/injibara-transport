const pool = require('../config/database');

const recordMaintenance = async (req, res) => {
    try {
        const { vehicle_id, type, maintenance_date, cost_etb, mileage, description, next_due_date, next_due_mileage } = req.body;
        
        const [result] = await pool.query(`
            INSERT INTO maintenance_records (vehicle_id, type, maintenance_date, cost_etb, mileage, description, next_due_date, next_due_mileage, created_by, approval_status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
        `, [vehicle_id, type, maintenance_date, cost_etb, mileage, description, next_due_date, next_due_mileage, req.user.user_id]);
        
        // Update vehicle status if needed
        if (type === 'Major Repair' || type === 'Engine Repair') {
            await pool.query('UPDATE vehicles SET status = ? WHERE vehicle_id = ?', ['maintenance', vehicle_id]);
        }
        
        res.status(201).json({ message: 'Maintenance recorded', maintenance_id: result.insertId });
    } catch (error) {
        res.status(500).json({ error: 'Failed to record maintenance' });
    }
};

const getUpcomingMaintenance = async (req, res) => {
    try {
        const [maintenance] = await pool.query(`
            SELECT m.*, DATE_FORMAT(m.maintenance_date, '%Y-%m-%d') as maintenance_date,
                   DATE_FORMAT(m.next_due_date, '%Y-%m-%d') as next_due_date,
                   v.registration_number, v.model, v.current_mileage,
                   u1.full_name as creator_name,
                   u2.full_name as approver_name
            FROM maintenance_records m
            JOIN vehicles v ON m.vehicle_id = v.vehicle_id
            LEFT JOIN users u1 ON m.created_by = u1.user_id
            LEFT JOIN users u2 ON m.approved_by = u2.user_id
            WHERE (m.next_due_date <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)
            OR m.next_due_mileage <= v.current_mileage + 1000)
            AND v.status = 'active'
            ORDER BY m.next_due_date
        `);
        
        res.json(maintenance);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch upcoming maintenance' });
    }
};

const getMaintenanceHistory = async (req, res) => {
    try {
        const { vehicle_id } = req.params;
        const [history] = await pool.query(`
            SELECT m.*, v.registration_number
            FROM maintenance_records m
            JOIN vehicles v ON m.vehicle_id = v.vehicle_id
            WHERE m.vehicle_id = ?
            ORDER BY m.maintenance_date DESC
        `, [vehicle_id]);
        
        res.json(history);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch maintenance history' });
    }
};

const getMaintenanceReport = async (req, res) => {
    try {
        const { start_date, end_date } = req.query;
        
        const [report] = await pool.query(`
            SELECT v.registration_number,
                   COUNT(*) as maintenance_count,
                   SUM(m.cost_etb) as total_cost,
                   MAX(m.type) as most_common_type
            FROM maintenance_records m
            JOIN vehicles v ON m.vehicle_id = v.vehicle_id
            WHERE m.maintenance_date BETWEEN ? AND ?
            GROUP BY v.vehicle_id, v.registration_number
        `, [start_date, end_date]);
        
        const [summary] = await pool.query(`
            SELECT 
                COUNT(*) as total_maintenance,
                SUM(cost_etb) as total_cost,
                type,
                COUNT(*) as type_count
            FROM maintenance_records
            WHERE maintenance_date BETWEEN ? AND ?
            GROUP BY type
            ORDER BY type_count DESC
            LIMIT 1
        `, [start_date, end_date]);
        
        res.json({ report, summary: summary[0] || { total_maintenance: 0, total_cost: 0 } });
    } catch (error) {
        res.status(500).json({ error: 'Failed to generate maintenance report' });
    }
};

const completeMaintenance = async (req, res) => {
    try {
        const { id } = req.params;
        const [records] = await pool.query('SELECT maintenance_id, vehicle_id FROM maintenance_records WHERE maintenance_id = ?', [id]);
        if (records.length === 0) {
            return res.status(404).json({ error: 'Maintenance record not found' });
        }
        
        await pool.query('UPDATE vehicles SET status = ? WHERE vehicle_id = ?', ['active', records[0].vehicle_id]);
        await pool.query(`
            INSERT INTO audit_logs (user_id, action, entity_type, entity_id, ip_address)
            VALUES (?, 'COMPLETE_MAINTENANCE', 'maintenance_record', ?, ?)
        `, [req.user.user_id, id, req.ip]);
        
        res.json({ message: 'Maintenance completed' });
    } catch (error) {
        console.error('completeMaintenance error:', error);
        res.status(500).json({ error: 'Failed to complete maintenance' });
    }
};

const approveMaintenanceRecord = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body; // 'approved' or 'rejected'
        
        const newStatus = status === 'rejected' ? 'rejected' : 'approved';
        
        // Fetch the record to check who created it
        const [records] = await pool.query('SELECT * FROM maintenance_records WHERE maintenance_id = ?', [id]);
        
        if (records.length === 0) {
            return res.status(404).json({ error: 'Maintenance record not found' });
        }
        
        const record = records[0];
        
        // Authorization check: User cannot approve their own record
        if (record.created_by === req.user.user_id) {
            return res.status(403).json({ 
                error: `Authorization Denied: You cannot ${newStatus} a maintenance record that you created. Please ask the Transport Manager or another Fleet Officer.` 
            });
        }
        
        // Update the record
        await pool.query(`
            UPDATE maintenance_records 
            SET approval_status = ?, approved_by = ? 
            WHERE maintenance_id = ?
        `, [newStatus, req.user.user_id, id]);
        
        res.json({ message: `Maintenance record ${newStatus} successfully` });
    } catch (error) {
        console.error('Approve maintenance record error:', error);
        res.status(500).json({ error: 'Failed to update maintenance record status' });
    }
};

module.exports = { recordMaintenance, getUpcomingMaintenance, getMaintenanceHistory, getMaintenanceReport, completeMaintenance, approveMaintenanceRecord };