const express = require("express");
const router = express.Router();

const { register, login, getMe, logout, forgotPassword, resetPassword, verifyLoginCode, resendLoginCode } = require("../controllers/auth.controller");
const { protect } = require("../middleware/auth");
const { validateRegister, validateLogin, validateForgotPassword, validateResetPassword, validateVerifyLoginCode } = require("../middleware/validation");

// Public routes
router.post("/register", validateRegister, register);
router.post("/login", validateLogin, login);
router.post("/forgot-password", validateForgotPassword, forgotPassword);
router.post("/reset-password", validateResetPassword, resetPassword);
router.post("/verify-login", validateVerifyLoginCode, verifyLoginCode);
router.post("/resend-login-code", resendLoginCode);

// Protected routes
router.get("/me", protect, getMe);
router.post("/logout", protect, logout);

module.exports = router;