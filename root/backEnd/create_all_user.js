const bcrypt = require('bcrypt');
const mysql = require('mysql2');

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'root',
    database: 'transport-system'
}).promise();

async function createAllUsers() {
    const password = 'Admin@123';
    const hash = await bcrypt.hash(password, 10);
    
    const users = [
        { email: 'admin@transport.com', name: 'System Administrator', phone: '0912345678', role: 'university_admin' },
        { email: 'transport@transport.com', name: 'Biruk Tesfaye', phone: '0912345679', role: 'transport_manager' },
        { email: 'fleet@transport.com', name: 'Meron Alemu', phone: '0912345680', role: 'fleet_officer' },
        { email: 'staff@transport.com', name: 'Abebe Kebede', phone: '0912345681', role: 'staff' },
        { email: 'head@transport.com', name: 'Selam Girmay', phone: '0912345682', role: 'department_head' },
        { email: 'gate@transport.com', name: 'Girmay Haile', phone: '0912345683', role: 'gate_guard' },
        { email: 'yonasmezgebu77@gmail.com', name: 'yonas mezgebu', phone: '0901407032', role: 'student' },
         { email: 'yonasmezgebu12@gmail.com', name: 'yonas mezgebu', phone: '0901407032', role: 'driver' }
    ];
    
    for (const user of users) {
        const [existing] = await pool.execute("SELECT user_id FROM users WHERE email = ?", [user.email]);
        
        let user_id;
        
        if (existing.length > 0) {
            user_id = existing[0].user_id;
            await pool.execute(`
                UPDATE users 
                SET password_hash = ?, full_name = ?, phone = ?, role_id = (SELECT role_id FROM roles WHERE role_name = ?), is_active = 1
                WHERE email = ?
            `, [hash, user.name, user.phone, user.role, user.email]);
            console.log(`✅ Updated: ${user.email}`);
        } else {
            const [result] = await pool.execute(`
                INSERT INTO users (email, password_hash, full_name, phone, role_id, is_active) 
                VALUES (?, ?, ?, ?, (SELECT role_id FROM roles WHERE role_name = ?), 1)
            `, [user.email, hash, user.name, user.phone, user.role]);
            user_id = result.insertId;
            console.log(`✅ Created: ${user.email}`);
        }
        
        if (user.role === 'driver') {
            const [driverExists] = await pool.execute('SELECT driver_id FROM drivers WHERE user_id = ?', [user_id]);
            if (driverExists.length === 0) {
                await pool.execute(`
                    INSERT INTO drivers (user_id, license_number, license_expiry, hire_date)
                    VALUES (?, ?, DATE_ADD(CURDATE(), INTERVAL 1 YEAR), CURDATE())
                `, [user_id, `PENDING-${user_id}`]);
            }
        }
    }
    
    console.log('\n🎉 All users created successfully!');
    console.log('Password for all users: Admin@123');
    
    process.exit(0);
}

createAllUsers().catch(console.error);