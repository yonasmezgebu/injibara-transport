const pool = require('../config/database');

const getAllVehicles = async (req, res) => {
    try {
        const { status } = req.query;
        let query = 'SELECT * FROM vehicles WHERE 1=1';
        const params = [];
        
        if (status) {
            query += ' AND status = ?';
            params.push(status);
        }
        
        query += ' ORDER BY vehicle_id DESC';
        
        const [vehicles] = await pool.query(query, params);
        res.json(vehicles);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch vehicles' });
    }
};

const getVehicleById = async (req, res) => {
    try {
        const { id } = req.params;
        const [vehicles] = await pool.query('SELECT * FROM vehicles WHERE vehicle_id = ?', [id]);
        
        if (vehicles.length === 0) {
            return res.status(404).json({ error: 'Vehicle not found' });
        }
        
        res.json(vehicles[0]);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch vehicle' });
    }
};

const createVehicle = async (req, res) => {
    try {
        const { registration_number, model, capacity, fuel_type, status, current_mileage, purchase_date } = req.body;
        
        const [result] = await pool.query(`
            INSERT INTO vehicles (registration_number, model, capacity, fuel_type, status, current_mileage, purchase_date)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [registration_number, model, capacity, fuel_type, status || 'active', current_mileage || 0, purchase_date]);
        
        await pool.query(`
            INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_value, ip_address)
            VALUES (?, 'CREATE_VEHICLE', 'vehicle', ?, ?, ?)
        `, [req.user.user_id, result.insertId, JSON.stringify(req.body), req.ip]);
        
        res.status(201).json({ message: 'Vehicle created successfully', vehicle_id: result.insertId });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Registration number already exists' });
        }
        res.status(500).json({ error: 'Failed to create vehicle' });
    }
};

const updateVehicle = async (req, res) => {
    try {
        const { id } = req.params;
        const { registration_number, model, capacity, fuel_type, status, current_mileage } = req.body;
        
        await pool.query(`
            UPDATE vehicles 
            SET registration_number = ?, model = ?, capacity = ?, fuel_type = ?, status = ?, current_mileage = ?
            WHERE vehicle_id = ?
        `, [registration_number, model, capacity, fuel_type, status, current_mileage, id]);
        
        res.json({ message: 'Vehicle updated successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update vehicle' });
    }
};

const deleteVehicle = async (req, res) => {
    try {
        const { id } = req.params;
        await pool.query('UPDATE vehicles SET status = ? WHERE vehicle_id = ?', ['retired', id]);
        res.json({ message: 'Vehicle retired successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to retire vehicle' });
    }
};

const getVehicleMaintenance = async (req, res) => {
    try {
        const { id } = req.params;
        
        const [maintenance] = await pool.query(`
            SELECT * FROM maintenance_records
            WHERE vehicle_id = ?
            ORDER BY maintenance_date DESC
        `, [id]);
        
        res.json(maintenance);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch maintenance records' });
    }
};

const getVehicleFuelLogs = async (req, res) => {
    try {
        const { id } = req.params;
        
        const [fuelLogs] = await pool.query(`
            SELECT * FROM fuel_logs
            WHERE vehicle_id = ?
            ORDER BY log_date DESC
        `, [id]);
        
        res.json(fuelLogs);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch fuel logs' });
    }
};
const uploadVehicleDocument = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No document file provided' });
        }

        const { vehicle_id, document_type, expiry_date } = req.body;
        
        if (!vehicle_id || !document_type || !expiry_date) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const file_path = `/uploads/documents/${req.file.filename}`;
        
        const [result] = await pool.query(`
            INSERT INTO vehicle_documents (vehicle_id, document_type, file_path, original_filename, expiry_date, uploaded_by)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [vehicle_id, document_type, file_path, req.file.originalname, expiry_date, req.user.user_id]);

        await pool.query(`
            INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_value, ip_address)
            VALUES (?, 'UPLOAD_DOCUMENT', 'vehicle_document', ?, ?, ?)
        `, [req.user.user_id, result.insertId, JSON.stringify({ document_type, expiry_date }), req.ip]);

        res.status(201).json({ message: 'Document uploaded successfully', document_id: result.insertId });
    } catch (error) {
        console.error('Document upload error:', error);
        res.status(500).json({ error: 'Failed to upload document' });
    }
};

