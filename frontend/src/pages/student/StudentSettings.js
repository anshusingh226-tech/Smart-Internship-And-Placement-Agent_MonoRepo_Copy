import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

const StudentSettings = () => {
  const { user, updateProfile } = useAuth();
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [passwordValidation, setPasswordValidation] = useState({
    minLength: false,
    hasLetter: false,
    hasNumber: false,
    passwordsMatch: false
  });

  const validateNewPassword = (newPass, confirmPass) => {
    setPasswordValidation({
      minLength: newPass.length >= 6,
      hasLetter: /[a-zA-Z]/.test(newPass),
      hasNumber: /[0-9]/.test(newPass),
      passwordsMatch: newPass === confirmPass && newPass.length > 0
    });
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setError('New password must be at least 6 characters long');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.id,
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to change password');
      }

      setSuccess('Password updated successfully!');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordValidation({
        minLength: false,
        hasLetter: false,
        hasNumber: false,
        passwordsMatch: false
      });
    } catch (err) {
      setError(err.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">Settings</h1>

      {/* Account Information */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Account Information</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <p className="text-gray-900">{user?.email}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Account Type</label>
            <p className="text-gray-900 capitalize">{user?.role}</p>
          </div>
        </div>
      </div>

      {/* Change Password */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Change Password</h2>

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

        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Current Password
            </label>
            <input
              type="password"
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
              }
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              New Password
            </label>
            <input
              type="password"
              value={passwordForm.newPassword}
              onChange={(e) => {
                setPasswordForm({ ...passwordForm, newPassword: e.target.value });
                validateNewPassword(e.target.value, passwordForm.confirmPassword);
              }}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Confirm New Password
            </label>
            <input
              type="password"
              value={passwordForm.confirmPassword}
              onChange={(e) => {
                setPasswordForm({ ...passwordForm, confirmPassword: e.target.value });
                validateNewPassword(passwordForm.newPassword, e.target.value);
              }}
              className="input-field"
              required
            />
          </div>

          {/* Password Requirements */}
          {passwordForm.newPassword && (
            <div className="mt-2 space-y-1 bg-gray-50 p-3 rounded">
              <p className="text-xs font-medium text-gray-600">New password must contain:</p>
              <div className="flex items-center space-x-2">
                <span className={`text-xs ${passwordValidation.minLength ? 'text-green-600' : 'text-gray-400'}`}>
                  {passwordValidation.minLength ? '✓' : '○'} At least 6 characters
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <span className={`text-xs ${passwordValidation.hasLetter ? 'text-green-600' : 'text-gray-400'}`}>
                  {passwordValidation.hasLetter ? '✓' : '○'} At least one letter
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <span className={`text-xs ${passwordValidation.hasNumber ? 'text-green-600' : 'text-gray-400'}`}>
                  {passwordValidation.hasNumber ? '✓' : '○'} At least one number
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <span className={`text-xs ${passwordValidation.passwordsMatch ? 'text-green-600' : 'text-gray-400'}`}>
                  {passwordValidation.passwordsMatch ? '✓' : '○'} Passwords match
                </span>
              </div>
            </div>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default StudentSettings;
