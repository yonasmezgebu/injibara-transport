const pool = require('./backEnd/src/config/database');

async function test() {
    try {
        const [[{ total_users }]] = await pool.query('SELECT COUNT(*) as total_users FROM users WHERE is_active = 1');
        const [[{ total_vehicles }]] = await pool.query('SELECT COUNT(*) as total_vehicles FROM vehicles WHERE status = "active"');
        const [[{ total_trips }]] = await pool.query('SELECT COUNT(*) as total_trips FROM trips');
        
        const [rolesDistribution] = await pool.query(`
            SELECT r.role_name as name, COUNT(u.user_id) as value
            FROM roles r
            LEFT JOIN users u ON r.role_id = u.role_id AND u.is_active = 1
            GROUP BY r.role_id, r.role_name
            HAVING value > 0
        `);

        const formattedRoles = rolesDistribution.map(role => ({
            name: role.name.replace(/_/g, ' ').replace(/\b\\w/g, c => c.toUpperCase()),
            value: role.value
        }));

        const [tripsData] = await pool.query(`
            SELECT DATE_FORMAT(trip_date, '%m/%d') as name, COUNT(*) as trips
            FROM trips
            WHERE trip_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
            GROUP BY trip_date
            ORDER BY trip_date ASC
        `);

        console.log("Success:", {
            summary: { total_users, total_vehicles, total_trips },
            rolesDistribution: formattedRoles,
            tripsData
        });
    } catch (e) {
        console.error("SQL Error:", e);
    } finally {
        process.exit();
    }
}
test();
