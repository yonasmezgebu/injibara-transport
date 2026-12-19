const express = require('express');
const {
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
} = require('../controllers/vehicleController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateVehicle, validateIdParam } = require('../middleware/validation');
const { apiLimiter } = require('../middleware/rateLimiter');
const { uploadDocument } = require('../middleware/upload');

const router = express.Router();

// Authenticated routes (all authenticated users can view vehicles)
router.use(authenticate);

// Vehicle condition reports (MUST be declared BEFORE /:id)
router.get('/reports', authorize('driver', 'fleet_officer', 'transport_manager', 'university_admin'), getVehicleReports);
router.post('/report', authorize('driver'), apiLimiter, submitVehicleReport);

router.get('/', getAllVehicles);
router.get('/:id', validateIdParam, getVehicleById);
router.get('/:id/maintenance', validateIdParam, getVehicleMaintenance);
router.get('/:id/fuel-logs', validateIdParam, getVehicleFuelLogs);
router.get('/:id/documents', validateIdParam, getVehicleDocuments);

// Fleet officer only routes
router.post('/documents', authorize('fleet_officer'), uploadDocument.single('document'), uploadVehicleDocument);
router.post('/', authorize('fleet_officer'), apiLimiter, validateVehicle, createVehicle);
router.put('/:id', authorize('fleet_officer'), validateIdParam, updateVehicle);
router.delete('/:id', authorize('fleet_officer'), validateIdParam, deleteVehicle);

module.exports = router;