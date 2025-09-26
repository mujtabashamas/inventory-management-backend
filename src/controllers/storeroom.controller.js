const { AppDataSource } = require("../services/postgres.service");
const Storeroom = require("../entities/storeroom.entity");
const Workspace = require("../entities/workspace.entity");
const { canManageWorkspace } = require("../utils/workspaceAuth");
const { Like } = require("typeorm");

// Create a new storeroom
const createStoreroom = async (req, res) => {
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


const getAllStorerooms = async (req, res) => {
  try {
    const user = req.user;
    const workspace = user.workspace;
    if (!workspace) {
      return res.status(400).json({
        message: "Workspace ID is required",
        data: null,
        error: "Workspace ID is required",
      });
    }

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

    const storeroomRepository = AppDataSource.getRepository(Storeroom);
    
    // Build search conditions
    const whereConditions = {
      workspace: { id: workspace.id },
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
      totalCount = await storeroomRepository.count({
        where: searchConditions,
      });
    } else {
      totalCount = await storeroomRepository.count({
        where: whereConditions,
      });
    }
    
    // Fetch paginated storerooms with their associated relations
    let storerooms;
    if (searchConditions.length > 0) {
      storerooms = await storeroomRepository.find({
        where: searchConditions,
        relations: ["locations"],
        skip: skip,
        take: limit,
        order: { createdAt: "DESC" }, // Order by creation date, newest first
      });
    } else {
      storerooms = await storeroomRepository.find({
        where: whereConditions,
        relations: ["locations"],
        skip: skip,
        take: limit,
        order: { createdAt: "DESC" }, // Order by creation date, newest first
      });
    }

    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPreviousPage = page > 1;

    res.status(200).json({
      message: "Storerooms fetched successfully",
      data: { 
        storerooms: storerooms,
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
  } catch (err) {
    console.error("Error fetching storerooms:", err);
    res.status(500).json({
      message: "Error fetching storerooms",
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
      relations: ["workspace", "locations"],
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
      data: {
        storeroom: {
          id: storeroom.id,
          name: storeroom.name,
          description: storeroom.description,
          workspaceId: storeroom.workspaceId,
          workspace: storeroom.workspace,
          locations: storeroom.locations,
        },
      },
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

module.exports = {
  createStoreroom,
  getStoreroomById,
  updateStoreroom,
  removeStoreroom,
  getAllStorerooms,
};
