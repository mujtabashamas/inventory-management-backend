const { AppDataSource } = require("../services/postgres.service");
const User = require("../entities/user.entity");
const Workspace = require("../entities/workspace.entity");
const { sendWorkspaceInvitationEmail } = require("../services/email.service");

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
    const { name, description, industry, address, phone, email, website } = req.body;
    const userId = req.user.id;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({
        message: "Workspace name is required",
        data: null,
        error: true,
      });
    }

    const workspaceRepository = AppDataSource.getRepository(Workspace);
    const userRepository = AppDataSource.getRepository(User);

    const user = await userRepository.findOne({
      where: { id: userId },
      relations: ["workspaces"]
    });

    if (!user) {
      return res.status(404).json({ message: "User not found", error: true });
    }

    // Check duplicate workspace by this owner
    const existingWorkspace = await workspaceRepository.findOne({
      where: { name: name.trim(), ownerId: userId }
    });

    if (existingWorkspace) {
      return res.status(400).json({
        message: "You already have a workspace with this name",
        data: null,
        error: true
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
      members: [user] // ✅ owner also in members
    });

    await workspaceRepository.save(workspace);

    // Update user if first time creating workspace
    if (user.userType !== "owner") {
      user.userType = "owner";
      user.isOnboarded = true;
      await userRepository.save(user);
    }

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
        createdAt: workspace.createdAt
      },
      error: false
    });
  } catch (err) {
    console.error("Error creating workspace:", err);
    res.status(500).json({
      message: "Error creating workspace",
      data: null,
      error: err.message
    });
  }
};

// Get workspace details
const getWorkspaceById = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const userId = req.user.id;

    const workspaceRepository = AppDataSource.getRepository(Workspace);
    const workspace = await workspaceRepository.findOne({
      where: { id: workspaceId },
      relations: ["members"],
    });

    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found", data: null, error: true });
    }

    // Check if user has access to this workspace (owner for now)
    if (workspace.ownerId !== userId) {
      return res.status(403).json({ message: "Access denied", data: null, error: true });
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
          members: workspace.members.map((m) => ({
            id: m.id,
            email: m.email,
            firstName: m.firstName,
            lastName: m.lastName,
          })),
          inviteCode: workspace.inviteCode,
          invitedMembers: workspace.invitedMembers,
          createdAt: workspace.createdAt,
          updatedAt: workspace.updatedAt,
        },
      },
      error: false
    });
  } catch (err) {
    console.error("Error fetching workspace:", err);
    res.status(500).json({
      message: "Error fetching workspace",
      data: null,
      error: err.message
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
      return res.status(404).json({ message: "Workspace not found", data: null, error: true });
    }

    // Check if user is the owner
    if (workspace.ownerId !== userId) {
      return res
        .status(403)
        .json({ message: "Only workspace owners can update workspace details", data: null, error: true });
    }

    // Validation
    if (name && name.trim().length === 0) {
      return res.status(400).json({ message: "Workspace name cannot be empty", data: null, error: true });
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
          data: null, error: true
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
        }
      },
      error: false
    });
  } catch (err) {
    console.error("Error updating workspace:", err);
    res.status(500).json({ message: "Error updating workspace", data: null, error: err.message });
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
      return res.status(404).json({ message: "Workspace not found", data: null, error: true });
    }

    // Check if user is owner OR admin
    if (workspace.ownerId !== userId && userRole !== "admin") {
      return res.status(403).json({
        message: "Only workspace owners or admins can delete workspaces",
        data: null,
        error: true
      });
    }

    // Delete the workspace
    await workspaceRepository.remove(workspace);

    res.status(20).json({ message: "Workspace deleted successfully", data: null, error: false });
  } catch (err) {
    console.error("Error deleting workspace:", err);
    res.status(500).json({ message: "Error deleting workspace", data: null, error: err.message });
  }
};

