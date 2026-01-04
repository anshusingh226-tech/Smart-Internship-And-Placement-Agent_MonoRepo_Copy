const express = require("express");
const router = express.Router();
const applicationController = require("../controllers/applicationController");


router.post("/", applicationController.applyToJob);
router.get("/user/:userId", applicationController.getUserApplications);
router.get("/all", applicationController.getAllApplications);

module.exports = router;
