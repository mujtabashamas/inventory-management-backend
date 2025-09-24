const bcrypt = require("bcryptjs");
const { AppDataSource } = require("../services/postgres.service");
const User = require("../entities/user.entity");

const buildUserResponse = (user) => {
  if (!user) return null;
  const {
    id,
    email,
    firstName,
    lastName,
    role,
    phone,
    dateOfBirth,
    address,
    preferences,
    isPublic,
    isActive,
    isVerified,
    lastLogin,
    isDeleted,
    createdAt,
    updatedAt,
  } = user;

  return {
    id,
    email,
    name: `${firstName || ""} ${lastName || ""}`.trim(),
    firstName,
    lastName,
    role,
    phone,
    dateOfBirth,
    address,
    preferences,
    isPublic,
    isActive,
    isVerified,
    lastLogin,
    isDeleted,
    createdAt,
    updatedAt,
  };
};

const createUser = async (req, res, next) => {
  try {
    const {
      email,
      password,
      firstName,
      lastName,
      role = "user",
      phone,
      dateOfBirth,
    } = req.body;

    if (!email) {
      return res
        .status(400)
        .json({
          message: "Email is required",
          data: null,
          error: "Email is required",
        });
    }
    if (!password) {
      return res
        .status(400)
        .json({
          message: "Password is required",
          data: null,
          error: "Password is required",
        });
    }

    const userRepository = AppDataSource.getRepository(User);
    const existingUser = await userRepository.findOne({ where: { email } });

    if (existingUser) {
      return res.status(409).json({
        message: "User with this email already exists",
        data: null,
        error: "User with this email already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = userRepository.create({
      email,
      password: hashedPassword,
      firstName,
      lastName,
      role,
      phone,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
      isActive: true,
      isVerified: true,
    });

    const savedUser = await userRepository.save(newUser);

    res.status(201).json({
      message: "User created successfully",
      data: buildUserResponse(savedUser),
      error: false,
    });
  } catch (err) {
    console.error("Create user error:", err);
    res.status(500).json({ message: "Error creating user", data: null, error: err.message });
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search, role, isActive } = req.query;

    const userRepository = AppDataSource.getRepository(User);

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    let queryBuilder = userRepository.createQueryBuilder("user");

    if (isActive !== undefined) {
      queryBuilder = queryBuilder.where("user.isActive = :isActive", {
        isActive: isActive === "true",
      });
    }

    if (role) {
      queryBuilder = queryBuilder.andWhere("user.role = :role", { role });
    }

    if (search) {
      queryBuilder = queryBuilder.andWhere(
        "(user.email ILIKE :search OR user.firstName ILIKE :search OR user.lastName ILIKE :search)",
        { search: `%${search}%` }
      );
    }

    const [users, total] = await queryBuilder
      .skip(skip)
      .take(limitNum)
      .orderBy("user.createdAt", "DESC")
      .getManyAndCount();

    res.status(200).json({
      message: "Users retrieved successfully",
      data: {
        users: users.map(buildUserResponse),
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
          hasNext: pageNum * limitNum < total,
          hasPrev: pageNum > 1,
        },
      },
      error: false,
    });
  } catch (err) {
    console.error("Get all users error:", err);
    res.status(500).json({ message: "Error fetching users", data: null, error: err.message });
  }
};

const getUserById = async (req, res, next) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res
        .status(400)
        .json({
          message: "User ID is required",
          data: null,
          error: "User ID is required",
        });
    }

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

    res.status(200).json({
      message: "User retrieved successfully",
      data: buildUserResponse(user),
      error: false,
    });
  } catch (err) {
    console.error("Get user by ID error:", err);
    res.status(500).json({ message: "Error fetching user", data: null, error: err.message });
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const updateData = req.body;

    if (!userId) {
      return res
        .status(400)
        .json({
          message: "User ID is required",
          data: null,
          error: "User ID is required",
        });
    }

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

    if (updateData.email && updateData.email !== user.email) {
      const existingUser = await userRepository.findOne({
        where: { email: updateData.email },
      });
      if (existingUser) {
        return res.status(409).json({
          message: "Email is already taken by another user",
          data: null,
          error: "Email is already taken by another user",
        });
      }
    }

    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 12);
    }

    Object.assign(user, updateData);

    const updatedUser = await userRepository.save(user);

    res.status(200).json({
      message: "User updated successfully",
      data: buildUserResponse(updatedUser),
      error: false,
    });
  } catch (err) {
    console.error("Update user error:", err);
    res.status(500).json({ message: "Error updating user", data: null, error: err.message });
  }
};

const assignRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!userId || !role) {
      return res.status(400).json({
        message: "User ID and role are required",
        data: null,
        error: "User ID and role are required",
      });
    }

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

    if (req.user.id === userId && role !== "admin") {
      return res.status(400).json({
        message: "You cannot change your own admin role",
        data: null,
        error: "You cannot change your own admin role",
      });
    }

    user.role = role;
    const updatedUser = await userRepository.save(user);

    res.status(200).json({
      message: `User role updated to ${role} successfully`,
      data: buildUserResponse(updatedUser),
      error: false,
    });
  } catch (err) {
    console.error("Assign role error:", err);
    res.status(500).json({ message: "Error assigning role", data: null, error: err.message });
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res
        .status(400)
        .json({
          message: "User ID is required",
          data: null,
          error: "User ID is required",
        });
    }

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

    if (req.user.id === userId) {
      return res.status(400).json({
        message: "You cannot delete your own account",
        data: null,
        error: "You cannot delete your own account",
      });
    }

    user.isDeleted = true;
    user.isActive = false;
    await userRepository.save(user);

    res.status(200).json({
      message: "User deleted successfully",
      data: { userId },
      error: false,
    });
  } catch (err) {
    console.error("Delete user error:", err);
    res.status(500).json({ message: "Error deleting user", data: null, error: err.message });
  }
};

const getWaitlist = async (req, res, next) => {
  try {
    // Run a raw SQL query against Postgres
    const waitlist = await AppDataSource.query(
      `SELECT * FROM waitlist ORDER BY created_at DESC`
    );

    res.status(200).json({
      message: "Waitlist retrieved successfully",
      data: waitlist, // raw rows from the table
      error: false,
    });
  } catch (err) {
    console.error("Get waitlist error:", err);
    res.status(500).json({ message: "Error fetching waitlist", data: null, error: err.message });
  }
};

module.exports = {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  assignRole,
  deleteUser,
  getWaitlist,
};
