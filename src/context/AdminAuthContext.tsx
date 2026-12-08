import React, { createContext, useContext, useState, useEffect } from 'react';

interface AdminAuthContextType {
  isAuthenticated: boolean;
  adminEmail: string | null;
  login: (email: string, pass: string) => { success: boolean; message: string };
  logout: () => void;
  updateCredentials: (newEmail: string, newPass: string) => void;
  defaultCredentials: { email: string; pass: string };
}

const AUTH_STORAGE_KEY = 'oliva_admin_auth_session';
const CREDENTIALS_KEY = 'oliva_admin_credentials';

const DEFAULT_CREDENTIALS = {
  email: 'admin@oliva.cafe',
  pass: 'oliva2026',
};

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [credentials, setCredentials] = useState(() => {
    try {
      const saved = localStorage.getItem(CREDENTIALS_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn(e);
    }
    return DEFAULT_CREDENTIALS;
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AUTH_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [adminEmail, setAdminEmail] = useState<string | null>(() => {
    return isAuthenticated ? credentials.email : null;
  });

  const login = (email: string, pass: string): { success: boolean; message: string } => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = pass.trim();

    const expectedEmail = credentials.email.trim().toLowerCase();
    const expectedPass = credentials.pass.trim();

    // Strict credential verification against configured admin credentials
    const isValid = cleanEmail === expectedEmail && cleanPass === expectedPass;

    if (isValid) {
      setIsAuthenticated(true);
      setAdminEmail(cleanEmail);
      localStorage.setItem(AUTH_STORAGE_KEY, 'true');
      return { success: true, message: 'Welcome back, Admin!' };
    }

    return {
      success: false,
      message: 'Invalid email or password. Access denied.',
    };
  };

  const logout = () => {
    setIsAuthenticated(false);
    setAdminEmail(null);
    localStorage.removeItem(AUTH_STORAGE_KEY);
  };

  const updateCredentials = (newEmail: string, newPass: string) => {
    const updated = {
      email: newEmail.trim().toLowerCase() || credentials.email,
      pass: newPass.trim() || credentials.pass,
    };
    setCredentials(updated);
    localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(updated));
    if (isAuthenticated) {
      setAdminEmail(updated.email);
    }
  };

  return (
    <AdminAuthContext.Provider
      value={{
        isAuthenticated,
        adminEmail,
        login,
        logout,
        updateCredentials,
        defaultCredentials: credentials,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
};
