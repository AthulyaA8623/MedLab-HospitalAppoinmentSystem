
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const userModel = require("../models/userModel");
const pool = require("../config/db");
const { sendOTP, verifyOTP, isEmailVerified, clearVerifiedEmail } = require("../services/otpService");
const { getWelcomeEmailTemplate } = require("../services/emailTemplates");
const { sendEmail } = require("../services/emailService");

const pendingRegistrations = {};

const isValidPassword = (password) => {
  const regex = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,16}$/;
  return regex.test(password);
};

// STEP 1: Validate + send OTP
const register = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password required" });
    }

    // Check if the email belongs to an admin in the DB
    const adminCheck = await pool.query('SELECT id FROM admins WHERE LOWER(email) = LOWER($1)', [email.trim()]);
    if (adminCheck.rows.length > 0) {
      return res.status(403).json({ message: "Admin cannot register as a user." });
    }

    if (!isValidPassword(password)) {
      return res.status(400).json({
        message: "Password must be 8-16 characters long, contain at least one uppercase letter, one number, and one special character."
      });
    }

    const existingUser = await userModel.findUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    pendingRegistrations[email] = { passwordHash };

    await sendOTP(email);

    res.status(200).json({ message: "OTP sent to your email", step: "verify_otp" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};

// STEP 2: Verify OTP + create account
const verifyRegisterOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const result = verifyOTP(email, otp);
    if (!result.valid) {
      return res.status(400).json({ message: result.message });
    }

    const pending = pendingRegistrations[email];
    if (!pending) {
      return res.status(400).json({ message: "Session expired. Please register again." });
    }

    const user = await userModel.createUser(email, pending.passwordHash);
    delete pendingRegistrations[email];

    try {
      await sendEmail(
        email,
        "Welcome to MedLab Hospital Appointment System",
        `Hello,\n\nYour account has been created successfully.\n\nEmail: ${email}\n\nThank you for registering!`,
        getWelcomeEmailTemplate(email)
      );
    } catch (emailError) {
      console.warn("Welcome email failed (non-critical):", emailError.message);
    }

    res.status(201).json({ message: "Account created successfully", user });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};

