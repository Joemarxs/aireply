import React from "react";
import s from "./InboxList.module.css";

export default function InboxList({ emails, onSelect, selectedId, checked, onToggleCheck }) {
  if (!emails.length) return <div className={s.empty}>No emails found in inbox.</div>;

  return (
    <div className={s.list}>
      {emails.map((em, i) => {
        // selectedId is thread_id when used in bulk view alongside ThreadView
        const isActive = selectedId === em.thread_id || selectedId === em.id;
        return (
          <div
            key={em.id}
            className={`${s.row} ${isActive ? s.active : ""} ${em.is_unread ? s.unread : ""} ${em.replied ? s.replied : ""}`}
            style={{ animationDelay: `${i * 25}ms` }}
          >
            {/* Checkbox */}
            <label className={s.checkWrap} onClick={e => e.stopPropagation()}>
              <input
                type="checkbox"
                className={s.check}
                checked={!!checked[em.id]}
                onChange={() => onToggleCheck(em.id)}
              />
              <span className={s.checkBox}>{checked[em.id] ? "✓" : ""}</span>
            </label>

            {/* Row content — clicking shows the conversation thread */}
            <button className={s.content} onClick={() => onSelect(em)}>
              <div className={s.indicators}>
                {em.is_unread && !em.replied && <span className={s.dot} />}
                {em.replied && <span className={s.repliedDot}>✓</span>}
              </div>
              <div className={s.meta}>
                <span className={s.sender}>{trimSender(em.sender)}</span>
                <span className={s.subject}>{em.subject}</span>
                {em.message_count > 1 && (
                  <span className={s.threadCount}>{em.message_count} messages</span>
                )}
              </div>
              <div className={s.right}>
                {em.replied && <span className={s.repliedTag}>replied</span>}
                <span className={s.date}>{formatDate(em.date)}</span>
              </div>
            </button>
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

function formatDate(raw) {
  if (!raw) return "";
  try {
    const d = new Date(raw);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return d.toLocaleDateString([], { month: "short", day: "numeric" });
  } catch { return ""; }
}
