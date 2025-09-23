const jwt = require("jsonwebtoken");
const { AppDataSource } = require("../services/postgres.service");
const User = require("../entities/user.entity");
const Workspace = require("../entities/workspace.entity");
const CONSTANTS = require("../constants");

const authenticate = async (req, res, next) => {
  try {
    const token = req.cookies.auth_token;

    if (!token) {
      return res.status(401).json({
        message: 'No token provided',
        data: null,
        error: true
      });
    }

    const decoded = jwt.verify(token, CONSTANTS.JWT_SECRET);
    const userRepository = AppDataSource.getRepository(User);
    const workspaceRepository = AppDataSource.getRepository(Workspace);
    const user = await userRepository.findOne({
      where: { id: decoded.id },
      relations: ["workspaces"]
    });

    if (!user) {
      return res.status(401).json({
        message: 'User not found',
        data: null,
        error: true
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        message: 'User account is deactivated',
        data: null,
        error: true
      });
    }

    if (user.isDeleted) {
      return res.status(401).json({
        message: 'User account is deleted',
        data: null,
        error: true
      });
    }

    console.log("user", user);
    req.user = user;
    next();
  } catch (error) {
    console.error('Token verification error:', error);
    return res.status(401).json({
      message: 'Invalid token',
      data: null,
      error: true
    });
  }
};

const adminAuth = async (req, res, next) => {
  try {
    const token = req.cookies.auth_token;

    if (!token) {
      return res.status(401).json({
        message: 'No token provided',
        data: null,
        error: true
      });
    }

    const decoded = jwt.verify(token, CONSTANTS.JWT_SECRET);
    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({
      where: { id: decoded.id }
    });

    if (!user) {
      return res.status(401).json({
        message: 'User not found',
        data: null,
        error: true
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        message: 'User account is deactivated',
        data: null,
        error: true
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        message: 'Access denied. Admin role required.',
        data: null,
        error: true
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Token verification error:', error);
    return res.status(401).json({
      message: 'Invalid token',
      data: null,
      error: true
    });
  }
};

module.exports = {
  authenticate,
  adminAuth
};