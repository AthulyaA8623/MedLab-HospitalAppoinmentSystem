const jwt = require("jsonwebtoken");
const appointmentModel = require("../models/appointmentModel");
const userModel = require("../models/userModel");
const { sendEmail } = require("../services/emailService");
const { getAdminCancelledTemplate, getOTPEmailTemplate } = require("../services/emailTemplates");

const bcrypt = require('bcryptjs');
const pool = require('../config/db');

// ─── In-memory OTP cache (use Redis in production) ───────────────────────────
// Shape: { [email]: { otp, expires, context?, pendingHash?, lastSentAt? } }
const otpCache = {};

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// ─── Admin Login Step 1: Verify credentials → Send OTP ───────────────────────
const adminLoginStep1 = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Look up admin record by email from DB (no .env check needed)
    const adminRes = await pool.query('SELECT * FROM admins WHERE LOWER(email) = LOWER($1)', [email.trim()]);
    if (adminRes.rows.length === 0) {
      return res.status(401).json({ message: "Admin account not found." });
    }
    const admin = adminRes.rows[0];

    // 2. Validate password using bcrypt against DB hash
    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid admin password." });
    }

    // 4. Enforce 60-second OTP resend cooldown
    const existing = otpCache[email];
    if (existing && existing.lastSentAt && (Date.now() - existing.lastSentAt) < 60000) {
      const secondsLeft = Math.ceil((60000 - (Date.now() - existing.lastSentAt)) / 1000);
      return res.status(429).json({
        message: `Please wait ${secondsLeft} seconds before requesting a new OTP.`,
        cooldownSeconds: secondsLeft,
      });
    }

    // 5. Generate OTP and send — invalidate previous OTP
    const otp = generateOTP();
    otpCache[email] = { otp, expires: Date.now() + 5 * 60000, lastSentAt: Date.now() };
    await sendEmail(email, "Admin Panel - Login OTP", `Your MedLab Admin Panel login OTP is: ${otp}\n\nThis code expires in 5 minutes.`, getOTPEmailTemplate(otp));

    res.status(200).json({ message: "OTP sent successfully", nextStep: "login-step2" });
  } catch (error) {
    console.error("Error in adminLoginStep1:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// ─── Admin Login Step 2: Verify OTP → Issue JWT ──────────────────────────────
const adminLoginStep2 = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const cache = otpCache[email];
    if (!cache || cache.otp !== otp || Date.now() > cache.expires) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    // OTP verified; look up admin for token payload
    const adminRes = await pool.query('SELECT * FROM admins WHERE email = $1', [email]);
    if (adminRes.rows.length === 0) {
      return res.status(401).json({ message: "Admin not found" });
    }
    const admin = adminRes.rows[0];

    // Issue JWT only after successful OTP verification
    const token = jwt.sign(
      { id: admin.id, email: admin.email, isAdmin: true },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '1d' }
    );

    // Clear OTP immediately after use
    delete otpCache[email];

    res.status(200).json({
      message: "Admin login successful",
      token,
      user: { id: admin.id, email: admin.email, isAdmin: true }
    });
  } catch (error) {
    console.error("Error in adminLoginStep2:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// ─── Forgot Password ─────────────────────────────────────────────────────────
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const adminEmail = process.env.ADMIN_EMAIL;
    if (email !== adminEmail) {
      return res.status(401).json({ message: "Admin account not found." });
    }

    const adminRes = await pool.query('SELECT * FROM admins WHERE email = $1', [email]);
    if (adminRes.rows.length === 0) {
      return res.status(401).json({ message: "Admin account not found." });
    }

    // Enforce 60-second resend cooldown for forgot-password too
    const existing = otpCache[email];
    if (existing && existing.lastSentAt && (Date.now() - existing.lastSentAt) < 60000) {
      const secondsLeft = Math.ceil((60000 - (Date.now() - existing.lastSentAt)) / 1000);
      return res.status(429).json({
        message: `Please wait ${secondsLeft} seconds before requesting a new OTP.`,
        cooldownSeconds: secondsLeft,
      });
    }

    const otp = generateOTP();
    otpCache[email] = { otp, expires: Date.now() + 5 * 60000, context: 'forgot-password', lastSentAt: Date.now() };

    await sendEmail(email, "Admin Panel - Password Reset OTP", `Your password reset OTP is: ${otp}\n\nThis code expires in 5 minutes.`, getOTPEmailTemplate(otp));

    res.status(200).json({ message: "If this email is an admin, an OTP was sent." });
  } catch (error) {
    console.error("Error in forgotPassword:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// ─── Reset Password ───────────────────────────────────────────────────────────
const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    const cache = otpCache[email];
    if (!cache || cache.otp !== otp || cache.context !== 'forgot-password' || Date.now() > cache.expires) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(newPassword, salt);

    await pool.query('UPDATE admins SET password_hash = $1 WHERE email = $2', [hash, email]);
    delete otpCache[email];

    res.status(200).json({ message: "Password reset successfully. You can now log in." });
  } catch (error) {
    console.error("Error in resetPassword:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// ─── Change Password (authenticated) ─────────────────────────────────────────
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const adminEmail = req.user.email;

    const adminRes = await pool.query('SELECT * FROM admins WHERE email = $1', [adminEmail]);
    if (adminRes.rows.length === 0) return res.status(404).json({ message: "Admin not found" });

    const isMatch = await bcrypt.compare(currentPassword, adminRes.rows[0].password_hash);
    if (!isMatch) return res.status(400).json({ message: "Incorrect current password" });

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(newPassword, salt);

    const otp = generateOTP();
    otpCache[adminEmail] = { otp, expires: Date.now() + 5 * 60000, context: 'change-password', pendingHash: hash, lastSentAt: Date.now() };

    await sendEmail(adminEmail, "Admin Panel - Confirm Password Change", `Your OTP to confirm changing your password is: ${otp}\n\nThis code expires in 5 minutes.`, getOTPEmailTemplate(otp));

    res.status(200).json({ message: "OTP sent to your email to verify password change" });
  } catch (error) {
    console.error("Error in changePassword:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// ─── Verify Password Change ───────────────────────────────────────────────────
const verifyPasswordChange = async (req, res) => {
  try {
    const { otp } = req.body;
    const adminEmail = req.user.email;

    const cache = otpCache[adminEmail];
    if (!cache || cache.otp !== otp || cache.context !== 'change-password' || Date.now() > cache.expires) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    await pool.query('UPDATE admins SET password_hash = $1 WHERE email = $2', [cache.pendingHash, adminEmail]);
    delete otpCache[adminEmail];

    res.status(200).json({ message: "Password updated successfully" });
  } catch (error) {
    console.error("Error in verifyPasswordChange:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// ─── Dashboard Stats ──────────────────────────────────────────────────────────
const getDashboardStats = async (req, res) => {
  try {
    const todayStr = new Date().toISOString().split('T')[0];

    const [docsRes, apptsRes, patientsRes] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM doctors'),
      pool.query(`SELECT a.*, TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date, d.name as doctor_name, d.specialty as doctor_specialty, u.email as user_email, split_part(u.email, '@', 1) as user_name
                  FROM appointments a
                  JOIN doctors d ON a.doctor_id = d.id
                  JOIN users u ON a.user_id = u.id
                  ORDER BY a.created_at DESC`),
      pool.query('SELECT COUNT(*) FROM users'),
    ]);

    const appts = apptsRes.rows;
    const totalAppointments = appts.length;
    const totalDoctors = parseInt(docsRes.rows[0].count, 10);
    const totalPatients = parseInt(patientsRes.rows[0].count, 10);
    const pendingCount = appts.filter(a => a.status === 'Pending').length;
    const confirmedCount = appts.filter(a => a.status === 'Confirmed').length;
    const todayCount = appts.filter(a => a.appointment_date && String(a.appointment_date).startsWith(todayStr)).length;
    const completedCount = appts.filter(a => a.status === 'Completed' || a.status === 'Checked-In').length;
    const cancelledCount = appts.filter(a => a.status === 'Cancelled').length;

    // Upcoming 5 appointments (today onwards, confirmed)
    const upcoming = appts
      .filter(a => (a.status === 'Confirmed' || a.status === 'Pending') && String(a.appointment_date) >= todayStr)
      .slice(0, 5);

    // Recent 10 activity entries
    const recentActivity = appts.slice(0, 10);

    res.status(200).json({
      stats: {
        totalDoctors,
        totalPatients,
        totalAppointments,
        pendingCount,
        confirmedCount,
        todayCount,
        completedCount,
        cancelledCount,
      },
      upcoming,
      recentActivity,
    });
  } catch (error) {
    console.error("Error in getDashboardStats:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// ─── Appointment Management ───────────────────────────────────────────────────
const getAllAppointments = async (req, res) => {
  try {
    const appointments = await appointmentModel.getAllAppointments();
    res.status(200).json(appointments);
  } catch (error) {
    console.error("Error in getAllAppointments:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

const getAllPatients = async (req, res) => {
  try {
    const users = await userModel.getAllUsers();
    res.status(200).json(users);
  } catch (error) {
    console.error("Error in getAllPatients:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

const confirmAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const appointment = await appointmentModel.updateAppointmentStatus(id, 'Confirmed');
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }
    res.status(200).json(appointment);
  } catch (error) {
    console.error("Error in confirmAppointment:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

const cancelAppointmentAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const existingAppointment = await appointmentModel.getAppointmentById(id);
    if (!existingAppointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const cancelReason = reason || 'Cancelled by Administrator';
    const appointment = await appointmentModel.updateAppointmentStatus(id, 'Cancelled', cancelReason);

    try {
      const user = await userModel.getUserById(existingAppointment.user_id);
      if (user && user.email) {
        await sendEmail(
          user.email,
          "Your Appointment Has Been Cancelled by the Hospital",
          `Hello,\n\nWe regret to inform you that your appointment has been cancelled by the hospital administration.\n\nDoctor: ${existingAppointment.doctor_name || 'N/A'}\nDate: ${existingAppointment.appointment_date || 'N/A'}\nTime: ${existingAppointment.appointment_time || 'N/A'}\nReason: ${cancelReason}\n\nWe apologise for the inconvenience. Please log in to book a new appointment.\n\nThank you,\nMedLab Team`,
          getAdminCancelledTemplate(
            existingAppointment.doctor_name,
            existingAppointment.appointment_date,
            existingAppointment.appointment_time,
            cancelReason
          )
        );
      }
    } catch (emailError) {
      console.warn("Admin cancel email failed (non-critical):", emailError.message);
    }

    res.status(200).json(appointment);
  } catch (error) {
    console.error("Error in cancelAppointmentAdmin:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

module.exports = {
  adminLoginStep1,
  adminLoginStep2,
  forgotPassword,
  resetPassword,
  changePassword,
  verifyPasswordChange,
  getDashboardStats,
  getAllAppointments,
  getAllPatients,
  confirmAppointment,
  cancelAppointmentAdmin,
};
