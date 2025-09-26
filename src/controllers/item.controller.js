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
      relations: ["location"],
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
      locationId,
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
    item.locationId = locationId;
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

const getAllItems = async (req, res) => {
  try {
    const { locationId } = req.params;
    const { search, category, brand } = req.query;

    // Extract pagination parameters from query
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    
    // Validate pagination parameters
    if (page < 1) {
      return res.status(400).json({
        message: "Page number must be greater than 0",
        data: null,
        error: "Invalid page number",
      });
    }
    
    if (limit < 1 || limit > 100) {
      return res.status(400).json({
        message: "Limit must be between 1 and 100",
        data: null,
        error: "Invalid limit",
      });
    }

    const skip = (page - 1) * limit;

    const itemRepository = AppDataSource.getRepository(Item);
    const locationRepository = AppDataSource.getRepository(Location);
    const storeroomRepository = AppDataSource.getRepository(Storeroom);
    const workspaceRepository = AppDataSource.getRepository(Workspace);

    // Check if location exists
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

    // Check if storeroom exists
    const storeroom = await storeroomRepository.findOne({
      where: { id: location.storeroomId },
    });

    if (!storeroom) {
      return res.status(404).json({
        message: "Storeroom not found",
        data: null,
        error: "Storeroom not found",
      });
    }

    // Check workspace exists
    const workspace = await workspaceRepository.findOne({
      where: { id: storeroom.workspaceId },
      relations: ["members"],
    });

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
        data: null,
        error: "Workspace not found",
      });
    }

    // Build search conditions
    const whereConditions = {
      locationId: locationId,
    };

    // Add search filters
    const searchConditions = [];
    
    if (search && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      searchConditions.push(
        { ...whereConditions, name: Like(searchTerm) },
        { ...whereConditions, description: Like(searchTerm) },
        { ...whereConditions, sku: Like(searchTerm) },
        { ...whereConditions, barcode: Like(searchTerm) },
        { ...whereConditions, category: Like(searchTerm) },
        { ...whereConditions, brand: Like(searchTerm) }
      );
    }

    // Add category filter
    if (category && category.trim()) {
      whereConditions.category = Like(`%${category.trim()}%`);
    }

    // Add brand filter
    if (brand && brand.trim()) {
      whereConditions.brand = Like(`%${brand.trim()}%`);
    }

    // Get total count for pagination metadata
    let totalCount;
    if (searchConditions.length > 0) {
      totalCount = await itemRepository.count({
        where: searchConditions,
      });
    } else {
      totalCount = await itemRepository.count({
        where: whereConditions,
      });
    }
    
    // Fetch paginated items with their associated relations
    let items;
    if (searchConditions.length > 0) {
      items = await itemRepository.find({
        where: searchConditions,
        relations: ["location"],
        skip: skip,
        take: limit,
        order: { createdAt: "DESC" }, // Order by creation date, newest first
      });
    } else {
      items = await itemRepository.find({
        where: whereConditions,
        relations: ["location"],
        skip: skip,
        take: limit,
        order: { createdAt: "DESC" }, // Order by creation date, newest first
      });
    }

    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPreviousPage = page > 1;

    res.status(200).json({
      message: "Items fetched successfully",
      data: { 
        items: items,
        pagination: {
          currentPage: page,
          totalPages: totalPages,
          totalItems: totalCount,
          itemsPerPage: limit,
          hasNextPage: hasNextPage,
          hasPreviousPage: hasPreviousPage,
        },
        filters: {
          search: search || null,
          category: category || null,
          brand: brand || null,
        }
      },
      error: false,
    });
  } catch (error) {
    console.error("Error getting items:", error);
    res.status(500).json({
      message: "Failed to get items",
      data: null,
      error: error.message,
    });
  }
};

module.exports = {
  createItem,
  getItemById,
  getAllItems,
  updateItem,
  deleteItem,
};
