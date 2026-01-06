import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

const StudentProfile = () => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    education: '',
    university: '',
    graduationYear: '',
    skills: '',
    careerGoals: '',
  });
  const [cvFile, setCvFile] = useState(null);
  const [currentCvUrl, setCurrentCvUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [cvUploading, setCvUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        education: user.education || '',
        university: user.university || '',
        graduationYear: user.graduation_year || '',
        skills: user.skills || '',
        careerGoals: user.career_goal || '',
      });
      setCurrentCvUrl(user.cv_url || '');
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.id,
          name: formData.name,
          phone: formData.phone,
          education: formData.education,
          university: formData.university,
          graduation_year: formData.graduationYear,
          skills: formData.skills,
          career_goal: formData.careerGoals,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update profile');
      }

      setSuccess('Profile updated successfully!');

      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      localStorage.setItem('user', JSON.stringify({
        ...storedUser,
        ...data.user,
      }));

    } catch (err) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleCvUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(file.type)) {
      setError('Only PDF, DOC, and DOCX files are allowed');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB');
      return;
    }

    setError('');
    setCvUploading(true);

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Data = reader.result.split(',')[1];

        const response = await fetch(`${BACKEND_URL}/api/auth/upload-cv`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: user.id,
            fileName: file.name,
            fileData: base64Data,
            fileType: file.type,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Failed to upload CV');
        }

        setCurrentCvUrl(data.cv_url);
        setSuccess('CV uploaded successfully!');
        setCvFile(null);

        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        localStorage.setItem('user', JSON.stringify({
          ...storedUser,
          cv_url: data.cv_url,
        }));

        setCvUploading(false);
      };

      reader.onerror = () => {
        setError('Failed to read file');
        setCvUploading(false);
      };

      reader.readAsDataURL(file);

    } catch (err) {
      setError(err.message || 'Failed to upload CV');
      setCvUploading(false);
    }
  };

  const handleDeleteCv = async () => {
    if (!window.confirm('Are you sure you want to delete your CV?')) return;

    setCvUploading(true);
    setError('');

    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/delete-cv`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete CV');
      }

      setCurrentCvUrl('');
      setSuccess('CV deleted successfully');

      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      localStorage.setItem('user', JSON.stringify({
        ...storedUser,
        cv_url: null,
      }));

    } catch (err) {
      setError(err.message || 'Failed to delete CV');
    } finally {
      setCvUploading(false);
    }
  };

  const calculateCompletion = () => {
    const fields = [
      formData.name,
      formData.phone,
      formData.education,
      formData.university,
      formData.graduationYear,
      formData.skills,
      formData.careerGoals,
      currentCvUrl,
    ];
    const filledFields = fields.filter(field => field && field.trim() !== '').length;
    return Math.round((filledFields / fields.length) * 100);
  };

  const completion = calculateCompletion();

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">My Profile</h1>

      <div className="card mb-6">
        <h2 className="text-lg font-semibold mb-4">Profile Completion</h2>
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div
            className="bg-primary-600 h-3 rounded-full transition-all duration-300"
            style={{ width: `${completion}%` }}
          ></div>
        </div>
        <p className="text-sm text-gray-600 mt-2">{completion}% Complete</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Personal Details</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input-field"
                placeholder="John Doe"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
              <input
                type="email"
                value={formData.email}
                className="input-field bg-gray-100"
                disabled
              />
              <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="input-field"
                placeholder="+1 (555) 000-0000"
              />
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Education Details</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Degree</label>
              <input
                type="text"
                value={formData.education}
                onChange={(e) => setFormData({ ...formData, education: e.target.value })}
                className="input-field"
                placeholder="B.S. Computer Science"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">University</label>
              <input
                type="text"
                value={formData.university}
                onChange={(e) => setFormData({ ...formData, university: e.target.value })}
                className="input-field"
                placeholder="MIT"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Graduation Year</label>
              <input
                type="text"
                value={formData.graduationYear}
                onChange={(e) => setFormData({ ...formData, graduationYear: e.target.value })}
                className="input-field"
                placeholder="2024"
              />
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Skills</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Skills (comma separated)
            </label>
            <textarea
              value={formData.skills}
              onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
              className="input-field"
              rows="3"
              placeholder="JavaScript, React, Node.js, Python"
            ></textarea>
          </div>
        </div>

        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Career Goals</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              What are your career aspirations?
            </label>
            <textarea
              value={formData.careerGoals}
              onChange={(e) => setFormData({ ...formData, careerGoals: e.target.value })}
              className="input-field"
              rows="4"
              placeholder="Describe your career goals..."
            ></textarea>
          </div>
        </div>

        {/* CV Upload Section */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Resume / CV</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Upload Resume</label>
            <p className="text-xs text-gray-500 mb-3">Accepted formats: PDF, DOC, DOCX (Max 5MB)</p>

            {currentCvUrl ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <span className="text-2xl mr-3">📄</span>
                    <div>
                      <p className="font-medium text-gray-900">Resume uploaded</p>
                      <a
                        href={currentCvUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary-600 hover:text-primary-700"
                      >
                        View Resume →
                      </a>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleDeleteCv}
                    disabled={cvUploading}
                    className="text-red-600 hover:text-red-700 text-sm font-medium"
                  >
                    {cvUploading ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>
            ) : null}

            <input
              type="file"
              onChange={handleCvUpload}
              accept=".pdf,.doc,.docx"
              className="input-field"
              disabled={cvUploading}
            />
            {cvUploading && (
              <p className="text-sm text-gray-600 mt-2">Uploading...</p>
            )}
          </div>
        </div>

        <div className="flex justify-end space-x-4">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => window.history.back()}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
          >
            {loading ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default StudentProfile;
