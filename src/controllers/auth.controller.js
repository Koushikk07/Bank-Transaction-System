const userModel = require("../models/user.model");
const jwt = require("jsonwebtoken");
const emailService = require("../services/email.service");
const tokenBlackListModel = require("../models/blacklist.model");
const passwordResetModel = require("../models/passwordReset.model");
const crypto = require("crypto");

const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000;
const PASSWORD_RESET_COOLDOWN_MS = 60 * 1000;

function passwordResetResponse(res) {
  return res.status(200).json({
    message: "If an account with that email exists, a password reset link will be sent.",
  });
}

async function requestPasswordResetController(req, res) {
  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!email) return res.status(400).json({ message: "Email is required" });

  const user = await userModel.findOne({ email });
  if (!user) return passwordResetResponse(res);

  const cooldownCutoff = new Date(Date.now() - PASSWORD_RESET_COOLDOWN_MS);
  const recentRequest = await passwordResetModel.findOne({
    user: user._id,
    createdAt: { $gt: cooldownCutoff },
  });
  if (recentRequest) return passwordResetResponse(res);

  await passwordResetModel.deleteMany({ user: user._id });
  const token = crypto.randomBytes(32).toString("hex");
  await passwordResetModel.create({
    user: user._id,
    tokenHash: crypto.createHash("sha256").update(token).digest("hex"),
    expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
  });

  const frontendOrigin = (process.env.FRONTEND_URL || "http://localhost:5173").split(",")[0].trim();
  const frontendUrl = new URL("/", frontendOrigin);
  frontendUrl.searchParams.set("token", token);
  emailService
    .sendPasswordResetEmail(user.email, user.name, frontendUrl.toString())
    .catch((error) => console.error("Password reset email failed:", error));
  return passwordResetResponse(res);
}

async function resetPasswordController(req, res) {
  const token = String(req.body?.token || "");
  const password = String(req.body?.password || "");
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return res.status(400).json({ message: "This password reset link is invalid or expired" });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters long" });
  }

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const reset = await passwordResetModel.findOneAndDelete({
    tokenHash,
    expiresAt: { $gt: new Date() },
  });
  if (!reset) {
    return res.status(400).json({ message: "This password reset link is invalid or expired" });
  }

  const user = await userModel.findById(reset.user).select("+password +tokenVersion");
  if (!user) return res.status(400).json({ message: "This password reset link is invalid or expired" });

  user.password = password;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  await passwordResetModel.deleteMany({ user: user._id });
  return res.status(200).json({ message: "Password has been reset. Please sign in with your new password." });
}

/**
 * - user register controller
 * - POST /api/auth/register
 */
async function userRegisterController(req, res) {
  const { email, password, name } = req.body;

  const isExists = await userModel.findOne({ email: email });

  if (isExists) {
    return res.status(422).json({
      message: "User already exists with this email",
      status: "failed",
    });
  }

  const user = await userModel.create({
    email,
    password,
    name,
  });

  const token = jwt.sign({ userId: user._id, tokenVersion: user.tokenVersion || 0 }, process.env.JWT_SECRET, {
    expiresIn: "3d",
  }); //secret higher the key more secure but high cumputational

  res.clearCookie("token");

  res.status(201).json({
    user: {
      _id: user._id,
      email: user.email,
      name: user.name,
      systemUser: Boolean(user.systemUser),
    },
    token,
  }); // api sending new resource by user , so 201

  await emailService
    .sendRegistrationEmail(user.email, user.name)
    .catch((err) => console.error("Registration email Failed : ", err));
}
/**
 * - user login controller
 * - POST /api/auth/login
 *  */

async function userLoginController(req, res) {
  const { email, password } = req.body;
  const user = await userModel.findOne({ email }).select("+password +systemUser +tokenVersion");
  if (!user) {
    return res.status(404).json({
      message: "Email or Passowrd is INVALID",
    });
  }

  const isValidPassword = await user.comparePassword(password);
  if (!isValidPassword) {
    return res.status(404).json({
      message: "Email or Passowrd is INVALID",
    });
  }

  const token = jwt.sign({ userId: user._id, tokenVersion: user.tokenVersion || 0 }, process.env.JWT_SECRET, {
    expiresIn: "3d",
  }); //secret higher the key more secure but high cumputational

  res.cookie("token", token);

  res.status(200).json({
    user: {
      _id: user._id,
      email: user.email,
      name: user.name,
      systemUser: Boolean(user.systemUser),
    },
    token,
  });
}

async function userLogoutController(req, res) {
  const token = req.cookies.token || req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(200).json({
      message: "User Logout successfully",
    });
  }

  res.cookie("token", "");

  await tokenBlackListModel.create({ token: token });
  res.status(200).json({
    message: "User logged out successfully",
  });
}

module.exports = {
  userRegisterController,
  userLoginController,
  userLogoutController,
  requestPasswordResetController,
  resetPasswordController,
};
