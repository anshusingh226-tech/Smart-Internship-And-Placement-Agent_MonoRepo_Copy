const { supabaseAnon, supabaseAdmin } = require("../config/supabaseClient");

/**
 * Get Admin Dashboard Statistics
 */
exports.getAdminStats = async (req, res) => {
    try {
        // Get total jobs count
        const { count: jobsCount, error: jobsError } = await supabaseAnon
            .from("jobs")
            .select("*", { count: "exact", head: true });

        if (jobsError) {
            console.error("Error fetching jobs count:", jobsError);
        }

        // Get total students count (users where is_admin = false)
        const { count: studentsCount, error: studentsError } = await supabaseAnon
            .from("users")
            .select("*", { count: "exact", head: true })
            .eq("is_admin", false);

        if (studentsError) {
            console.error("Error fetching students count:", studentsError);
        }

        // Get total applications count
        const { count: applicationsCount, error: applicationsError } = await supabaseAnon
            .from("applications")
            .select("*", { count: "exact", head: true });

        if (applicationsError) {
            console.error("Error fetching applications count:", applicationsError);
        }

        res.json({
            totalJobs: jobsCount || 0,
            totalStudents: studentsCount || 0,
            totalApplications: applicationsCount || 0,
        });

    } catch (err) {
        console.error("Get admin stats error:", err);
        res.status(500).json({
            message: "Failed to fetch statistics"
        });
    }
};

/**
 * Get All Students with Profile Data
 */
exports.getAllStudents = async (req, res) => {
    try {
        // Get all students (non-admin users)
        const { data: students, error: studentsError } = await supabaseAnon
            .from("users")
            .select("id, name, email, skills, education, university, graduation_year, cv_url")
            .eq("is_admin", false);

        if (studentsError) {
            console.error("Error fetching students:", studentsError);
            return res.status(500).json({ message: "Failed to fetch students" });
        }

        // Get application counts for each student
        const studentsWithCounts = await Promise.all(
            students.map(async (student) => {
                const { count, error } = await supabaseAnon
                    .from("applications")
                    .select("*", { count: "exact", head: true })
                    .eq("user_id", student.id);

                return {
                    ...student,
                    applicationCount: count || 0,
                };
            })
        );

        res.json(studentsWithCounts);

    } catch (err) {
        console.error("Get all students error:", err);
        res.status(500).json({
            message: "Failed to fetch students"
        });
    }
};
