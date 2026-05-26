const express = require('express');
const {
    recordFuelPurchase,
    getFuelLogs,
    getFuelReport,
    getFuelEfficiency,
    approveFuelRecord
} = require('../controllers/fuelController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateFuelLog, validateIdParam, validateVehicleIdParam, validateDateRange } = require('../middleware/validation');
const { apiLimiter, reportLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Fleet officer only routes
router.post('/logs', authorize('fleet_officer'), apiLimiter, validateFuelLog, recordFuelPurchase);
router.patch('/logs/:id/approve', authorize('fleet_officer', 'transport_manager'), validateIdParam, approveFuelRecord);
router.get('/logs/vehicle/:vehicle_id', authorize('fleet_officer', 'transport_manager'), validateVehicleIdParam, getFuelLogs);
router.get('/efficiency/:vehicle_id', authorize('fleet_officer', 'transport_manager'), validateVehicleIdParam, getFuelEfficiency);

// Report routes (accessible by fleet officer and admin)
router.get('/report', authorize('fleet_officer', 'university_admin', 'transport_manager'), reportLimiter, validateDateRange, getFuelReport);

module.exports = router;