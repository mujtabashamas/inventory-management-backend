const express = require("express");
const router = express.Router();

const { authenticate } = require("../middleware/auth");
const {
  addUserToWorkspace,
  getProfile,
  updateProfile,
  changePassword,
  cancelWorkspaceInvitation,
  acceptWorkspaceInvitation,
} = require("../controllers/user.controller");

// User profile routes
router.get("/profile", authenticate, getProfile);
router.put("/profile", authenticate, updateProfile);
router.post("/change-password", authenticate, changePassword);

// Workspace invitation routes
router.post("/workspace/:workspaceId/invite", authenticate, addUserToWorkspace);
router.delete("/workspace/:workspaceId/invitations/:invitationId", authenticate, cancelWorkspaceInvitation);
router.post("/:token/accept", authenticate, acceptWorkspaceInvitation);

module.exports = router;