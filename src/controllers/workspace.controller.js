const { AppDataSource } = require("../services/postgres.service");
const User = require("../entities/user.entity");
const Workspace = require("../entities/workspace.entity");
const Storeroom = require("../entities/storeroom.entity");
const { sendWorkspaceInvitationEmail } = require("../services/email.service");
const { canManageWorkspace } = require("../utils/workspaceAuth");

function generateInviteCode(length = 6) {
  const chars = "0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Create a new workspace (user becomes owner)
const createWorkspace = async (req, res) => {
  try {
    const { name, description, industry, address, phone, email, website } =
      req.body;
    const userId = req.user.id;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({
        message: "Workspace name is required",
        data: null,
        error: "Workspace name is required",
      });
    }

    const workspaceRepository = AppDataSource.getRepository(Workspace);
    const userRepository = AppDataSource.getRepository(User);

    const user = await userRepository.findOne({
      where: { id: userId },
      relations: ["workspaces"],
    });

    if (!user) {
      return res
        .status(404)
        .json({ message: "User not found", error: "User not found" });
    }

    // Check duplicate workspace by this owner
    const existingWorkspace = await workspaceRepository.findOne({
      where: { name: name.trim(), ownerId: userId },
    });

    if (existingWorkspace) {
      return res.status(400).json({
        message: "You already have a workspace with this name",
        data: null,
        error: "You already have a workspace with this name",
      });
    }

    // Create new workspace
    const workspace = workspaceRepository.create({
      name: name.trim(),
      description: description?.trim() || null,
      industry: industry?.trim() || null,
      address: address?.trim() || null,
      phone: phone?.trim() || null,
      email: email?.trim() || null,
      website: website?.trim() || null,
      inviteCode: generateInviteCode(),
      ownerId: userId,
      members: [user], // ✅ owner also in members
    });

    await workspaceRepository.save(workspace);

    // Update user if first time creating workspace
    user.userType = "owner";
    user.isOnboarded = true;
    user.workspaces = [workspace];
    await userRepository.save(user);

    res.status(201).json({
      message: "Workspace created successfully",
      data: {
        id: workspace.id,
        name: workspace.name,
        description: workspace.description,
        industry: workspace.industry,
        address: workspace.address,
        phone: workspace.phone,
        email: workspace.email,
        website: workspace.website,
        members: workspace.members.map((m) => ({
          id: m.id,
          email: m.email,
          firstName: m.firstName,
          lastName: m.lastName,
        })),
        isActive: workspace.isActive,
        createdAt: workspace.createdAt,
      },
      error: false,
    });
  } catch (err) {
    console.error("Error creating workspace:", err);
    res.status(500).json({
      message: "Error creating workspace",
      data: null,
      error: err.message,
    });
  }
};

// Get workspace details
const getWorkspaceById = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    const workspaceRepository = AppDataSource.getRepository(Workspace);
    const workspace = await workspaceRepository.findOne({
      where: { id: workspaceId },
      relations: ["members", "storerooms"],
    });

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
        data: null,
        error: "Workspace not found",
      });
    }

    // Check if user has access to this workspace (owner for now)
    if (!canManageWorkspace(req.user, workspace)) {
      return res.status(403).json({
        message: "Only workspace owners or admins can see workspace details",
        data: null,
        error: "Access denied",
      });
    }

    res.status(200).json({
      message: "Workspace fetched",
      data: {
        workspace: {
          id: workspace.id,
          name: workspace.name,
          description: workspace.description,
          industry: workspace.industry,
          address: workspace.address,
          phone: workspace.phone,
          email: workspace.email,
          website: workspace.website,
          isActive: workspace.isActive,
          members: workspace.members,
          storerooms: workspace.storerooms,
          inviteCode: workspace.inviteCode,
          invitedMembers: workspace.invitedMembers,
          createdAt: workspace.createdAt,
          updatedAt: workspace.updatedAt,
        },
      },
      error: false,
    });
  } catch (err) {
    console.error("Error fetching workspace:", err);
    res.status(500).json({
      message: "Error fetching workspace",
      data: null,
      error: err.message,
    });
  }
};

