const { supabaseAnon, supabaseAdmin } = require("../config/supabaseClient");

const createJob = async (req, res) => {
  try {
    const {
      company_name,
      role,
      description,
      required_skills,
      location,
      deadline
    } = req.body;

    if (!company_name || !role || !description) {
      return res.status(400).json({
        message: "Company name, role, and description are required"
      });
    }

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
      console.error("Supabase Job Insert Error:", error); // ✅ ADDED
      return res.status(500).json({ error: error.message }); // ✅ MODIFIED
    }

    // create notification
    await supabaseAdmin.from("notifications").insert([
      {
        job_id: job.id,
        type: "opportunity",
        title: "New job posted",
        message: `New job posted: ${company_name} (${role})`,
        is_read: false
      }
    ]);

    res.status(201).json({
      message: "Job created successfully",
      job
    });
  } catch (err) {
    console.error("Create Job Error:", err); // ✅ ADDED
    res.status(500).json({ error: err.message });
  }
};

const getJobs = async (req, res) => {
  try {
    const { data, error } = await supabaseAnon
      .from("jobs")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return res.status(500).json({ error: "Failed to fetch jobs" });
    }

    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const updateJob = async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from("jobs")
      .update(req.body)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return res.status(500).json({ error: "Failed to update job" });
    }

    res.json({ message: "Job updated successfully", job: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const deleteJob = async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabaseAdmin
      .from("jobs")
      .delete()
      .eq("id", id);

    if (error) {
      return res.status(500).json({ error: "Failed to delete job" });
    }

    res.json({ message: "Job deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  createJob,
  getJobs,
  updateJob,
  deleteJob,
};
