const pool = require("../config/db");

// Fetch logged-in user's profile
exports.getProfile = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name, email, skills, career_goal FROM users WHERE id = $1",
      [req.user.id]
    );

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Update logged-in user's profile
exports.updateProfile = async (req, res) => {
  try {
    const { skills, career_goal } = req.body;

    await pool.query(
      "UPDATE users SET skills = $1, career_goal = $2 WHERE id = $3",
      [skills, career_goal, req.user.id]
    );

    res.json({ message: "Profile updated successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
