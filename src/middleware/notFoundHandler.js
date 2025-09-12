const CONSTANTS = require("../constants");

const notFoundHandler = (req, res, next) => {
  res.status(CONSTANTS.HTTP_STATUS.NOT_FOUND).json({
    success: false,
    error: `Route ${req.originalUrl} not found`,
    method: req.method
  });
};

module.exports = notFoundHandler;