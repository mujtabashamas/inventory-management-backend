const Location = require("../entities/location.entity");
const Storeroom = require("../entities/storeroom.entity");
const Workspace = require("../entities/workspace.entity");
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

    // Fetch location with its items
    const location = await locationRepository.findOne({
      where: { id: locationId },
      relations: ["items"], // load items directly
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

    // Apply filters in memory
    let items = location.items || [];

    if (search && search.trim()) {
      const searchTerm = search.trim().toLowerCase();
      items = items.filter(
        (i) =>
          i.name.toLowerCase().includes(searchTerm) ||
          (i.description && i.description.toLowerCase().includes(searchTerm)) ||
          (i.sku && i.sku.toLowerCase().includes(searchTerm)) ||
          (i.barcode && i.barcode.toLowerCase().includes(searchTerm)) ||
          (i.category && i.category.toLowerCase().includes(searchTerm)) ||
          (i.brand && i.brand.toLowerCase().includes(searchTerm))
      );
    }

    if (category && category.trim()) {
      const categoryTerm = category.trim().toLowerCase();
      items = items.filter(
        (i) => i.category && i.category.toLowerCase().includes(categoryTerm)
      );
    }

    if (brand && brand.trim()) {
      const brandTerm = brand.trim().toLowerCase();
      items = items.filter(
        (i) => i.brand && i.brand.toLowerCase().includes(brandTerm)
      );
    }

    // Sort by createdAt (newest first)
    items = items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Pagination
    const totalCount = items.length;
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    const paginatedItems = items.slice(skip, skip + limit);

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
