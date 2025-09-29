const express = require("express");
const router = express.Router();

const { authenticate } = require("../middleware/auth");
const {
  createWorkspace,
  getWorkspaceById,
  updateWorkspace,
  deleteWorkspace,
  addUserToWorkspace,
  removeUserFromWorkspace,
  removeInvitedMemberFromWorkspace,
  assignUserType,
  getWorkspaceMembers,
  getWorkspaceStorerooms,
} = require("../controllers/workspace.controller");

// All routes require authentication
router.use(authenticate);

// Workspace CRUD operations
router.post("/", createWorkspace);
router.get("/:workspaceId", getWorkspaceById);
router.put("/:workspaceId", updateWorkspace);
router.delete("/:workspaceId", deleteWorkspace);

// Workspace invitation routes
router.post("/:workspaceId/invite", authenticate, addUserToWorkspace);
router.delete(
  "/:workspaceId/remove-member/:memberId",
  authenticate,
  removeUserFromWorkspace
);
router.delete(
  "/:workspaceId/remove-invitedMember/:email",
  authenticate,
  removeInvitedMemberFromWorkspace
);
router.post("/:workspaceId/assign-user-type", authenticate, assignUserType);
router.get("/:workspaceId/members", authenticate, getWorkspaceMembers);
router.get("/:workspaceId/storerooms", authenticate, getWorkspaceStorerooms);

module.exports = router;
