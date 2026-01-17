const express = require("express");
const router = express.Router();

const {
  getNotifications,
  markAsRead,
  markAllAsRead,
} = require("../controllers/notificationController");

// IMPORTANT: specific route FIRST
router.put("/read-all", markAllAsRead);

// then dynamic route
router.put("/:id/read", markAsRead);

router.get("/", getNotifications);

module.exports = router;
