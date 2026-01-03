const express = require("express");
const router = express.Router();
const { createJob, getJobs } = require("../controllers/jobController");
const { verifyToken } = require("../middleware/authMiddleware");

// Protected route (login required)
router.post("/", verifyToken, createJob);

// Public route
router.get("/", getJobs);

module.exports = router;
