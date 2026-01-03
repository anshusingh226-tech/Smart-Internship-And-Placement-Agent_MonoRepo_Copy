const express = require("express");
const router = express.Router();
const { createProfile } = require("../controllers/profileController");
const { verifyToken } = require("../middleware/authMiddleware");

router.post("/", verifyToken, createProfile);

module.exports = router;
