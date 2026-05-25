import React, { useState } from "react";
import { useAuth } from "./hooks/useAuth.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import App from "./App.jsx";

export default function AppRouter() {
  const { user, loading } = useAuth();
  const [page, setPage] = useState("landing"); // landing | login | register

  if (loading) return (
    <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", background: "#0d0d0d" }}>
      <div style={{ width: 28, height: 28, border: "2px solid #2a2a2a", borderTopColor: "#c8f04e", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (user) return <App />;

  if (page === "login" || page === "register") {
    return <AuthPage initialMode={page === "register" ? "register" : "login"} onBack={() => setPage("landing")} />;
  }

  return <LandingPage onLogin={() => setPage("login")} onRegister={() => setPage("register")} />;
}
