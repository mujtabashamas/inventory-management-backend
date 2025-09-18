const { AppDataSource } = require("../services/postgres.service");
const Admin = require("../entities/admin.entity");

/**
 * Add an email to the admin waitlist (or admins table)
 * Request body: { email }
 */
// const waitlist = async (req, res, next) => {
//   try {
//     const { email } = req.body;

//     if (!email) {
//       return res.status(400).json({
//         message: "Email is required",
//         data: false,
//         error: "Email is required"
//       });
//     }

//     const adminRepository = AppDataSource.getRepository(Admin);

//     // Check if already exists
//     const existing = await adminRepository.findOne({ where: { email } });
//     if (existing) {
//       return res.status(200).json({
//         message: "Email already on the waitlist",
//         data: { email: existing.email, createdAt: existing.createdAt },
//         error: null
//       });
//     }

//     const newEntry = await adminRepository.save({ email });

//     res.status(201).json({
//       message: "Added to waitlist",
//       data: { email: newEntry.email, createdAt: newEntry.createdAt },
//       error: null
//     });
//   } catch (error) {
//     next(error);
//   }
// };

/**
 * Get all waitlist entries
 * Response: { message, data: [ { email, createdAt } ], error }
 */
const getWaitlist = async (req, res, next) => {
  try {
    const adminRepository = AppDataSource.getRepository(Admin);
    const entries = await adminRepository.find({ order: { createdAt: 'DESC' } });

    const data = entries.map((e) => ({ email: e.email, createdAt: e.createdAt }));

    return res.status(200).json({ message: 'Waitlist fetched', data, error: null });
  } catch (error) {
    next(error);
  }
};

module.exports = {
//   waitlist,
  getWaitlist,
};
