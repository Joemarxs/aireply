import React from "react";
import s from "./ReplyEditor.module.css";

export default function ReplyEditor({ value, onChange }) {
  return (
    <div className={s.wrap}>
      <div className={s.header}>
        <span className={s.tag}>AI DRAFT</span>
        <span className={s.hint}>You can edit before sending</span>
      </div>
      <textarea
        className={s.area}
        value={value}
        onChange={e => onChange(e.target.value)}
        rows={10}
        spellCheck
      />
    </div>
  );
}
