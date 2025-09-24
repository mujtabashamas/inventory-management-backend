const express = require("express");
const router = express.Router();

const { authenticate } = require("../middleware/auth");
const {
  addUserToWorkspace,
  getProfile,
  updateProfile,
  changePassword,
  removeUserFromWorkspace,
  removeInvitedMemberFromWorkspace
} = require("../controllers/user.controller");

// User profile routes
router.get("/profile", authenticate, getProfile);
router.put("/profile", authenticate, updateProfile);
router.post("/change-password", authenticate, changePassword);


module.exports = router;