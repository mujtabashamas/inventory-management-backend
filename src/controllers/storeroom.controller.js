const { AppDataSource } = require("../services/postgres.service");
const Storeroom = require("../entities/storeroom.entity");
const Workspace = require("../entities/workspace.entity");
const { canManageWorkspace } = require("../utils/workspaceAuth");

// Create a new storeroom
const createStoreroom = async (req, res) => {
  try {
    const { name, description, location, workspaceId } = req.body;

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
      description: description?.trim() || null,
      location: location?.trim() || null,
      workspaceId: workspaceId,
    });

    await storeroomRepository.save(storeroom);

    res.status(201).json({
      message: "Storeroom created successfully",
      data: {
        id: storeroom.id,
        name: storeroom.name,
        description: storeroom.description,
        location: storeroom.location,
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
    const { storeroomId } = req.params;

    const storeroomRepository = AppDataSource.getRepository(Storeroom);
    const workspaceRepository = AppDataSource.getRepository(Workspace);

    const storeroom = await storeroomRepository.findOne({
      where: { id: storeroomId },
      relations: ["workspace"],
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
          location: storeroom.location,
          workspaceId: storeroom.workspaceId,
          workspace: storeroom.workspace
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
    const { storeroomId } = req.params;
    const {
      name,
      description,
      location,
    } = req.body;

    const storeroomRepository = AppDataSource.getRepository(Storeroom);
    const workspaceRepository = AppDataSource.getRepository(Workspace);

    const storeroom = await storeroomRepository.findOne({
      where: { id: storeroomId },
      relations: ["workspace"],
    });

    const workspace = await workspaceRepository.findOne({
      where: { id: storeroom.workspaceId },
      relations: ["members"],
    });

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
          id: storeroomId, // Exclude current storeroom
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

    Object.assign(storeroom, req.body);

    await storeroomRepository.save(storeroom);

    res.status(200).json({
      message: "Storeroom updated successfully",
      data: {
        storeroom: {
          id: storeroom.id,
          name: storeroom.name,
          description: storeroom.description,
          location: storeroom.location,
          workspace: storeroom.workspace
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
    const { storeroomId } = req.params;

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
  removeStoreroom
};
