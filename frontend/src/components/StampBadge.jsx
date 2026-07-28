import React from "react";

export default function StampBadge({ passed, percentage, size = 128 }) {
  const cls = passed ? "stamp-pass" : "stamp-fail";
  const label = passed ? "PASS" : "FAIL";
  return (
    <div
      className={`stamp ${cls}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}, score ${percentage}%`}
    >
      <span className="text-[11px] tracking-[0.2em] font-semibold mt-1">{label}</span>
      <span className="text-2xl font-bold tabular leading-none mt-1">{percentage}%</span>
    </div>
  );
}
