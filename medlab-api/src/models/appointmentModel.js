const pool = require("../config/db");

async function autoUpdateStatuses() {
  const currentDate = new Date().toISOString().split('T')[0];
  const currentTime = new Date().toTimeString().split(' ')[0]; // HH:MM:SS

  // Complete Checked-In appointments if time has passed
  await pool.query(
    `UPDATE appointments
     SET status = 'Completed'
     WHERE status = 'Checked-In'
       AND (appointment_date < $1 OR (appointment_date = $1 AND appointment_time < $2))`,
    [currentDate, currentTime]
  );

  // Cancel Pending/Confirmed appointments if time has passed
  await pool.query(
    `UPDATE appointments
     SET status = 'Cancelled', cancelled_reason = 'Auto-cancelled: Did not check in on time'
     WHERE status IN ('Pending', 'Confirmed')
       AND (appointment_date < $1 OR (appointment_date = $1 AND appointment_time < $2))`,
    [currentDate, currentTime]
  );
}

async function getAppointmentsByUserId(userId) {
  await autoUpdateStatuses();
  const result = await pool.query(
    `SELECT a.*, 
            TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date,
            d.name as doctor_name, 
            d.specialty as doctor_specialty, 
            d.clinic as doctor_clinic,
            d.rating as doctor_rating,
            d.profile_image as doctor_profile_image
     FROM appointments a
     JOIN doctors d ON a.doctor_id = d.id
     WHERE a.user_id = $1
     ORDER BY a.appointment_date ASC, a.appointment_time ASC`,
    [userId]
  );
  return result.rows;
}

async function getAppointmentById(id) {
  const result = await pool.query(
    `SELECT a.*, 
            TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date,
            d.name as doctor_name, 
            d.specialty as doctor_specialty, 
            d.clinic as doctor_clinic,
            d.rating as doctor_rating,
            d.profile_image as doctor_profile_image,
            u.email as user_email,
            split_part(u.email, '@', 1) as user_name
     FROM appointments a
     JOIN doctors d ON a.doctor_id = d.id
     JOIN users u ON a.user_id = u.id
     WHERE a.id = $1`,
    [id]
  );
  return result.rows[0];
}

async function checkDuplicateAppointment(doctorId, appointmentDate, appointmentTime) {
  const result = await pool.query(
    `SELECT 1 FROM appointments 
     WHERE doctor_id = $1 
       AND appointment_date = $2 
       AND appointment_time = $3 
       AND status NOT IN ('Cancelled')`,
    [doctorId, appointmentDate, appointmentTime]
  );
  return result.rows.length > 0;
}

async function createAppointment({
  user_id,
  doctor_id,
  appointment_date,
  appointment_time,
  reason,
  notes = null,
  patient_name = null,
}) {
  const result = await pool.query(
    `INSERT INTO appointments (user_id, doctor_id, appointment_date, appointment_time, reason, notes, status, patient_name)
     VALUES ($1, $2, $3, $4, $5, $6, 'Confirmed', $7)
     RETURNING *, TO_CHAR(appointment_date, 'YYYY-MM-DD') as appointment_date`,
    [user_id, doctor_id, appointment_date, appointment_time, reason, notes, patient_name]
  );
  return result.rows[0];
}

async function rescheduleAppointment(id, appointment_date, appointment_time) {
  const result = await pool.query(
    `UPDATE appointments 
     SET appointment_date = $1, appointment_time = $2, status = 'Confirmed'
     WHERE id = $3 
     RETURNING *, TO_CHAR(appointment_date, 'YYYY-MM-DD') as appointment_date`,
    [appointment_date, appointment_time, id]
  );
  return result.rows[0];
}

async function cancelAppointment(id, cancelled_reason = null) {
  const result = await pool.query(
    `UPDATE appointments 
     SET status = 'Cancelled', cancelled_reason = $1 
     WHERE id = $2 
     RETURNING *, TO_CHAR(appointment_date, 'YYYY-MM-DD') as appointment_date`,
    [cancelled_reason, id]
  );
  return result.rows[0];
}

async function getAllAppointments() {
  await autoUpdateStatuses();
  const result = await pool.query(
    `SELECT a.*, 
            TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date,
            d.name as doctor_name, 
            d.specialty as doctor_specialty, 
            d.clinic as doctor_clinic,
            d.profile_image as doctor_profile_image,
            u.email as user_email
     FROM appointments a
     JOIN doctors d ON a.doctor_id = d.id
     JOIN users u ON a.user_id = u.id
     ORDER BY a.appointment_date DESC, a.appointment_time DESC`
  );
  return result.rows;
}

async function updateAppointmentStatus(id, status, cancelled_reason = null) {
  const result = await pool.query(
    `UPDATE appointments
     SET status = $1, cancelled_reason = $2
     WHERE id = $3
     RETURNING *, TO_CHAR(appointment_date, 'YYYY-MM-DD') as appointment_date`,
    [status, cancelled_reason, id]
  );
  return result.rows[0];
}

async function generateDailyToken() {
  const today = new Date();
  const dateStr = today.toISOString().split('T')[0];
  const result = await pool.query(
    `SELECT token_number FROM appointments
     WHERE token_number IS NOT NULL AND appointment_date = $1
     ORDER BY token_number DESC LIMIT 1`,
    [dateStr]
  );
  if (result.rows.length === 0) {
    return 'A001';
  }
  const lastToken = result.rows[0].token_number; // format A###
  const num = parseInt(lastToken.slice(1), 10) + 1;
  const newNum = String(num).padStart(3, '0');
  return `A${newNum}`;
}

module.exports = {
  getAppointmentsByUserId,
  getAppointmentById,
  checkDuplicateAppointment,
  createAppointment,
  rescheduleAppointment,
  cancelAppointment,
  getAllAppointments,
  updateAppointmentStatus,
  generateDailyToken,
};

