const express = require("express");
const router = express.Router();

const {
  getProfile,
  updateProfile,
  getUsers,
  getUserById,
  deleteProfile
} = require("../controllers/user.controller");
const { authenticate } = require("../middleware/auth");
const { validateProfile } = require("../middleware/validation");

// All routes are protected
router.use(authenticate);

// Profile routes
router.get("/profile", getProfile);
router.put("/profile", validateProfile, updateProfile);
router.delete("/profile", deleteProfile);
// User routes
router.get("/", getUsers);
router.get("/:id", getUserById);

module.exports = router;