const { AppDataSource } = require('../services/postgres.service');
const User = require('../entities/user.entity');
const Workspace = require('../entities/workspace.entity');
const WorkspaceInvitation = require('../entities/workspaceInvitation.entity');

// Create a new workspace (user becomes owner)
const createWorkspace = async (req, res) => {
  try {
    const { name, description, industry, address, phone, email, website } = req.body;
    const userId = req.user.id;

    // Validation
    if (!name || name.trim().length === 0) {
      return res.status(400).json({
        error: 'Workspace name is required'
      });
    }

    const workspaceRepository = AppDataSource.getRepository(Workspace);
    const userRepository = AppDataSource.getRepository(User);

    // Check if workspace name already exists for this user
    const existingWorkspace = await workspaceRepository.findOne({
      where: {
        name: name.trim(),
        ownerId: userId
      }
    });

    if (existingWorkspace) {
      return res.status(400).json({
        error: 'You already have a workspace with this name'
      });
    }

    // Create the workspace
    const workspace = workspaceRepository.create({
      name: name.trim(),
      description: description?.trim() || null,
      industry: industry?.trim() || null,
      address: address?.trim() || null,
      phone: phone?.trim() || null,
      email: email?.trim() || null,
      website: website?.trim() || null,
      ownerId: userId
    });

    await workspaceRepository.save(workspace);

    // Update user's userType to 'owner' if they're not already an owner
    const user = await userRepository.findOne({ where: { id: userId } });
    if (user.userType !== 'owner') {
      user.userType = 'owner';
      user.isOnboarded = true;
      await userRepository.save(user);
    }

    res.status(201).json({
      message: 'Workspace created successfully',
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
        createdAt: workspace.createdAt
      }
    });
  } catch (error) {
    console.error('Error creating workspace:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get user's workspaces (owned and member)
const getUserWorkspaces = async (req, res) => {
  try {
    const userId = req.user.id;
    const workspaceRepository = AppDataSource.getRepository(Workspace);

    // Get owned workspaces
    const ownedWorkspaces = await workspaceRepository.find({
      where: { ownerId: userId },
      order: { createdAt: 'DESC' }
    });

    // For now, we'll just return owned workspaces
    // Later we can add member workspaces when we implement the many-to-many relationship
    res.json({
      workspaces: ownedWorkspaces.map(workspace => ({
        id: workspace.id,
        name: workspace.name,
        description: workspace.description,
        industry: workspace.industry,
        isActive: workspace.isActive,
        role: 'owner',
        createdAt: workspace.createdAt
      }))
    });
  } catch (error) {
    console.error('Error fetching user workspaces:', error);
    res.status(500).json({ error: 'Internal server error' });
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
      relations: ['owner']
    });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    // Check if user has access to this workspace (owner for now)
    if (workspace.ownerId !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({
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
        owner: {
          id: workspace.owner.id,
          email: workspace.owner.email,
          firstName: workspace.owner.firstName,
          lastName: workspace.owner.lastName
        },
        createdAt: workspace.createdAt,
        updatedAt: workspace.updatedAt
      }
    });
  } catch (error) {
    console.error('Error fetching workspace:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Update workspace
const updateWorkspace = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { name, description, industry, address, phone, email, website } = req.body;
    const userId = req.user.id;

    const workspaceRepository = AppDataSource.getRepository(Workspace);
    const workspace = await workspaceRepository.findOne({
      where: { id: workspaceId }
    });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    // Check if user is the owner
    if (workspace.ownerId !== userId) {
      return res.status(403).json({ error: 'Only workspace owners can update workspace details' });
    }

    // Validation
    if (name && name.trim().length === 0) {
      return res.status(400).json({ error: 'Workspace name cannot be empty' });
    }

    // Check if new name conflicts with existing workspace
    if (name && name.trim() !== workspace.name) {
      const existingWorkspace = await workspaceRepository.findOne({
        where: {
          name: name.trim(),
          ownerId: userId,
          id: workspaceId // Exclude current workspace
        }
      });

      if (existingWorkspace) {
        return res.status(400).json({
          error: 'You already have a workspace with this name'
        });
      }
    }

    // Update fields
    if (name) workspace.name = name.trim();
    if (description !== undefined) workspace.description = description?.trim() || null;
    if (industry !== undefined) workspace.industry = industry?.trim() || null;
    if (address !== undefined) workspace.address = address?.trim() || null;
    if (phone !== undefined) workspace.phone = phone?.trim() || null;
    if (email !== undefined) workspace.email = email?.trim() || null;
    if (website !== undefined) workspace.website = website?.trim() || null;

    await workspaceRepository.save(workspace);

    res.json({
      message: 'Workspace updated successfully',
      workspace: {
        id: workspace.id,
        name: workspace.name,
        description: workspace.description,
        industry: workspace.industry,
        address: workspace.address,
        phone: workspace.phone,
        email: workspace.email,
        website: workspace.website,
        updatedAt: workspace.updatedAt
      }
    });
  } catch (error) {
    console.error('Error updating workspace:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Delete workspace
const deleteWorkspace = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role; // assuming role is attached to req.user

    const workspaceRepository = AppDataSource.getRepository(Workspace);
    const invitationRepository = AppDataSource.getRepository(WorkspaceInvitation);

    const workspace = await workspaceRepository.findOne({
      where: { id: workspaceId }
    });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    // Check if user is owner OR admin
    if (workspace.ownerId !== userId && userRole !== 'admin') {
      return res.status(403).json({ error: 'Only workspace owners or admins can delete workspaces' });
    }

    // Delete related invitations first
    await invitationRepository.delete({ workspace: { id: workspaceId } });

    // Delete the workspace
    await workspaceRepository.remove(workspace);

    res.json({ message: 'Workspace deleted successfully' });
  } catch (error) {
    console.error('Error deleting workspace:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Toggle workspace active status
const toggleWorkspaceStatus = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const userId = req.user.id;

    const workspaceRepository = AppDataSource.getRepository(Workspace);
    const workspace = await workspaceRepository.findOne({
      where: { id: workspaceId }
    });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    // Check if user is the owner
    if (workspace.ownerId !== userId) {
      return res.status(403).json({ error: 'Only workspace owners can change workspace status' });
    }

    workspace.isActive = !workspace.isActive;
    await workspaceRepository.save(workspace);

    res.json({
      message: `Workspace ${workspace.isActive ? 'activated' : 'deactivated'} successfully`,
      workspace: {
        id: workspace.id,
        name: workspace.name,
        isActive: workspace.isActive
      }
    });
  } catch (error) {
    console.error('Error toggling workspace status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get workspace statistics
const getWorkspaceStats = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const userId = req.user.id;

    const workspaceRepository = AppDataSource.getRepository(Workspace);
    const invitationRepository = AppDataSource.getRepository(WorkspaceInvitation);

    const workspace = await workspaceRepository.findOne({
      where: { id: workspaceId }
    });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    // Check if user has access to this workspace
    if (workspace.ownerId !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get invitation statistics
    const totalInvitations = await invitationRepository.count({
      where: { workspaceId }
    });

    const pendingInvitations = await invitationRepository.count({
      where: { workspaceId, status: 'pending' }
    });

    const acceptedInvitations = await invitationRepository.count({
      where: { workspaceId, status: 'accepted' }
    });

    res.json({
      stats: {
        totalInvitations,
        pendingInvitations,
        acceptedInvitations,
        totalMembers: acceptedInvitations + 1, // +1 for owner
        workspaceAge: Math.floor((new Date() - new Date(workspace.createdAt)) / (1000 * 60 * 60 * 24)) // days
      }
    });
  } catch (error) {
    console.error('Error fetching workspace stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get workspace invitations (for specific workspace)
const getWorkspaceInvitations = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const ownerId = req.user.id;

    const workspaceRepository = AppDataSource.getRepository(Workspace);
    const invitationRepository = AppDataSource.getRepository(WorkspaceInvitation);

    // Verify workspace exists and user is the owner
    const workspace = await workspaceRepository.findOne({
      where: { id: workspaceId, ownerId }
    });

    if (!workspace) {
      return res.status(403).json({
        error: 'Access denied. You are not the owner of this workspace.'
      });
    }

    const invitations = await invitationRepository.find({
      where: { workspaceId },
      relations: ['invitedBy', 'acceptedBy'],
      order: { createdAt: 'DESC' }
    });

    res.json({
      invitations: invitations.map(inv => ({
        id: inv.id,
        email: inv.email,
        role: inv.role,
        status: inv.status,
        expiresAt: inv.expiresAt,
        acceptedAt: inv.acceptedAt,
        createdAt: inv.createdAt,
        invitedBy: {
          id: inv.invitedBy.id,
          email: inv.invitedBy.email,
          firstName: inv.invitedBy.firstName,
          lastName: inv.invitedBy.lastName
        },
        acceptedBy: inv.acceptedBy ? {
          id: inv.acceptedBy.id,
          email: inv.acceptedBy.email,
          firstName: inv.acceptedBy.firstName,
          lastName: inv.acceptedBy.lastName
        } : null
      }))
    });
  } catch (error) {
    console.error('Error fetching workspace invitations:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = {
  createWorkspace,
  getUserWorkspaces,
  getWorkspaceById,
  updateWorkspace,
  deleteWorkspace,
  toggleWorkspaceStatus,
  getWorkspaceStats,
  getWorkspaceInvitations
};