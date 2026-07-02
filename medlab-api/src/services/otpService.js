const { sendEmail } = require("./emailService");
const { getOTPEmailTemplate } = require("./emailTemplates");

const otpStore = {};
const verifiedEmails = {}; // ← tracks verified emails for password reset

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

const sendOTP = async (email) => {
  const otp = generateOTP();
  otpStore[email] = {
    otp,
    expiresAt: Date.now() + 5 * 60 * 1000,
  };
  await sendEmail(email, "Verify Your Email - MedLab", null, getOTPEmailTemplate(otp));
  console.log(`OTP sent to ${email}: ${otp}`);
};

const verifyOTP = (email, otp) => {
  const record = otpStore[email];
  if (!record) return { valid: false, message: "OTP not found. Please try again." };
  if (Date.now() > record.expiresAt) {
    delete otpStore[email];
    return { valid: false, message: "OTP expired. Please try again." };
  }
  if (record.otp !== String(otp)) return { valid: false, message: "Invalid OTP. Please try again." };
  delete otpStore[email];
  verifiedEmails[email] = { expiresAt: Date.now() + 10 * 60 * 1000 }; // ← mark verified for 10 mins
  return { valid: true };
};

const isEmailVerified = (email) => {
  const record = verifiedEmails[email];
  if (!record) return false;
  if (Date.now() > record.expiresAt) {
    delete verifiedEmails[email];
    return false;
  }
  return true;
};

const clearVerifiedEmail = (email) => {
  delete verifiedEmails[email];
};

module.exports = { 
  sendOTP, 
  verifyOTP, 
  isEmailVerified, 
  clearVerifiedEmail
};