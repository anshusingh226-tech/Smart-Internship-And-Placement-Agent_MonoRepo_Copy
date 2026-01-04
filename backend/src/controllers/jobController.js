const { supabaseAnon, supabaseAdmin } = require("../config/supabaseClient");

/**
 * Create a new job posting
 * Uses admin client (service_role key) to bypass RLS
 * Only accessible through admin routes
 */
exports.createJob = async (req, res) => {
  try {
    const {
      company_name,
      role,
      description,
      required_skills,
      location,
      deadline
    } = req.body;

    // Validate required fields
    if (!company_name || !role || !description) {
      return res.status(400).json({
        message: "Company name, role, and description are required"
      });
    }

    // Insert job using admin client (bypasses RLS)
    const { data: job, error } = await supabaseAdmin
      .from("jobs")
      .insert([
        {
          company_name,
          role,
          description,
          required_skills,
          location,
          deadline
        }
      ])
      .select()
      .single();

    if (error) {
      console.error("Supabase insert error:", error);
      return res.status(500).json({ error: "Failed to create job" });
    }

    res.status(201).json({
      message: "Job created successfully",
      job: job
    });
  } catch (err) {
    console.error("Create job error:", err);
    res.status(500).json({ error: err.message });
  }
};

/**
 * Get all jobs
 * Uses anon client - accessible to all users (students and admins)
 */
exports.getJobs = async (req, res) => {
  try {
    // Fetch all jobs using anon client
    const { data: jobs, error } = await supabaseAnon
      .from("jobs")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Supabase query error:", error);
      return res.status(500).json({ error: "Failed to fetch jobs" });
    }

    res.json(jobs);
  } catch (err) {
    console.error("Get jobs error:", err);
    res.status(500).json({ error: err.message });
  }
};

/**
 * Update an existing job
 * Uses admin client (service_role key) to bypass RLS
 * Only accessible through admin routes
 */
exports.updateJob = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      company_name,
      role,
      description,
      required_skills,
      location,
      deadline
    } = req.body;

    // Build update object with only provided fields
    const updates = {};
    if (company_name !== undefined) updates.company_name = company_name;
    if (role !== undefined) updates.role = role;
    if (description !== undefined) updates.description = description;
    if (required_skills !== undefined) updates.required_skills = required_skills;
    if (location !== undefined) updates.location = location;
    if (deadline !== undefined) updates.deadline = deadline;

    // Update job using admin client
    const { data: job, error } = await supabaseAdmin
      .from("jobs")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Supabase update error:", error);
      return res.status(500).json({ error: "Failed to update job" });
    }

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    res.json({
      message: "Job updated successfully",
      job: job
    });
  } catch (err) {
    console.error("Update job error:", err);
    res.status(500).json({ error: err.message });
  }
};

/**
 * Delete a job
 * Uses admin client (service_role key) to bypass RLS
 * Only accessible through admin routes
 */
exports.deleteJob = async (req, res) => {
  try {
    const { id } = req.params;

    // Delete job using admin client
    const { error } = await supabaseAdmin
      .from("jobs")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Supabase delete error:", error);
      return res.status(500).json({ error: "Failed to delete job" });
    }

    res.json({ message: "Job deleted successfully" });
  } catch (err) {
    console.error("Delete job error:", err);
    res.status(500).json({ error: err.message });
  }
};
