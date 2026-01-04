const express = require("express");
const router = express.Router();
const { login, changePassword, updateProfile, uploadCV, deleteCV } = require("../controllers/authController");

router.post("/login", login);
router.post("/change-password", changePassword);
router.put("/profile", updateProfile);
router.post("/upload-cv", uploadCV);
router.delete("/delete-cv", deleteCV);

module.exports = router;

