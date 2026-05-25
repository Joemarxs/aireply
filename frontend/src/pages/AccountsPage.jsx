import React, { useState, useEffect } from "react";
import { authApi } from "../api/emailApi";
import s from "./AccountsPage.module.css";

const PROVIDERS = [
  { id: "zoho",    name: "Zoho Mail",         icon: "Z", color: "#e05c2a" },
  { id: "gmail",   name: "Gmail",             icon: "G", color: "#ea4335" },
  { id: "outlook", name: "Outlook",           icon: "O", color: "#0078d4" },
  { id: "yahoo",   name: "Yahoo Mail",        icon: "Y", color: "#6001d2" },
  { id: "custom",  name: "Custom IMAP/SMTP",  icon: "✎", color: "#666"    },
];

const DEFAULTS = {
  zoho:    { imap_host: "imap.zoho.com",         imap_port: 993, smtp_host: "smtp.zoho.com",         smtp_port: 465 },
  gmail:   { imap_host: "imap.gmail.com",        imap_port: 993, smtp_host: "smtp.gmail.com",        smtp_port: 465 },
  outlook: { imap_host: "outlook.office365.com", imap_port: 993, smtp_host: "smtp.office365.com",    smtp_port: 587 },
  yahoo:   { imap_host: "imap.mail.yahoo.com",   imap_port: 993, smtp_host: "smtp.mail.yahoo.com",   smtp_port: 465 },
  custom:  { imap_host: "",                       imap_port: 993, smtp_host: "",                      smtp_port: 465 },
};

const HELP = {
  zoho:    "Use an App-Specific Password from Zoho Account → Security → App Passwords. Make sure IMAP is enabled in Zoho Mail settings.",
  gmail:   "Enable IMAP in Gmail settings, then create an App Password in Google Account → Security → 2-Step Verification → App passwords.",
  outlook: "Use your regular Outlook password or an app password if you have 2FA enabled.",
  yahoo:   "Generate an App Password in Yahoo Account Security settings.",
  custom:  "Enter your mail server's IMAP and SMTP settings manually.",
};

export default function AccountsPage() {
  const [accounts, setAccounts] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [adding,   setAdding]   = useState(false);
  const [editing,  setEditing]  = useState(null);
  const [limitMsg, setLimitMsg] = useState("");   // account id or null

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const { accounts: list } = await authApi.getAccounts();
      setAccounts(list);
    } catch {}
    setLoading(false);
  }

  function onSaved(account) {
    setAccounts(prev => {
      const idx = prev.findIndex(a => a.id === account.id);
      if (idx >= 0) { const n = [...prev]; n[idx] = account; return n; }
      return [...prev, account];
    });
    setAdding(false);
    setEditing(null);
  }

  async function onDelete(id) {
    if (!confirm("Remove this account?")) return;
    await authApi.deleteAccount(id);
    setAccounts(prev => prev.filter(a => a.id !== id));
  }

  async function onSetDefault(id) {
    const updated = await authApi.updateAccount(id, { is_default: true });
    setAccounts(prev => prev.map(a => ({ ...a, is_default: a.id === id })));
  }

  const providerMap = Object.fromEntries(PROVIDERS.map(p => [p.id, p]));

  return (
    <div className={s.page}>
      <div className={s.pageHead}>
        <div>
          <p className={s.pageLabel}>SETTINGS</p>
          <h2 className={s.pageTitle}>Email accounts</h2>
          <p className={s.pageSub}>Connect your email accounts to fetch and reply to emails.</p>
        </div>
        {!adding && (
          <button className={s.addBtn} onClick={() => { setAdding(true); setEditing(null); }}>
            + Add account
          </button>
        )}
      </div>

      {limitMsg && (
        <div style={{ fontFamily:"var(--mono)", fontSize:"0.75rem", color:"var(--accent)", background:"#0f1300", border:"1px solid var(--accent-dim)", borderRadius:"var(--radius)", padding:"12px 16px", marginBottom:16, lineHeight:1.6 }}>
          ⚠ {limitMsg}
          <button style={{ marginLeft:12, background:"none", border:"none", fontFamily:"var(--mono)", fontSize:"0.7rem", color:"var(--accent)", cursor:"pointer", textDecoration:"underline" }} onClick={() => setLimitMsg("")}>Dismiss</button>
        </div>
      )}
      {loading && <p className={s.loading}>Loading…</p>}

      {/* Account list */}
      {!loading && accounts.length === 0 && !adding && (
        <div className={s.empty}>
          <p className={s.emptyIcon}>✉</p>
          <p className={s.emptyTitle}>No accounts connected</p>
          <p className={s.emptySub}>Add an email account to get started.</p>
          <button className={s.addBtnLg} onClick={() => setAdding(true)}>+ Connect account</button>
        </div>
      )}

      <div className={s.list}>
        {accounts.map(acc => (
          editing === acc.id
            ? <AccountForm key={acc.id} existing={acc} onSaved={onSaved} onCancel={() => setEditing(null)} />
            : (
              <div key={acc.id} className={`${s.accountCard} ${acc.is_default ? s.isDefault : ""}`}>
                <div className={s.accountLeft}>
                  <div className={s.providerIcon} style={{ background: providerMap[acc.provider]?.color + "22", color: providerMap[acc.provider]?.color }}>
                    {providerMap[acc.provider]?.icon}
                  </div>
                  <div>
                    <div className={s.accountName}>{acc.label || acc.email_address}</div>
                    <div className={s.accountEmail}>{acc.email_address}</div>
                    <div className={s.accountMeta}>{providerMap[acc.provider]?.name} · fetches {acc.fetch_limit ?? 20} emails</div>
                  </div>
                </div>
                <div className={s.accountRight}>
                  {acc.is_default && <span className={s.defaultBadge}>Default</span>}
                  <TestBtn accountId={acc.id} />
                  {!acc.is_default && (
                    <button className={s.iconBtn} onClick={() => onSetDefault(acc.id)} title="Set as default">☆</button>
                  )}
                  <button className={s.iconBtn} onClick={() => { setEditing(acc.id); setAdding(false); }} title="Edit">✎</button>
                  <button className={`${s.iconBtn} ${s.danger}`} onClick={() => onDelete(acc.id)} title="Remove">✕</button>
                </div>
              </div>
            )
        ))}

        {adding && <AccountForm onSaved={onSaved} onCancel={() => setAdding(false)} />}
      </div>
    </div>
  );
}

