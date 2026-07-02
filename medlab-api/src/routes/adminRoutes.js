const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const appointmentController = require("../controllers/appointmentController");
const adminMiddleware = require("../middleware/adminMiddleware");

// Public admin routes
router.post("/login-step1", adminController.adminLoginStep1);
router.post("/login-step2", adminController.adminLoginStep2);
router.post("/forgot-password", adminController.forgotPassword);
router.post("/reset-password", adminController.resetPassword);

// Protected admin routes
router.get("/dashboard-stats", adminMiddleware, adminController.getDashboardStats);
router.post("/change-password", adminMiddleware, adminController.changePassword);
router.post("/verify-password-change", adminMiddleware, adminController.verifyPasswordChange);

router.get("/appointments", adminMiddleware, adminController.getAllAppointments);
router.get("/patients", adminMiddleware, adminController.getAllPatients);
router.put("/appointments/:id/confirm", adminMiddleware, adminController.confirmAppointment);
router.put("/appointments/:id/cancel", adminMiddleware, adminController.cancelAppointmentAdmin);

router.post('/appointments/:id/checkin', adminMiddleware, appointmentController.checkIn);
router.get('/appointments/:id/slip', appointmentController.getSlip);
module.exports = router;

