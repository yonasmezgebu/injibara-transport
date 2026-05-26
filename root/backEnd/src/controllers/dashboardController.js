const pool = require('../config/database');

const getDashboardStats = async (req, res) => {
    try {
        // 1. Summary Cards
        const [[{ total_users }]] = await pool.query('SELECT COUNT(*) as total_users FROM users WHERE is_active = 1');
        const [[{ total_vehicles }]] = await pool.query('SELECT COUNT(*) as total_vehicles FROM vehicles WHERE status = "active"');
        const [[{ total_trips }]] = await pool.query('SELECT COUNT(*) as total_trips FROM trips');
        
        // 2. User Roles Distribution (for Pie Chart)
        const [rolesDistribution] = await pool.query(`
            SELECT r.role_name as name, COUNT(u.user_id) as value
            FROM roles r
            LEFT JOIN users u ON r.role_id = u.role_id AND u.is_active = 1
            GROUP BY r.role_id, r.role_name
            HAVING value > 0
        `);

        // Format role names for better display
        const formattedRoles = rolesDistribution.map(role => ({
            name: role.name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
            value: role.value
        }));

        // 3. Trips Over Last 7 Days (for Bar Chart)
        const [tripsData] = await pool.query(`
            SELECT DATE_FORMAT(trip_date, '%m/%d') as name, COUNT(*) as trips
            FROM trips
            WHERE trip_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
            GROUP BY trip_date
            ORDER BY trip_date ASC
        `);

        res.json({
            summary: {
                total_users,
                total_vehicles,
                total_trips
            },
            rolesDistribution: formattedRoles,
            tripsData
        });
    } catch (error) {
        console.error('Dashboard Stats Error:', error);
        res.status(500).json({ error: 'Failed to fetch dashboard stats' });
    }
};

module.exports = {
    getDashboardStats
};
