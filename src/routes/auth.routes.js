const express = require("express");
const router = express.Router();

const { register, login, getMe, logout, forgotPassword, resetPassword, resendVerification, verifyEmailCode, changePassword } = require("../controllers/auth.controller");
const { authenticate } = require("../middleware/auth");

// Public routes
router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/verify-code", verifyEmailCode);
router.post("/resend-verification", resendVerification);

// Protected routes
router.get("/me", authenticate, getMe);
router.post("/logout", authenticate, logout);
router.post("/change-password", authenticate, changePassword);

module.exports = router;