const express = require('express');
const router = express.Router();
const {
    submitFeedback,
    getMyFeedback,
    updateFeedback,
    deleteFeedback,
    getAllFeedback,
    getTripFeedback
} = require('../controllers/feedbackController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateIdParam } = require('../middleware/validation');

// Get current user's own feedback history
router.get('/my', authenticate, authorize('staff', 'student', 'department_head'), getMyFeedback);

// Submit feedback (staff, student, department_head)
router.post('/', authenticate, authorize('staff', 'student', 'department_head'), submitFeedback);

// Update own feedback
router.put('/:id', authenticate, authorize('staff', 'student', 'department_head'), validateIdParam, updateFeedback);

// Delete own feedback (or manager/admin)
router.delete('/:id', authenticate, authorize('staff', 'student', 'department_head', 'transport_manager', 'university_admin'), validateIdParam, deleteFeedback);

// Get all feedback (transport_manager, university_admin)
router.get('/', authenticate, authorize('transport_manager', 'university_admin'), getAllFeedback);

// Get feedback for a specific trip
router.get('/trip/:trip_id', authenticate, authorize('transport_manager', 'university_admin'), getTripFeedback);

module.exports = router;
