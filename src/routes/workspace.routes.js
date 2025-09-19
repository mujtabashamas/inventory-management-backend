const express = require("express");
const router = express.Router();

const { authenticate } = require("../middleware/auth");
const {
  createWorkspace,
  getUserWorkspaces,
  getWorkspaceById,
  updateWorkspace,
  deleteWorkspace,
  toggleWorkspaceStatus,
  getWorkspaceStats,
  getWorkspaceInvitations
} = require("../controllers/workspace.controller");

// All routes require authentication
router.use(authenticate);

// Workspace CRUD operations
router.post("/", createWorkspace);
router.get("/", getUserWorkspaces);
router.get("/:workspaceId", getWorkspaceById);
router.put("/:workspaceId", updateWorkspace);
router.delete("/:workspaceId", deleteWorkspace);

// Workspace management
router.patch("/:workspaceId/toggle-status", toggleWorkspaceStatus);
router.get("/:workspaceId/stats", getWorkspaceStats);
router.get("/:workspaceId/invitations", authenticate, getWorkspaceInvitations);

module.exports = router;