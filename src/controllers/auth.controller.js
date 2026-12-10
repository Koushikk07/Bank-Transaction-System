const userModel = require("../models/user.model");
const jwt = require("jsonwebtoken");
const emailService = require("../services/email.service");
const tokenBlackListModel = require("../models/blacklist.model");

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

  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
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
  const user = await userModel.findOne({ email }).select("+password +systemUser");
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

  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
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
};
