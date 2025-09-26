const express = require("express");
const router = express.Router();

const { authenticate } = require("../middleware/auth");
const {
  createStoreroom,
  getAllStorerooms,
  getStoreroomById,
  updateStoreroom,
  removeStoreroom,
} = require("../controllers/storeroom.controller");

// All routes require authentication
router.use(authenticate);

// Storeroom CRUD operations
router.post("/", createStoreroom);
router.get("/", getAllStorerooms);
router.get("/:id", getStoreroomById);
router.put("/:id", updateStoreroom);
router.delete("/:id", removeStoreroom);

module.exports = router;
