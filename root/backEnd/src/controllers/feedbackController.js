const pool = require('../config/database');

// POST /api/feedback — Submit feedback for a completed trip
const submitFeedback = async (req, res) => {
    try {
        const { trip_id, rating, comment } = req.body;
        const user_id = req.user.user_id;

        if (!trip_id || !rating) {
            return res.status(400).json({ error: 'trip_id and rating are required' });
        }
        if (rating < 1 || rating > 5) {
            return res.status(400).json({ error: 'Rating must be between 1 and 5' });
        }

        // Verify the trip is completed
        const [trips] = await pool.query(
            'SELECT * FROM trips WHERE trip_id = ? AND status = ?',
            [trip_id, 'completed']
        );
        if (trips.length === 0) {
            return res.status(404).json({ error: 'Completed trip not found' });
        }

        // Check if feedback already exists
        const [existing] = await pool.query(
            'SELECT * FROM feedback WHERE trip_id = ? AND user_id = ?',
            [trip_id, user_id]
        );
        if (existing.length > 0) {
            return res.status(409).json({ error: 'You have already submitted feedback for this trip' });
        }

        // Insert feedback
        const [result] = await pool.query(
            'INSERT INTO feedback (trip_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
            [trip_id, user_id, rating, comment || null]
        );

        // Update the driver's average rating
        await pool.query(`
            UPDATE drivers d
            JOIN trip_assignments ta ON ta.driver_id = d.driver_id
            SET d.rating = (
                SELECT AVG(f.rating) FROM feedback f 
                JOIN trip_assignments ta2 ON f.trip_id = ta2.trip_id 
                WHERE ta2.driver_id = d.driver_id
            )
            WHERE ta.trip_id = ?
        `, [trip_id]);

        res.status(201).json({ message: 'Feedback submitted successfully', feedback_id: result.insertId });
    } catch (error) {
        console.error('submitFeedback error:', error);
        res.status(500).json({ error: 'Failed to submit feedback' });
    }
};

// GET /api/feedback — Get all feedback (manager/admin)
const getAllFeedback = async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT f.*, u.full_name as submitted_by, t.route, t.trip_date,
                   drv_u.full_name as driver_name
            FROM feedback f
            JOIN users u ON f.user_id = u.user_id
            JOIN trips t ON f.trip_id = t.trip_id
            LEFT JOIN trip_assignments ta ON ta.trip_id = t.trip_id
            LEFT JOIN drivers d ON ta.driver_id = d.driver_id
            LEFT JOIN users drv_u ON d.user_id = drv_u.user_id
            ORDER BY f.created_at DESC
        `);
        res.json(rows);
    } catch (error) {
        console.error('getAllFeedback error:', error);
        res.status(500).json({ error: 'Failed to fetch feedback' });
    }
};

// GET /api/feedback/trip/:trip_id — Get feedback for a specific trip
const getTripFeedback = async (req, res) => {
    try {
        const { trip_id } = req.params;
        const [rows] = await pool.query(`
            SELECT f.*, u.full_name as submitted_by
            FROM feedback f
            JOIN users u ON f.user_id = u.user_id
            WHERE f.trip_id = ?
            ORDER BY f.created_at DESC
        `, [trip_id]);
        res.json(rows);
    } catch (error) {
        console.error('getTripFeedback error:', error);
        res.status(500).json({ error: 'Failed to fetch trip feedback' });
    }
};

module.exports = { submitFeedback, getAllFeedback, getTripFeedback };
