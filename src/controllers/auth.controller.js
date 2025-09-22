const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { AppDataSource } = require("../services/postgres.service");
const User = require("../entities/user.entity");
const Workspace = require("../entities/workspace.entity");
const {
  sendPasswordResetEmail,
  sendEmailVerificationEmail,
  sendWelcomeEmail,
} = require("../services/email.service");
const CONSTANTS = require("../constants");

/*************  ✨ Windsurf Command ⭐  *************/
/**
 * Generates a JSON Web Token (JWT) for a given user ID.
 * @param {number} id - The user ID to generate a token for.
 * @returns {string} A JSON Web Token (JWT) containing the user ID.
 * @example
 * const token = generateToken(1);
 * // token is now a JWT containing the user ID 1
 */
/*******  00000000-0000-0000-0000-000000000000  *******/
const generateToken = (id) => {
  return jwt.sign({ id }, CONSTANTS.JWT_SECRET, {
    expiresIn: CONSTANTS.JWT_EXPIRES_IN,
  });
};

const register = async (req, res, next) => {
  try {
    const { email, password, firstName, lastName, role = "user" } = req.body;
    const { invitation } = req.query;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
        data: false,
        error: "Email and password are required",
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        message: "Please provide a valid email",
        data: false,
        error: "Please provide a valid email",
      });
    }

    // Password length validation
    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters long",
        data: false,
        error: "Password must be at least 6 characters long",
      });
    }

    const userRepository = AppDataSource.getRepository(User);
    const workspaceRepository = AppDataSource.getRepository(Workspace);

    // Check if user already exists
    const existingUser = await userRepository.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({
        message: "User already exists with this email",
        data: false,
        error: "User already exists with this email",
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Generate a 6-digit numeric email verification code
    const verificationToken = Math.floor(
      100000 + Math.random() * 900000
    ).toString(); // e.g. '483920'
    const verificationExpiry = new Date(
      Date.now() + CONSTANTS.EMAIL_VERIFICATION_EXPIRES_IN
    );

    // Create user with profile data
    const user = userRepository.create({
      email,
      password: hashedPassword,
      firstName: firstName || null,
      lastName: lastName || null,
      role: role || "user",
      isVerified: false,
    });
    const savedUser = await userRepository.save(user);

    // Save email verification token to the user and send verification email
    savedUser.emailVerificationToken = verificationToken;
    savedUser.emailVerificationExpires = verificationExpiry;
    await userRepository.save(savedUser);
    const workspace = await workspaceRepository.findOne({
      where: { inviteCode: invitation },
      relations: ["members"], // so we can push new member
    });
    // 🔑 Handle invitation logic
    if (invitation) {
      const workspace = await workspaceRepository.findOne({
        where: { inviteCode: invitation },
        relations: ["members"], // so we can push new member
      });

      if (workspace) {
        // Add user as member if not already
        const isAlreadyMember = workspace.members.some(
          (m) => m.id === savedUser.id
        );
        if (!isAlreadyMember) {
          workspace.members.push(savedUser);
        }

        // Remove from invitedMembers JSON (if present)
        if (
          workspace.invitedMembers &&
          Array.isArray(workspace.invitedMembers)
        ) {
          workspace.invitedMembers = workspace.invitedMembers.filter(
            (emailAddr) => emailAddr !== savedUser.email
          );
        }

        await workspaceRepository.save(workspace);
      }
    }

    // Send verification email (contains the 6-digit code)
    const emailResult = await sendEmailVerificationEmail(
      savedUser.email,
      verificationToken
    );

    if (!emailResult.success) {
      console.error("Failed to send verification email:", emailResult.error);
      // Don't fail registration if email fails, just log it
    }

    // Generate token
    const token = generateToken(savedUser.id);

    // Set HTTP-only cookie
    res.cookie("auth_token", token, {
      domain: process.env.NODE_ENV === "prod" ? ".example.com" : "localhost",
      httpOnly: true,
      secure: process.env.NODE_ENV === "prod",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(201).json({
      message:
        "User registered successfully.please check your email to verify your account.",
      data: {
        token,
        user: {
          id: savedUser.id,
          email: savedUser.email,
          firstName: savedUser.firstName,
          lastName: savedUser.lastName,
          username: savedUser.username,
          isVerified: savedUser.isVerified,
          role: savedUser.role,
          userType: savedUser.userType,
          isOnboarded: savedUser.isOnboarded,
        },
        emailSent: emailResult.success,
        workspace: workspace,
      },
      error: null,
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
        data: false,
        error: "Email and password are required",
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        message: "Please provide a valid email",
        data: false,
        error: "Please provide a valid email",
      });
    }

    const userRepository = AppDataSource.getRepository(User);

    // Find user
    const user = await userRepository.findOne({
      where: { email },
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid credentials",
        data: false,
        error: "Invalid credentials",
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        message: "Account is deactivated",
        data: false,
        error: "Account is deactivated",
      });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid credentials",
        data: false,
        error: "Invalid credentials",
      });
    }

    if (!user.isVerified) {
      // Generate 6-digit verification code
      const verificationCode = Math.floor(
        100000 + Math.random() * 900000
      ).toString();
      const verificationExpiry = new Date(
        Date.now() + CONSTANTS.LOGIN_VERIFICATION_EXPIRES_IN
      );

      console.log("Initial login code generated:", {
        email: user.email,
        code: verificationCode,
        expiresAt: verificationExpiry,
      });

      // Save the generated code into the email verification fields so
      // the frontend can use the same email-verification flow regardless
      // of whether the code was issued at registration or at login.
      await userRepository.update(user.id, {
        emailVerificationToken: verificationCode,
        emailVerificationExpires: verificationExpiry,
      });

      console.log(
        "Verification code (saved to emailVerificationToken):",
        verificationCode
      );
      // Send verification email using the same template used for registration
      const emailResult = await sendEmailVerificationEmail(
        user.email,
        verificationCode
      );

      if (!emailResult.success) {
        console.error(
          "Failed to send login verification email:",
          emailResult.error
        );
        return res.status(500).json({
          message: "Failed to send login verification email",
          data: false,
          error: "Email service error",
        });
      }
    }
    // Generate token
    const token = generateToken(user.id);

    // Set HTTP-only cookie
    res.cookie("auth_token", token, {
      domain: process.env.NODE_ENV === "prod" ? ".example.com" : "localhost",
      httpOnly: true,
      secure: process.env.NODE_ENV === "prod",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(201).json({
      message: "Login successfully.",
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          username: user.username,
          userType: user.userType,
          isOnboarded: user.isOnboarded,
          isVerified: user.isVerified,
          role: user.role,
        },
      },
      error: null,
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const userRepository = AppDataSource.getRepository(User);

    const user = await userRepository.findOne({
      where: { id: userId },
      select: [
        "id",
        "email",
        "firstName",
        "lastName",
        "phone",
        "role",
        "userType",
        "isActive",
        "isVerified",
        "createdAt",
      ],
      relations: ["workspaces", "ownedWorkspace"],
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    console.log(user);

    res.json({ user });
  } catch (error) {
    next(error);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        data: false,
        error: "User not found",
      });
    }

    res.status(200).json({
      message: "Profile fetched successfully",
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          userType: user.userType,
          isOnboarded: user.isOnboarded,
          bio: user.bio,
          avatar: user.avatar,
          phone: user.phone,
          dateOfBirth: user.dateOfBirth,
          address: user.address,
          preferences: user.preferences,
          isPublic: user.isPublic,
        },
      },
      error: null,
    });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    // Clear all possible auth-related cookies
    const cookiesToClear = ["token", "authtoken", "auth-token", "jwt"];

    cookiesToClear.forEach((cookieName) => {
      res.clearCookie(cookieName, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
      });

      // Also clear without httpOnly in case there are client-side cookies
      res.clearCookie(cookieName, {
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
      });
    });

    // In a real application, you might want to blacklist the token
    // For now, we'll just send a success response
    res.status(200).json({
      message: "Logout successful",
      data: true,
      error: null,
    });
  } catch (error) {
    next(error);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    // Validation
    if (!email) {
      return res.status(400).json({
        message: "Email is required",
        data: false,
        error: "Email is required",
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        message: "Please provide a valid email",
        data: false,
        error: "Please provide a valid email",
      });
    }

    const userRepository = AppDataSource.getRepository(User);

    // Find user by email
    const user = await userRepository.findOne({ where: { email } });

    if (!user) {
      return res.status(404).json({
        message: "User not found with this email",
        data: false,
        error: "User not found",
      });
    }

    // Generate a 6-digit numeric reset code
    const resetToken = Math.floor(100000 + Math.random() * 900000).toString();
    const resetTokenExpiry = new Date(
      Date.now() + CONSTANTS.RESET_PASSWORD_EXPIRES_IN
    );

    // Save reset token to user
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = resetTokenExpiry;
    await userRepository.save(user);

    // Send password reset email
    const emailResult = await sendPasswordResetEmail(user.email, resetToken);

    if (!emailResult.success) {
      console.error("Failed to send password reset email:", emailResult.error);
      return res.status(500).json({
        message: "Failed to send password reset email",
        data: false,
        error: "Email service error",
      });
    }

    res.status(200).json({
      message: "Password reset email sent successfully",
      data: {
        email: user.email,
        expiresAt: resetTokenExpiry,
      },
      error: null,
    });
  } catch (error) {
    next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    // Validation
    if (!token || !password) {
      return res.status(400).json({
        message: "Token and password are required",
        data: false,
        error: "Token and password are required",
      });
    }

    // Password length validation
    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters long",
        data: false,
        error: "Password must be at least 6 characters long",
      });
    }

    const userRepository = AppDataSource.getRepository(User);

    // Find user by reset token
    const user = await userRepository.findOne({
      where: { resetPasswordToken: token },
    });

    if (!user) {
      return res.status(400).json({
        message: "Invalid or expired reset token",
        data: false,
        error: "Invalid or expired reset token",
      });
    }

    // Check if token is expired
    if (user.resetPasswordExpires < new Date()) {
      // Clear expired token
      user.resetPasswordToken = null;
      user.resetPasswordExpires = null;
      await userRepository.save(user);

      return res.status(400).json({
        message: "Reset token has expired",
        data: false,
        error: "Reset token has expired",
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Update user password and clear reset token
    user.password = hashedPassword;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await userRepository.save(user);

    res.status(200).json({
      message: "Password reset successful",
      data: true,
      error: null,
    });
  } catch (error) {
    next(error);
  }
};

const verifyEmailCode = async (req, res, next) => {
  try {
    const { email, code } = req.body;

    // Validation
    if (!email || !code) {
      return res.status(400).json({
        message: "Email and verification code are required",
        data: false,
        error: "Email and verification code are required",
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        message: "Please provide a valid email",
        data: false,
        error: "Please provide a valid email",
      });
    }

    // Code format validation (6-digit number)
    if (!/^\d{6}$/.test(code)) {
      return res.status(400).json({
        message: "Verification code must be a 6-digit number",
        data: false,
        error: "Verification code must be a 6-digit number",
      });
    }

    const userRepository = AppDataSource.getRepository(User);

    // Find user by email
    const user = await userRepository.findOne({ where: { email } });

    if (!user) {
      return res.status(404).json({
        message: "User not found with this email",
        data: false,
        error: "User not found",
      });
    }

    // Ensure there is a verification token to compare
    if (!user.emailVerificationToken) {
      return res.status(400).json({
        message: "No verification token found for this user",
        data: false,
        error: "No verification token",
      });
    }

    // Compare code (stored token) and check expiry
    if (user.emailVerificationToken !== code) {
      return res.status(400).json({
        message: "Invalid verification code",
        data: false,
        error: "Invalid verification code",
      });
    }

    if (user.emailVerificationExpires < new Date()) {
      // Clear expired token
      user.emailVerificationToken = null;
      user.emailVerificationExpires = null;
      await userRepository.save(user);

      return res.status(400).json({
        message: "Verification code has expired",
        data: false,
        error: "Verification code has expired",
      });
    }

    // Verify user and clear verification token
    user.isVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationExpires = null;
    await userRepository.save(user);

    res.status(200).json({
      message: "Email verified successfully",
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          userType: user.userType,
          isOnboarded: user.isOnboarded,
          isVerified: user.isVerified,
        },
      },
      error: null,
    });
  } catch (error) {
    next(error);
  }
};

const resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body;

    // Validation
    if (!email) {
      return res.status(400).json({
        message: "Email is required",
        data: false,
        error: "Email is required",
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        message: "Please provide a valid email",
        data: false,
        error: "Please provide a valid email",
      });
    }
    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({ where: { email } });
    if (!user) {
      return res.status(404).json({
        message: "User not found with this email",
        data: false,
        error: "User not found",
      });
    }
    if (user.isVerified) {
      return res.status(400).json({
        message: "Email is already verified",
        data: false,
        error: "Email is already verified",
      });
    }
    // Generate a new 6-digit numeric email verification code
    const verificationToken = Math.floor(
      100000 + Math.random() * 900000
    ).toString(); // e.g. '483920'
    const verificationExpiry = new Date(
      Date.now() + CONSTANTS.EMAIL_VERIFICATION_EXPIRES_IN
    );
    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpires = verificationExpiry;
    await userRepository.save(user);
    // Send verification email
    const emailResult = await sendEmailVerificationEmail(
      user.email,
      verificationToken
    );
    if (!emailResult.success) {
      console.error("Failed to send verification email:", emailResult.error);
      return res.status(500).json({
        message: "Failed to send verification email",
        data: false,
        error: "Email service error",
      });
    }
    res.status(200).json({
      message: "Verification email resent successfully",
      data: {
        email: user.email,
        expiresAt: verificationExpiry,
      },
      error: null,
    });
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const userFromReq = req.user;
    if (!userFromReq || !userFromReq.id) {
      return res.status(401).json({
        message: "Unauthorized",
        data: false,
        error: "Unauthorized",
      });
    }

    const { oldPassword, newPassword } = req.body;

    // Validation
    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        message: "Both oldPassword and newPassword are required",
        data: false,
        error: "Missing fields",
      });
    }

    // New password length validation
    if (newPassword.length < 6) {
      return res.status(400).json({
        message: "New password must be at least 6 characters long",
        data: false,
        error: "New password must be at least 6 characters long",
      });
    }

    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({
      where: { id: userFromReq.id },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        data: false,
        error: "User not found",
      });
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        message: "Old password is incorrect",
        data: false,
        error: "Old password is incorrect",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(newPassword, salt);
    user.password = hashed;
    await userRepository.save(user);

    res.status(200).json({
      message: "Password changed successfully",
      data: true,
      error: null,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  logout,
  forgotPassword,
  resetPassword,
  resendVerification,
  verifyEmailCode,
  changePassword,
};
