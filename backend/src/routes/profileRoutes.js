const express = require("express");
const router = express.Router();

const {
  getProfile,
  updateProfile
} = require("../controllers/profileController");

const { verifyToken } = require("../middleware/authMiddleware");

// Get logged-in user's profile
router.get("/", verifyToken, getProfile);

// Update logged-in user's profile
router.put("/", verifyToken, updateProfile);

module.exports = router;
