import React, { useState, useEffect } from "react";
import { rulesApi } from "../api/emailApi";
import s from "./RulesPage.module.css";

const DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];

const RULE_TEMPLATES = [
  { name: "Skip all marketing",    action: "skip",       skip_marketing: true,  subject_contains: "", sender_contains: "" },
  { name: "Auto-reply on weekends", action: "auto_reply", allowed_days: [5,6],  skip_marketing: false },
  { name: "Auto-reply to clients", action: "auto_reply", sender_contains: "@client.com", skip_marketing: false },
  { name: "Skip no-reply senders", action: "skip",       sender_contains: "noreply", skip_marketing: false },
];

export default function RulesPage() {
  const [rules,   setRules]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [adding,  setAdding]  = useState(false);

  useEffect(() => { load(); }, []);

  function load() {
    setLoading(true);
    rulesApi.list()
      .then(r => setRules(r.rules || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  async function toggle(rule) {
    await rulesApi.update(rule.id, { is_active: !rule.is_active });
    setRules(prev => prev.map(r => r.id === rule.id ? { ...r, is_active: !r.is_active } : r));
  }

  async function del(id) {
    if (!confirm("Delete this rule?")) return;
    await rulesApi.delete(id);
    setRules(prev => prev.filter(r => r.id !== id));
  }

  function fromTemplate(tpl) {
    setAdding(true);
    setEditing({ ...EMPTY_RULE, ...tpl });
  }

  return (
    <div className={s.page}>
      <div className={s.pageHead}>
        <div>
          <p className={s.pageLabel}>AUTOMATION</p>
          <h2 className={s.pageTitle}>Reply rules</h2>
          <p className={s.pageSub}>Rules run in order before any email is processed. First match wins.</p>
        </div>
        {!adding && (
          <button className={s.addBtn} onClick={() => { setAdding(true); setEditing({ ...EMPTY_RULE }); }}>+ New rule</button>
        )}
      </div>

      {/* Templates */}
      {!adding && rules.length === 0 && !loading && (
        <div className={s.templates}>
          <p className={s.templatesLabel}>QUICK START TEMPLATES</p>
          <div className={s.templateGrid}>
            {RULE_TEMPLATES.map((t, i) => (
              <button key={i} className={s.templateCard} onClick={() => fromTemplate(t)}>
                <span className={s.templateIcon}>{t.action === "skip" ? <SkipIcon /> : <AutoIcon />}</span>
                <span className={s.templateName}>{t.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Form */}
      {adding && (
        <RuleForm
          initial={editing || EMPTY_RULE}
          onSaved={(rule) => {
            if (editing?.id) {
              setRules(prev => prev.map(r => r.id === rule.id ? rule : r));
            } else {
              setRules(prev => [...prev, rule]);
            }
            setAdding(false); setEditing(null);
          }}
          onCancel={() => { setAdding(false); setEditing(null); }}
        />
      )}

      {/* Rules list */}
      {loading && <p className={s.loading}>Loading…</p>}
      <div className={s.rulesList}>
        {rules.map((rule, i) => (
          editing?.id === rule.id && adding ? null : (
            <div key={rule.id} className={`${s.ruleCard} ${!rule.is_active ? s.inactive : ""}`}>
              <div className={s.ruleLeft}>
                <button className={`${s.toggle} ${rule.is_active ? s.toggleOn : s.toggleOff}`} onClick={() => toggle(rule)}>
                  {rule.is_active ? "ON" : "OFF"}
                </button>
                <div className={s.ruleInfo}>
                  <div className={s.ruleName}>{rule.name}</div>
                  <div className={s.ruleSummary}>{summarise(rule)}</div>
                </div>
              </div>
              <div className={s.ruleRight}>
                <span className={`${s.actionBadge} ${rule.action === "skip" ? s.badgeSkip : s.badgeAuto}`}>
                  {rule.action === "skip" ? "SKIP" : "AUTO-REPLY"}
                </span>
                <button className={s.iconBtn} onClick={() => { setEditing(rule); setAdding(true); }} title="Edit">
                  <EditIcon />
                </button>
                <button className={`${s.iconBtn} ${s.danger}`} onClick={() => del(rule.id)} title="Delete">
                  <TrashIcon />
                </button>
              </div>
            </div>
          )
        ))}
      </div>
    </div>
  );
}

const EMPTY_RULE = {
  name: "", action: "auto_reply", is_active: true, sort_order: 0,
  sender_contains: "", sender_not_contains: "",
  subject_contains: "", subject_not_contains: "",
  body_keywords: "", body_exclude_keywords: "",
  allowed_days: [], time_from: "", time_to: "",
  skip_marketing: false, custom_reply: "",
};

function RuleForm({ initial, onSaved, onCancel }) {
  const [r, setR] = useState(initial);
  const [busy,    setBusy]    = useState(false);
  const [error,   setError]   = useState("");
  const [testEmail, setTestEmail] = useState({ sender: "", subject: "", body: "" });
  const [testResult, setTestResult] = useState(null);
  const [tab,     setTab]     = useState("conditions");

  function set(field, val) { setR(prev => ({ ...prev, [field]: val })); }

  function toggleDay(d) {
    setR(prev => {
      const days = prev.allowed_days.includes(d)
        ? prev.allowed_days.filter(x => x !== d)
        : [...prev.allowed_days, d];
      return { ...prev, allowed_days: days };
    });
  }

  async function save(e) {
    e.preventDefault();
    if (!r.name.trim()) return setError("Rule name is required.");
    setBusy(true); setError("");
    try {
      const res = r.id ? await rulesApi.update(r.id, r) : await rulesApi.create(r);
      onSaved(res);
    } catch (e) { setError(e.message); }
    setBusy(false);
  }

  async function runTest() {
    if (!r.id) return;
    const res = await rulesApi.test(r.id, testEmail);
    setTestResult(res);
  }

  return (
    <div className={s.ruleForm}>
      <div className={s.formHead}>
        <span className={s.formTitle}>{r.id ? "Edit rule" : "New rule"}</span>
        <button className={s.closeBtn} onClick={onCancel}>✕</button>
      </div>

      <form onSubmit={save}>
        {/* Name + action */}
        <div className={s.formRow2}>
          <F label="RULE NAME">
            <input className={s.inp} value={r.name} onChange={e => set("name", e.target.value)} placeholder="e.g. Skip newsletters" required />
          </F>
          <F label="ACTION">
            <select className={s.inp} value={r.action} onChange={e => set("action", e.target.value)}>
              <option value="auto_reply">Auto-reply</option>
              <option value="skip">Skip (do not reply)</option>
            </select>
          </F>
        </div>

        {/* Sub-tabs */}
        <div className={s.formTabs}>
          {["conditions","schedule","reply"].map(t => (
            <button key={t} type="button" className={`${s.formTab} ${tab === t ? s.formTabActive : ""}`} onClick={() => setTab(t)}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {/* Conditions tab */}
        {tab === "conditions" && (
          <div className={s.formSection}>
            <div className={s.formRow2}>
              <F label="SENDER CONTAINS">
                <input className={s.inp} value={r.sender_contains} onChange={e => set("sender_contains", e.target.value)} placeholder="e.g. @company.com" />
              </F>
              <F label="SENDER DOES NOT CONTAIN">
                <input className={s.inp} value={r.sender_not_contains} onChange={e => set("sender_not_contains", e.target.value)} placeholder="e.g. noreply" />
              </F>
              <F label="SUBJECT CONTAINS">
                <input className={s.inp} value={r.subject_contains} onChange={e => set("subject_contains", e.target.value)} placeholder="e.g. invoice" />
              </F>
              <F label="SUBJECT DOES NOT CONTAIN">
                <input className={s.inp} value={r.subject_not_contains} onChange={e => set("subject_not_contains", e.target.value)} placeholder="e.g. newsletter" />
              </F>
              <F label="BODY KEYWORDS (any match, comma-separated)">
                <input className={s.inp} value={r.body_keywords} onChange={e => set("body_keywords", e.target.value)} placeholder="urgent, payment, deadline" />
              </F>
              <F label="EXCLUDE BODY KEYWORDS (any match, skip rule)">
                <input className={s.inp} value={r.body_exclude_keywords} onChange={e => set("body_exclude_keywords", e.target.value)} placeholder="unsubscribe, promotional" />
              </F>
            </div>
            <label className={s.checkLabel}>
              <input type="checkbox" checked={r.skip_marketing} onChange={e => set("skip_marketing", e.target.checked)} />
              Auto-detect and skip marketing/newsletter emails
            </label>
          </div>
        )}

        {/* Schedule tab */}
        {tab === "schedule" && (
          <div className={s.formSection}>
            <F label="ACTIVE ON DAYS (leave empty = every day)">
              <div className={s.dayPicker}>
                {DAYS.map((d, i) => (
                  <button key={i} type="button"
                    className={`${s.dayBtn} ${r.allowed_days.includes(i) ? s.dayActive : ""}`}
                    onClick={() => toggleDay(i)}>
                    {d}
                  </button>
                ))}
              </div>
            </F>
            <div className={s.formRow2}>
              <F label="ACTIVE FROM (24h)">
                <input className={s.inp} type="time" value={r.time_from || ""} onChange={e => set("time_from", e.target.value)} />
              </F>
              <F label="ACTIVE UNTIL (24h)">
                <input className={s.inp} type="time" value={r.time_to || ""} onChange={e => set("time_to", e.target.value)} />
              </F>
            </div>
            <p className={s.hint}>Leave time fields empty to apply at any time.</p>
          </div>
        )}

        {/* Reply tab */}
        {tab === "reply" && (
          <div className={s.formSection}>
            <F label="CUSTOM REPLY (leave empty to use AI-generated reply)">
              <textarea className={s.inp} rows={5} value={r.custom_reply}
                onChange={e => set("custom_reply", e.target.value)}
                placeholder={"Thank you for your email. I'll get back to you shortly.\n\nBest regards,"} />
            </F>
            <p className={s.hint}>Use {"{{name}}"} to insert the sender's name. If blank, Claude AI generates the reply.</p>
          </div>
        )}

        {error && <div className={s.error}>{error}</div>}

        <div className={s.formActions}>
          <button className={s.addBtn} type="submit" disabled={busy}>{busy ? "Saving…" : r.id ? "Save changes" : "Create rule"}</button>
          <button type="button" className={s.cancelBtn} onClick={onCancel}>Cancel</button>
        </div>
      </form>

      {/* Test panel (only for saved rules) */}
      {r.id && (
        <div className={s.testPanel}>
          <p className={s.testPanelTitle}>Test this rule</p>
          <div className={s.formRow2}>
            <F label="SENDER"><input className={s.inp} value={testEmail.sender} onChange={e => setTestEmail(p => ({ ...p, sender: e.target.value }))} placeholder="test@example.com" /></F>
            <F label="SUBJECT"><input className={s.inp} value={testEmail.subject} onChange={e => setTestEmail(p => ({ ...p, subject: e.target.value }))} placeholder="Re: Invoice" /></F>
          </div>
          <F label="BODY"><textarea className={s.inp} rows={3} value={testEmail.body} onChange={e => setTestEmail(p => ({ ...p, body: e.target.value }))} placeholder="Email body…" /></F>
          <button type="button" className={s.testBtn} onClick={runTest}>Run test →</button>
          {testResult && (
            <div className={`${s.testResult} ${testResult.action === "skip" ? s.testSkip : testResult.action === "auto_reply" ? s.testAuto : s.testNormal}`}>
              <strong>Result:</strong> {testResult.action === "normal" ? "No rule matched — will proceed normally" : testResult.action === "skip" ? `Skipped by rule: "${testResult.rule_matched}"` : `Auto-reply by rule: "${testResult.rule_matched}"`}
              {testResult.custom_reply && <div className={s.testCustom}>Custom reply: {testResult.custom_reply.slice(0, 100)}…</div>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function F({ label, children }) {
  return (
    <div className={s.field}>
      <label className={s.fieldLabel}>{label}</label>
      {children}
    </div>
  );
}

function summarise(rule) {
  const parts = [];
  if (rule.skip_marketing)        parts.push("skip marketing");
  if (rule.sender_contains)       parts.push(`sender contains "${rule.sender_contains}"`);
  if (rule.sender_not_contains)   parts.push(`sender ≠ "${rule.sender_not_contains}"`);
  if (rule.subject_contains)      parts.push(`subject contains "${rule.subject_contains}"`);
  if (rule.body_keywords)         parts.push(`body keywords: ${rule.body_keywords}`);
  if (rule.allowed_days.length)   parts.push(`days: ${rule.allowed_days.map(d => DAYS[d]).join(", ")}`);
  if (rule.time_from || rule.time_to) parts.push(`${rule.time_from||"00:00"}–${rule.time_to||"24:00"}`);
  return parts.length ? parts.join(" · ") : "Matches all emails";
}

function SkipIcon()  { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>; }
function AutoIcon()  { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>; }
function EditIcon()  { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>; }
function TrashIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>; }
