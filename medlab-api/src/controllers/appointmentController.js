const appointmentModel = require("../models/appointmentModel");
const doctorModel = require("../models/doctorModel");
const path = require('path');
const userModel = require("../models/userModel");
const pool = require('../config/db');
const { sendEmail } = require("../services/emailService");
const {
  getAppointmentBookedTemplate,
  getAppointmentRescheduledTemplate,
  getAppointmentCancelledTemplate
} = require("../services/emailTemplates");

const getAppointments = async (req, res) => {
  try {
    const userId = req.user.id;
    const appointments = await appointmentModel.getAppointmentsByUserId(userId);
    res.status(200).json(appointments);
  } catch (error) {
    console.error("Error fetching appointments:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

const createAppointment = async (req, res) => {
  try {
    const userId = req.user.id;
    const { doctor_id, appointment_date, appointment_time, reason, notes, patient_name } = req.body;

    if (!doctor_id || !appointment_date || !appointment_time || !reason) {
      return res.status(400).json({ message: "Doctor ID, date, time, and reason are required" });
    }

    // Verify doctor exists
    const doctor = await doctorModel.getDoctorById(doctor_id);
    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    // Check if appointment is on a Sunday
    const apptDate = new Date(appointment_date);
    if (apptDate.getDay() === 0) {
      return res.status(400).json({ message: "Appointments cannot be booked on Sundays. Please select another date." });
    }

    // Check for duplicate booking (same doctor, date, time)
    const isDuplicate = await appointmentModel.checkDuplicateAppointment(
      doctor_id,
      appointment_date,
      appointment_time
    );
    if (isDuplicate) {
      return res.status(409).json({ message: "This time slot is already booked for the selected doctor." });
    }

    const appointment = await appointmentModel.createAppointment({
      user_id: userId,
      doctor_id,
      appointment_date,
      appointment_time,
      reason,
      notes,
      patient_name,
    });

    try {
      const user = await userModel.getUserById(userId);
      await sendEmail(
        user.email,
        "Appointment Booked Successfully",
        `Hello,\n\nYour appointment has been booked.\n\nDoctor: ${doctor.name}\nDate: ${appointment_date}\nTime: ${appointment_time}\nReason: ${reason}\n\nThank you!`,
        getAppointmentBookedTemplate(doctor.name, appointment_date, appointment_time, reason)
      );
    }
    catch (emailError) {
      console.warn("Appointment email failed (non-critical):", emailError.message);
    }

    res.status(201).json({
      message: "Appointment booked successfully",
      appointment,
    });
  } catch (error) {
    console.error("Error creating appointment:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

const rescheduleAppointment = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { appointment_date, appointment_time } = req.body;

    if (!appointment_date || !appointment_time) {
      return res.status(400).json({ message: "New date and time are required" });
    }

    // Verify appointment exists and belongs to user
    const existingAppointment = await appointmentModel.getAppointmentById(id);
    if (!existingAppointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    if (existingAppointment.user_id !== userId) {
      return res.status(403).json({ message: "Not authorized to reschedule this appointment" });
    }

    const updatedAppointment = await appointmentModel.rescheduleAppointment(
      id,
      appointment_date,
      appointment_time
    );

    try {
      const user = await userModel.getUserById(userId);
      await sendEmail(
        user.email,
        "Appointment Rescheduled",
        `Hello,\n\nYour appointment has been rescheduled.\n\nNew Date: ${appointment_date}\nNew Time: ${appointment_time}\n\nThank you!`,
        getAppointmentRescheduledTemplate(appointment_date, appointment_time)
      );
    }
    catch (emailError) {
      console.warn("Reschedule email failed (non-critical):", emailError.message);
    }

    res.status(200).json({
      message: "Appointment rescheduled successfully",
      appointment: updatedAppointment,
    });
  } catch (error) {
    console.error("Error rescheduling appointment:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

const cancelAppointment = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { cancelled_reason } = req.body;

    // Verify appointment exists and belongs to user
    const existingAppointment = await appointmentModel.getAppointmentById(id);
    if (!existingAppointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    if (existingAppointment.user_id !== userId) {
      return res.status(403).json({ message: "Not authorized to cancel this appointment" });
    }

    const cancelledAppointment = await appointmentModel.cancelAppointment(id, cancelled_reason);

    try {
      const user = await userModel.getUserById(userId);
      await sendEmail(
        user.email,
        "Appointment Cancelled",
        `Hello,\n\nYour appointment has been cancelled.\n\nReason: ${cancelled_reason || "No reason provided"}\n\nIf this was a mistake, please book a new appointment.\n\nThank you!`,
        getAppointmentCancelledTemplate(cancelled_reason)
      );
    }
    catch (emailError) {
      console.warn("Cancellation email failed (non-critical):", emailError.message);
    }

    res.status(200).json({
      message: "Appointment cancelled successfully",
      appointment: cancelledAppointment,
    });
  } catch (error) {
    console.error("Error cancelling appointment:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

const checkIn = async (req, res) => {
  try {
    const adminId = req.user && req.user.id; // admin auth assumed
    const { id } = req.params; // appointment id
    const { paymentMethod } = req.body;
    if (!paymentMethod) {
      return res.status(400).json({ message: 'Payment method is required' });
    }
    // Use checkin service
    const checkinService = require('../services/checkinService');
    const updatedAppointment = await checkinService.completeCheckIn(id, paymentMethod);
    return res.status(200).json({
      success: true,
      data: {
        token_number: updatedAppointment.token_number,
        slip_url: updatedAppointment.slip_url,
        appointment: updatedAppointment,
      },
      message: 'Check‑in completed',
    });
  } catch (err) {
    console.error('Error in checkIn:', err);
    const status = err.code || 500;
    const msg = err.message || 'Server Error';
    // Ensure JSON response
    return res.status(status).json({ success: false, message: msg });
  }
};
const getSlip = async (req, res) => {
  try {
    const { id } = req.params;
    const appointment = await appointmentModel.getAppointmentById(id);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    
    const fs = require('fs');
    
    // Check if PDF already exists from background generation
    if (appointment.slip_url && fs.existsSync(appointment.slip_url)) {
      console.log('Serving existing PDF:', appointment.slip_url);
      res.sendFile(appointment.slip_url);
      return;
    }
    
    // Generate PDF on-demand only if it doesn't exist
    console.log('Generating PDF on-demand for appointment:', id);
    const pdfService = require('../services/pdfService');
    const slipPath = await pdfService.generateSlip(appointment);
    
    // Update slip_url in DB for future requests
    await pool.query(`UPDATE appointments SET slip_url = $1 WHERE id = $2`, [slipPath, id]);
    
    // Stream the PDF file
    if (fs.existsSync(slipPath)) {
      res.sendFile(slipPath);
    } else {
      res.status(404).json({ message: 'Slip file not found' });
    }

  } catch (error) {
    console.error('Error fetching slip:', error);
    res.status(500).json({ message: 'Internal Server Error', error: error.message });
  }
};


module.exports = {
  getAppointments,
  createAppointment,
  rescheduleAppointment,
  cancelAppointment,
  checkIn,
  getSlip,
};