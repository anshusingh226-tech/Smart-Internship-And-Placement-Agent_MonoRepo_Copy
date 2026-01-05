const express = require("express");
const router = express.Router();

const jobController = require("../controllers/jobController");
const {
  getStudentApplications,
} = require("../controllers/adminStudentApplicationsController");

// Existing admin job routes
router.post("/jobs", jobController.createJob);
router.put("/jobs/:id", jobController.updateJob);
router.delete("/jobs/:id", jobController.deleteJob);

// NEW: Get all applications of a specific student (Admin only)
router.get(
  "/students/:studentId/applications",
  getStudentApplications
);

module.exports = router;
