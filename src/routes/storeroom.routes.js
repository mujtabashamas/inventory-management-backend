const express = require("express");
const router = express.Router();

const { authenticate } = require("../middleware/auth");
const {
  createStoreroom,
  getStoreroomById,
  updateStoreroom,
  removeStoreroom,
  getStoreroomLocations,
} = require("../controllers/storeroom.controller");

// All routes require authentication
router.use(authenticate);

// Storeroom CRUD operations
router.post("/", createStoreroom);
router.get("/:id", getStoreroomById);
router.put("/:id", updateStoreroom);
router.delete("/:id", removeStoreroom);
router.get("/:storeroomId/locations", getStoreroomLocations);

module.exports = router;
