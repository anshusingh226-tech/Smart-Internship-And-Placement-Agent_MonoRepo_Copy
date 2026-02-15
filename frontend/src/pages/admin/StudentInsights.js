import React, { useState, useEffect } from 'react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

const StudentInsights = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [skillDistribution, setSkillDistribution] = useState([]);

  // ✅ ADDED
  const [applications, setApplications] = useState([]);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/stats/students`);
      const data = await response.json();
      setStudents(data);
      calculateSkillDistribution(data);
    } catch (err) {
      console.error('Error fetching students:', err);
    } finally {
      setLoading(false);
    }
  };

  // ✅ ADDED
  const fetchApplications = async (studentId) => {
    try {
      const response = await fetch(
        `${BACKEND_URL}/api/admin/students/${studentId}/applications`
      );
      const data = await response.json();

      if (data.success) {
        setApplications(data.applications);
        setSelectedStudent(studentId === selectedStudent ? null : studentId);
      }
    } catch (err) {
      console.error("Error fetching applications:", err);
    }
  };

  const calculateSkillDistribution = (studentsData) => {
    const skillCounts = {};
    let totalSkills = 0;

    studentsData.forEach(student => {
      if (student.skills) {
        const skills = student.skills.split(',').map(s => s.trim());
        skills.forEach(skill => {
          if (skill) {
            skillCounts[skill] = (skillCounts[skill] || 0) + 1;
            totalSkills++;
          }
        });
      }
    });

    const distribution = Object.entries(skillCounts)
      .map(([skill, count]) => ({
        skill,
        percentage: Math.round((count / studentsData.length) * 100)
      }))
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, 10);

    setSkillDistribution(distribution);
  };

  const viewResume = (student) => {
    if (student.cv_url) {
      window.open(student.cv_url, '_blank');
    } else {
      alert('No resume uploaded for this student');
    }
  };

  const totalApplications = students.reduce((acc, s) => acc + s.applicationCount, 0);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-xl text-gray-600">Loading student insights...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">Student Insights</h1>

      {/* Summary Cards */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="card bg-gradient-to-br from-blue-50 to-blue-100">
          <div className="text-3xl mb-2">👨‍🎓</div>
          <p className="text-sm text-gray-600 mb-1">Total Students</p>
          <p className="text-3xl font-bold text-gray-900">{students.length}</p>
        </div>
        <div className="card bg-gradient-to-br from-green-50 to-green-100">
          <div className="text-3xl mb-2">📊</div>
          <p className="text-sm text-gray-600 mb-1">Avg Applications</p>
          <p className="text-3xl font-bold text-gray-900">
            {students.length > 0 ? Math.round(totalApplications / students.length) : 0}
          </p>
        </div>
        <div className="card bg-gradient-to-br from-purple-50 to-purple-100">
          <div className="text-3xl mb-2">📝</div>
          <p className="text-sm text-gray-600 mb-1">Total Applications</p>
          <p className="text-3xl font-bold text-gray-900">{totalApplications}</p>
        </div>
      </div>

      {/* Student List */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Student Profiles</h2>
        {students.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <div className="text-4xl mb-2">👥</div>
            <p>No students registered yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {students.map((student) => (
              <div
                key={student.id}
                className="border border-gray-200 rounded-lg p-6 hover:border-primary-500 transition-colors"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900">{student.name || 'No name'}</h3>
                    <p className="text-gray-600">{student.email}</p>
                    {student.education && (
                      <p className="text-sm text-gray-500 mt-1">
                        {student.education}
                        {student.university && ` - ${student.university}`}
                        {student.graduation_year && ` (${student.graduation_year})`}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="inline-block bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium mb-2">
                      {student.applicationCount} application{student.applicationCount !== 1 ? 's' : ''}
                    </div>
                    {student.cv_url && (
                      <div className="text-xs text-green-600 mt-1">✓ Resume uploaded</div>
                    )}
                  </div>
                </div>

                {student.skills && (
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Skills</h4>
                    <div className="flex flex-wrap gap-2">
                      {student.skills.split(',').map((skill, index) => (
                        <span
                          key={index}
                          className="bg-primary-100 text-primary-700 px-3 py-1 rounded-full text-sm"
                        >
                          {skill.trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex space-x-3">
                  {student.cv_url ? (
                    <button
                      onClick={() => viewResume(student)}
                      className="btn-primary"
                    >
                      View Resume
                    </button>
                  ) : (
                    <button
                      disabled
                      className="btn-secondary opacity-50 cursor-not-allowed"
                    >
                      No Resume
                    </button>
                  )}

                  {/* ✅ ADDED */}
                  <button
                    onClick={() => fetchApplications(student.id)}
                    className="btn-secondary"
                  >
                    View Applications
                  </button>
                </div>

                {/* ✅ ADDED COLLAPSIBLE SECTION */}
                {selectedStudent === student.id && applications.length > 0 && (
                  <div className="mt-4 border-t pt-4">
                    <h4 className="text-sm font-semibold text-gray-700 mb-2">
                      Applications
                    </h4>

                    {applications.map((app) => (
                      <div key={app.id} className="bg-gray-50 border rounded-lg p-3 mb-2">
                        <p className="font-medium">
                          {app.jobs?.company_name} - {app.jobs?.role}
                        </p>

                        <p className="text-sm text-gray-600">
                          Match Score:{" "}
                          <span className="text-green-600 font-semibold">
                            {app.match_score
                              ? (app.match_score * 100).toFixed(1) + "%"
                              : "Not calculated"}
                          </span>
                        </p>
                      </div>
                    ))}
                  </div>
                )}

              </div>
            ))}
          </div>
        )}
      </div>

      {/* Skill Distribution */}
      {skillDistribution.length > 0 && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Skill Distribution</h2>
          <div className="space-y-4">
            {skillDistribution.map((item) => (
              <div key={item.skill}>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">{item.skill}</span>
                  <span className="text-sm text-gray-600">{item.percentage}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${item.percentage}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentInsights;
