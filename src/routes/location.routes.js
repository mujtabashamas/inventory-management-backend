const express = require("express");
const router = express.Router();
const {
  createLocation,
  getLocationById,
  updateLocation,
  deleteLocation,
  getLocationItems,
} = require("../controllers/location.controller");
const { authenticate } = require("../middleware/auth");

router.post("/", authenticate, createLocation);
router.get("/:id", authenticate, getLocationById);
router.put("/:id", authenticate, updateLocation);
router.delete("/:id", authenticate, deleteLocation);
router.get("/:locationId/items", authenticate, getLocationItems);

module.exports = router;
