import React, { useState, useEffect } from "react";
import { profileApi } from "../api/emailApi";
import { useAuth } from "../hooks/useAuth.jsx";
import s from "./ProfilePage.module.css";

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    profileApi.get()
      .then(setProfile)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className={s.page}><p className={s.loading}>Loading…</p></div>;

  return (
    <div className={s.page}>
      <div className={s.pageHead}>
        <p className={s.pageLabel}>SETTINGS</p>
        <h2 className={s.pageTitle}>Profile</h2>
      </div>

      {/* Avatar / summary */}
      <div className={s.avatarCard}>
        <div className={s.avatar}>{(user?.username || "?")[0].toUpperCase()}</div>
        <div>
          <div className={s.avatarName}>{user?.username}</div>
          <div className={s.avatarEmail}>{user?.email || "No email set"}</div>
          <div className={s.avatarJoined}>
            Joined {profile?.date_joined ? new Date(profile.date_joined).toLocaleDateString([], { month: "long", year: "numeric" }) : "—"}
          </div>
        </div>
      </div>

      <div className={s.sections}>
        <ProfileForm profile={profile} onSaved={(updated) => { setProfile(p => ({ ...p, ...updated })); updateUser(updated); }} />
        <PasswordForm hasPassword={profile?.has_password} onChanged={(token) => {
          // Update stored token silently
          if (token) localStorage.setItem("token", token);
        }} />
        <DangerZone onLogout={logout} />
      </div>
    </div>
  );
}

function ProfileForm({ profile, onSaved }) {
  const [username,  setUsername]  = useState(profile?.username  || "");
  const [email,     setEmail]     = useState(profile?.email     || "");
  const [firstName, setFirstName] = useState(profile?.first_name || "");
  const [lastName,  setLastName]  = useState(profile?.last_name  || "");
  const [busy,  setBusy]  = useState(false);
  const [error, setError] = useState("");
  const [ok,    setOk]    = useState(false);

  async function save(e) {
    e.preventDefault();
    setBusy(true); setError(""); setOk(false);
    try {
      const updated = await profileApi.update({ username, email, first_name: firstName, last_name: lastName });
      onSaved(updated);
      setOk(true);
      setTimeout(() => setOk(false), 3000);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <section className={s.section}>
      <h3 className={s.sectionTitle}>Personal information</h3>
      <form className={s.form} onSubmit={save}>
        <div className={s.row2}>
          <Field label="FIRST NAME">
            <input className={s.input} value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="First" />
          </Field>
          <Field label="LAST NAME">
            <input className={s.input} value={lastName}  onChange={e => setLastName(e.target.value)}  placeholder="Last" />
          </Field>
        </div>
        <Field label="USERNAME">
          <input className={s.input} value={username} onChange={e => setUsername(e.target.value)} placeholder="yourname" required autoCapitalize="none" />
        </Field>
        <Field label="EMAIL">
          <input className={s.input} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
        </Field>
        {error && <div className={s.error}>{error}</div>}
        {ok    && <div className={s.success}>Profile updated ✓</div>}
        <button className={s.btn} type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
      </form>
    </section>
  );
}

function PasswordForm({ hasPassword, onChanged }) {
  const [current,  setCurrent]  = useState("");
  const [newPw,    setNewPw]    = useState("");
  const [confirm,  setConfirm]  = useState("");
  const [showAll,  setShowAll]  = useState(false);
  const [busy,  setBusy]  = useState(false);
  const [error, setError] = useState("");
  const [ok,    setOk]    = useState(false);

  async function save(e) {
    e.preventDefault();
    if (newPw !== confirm) return setError("Passwords do not match.");
    if (newPw.length < 6)  return setError("Password must be at least 6 characters.");
    setBusy(true); setError(""); setOk(false);
    try {
      const res = await profileApi.changePassword({
        current_password: current, new_password: newPw, confirm_password: confirm,
      });
      onChanged(res.token);
      setOk(true); setCurrent(""); setNewPw(""); setConfirm("");
      setTimeout(() => setOk(false), 3000);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <section className={s.section}>
      <h3 className={s.sectionTitle}>{hasPassword ? "Change password" : "Set a password"}</h3>
      {!hasPassword && <p className={s.sectionNote}>You signed in with Google. You can set a password to also log in with email.</p>}
      <form className={s.form} onSubmit={save}>
        {hasPassword && (
          <Field label="CURRENT PASSWORD">
            <PwInput value={current} onChange={setCurrent} show={showAll} onToggle={() => setShowAll(v => !v)} placeholder="Current password" />
          </Field>
        )}
        <Field label="NEW PASSWORD">
          <PwInput value={newPw} onChange={setNewPw} show={showAll} onToggle={() => setShowAll(v => !v)} placeholder="New password (min 6 chars)" />
        </Field>
        <Field label="CONFIRM PASSWORD">
          <PwInput value={confirm} onChange={setConfirm} show={showAll} onToggle={() => setShowAll(v => !v)} placeholder="Confirm new password" />
        </Field>
        {error && <div className={s.error}>{error}</div>}
        {ok    && <div className={s.success}>Password updated ✓</div>}
        <button className={s.btn} type="submit" disabled={busy}>{busy ? "Saving…" : hasPassword ? "Update password" : "Set password"}</button>
      </form>
    </section>
  );
}

function DangerZone({ onLogout }) {
  return (
    <section className={`${s.section} ${s.dangerSection}`}>
      <h3 className={s.sectionTitle} style={{ color: "var(--danger)" }}>Account</h3>
      <button className={s.dangerBtn} onClick={onLogout}>Sign out of all devices</button>
    </section>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontFamily: "var(--mono)", fontSize: "0.6rem", letterSpacing: "0.1em", color: "var(--ink-muted)" }}>{label}</label>
      {children}
    </div>
  );
}

function PwInput({ value, onChange, show, onToggle, placeholder }) {
  return (
    <div style={{ position: "relative" }}>
      <input
        className={s.input}
        type={show ? "text" : "password"}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{ paddingRight: 40 }}
      />
      <button type="button" onClick={onToggle}
        style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--ink-muted)", display: "flex", padding: 4 }}>
        {show
          ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
          : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        }
      </button>
    </div>
  );
}
