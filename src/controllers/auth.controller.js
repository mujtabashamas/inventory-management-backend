const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { AppDataSource } = require("../services/postgres.service");
const User = require("../entities/user.entity");
const CONSTANTS = require("../constants");

const generateToken = (id) => {
  return jwt.sign({ id }, CONSTANTS.JWT_SECRET, {
    expiresIn: CONSTANTS.JWT_EXPIRES_IN,
  });
};

const register = async (req, res, next) => {
  try {
    const { email, password, firstName, lastName, username, bio, phone } = req.body;

    const userRepository = AppDataSource.getRepository(User);

    // Check if user already exists
    const existingUser = await userRepository.findOne({ where: { email } });
    if (existingUser) {
      return res.status(CONSTANTS.HTTP_STATUS.CONFLICT).json({
        success: false,
        error: "User already exists with this email"
      });
    }

    // Check if username is taken
    if (username) {
      const existingUsername = await userRepository.findOne({ where: { username } });
      if (existingUsername) {
        return res.status(CONSTANTS.HTTP_STATUS.CONFLICT).json({
          success: false,
          error: "Username is already taken"
        });
      }
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user with profile data
    const user = userRepository.create({
      email,
      password: hashedPassword,
      firstName: firstName || null,
      lastName: lastName || null,
      username: username || null,
      bio: bio || null,
      phone: phone || null
    });

    const savedUser = await userRepository.save(user);

    // Generate token
    const token = generateToken(savedUser.id);

    res.status(CONSTANTS.HTTP_STATUS.CREATED).json({
      success: true,
      message: "User registered successfully",
      data: {
        token,
        user: {
          id: savedUser.id,
          email: savedUser.email,
          firstName: savedUser.firstName,
          lastName: savedUser.lastName,
          username: savedUser.username,
          isVerified: savedUser.isVerified
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const userRepository = AppDataSource.getRepository(User);

    // Find user
    const user = await userRepository.findOne({
      where: { email }
    });

    if (!user) {
      return res.status(CONSTANTS.HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        error: "Invalid credentials"
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(CONSTANTS.HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        error: "Account is deactivated"
      });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(CONSTANTS.HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        error: "Invalid credentials"
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await userRepository.save(user);

    // Generate token
    const token = generateToken(user.id);

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
      success: true,
      message: "Login successful",
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          username: user.username,
          isVerified: user.isVerified,
          lastLogin: user.lastLogin
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = req.user;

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
          isVerified: user.isVerified,
          lastLogin: user.lastLogin
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    // In a real application, you might want to blacklist the token
    // For now, we'll just send a success response
    res.status(CONSTANTS.HTTP_STATUS.OK).json({
      success: true,
      message: "Logout successful"
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  logout
};