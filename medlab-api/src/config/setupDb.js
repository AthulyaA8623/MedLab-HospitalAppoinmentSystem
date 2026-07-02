const pool = require("./db");

async function setupDb() {
  try {
    // Verify database connection only.
    // Schema creation and data management are handled manually in pgAdmin.
    await pool.query("SELECT 1");
    console.log("Database connection verified successfully.");

    // Seed default admin if table is empty
    const adminCheck = await pool.query('SELECT COUNT(*) FROM admins');
    if (parseInt(adminCheck.rows[0].count, 10) === 0) {
      const email = process.env.ADMIN_EMAIL || "admin@medlab.com";
      const password = process.env.ADMIN_PASSWORD || "admin123";
      const bcrypt = require('bcryptjs');
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash(password, salt);
      
      await pool.query(
        'INSERT INTO admins (email, password_hash) VALUES ($1, $2)',
        [email, hash]
      );
      console.log('Default admin seeded from environment variables.');
    }
  } catch (error) {
    console.error("Database connection failed:", error);
    throw error;
  }
}

module.exports = setupDb;
