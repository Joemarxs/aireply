import React, { useState } from "react";
import s from "./BulkReviewList.module.css";

export default function BulkReviewList({ emails, replies, onToggle, onEdit }) {
  const [expanded, setExpanded] = useState({});

  const toggle = (id) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className={s.list}>
      {emails.map((em, i) => {
        const r = replies[em.id] || {};
        const isExpanded = expanded[em.id];
        const hasReply = !!r.reply;
        const isChecked = r.checked;

        return (
          <div
            key={em.id}
            className={`${s.item} ${r.sent ? s.sent : ""} ${r.error ? s.errored : ""}`}
            style={{ animationDelay: `${i * 25}ms` }}
          >
            {/* Row header */}
            <div className={s.header}>
              <label className={s.checkWrap}>
                <input
                  type="checkbox"
                  className={s.check}
                  checked={isChecked && hasReply && !r.sent}
                  disabled={!hasReply || r.sent}
                  onChange={() => onToggle(em.id)}
                />
                <span className={s.checkBox}>
                  {r.sent ? "✓" : (isChecked && hasReply ? "✓" : "")}
                </span>
              </label>

              <div className={s.meta} onClick={() => toggle(em.id)}>
                <span className={s.sender}>{trimSender(em.sender)}</span>
                <span className={s.subject}>{em.subject}</span>
              </div>

              <div className={s.badges}>
                {r.sending && <span className={s.badge} data-type="sending">sending…</span>}
                {r.sent    && <span className={s.badge} data-type="sent">sent ✓</span>}
                {r.error   && <span className={s.badge} data-type="error">error</span>}
                {!hasReply && !r.error && <span className={s.badge} data-type="pending">generating…</span>}
                {hasReply && !r.sent && (
                  <button className={s.toggle} onClick={() => toggle(em.id)}>
                    {isExpanded ? "collapse ↑" : "review ↓"}
                  </button>
                )}
              </div>
            </div>

            {/* Expanded reply editor */}
            {isExpanded && hasReply && (
              <div className={s.editor}>
                <textarea
                  className={s.area}
                  value={r.reply}
                  onChange={e => onEdit(em.id, e.target.value)}
                  rows={6}
                  disabled={r.sent}
                />
              </div>
            )}

            {r.error && <div className={s.errorMsg}>{r.error}</div>}
          </div>
        );
      })}
    </div>
  );
}

function trimSender(raw) {
  const match = raw.match(/^(.+?)\s*</);
  return match ? match[1].replace(/"/g, "") : raw.split("@")[0];
}