function TestBtn({ accountId }) {
  const [status, setStatus] = useState("idle"); // idle|testing|ok|fail
  const [msg,    setMsg]    = useState("");

  async function test() {
    setStatus("testing"); setMsg("");
    try {
      const res = await authApi.testAccount(accountId);
      setStatus(res.ok ? "ok" : "fail");
      setMsg(res.message);
    } catch (e) {
      setStatus("fail"); setMsg(e.message);
    }
    setTimeout(() => setStatus("idle"), 4000);
  }

  return (
    <div className={s.testWrap}>
      <button className={`${s.iconBtn} ${status === "ok" ? s.ok : status === "fail" ? s.fail : ""}`} onClick={test} title="Test connection" disabled={status === "testing"}>
        {status === "testing" ? "…" : status === "ok" ? "✓" : status === "fail" ? "✗" : "⚡"}
      </button>
      {msg && <span className={`${s.testMsg} ${status === "ok" ? s.ok : s.fail}`}>{msg}</span>}
    </div>
  );
}

function AccountForm({ existing, onSaved, onCancel }) {
  const isEdit = !!existing;
  const [provider, setProvider] = useState(existing?.provider || "zoho");
  const [label,    setLabel]    = useState(existing?.label    || "");
  const [emailAddr,setEmailAddr]= useState(existing?.email_address || "");
  const [password, setPassword] = useState("");
  const [showPw,   setShowPw]   = useState(false);
  const [imapHost, setImapHost] = useState(existing?.imap_host || DEFAULTS.zoho.imap_host);
  const [imapPort, setImapPort] = useState(existing?.imap_port || 993);
  const [smtpHost, setSmtpHost] = useState(existing?.smtp_host || DEFAULTS.zoho.smtp_host);
  const [smtpPort, setSmtpPort] = useState(existing?.smtp_port || 465);
  const [fetchLimit, setFetchLimit] = useState(existing?.fetch_limit || 20);
  const [showAdv,  setShowAdv]  = useState(provider === "custom");
  const [busy,     setBusy]     = useState(false);
  const [error,    setError]    = useState("");

  function onProviderChange(p) {
    setProvider(p);
    const d = DEFAULTS[p];
    setImapHost(d.imap_host); setImapPort(d.imap_port);
    setSmtpHost(d.smtp_host); setSmtpPort(d.smtp_port);
    setShowAdv(p === "custom");
  }

  async function save(e) {
    e.preventDefault();
    if (!emailAddr) return setError("Email address is required.");
    if (!isEdit && !password) return setError("App password is required.");
    setBusy(true); setError("");
    const payload = {
      provider, label, email_address: emailAddr,
      imap_host: imapHost, imap_port: imapPort,
      smtp_host: smtpHost, smtp_port: smtpPort,
      fetch_limit: Number(fetchLimit),
      ...(password ? { app_password: password } : {}),
    };
    try {
      const result = isEdit
        ? await authApi.updateAccount(existing.id, payload)
        : await authApi.createAccount(payload);
      onSaved(result.id ? result : { ...existing, ...payload });
    } catch (e) {
      if (e.message.includes("limit_reached") || e.message.includes("plan allows")) {
        setError(e.message + " Go to the Plan tab to upgrade.");
      } else {
        setError(e.message);
      }
    }
    setBusy(false);
  }

  const provInfo = PROVIDERS.find(p => p.id === provider);

  return (
    <div className={s.formCard}>
      <div className={s.formHead}>
        <span className={s.formTitle}>{isEdit ? "Edit account" : "Connect account"}</span>
        <button className={s.cancelBtn} onClick={onCancel}>✕</button>
      </div>

      <form className={s.form} onSubmit={save}>
        {/* Provider picker */}
        <div className={s.providerGrid}>
          {PROVIDERS.map(p => (
            <button
              key={p.id} type="button"
              className={`${s.providerBtn} ${provider === p.id ? s.providerActive : ""}`}
              style={provider === p.id ? { borderColor: p.color, color: p.color } : {}}
              onClick={() => onProviderChange(p.id)}
            >
              <span className={s.providerBtnIcon} style={{ background: p.color + "22", color: p.color }}>{p.icon}</span>
              <span className={s.providerBtnName}>{p.name}</span>
            </button>
          ))}
        </div>

        {/* Help text */}
        <div className={s.helpBox}>
          <span className={s.helpIcon}>ℹ</span>
          <span className={s.helpText}>{HELP[provider]}</span>
        </div>

        <FormField label="LABEL (optional)">
          <input className={s.input} type="text" value={label} onChange={e => setLabel(e.target.value)} placeholder={`e.g. Work ${provInfo?.name}`} />
        </FormField>

        <FormField label="EMAIL ADDRESS">
          <input className={s.input} type="email" value={emailAddr} onChange={e => setEmailAddr(e.target.value)} placeholder="you@example.com" required />
        </FormField>

        <FormField label={isEdit ? "APP PASSWORD (leave blank to keep current)" : "APP PASSWORD"}>
          <div className={s.pwWrap}>
            <input
              className={s.input}
              type={showPw ? "text" : "password"}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={isEdit ? "••••••••" : "Enter app-specific password"}
              required={!isEdit}
            />
            <button type="button" className={s.eyeBtn} onClick={() => setShowPw(v => !v)}>
              {showPw ? <EyeOff /> : <Eye />}
            </button>
          </div>
        </FormField>

        <FormField label="FETCH LIMIT">
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <input
              className={s.input}
              type="number"
              min="5" max="200"
              value={fetchLimit}
              onChange={e => setFetchLimit(e.target.value)}
              placeholder="20"
            />
            <span style={{ fontFamily: "var(--mono)", fontSize: "0.62rem", color: "var(--ink-dim)" }}>
              How many emails to fetch per sync (5–200). Lower = faster, higher = more history.
            </span>
          </div>
        </FormField>

        {/* Advanced toggle */}
        <button type="button" className={s.advToggle} onClick={() => setShowAdv(v => !v)}>
          {showAdv ? "▲" : "▼"} Advanced server settings
        </button>

        {showAdv && (
          <div className={s.advGrid}>
            <FormField label="IMAP HOST">
              <input className={s.input} value={imapHost} onChange={e => setImapHost(e.target.value)} placeholder="imap.example.com" />
            </FormField>
            <FormField label="IMAP PORT">
              <input className={s.input} type="number" value={imapPort} onChange={e => setImapPort(Number(e.target.value))} />
            </FormField>
            <FormField label="SMTP HOST">
              <input className={s.input} value={smtpHost} onChange={e => setSmtpHost(e.target.value)} placeholder="smtp.example.com" />
            </FormField>
            <FormField label="SMTP PORT">
              <input className={s.input} type="number" value={smtpPort} onChange={e => setSmtpPort(Number(e.target.value))} />
            </FormField>
          </div>
        )}

        {error && <div className={s.error}>{error}</div>}

        <div className={s.formActions}>
          <button className={s.saveBtn} type="submit" disabled={busy}>
            {busy ? "Saving…" : isEdit ? "Save changes" : "Connect account"}
          </button>
          <button type="button" className={s.cancelBtnSm} onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

function FormField({ label, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontFamily: "var(--mono)", fontSize: "0.6rem", letterSpacing: "0.1em", color: "var(--ink-muted)" }}>{label}</label>
      {children}
    </div>
  );
}

function Eye() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>;
}
function EyeOff() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>;
}
