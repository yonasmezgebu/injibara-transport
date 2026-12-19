const pool = require('../config/database');

// Ensure feedback.comment supports full UTF-8 (utf8mb4, including emojis & Amharic/Unicode)
const ensureFeedbackUtf8mb4 = async () => {
    try {
        await pool.query(
            'ALTER TABLE feedback MODIFY COLUMN comment TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL'
        );
    } catch (err) {
        console.error('ensureFeedbackUtf8mb4 warning:', err.message);
    }
};
ensureFeedbackUtf8mb4();

// Helper: recalculate and persist a driver's average rating for all drivers assigned to a trip
const recalcDriverRatingForTrip = async (tripId) => {
    await pool.query(`
        UPDATE drivers d
        JOIN trip_assignments ta ON ta.driver_id = d.driver_id
        SET d.rating = COALESCE((
            SELECT ROUND(AVG(f.rating), 2)
            FROM feedback f
            JOIN trip_assignments ta2 ON f.trip_id = ta2.trip_id
            WHERE ta2.driver_id = d.driver_id
        ), 0)
        WHERE ta.trip_id = ?
    `, [tripId]);
};

// POST /api/feedback — Submit feedback for a completed trip
const submitFeedback = async (req, res) => {
    try {
        const { trip_id, rating, comment } = req.body;
        const user_id = req.user.user_id;
        const numericRating = Number(rating);

        if (!trip_id || !rating) {
            return res.status(400).json({ error: 'trip_id and rating are required' });
        }
        if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
            return res.status(400).json({ error: 'Rating must be an integer between 1 and 5' });
        }

        // Verify the trip is completed
        const [trips] = await pool.query(
            'SELECT trip_id FROM trips WHERE trip_id = ? AND status = ?',
            [trip_id, 'completed']
        );
        if (trips.length === 0) {
            return res.status(404).json({ error: 'Completed trip not found' });
        }

        // Check if feedback already exists for this user + trip
        const [existing] = await pool.query(
            'SELECT feedback_id FROM feedback WHERE trip_id = ? AND user_id = ?',
            [trip_id, user_id]
        );
        if (existing.length > 0) {
            return res.status(409).json({
                error: 'You have already submitted feedback for this trip. You can edit or delete your existing feedback.',
                feedback_id: existing[0].feedback_id
            });
        }

        const cleanComment = typeof comment === 'string' && comment.trim() ? comment.trim() : null;

        // Insert feedback
        const [result] = await pool.query(
            'INSERT INTO feedback (trip_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
            [trip_id, user_id, numericRating, cleanComment]
        );

        await recalcDriverRatingForTrip(trip_id);

        const [created] = await pool.query(`
            SELECT f.feedback_id, f.user_id, f.trip_id, f.rating, f.comment, f.submitted_at,
                   t.route, DATE_FORMAT(t.trip_date, '%Y-%m-%d') as trip_date, t.trip_time,
                   drv_u.full_name as driver_name
            FROM feedback f
            JOIN trips t ON f.trip_id = t.trip_id
            LEFT JOIN trip_assignments ta ON ta.trip_id = t.trip_id
            LEFT JOIN drivers d ON ta.driver_id = d.driver_id
            LEFT JOIN users drv_u ON d.user_id = drv_u.user_id
            WHERE f.feedback_id = ?
        `, [result.insertId]);

        res.status(201).json({
            message: 'Feedback submitted successfully',
            feedback_id: result.insertId,
            feedback: created[0] || null
        });
    } catch (error) {
        console.error('submitFeedback error:', error);
        res.status(500).json({ error: 'Failed to submit feedback' });
    }
};

// GET /api/feedback/my — Get logged-in user's own feedback history
const getMyFeedback = async (req, res) => {
    try {
        const user_id = req.user.user_id;
        const [rows] = await pool.query(`
            SELECT f.feedback_id, f.user_id, f.trip_id, f.rating, f.comment, f.submitted_at,
                   t.route, DATE_FORMAT(t.trip_date, '%Y-%m-%d') as trip_date, t.trip_time,
                   t.status as trip_status,
                   drv_u.full_name as driver_name,
                   v.registration_number
            FROM feedback f
            JOIN trips t ON f.trip_id = t.trip_id
            LEFT JOIN trip_assignments ta ON ta.trip_id = t.trip_id
            LEFT JOIN drivers d ON ta.driver_id = d.driver_id
            LEFT JOIN users drv_u ON d.user_id = drv_u.user_id
            LEFT JOIN vehicles v ON ta.vehicle_id = v.vehicle_id
            WHERE f.user_id = ?
            ORDER BY f.submitted_at DESC, f.feedback_id DESC
        `, [user_id]);
        res.json(rows);
    } catch (error) {
        console.error('getMyFeedback error:', error);
        res.status(500).json({ error: 'Failed to fetch your feedback history' });
    }
};

