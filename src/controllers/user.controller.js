const { AppDataSource } = require("../services/postgres.service");
const User = require("../entities/user.entity");
const CONSTANTS = require("../constants");

const getProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        data: false,
        error: "User not found"
      });
    }

    res.status(200).json({
      message: "Profile fetched successfully",
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          bio: user.bio,
          avatar: user.avatar,
          phone: user.phone,
          dateOfBirth: user.dateOfBirth,
          address: user.address,
          preferences: user.preferences,
          isPublic: user.isPublic
        }
      },
      error: null
    });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { firstName, lastName, bio, phone, dateOfBirth, address, preferences, isPublic } = req.body;

    const userRepository = AppDataSource.getRepository(User);

    // Find user
    const user = await userRepository.findOne({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        data: false,
        error: "User not found"
      });
    }

    // Update user fields
    if (firstName !== undefined) user.firstName = firstName;
    if (lastName !== undefined) user.lastName = lastName;
    if (bio !== undefined) user.bio = bio;
    if (phone !== undefined) user.phone = phone;
    if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth;
    if (address !== undefined) user.address = address;
    if (preferences !== undefined) user.preferences = preferences;
    if (isPublic !== undefined) user.isPublic = isPublic;

    const updatedUser = await userRepository.save(user);

    res.status(200).json({
      message: "Profile updated successfully",
      data: {
        user: {
          id: updatedUser.id,
          email: updatedUser.email,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          bio: updatedUser.bio,
          avatar: updatedUser.avatar,
          phone: updatedUser.phone,
          dateOfBirth: updatedUser.dateOfBirth,
          address: updatedUser.address,
          preferences: updatedUser.preferences,
          isPublic: updatedUser.isPublic
        }
      },
      error: null
    });
  } catch (error) {
    next(error);
  }
};

const getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search } = req.query;

    const userRepository = AppDataSource.getRepository(User);

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    let queryBuilder = userRepository.createQueryBuilder("user")
      .where("user.isPublic = :isPublic", { isPublic: true })
      .andWhere("user.isActive = :isActive", { isActive: true });

    if (search) {
      queryBuilder = queryBuilder.andWhere(
        "(user.firstName ILIKE :search OR user.lastName ILIKE :search)",
        { search: `%${search}%` }
      );
    }

    const [users, total] = await queryBuilder
      .skip(skip)
      .take(limitNum)
      .orderBy("user.createdAt", "DESC")
      .getManyAndCount();

    // Remove sensitive data
    const publicUsers = users.map(user => ({
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      bio: user.bio,
      avatar: user.avatar,
      createdAt: user.createdAt
    }));

    res.status(200).json({
      message: "Users fetched successfully",
      data: {
        users: publicUsers,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
          hasNext: pageNum * limitNum < total,
          hasPrev: pageNum > 1
        }
      },
      error: null
    });
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({
      where: { id }
    });

    if (!user || !user.isActive) {
      return res.status(404).json({
        message: "User not found",
        data: false,
        error: "User not found"
      });
    }

    // Only return public profiles or own profile
    if (!user.isPublic && user.id !== req.user.id) {
      return res.status(403).json({
        message: "Profile is private",
        data: false,
        error: "Profile is private"
      });
    }

    const userData = {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      bio: user.bio,
      role: user.role,
      avatar: user.avatar,
      createdAt: user.createdAt
    };

    // Add sensitive data only for own profile
    if (user.id === req.user.id) {
      userData.email = user.email;
      userData.phone = user.phone;
      userData.dateOfBirth = user.dateOfBirth;
      userData.address = user.address;
      userData.preferences = user.preferences;
      userData.isPublic = user.isPublic;
    }

    res.status(200).json({
      message: "User fetched successfully",
      data: {
        user: userData
      },
      error: null
    });
  } catch (error) {
    next(error);
  }
};

const deleteProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const userRepository = AppDataSource.getRepository(User);

    const user = await userRepository.findOne({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        data: false,
        error: "User not found"
      });
    }

    // Soft delete by setting isActive to false
    user.isActive = false;
    await userRepository.save(user);

    res.status(200).json({
      message: "Profile deleted successfully",
      data: {
        userId
      },
      error: null
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  getUsers,
  getUserById,
  deleteProfile
};