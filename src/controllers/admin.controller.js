const { AppDataSource } = require("../services/postgres.service");
const Admin = require("../entities/admin.entity");

/**
 * Add an email to the admin waitlist (or admins table)
 * Request body: { email }
 * This handler attempts to use the `Admin` entity when available; if not,
 * it will fall back to raw SQL against common waitlist table names.
 */


/**
 * Get all waitlist entries
 * Response: { message, data: [ { email, createdAt } ], error }
 */
const getWaitlist = async (req, res, next) => {
  try {
    // Directly query the `waitlist` table (the coming-soon route uses `created_at`)
    const rows = await AppDataSource.query(
      `SELECT email, created_at FROM waitlist ORDER BY created_at DESC`
    );

    const data = (rows || []).map((r) => ({
      email: r.email,
      createdAt: r.created_at || r.createdAt || r.createdat || null,
    }));

    return res.status(200).json({ message: 'Waitlist fetched', data, error: null });
  } catch (error) {
    next(error);
  }
};

module.exports = {

  getWaitlist,
};
