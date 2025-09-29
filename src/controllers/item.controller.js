const Item = require("../entities/item.entity");
const { AppDataSource } = require("../services/postgres.service");
const Location = require("../entities/location.entity");
const {
  createProxiedImageUrl,
  extractProductData,
} = require("../services/scraper.service");
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const { ZENROWS_API_KEY } = require("../constants");
const { generateMROItem } = require("../services/openai.service");

const createItem = async (req, res) => {
  try {
    const {
      name,
      description,
      image,
      sku,
      barcode,
      quantity,
      minQuantity,
      unit,
      price,
      currency,
      qrCode,
      category,
      brand,
      expiryDate,
      locationId,
    } = req.body;

    // no itmew iwth same name
    const itemRepository = AppDataSource.getRepository(Item);
    const oldItem = await itemRepository.findOne({
      where: { name },
    });
    if (oldItem) {
      return res.status(400).json({
        message: "Item with same name already exists",
        data: null,
        error: "Item with same name already exists",
      });
    }
    // check location id exist or not
    const locationRepository = AppDataSource.getRepository(Location);
    const location = await locationRepository.findOne({
      where: { id: locationId },
    });
    if (!location) {
      return res.status(404).json({
        message: "Location not found",
        data: null,
        error: "Location not found",
      });
    }

    const item = await itemRepository.create({
      name,
      description,
      image,
      sku,
      barcode,
      quantity,
      minQuantity,
      unit,
      price,
      currency,
      qrCode,
      category,
      brand,
      expiryDate,
      locationId,
    });

    await itemRepository.save(item);
    res.status(201).json({
      message: "Item created successfully",
      data: item,
      error: false,
    });
  } catch (error) {
    console.error("Error creating item:", error);
    res.status(500).json({
      message: "Failed to create item",
      data: null,
      error: error.message,
    });
  }
};

const scrapeItem = async (req, res) => {
  try {
    const { url, locationId } = req.body;
    if (!url || !locationId) {
      return res.status(400).json({ error: "URL and LocationId are required" });
    }

    console.log("🌍 Scraping started for URL:", url);

    // 1. Fetch raw HTML via ZenRows
    const response = await axios({
      url: "https://api.zenrows.com/v1/",
      method: "GET",
      params: {
        url,
        apikey: ZENROWS_API_KEY,
        js_render: "true",
        wait: "2000",
        premium_proxy: "true", // Use premium proxy for better success rate
        proxy_country: "us",
      },
      timeout: 50000,
    });

    console.log("✅ ZenRows response status:", response.status);

    if (response.status !== 200) {
      throw new Error(`ZenRows API returned status ${response.status}`);
    }

    const rawHtml = response.data;

    // Save raw HTML to file
    const rawPath = path.join(__dirname, "../debug/raw_before.html");
    fs.writeFileSync(rawPath, rawHtml, "utf-8");
    console.log("📝 Raw HTML saved at:", rawPath);

    // 2. Extract structured data via scraper
    const extracted = extractProductData(rawHtml, url);
    console.log("🔎 Extracted product data:", extracted);

    // 3. Trim raw text (remove extracted values to reduce AI noise)
    let reducedText = rawHtml;
    [
      extracted.title,
      extracted.description,
      extracted.price,
      extracted.brand,
    ].forEach((val) => {
      if (val && typeof val === "string") {
        reducedText = reducedText.replace(new RegExp(val, "gi"), "");
      }
    });

    // Save reduced HTML to file
    const reducedPath = path.join(__dirname, "../debug/raw_after.html");
    fs.writeFileSync(reducedPath, reducedText, "utf-8");
    console.log("📝 Reduced HTML saved at:", reducedPath);

    // 4. Create description for AI
    const descriptionForAI = `
      Extracted Product:
      ${JSON.stringify(extracted, null, 2)}

      Remaining raw page context:
      ${reducedText.slice(0, 3000)}  // capped for tokens
    `;

    console.log(
      "📦 Description sent to AI:\n",
      descriptionForAI.substring(0, 500),
      "..."
    );

    // 5. Send to AI for normalization + enrichment
    const generated = await generateMROItem(descriptionForAI);
    console.log("🤖 AI generated structured item:", generated);

    // 6. Return preview to user (not saved yet)
    return res.status(200).json({
      message: "Product scraped and structured successfully",
      data: generated,
      error: false,
    });
  } catch (error) {
    console.error("❌ Scrape error:", error);
    return res.status(500).json({
      message: "Failed to scrape or validate product data",
      data: null,
      error: error.message,
    });
  }
};

const generateItemFromDescription = async (req, res) => {
  try {
    const { description } = req.body;

    if (!description) {
      return res.status(400).json({ error: "Description is required" });
    }

    // Run AI validation + generation
    const generated = await generateMROItem(description);

    // Return for frontend approval, don’t save yet
    return res.status(200).json({
      message: "Valid item generated. Please approve to save.",
      data: generated,
      error: false,
    });
  } catch (error) {
    return res.status(400).json({
      message: "Invalid description for an item",
      data: null,
      error: error.message,
    });
  }
};

const getItemById = async (req, res) => {
  try {
    const itemRepository = AppDataSource.getRepository(Item);
    const item = await itemRepository.findOne({
      where: { id: req.params.id },
    });
    if (!item) {
      return res.status(404).json({
        message: "Item not found",
        data: null,
        error: "Item not found",
      });
    }
    res.status(200).json({
      message: "Item retrieved successfully",
      data: item,
      error: false,
    });
  } catch (error) {
    console.error("Error getting item:", error);
    res.status(500).json({
      message: "Failed to get item",
      data: null,
      error: error.message,
    });
  }
};

const updateItem = async (req, res) => {
  try {
    const {
      name,
      description,
      image,
      sku,
      barcode,
      quantity,
      minQuantity,
      unit,
      price,
      currency,
      qrCode,
      category,
      brand,
      expiryDate,
    } = req.body;

    const itemRepository = AppDataSource.getRepository(Item);
    const item = await itemRepository.findOne({
      where: { id: req.params.id },
    });
    if (!item) {
      return res.status(404).json({
        message: "Item not found",
        data: null,
        error: "Item not found",
      });
    }

    item.name = name;
    item.description = description;
    item.image = image;
    item.sku = sku;
    item.barcode = barcode;
    item.quantity = quantity;
    item.minQuantity = minQuantity;
    item.unit = unit;
    item.price = price;
    item.currency = currency;
    item.qrCode = qrCode;
    item.category = category;
    item.brand = brand;
    item.expiryDate = expiryDate;
    await itemRepository.save(item);
    res.status(200).json({
      message: "Item updated successfully",
      data: item,
      error: false,
    });
  } catch (error) {
    console.error("Error updating item:", error);
    res.status(500).json({
      message: "Failed to update item",
      data: null,
      error: error.message,
    });
  }
};

const deleteItem = async (req, res) => {
  try {
    const itemRepository = AppDataSource.getRepository(Item);
    const item = await itemRepository.findOne({
      where: { id: req.params.id },
    });
    if (!item) {
      return res.status(404).json({
        message: "Item not found",
        data: null,
        error: "Item not found",
      });
    }
    await itemRepository.remove(item);
    res.status(200).json({
      message: "Item deleted successfully",
      data: null,
      error: false,
    });
  } catch (error) {
    console.error("Error deleting item:", error);
    res.status(500).json({
      message: "Failed to delete item",
      data: null,
      error: error.message,
    });
  }
};

module.exports = {
  createItem,
  scrapeItem,
  generateItemFromDescription,
  getItemById,
  updateItem,
  deleteItem,
};
