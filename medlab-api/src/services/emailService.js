const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false, // true for port 465, false for 587
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS, // No spaces in app password
  },
});

const sendEmail = async (to, subject, text, html = null) => {
  await transporter.sendMail({
    from: `"Hospital Appointment System" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    ...(html ? { html } : { text }),
  });
};

module.exports = { sendEmail };