const express = require("express");
const router = express.Router();

const { createJob, getJobs } = require("../controllers/jobController");
const {
  verifyToken,
  verifyAdmin
} = require("../middleware/authMiddleware");

// Admin-only route: create job
router.post("/", verifyToken, verifyAdmin, createJob);

// Public route: view jobs
router.get("/", getJobs);

module.exports = router;
