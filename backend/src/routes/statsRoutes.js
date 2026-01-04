const express = require("express");
const router = express.Router();
const { getAdminStats, getAllStudents } = require("../controllers/statisticsController");

router.get("/admin", getAdminStats);
router.get("/students", getAllStudents);

module.exports = router;
