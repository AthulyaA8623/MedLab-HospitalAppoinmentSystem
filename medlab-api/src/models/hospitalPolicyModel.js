const pool = require("../config/db");

async function getCurrentPolicy() {
  const result = await pool.query(
    "SELECT * FROM hospital_policies ORDER BY id DESC LIMIT 1"
  );
  return result.rows[0];
}

async function getCurrentPolicyMetadata() {
  const result = await pool.query(
    "SELECT id, title, description FROM hospital_policies ORDER BY id DESC LIMIT 1"
  );
  return result.rows[0];
}

async function getCurrentPolicyFile() {
  const result = await pool.query(
    "SELECT file_path FROM hospital_policies ORDER BY id DESC LIMIT 1"
  );
  return result.rows[0];
}

  async function createPolicy({ title, description, file_path }) {
    const result = await pool.query(
      `INSERT INTO hospital_policies (title, description, file_path)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [title, description, file_path]
    );
    return result.rows[0];
  }

async function updatePolicy(id, { title, description, file_path }) {
  const result = await pool.query(
    `UPDATE hospital_policies
     SET title = $1, description = $2, file_path = $3
     WHERE id = $4
     RETURNING *`,
    [title, description, file_path, id]
  );
  return result.rows[0];
}

async function deletePolicy(id) {
  const result = await pool.query(
    `DELETE FROM hospital_policies WHERE id = $1 RETURNING *`,
    [id]
  );
  return result.rows[0];
}

async function replacePolicy({ title, description, file_path }) {
  // Delete all existing policies first
  await pool.query("DELETE FROM hospital_policies");
  
  // Create new policy
  const result = await pool.query(
    `INSERT INTO hospital_policies (title, description, file_path)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [title, description, file_path]
  );
  return result.rows[0];
}

module.exports = {
  getCurrentPolicy,
  getCurrentPolicyMetadata,
  getCurrentPolicyFile,
  createPolicy,
  updatePolicy,
  deletePolicy,
  replacePolicy,
};
