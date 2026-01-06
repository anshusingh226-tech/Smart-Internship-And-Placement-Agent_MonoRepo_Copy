import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

const Opportunities = () => {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applyingTo, setApplyingTo] = useState(null);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    fetchJobs();
    if (user?.id) {
      fetchUserApplications();
    }
  }, [user]);

  const fetchJobs = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/jobs`);
      const data = await response.json();
      setJobs(data);
    } catch (err) {
      console.error('Error fetching jobs:', err);
      setError('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  const fetchUserApplications = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/applications/user/${user.id}`);
      const data = await response.json();
      setApplications(data);
    } catch (err) {
      console.error('Error fetching applications:', err);
    }
  };

  const handleApply = async (jobId) => {
    if (!user?.id) {
      setError('Please log in to apply');
      return;
    }

    setApplyingTo(jobId);
    setError('');
    setSuccessMessage('');

    try {
      const response = await fetch(`${BACKEND_URL}/api/applications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: user.id,
          job_id: jobId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 409) {
          setError('You have already applied to this job');
        } else {
          setError(data.message || 'Failed to apply');
        }
      } else {
        setSuccessMessage('Application submitted successfully!');
        fetchUserApplications();
      }
    } catch (err) {
      console.error('Error applying to job:', err);
      setError('Failed to submit application');
    } finally {
      setApplyingTo(null);
    }
  };

  const hasApplied = (jobId) => {
    return applications.some(app => app.job_id === jobId);
  };

  const allSkills = [...new Set(
    jobs.flatMap(job =>
      job.required_skills ? job.required_skills.split(',').map(s => s.trim()) : []
    )
  )].filter(Boolean);

  const filteredOpportunities = jobs.filter(job => {
    const matchesSearch =
      job.role?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.company_name?.toLowerCase().includes(searchTerm.toLowerCase());

    const jobSkills = job.required_skills ? job.required_skills.split(',').map(s => s.trim()) : [];
    const matchesSkills = selectedSkills.length === 0 ||
      selectedSkills.some(skill => jobSkills.includes(skill));

    return matchesSearch && matchesSkills;
  });

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-xl text-gray-600">Loading opportunities...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Opportunities</h1>
        <div className="text-sm text-gray-600">{filteredOpportunities.length} opportunities found</div>
      </div>

      {successMessage && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
          {successMessage}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Search and Filters */}
      <div className="card">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
            <input
              type="text"
              placeholder="Search by title or company..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Skills</label>
            <div className="flex flex-wrap gap-2">
              {allSkills.slice(0, 10).map(skill => (
                <button
                  key={skill}
                  onClick={() => {
                    setSelectedSkills(prev =>
                      prev.includes(skill)
                        ? prev.filter(s => s !== skill)
                        : [...prev, skill]
                    );
                  }}
                  className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${selectedSkills.includes(skill)
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                >
                  {skill}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Opportunity Cards */}
      <div className="grid gap-6">
        {filteredOpportunities.map((job) => {
          const applied = hasApplied(job.id);
          const applying = applyingTo === job.id;
          const jobSkills = job.required_skills ? job.required_skills.split(',').map(s => s.trim()) : [];

          return (
            <div key={job.id} className="card hover:shadow-lg transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-xl font-semibold text-gray-900">{job.role}</h3>
                    {applied && (
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
                        Applied ✓
                      </span>
                    )}
                  </div>
                  <p className="text-gray-600 font-medium">{job.company_name}</p>
                  <div className="flex items-center space-x-4 text-sm text-gray-500 mt-2">
                    {job.location && <span>📍 {job.location}</span>}
                    {job.deadline && <span>⏰ Deadline: {new Date(job.deadline).toLocaleDateString()}</span>}
                  </div>
                </div>
              </div>

              <p className="text-gray-700 mb-4">{job.description}</p>

              <div className="flex flex-wrap gap-2 mb-4">
                {jobSkills.map(skill => (
                  <span key={skill} className="bg-primary-100 text-primary-700 px-3 py-1 rounded-full text-sm">
                    {skill}
                  </span>
                ))}
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => handleApply(job.id)}
                  disabled={applied || applying}
                  className={`btn-primary flex-1 ${applied || applying ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                >
                  {applying ? 'Applying...' : applied ? 'Already Applied' : 'Apply Now'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredOpportunities.length === 0 && (
        <div className="card text-center py-12">
          <div className="text-6xl mb-4">🔍</div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No opportunities found</h3>
          <p className="text-gray-600">Try adjusting your search or filters</p>
        </div>
      )}
    </div>
  );
};

export default Opportunities;
