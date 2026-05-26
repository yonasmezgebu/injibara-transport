const pool = require('../src/config/database');

async function seedData() {
    try {
        console.log('Fetching users...');
        const [users] = await pool.query('SELECT user_id, full_name, r.role_name FROM users u JOIN roles r ON u.role_id = r.role_id');
        
        const fleetOfficer = users.find(u => u.role_name === 'fleet_officer');
        const manager = users.find(u => u.role_name === 'transport_manager');

        if (!fleetOfficer || !manager) {
            console.log('Could not find fleet_officer or transport_manager users.');
            process.exit(1);
        }

        console.log(`Found Fleet Officer: ${fleetOfficer.full_name} (ID: ${fleetOfficer.user_id})`);
        console.log(`Found Manager: ${manager.full_name} (ID: ${manager.user_id})`);

        // Update fuel logs
        console.log('Updating fuel logs...');
        await pool.query(`
            UPDATE fuel_logs 
            SET created_by = ?, approved_by = ?, status = 'approved' 
            WHERE status = 'pending' OR status IS NULL LIMIT 2
        `, [fleetOfficer.user_id, manager.user_id]);

        await pool.query(`
            UPDATE fuel_logs 
            SET created_by = ?, status = 'pending' 
            WHERE created_by IS NULL
        `, [fleetOfficer.user_id]);

        // Update maintenance records
        console.log('Updating maintenance records...');
        await pool.query(`
            UPDATE maintenance_records 
            SET created_by = ?, approved_by = ?, approval_status = 'approved' 
            WHERE approval_status = 'pending' OR approval_status IS NULL LIMIT 2
        `, [fleetOfficer.user_id, manager.user_id]);

        await pool.query(`
            UPDATE maintenance_records 
            SET created_by = ?, approval_status = 'pending' 
            WHERE created_by IS NULL
        `, [fleetOfficer.user_id]);

        console.log('Done!');
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}

seedData();
