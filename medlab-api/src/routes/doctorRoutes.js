const express = require("express");
const router = express.Router();
const doctorController = require("../controllers/doctorController");
const authMiddleware = require("../middleware/authMiddleware");
const doctorUpload = require("../middleware/doctorUpload");

const adminMiddleware = require("../middleware/adminMiddleware");

// All doctor routes are protected by JWT authentication middleware
router.get("/", authMiddleware, doctorController.getDoctors);
router.get("/:id", authMiddleware, doctorController.getDoctorById);

// Admin-only doctor operations
router.post("/", adminMiddleware, doctorController.createDoctor);
router.put("/:id", adminMiddleware, doctorController.updateDoctor);
router.delete("/:id", adminMiddleware, doctorController.deleteDoctor);

// Doctor profile picture upload (admin only)
router.post("/:id/upload-profile", adminMiddleware, doctorUpload.single('profilePicture'), doctorController.uploadDoctorProfilePicture);
router.post("/:id/upload-profile-base64", adminMiddleware, doctorController.uploadDoctorProfilePictureBase64);

module.exports = router;
