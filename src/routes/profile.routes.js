const express = require("express");
const authMiddleware = require("../middleware/auth.middleware");
const profileController = require("../controllers/profile.controller");

const router = express.Router();
router.use(authMiddleware.authMiddleware);
router.get("/", profileController.getProfile);
router.patch("/", profileController.updateProfile);

module.exports = router;
