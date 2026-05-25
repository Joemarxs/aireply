import React from "react";

export default function Spinner({ label = "Working…" }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "var(--ink-muted)", fontFamily: "var(--mono)", fontSize: "0.8rem" }}>
      <svg width="14" height="14" viewBox="0 0 14 14" style={{ animation: "spin 0.8s linear infinite" }}>
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
        <circle cx="7" cy="7" r="5" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="18 12" />
      </svg>
      {label}
    </span>
  );
}
