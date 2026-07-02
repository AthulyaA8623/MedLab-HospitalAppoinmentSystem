const pool = require("../config/db");

async function createUser(email, passwordHash) {
  const result = await pool.query(
    `INSERT INTO users(email,password_hash)
     VALUES($1,$2)
     RETURNING *`,
    [email, passwordHash]
  );

  return result.rows[0];
}

async function findUserByEmail(email) {
  const result = await pool.query(
    `SELECT * FROM users WHERE email = $1`,
    [email]
  );
  return result.rows[0];
}

async function updateLastLogin(userId) {
  const result = await pool.query(
    `UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *`,
    [userId]
  );
  return result.rows[0];
}

async function getUserById(id) {
  const result = await pool.query(
    `SELECT id, email, created_at, last_login FROM users WHERE id = $1`,
    [id]
  );
  return result.rows[0];
}

async function updatePassword(id, passwordHash) {
  const result = await pool.query(
    `UPDATE users SET password_hash = $1 WHERE id = $2 RETURNING *`,
    [passwordHash, id]
  );
  return result.rows[0];
}

async function getAllUsers() {
  const result = await pool.query(
    `SELECT id, email, created_at, last_login FROM users ORDER BY id ASC`
  );
  return result.rows;
}

module.exports = {
  createUser,
  findUserByEmail,
  updateLastLogin,
  getUserById,
  updatePassword,
  getAllUsers,
};