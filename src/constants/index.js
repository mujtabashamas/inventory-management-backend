const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || "development";

// JWT
const JWT_SECRET = process.env.JWT_SECRET || "your-super-secret-jwt-key";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";
const JWT_RESET_EXPIRE = process.env.JWT_RESET_EXPIRE || "10m";
// Password Reset
const RESET_PASSWORD_EXPIRES_IN = 10 * 60 * 1000; // 10 minutes in milliseconds

// Email Verification
const EMAIL_VERIFICATION_EXPIRES_IN = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

// Login Verification
const LOGIN_VERIFICATION_EXPIRES_IN = 10 * 60 * 1000; // 10 minutes in milliseconds

// CORS
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http=//localhost=3000";

// Rate Limiting
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_REQUESTS = 100;

// HTTP Status Codes
const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
};

// Resend
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const EMAIL_FROM = process.env.EMAIL_FROM;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

// DB
const DATABASE_URL = process.env.DATABASE_URL;
const TOKEN_SECRET = process.env.TOKEN_SECRET;

// Zenrows
const ZENROWS_API_KEY = process.env.ZENROWS_API_KEY;

// Proxy
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

module.exports = {
  PORT,
  NODE_ENV,

  // JWT
  JWT_SECRET,
  JWT_EXPIRES_IN,
  JWT_RESET_EXPIRE,

  // Password Reset
  RESET_PASSWORD_EXPIRES_IN,

  // Email Verification
  EMAIL_VERIFICATION_EXPIRES_IN,

  // Login Verification
  LOGIN_VERIFICATION_EXPIRES_IN,

  // CORS
  CORS_ORIGIN,

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_MAX_REQUESTS,

  // HTTP Status Codes
  HTTP_STATUS,

  // Resend
  RESEND_API_KEY,
  EMAIL_FROM,
  FRONTEND_URL,

  // DB
  DATABASE_URL,
  TOKEN_SECRET,

  // Zenrows
  ZENROWS_API_KEY,

  // OpenAI
  OPENAI_API_KEY,
};
