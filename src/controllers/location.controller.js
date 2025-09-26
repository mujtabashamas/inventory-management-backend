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

const getAllLocations = async (req, res) => {
  try {
    const { storeroomId } = req.params;
    const { search, type } = req.query;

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

    const locationRepository = AppDataSource.getRepository(Location);
    const storeroomRepository = AppDataSource.getRepository(Storeroom);
    const workspaceRepository = AppDataSource.getRepository(Workspace);

    // Check if storeroom exists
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

    // Check user access (commented out as per existing pattern)
    // if (!canManageWorkspace(req.user, workspace)) {
    //   return res.status(403).json({
    //     message: "Only workspace owners or admins can get locations",
    //     data: null,
    //     error: "Access denied",
    //   });
    // }

    // Build search conditions
    const whereConditions = {
      storeroomId: storeroomId,
    };

    // Add search filters
    const searchConditions = [];
    
    if (search && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      searchConditions.push(
        { ...whereConditions, name: Like(searchTerm) },
        { ...whereConditions, description: Like(searchTerm) },
        { ...whereConditions, type: Like(searchTerm) }
      );
    }

    // Add type filter
    if (type && type.trim()) {
      whereConditions.type = Like(`%${type.trim()}%`);
    }

    // Get total count for pagination metadata
    let totalCount;
    if (searchConditions.length > 0) {
      totalCount = await locationRepository.count({
        where: searchConditions,
      });
    } else {
      totalCount = await locationRepository.count({
        where: whereConditions,
      });
    }
    
    // Fetch paginated locations with their associated relations
    let locations;
    if (searchConditions.length > 0) {
      locations = await locationRepository.find({
        where: searchConditions,
        relations: ["storeroom", "items"],
        skip: skip,
        take: limit,
        order: { createdAt: "DESC" }, // Order by creation date, newest first
      });
    } else {
      locations = await locationRepository.find({
        where: whereConditions,
        relations: ["storeroom", "items"],
        skip: skip,
        take: limit,
        order: { createdAt: "DESC" }, // Order by creation date, newest first
      });
    }

    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPreviousPage = page > 1;

    res.status(200).json({
      message: "Locations fetched successfully",
      data: { 
        locations: locations,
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
          type: type || null,
        }
      },
      error: false,
    });
  } catch (error) {
    console.error("Error getting locations:", error);
    res.status(500).json({
      message: "Failed to get locations",
      data: null,
      error: error.message,
    });
  }
};

// create apis for adding shelves and drawers

module.exports = {
  createLocation,
  getLocationById,
  getAllLocations,
  updateLocation,
  deleteLocation,
};
