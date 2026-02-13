const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");

router.post("/login", authController.login);
router.get("/profile/:userId", authController.getProfile);
router.put("/profile", authController.updateProfile);
router.post("/upload-cv", authController.uploadCV);
router.delete("/delete-cv", authController.deleteCV);

module.exports = router;
