const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');

// Need to ensure only admins can access this, assume middleware auth is handled elsewhere or can be added
// Using generic auth temporarily or assuming it's protected at the client side and gateway level.
// However, typically we should import authMiddleware here.
const { authenticate, authorize } = require('../middleware/auth');

router.get('/admin-stats', authenticate, authorize('university_admin'), dashboardController.getDashboardStats);

module.exports = router;
