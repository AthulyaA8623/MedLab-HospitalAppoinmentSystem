const pool = require("../config/db");

async function getAllDoctors() {
  const result = await pool.query(
    "SELECT * FROM doctors ORDER BY id ASC"
  );
  return result.rows;
}

async function getDoctorById(id) {
  const result = await pool.query(
    "SELECT * FROM doctors WHERE id = $1",
    [id]
  );
  return result.rows[0];
}

const findDoctorByName = async (name) => {
  const result = await pool.query(
    `SELECT * FROM doctors WHERE name = $1`,
    [name]
  );
  return result.rows[0];
};

const findDoctorByNameAndSpecialty = async (name, specialty) => {
  const result = await pool.query(
    `SELECT * FROM doctors WHERE name = $1 AND specialty = $2`,
    [name, specialty]
  );
  return result.rows[0];
};

async function createDoctor({
  name,
  specialty,
  rating = 5.0,
  clinic = 'MedLab',
  is_available = true,
  next_available_date = null,
  experience_years = 0,
  total_patients = 0,
}) {
  const result = await pool.query(
    `INSERT INTO doctors (name, specialty, rating, clinic, is_available, next_available_date, experience_years, total_patients)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [name, specialty, rating, clinic, is_available, next_available_date, experience_years, total_patients]
  );
  return result.rows[0];
}

async function updateDoctor(id, {
  name,
  specialty,
  rating,
  clinic,
  is_available,
  next_available_date,
  experience_years,
  total_patients,
}) {
  const result = await pool.query(
    `UPDATE doctors
     SET name = $1, specialty = $2, rating = $3, clinic = $4, is_available = $5, next_available_date = $6, experience_years = $7, total_patients = $8
     WHERE id = $9
     RETURNING *`,
    [name, specialty, rating, clinic, is_available, next_available_date, experience_years, total_patients, id]
  );
  return result.rows[0];
}

async function deleteDoctor(id) {
  const result = await pool.query(
    `DELETE FROM doctors WHERE id = $1 RETURNING *`,
    [id]
  );
  return result.rows[0];
}

async function updateDoctorProfileImage(id, profileImage) {
  const result = await pool.query(
    `UPDATE doctors SET profile_image = $1 WHERE id = $2 RETURNING *`,
    [profileImage, id]
  );
  return result.rows[0];
}

module.exports = {
  getAllDoctors,
  getDoctorById,
  findDoctorByName,
  findDoctorByNameAndSpecialty,
  createDoctor,
  updateDoctor,
  deleteDoctor,
  updateDoctorProfileImage,
};
