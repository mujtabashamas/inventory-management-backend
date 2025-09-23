const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { AppDataSource } = require("../services/postgres.service");
const User = require("../entities/user.entity");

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
      relations: ["workspaces"],
    });

    if (!user) {
      return res
        .status(404)
        .json({
          message: "User not found",
          data: null,
          error: "User not found",
        });
    }

    res
      .status(200)
      .json({ message: "User data fetched", data: user, error: false });
  } catch (err) {
    console.error("Error fetching user profile:", err);
    res
      .status(500)
      .json({ message: "User not fetched", data: null, error: err.message });
  }
};

// Update user profile (need to work on this)
const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { firstName, lastName, phone, email, bio, dateOfBirth, address } =
      req.body;

    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({
      where: { id: userId },
      relations: ["workspaces"],
    });

    if (!user) {
      return res
        .status(404)
        .json({
          message: "User not found",
          data: null,
          error: "User not found",
        });
    }

    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone) user.phone = phone;
    if (email) user.email = email;
    if (bio) user.bio = bio;
    if (dateOfBirth) user.dateOfBirth = dateOfBirth;
    if (address) user.address = address;

    await userRepository.save(user);

    res.status(200).json({
      message: "Profile updated successfully",
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          bio: user.bio,
          dateOfBirth: user.dateOfBirth,
          address: user.address,
          isOnboarded: user.isOnboarded,
          workspaces: user.workspaces,
        },
      },
      error: false,
    });
  } catch (err) {
    console.error("Error updating profile:", err);
    res
      .status(500)
      .json({ message: "Profile not updated", data: null, error: err.message });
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
      return res
        .status(404)
        .json({
          message: "User not found",
          data: null,
          error: "User not found",
        });
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(
      currentPassword,
      user.password
    );
    if (!isValidPassword) {
      return res.status(400).json({
        message: "Incorrect password",
        data: null,
        error: "Incorrect password",
      });
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedNewPassword;
    await userRepository.save(user);

    res.status(200).json({
      message: "Password changed successfully",
      data: null,
      error: false,
    });
  } catch (err) {
    console.error("Error changing password:", err);
    res.status(500).json({
      message: "Error changing password",
      data: null,
      error: err.message,
    });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
};
