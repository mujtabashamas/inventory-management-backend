const express = require("express");
const router = express.Router();

const { register, login, getMe, logout, forgotPassword, resetPassword, resendVerification, verifyEmailCode } = require("../controllers/auth.controller");
const { authenticate } = require("../middleware/auth");
const { validateRegister, validateLogin, validateForgotPassword, validateResetPassword, validateResendVerification } = require("../middleware/validation");

// Public routes
router.post("/register", validateRegister, register);
router.post("/login", validateLogin, login);
router.post("/forgot-password", validateForgotPassword, forgotPassword);
router.post("/reset-password", validateResetPassword, resetPassword);
router.post("/verify-code", verifyEmailCode);
router.post("/resend-verification", validateResendVerification, resendVerification);

// Protected routes
router.get("/me", authenticate, getMe);
router.post("/logout", authenticate, logout);

module.exports = router;