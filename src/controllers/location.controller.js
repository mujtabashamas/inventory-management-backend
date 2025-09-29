const Location = require("../entities/location.entity");
const Storeroom = require("../entities/storeroom.entity");
const Workspace = require("../entities/workspace.entity");
const Item = require("../entities/item.entity");
const { AppDataSource } = require("../services/postgres.service");
const { Like } = require("typeorm");

const createLocation = async (req, res) => {
  try {
    const { name, type, description, image, storeroomId } = req.body;

    const locationRepository = AppDataSource.getRepository(Location);
    const storeroomRepository = AppDataSource.getRepository(Storeroom);
    const workspaceRepository = AppDataSource.getRepository(Workspace);

    const storeroom = await storeroomRepository.findOne({
      where: { id: storeroomId },
    });

    if (!storeroom) {
      return res.status(404).json({
        message: "Storeroom not found",
        data: null,
        error: "Storeroom not found",
      });
    }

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

    // if (!canManageWorkspace(req.user, workspace)) {
    //   return res.status(403).json({
    //     message: "Only workspace owners or admins can create locations",
    //     data: null,
    //     error: "Access denied",
    //   });
    // }

    // check exisitng location with same name and storeroom Id
    const existingLocation = await locationRepository.findOne({
      where: { name: name.trim(), storeroomId: storeroomId },
    });

    if (existingLocation) {
      return res.status(400).json({
        message: "You already have a location with this name",
        data: null,
        error: "You already have a location with this name",
      });
    }

    const location = await locationRepository.create({
      name,
      type,
      description,
      image,
      storeroomId,
    });

    console.log(7);

    await locationRepository.save(location);
    console.log(8);
    res.status(201).json({
      message: "Location created successfully",
      data: location,
      error: false,
    });
  } catch (error) {
    console.error("Error creating location:", error);
    res.status(500).json({
      message: "Failed to create location",
      data: null,
      error: error.message,
    });
  }
};

const getLocationById = async (req, res) => {
  try {
    const locationRepository = AppDataSource.getRepository(Location);
    const storeroomRepository = AppDataSource.getRepository(Storeroom);
    const workspaceRepository = AppDataSource.getRepository(Workspace);

    const location = await locationRepository.findOne({
      where: { id: req.params.id },
      relations: ["storeroom", "items"],
    });
    if (!location) {
      return res.status(404).json({
        message: "Location not found",
        data: null,
        error: "Location not found",
      });
    }

    // check storeroom exists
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

    // check workspace exists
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

    // check user is the owner or admin
    // if (!canManageWorkspace(req.user, workspace)) {
    //   return res.status(403).json({
    //     message: "Only workspace owners or admins can get locations",
    //     data: null,
    //     error: "Access denied",
    //   });
    // }

    res.status(200).json({
      message: "Location retrieved successfully",
      data: location,
      error: false,
    });
  } catch (error) {
    console.error("Error getting location:", error);
    res.status(500).json({
      message: "Failed to get location",
      data: null,
      error: error.message,
    });
  }
};

const updateLocation = async (req, res) => {
  try {
    const { name, type, description, image } = req.body;

    const locationRepository = AppDataSource.getRepository(Location);
    const storeroomRepository = AppDataSource.getRepository(Storeroom);
    const workspaceRepository = AppDataSource.getRepository(Workspace);

    const location = await locationRepository.findOne({
      where: { id: req.params.id },
    });
    if (!location) {
      return res.status(404).json({
        message: "Location not found",
        data: null,
        error: "Location not found",
      });
    }

    // check storerooom exists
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

    // check workspace exists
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

    // check user is the owner or admin
    // if (!canManageWorkspace(req.user, workspace)) {
    //   return res.status(403).json({
    //     message: "Only workspace owners or admins can update locations",
    //     data: null,
    //     error: "Access denied",
    //   });
    // }

    location.name = name;
    location.type = type;
    location.description = description;
    location.image = image;
    await locationRepository.save(location);
    res.status(200).json({
      message: "Location updated successfully",
      data: location,
      error: false,
    });
  } catch (error) {
    console.error("Error updating location:", error);
    res.status(500).json({
      message: "Failed to update location",
      data: null,
      error: error.message,
    });
  }
};

