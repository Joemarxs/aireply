import React from "react";
import s from "./ActionBar.module.css";

export default function ActionBar({ children }) {
  return <div className={s.bar}>{children}</div>;
}

export function Btn({ onClick, disabled, variant = "default", children }) {
  return (
    <button
      className={`${s.btn} ${s[variant]}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
