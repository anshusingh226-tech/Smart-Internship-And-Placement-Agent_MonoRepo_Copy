const { supabaseAnon } = require("../config/supabaseClient");

const getNotifications = async (req, res) => {
  try {
    const { data, error } = await supabaseAnon
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.status(200).json(
      data.map(n => ({
        id: n.id,
        type: n.type.trim(),
        title: n.title.trim(),
        message: n.message.trim(),
        read: n.is_read,
        timestamp: n.created_at
      }))
    );
  } catch {
    res.status(500).json({ message: "Failed to fetch notifications" });
  }
};

const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabaseAnon
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id);

    if (error) throw error;

    res.status(200).json({ success: true });
  } catch {
    res.status(500).json({ message: "Failed to mark as read" });
  }
};

const markAllAsRead = async (req, res) => {
  try {
    const { error } = await supabaseAnon
      .from("notifications")
      .update({ is_read: true })
      .eq("is_read", false); // 🔑 IMPORTANT

    if (error) throw error;

    res.status(200).json({ success: true });
  } catch {
    res.status(500).json({ message: "Failed to mark all as read" });
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
};
