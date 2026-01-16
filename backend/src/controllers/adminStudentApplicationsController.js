const { supabaseAdmin } = require("../config/supabaseClient");

/**
 * GET /api/admin/students/:studentId/applications
 * Admin-only
 * Fetch all applications for a specific student with job details
 */
const getStudentApplications = async (req, res) => {
  try {
    const { studentId } = req.params;

    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: "Student ID is required",
      });
    }

    const { data, error } = await supabaseAdmin
      .from("applications")
      .select(`
        *,
        jobs!applications_job_id_fkey ( * )
      `)
      .eq("user_id", studentId)
      .order("applied_at", { ascending: false });

    if (error) {
      console.error("Error fetching student applications:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch student applications",
      });
    }

    return res.status(200).json({
      success: true,
      count: data.length,
      applications: data,
    });
  } catch (err) {
    console.error("Unexpected error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  getStudentApplications,
};
