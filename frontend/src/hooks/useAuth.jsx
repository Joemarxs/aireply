import { useState, useEffect, createContext, useContext } from "react";
import { authApi } from "../api/emailApi";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) { setLoading(false); return; }
    authApi.me()
      .then(u => setUser(u))  // u already has username, email
      .catch(() => localStorage.removeItem("token"))
      .finally(() => setLoading(false));
  }, []);

  async function login(identifier, password) {
    const data = await authApi.login({ username: identifier, password });
    localStorage.setItem("token", data.token);
    // Fetch full profile to get is_staff etc.
    try {
      const profile = await authApi.me();
      setUser({ ...data, ...profile });
    } catch {
      setUser({ username: data.username, email: data.email });
    }
  }

  async function register(username, email, password) {
    const data = await authApi.register({ username, email, password });
    localStorage.setItem("token", data.token);
    setUser({ username: data.username, email: data.email });
  }

  // Used by Google OAuth after receiving token from backend
  function loginWithToken(token, userData) {
    localStorage.setItem("token", token);
    setUser(userData);
  }

  async function logout() {
    try { await authApi.logout(); } catch {}
    localStorage.removeItem("token");
    setUser(null);
  }

  // Allow profile updates to reflect in header
  function updateUser(updates) {
    setUser(prev => ({ ...prev, ...updates }));
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginWithToken, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() { return useContext(AuthContext); }