// Update workspace
const updateWorkspace = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const {
      name,
      description,
      industry,
      address,
      phone,
      email,
      website,
      inviteCode,
    } = req.body;
    const userId = req.user.id;

    const workspaceRepository = AppDataSource.getRepository(Workspace);
    const workspace = await workspaceRepository.findOne({
      where: { id: workspaceId },
    });

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
        data: null,
        error: "Workspace not found",
      });
    }

    // Check if user is the owner
    if (!canManageWorkspace(req.user, workspace)) {
      return res.status(403).json({
        message: "Only workspace owners or admins can update workspace details",
        data: null,
        error: "Access denied",
      });
    }

    // Validation
    if (name && name.trim().length === 0) {
      return res.status(400).json({
        message: "Workspace name cannot be empty",
        data: null,
        error: "Workspace name cannot be empty",
      });
    }

    // Check if new name conflicts with existing workspace
    if (name && name.trim() !== workspace.name) {
      const existingWorkspace = await workspaceRepository.findOne({
        where: {
          name: name.trim(),
          ownerId: userId,
          id: workspaceId, // Exclude current workspace
        },
      });

      if (existingWorkspace) {
        return res.status(400).json({
          message: "You already have a workspace with this name",
          data: null,
          error: "You already have a workspace with this name",
        });
      }
    }

    // Update fields
    if (name) workspace.name = name.trim();
    if (description !== undefined)
      workspace.description = description?.trim() || null;
    if (industry !== undefined) workspace.industry = industry?.trim() || null;
    if (address !== undefined) workspace.address = address?.trim() || null;
    if (phone !== undefined) workspace.phone = phone?.trim() || null;
    if (email !== undefined) workspace.email = email?.trim() || null;
    if (website !== undefined) workspace.website = website?.trim() || null;
    if (inviteCode !== undefined)
      workspace.inviteCode = inviteCode?.trim() || null;

    await workspaceRepository.save(workspace);

    res.status(200).json({
      message: "Workspace updated successfully",
      data: {
        workspace: {
          id: workspace.id,
          name: workspace.name,
          description: workspace.description,
          industry: workspace.industry,
          address: workspace.address,
          phone: workspace.phone,
          email: workspace.email,
          website: workspace.website,
          inviteCode: workspace.inviteCode,
          updatedAt: workspace.updatedAt,
        },
      },
      error: false,
    });
  } catch (err) {
    console.error("Error updating workspace:", err);
    res.status(500).json({
      message: "Error updating workspace",
      data: null,
      error: err.message,
    });
  }
};

// Delete workspace
const deleteWorkspace = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role; // assuming role is attached to req.user

    const workspaceRepository = AppDataSource.getRepository(Workspace);

    const workspace = await workspaceRepository.findOne({
      where: { id: workspaceId },
    });

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
        data: null,
        error: "Workspace not found",
      });
    }

    // Check if user is owner OR admin
    if (!canManageWorkspace(req.user, workspace)) {
      return res.status(403).json({
        message: "Only workspace owners or admins can deletee workspaces",
        data: null,
        error: "Access denied",
      });
    }

    // Delete the workspace
    await workspaceRepository.remove(workspace);

    res.status(20).json({
      message: "Workspace deleted successfully",
      data: null,
      error: false,
    });
  } catch (err) {
    console.error("Error deleting workspace:", err);
    res.status(500).json({
      message: "Error deleting workspace",
      data: null,
      error: err.message,
    });
  }
};

const addUserToWorkspace = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { emails, userRole } = req.body; // expecting array of emails

    if (!Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({
        message: "Please provide at least one email",
        data: null,
        error: "Invalid email list",
      });
    }

    const workspaceRepo = AppDataSource.getRepository("Workspace");
    const workspace = await workspaceRepo.findOne({
      where: { id: workspaceId },
      relations: ["members"],
    });

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
        data: null,
        error: "Workspace not found",
      });
    }

    if (!canManageWorkspace(req.user, workspace)) {
      return res.status(400).json({
        message: "Only workspace owners or admins can invite members",
        data: null,
        error: "Access denied",
      });
    }

    if (!Array.isArray(workspace.invitedMembers)) {
      workspace.invitedMembers = [];
    }

    const invitedResults = [];

    for (const email of emails) {
      // Skip if owner
      if (email === req.user.email) {
        invitedResults.push({ email, status: "owner_skip" });
        continue;
      }

      // Skip if already a member
      const isAlreadyMember = workspace.members.some(
        (member) => member.email === email
      );
      if (isAlreadyMember) {
        invitedResults.push({ email, status: "already_member" });
        continue;
      }

      // Skip if already invited
      const isAlreadyInvited = workspace.invitedMembers.some(
        (inv) => inv.email === email
      );
      if (isAlreadyInvited) {
        invitedResults.push({ email, status: "already_invited" });
        continue;
      }

      // Send email
      await sendWorkspaceInvitationEmail(
        email,
        workspace.name,
        `${req.user.firstName} ${req.user.lastName}` || req.user.email,
        workspace.inviteCode,
        userRole
      );

      // Add to invitedMembers as object
      workspace.invitedMembers.push({ email, role: userRole });
      invitedResults.push({ email, status: "invited" });
    }

    await workspaceRepo.save(workspace);

    res.status(200).json({
      message: "Invitation process completed",
      data: invitedResults,
      error: false,
    });
  } catch (err) {
    console.error("Error inviting members:", err);
    res.status(500).json({
      message: "User(s) not added to workspace",
      data: null,
      error: err.message,
    });
  }
};

