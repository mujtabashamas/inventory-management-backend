const jwt = require("jsonwebtoken");
const { AppDataSource } = require("../services/postgres.service");
const User = require("../entities/user.entity");
const CONSTANTS = require("../constants");

const protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in cookies first, then in Authorization header as fallback
    if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    } else if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        message: "Not authorized to access this route",
        data: false,
        error: "Not authorized to access this route"
      });
    }

    try {
      const decoded = jwt.verify(token, CONSTANTS.JWT_SECRET);

      const userRepository = AppDataSource.getRepository(User);
      const user = await userRepository.findOne({
        where: { id: decoded.id }
      });

      if (!user) {
        return res.status(401).json({
          message: "No user found with this token",
          data: false,
          error: "No user found with this token"
        });
      }

      if (!user.isActive) {
        return res.status(401).json({
          message: "User account is deactivated",
          data: false,
          error: "User account is deactivated"
        });
      }

      req.user = user;
      next();
    } catch (err) {
      return res.status(401).json({
        message: "Not authorized to access this route",
        data: false,
        error: "Not authorized to access this route"
      });
    }
  } catch (error) {
    next(error);
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `User role ${req.user.role} is not authorized to access this route`,
        data: false,
        error: `User role ${req.user.role} is not authorized to access this route`
      });
    }
    next();
  };
};

module.exports = {
  protect,
  authorize
};