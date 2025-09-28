const express = require("express");
const router = express.Router();
const {
  createItem,
  getItemById,
  updateItem,
  deleteItem,
  scrapeItem,
  generateItemFromDescription,
} = require("../controllers/item.controller");
const { authenticate } = require("../middleware/auth");

router.post("/", authenticate, createItem);
router.post("/scrape", authenticate, scrapeItem);
router.post("/generate", authenticate, generateItemFromDescription);
router.get("/:id", authenticate, getItemById);
router.put("/:id", authenticate, updateItem);
router.delete("/:id", authenticate, deleteItem);

module.exports = router;