const removeUserFromWorkspace = async (req, res) => {
  try {
    const actingUserId = req.user.id;
    const { workspaceId, memberId } = req.params;

    const workspaceRepository = AppDataSource.getRepository(Workspace);
    const userRepository = AppDataSource.getRepository(User);

    const workspace = await workspaceRepository.findOne({
      where: { id: workspaceId },
      relations: ["members"],
    });

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
        data: null,
        error: "Workspace not found",
      });
    }

    // Find the acting user inside the workspace
    const actingUser = workspace.members.find((m) => m.id === actingUserId);
    const targetUser = workspace.members.find((m) => m.id === memberId);

    if (!actingUser) {
      return res.status(403).json({
        message: "You are not part of this workspace",
        data: null,
        error: "Access denied",
      });
    }

    if (!targetUser) {
      return res.status(404).json({
        message: "User not found in workspace",
        data: null,
        error: "User not found in workspace",
      });
    }

    // Prevent removing yourself as owner
    if (actingUserId === memberId && actingUser.role === "owner") {
      return res.status(400).json({
        message: "Owner cannot remove themselves from the workspace",
        data: null,
        error: "Cannot remove owner",
      });
    }

    // Permission rules
    if (actingUser.role === "owner") {
      // owner can remove anyone
    } else if (actingUser.role === "admin") {
      // admin can only remove technicians
      if (targetUser.role !== "technician") {
        return res.status(403).json({
          message: "Admins can only remove technicians",
          data: null,
          error: "Access denied",
        });
      }
    } else {
      // any other role cannot remove
      return res.status(403).json({
        message: "You do not have permission to remove this member",
        data: null,
        error: "You do not have permission to remove this member",
      });
    }

    // Remove the member
    workspace.members = workspace.members.filter(
      (user) => user.id !== memberId
    );
    await workspaceRepository.save(workspace);

    res.status(200).json({
      message: `User ${targetUser.email} removed from workspace`,
      data: { memberId },
      error: false,
    });
  } catch (err) {
    console.error("Error removing user from workspace:", err);
    res.status(500).json({
      message: "Error removing user from workspace",
      data: null,
      error: err.message,
    });
  }
};

const removeInvitedMemberFromWorkspace = async (req, res) => {
  try {
    const { workspaceId, email } = req.params;

    const workspaceRepository = AppDataSource.getRepository(Workspace);

    const workspace = await workspaceRepository.findOne({
      where: { id: workspaceId },
      relations: ["members"],
    });

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
        data: null,
        error: "Workspace not found",
      });
    }

    if (!canManageWorkspace(req.user, workspace)) {
      return res.status(403).json({
        message: "Only workspace owners or admins can remove invited members",
        data: null,
        error: "Access denied",
      });
    }

    // Prevent removing the workspace owner by email
    if (email === req.user.email) {
      return res.status(400).json({
        message: "Cannot remove yourself as owner",
        data: null,
        error: "Cannot remove owner of the workspace",
      });
    }

    // Check if the user is actually invited
    const isInvited = workspace.invitedMembers?.some(
      (inv) => inv.email === email
    );

    if (!isInvited) {
      return res.status(404).json({
        message: "User not found in invited members",
        data: null,
        error: "User not found in invited members",
      });
    }

    // Remove from invitedMembers
    workspace.invitedMembers = workspace.invitedMembers.filter(
      (inv) => inv.email !== email
    );

    await workspaceRepository.save(workspace);

    res.status(200).json({
      message: "Invited member removed successfully",
      data: { email },
      error: false,
    });
  } catch (err) {
    console.error("Error removing invited member from workspace:", err);
    res.status(500).json({
      message: "Error removing invited member from workspace",
      data: null,
      error: err.message,
    });
  }
};

