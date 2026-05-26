const express = require('express');
const router = express.Router();
const { submitFeedback, getAllFeedback, getTripFeedback } = require('../controllers/feedbackController');
const { authenticate, authorize } = require('../middleware/auth');

// Submit feedback (staff, student)
router.post('/', authenticate, authorize('staff', 'student', 'department_head'), submitFeedback);

// Get all feedback (transport_manager, university_admin)
router.get('/', authenticate, authorize('transport_manager', 'university_admin'), getAllFeedback);

// Get feedback for a specific trip
router.get('/trip/:trip_id', authenticate, authorize('transport_manager', 'university_admin'), getTripFeedback);

module.exports = router;
