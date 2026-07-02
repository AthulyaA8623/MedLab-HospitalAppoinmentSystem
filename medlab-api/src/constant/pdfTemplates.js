// constant/pdfTemplates.js
/**
 * Shared PDF layout configuration and color themes matching medlab-ui theme.
 */

const pdfPalette = {
  headerBg: '#042C53',       // primaryDeep
  headerAccent: '#005daeff',   // primary
  white: '#FFFFFF',
  bodyBg: '#F4FBFF',
  dark: '#042C53',
  text: '#2e2e2e',
  muted: '#85B7EB',
  divider: '#E8F7FB',
  tokenBg: '#E8F7FB',
  tokenBorder: '#005daeff',
  tokenText: '#005daeff',
  statusGreen: '#137333',
  statusGreenBg: '#E6F4EA',
  statusOrange: '#B06000',
  statusOrangeBg: '#FFF3E0',
  statusRed: '#FF5E5E',
  statusRedBg: '#FCEBEB',
  statusBlue: '#005daeff',
  statusBlueBg: '#E8F7FB',
  rowEven: '#FFFFFF',
  rowOdd: '#F4FBFF',
};

function appointment(appt) {
  return {
    palette: pdfPalette,
    title: 'MedLab',
    symbol: '+',
    tagline: 'Your Health, Our Priority',
    details: {
      id: appt.id,
      patientName: appt.user_name || appt.patient_name || 'N/A',
      doctorName: appt.doctor_name || 'N/A',
      specialty: appt.doctor_specialty || 'N/A',
      clinic: appt.doctor_clinic || appt.clinic || 'MedLab Clinic',
      date: appt.appointment_date ? new Date(appt.appointment_date).toDateString() : 'N/A',
      time: appt.appointment_time || 'N/A',
      reason: appt.reason || '',
      paymentMethod: appt.payment_method || '',
      tokenNumber: appt.token_number || null,
      status: appt.status || 'Pending',
      notes: appt.notes || '',
    }
  };
}

module.exports = {
  appointment,
  palette: pdfPalette,
};
