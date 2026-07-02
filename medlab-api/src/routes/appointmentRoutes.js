const express = require("express");
const router = express.Router();
const appointmentController = require("../controllers/appointmentController");
const authMiddleware = require("../middleware/authMiddleware");

// All appointment routes require a valid JWT token
router.get("/", authMiddleware, appointmentController.getAppointments);
router.post("/", authMiddleware, appointmentController.createAppointment);
router.put("/:id/reschedule", authMiddleware, appointmentController.rescheduleAppointment);
router.put("/:id/cancel", authMiddleware, appointmentController.cancelAppointment);
router.get("/:id/slip", appointmentController.getSlip); // public to allow browser PDF viewing

module.exports = router;