const assignUserType = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { userId, type } = req.body;

    console.log("1\n\n\n\n");
    const workspaceRepo = AppDataSource.getRepository("Workspace");
    const workspace = await workspaceRepo.findOne({
      where: { id: workspaceId },
      relations: ["members"],
    });

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
        data: null,
        error: "Workspace not found",
      });
    }

    if (!canManageWorkspace(req.user, workspace)) {
      return res.status(400).json({
        message: "Only workspace owners or admins can assign user types",
        data: null,
        error: "Access denied",
      });
    }

    if (userId === req.user.id) {
      return res.status(400).json({
        message: "Cannot assign user type to owner",
        data: null,
        error: "Cannot assign user type to owner",
      });
    }

    if (type !== "technician" && type !== "admin") {
      return res.status(400).json({
        message: "Invalid user type",
        data: null,
        error: "Invalid user type",
      });
    }

    const userRepo = AppDataSource.getRepository("User");
    const user = await userRepo.findOne({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        data: null,
        error: "User not found",
      });
    }
    if (user.userType !== type) {
      user.userType = type;
      await userRepo.save(user);
    }

    res.status(200).json({
      message: "User type updated successfully",
      data: null,
      error: false,
    });
  } catch (err) {
    console.error("Error assigning user type:", err);
    res.status(500).json({
      message: "Error assigning user type",
      data: null,
      error: err.message,
    });
  }
};

const getWorkspaceMembers = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const workspaceRepo = AppDataSource.getRepository("Workspace");

    const workspace = await workspaceRepo.findOne({
      where: { id: workspaceId },
      relations: ["members"],
    });

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
        data: null,
        error: "Workspace not found",
      });
    }

    if (!canManageWorkspace(req.user, workspace)) {
      return res.status(400).json({
        message: "Only workspace owners or admins can assign user types",
        data: null,
        error: "Access denied",
      });
    }

    res.status(200).json({
      message: "Workspace members retrieved successfully",
      data: {
        members: workspace.members,
        invitedMembers: workspace.invitedMembers,
      },
      error: false,
    });
  } catch (err) {
    console.error("Error getting workspace members:", err);
    res.status(500).json({
      message: "Error getting workspace members",
      data: null,
      error: err.message,
    });
  }
};

const getWorkspaceStorerooms = async (req, res) => {
  try {
    const user = req.user;
    const { search, type } = req.query;
    const workspace = user?.workspace;

    // Extract pagination params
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

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
        data: null,
        error: "Workspace not found",
      });
    }

    if (!canManageWorkspace(req.user, workspace)) {
      return res.status(403).json({
        message: "Only workspace owners or admins can view storerooms",
        data: null,
        error: "Access denied",
      });
    }

    // Use Storeroom repository for database-level filtering, sorting, and pagination
    const storeroomRepository = AppDataSource.getRepository(Storeroom);

    // Build query conditions
    const whereConditions = { workspaceId: workspace.id };
    const queryBuilder = storeroomRepository.createQueryBuilder("storeroom");

    queryBuilder.where("storeroom.workspaceId = :workspaceId", { workspaceId: workspace.id });

    // Apply search filter
    if (search) {
      const searchTerm = `%${search.trim()}%`;
      queryBuilder.andWhere(
        "(LOWER(storeroom.name) LIKE LOWER(:search) OR " +
        "LOWER(storeroom.description) LIKE LOWER(:search) OR " +
        "LOWER(storeroom.location) LIKE LOWER(:search))",
        { search: searchTerm }
      );
    }

    // Apply type filter
    if (type) {
      queryBuilder.andWhere("LOWER(storeroom.type) LIKE LOWER(:type)", {
        type: `%${type.trim()}%`
      });
    }

    // Default sorting by createdAt (newest first)
    queryBuilder.orderBy("storeroom.createdAt", "DESC");

    // Get total count for pagination
    const totalCount = await queryBuilder.getCount();
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    // Apply pagination
    const paginatedStorerooms = await queryBuilder
      .skip(skip)
      .take(limit)
      .getMany();

    res.status(200).json({
      message: "Workspace storerooms retrieved successfully",
      data: {
        storerooms: paginatedStorerooms,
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
          type: type || null,
        },
      },
      error: false,
    });
  } catch (err) {
    console.error("Error getting workspace storerooms:", err);
    res.status(500).json({
      message: "Error getting workspace storerooms",
      data: null,
      error: err.message,
    });
  }
};

module.exports = {
  createWorkspace,
  getWorkspaceById,
  updateWorkspace,
  deleteWorkspace,
  addUserToWorkspace,
  removeUserFromWorkspace,
  removeInvitedMemberFromWorkspace,
  assignUserType,
  getWorkspaceMembers,
  getWorkspaceStorerooms,
};
