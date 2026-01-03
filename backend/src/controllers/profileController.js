const pool = require("../config/db");

exports.createProfile = async (req, res) => {
  try {
    const { user_id, education, skills, resume_text } = req.body;

    await pool.query(
      `INSERT INTO student_profiles (user_id, education, skills, resume_text)
       VALUES ($1, $2, $3, $4)`,
      [user_id, education, skills, resume_text]
    );

    res.status(201).json({ message: "Student profile created successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
