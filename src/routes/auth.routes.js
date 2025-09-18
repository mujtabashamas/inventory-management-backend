const express = require("express");
const router = express.Router();

const { register, login, getMe, logout, forgotPassword, resetPassword, resendVerification, verifyEmailCode, changePassword } = require("../controllers/auth.controller");
const { protect } = require("../middleware/auth");
const { validateRegister, validateLogin, validateForgotPassword, validateResetPassword, validateResendVerification, validateChangePassword } = require("../middleware/validation");

// Public routes
router.post("/register", validateRegister, register);
router.post("/login", validateLogin, login);
router.post("/forgot-password", validateForgotPassword, forgotPassword);
router.post("/reset-password", validateResetPassword, resetPassword);
router.post("/verify-code", verifyEmailCode);
router.post("/resend-verification", validateResendVerification, resendVerification);

// Protected routes
router.get("/me", protect, getMe);
router.post("/logout", protect, logout);
router.post("/change-password", protect, validateChangePassword, changePassword);

module.exports = router;