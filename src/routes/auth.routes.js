const express = require("express");
const authController = require("../controllers/auth.controller");
const authMiddleware = require("../middleware/auth.middleware");

const router = express.Router();

//POST /api/auth/register
router.post("/register", authController.userRegisterController);

/* POST /api/auth/login */
router.post("/login", authController.userLoginController);

router.post("/forgot-password", authController.requestPasswordResetController);

router.post("/reset-password", authController.resetPasswordController);

/* POST /api/auth/logout */
router.post(
  "/logout",
  authMiddleware.authMiddleware,
  authController.userLogoutController,
);

module.exports = router;