// Send workspace invitation
const addUserToWorkspace = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { email } = req.body;

    const workspaceRepo = AppDataSource.getRepository("Workspace");
    const userRepo = AppDataSource.getRepository("User");

    // load workspace with owner + members
    const workspace = await workspaceRepo.findOne({
      where: { id: workspaceId },
      relations: ["members"],
    });

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
        data: null, error: true
      });
    }

    // Check if user is the owner
    if (email === req.user.email) {
      return res
        .status(400)
        .json({ message: "User is already the owner of this workspace", data: null, error: true });
    }

    // Check if user is already a member
    const isAlreadyMember = workspace.members.some(
      (member) => member.email === email
    );
    if (isAlreadyMember) {
      return res
        .status(400)
        .json({ message: "User is already a member of this workspace", data: null, error: true });
    }

    // ✅ normalize invitedMembers
    if (!workspace.invitedMembers) {
      workspace.invitedMembers = [];
    }

    // check if email is invitemembers or not
    const isAlreadyInvited = workspace.invitedMembers.some(
      (invitedMember) => invitedMember === email
    );
    if (isAlreadyInvited) {
      return res
        .status(400)
        .json({ message: "User is already invited to this workspace", data: null, error: true });
    }

    await sendWorkspaceInvitationEmail(
      email,
      workspace.name,
      `${req.user.firstName} ${req.user.lastName}` || req.user.email,
      workspace.inviteCode
    );

    // add user to invitedMembers
    workspace.invitedMembers.push(email);
    await workspaceRepo.save(workspace);

    res.status(200).json({
      message: "Invitation sent successfully",
      data: {
        invitedEmail: email,
        workspace: { id: workspace.id, name: workspace.name }
      },
      error: false
    });
  } catch (err) {
    console.error("Error fetching workspace:", err);
    res.status(500).json({ message: "User not added to workspace", data: null, error: err.message });
  }
};

const removeUserFromWorkspace = async (req, res) => {
  try {
    const userId = req.user.id;
    const workspaceId = req.params.workspaceId;
    const { memberId } = req.body

    const userRepository = AppDataSource.getRepository(User);
    const workspaceRepository = AppDataSource.getRepository(Workspace);

    const workspace = await workspaceRepository.findOne({
      where: { id: workspaceId },
      relations: ["members"]
    });

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
        data: null,
        error: true
      });
    }

    // Check if user is the owner
    if (userId !== workspace.ownerId) {
      return res
        .status(400)
        .json({ message: "Access denied", data: null, error: true });
    }

    if (memberId === userId) {
      return res.status(400).json({ message: "Cannot remove owner of the workspace", data: null, error: true })
    }

    if (!workspace.members.some(user => user.id === memberId)) {
      return res.status(404).json({
        message: "User not found in workspace",
        data: null,
        error: true
      });
    }

    workspace.members = workspace.members.filter(user => user.id !== memberId);
    await workspaceRepository.save(workspace);

    res.status(200).json({
      message: "User removed from workspace",
      data: null,
      error: false
    });
  } catch (err) {
    console.error("Error removing user from workspace:", err);
    res.status(500).json({
      message: "Error removing user from workspace",
      data: null,
      error: err.message
    });
  }
};

const removeInvitedMemberFromWorkspace = async (req, res) => {
  try {
    const userId = req.user.id;
    const workspaceId = req.params.workspaceId;
    const { email } = req.body

    const userRepository = AppDataSource.getRepository(User);
    const workspaceRepository = AppDataSource.getRepository(Workspace);

    const workspace = await workspaceRepository.findOne({
      where: { id: workspaceId },
      relations: ["members"]
    });

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
        data: null,
        error: true
      });
    }

    // Check if user is the owner
    if (userId !== workspace.ownerId) {
      return res
        .status(400)
        .json({ message: "Access denied", data: null, error: true });
    }

    if (email === req.user.email) {
      return res.status(400).json({ message: "Cannot remove owner of the workspace", data: null, error: true })
    }

    if (!workspace.invitedMembers.some(user => user === email)) {
      return res.status(404).json({
        message: "User not found in workspace",
        data: null,
        error: true
      });
    }

    workspace.invitedMembers = workspace.invitedMembers.filter(user => user !== email);
    await workspaceRepository.save(workspace);

    res.status(200).json({
      message: "User removed from workspace",
      data: null,
      error: false
    });
  } catch (err) {
    console.error("Error removing user from workspace:", err);
    res.status(500).json({
      message: "Error removing user from workspace",
      data: null,
      error: err.message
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
  removeInvitedMemberFromWorkspace
};
