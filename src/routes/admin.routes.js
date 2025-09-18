const express = require("express");
const router = express.Router();

const { adminAuth } = require("../middleware/auth");

const {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  assignRole,
  deleteUser
} = require("../controllers/admin.controller");

// Admin user management routes
router.post("/users", adminAuth, createUser);
router.get("/users", adminAuth, getAllUsers);
router.get("/users/:userId", adminAuth, getUserById);
router.put("/users/:userId", adminAuth, updateUser);
router.patch("/users/:userId/role", adminAuth, assignRole);
router.delete("/users/:userId", adminAuth, deleteUser);

module.exports = router;