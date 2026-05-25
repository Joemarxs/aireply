import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { CuratorProfile, TokenStore, login as apiLogin, logout as apiLogout, getMe } from '../services/api';

interface AuthContextType {
  curator: CuratorProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [curator, setCurator] = useState<CuratorProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // On mount, try to restore session from stored tokens
  useEffect(() => {
    const restore = async () => {
      const token = TokenStore.getAccess();
      if (!token) {
        setIsLoading(false);
        return;
      }
      try {
        const profile = await getMe();
        setCurator(profile);
      } catch {
        // Token expired or invalid — clear silently
        TokenStore.clear();
      } finally {
        setIsLoading(false);
      }
    };
    restore();
  }, []);

  const login = async (username: string, password: string) => {
    const data = await apiLogin(username, password);
    setCurator(data.curator);
  };

  const logout = async () => {
    await apiLogout();
    setCurator(null);
  };

  return (
    <AuthContext.Provider
      value={{
        curator,
        isAuthenticated: !!curator,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
