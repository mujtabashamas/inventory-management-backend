const express = require("express");
const router = express.Router();
const {
  createItem,
  getItemById,
  updateItem,
  deleteItem,
} = require("../controllers/item.controller");
const { authenticate } = require("../middleware/auth");

router.post("/", authenticate, createItem);
router.get("/:id", authenticate, getItemById);
router.put("/:id", authenticate, updateItem);
router.delete("/:id", authenticate, deleteItem);

module.exports = router;
