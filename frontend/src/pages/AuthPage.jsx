import React, { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth.jsx";
import { profileApi } from "../api/emailApi";
import s from "./AuthPage.module.css";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

export default function AuthPage({ initialMode = "login", onBack } = {}) {
  const { login, register, loginWithToken } = useAuth();
  const [mode,       setMode]       = useState(initialMode);
  const [identifier, setIdentifier] = useState("");
  const [username,   setUsername]   = useState("");
  const [email,      setEmail]      = useState("");
  const [password,   setPassword]   = useState("");
  const [showPw,     setShowPw]     = useState(false);
  const [error,      setError]      = useState("");
  const [busy,       setBusy]       = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  // Load Google Identity Services script
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    const script = document.createElement("script");
    script.src   = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
    return () => document.head.removeChild(script);
  }, []);

  async function handleGoogleResponse(response) {
    setGoogleBusy(true);
    setError("");
    try {
      const data = await profileApi.googleAuth({ id_token: response.credential });
      loginWithToken(data.token, { username: data.username, email: data.email });
    } catch (e) {
      setError(e.message);
    }
    setGoogleBusy(false);
  }

  // Initialise Google button after script loads
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    const init = () => {
      if (!window.google) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback:  handleGoogleResponse,
      });
      window.google.accounts.id.renderButton(
        document.getElementById("google-btn"),
        { theme: "filled_black", size: "large", width: 320, text: "continue_with" }
      );
    };
    // Retry until script is loaded
    const id = setInterval(() => { if (window.google) { init(); clearInterval(id); } }, 100);
    return () => clearInterval(id);
  }, [mode]);

  async function submit(e) {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      if (mode === "login") {
        await login(identifier, password);
      } else {
        if (password.length < 6) throw new Error("Password must be at least 6 characters.");
        await register(username, email, password);
      }
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  function switchMode(m) { setMode(m); setError(""); setIdentifier(""); setUsername(""); setEmail(""); setPassword(""); }

  return (
    <div className={s.page}>
      <div className={s.card}>
        {onBack && (
          <button className={s.backBtn} onClick={onBack}>← Back</button>
        )}
        <div className={s.brand}>
          <span className={s.brandIcon}>✉</span>
          <span className={s.brandName}>ai<span className={s.brandAccent}>reply</span></span>
        </div>

        {/* Google sign-in */}
        {GOOGLE_CLIENT_ID && (
          <div className={s.googleSection}>
            <div id="google-btn" className={s.googleBtn} />
            {googleBusy && <div className={s.googleLoading}>Signing in with Google…</div>}
            <div className={s.divider}><span>or</span></div>
          </div>
        )}

        <div className={s.tabs}>
          <button className={`${s.tab} ${mode === "login" ? s.active : ""}`} onClick={() => switchMode("login")}>Sign in</button>
          <button className={`${s.tab} ${mode === "register" ? s.active : ""}`} onClick={() => switchMode("register")}>Create account</button>
        </div>

        <form className={s.form} onSubmit={submit}>
          {mode === "login" ? (
            <Field label="USERNAME OR EMAIL">
              <input className={s.input} type="text" value={identifier} onChange={e => setIdentifier(e.target.value)}
                placeholder="username or you@example.com" autoCapitalize="none" autoCorrect="off" required autoFocus />
            </Field>
          ) : (
            <>
              <Field label="USERNAME">
                <input className={s.input} type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder="yourname" autoCapitalize="none" required autoFocus />
              </Field>
              <Field label="EMAIL">
                <input className={s.input} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
              </Field>
            </>
          )}

          <Field label="PASSWORD">
            <div className={s.pwWrap}>
              <input className={s.input} type={showPw ? "text" : "password"} value={password}
                onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
              <button type="button" className={s.eyeBtn} onClick={() => setShowPw(v => !v)} tabIndex={-1}>
                {showPw ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </Field>

          {error && <div className={s.error}>{error}</div>}

          <button className={s.submit} type="submit" disabled={busy}>
            {busy ? <span className={s.spinner} /> : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>
        <p className={s.foot}>Powered by Claude AI</p>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontFamily: "var(--mono)", fontSize: "0.62rem", letterSpacing: "0.1em", color: "var(--ink-muted)" }}>{label}</label>
      {children}
    </div>
  );
}
function Eye()    { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>; }
function EyeOff() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>; }
