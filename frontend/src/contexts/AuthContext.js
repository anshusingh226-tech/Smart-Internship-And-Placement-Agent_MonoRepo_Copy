import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // 🔥 NEW: Fetch fresh user data from backend
  const fetchUserProfile = async (userId) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/profile/${userId}`);
      const data = await response.json();

      if (response.ok) {
        const updatedUser = {
          id: data.id,
          email: data.email,
          name: data.name,
          phone: data.phone,
          education: data.education,
          university: data.university,
          graduation_year: data.graduation_year,
          skills: data.skills,
          career_goal: data.career_goal,
          cv_url: data.cv_url,
          role: data.is_admin ? 'admin' : 'student',
        };

        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }
    } catch (error) {
      console.error("Failed to fetch user profile:", error);
    }
  };

  useEffect(() => {
    const storedUser = localStorage.getItem('user');

    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);

      // 🔥 Always refresh from DB
      fetchUserProfile(parsedUser.id);
    }

    setLoading(false);
  }, []);

  const login = async (credentials) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      // ✅ ADDED: Store JWT token
      localStorage.setItem("token", data.token);

      const basicUser = {
        id: data.userId,
        email: data.email,
        name: data.name,
        role: data.role,
      };

      setUser(basicUser);
      localStorage.setItem('user', JSON.stringify(basicUser));

      // 🔥 Immediately fetch full profile
      await fetchUserProfile(data.userId);

      return basicUser;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token'); // optional cleanup
  };

  const updateProfile = (updates) => {
    const updatedUser = { ...user, ...updates };
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  const value = {
    user,
    loading,
    login,
    logout,
    updateProfile,
    isAuthenticated: !!user,
    isStudent: user?.role === 'student',
    isAdmin: user?.role === 'admin',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
