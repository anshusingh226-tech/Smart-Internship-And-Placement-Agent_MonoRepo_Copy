const { supabaseAnon, supabaseAdmin } = require("../config/supabaseClient");

/**
 * Apply to a job
 * Uses anon client - accessible to students
 * Handles duplicate application error gracefully (UNIQUE constraint)
 */
exports.applyToJob = async (req, res) => {
    try {
        const { user_id, job_id } = req.body;

        // Validate input
        if (!user_id || !job_id) {
            return res.status(400).json({
                message: "User ID and Job ID are required"
            });
        }

        // Insert application using anon client
        const { data: application, error } = await supabaseAnon
            .from("applications")
            .insert([
                {
                    user_id,
                    job_id
                }
            ])
            .select()
            .single();

        if (error) {
            // Handle duplicate application error (UNIQUE constraint violation)
            if (error.code === '23505') { // PostgreSQL unique violation code
                return res.status(409).json({
                    message: "You have already applied to this job"
                });
            }

            console.error("Supabase insert error:", error);
            return res.status(500).json({ error: "Failed to apply to job" });
        }

        res.status(201).json({
            message: "Application submitted successfully",
            application: application
        });
    } catch (err) {
        console.error("Apply to job error:", err);
        res.status(500).json({ error: err.message });
    }
};

/**
 * Get applications for a specific user
 * Uses anon client
 * Returns applications with job details
 */
exports.getUserApplications = async (req, res) => {
    try {
        const { userId } = req.params;

        // Fetch user's applications with job details
        const { data: applications, error } = await supabaseAnon
            .from("applications")
            .select(`
        *,
        jobs (
          id,
          company_name,
          role,
          description,
          required_skills,
          location,
          deadline
        )
      `)
            .eq("user_id", userId)
            .order("applied_at", { ascending: false });

        if (error) {
            console.error("Supabase query error:", error);
            return res.status(500).json({ error: "Failed to fetch applications" });
        }

        res.json(applications);
    } catch (err) {
        console.error("Get user applications error:", err);
        res.status(500).json({ error: err.message });
    }
};

/**
 * Get all applications (admin only)
 * Uses admin client to bypass RLS
 * Returns applications with user and job details
 */
exports.getAllApplications = async (req, res) => {
    try {
        // Fetch all applications with user and job details using admin client
        const { data: applications, error } = await supabaseAdmin
            .from("applications")
            .select(`
        *,
        users (
          id,
          name,
          email,
          skills,
          career_goal
        ),
        jobs (
          id,
          company_name,
          role,
          description,
          required_skills,
          location,
          deadline
        )
      `)
            .order("applied_at", { ascending: false });

        if (error) {
            console.error("Supabase query error:", error);
            return res.status(500).json({ error: "Failed to fetch applications" });
        }

        res.json(applications);
    } catch (err) {
        console.error("Get all applications error:", err);
        res.status(500).json({ error: err.message });
    }
};