const deleteLocation = async (req, res) => {
  try {
    const locationRepository = AppDataSource.getRepository(Location);
    const storeroomRepository = AppDataSource.getRepository(Storeroom);
    const workspaceRepository = AppDataSource.getRepository(Workspace);

    const location = await locationRepository.findOne({
      where: { id: req.params.id },
    });
    if (!location) {
      return res.status(404).json({
        message: "Location not found",
        data: null,
        error: "Location not found",
      });
    }

    // check storeroom exists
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

    // check workspace exists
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

    // check user is the owner or admin
    // if (!canManageWorkspace(req.user, workspace)) {
    //   return res.status(403).json({
    //     message: "Only workspace owners or admins can delete locations",
    //     data: null,
    //     error: "Access denied",
    //   });
    // }

    await locationRepository.remove(location);
    res.status(200).json({
      message: "Location deleted successfully",
      data: null,
      error: false,
    });
  } catch (error) {
    console.error("Error deleting location:", error);
    res.status(500).json({
      message: "Failed to delete location",
      data: null,
      error: error.message,
    });
  }
};

const getLocationItems = async (req, res) => {
  try {
    const { locationId } = req.params;
    const { search, category, brand } = req.query;

    // Extract pagination parameters
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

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

    const locationRepository = AppDataSource.getRepository(Location);
    const storeroomRepository = AppDataSource.getRepository(Storeroom);
    const workspaceRepository = AppDataSource.getRepository(Workspace);
    const itemRepository = AppDataSource.getRepository(Item);

    // Fetch location (without items relation for now)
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

    // Check storeroom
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

    // Check workspace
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

    // Use Item repository for database-level filtering, sorting, and pagination
    const queryBuilder = itemRepository.createQueryBuilder("item");

    queryBuilder.where("item.locationId = :locationId", { locationId });

    // Apply search filter
    if (search) {
      const searchTerm = `%${search.trim()}%`;
      queryBuilder.andWhere(
        "(LOWER(item.name) LIKE LOWER(:search) OR " +
        "LOWER(item.description) LIKE LOWER(:search) OR " +
        "LOWER(item.sku) LIKE LOWER(:search) OR " +
        "LOWER(item.barcode) LIKE LOWER(:search) OR " +
        "LOWER(item.category) LIKE LOWER(:search) OR " +
        "LOWER(item.brand) LIKE LOWER(:search))",
        { search: searchTerm }
      );
    }

    // Apply category filter
    if (category) {
      queryBuilder.andWhere("LOWER(item.category) LIKE LOWER(:category)", {
        category: `%${category.trim()}%`
      });
    }

    // Apply brand filter
    if (brand) {
      queryBuilder.andWhere("LOWER(item.brand) LIKE LOWER(:brand)", {
        brand: `%${brand.trim()}%`
      });
    }

    // Default sorting by createdAt (newest first)
    queryBuilder.orderBy("item.createdAt", "DESC");

    // Get total count for pagination
    const totalCount = await queryBuilder.getCount();
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    // Apply pagination
    const paginatedItems = await queryBuilder
      .skip(skip)
      .take(limit)
      .getMany();

    res.status(200).json({
      message: "Items fetched successfully",
      data: {
        items: paginatedItems,
        pagination: {
          currentPage: page,
          totalPages,
          totalItems: totalCount,
          itemsPerPage: limit,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
        filters: {
          search: search || null,
          category: category || null,
          brand: brand || null,
        },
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

// create apis for adding shelves and drawers

module.exports = {
  createLocation,
  getLocationById,
  updateLocation,
  deleteLocation,
  getLocationItems,
};
