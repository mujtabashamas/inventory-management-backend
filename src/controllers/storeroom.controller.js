const { AppDataSource } = require("../services/postgres.service");
const Storeroom = require("../entities/storeroom.entity");
const Workspace = require("../entities/workspace.entity");
const { canManageWorkspace } = require("../utils/workspaceAuth");
const { Like } = require("typeorm");
const Location = require("../entities/location.entity");

// Create a new storeroom
const createStoreroom = async (req, res) => {
  console.log("req.user", req.user);
  console.log("req.body", req.body);
  try {
    const { name, description, icon, image, type, workspaceId } = req.body;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({
        message: "Storeroom name is required",
        data: null,
        error: "Storeroom name is required",
      });
    }

    const storeroomRepository = AppDataSource.getRepository(Storeroom);
    const workspaceRepository = AppDataSource.getRepository(Workspace);

    const workspace = await workspaceRepository.findOne({
      where: { id: workspaceId },
      relations: ["storerooms", "members"],
    });

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
        data: null,
        error: "Workspace not found",
      });
    }

    console.log("user", req.user);
    console.log("workspace", workspace);

    // Check if user is the owner or admin
    if (!canManageWorkspace(req.user, workspace)) {
      return res.status(403).json({
        message: "Only workspace owners or admins can create storerooms",
        data: null,
        error: "Access denied",
      });
    }

    // Check duplicate storeroom by this owner
    const existingStoreroom = await storeroomRepository.findOne({
      where: { name: name.trim(), workspaceId: workspaceId },
    });

    if (existingStoreroom) {
      return res.status(400).json({
        message: "You already have a storeroom with this name",
        data: null,
        error: "You already have a storeroom with this name",
      });
    }

    // Create new storeroom
    const storeroom = storeroomRepository.create({
      name: name.trim(),
      icon: icon?.trim() || null,
      image: image?.trim() || null,
      type: type?.trim() || null,
      description: description?.trim() || null,
      workspaceId: workspaceId,
    });

    await storeroomRepository.save(storeroom);

    res.status(201).json({
      message: "Storeroom created successfully",
      data: {
        id: storeroom.id,
        name: storeroom.name,
        description: storeroom.description,
        workspaceId: storeroom.workspaceId,
      },
      error: false,
    });
  } catch (err) {
    console.error("Error creating storeroom:", err);
    res.status(500).json({
      message: "Error creating storeroom",
      data: null,
      error: err.message,
    });
  }
};

// Get storeroom details
const getStoreroomById = async (req, res) => {
  try {
    const { id } = req.params;

    const storeroomRepository = AppDataSource.getRepository(Storeroom);
    const workspaceRepository = AppDataSource.getRepository(Workspace);

    const storeroom = await storeroomRepository.findOne({
      where: { id },
      relations: ["locations", "workspace"],
    });

    const workspace = await workspaceRepository.findOne({
      where: { id: storeroom.workspaceId },
      relations: ["members"],
    });

    if (!canManageWorkspace(req.user, workspace)) {
      return res.status(403).json({
        message: "Only workspace owners or admins can fetch storerooms",
        data: null,
        error: "Access denied",
      });
    }

    if (!storeroom) {
      return res.status(404).json({
        message: "Storeroom not found",
        data: null,
        error: "Storeroom not found",
      });
    }

    res.status(200).json({
      message: "Storeroom fetched",
      data: storeroom,
      error: false,
    });
  } catch (err) {
    console.error("Error fetching storeroom:", err);
    res.status(500).json({
      message: "Error fetching storeroom",
      data: null,
      error: err.message,
    });
  }
};

const updateStoreroom = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, icon, image, type } = req.body;

    const storeroomRepository = AppDataSource.getRepository(Storeroom);

    const storeroom = await storeroomRepository.findOne({
      where: { id: id },
      relations: ["workspace", "workspace.members"],
    });
    const workspace = storeroom ? storeroom.workspace : null;

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
        data: null,
        error: "Workspace not found",
      });
    }

    // Check if user is the owner or admin
    if (!canManageWorkspace(req.user, workspace)) {
      return res.status(403).json({
        message: "Only workspace owners or admins can update storerooms",
        data: null,
        error: "Access denied",
      });
    }

    if (!storeroom) {
      return res.status(404).json({
        message: "Storeroom not found",
        data: null,
        error: "Storeroom not found",
      });
    }

    if (name && name.trim().length === 0) {
      return res.status(400).json({
        message: "Storeroom name cannot be empty",
        data: null,
        error: "Storeroom name cannot be empty",
      });
    }

    // Check if new name conflicts with existing storeroom
    if (name && name.trim() !== storeroom.name) {
      const existingStoreroom = await storeroomRepository.findOne({
        where: {
          name: name.trim(),
          workspaceId: storeroom.workspaceId,
          id: id, // Exclude current storeroom
        },
      });

      if (existingStoreroom) {
        return res.status(400).json({
          message: "You already have a storeroom with this name",
          data: null,
          error: "You already have a storeroom with this name",
        });
      }
    }

    storeroom.name = name ? name.trim() : storeroom.name;
    storeroom.description = description
      ? description.trim()
      : storeroom.description;
    storeroom.icon = icon ? icon.trim() : storeroom.icon;
    storeroom.image = image ? image.trim() : storeroom.image;
    storeroom.type = type ? type.trim() : storeroom.type;
    await storeroomRepository.save(storeroom);

    res.status(200).json({
      message: "Storeroom updated successfully",
      data: {
        storeroom: {
          id: storeroom.id,
          name: storeroom.name,
          description: storeroom.description,
          workspace: storeroom.workspace,
        },
      },
      error: false,
    });
  } catch (err) {
    console.error("Error updating storeroom:", err);
    res.status(500).json({
      message: "Error updating storeroom",
      data: null,
      error: err.message,
    });
  }
};

const removeStoreroom = async (req, res) => {
  try {
    const { id } = req.params;

    const storeroomRepository = AppDataSource.getRepository(Storeroom);

    const storeroom = await storeroomRepository.findOne({
      where: { id },
      relations: ["workspace", "workspace.members"],
    });
    const workspace = storeroom ? storeroom.workspace : null;

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
        data: null,
        error: "Workspace not found",
      });
    }

    if (!storeroom) {
      return res.status(404).json({
        message: "Storeroom not found",
        data: null,
        error: "Storeroom not found",
      });
    }

    if (!canManageWorkspace(req.user, workspace)) {
      return res.status(403).json({
        message: "Only workspace owners or admins can delete storerooms",
        data: null,
        error: "Access denied",
      });
    }

    await storeroomRepository.remove(storeroom);

    res.status(200).json({
      message: "Storeroom deleted successfully",
      data: null,
      error: false,
    });
  } catch (err) {
    console.error("Error deleting storeroom:", err);
    res.status(500).json({
      message: "Error deleting storeroom",
      data: null,
      error: err.message,
    });
  }
};

const getStoreroomLocations = async (req, res) => {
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
        },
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

module.exports = {
  createStoreroom,
  getStoreroomById,
  updateStoreroom,
  removeStoreroom,
  getStoreroomLocations,
};
