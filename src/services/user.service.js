const { AppDataSource } = require("./postgres.service");
const User = require("../entities/user.entity");

const createUser = async (userData) => {
  try {
    const { email, password, firstName, lastName, username, bio, phone } = userData;

    const userRepository = AppDataSource.getRepository(User);

    // Check if user exists
    const existingUser = await userRepository.findOne({ where: { email } });
    if (existingUser) {
      return {
        statusCode: 409,
        message: "User already exists",
        data: null,
        error: "Duplicate email"
      };
    }

    // Check if username is taken
    if (username) {
      const existingUsername = await userRepository.findOne({ where: { username } });
      if (existingUsername) {
        return {
          statusCode: 409,
          message: "Username already exists",
          data: null,
          error: "Duplicate username"
        };
      }
    }

    // Create user
    const user = userRepository.create({
      email,
      password,
      firstName: firstName || null,
      lastName: lastName || null,
      username: username || null,
      bio: bio || null,
      phone: phone || null
    });

    const savedUser = await userRepository.save(user);

    return {
      statusCode: 201,
      message: "User created successfully",
      data: savedUser,
      error: null
    };
  } catch (error) {
    console.error("Error creating user:", error);
    return {
      statusCode: 500,
      message: "Internal server error",
      data: null,
      error: error.message
    };
  }
};

const getUserById = async (userId) => {
  try {
    const userRepository = AppDataSource.getRepository(User);

    const user = await userRepository.findOne({
      where: { id: userId }
    });

    if (!user) {
      return {
        statusCode: 404,
        message: "User not found",
        data: null,
        error: "Invalid user ID"
      };
    }

    return {
      statusCode: 200,
      message: "User found",
      data: user,
      error: null
    };
  } catch (error) {
    console.error("Error getting user:", error);
    return {
      statusCode: 500,
      message: "Internal server error",
      data: null,
      error: error.message
    };
  }
};

const updateUser = async (userId, updateData) => {
  try {
    const userRepository = AppDataSource.getRepository(User);

    const user = await userRepository.findOne({
      where: { id: userId }
    });

    if (!user) {
      return {
        statusCode: 404,
        message: "User not found",
        data: null,
        error: "Invalid user ID"
      };
    }

    // Check if username is taken by another user
    if (updateData.username && updateData.username !== user.username) {
      const existingUser = await userRepository.findOne({
        where: { username: updateData.username }
      });

      if (existingUser && existingUser.id !== user.id) {
        return {
          statusCode: 409,
          message: "Username is already taken",
          data: null,
          error: "Duplicate username"
        };
      }
    }

    // Update user fields
    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        user[key] = updateData[key];
      }
    });

    const updatedUser = await userRepository.save(user);

    return {
      statusCode: 200,
      message: "User updated successfully",
      data: updatedUser,
      error: null
    };
  } catch (error) {
    console.error("Error updating user:", error);
    return {
      statusCode: 500,
      message: "Internal server error",
      data: null,
      error: error.message
    };
  }
};

const deleteUser = async (userId) => {
  try {
    const userRepository = AppDataSource.getRepository(User);

    const user = await userRepository.findOne({
      where: { id: userId }
    });

    if (!user) {
      return {
        statusCode: 404,
        message: "User not found",
        data: null,
        error: "Invalid user ID"
      };
    }

    // Soft delete by setting isActive to false
    user.isActive = false;
    await userRepository.save(user);

    return {
      statusCode: 200,
      message: "User deleted successfully",
      data: { userId },
      error: null
    };
  } catch (error) {
    console.error("Error deleting user:", error);
    return {
      statusCode: 500,
      message: "Internal server error",
      data: null,
      error: error.message
    };
  }
};

const getAllUsers = async (filters = {}) => {
  try {
    const { page = 1, limit = 10, search, isActive = true } = filters;

    const userRepository = AppDataSource.getRepository(User);

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    let queryBuilder = userRepository.createQueryBuilder("user")
      .where("user.isActive = :isActive", { isActive });

    if (search) {
      queryBuilder = queryBuilder.andWhere(
        "(user.email ILIKE :search OR user.firstName ILIKE :search OR user.lastName ILIKE :search OR user.username ILIKE :search)",
        { search: `%${search}%` }
      );
    }

    const [users, total] = await queryBuilder
      .skip(skip)
      .take(limitNum)
      .orderBy("user.createdAt", "DESC")
      .getManyAndCount();

    return {
      statusCode: 200,
      message: "Users retrieved successfully",
      data: {
        users,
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
    };
  } catch (error) {
    console.error("Error getting users:", error);
    return {
      statusCode: 500,
      message: "Internal server error",
      data: null,
      error: error.message
    };
  }
};

module.exports = {
  createUser,
  getUserById,
  updateUser,
  deleteUser,
  getAllUsers
};