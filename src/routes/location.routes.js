const express = require("express");
const router = express.Router();
const {
  createLocation,
  getLocationById,
  updateLocation,
  deleteLocation,
} = require("../controllers/location.controller");
const { authenticate } = require("../middleware/auth");

router.post("/", authenticate, createLocation);
router.get("/:id", authenticate, getLocationById);
router.put("/:id", authenticate, updateLocation);
router.delete("/:id", authenticate, deleteLocation);

module.exports = router;
