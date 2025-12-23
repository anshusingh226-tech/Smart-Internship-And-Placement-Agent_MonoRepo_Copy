const pool = require("../config/db");

exports.createJob = async (req, res) => {
  try {
    const {
      company_name,
      role,
      description,
      required_skills,
      deadline
    } = req.body;

    await pool.query(
      `INSERT INTO jobs 
       (company_name, role, description, required_skills, deadline)
       VALUES ($1, $2, $3, $4, $5)`,
      [company_name, role, description, required_skills, deadline]
    );

    res.status(201).json({ message: "Job created successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getJobs = async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM jobs");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
