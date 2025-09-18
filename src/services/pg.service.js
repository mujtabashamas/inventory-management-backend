const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function initDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS waitlist (
      id SERIAL PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

async function addToWaitlist(email) {
  try {
    const result = await pool.query(
      'INSERT INTO waitlist (email) VALUES ($1) RETURNING *',
      [email]
    );
    return { success: true, data: result.rows[0] };
  } catch (error) {
    if (error.code === '23505') {
      return { success: false, error: 'Email already exists in waitlist' };
    }
    console.error('DB Error:', error);
    return { success: false, error: 'Unexpected database error' };
  }
}

module.exports = {
  pool,
  initDatabase,
  addToWaitlist,
};
