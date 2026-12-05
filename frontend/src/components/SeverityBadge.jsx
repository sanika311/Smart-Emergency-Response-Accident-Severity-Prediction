import React from "react";

const STYLES = {
  Slight: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Serious: "bg-amber-50 text-amber-700 border-amber-200",
  Fatal: "bg-rose-50 text-rose-700 border-rose-200",
};

const DOTS = {
  Slight: "bg-emerald-500",
  Serious: "bg-amber-500",
  Fatal: "bg-rose-500",
};

export default function SeverityBadge({ severity, size = "sm" }) {
  const badgeStyle = STYLES[severity] || "bg-slate-100 text-slate-700 border-slate-200";
  const dotStyle = DOTS[severity] || "bg-slate-400";
  const sizeClass =
    size === "lg"
      ? "px-3.5 py-1.5 text-sm font-semibold"
      : "px-2.5 py-0.5 text-xs font-medium";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${badgeStyle} ${sizeClass}`}
    >
      <span className={`h-2 w-2 rounded-full ${dotStyle}`} />
      {severity || "Unknown"}
    </span>
  );
}
