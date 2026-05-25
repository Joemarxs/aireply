import React from "react";
import s from "./ConversationList.module.css";

export default function ConversationList({ conversations, selectedId, onSelect }) {
  if (!conversations.length) return (
    <div className={s.empty}>No conversations found.</div>
  );
  return (
    <div className={s.list}>
      {conversations.map((conv, i) => (
        <button
          key={conv.thread_id}
          className={`${s.row} ${selectedId === conv.thread_id ? s.active : ""} ${conv.is_unread ? s.unread : ""} ${conv.replied ? s.replied : ""}`}
          onClick={() => onSelect(conv)}
          style={{ animationDelay: `${i * 20}ms` }}
        >
          <div className={s.rowTop}>
            <span className={s.sender}>{firstParticipant(conv)}</span>
            <span className={s.date}>{formatDate(conv.last_date)}</span>
          </div>
          <div className={s.rowMid}>
            <span className={s.subject}>{conv.subject}</span>
          </div>
          <div className={s.rowBot}>
            <span className={s.count}>{conv.message_count} message{conv.message_count !== 1 ? "s" : ""}</span>
            <div className={s.badges}>
              {conv.is_unread && !conv.replied && <span className={s.unreadDot} />}
              {conv.replied && <span className={s.repliedTag}>✓ replied</span>}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}

function firstParticipant(conv) {
  const p = conv.participants[0] || "";
  const match = p.match(/^(.+?)\s*</);
  if (match) return match[1].replace(/"/g, "");
  return p.split("@")[0];
}

function formatDate(raw) {
  if (!raw) return "";
  try {
    const d = new Date(raw);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const diff = (now - d) / 86400000;
    if (diff < 7) return d.toLocaleDateString([], { weekday: "short" });
    return d.toLocaleDateString([], { month: "short", day: "numeric" });
  } catch { return ""; }
}
