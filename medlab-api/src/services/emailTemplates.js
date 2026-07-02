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

const getOTPEmailTemplate = (otp) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background: ${theme.background}; margin: 0; padding: 0; }
    .container { max-width: 480px; margin: 40px auto; background: ${theme.surface}; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .header { background: ${theme.primary}; padding: 32px; text-align: center; }
    .header h1 { color: ${theme.surface}; margin: 0; font-size: 24px; }
    .header p { color: ${theme.primaryBg}; margin: 8px 0 0; font-size: 14px; }
    .body { padding: 32px; text-align: center; }
    .body p { color: ${theme.textPrimary}; font-size: 15px; line-height: 1.6; }
    .otp-box { background: ${theme.primaryBg}; border: 2px dashed ${theme.primaryLight}; border-radius: 12px; padding: 20px; margin: 24px 0; }
    .otp-code { font-size: 40px; font-weight: bold; color: ${theme.primary}; letter-spacing: 10px; }
    .expiry { color: ${theme.textMuted}; font-size: 13px; margin-top: 8px; }
    .footer { background: ${theme.primaryBg}; padding: 20px; text-align: center; }
    .footer p { color: ${theme.textMuted}; font-size: 12px; margin: 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🏥 MedLab</h1>
      <p>Email Verification</p>
    </div>
    <div class="body">
      <p>Please verify your email using the OTP below.</p>
      <div class="otp-box">
        <div class="otp-code">${otp}</div>
        <div class="expiry">⏱ Expires in 5 minutes</div>
      </div>
      <p>If you did not request this, please ignore this email.</p>
    </div>
    <div class="footer">
      <p>© 2024 MedLab Hospital Appointment System. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`;

const getWelcomeEmailTemplate = (email) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background: ${theme.background}; margin: 0; padding: 0; }
    .container { max-width: 480px; margin: 40px auto; background: ${theme.surface}; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .header { background: ${theme.primary}; padding: 32px; text-align: center; }
    .header h1 { color: ${theme.surface}; margin: 0; font-size: 24px; }
    .header p { color: ${theme.primaryBg}; margin: 8px 0 0; font-size: 14px; }
    .body { padding: 32px; text-align: center; }
    .body p { color: ${theme.textPrimary}; font-size: 15px; line-height: 1.6; }
    .welcome-box { background: ${theme.primaryBg}; border: 2px dashed ${theme.primaryLight}; border-radius: 12px; padding: 20px; margin: 24px 0; }
    .welcome-text { font-size: 20px; font-weight: bold; color: ${theme.primary}; word-break: break-all; }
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
      <p>© 2024 MedLab Hospital Appointment System. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`;

const getAppointmentBookedTemplate = (doctorName, date, time, reason) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background: ${theme.background}; margin: 0; padding: 0; }
    .container { max-width: 480px; margin: 40px auto; background: ${theme.surface}; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .header { background: ${theme.primary}; padding: 32px; text-align: center; }
    .header h1 { color: ${theme.surface}; margin: 0; font-size: 24px; }
    .header p { color: ${theme.primaryBg}; margin: 8px 0 0; font-size: 14px; }
    .body { padding: 32px; text-align: left; }
    .body p { color: ${theme.textPrimary}; font-size: 15px; line-height: 1.6; }
    .details-box { background: ${theme.primaryBg}; border: 2px dashed ${theme.primaryLight}; border-radius: 12px; padding: 20px; margin: 24px 0; }
    .details-row { margin: 8px 0; color: ${theme.primaryDeep}; font-size: 16px; }
    .details-row strong { color: ${theme.primary}; }
    .footer { background: ${theme.primaryBg}; padding: 20px; text-align: center; }
    .footer p { color: ${theme.textMuted}; font-size: 12px; margin: 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🏥 MedLab</h1>
      <p>Appointment Confirmed</p>
    </div>
    <div class="body">
      <p>Hello,</p>
      <p>Your appointment has been successfully booked. Here are your details:</p>
      <div class="details-box">
        <div class="details-row"><strong>Doctor:</strong> ${doctorName}</div>
        <div class="details-row"><strong>Date:</strong> ${date}</div>
        <div class="details-row"><strong>Time:</strong> ${time}</div>
        <div class="details-row"><strong>Reason:</strong> ${reason}</div>
      </div>
      <p>Thank you for choosing MedLab.</p>
    </div>
    <div class="footer">
      <p>© 2024 MedLab Hospital Appointment System. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`;

const getAppointmentRescheduledTemplate = (date, time) => `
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
    .details-box { background: ${theme.warningBg}; border: 2px dashed ${theme.warning}; border-radius: 12px; padding: 20px; margin: 24px 0; }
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
      <p>Hello,</p>
      <p>Your appointment has been rescheduled. Here are your new details:</p>
      <div class="details-box">
        <div class="details-row"><strong>New Date:</strong> ${date}</div>
        <div class="details-row"><strong>New Time:</strong> ${time}</div>
      </div>
      <p>Thank you for your patience.</p>
    </div>
    <div class="footer">
      <p>© 2024 MedLab Hospital Appointment System. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`;

const getAppointmentCancelledTemplate = (reason) => `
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
    .details-box { background: ${theme.errorBg}; border: 2px dashed ${theme.error}; border-radius: 12px; padding: 20px; margin: 24px 0; }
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
      <p>Hello,</p>
      <p>Your appointment has been cancelled. Details:</p>
      <div class="details-box">
        <div class="details-row"><strong>Reason:</strong> ${reason || "No reason provided"}</div>
      </div>
      <p>If this was a mistake, please log in to book a new appointment.</p>
    </div>
    <div class="footer">
      <p>© 2024 MedLab Hospital Appointment System. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`;

const getAdminCancelledTemplate = (doctorName, date, time, reason) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background: ${theme.background}; margin: 0; padding: 0; }
    .container { max-width: 480px; margin: 40px auto; background: ${theme.surface}; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .header { background: ${theme.error}; padding: 32px; text-align: center; }
    .header h1 { color: ${theme.surface}; margin: 0; font-size: 24px; }
    .header p { color: ${theme.errorBg}; margin: 8px 0 0; font-size: 14px; }
    .badge { display: inline-block; background: rgba(255,255,255,0.2); color: #fff; padding: 4px 14px; border-radius: 20px; font-size: 12px; font-weight: bold; margin-top: 10px; letter-spacing: 1px; }
    .body { padding: 32px; text-align: left; }
    .body p { color: ${theme.textPrimary}; font-size: 15px; line-height: 1.6; }
    .details-box { background: ${theme.errorBg}; border: 2px dashed ${theme.error}; border-radius: 12px; padding: 20px; margin: 24px 0; }
    .details-row { margin: 8px 0; color: ${theme.textPrimary}; font-size: 16px; }
    .details-row strong { color: ${theme.error}; }
    .note { background: #FFF3E0; border-left: 4px solid #F6A623; padding: 12px 16px; border-radius: 6px; color: #7A4F00; font-size: 14px; margin-top: 16px; }
    .footer { background: ${theme.primaryBg}; padding: 20px; text-align: center; }
    .footer p { color: ${theme.textMuted}; font-size: 12px; margin: 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🏥 MedLab</h1>
      <p>Appointment Cancelled by Hospital</p>
      <div class="badge">ADMIN ACTION</div>
    </div>
    <div class="body">
      <p>Hello,</p>
      <p>We regret to inform you that your appointment has been <strong>cancelled by the hospital administration</strong>. Here are the details of the cancelled appointment:</p>
      <div class="details-box">
        <div class="details-row"><strong>Doctor:</strong> ${doctorName || 'N/A'}</div>
        <div class="details-row"><strong>Date:</strong> ${date || 'N/A'}</div>
        <div class="details-row"><strong>Time:</strong> ${time || 'N/A'}</div>
        <div class="details-row"><strong>Reason:</strong> ${reason || 'No reason provided'}</div>
      </div>
      <div class="note">
        ⚠️ We apologise for any inconvenience caused. Please log in to MedLab to book a new appointment at your earliest convenience.
      </div>
      <p style="margin-top:20px;">Thank you for your understanding.</p>
    </div>
    <div class="footer">
      <p>© 2024 MedLab Hospital Appointment System. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`;


module.exports = {
  getOTPEmailTemplate,
  getWelcomeEmailTemplate,
  getAppointmentBookedTemplate,
  getAppointmentRescheduledTemplate,
  getAppointmentCancelledTemplate,
  getAdminCancelledTemplate,
};
