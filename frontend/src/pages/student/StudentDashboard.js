import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

const StudentDashboard = () => {
  const { user } = useAuth();
  const [opportunities, setOpportunities] = useState([]);
  const [applications, setApplications] = useState([]);
  const [upcomingDeadlines, setUpcomingDeadlines] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      const jobsRes = await fetch(`${BACKEND_URL}/api/jobs`);
      const jobsData = await jobsRes.json();
      setOpportunities(jobsData.slice(0, 3));

      const today = new Date();
      const deadlines = jobsData
        .filter(job => job.deadline && new Date(job.deadline) > today)
        .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
        .slice(0, 3);
      setUpcomingDeadlines(deadlines);

      if (user?.id) {
        const appsRes = await fetch(`${BACKEND_URL}/api/applications/user/${user.id}`);
        const appsData = await appsRes.json();
        setApplications(appsData);
      }

    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateProfileCompletion = () => {
    if (!user) return 0;
    const fields = [user.name, user.phone, user.education, user.skills, user.career_goal];
    const filledFields = fields.filter(field => field && field.trim() !== '').length;
    return Math.round((filledFields / fields.length) * 100);
  };

  const profileCompletion = calculateProfileCompletion();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-xl text-gray-600">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-lg p-6 text-white">
        <h1 className="text-3xl font-bold mb-2">Welcome back, {user?.name}!</h1>
        <p className="text-primary-100">Here's what's happening with your job search today</p>
      </div>

      {/* Profile Completion Card */}
      {profileCompletion < 100 && (
        <div className="card bg-yellow-50 border border-yellow-200">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Complete Your Profile</h3>
              <p className="text-gray-600 mb-4">Add your details to get better job matches</p>
              <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
                <div
                  className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${profileCompletion}%` }}
                ></div>
              </div>
              <p className="text-sm text-gray-600 mb-4">{profileCompletion}% Complete</p>
              <Link to="/student/profile" className="btn-primary inline-block">
                Complete Profile
              </Link>
            </div>
            <div className="text-6xl ml-4">👤</div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="card bg-gradient-to-br from-blue-50 to-blue-100">
          <div className="text-3xl mb-2">💼</div>
          <p className="text-sm text-gray-600 mb-1">Available Jobs</p>
          <p className="text-3xl font-bold text-gray-900">{opportunities.length}</p>
        </div>
        <div className="card bg-gradient-to-br from-green-50 to-green-100">
          <div className="text-3xl mb-2">📝</div>
          <p className="text-sm text-gray-600 mb-1">Applications Sent</p>
          <p className="text-3xl font-bold text-gray-900">{applications.length}</p>
        </div>
        <div className="card bg-gradient-to-br from-purple-50 to-purple-100">
          <div className="text-3xl mb-2">⏰</div>
          <p className="text-sm text-gray-600 mb-1">Upcoming Deadlines</p>
          <p className="text-3xl font-bold text-gray-900">{upcomingDeadlines.length}</p>
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid md:grid-cols-3 gap-6">
        <Link to="/student/opportunities" className="card hover:shadow-lg transition-shadow">
          <div className="text-4xl mb-3">💼</div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Explore Opportunities</h3>
          <p className="text-gray-600">Browse available jobs</p>
        </Link>

        <Link to="/student/ai-test" className="card hover:shadow-lg transition-shadow">
          <div className="text-4xl mb-3">🤖</div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">AI Mock Interview</h3>
          <p className="text-gray-600">Practice and improve your skills</p>
        </Link>

        <Link to="/student/profile" className="card hover:shadow-lg transition-shadow">
          <div className="text-4xl mb-3">📊</div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">My Profile</h3>
          <p className="text-gray-600">Update your information</p>
        </Link>
      </div>

      {/* Top Opportunities */}
      <div className="card">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Top Opportunities</h2>
          <Link to="/student/opportunities" className="text-primary-600 hover:text-primary-700 font-medium">
            View All →
          </Link>
        </div>
        {opportunities.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <div className="text-4xl mb-2">📭</div>
            <p>No opportunities available yet</p>
            <p className="text-sm mt-2">Check back later for new job postings</p>
          </div>
        ) : (
          <div className="space-y-4">
            {opportunities.map((opp) => (
              <div key={opp.id} className="border border-gray-200 rounded-lg p-4 hover:border-primary-300 transition-colors">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900">{opp.role}</h3>
                    <p className="text-gray-600">{opp.company_name}</p>
                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                      <span>📍 {opp.location || 'Remote'}</span>
                      {opp.deadline && (
                        <span>📅 Deadline: {new Date(opp.deadline).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                  <Link
                    to="/student/opportunities"
                    className="btn-primary whitespace-nowrap"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upcoming Deadlines */}
      {upcomingDeadlines.length > 0 && (
        <div className="card">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Upcoming Deadlines</h2>
          <div className="space-y-3">
            {upcomingDeadlines.map((job) => (
              <div key={job.id} className="flex justify-between items-center p-3 bg-orange-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{job.role}</p>
                  <p className="text-sm text-gray-600">{job.company_name}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-orange-600">
                    {new Date(job.deadline).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-gray-500">
                    {Math.ceil((new Date(job.deadline) - new Date()) / (1000 * 60 * 60 * 24))} days left
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
