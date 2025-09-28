const Item = require("../entities/item.entity");
const { AppDataSource } = require("../services/postgres.service");
const Location = require("../entities/location.entity");
const axios = require("axios");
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

    const itemRepository = AppDataSource.getRepository(Item);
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
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  let { url, locationId } = req.body;
  if (!url) {
    return res.status(400).json({ error: "URL is required" });
  }
  if (!locationId) {
    return res.status(400).json({ error: "LocationId is required" });
  }

  // Normalize URL
  url = url.trim();
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    url = "https://" + url;
  }

  try {
    const urlObj = new URL(url);
    if (!["http:", "https:"].includes(urlObj.protocol)) {
      throw new Error("Only HTTP and HTTPS URLs are supported");
    }
  } catch (error) {
    return res.status(400).json({
      error: "Invalid URL format",
    });
  }

  try {
    console.log("Scraping URL:", url);

    // Call ZenRows API
    const response = await axios({
      url: "https://api.zenrows.com/v1/",
      method: "GET",
      params: {
        url,
        apikey: ZENROWS_API_KEY,
        js_render: "true",
        wait: "2000",
        premium_proxy: "true",
        proxy_country: "us",
      },
      timeout: 50000,
    });

    if (response.status !== 200) {
      throw new Error(`ZenRows API returned status ${response.status}`);
    }

    const rawHtml = response.data;

    // Normalize via OpenAI
    const structuredItem = await generateMROItem(
      `Scraped HTML content from ${url}:\n\n${rawHtml}`
    );

    // Validate location exists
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

    // Save item into DB
    const itemRepository = AppDataSource.getRepository(Item);
    const item = await itemRepository.create({
      ...structuredItem,
      locationId,
      createdBy: req.user.id,
    });

    await itemRepository.save(item);

    return res.status(201).json({
      message: "Item scraped and saved successfully",
      data: item,
      error: false,
    });
  } catch (error) {
    console.error("Scraping error:", error);

    return res.status(500).json({
      message: "Failed to scrape or save product data",
      data: null,
      error: error.message,
    });
  }
};

const generateItemFromDescription = async (req, res) => {
  try {
    const { description } = req.body;
    const item = await generateMROItem(description);
    res.status(200).json({
      message: "Item generated successfully",
      data: item,
      error: false,
    });
  } catch (error) {
    console.error("Error generating item:", error);
    res.status(500).json({
      message: "Failed to generate item",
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
