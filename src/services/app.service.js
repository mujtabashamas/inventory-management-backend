const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const cookieParser = require("cookie-parser");

const CONSTANTS = require("../constants");

// Import routes
const authRoutes = require("../routes/auth.routes");
const adminRoutes = require("../routes/admin.routes");
const userRoutes = require("../routes/user.routes");
const workspaceRoutes = require("../routes/workspace.routes");
const storeroomRoutes = require("../routes/storeroom.routes");
const locationRoutes = require("../routes/location.routes");
const itemRoutes = require("../routes/item.routes");

const app = express();

// Security middleware
app.use(helmet());

// Rate limiting
const limiter = rateLimit({
  windowMs: CONSTANTS.RATE_LIMIT_WINDOW_MS,
  max: CONSTANTS.RATE_LIMIT_MAX_REQUESTS,
  message: "Too many requests from this IP, please try again later.",
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// CORS configuration
app.use(
  cors({
    origin: [
      CONSTANTS.CORS_ORIGIN,
      "https://example.com",
      "https://example.com",
      "http://example.com",
      "http://example.com",
      "http://localhost:3000",
      "http://localhost:3001",
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    exposedHeaders: ["Set-Cookie"],
    maxAge: 86400, // 24 hours
  })
);

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Cookie parsing middleware
app.use(cookieParser());

// Logging middleware
if (CONSTANTS.NODE_ENV === "development") {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined"));
}

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/users", userRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/storerooms", storeroomRoutes);
app.use("/api/locations", locationRoutes);
app.use("/api/items", itemRoutes);

const start = async () => {
  try {
    app.listen(CONSTANTS.PORT, () => {
      console.log(
        `Server running on port ${CONSTANTS.PORT} in ${CONSTANTS.NODE_ENV} mode`
      );
    });
  } catch (error) {
    console.error("Error starting server:", error);
    throw error;
  }
};

module.exports = {
  start,
  app,
};