const getVehicleDocuments = async (req, res) => {
    try {
        const { id } = req.params;
        const [documents] = await pool.query(`
            SELECT d.*, u.full_name as uploaded_by_name 
            FROM vehicle_documents d
            LEFT JOIN users u ON d.uploaded_by = u.user_id
            WHERE d.vehicle_id = ?
            ORDER BY d.created_at DESC
        `, [id]);
        
        res.json(documents);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch vehicle documents' });
    }
};

// Auto-create vehicle_reports table if not exists
const initVehicleReportsTable = async () => {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS vehicle_reports (
            report_id INT PRIMARY KEY AUTO_INCREMENT,
            vehicle_id INT NOT NULL,
            trip_id INT NULL,
            reported_by INT NOT NULL,
            report_type ENUM('pre_trip', 'post_trip', 'issue') NOT NULL,
            issue_type VARCHAR(100) NULL,
            description TEXT NOT NULL,
            urgency ENUM('low', 'medium', 'high') DEFAULT 'medium',
            status ENUM('open', 'reviewed', 'resolved') DEFAULT 'open',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE CASCADE,
            FOREIGN KEY (trip_id) REFERENCES trips(trip_id) ON DELETE SET NULL,
            FOREIGN KEY (reported_by) REFERENCES users(user_id) ON DELETE CASCADE
        )
    `);
};
initVehicleReportsTable().catch((err) => console.error('initVehicleReportsTable error:', err));

const submitVehicleReport = async (req, res) => {
    try {
        const { vehicle_id, trip_id, report_type, issue_type, description, urgency } = req.body;

        if (!vehicle_id || !report_type || !description || !String(description).trim()) {
            return res.status(400).json({ error: 'Vehicle, report type, and description are required' });
        }
        if (!['pre_trip', 'post_trip', 'issue'].includes(report_type)) {
            return res.status(400).json({ error: 'Invalid report type' });
        }
        if (report_type === 'issue' && !issue_type) {
            return res.status(400).json({ error: 'Issue type is required when reporting an issue' });
        }

        const [vehicles] = await pool.query('SELECT vehicle_id FROM vehicles WHERE vehicle_id = ?', [vehicle_id]);
        if (vehicles.length === 0) {
            return res.status(404).json({ error: 'Vehicle not found' });
        }

        const safeUrgency = ['low', 'medium', 'high'].includes(urgency) ? urgency : 'medium';

        const [result] = await pool.query(`
            INSERT INTO vehicle_reports (vehicle_id, trip_id, reported_by, report_type, issue_type, description, urgency)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
            vehicle_id,
            trip_id || null,
            req.user.user_id,
            report_type,
            report_type === 'issue' ? issue_type : null,
            String(description).trim(),
            safeUrgency
        ]);

        await pool.query(`
            INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_value, ip_address)
            VALUES (?, 'SUBMIT_VEHICLE_REPORT', 'vehicle_report', ?, ?, ?)
        `, [req.user.user_id, result.insertId, JSON.stringify({ vehicle_id, report_type, urgency: safeUrgency }), req.ip]);

        res.status(201).json({ message: 'Vehicle report submitted successfully', report_id: result.insertId });
    } catch (error) {
        console.error('submitVehicleReport error:', error);
        res.status(500).json({ error: 'Failed to submit vehicle report' });
    }
};

const getVehicleReports = async (req, res) => {
    try {
        let query = `
            SELECT vr.*, v.registration_number, v.model,
                   u.full_name as reported_by_name,
                   t.route as trip_route, DATE_FORMAT(t.trip_date, '%Y-%m-%d') as trip_date
            FROM vehicle_reports vr
            JOIN vehicles v ON vr.vehicle_id = v.vehicle_id
            JOIN users u ON vr.reported_by = u.user_id
            LEFT JOIN trips t ON vr.trip_id = t.trip_id
        `;
        const params = [];
        if (req.user.role_name === 'driver') {
            query += ' WHERE vr.reported_by = ?';
            params.push(req.user.user_id);
        }
        query += ' ORDER BY vr.created_at DESC, vr.report_id DESC';

        const [reports] = await pool.query(query, params);
        res.json(reports);
    } catch (error) {
        console.error('getVehicleReports error:', error);
        res.status(500).json({ error: 'Failed to fetch vehicle reports' });
    }
};

module.exports = { 
    getAllVehicles, 
    getVehicleById, 
    createVehicle, 
    updateVehicle, 
    deleteVehicle, 
    getVehicleMaintenance, 
    getVehicleFuelLogs,
    uploadVehicleDocument,
    getVehicleDocuments,
    submitVehicleReport,
    getVehicleReports
};