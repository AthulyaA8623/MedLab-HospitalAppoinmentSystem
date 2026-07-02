const express = require("express");

const router = express.Router();
const { register, verifyRegisterOTP, login, forgotPassword, verifyForgotOTP, resetPassword } = require("../controllers/authController");

// const {
//   register,
//   login,
// } = require("../controllers/authController");

router.post("/register", register);
router.post("/register/verify-otp", verifyRegisterOTP);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/verify-forgot-otp", verifyForgotOTP);
router.post("/reset-password", resetPassword);
module.exports = router;