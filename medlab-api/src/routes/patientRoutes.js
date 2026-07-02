const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');
const authMiddleware = require('../middleware/authMiddleware'); // assuming generic auth middleware

// Endpoint to fetch appointment slip (requires authentication)
router.get('/appointments/:id/slip', authMiddleware, appointmentController.getSlip);

module.exports = router;
