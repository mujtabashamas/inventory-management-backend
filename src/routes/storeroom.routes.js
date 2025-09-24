const express = require("express");
const router = express.Router();

const { authenticate } = require("../middleware/auth");
const {
  createStoreroom,
  getStoreroomById,
  updateStoreroom,
  removeStoreroom,
} = require("../controllers/storeroom.controller");

// All routes require authentication
router.use(authenticate);

// Storeroom CRUD operations
router.post("/", createStoreroom);
router.get("/:storeroomId", getStoreroomById);
router.put("/:storeroomId", updateStoreroom);
router.delete("/:storeroomId", removeStoreroom);

module.exports = router;
