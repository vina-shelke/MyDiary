import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, getAuthToken, setAuthToken } from '../services/api';
import { clearActiveVaultKey } from '../storage/diaryStorageEngine';

const AuthContext = createContext(null);
const SIGNED_OUT_FLAG = 'mydiary_signed_out';

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [hasExistingProfile, setHasExistingProfile] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      try {
        const profileExists = await api.hasLocalProfile();
        setHasExistingProfile(profileExists);

        if (!profileExists) {
          setLoading(false);
          return;
        }

        const signedOut = localStorage.getItem(SIGNED_OUT_FLAG) === 'true';
        if (signedOut && !getAuthToken()) {
          setLoading(false);
          return;
        }

        const response = await api.getMe();
        setAuthToken(response.token || 'local_session');
        setCurrentUser(response.user);
      } catch (err) {
        console.error('Could not load local diary profile:', err.message);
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
    try {
      localStorage.removeItem(SIGNED_OUT_FLAG);
    } catch {
      // ignore
    }
    setAuthToken(res.token);
    setHasExistingProfile(true);
    setCurrentUser(res.user);
    return res;
  };

  const register = async (displayName, email, password, pin = '') => {
    const res = await api.register({ displayName, email, password, pin });
    try {
      localStorage.removeItem(SIGNED_OUT_FLAG);
    } catch {
      // ignore
    }
    setAuthToken(res.token);
    setHasExistingProfile(true);
    setCurrentUser(res.user);
    return res;
  };

  const logout = () => {
    clearActiveVaultKey();
    setAuthToken(null);
    setCurrentUser(null);
    try {
      localStorage.setItem(SIGNED_OUT_FLAG, 'true');
      sessionStorage.removeItem('mydiary_session_vek');
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent('mydiary:locked'));
  };

  const deleteAccount = async (password) => {
    await api.deleteAccount(password);
    setHasExistingProfile(false);
    logout();
  };

  return (
    <AuthContext.Provider value={{
      currentUser,
      hasExistingProfile,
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
