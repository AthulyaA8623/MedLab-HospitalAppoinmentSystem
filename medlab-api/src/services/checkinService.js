// const pool = require('../config/db');
// const appointmentModel = require('../models/appointmentModel');
// const pdfService = require('./pdfService');

// async function completeCheckIn(appointmentId, paymentMethod) {
//   const client = await pool.connect();
//   try {
//     await client.query('BEGIN');

//     // Lock the row
//     const { rows } = await client.query(
//       `SELECT * FROM appointments WHERE id = $1 FOR UPDATE`,
//       [appointmentId]
//     );
//     if (rows.length === 0) {
//       throw { code: 404, message: 'Appointment not found' };
//     }
//     const appointment = rows[0];
//     if (appointment.status !== 'Confirmed') {
//       throw { code: 409, message: 'Appointment cannot be checked‑in' };
//     }

//     // Generate token
//     const token = await appointmentModel.generateDailyToken();

//     // Update appointment
//     await client.query(
//       `UPDATE appointments
//        SET payment_method = $1,
//            payment_status = 'Paid',
//            status = 'Checked-In',
//            checkin_timestamp = NOW(),
//            token_number = $2
//        WHERE id = $3`,
//       [paymentMethod, token, appointmentId]
//     );

//     // ✅ Fetch full joined record BEFORE generating PDF
//     // This has doctor_name, user_name, doctor_specialty etc.
//     const final = await appointmentModel.getAppointmentById(appointmentId);

//     // ✅ Generate PDF with complete data
//     const slipPath = await pdfService.generateSlip(final);

//     // ✅ Store absolute path in DB
//     await client.query(
//       `UPDATE appointments SET slip_url = $1 WHERE id = $2`,
//       [slipPath, appointmentId]
//     );

//     await client.query('COMMIT');

//     // ✅ Return final record
//     return final;

//   } catch (err) {
//     await client.query('ROLLBACK');
//     throw err;
//   } finally {
//     client.release();
//   }
// }

// module.exports = { completeCheckIn };





const pool = require('../config/db');
const appointmentModel = require('../models/appointmentModel');
const pdfService = require('./pdfService');

/**
 * Complete the check‑in process for an appointment.
 * Steps:
 *   1. Begin transaction and lock the appointment row (FOR UPDATE).
 *   2. Verify the appointment status is 'Confirmed'.
 *   3. Generate a daily token (A001…) using the model helper.
 *   4. Update payment method, status = 'Checked-In', payment_status = 'Paid',
 *      checkin_timestamp = NOW(), token_number.
 *   5. Generate a PDF slip (pdfService.generateSlip) and store its path.
 *   6. Commit transaction and return the updated appointment.
 *
 * Concurrency: if another transaction already locked the row, the second request
 * will wait for the lock; if it finds status not 'Confirmed' after lock, it
 * returns a conflict error.
 */
async function completeCheckIn(appointmentId, paymentMethod) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Lock the row
    const { rows } = await client.query(
      `SELECT * FROM appointments WHERE id = $1 FOR UPDATE`,
      [appointmentId]
    );
    if (rows.length === 0) {
      throw { code: 404, message: 'Appointment not found' };
    }
    const appointment = rows[0];
    if (appointment.status !== 'Confirmed') {
      throw { code: 409, message: 'Appointment cannot be checked‑in' };
    }
    // Generate token
    const token = await appointmentModel.generateDailyToken();
    // Update appointment
    const updateResult = await client.query(
      `UPDATE appointments
       SET payment_method = $1,
           payment_status = 'Paid',
           status = 'Checked-In',
           checkin_timestamp = NOW(),
           token_number = $2
       WHERE id = $3
       RETURNING *`,
      [paymentMethod, token, appointmentId]
    );
    const updated = updateResult.rows[0];
    
    // Commit transaction
    await client.query('COMMIT');
    
    // Release client
    client.release();
    
    // Generate PDF in background so it's ready when user clicks to view
    setImmediate(async () => {
      try {
        const final = await appointmentModel.getAppointmentById(appointmentId);
        const slipPath = await pdfService.generateSlip(final);
        await pool.query(`UPDATE appointments SET slip_url = $1 WHERE id = $2`, [slipPath, appointmentId]);
        console.log('PDF generated and saved:', slipPath);
      } catch (pdfErr) {
        console.error('Background PDF generation failed (non-critical):', pdfErr);
      }
    });
    
    // Return the basic updated appointment data
    return updated;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackErr) {
      console.error('Rollback failed:', rollbackErr);
    }
    // Ensure error has proper structure
    if (!err.code) {
      err.code = 500;
    }
    if (!err.message) {
      err.message = 'Check-in failed';
    }
    // Release client on error
    try {
      client.release();
    } catch (releaseErr) {
      console.error('Client release failed:', releaseErr);
    }
    throw err;
  } finally {
    // Ensure client is always released
    if (client) {
      try {
        client.release();
      } catch (e) {
        // Ignore release errors in finally
      }
    }
  }
}

module.exports = { completeCheckIn };
