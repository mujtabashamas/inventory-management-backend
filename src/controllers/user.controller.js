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
      return res.status(CONSTANTS.HTTP_STATUS.NOT_FOUND).json({
        success: false,
        error: "User not found"
      });
    }

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          username: user.username,
          bio: user.bio,
          avatar: user.avatar,
          phone: user.phone,
          dateOfBirth: user.dateOfBirth,
          address: user.address,
          preferences: user.preferences,
          isPublic: user.isPublic
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { firstName, lastName, username, bio, phone, dateOfBirth, address, preferences, isPublic } = req.body;

    const userRepository = AppDataSource.getRepository(User);

    // Find user
    const user = await userRepository.findOne({
      where: { id: userId }
    });

    if (!user) {
      return res.status(CONSTANTS.HTTP_STATUS.NOT_FOUND).json({
        success: false,
        error: "User not found"
      });
    }

    // Check if username is taken by another user
    if (username && username !== user.username) {
      const existingUser = await userRepository.findOne({
        where: { username }
      });

      if (existingUser && existingUser.id !== user.id) {
        return res.status(CONSTANTS.HTTP_STATUS.CONFLICT).json({
          success: false,
          error: "Username is already taken"
        });
      }
    }

    // Update user fields
    if (firstName !== undefined) user.firstName = firstName;
    if (lastName !== undefined) user.lastName = lastName;
    if (username !== undefined) user.username = username;
    if (bio !== undefined) user.bio = bio;
    if (phone !== undefined) user.phone = phone;
    if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth;
    if (address !== undefined) user.address = address;
    if (preferences !== undefined) user.preferences = preferences;
    if (isPublic !== undefined) user.isPublic = isPublic;

    const updatedUser = await userRepository.save(user);

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
      success: true,
      message: "Profile updated successfully",
      data: {
        user: {
          id: updatedUser.id,
          email: updatedUser.email,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          username: updatedUser.username,
          bio: updatedUser.bio,
          avatar: updatedUser.avatar,
          phone: updatedUser.phone,
          dateOfBirth: updatedUser.dateOfBirth,
          address: updatedUser.address,
          preferences: updatedUser.preferences,
          isPublic: updatedUser.isPublic
        }
      }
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
        "(user.firstName ILIKE :search OR user.lastName ILIKE :search OR user.username ILIKE :search)",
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
      username: user.username,
      bio: user.bio,
      avatar: user.avatar,
      createdAt: user.createdAt
    }));

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
      success: true,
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
      }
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
      return res.status(CONSTANTS.HTTP_STATUS.NOT_FOUND).json({
        success: false,
        error: "User not found"
      });
    }

    // Only return public profiles or own profile
    if (!user.isPublic && user.id !== req.user.id) {
      return res.status(CONSTANTS.HTTP_STATUS.FORBIDDEN).json({
        success: false,
        error: "Profile is private"
      });
    }

    const userData = {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      bio: user.bio,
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

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
      success: true,
      data: {
        user: userData
      }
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
      return res.status(CONSTANTS.HTTP_STATUS.NOT_FOUND).json({
        success: false,
        error: "User not found"
      });
    }

    // Soft delete by setting isActive to false
    user.isActive = false;
    await userRepository.save(user);

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
      success: true,
      message: "Profile deleted successfully",
      data: {
        userId
      }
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