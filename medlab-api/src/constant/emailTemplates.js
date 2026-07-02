// constant/emailTemplates.js
/**
 * Centralised, beautifully styled email templates matching the official MedLab Design System colors:
 * - primary: '#005daeff'
 * - primaryLight: '#1d67b0ff'
 * - primaryBg: '#E8F7FB'
 * - primaryDeep: '#042C53'
 * - background: '#F4FBFF'
 * - surface: '#FFFFFF'
 */

const theme = {
  primary: '#005daeff',
  primaryLight: '#1d67b0ff',
  primaryBg: '#E8F7FB',
  primaryDeep: '#042C53',
  surface: '#FFFFFF',
  background: '#F4FBFF',
  textPrimary: '#042C53',
  textSecondary: '#3EAAC9',
  textMuted: '#85B7EB',
  confirmedText: '#18893eff',
  confirmedBg: '#E8F7FB',
  warning: '#B06000',
  warningBg: '#FFF3E0',
  error: '#FF5E5E',
  errorBg: '#FCEBEB',
};

const templates = {
  /**
   * OTP Verification Template
   */
  otp: ({ code, expiresIn = 5 }) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background: ${theme.background}; margin: 0; padding: 0; }
    .container { max-width: 480px; margin: 40px auto; background: ${theme.surface}; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .header { background: ${theme.primaryDeep}; padding: 32px; text-align: center; }
    .header h1 { color: ${theme.surface}; margin: 0; font-size: 24px; }
    .header p { color: ${theme.textSecondary}; margin: 8px 0 0; font-size: 14px; }
    .body { padding: 32px; text-align: center; }
    .body p { color: ${theme.textPrimary}; font-size: 15px; line-height: 1.6; }
    .otp-box { background: ${theme.primaryBg}; border: 2px dashed ${theme.primary}; border-radius: 12px; padding: 20px; margin: 24px 0; }
    .otp-code { font-size: 40px; font-weight: bold; color: ${theme.primaryDeep}; letter-spacing: 10px; }
    .expiry { color: ${theme.textMuted}; font-size: 13px; margin-top: 8px; }
    .footer { background: ${theme.primaryBg}; padding: 20px; text-align: center; }
    .footer p { color: ${theme.textMuted}; font-size: 12px; margin: 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🏥 MedLab</h1>
      <p>Security Verification</p>
    </div>
    <div class="body">
      <p>Please verify your email using the OTP code below.</p>
      <div class="otp-box">
        <div class="otp-code">${code}</div>
        <div class="expiry">⏱ Expires in ${expiresIn} minutes</div>
      </div>
      <p>If you did not request this verification, you can safely ignore this email.</p>
    </div>
    <div class="footer">
      <p>© 2026 MedLab Hospital Appointment System. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`,

  /**
   * Welcome Email Template
   */
  welcome: ({ email }) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background: ${theme.background}; margin: 0; padding: 0; }
    .container { max-width: 480px; margin: 40px auto; background: ${theme.surface}; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .header { background: ${theme.primaryDeep}; padding: 32px; text-align: center; }
    .header h1 { color: ${theme.surface}; margin: 0; font-size: 24px; }
    .header p { color: ${theme.textSecondary}; margin: 8px 0 0; font-size: 14px; }
    .body { padding: 32px; text-align: center; }
    .body p { color: ${theme.textPrimary}; font-size: 15px; line-height: 1.6; }
    .welcome-box { background: ${theme.primaryBg}; border: 2px dashed ${theme.primary}; border-radius: 12px; padding: 20px; margin: 24px 0; }
    .welcome-text { font-size: 20px; font-weight: bold; color: ${theme.primaryDeep}; word-break: break-all; }
    .footer { background: ${theme.primaryBg}; padding: 20px; text-align: center; }
    .footer p { color: ${theme.textMuted}; font-size: 12px; margin: 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🏥 MedLab</h1>
      <p>Welcome to MedLab!</p>
    </div>
    <div class="body">
      <p>Hello,</p>
      <p>Your account has been created successfully.</p>
      <div class="welcome-box">
        <div class="welcome-text">${email}</div>
      </div>
      <p>Thank you for registering. You can now book appointments and access our services.</p>
    </div>
    <div class="footer">
      <p>© 2026 MedLab Hospital Appointment System. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`,

  /**
   * Appointment Booked Confirmation Template
   */
  appointmentBooked: ({ id, patientName, doctorName, date, time, reason }) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background: ${theme.background}; margin: 0; padding: 0; }
    .container { max-width: 480px; margin: 40px auto; background: ${theme.surface}; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .header { background: ${theme.primaryDeep}; padding: 32px; text-align: center; }
    .header h1 { color: ${theme.surface}; margin: 0; font-size: 24px; }
    .header p { color: ${theme.textSecondary}; margin: 8px 0 0; font-size: 14px; }
    .body { padding: 32px; text-align: left; }
    .body p { color: ${theme.textPrimary}; font-size: 15px; line-height: 1.6; }
    .details-box { background: ${theme.primaryBg}; border-left: 4px solid ${theme.primary}; border-radius: 4px; padding: 20px; margin: 24px 0; }
    .details-row { margin: 8px 0; color: ${theme.textPrimary}; font-size: 16px; }
    .details-row strong { color: ${theme.primaryDeep}; }
    .footer { background: ${theme.primaryBg}; padding: 20px; text-align: center; }
    .footer p { color: ${theme.textMuted}; font-size: 12px; margin: 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🏥 MedLab</h1>
      <p>Appointment Booked Successfully</p>
    </div>
    <div class="body">
      <p>Hello <strong>${patientName}</strong>,</p>
      <p>Your appointment has been successfully booked. Here are your details:</p>
      <div class="details-box">
        <div class="details-row"><strong>Appointment ID:</strong> #APT-${String(id).padStart(6, '0')}</div>
        <div class="details-row"><strong>Doctor:</strong> ${doctorName}</div>
        <div class="details-row"><strong>Date:</strong> ${date}</div>
        <div class="details-row"><strong>Time:</strong> ${time}</div>
        <div class="details-row"><strong>Reason:</strong> ${reason || 'Regular Checkup'}</div>
      </div>
      <p>Thank you for choosing MedLab.</p>
    </div>
    <div class="footer">
      <p>© 2026 MedLab Hospital Appointment System. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`,

  /**
   * Appointment Rescheduled Template
   */
  appointmentRescheduled: ({ id, patientName, date, time }) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background: ${theme.background}; margin: 0; padding: 0; }
    .container { max-width: 480px; margin: 40px auto; background: ${theme.surface}; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .header { background: ${theme.warning}; padding: 32px; text-align: center; }
    .header h1 { color: ${theme.surface}; margin: 0; font-size: 24px; }
    .header p { color: ${theme.warningBg}; margin: 8px 0 0; font-size: 14px; }
    .body { padding: 32px; text-align: left; }
    .body p { color: ${theme.textPrimary}; font-size: 15px; line-height: 1.6; }
    .details-box { background: ${theme.warningBg}; border-left: 4px solid ${theme.warning}; border-radius: 4px; padding: 20px; margin: 24px 0; }
    .details-row { margin: 8px 0; color: ${theme.textPrimary}; font-size: 16px; }
    .details-row strong { color: ${theme.warning}; }
    .footer { background: ${theme.primaryBg}; padding: 20px; text-align: center; }
    .footer p { color: ${theme.textMuted}; font-size: 12px; margin: 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🏥 MedLab</h1>
      <p>Appointment Rescheduled</p>
    </div>
    <div class="body">
      <p>Hello <strong>${patientName}</strong>,</p>
      <p>Your appointment #APT-${String(id).padStart(6, '0')} has been rescheduled. Here are your new details:</p>
      <div class="details-box">
        <div class="details-row"><strong>New Date:</strong> ${date}</div>
        <div class="details-row"><strong>New Time:</strong> ${time}</div>
      </div>
      <p>Thank you for your patience.</p>
    </div>
    <div class="footer">
      <p>© 2026 MedLab Hospital Appointment System. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`,

  /**
   * Appointment Cancelled Template
   */
  appointmentCancelled: ({ id, patientName, reason }) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background: ${theme.background}; margin: 0; padding: 0; }
    .container { max-width: 480px; margin: 40px auto; background: ${theme.surface}; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .header { background: ${theme.error}; padding: 32px; text-align: center; }
    .header h1 { color: ${theme.surface}; margin: 0; font-size: 24px; }
    .header p { color: ${theme.errorBg}; margin: 8px 0 0; font-size: 14px; }
    .body { padding: 32px; text-align: left; }
    .body p { color: ${theme.textPrimary}; font-size: 15px; line-height: 1.6; }
    .details-box { background: ${theme.errorBg}; border-left: 4px solid ${theme.error}; border-radius: 4px; padding: 20px; margin: 24px 0; }
    .details-row { margin: 8px 0; color: ${theme.textPrimary}; font-size: 16px; }
    .details-row strong { color: ${theme.error}; }
    .footer { background: ${theme.primaryBg}; padding: 20px; text-align: center; }
    .footer p { color: ${theme.textMuted}; font-size: 12px; margin: 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🏥 MedLab</h1>
      <p>Appointment Cancelled</p>
    </div>
    <div class="body">
      <p>Hello <strong>${patientName}</strong>,</p>
      <p>Your appointment #APT-${String(id).padStart(6, '0')} has been cancelled.</p>
      <div class="details-box">
        <div class="details-row"><strong>Reason:</strong> ${reason || 'No reason provided'}</div>
      </div>
      <p>If you did not intend to cancel, you can book a new appointment on our platform.</p>
    </div>
    <div class="footer">
      <p>© 2026 MedLab Hospital Appointment System. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`
};

module.exports = templates;
