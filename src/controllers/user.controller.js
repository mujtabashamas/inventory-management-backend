const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { AppDataSource } = require("../services/postgres.service");
const User = require("../entities/user.entity");
const { sendWorkspaceInvitationEmail } = require("../services/email.service");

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
      relations: ["owner", "members"],
    });

    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found" });
    }

    // Check if user is the owner
    if (email === req.user.email) {
      return res
        .status(400)
        .json({ message: "User is already the owner of this workspace" });
    }

    // Check if user is already a member
    const isAlreadyMember = workspace.members.some(
      (member) => member.email === email
    );
    if (isAlreadyMember) {
      return res
        .status(400)
        .json({ message: "User is already a member of this workspace" });
    }

    // ✅ normalize invitedMembers
    if (!workspace.invitedMembers) {
      workspace.invitedMembers = [];
    }

    // check if email is invitemembers or not
    const isAlreadyInvited = workspace.invitedMembers.some(
      (invitedMember) => invitedMember.email === email
    );
    if (isAlreadyInvited) {
      return res
        .status(400)
        .json({ message: "User is already invited to this workspace" });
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
      invitedEmail: email,
      workspace: { id: workspace.id, name: workspace.name },
    });
  } catch (error) {
    console.error("Error fetching workspace:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Accept workspace invitation(need to work on this)
const acceptWorkspaceInvitation = async (req, res) => {
  // try {
  //   const { token } = req.params;
  //   const userId = req.user.id;
  //   const userRepository = AppDataSource.getRepository(User);
  //   const workspaceRepository = AppDataSource.getRepository(Workspace);
  //   const invitationRepository = AppDataSource.getRepository(WorkspaceInvitation);
  //   // Find the invitation
  //   const invitation = await invitationRepository.findOne({
  //     where: {
  //       invitationToken: token,
  //       status: 'pending'
  //     },
  //     relations: ['invitedBy']
  //   });
  //   if (!invitation || invitation.expiresAt <= new Date()) {
  //     return res.status(404).json({
  //       error: 'Invalid or expired invitation token'
  //     });
  //   }
  //   // Get workspace details
  //   const workspace = await workspaceRepository.findOne({
  //     where: { id: invitation.workspaceId }
  //   });
  //   if (!workspace) {
  //     return res.status(404).json({
  //       error: 'Workspace not found'
  //     });
  //   }
  //   // Check if the user's email matches the invitation
  //   const user = await userRepository.findOne({ where: { id: userId } });
  //   if (user.email !== invitation.email) {
  //     return res.status(403).json({
  //       error: 'This invitation was sent to a different email address'
  //     });
  //   }
  //   // Update invitation status
  //   invitation.status = 'accepted';
  //   invitation.acceptedAt = new Date();
  //   invitation.acceptedById = userId;
  //   await invitationRepository.save(invitation);
  //   // Update user role and permissions if specified
  //   if (invitation.role && invitation.role !== user.role) {
  //     user.role = invitation.role;
  //   }
  //   if (invitation.permissions && Object.keys(invitation.permissions).length > 0) {
  //     user.permissions = { ...user.permissions, ...invitation.permissions };
  //   }
  //   await userRepository.save(user);
  //   res.json({
  //     message: 'Invitation accepted successfully',
  //     workspace: {
  //       id: workspace.id,
  //       name: workspace.name,
  //       description: workspace.description
  //     },
  //     role: invitation.role
  //   });
  // } catch (error) {
  //   console.error('Error accepting workspace invitation:', error);
  //   res.status(500).json({ error: 'Internal server error' });
  // }
};

// Get user profile
const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRepository = AppDataSource.getRepository(User);

    const user = await userRepository.findOne({
      where: { id: userId },
      select: [
        "id",
        "email",
        "firstName",
        "lastName",
        "phone",
        "role",
        "userType",
        "isActive",
        "isVerified",
        "createdAt",
      ],
      relations: ["workspaces", "ownedWorkspace"],
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({ user });
  } catch (error) {
    console.error("Error fetching user profile:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Update user profile (need to work on this)
const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { firstName, lastName, phone } = req.body;

    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({ where: { id: userId } });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone) user.phone = phone;

    await userRepository.save(user);

    res.json({
      message: "Profile updated successfully",
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        isOnboarded: user.isOnboarded,
      },
    });
  } catch (error) {
    console.error("Error updating profile:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Change password
const changePassword = async (req, res) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({ where: { id: userId } });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(
      currentPassword,
      user.password
    );
    if (!isValidPassword) {
      return res.status(400).json({ error: "Current password is incorrect" });
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedNewPassword;
    await userRepository.save(user);

    res.json({ message: "Password changed successfully" });
  } catch (error) {
    console.error("Error changing password:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Cancel workspace invitation (need to work on this)
const cancelWorkspaceInvitation = async (req, res) => {
  // try {
  //   const { workspaceId, invitationId } = req.params;
  //   const ownerId = req.user.id;
  //   const workspaceRepository = AppDataSource.getRepository(Workspace);
  //   const invitationRepository = AppDataSource.getRepository(WorkspaceInvitation);
  //   // Verify workspace exists and user is the owner
  //   const workspace = await workspaceRepository.findOne({
  //     where: { id: workspaceId, ownerId }
  //   });
  //   if (!workspace) {
  //     return res.status(403).json({
  //       error: 'Access denied. You are not the owner of this workspace.'
  //     });
  //   }
  //   const invitation = await invitationRepository.findOne({
  //     where: {
  //       id: invitationId,
  //       workspaceId,
  //       status: 'pending'
  //     }
  //   });
  //   if (!invitation) {
  //     return res.status(404).json({
  //       error: 'Invitation not found or already processed'
  //     });
  //   }
  //   invitation.status = 'cancelled';
  //   await invitationRepository.save(invitation);
  //   res.json({ message: 'Invitation cancelled successfully' });
  // } catch (error) {
  //   console.error('Error cancelling workspace invitation:', error);
  //   res.status(500).json({ error: 'Internal server error' });
  // }
};

module.exports = {
  addUserToWorkspace,
  acceptWorkspaceInvitation,
  getProfile,
  updateProfile,
  changePassword,
  cancelWorkspaceInvitation,
};