// Login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password required" });
    }

    if (
      process.env.ADMIN_EMAIL &&
      email.trim().toLowerCase() === process.env.ADMIN_EMAIL.trim().toLowerCase()
    ) {
      return res.status(403).json({ message: "Admin must login through the admin portal." });
    }

    const user = await userModel.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    try {
      await userModel.updateLastLogin(user.id);
    } catch (err) {
      console.warn("Could not update last_login:", err.message);
    }

    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.status(200).json({
      message: "Login successful",
      token,
      user: { id: user.id, email: user.email },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    if (
      process.env.ADMIN_EMAIL &&
      email.trim().toLowerCase() === process.env.ADMIN_EMAIL.trim().toLowerCase()
    ) {
      return res.status(403).json({ message: "Admin cannot use user forgot password." });
    }

    const user = await userModel.findUserByEmail(email);
    if (!user) {
      return res.status(404).json({
        message: "No account found with this email. Please create an account."
      });
    }

    await sendOTP(email);

    res.status(200).json({ message: "OTP sent to your email", step: "verify_otp" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};

const verifyForgotOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const result = verifyOTP(email, otp);
    if (!result.valid) {
      return res.status(400).json({ message: result.message });
    }

    res.status(200).json({ message: "OTP verified", step: "reset_password" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json({ message: "Email and new password are required" });
    }

    if (!isValidPassword(newPassword)) {
      return res.status(400).json({
        message: "Password must be 8-16 characters long, contain at least one uppercase letter, one number, and one special character."
      });
    }

    if (!isEmailVerified(email)) {
      return res.status(403).json({ message: "OTP not verified. Please verify OTP first." });
    }

    const user = await userModel.findUserByEmail(email);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // ← NEW: Block if new password is the same as the current/old password
    const isSameAsOld = await bcrypt.compare(newPassword, user.password_hash);
    console.log('isSameAsOld check:', isSameAsOld);
    if (isSameAsOld) {
      return res.status(400).json({
        message: "New password must not be the same as your old password. Please choose a different password."
      });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await userModel.updatePassword(user.id, passwordHash);

    clearVerifiedEmail(email);

    res.status(200).json({ message: "Password updated successfully" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};

module.exports = { register, verifyRegisterOTP, login, forgotPassword, verifyForgotOTP, resetPassword };




// const bcrypt = require("bcryptjs");
// const jwt = require("jsonwebtoken");
// const userModel = require("../models/userModel");
// const { sendOTP, verifyOTP, isEmailVerified, clearVerifiedEmail } = require("../services/otpService");
// const { getWelcomeEmailTemplate } = require("../services/emailTemplates");
// const { sendEmail } = require("../services/emailService");

// const pendingRegistrations = {}; // { email: { passwordHash } }

// const isValidPassword = (password) => {
//   const regex = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,16}$/;
//   return regex.test(password);
// };

// // STEP 1: Validate + send OTP
// const register = async (req, res) => {
//   try {
//     console.log("Register hit - body:", JSON.stringify(req.body));
//     const { email, password } = req.body || {};

//     if (!email || !password) {
//       return res.status(400).json({ message: "Email and password required" });
//     }

//     if (!isValidPassword(password)) {
//       return res.status(400).json({
//         message: "Password must be 8-16 characters long, contain at least one uppercase letter, one number, and one special character."
//       });
//     }

//     const existingUser = await userModel.findUserByEmail(email);
//     if (existingUser) {
//       return res.status(400).json({ message: "User already exists" });
//     }

//     const passwordHash = await bcrypt.hash(password, 10);
//     pendingRegistrations[email] = { passwordHash };

//     await sendOTP(email);

//     res.status(200).json({ message: "OTP sent to your email", step: "verify_otp" });
//   } catch (error) {
//     console.log(error);
//     res.status(500).json({ message: "Server Error" });
//   }
// };

// // STEP 2: Verify OTP + create account
// const verifyRegisterOTP = async (req, res) => {
//   try {
//     const { email, otp } = req.body;

//     const result = verifyOTP(email, otp);
//     if (!result.valid) {
//       return res.status(400).json({ message: result.message });
//     }

//     const pending = pendingRegistrations[email];
//     if (!pending) {
//       return res.status(400).json({ message: "Session expired. Please register again." });
//     }

//     const user = await userModel.createUser(email, pending.passwordHash);
//     delete pendingRegistrations[email];

//     // Send welcome email after successful registration
//     try {
//       await sendEmail(
//         email,
//         "Welcome to MedLab Hospital Appointment System",
//         `Hello,\n\nYour account has been created successfully.\n\nEmail: ${email}\n\nThank you for registering!`,
//         getWelcomeEmailTemplate(email)
//       );
//     } catch (emailError) {
//       console.warn("Welcome email failed (non-critical):", emailError.message);
//     }

//     res.status(201).json({ message: "Account created successfully", user });
//   } catch (error) {
//     console.log(error);
//     res.status(500).json({ message: "Server Error" });
//   }
// };

// // Login
// const login = async (req, res) => {
//   try {
//     const { email, password } = req.body;

//     if (!email || !password) {
//       return res.status(400).json({ message: "Email and password required" });
//     }

//     const user = await userModel.findUserByEmail(email);
//     if (!user) {
//       return res.status(401).json({ message: "Invalid email or password" });
//     }

//     const isMatch = await bcrypt.compare(password, user.password_hash);
//     if (!isMatch) {
//       return res.status(401).json({ message: "Invalid email or password" });
//     }

//     try {
//       await userModel.updateLastLogin(user.id);
//     } catch (err) {
//       console.warn("Could not update last_login:", err.message);
//     }

//     const token = jwt.sign(
//       { id: user.id, email: user.email },
//       process.env.JWT_SECRET,
//       { expiresIn: "1d" }
//     );

//     res.status(200).json({
//       message: "Login successful",
//       token,
//       user: { id: user.id, email: user.email },
//     });
//   } catch (error) {
//     console.log(error);
//     res.status(500).json({ message: "Server Error" });
//   }
// };
// const forgotPassword = async (req, res) => {
//   try {
//     const { email } = req.body;

//     if (!email) {
//       return res.status(400).json({ message: "Email is required" });
//     }

//     const user = await userModel.findUserByEmail(email);
//     if (!user) {
//       return res.status(404).json({
//         message: "No account found with this email. Please create an account."
//       });
//     }

//     await sendOTP(email);

//     res.status(200).json({ message: "OTP sent to your email", step: "verify_otp" });
//   } catch (error) {
//     console.log(error);
//     res.status(500).json({ message: "Server Error" });
//   }
// };
// const verifyForgotOTP = async (req, res) => {
//   try {
//     const { email, otp } = req.body;

//     const result = verifyOTP(email, otp);
//     if (!result.valid) {
//       return res.status(400).json({ message: result.message });
//     }

//     res.status(200).json({ message: "OTP verified", step: "reset_password" });
//   } catch (error) {
//     console.log(error);
//     res.status(500).json({ message: "Server Error" });
//   }
// };


// const resetPassword = async (req, res) => {
//   try {
//     const { email, newPassword } = req.body;

//     if (!email || !newPassword) {
//       return res.status(400).json({ message: "Email and new password are required" });
//     }

//     if (!isValidPassword(newPassword)) {
//       return res.status(400).json({
//         message: "Password must be 8-16 characters long, contain at least one uppercase letter, one number, and one special character."
//       });
//     }

//     // ← check OTP was verified
//     if (!isEmailVerified(email)) {
//       return res.status(403).json({ message: "OTP not verified. Please verify OTP first." });
//     }

//     const user = await userModel.findUserByEmail(email);
//     if (!user) {
//       return res.status(404).json({ message: "User not found" });
//     }

//     const passwordHash = await bcrypt.hash(newPassword, 10);
//     await userModel.updatePassword(user.id, passwordHash);

//     clearVerifiedEmail(email); // ← clear after reset

//     res.status(200).json({ message: "Password updated successfully" });
//   } catch (error) {
//     console.log(error);
//     res.status(500).json({ message: "Server Error" });
//   }
// };




// module.exports = { register, verifyRegisterOTP, login, forgotPassword, verifyForgotOTP, resetPassword };




