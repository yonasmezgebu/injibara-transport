const pool = require('../config/database');

const getAuditLogs = async (req, res) => {
    try {
        const [logs] = await pool.query(`
            SELECT a.log_id, a.action, a.entity_type, a.entity_id, a.ip_address, a.created_at,
                   u.full_name as user_name, u.email as user_email
            FROM audit_logs a
            LEFT JOIN users u ON a.user_id = u.user_id
            ORDER BY a.created_at DESC
            LIMIT 100
        `);
        res.json(logs);
    } catch (error) {
        console.error('Audit Logs Error:', error);
        res.status(500).json({ error: 'Failed to fetch audit logs' });
    }
};

module.exports = {
    getAuditLogs
};