// PUT /api/feedback/:id — Update own feedback
const updateFeedback = async (req, res) => {
    try {
        const { id } = req.params;
        const { rating, comment } = req.body;
        const user_id = req.user.user_id;
        const numericRating = Number(rating);

        if (!rating || !Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
            return res.status(400).json({ error: 'Rating must be an integer between 1 and 5' });
        }

        const [existing] = await pool.query(
            'SELECT feedback_id, user_id, trip_id FROM feedback WHERE feedback_id = ?',
            [id]
        );
        if (existing.length === 0) {
            return res.status(404).json({ error: 'Feedback not found' });
        }
        if (existing[0].user_id !== user_id) {
            return res.status(403).json({ error: 'You can only edit your own feedback' });
        }

        const cleanComment = typeof comment === 'string' && comment.trim() ? comment.trim() : null;

        await pool.query(
            'UPDATE feedback SET rating = ?, comment = ?, submitted_at = NOW() WHERE feedback_id = ?',
            [numericRating, cleanComment, id]
        );

        await recalcDriverRatingForTrip(existing[0].trip_id);

        const [updated] = await pool.query(`
            SELECT f.feedback_id, f.user_id, f.trip_id, f.rating, f.comment, f.submitted_at,
                   t.route, DATE_FORMAT(t.trip_date, '%Y-%m-%d') as trip_date, t.trip_time,
                   drv_u.full_name as driver_name,
                   v.registration_number
            FROM feedback f
            JOIN trips t ON f.trip_id = t.trip_id
            LEFT JOIN trip_assignments ta ON ta.trip_id = t.trip_id
            LEFT JOIN drivers d ON ta.driver_id = d.driver_id
            LEFT JOIN users drv_u ON d.user_id = drv_u.user_id
            LEFT JOIN vehicles v ON ta.vehicle_id = v.vehicle_id
            WHERE f.feedback_id = ?
        `, [id]);

        res.json({
            message: 'Feedback updated successfully',
            feedback: updated[0] || null
        });
    } catch (error) {
        console.error('updateFeedback error:', error);
        res.status(500).json({ error: 'Failed to update feedback' });
    }
};

// DELETE /api/feedback/:id — Delete own feedback (or admin/manager)
const deleteFeedback = async (req, res) => {
    try {
        const { id } = req.params;
        const user_id = req.user.user_id;
        const role = req.user.role_name;

        const [existing] = await pool.query(
            'SELECT feedback_id, user_id, trip_id FROM feedback WHERE feedback_id = ?',
            [id]
        );
        if (existing.length === 0) {
            return res.status(404).json({ error: 'Feedback not found' });
        }
        if (existing[0].user_id !== user_id && !['transport_manager', 'university_admin'].includes(role)) {
            return res.status(403).json({ error: 'You can only delete your own feedback' });
        }

        const tripId = existing[0].trip_id;
        await pool.query('DELETE FROM feedback WHERE feedback_id = ?', [id]);
        await recalcDriverRatingForTrip(tripId);

        res.json({ message: 'Feedback deleted successfully' });
    } catch (error) {
        console.error('deleteFeedback error:', error);
        res.status(500).json({ error: 'Failed to delete feedback' });
    }
};

// GET /api/feedback — Get all feedback (manager/admin)
const getAllFeedback = async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT f.feedback_id, f.user_id, f.trip_id, f.rating, f.comment, f.submitted_at,
                   u.full_name as submitted_by, r.role_name as submitted_by_role,
                   t.route, DATE_FORMAT(t.trip_date, '%Y-%m-%d') as trip_date, t.trip_time,
                   d.driver_id, drv_u.full_name as driver_name
            FROM feedback f
            JOIN users u ON f.user_id = u.user_id
            JOIN roles r ON u.role_id = r.role_id
            JOIN trips t ON f.trip_id = t.trip_id
            LEFT JOIN trip_assignments ta ON ta.trip_id = t.trip_id
            LEFT JOIN drivers d ON ta.driver_id = d.driver_id
            LEFT JOIN users drv_u ON d.user_id = drv_u.user_id
            ORDER BY f.submitted_at DESC, f.feedback_id DESC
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
            SELECT f.feedback_id, f.user_id, f.trip_id, f.rating, f.comment, f.submitted_at,
                   u.full_name as submitted_by, r.role_name as submitted_by_role
            FROM feedback f
            JOIN users u ON f.user_id = u.user_id
            JOIN roles r ON u.role_id = r.role_id
            WHERE f.trip_id = ?
            ORDER BY f.submitted_at DESC, f.feedback_id DESC
        `, [trip_id]);
        res.json(rows);
    } catch (error) {
        console.error('getTripFeedback error:', error);
        res.status(500).json({ error: 'Failed to fetch trip feedback' });
    }
};

module.exports = {
    submitFeedback,
    getMyFeedback,
    updateFeedback,
    deleteFeedback,
    getAllFeedback,
    getTripFeedback
};
