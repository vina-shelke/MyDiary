import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, getAuthToken, setAuthToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      const token = getAuthToken();
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.getMe();
        setCurrentUser(response.user);
      } catch (err) {
        console.error('Session expired or invalid:', err.message);
        setAuthToken(null);
        setCurrentUser(null);
      } finally {
        setLoading(false);
      }
    }

    loadUser();

    function handleExpired() {
      setCurrentUser(null);
    }
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, []);

  const login = async (email, password) => {
    const res = await api.login({ email, password });
    setAuthToken(res.token);
    setCurrentUser(res.user);
    return res;
  };

  const register = async (displayName, email, password) => {
    const res = await api.register({ displayName, email, password });
    setAuthToken(res.token);
    setCurrentUser(res.user);
    return res;
  };

  const logout = () => {
    setAuthToken(null);
    setCurrentUser(null);
    try {
      sessionStorage.removeItem('mydiary_session_vek');
    } catch {}
  };

  const deleteAccount = async (password) => {
    await api.deleteAccount(password);
    logout();
  };

  return (
    <AuthContext.Provider value={{
      currentUser,
      loading,
      isAuthenticated: !!currentUser,
      login,
      register,
      logout,
      deleteAccount
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
