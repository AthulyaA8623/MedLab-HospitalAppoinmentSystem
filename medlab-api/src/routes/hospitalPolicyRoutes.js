const express = require("express");
const router = express.Router();
const hospitalPolicyController = require("../controllers/hospitalPolicyController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const hospitalPolicyUpload = require("../middleware/hospitalPolicyUpload");

// Get current hospital policy (all authenticated users)
router.get('/', authMiddleware, hospitalPolicyController.getCurrentPolicy);

// Download the PDF file of the current policy
router.get('/file', authMiddleware, hospitalPolicyController.getPolicyFile);

// Base64 upload (admin only)
router.post('/upload', adminMiddleware, hospitalPolicyController.uploadPolicy);

// Multipart file upload (admin only) - converts to base64 server-side
router.post('/upload-file', adminMiddleware, hospitalPolicyUpload, hospitalPolicyController.uploadPolicyMultipart);

// Update metadata (admin only)
router.put('/:id', adminMiddleware, hospitalPolicyController.updatePolicy);

// Delete policy (admin only)
router.delete('/', adminMiddleware, hospitalPolicyController.deletePolicy);

module.exports = router;
