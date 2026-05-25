import React, { useState } from "react";
import s from "./ThreadView.module.css";

export default function ThreadView({ conversation }) {
  if (!conversation) return (
    <div className={s.empty}>← Select a conversation</div>
  );

  const { subject, messages, replied, reply_text, replied_at } = conversation;

  return (
    <div className={s.thread}>
      <div className={s.threadHeader}>
        <h3 className={s.subject}>{subject}</h3>
        <span className={s.msgCount}>{messages.length} message{messages.length !== 1 ? "s" : ""}</span>
      </div>

      <div className={s.messages}>
        {messages.map((msg, i) => (
          <MessageBubble key={msg.message_id || i} msg={msg} index={i} total={messages.length} />
        ))}

        {/* If replied via our app but the sent message isn't in IMAP thread */}
        {replied && reply_text && !messages.some(m => m.is_sent) && (
          <div className={`${s.bubble} ${s.sent}`}>
            <div className={s.bubbleHead}>
              <span className={s.bubbleSender}>You (via aireply)</span>
              <span className={s.bubbleDate}>{replied_at ? formatDate(replied_at) : ""}</span>
            </div>
            <pre className={s.bubbleBody}>{reply_text}</pre>
            <div className={s.sentTag}>SENT ✓</div>
          </div>
        )}
      </div>
    </div>
  );
}

function MessageBubble({ msg, index, total }) {
  const [expanded, setExpanded] = useState(index === total - 1); // latest open by default
  const isSent    = msg.is_sent;
  const preview   = msg.body.slice(0, 200) + (msg.body.length > 200 ? "…" : "");
  const senderName = trimSender(isSent ? "You" : msg.sender);

  return (
    <div className={`${s.bubble} ${isSent ? s.sent : s.received}`}>
      <button className={s.bubbleHead} onClick={() => setExpanded(e => !e)}>
        <div className={s.bubbleHeadLeft}>
          <span className={s.bubbleAvatar}>{senderName[0]?.toUpperCase()}</span>
          <div>
            <span className={s.bubbleSender}>{senderName}</span>
            {!isSent && <span className={s.bubbleEmail}>&nbsp;{extractEmail(msg.sender)}</span>}
          </div>
        </div>
        <div className={s.bubbleHeadRight}>
          {msg.is_unread && <span className={s.unreadPip} />}
          {isSent && <span className={s.sentTag}>SENT</span>}
          <span className={s.bubbleDate}>{formatDate(msg.date)}</span>
          <span className={s.chevron}>{expanded ? "▲" : "▼"}</span>
        </div>
      </button>

      {expanded && (
        <pre className={s.bubbleBody}>{msg.body || "(empty)"}</pre>
      )}
      {!expanded && (
        <p className={s.bubblePreview}>{preview}</p>
      )}
    </div>
  );
}

function trimSender(raw) {
  if (raw === "You") return "You";
  const match = raw.match(/^(.+?)\s*</);
  return match ? match[1].replace(/"/g, "") : raw.split("@")[0];
}

function extractEmail(raw) {
  const m = raw.match(/<([^>]+)>/);
  return m ? m[1] : raw;
}

function formatDate(raw) {
  if (!raw) return "";
  try {
    return new Date(raw).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
  } catch { return raw; }
}
