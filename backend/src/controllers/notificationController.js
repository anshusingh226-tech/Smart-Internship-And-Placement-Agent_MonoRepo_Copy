const { supabaseAnon } = require("../config/supabaseClient");

/**
 * Get notifications for a specific user
 */
const getNotifications = async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ message: "User ID required" });
    }

    const { data, error } = await supabaseAnon
      .from("user_notifications")
      .select(`
        is_read,
        notifications (
          id,
          type,
          title,
          message,
          created_at
        )
      `)
      .eq("user_id", userId)
      .order("created_at", {
        foreignTable: "notifications",
        ascending: false
      });

    if (error) throw error;

    res.status(200).json(
      data.map(n => ({
        id: n.notifications.id,
        type: n.notifications.type.trim(),
        title: n.notifications.title.trim(),
        message: n.notifications.message.trim(),
        read: n.is_read,
        timestamp: n.notifications.created_at
      }))
    );
  } catch (err) {
    console.error("Notification Fetch Error:", err);
    res.status(500).json({ message: "Failed to fetch notifications" });
  }
};

/**
 * Mark a SINGLE notification as read
 */
const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ message: "User ID required" });
    }

    const { error } = await supabaseAnon
      .from("user_notifications")
      .update({
        is_read: true,
        read_at: new Date()
      })
      .eq("notification_id", id)
      .eq("user_id", userId);

    if (error) throw error;

    res.status(200).json({ success: true });
  } catch (err) {
    console.error("Mark As Read Error:", err);
    res.status(500).json({ message: "Failed to mark as read" });
  }
};

/**
 * Mark ALL notifications as read
 */
const markAllAsRead = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ message: "User ID required" });
    }

    const { error } = await supabaseAnon
      .from("user_notifications")
      .update({
        is_read: true,
        read_at: new Date()
      })
      .eq("user_id", userId)
      .eq("is_read", false);

    if (error) throw error;

    res.status(200).json({ success: true });
  } catch (err) {
    console.error("Mark All As Read Error:", err);
    res.status(500).json({ message: "Failed to mark all as read" });
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
};
