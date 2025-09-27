const Item = require("../entities/item.entity");
const { AppDataSource } = require("../services/postgres.service");
const Location = require("../entities/location.entity");
const Storeroom = require("../entities/storeroom.entity");
const Workspace = require("../entities/workspace.entity");
const { Like } = require("typeorm");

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
  getItemById,
  updateItem,
  deleteItem,
};
