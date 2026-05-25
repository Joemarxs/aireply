import React, { useState } from "react";
import s from "./EmailCard.module.css";

export default function EmailCard({ email }) {
  const [expanded, setExpanded] = useState(false);
  const preview = email.body.length > 500 ? email.body.slice(0, 500) + "…" : email.body;

  return (
    <div className={s.card}>
      <div className={s.topRow}>
        <div className={s.tag} data-unread={email.is_unread}>
          {email.is_unread ? "UNREAD" : "READ"}
        </div>
        {email.replied && (
          <div className={s.repliedBadge}>
            ✓ REPLIED {email.replied_at ? `· ${formatDate(email.replied_at)}` : ""}
          </div>
        )}
      </div>

      <div className={s.meta}>
        <Row label="FROM"    value={email.sender} />
        <Row label="SUBJECT" value={email.subject} accent />
        {email.date && <Row label="DATE" value={formatDate(email.date)} />}
      </div>

      <div className={s.divider} />

      <div className={s.section}>
        <p className={s.sectionLabel}>ORIGINAL EMAIL</p>
        <pre className={s.body}>{expanded ? email.body : preview}</pre>
        {email.body.length > 500 && (
          <button className={s.toggle} onClick={() => setExpanded(e => !e)}>
            {expanded ? "Show less ↑" : "Show full email ↓"}
          </button>
        )}
      </div>

      {email.replied && email.reply_text && (
        <>
          <div className={s.divider} />
          <div className={s.section}>
            <p className={s.sectionLabel} style={{ color: "var(--success)" }}>YOUR REPLY</p>
            <pre className={s.body} style={{ borderLeft: "2px solid var(--success)", paddingLeft: 12 }}>
              {email.reply_text}
            </pre>
          </div>
        </>
      )}
    </div>
  );
}

function Row({ label, value, accent }) {
  return (
    <div className={s.row}>
      <span className={s.label}>{label}</span>
      <span className={`${s.value} ${accent ? s.accent : ""}`}>{value}</span>
    </div>
  );
}

function formatDate(raw) {
  if (!raw) return "";
  try {
    return new Date(raw).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
  } catch { return raw; }
}
