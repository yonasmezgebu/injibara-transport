const express = require('express');
const {
    getAllTrips,
    getTripById,
    createTrip,
    createRecurringTrip,
    updateTrip,
    updateTripStatus,
    cancelTrip,
    acknowledgeAssignment,
    updateTripLocation,
    getTripLocations,
    liveUpdates
} = require('../controllers/tripController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateTrip, validateIdParam } = require('../middleware/validation');
const { tripCreationLimiter, apiLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// SSE Live updates (must be declared BEFORE /:id)
router.get('/live-updates', liveUpdates);

// Public routes (authenticated users)
router.get('/', authenticate, getAllTrips);
router.get('/:id', authenticate, validateIdParam, getTripById);

// Transport manager only routes
router.post('/', authenticate, authorize('transport_manager'), tripCreationLimiter, validateTrip, createTrip);
router.post('/recurring', authenticate, authorize('transport_manager'), tripCreationLimiter, createRecurringTrip);
router.put('/:id', authenticate, authorize('transport_manager'), validateIdParam, updateTrip);
router.put('/:id/status', authenticate, authorize('transport_manager', 'driver'), validateIdParam, updateTripStatus);
router.put('/:id/acknowledge', authenticate, authorize('driver', 'transport_manager'), validateIdParam, acknowledgeAssignment);

// Location tracking routes
router.post('/:id/location', authenticate, authorize('driver', 'transport_manager'), validateIdParam, updateTripLocation);
router.get('/:id/locations', authenticate, validateIdParam, getTripLocations);

router.delete('/:id', authenticate, authorize('transport_manager'), validateIdParam, cancelTrip);

module.exports = router;