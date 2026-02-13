const { supabaseAnon, supabaseAdmin } = require("../config/supabaseClient");
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const path = require("path");
const os = require("os");

/**
 * Apply to a job
 */
exports.applyToJob = async (req, res) => {
    try {
        const { user_id, job_id } = req.body;

        if (!user_id || !job_id) {
            return res.status(400).json({
                message: "User ID and Job ID are required"
            });
        }

        // 1️⃣ Insert application
        const { data: application, error } = await supabaseAnon
            .from("applications")
            .insert([{ user_id, job_id }])
            .select()
            .single();

        if (error) {
            if (error.code === '23505') {
                return res.status(409).json({
                    message: "You have already applied to this job"
                });
            }

            console.error("Application insert error:", error);
            return res.status(500).json({ error: "Failed to apply to job" });
        }

        // 2️⃣ Fetch resume URL
        const { data: userData } = await supabaseAnon
            .from("users")
            .select("cv_url")
            .eq("id", user_id)
            .single();

        if (!userData?.cv_url) {
            return res.status(201).json({
                message: "Application submitted (no resume found)",
                application
            });
        }

        // 3️⃣ Fetch job description
        const { data: jobData } = await supabaseAnon
            .from("jobs")
            .select("description")
            .eq("id", job_id)
            .single();

        if (!jobData?.description) {
            return res.status(201).json({
                message: "Application submitted (no job description)",
                application
            });
        }

        try {
            // 4️⃣ Download resume file
            const resumeResponse = await axios.get(userData.cv_url, {
                responseType: "arraybuffer"
            });

            const tempFilePath = path.join(os.tmpdir(), `resume_${Date.now()}.pdf`);
            fs.writeFileSync(tempFilePath, resumeResponse.data);

            // 5️⃣ Send to AI backend
            const form = new FormData();
            form.append("resume", fs.createReadStream(tempFilePath));
            form.append("job_description", jobData.description);

            const aiResponse = await axios.post(
                "http://127.0.0.1:8000/match-file",
                form,
                {
                    headers: form.getHeaders(),
                    timeout: 15000
                }
            );

            const matchScore = aiResponse.data.match_score;

            // 6️⃣ Update application with match_score
            await supabaseAdmin
                .from("applications")
                .update({ match_score: matchScore })
                .eq("id", application.id);

            // Cleanup temp file
            fs.unlinkSync(tempFilePath);

        } catch (aiError) {
            console.error("AI matching failed:", aiError.message);
            // Do NOT block application if AI fails
        }

        return res.status(201).json({
            message: "Application submitted successfully",
            application
        });

    } catch (err) {
        console.error("Apply to job error:", err);
        res.status(500).json({ error: err.message });
    }
};


/**
 * Get applications for a specific user
 */
exports.getUserApplications = async (req, res) => {
    try {
        const { userId } = req.params;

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
            console.error("Fetch user applications error:", error);
            return res.status(500).json({ error: "Failed to fetch applications" });
        }

        res.json(applications);

    } catch (err) {
        console.error("Get user applications error:", err);
        res.status(500).json({ error: err.message });
    }
};


/**
 * Get all applications (admin)
 */
exports.getAllApplications = async (req, res) => {
    try {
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
            console.error("Fetch all applications error:", error);
            return res.status(500).json({ error: "Failed to fetch applications" });
        }

        res.json(applications);

    } catch (err) {
        console.error("Get all applications error:", err);
        res.status(500).json({ error: err.message });
    }
};
