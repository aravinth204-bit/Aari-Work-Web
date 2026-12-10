"use client";

import { AnimatedValue } from "./premium";
import { statusOptions } from "./types";

/** Order status pill: icon + text, so colour is never the only signal. */
export function StatusBadge({ status, size = "sm" }: { status: string; size?: "sm" | "md" }) {
  const option = statusOptions.find((s) => s.key === status) || statusOptions[0];
  const Icon = option.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border font-bold ${option.color} ${
        size === "md" ? "px-3 py-1 text-xs" : "px-2.5 py-0.5 text-[11px]"
      }`}
    >
      <Icon aria-hidden="true" className={size === "md" ? "w-3.5 h-3.5" : "w-3 h-3"} />
      {option.label}
    </span>
  );
}

export function NavItem({
  icon,
  label,
  active,
  badge,
  badgeColor = "bg-[#B08A57]",
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  badge?: string;
  badgeColor?: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`group relative w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-semibold transition-all duration-300 ${
        active
          ? "bg-gradient-to-r from-[#7A2E40] to-[#5A1F2D] text-white shadow-[0_10px_24px_-10px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.18)] ring-1 ring-[#D8C19A]/45"
          : "text-white/65 hover:bg-white/[0.06] hover:text-white"
      }`}
    >
      {/* Gold glow bar on the active item */}
      <span
        aria-hidden="true"
        className={`absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-[#D8C19A] shadow-[0_0_12px_2px_rgba(216,193,154,0.6)] transition-all duration-300 ${
          active ? "opacity-100" : "opacity-0 group-hover:opacity-30"
        }`}
      />
      <span className="flex items-center gap-3">
        <span
          className={`shrink-0 w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
            active ? "bg-white/10 text-[#E9D3AC]" : "bg-white/[0.04] group-hover:text-[#E9D3AC]"
          }`}
        >
          {icon}
        </span>
        <span>{label}</span>
      </span>
      {badge && (
        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold text-white ${badgeColor}`}>
          {badge}
        </span>
      )}
    </button>
  );
}

export function MetricCard({
  title,
  value,
  subtitle,
  icon,
  highlight = "text-[#3A2025]",
  alert = false,
  className = "",
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  highlight?: string;
  alert?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`lux-card lux-tilt p-4 sm:p-5 flex flex-col justify-between min-w-0 ${alert ? "lux-card-alert" : ""} ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] sm:text-xs font-semibold text-[#7E5C30] leading-snug">{title}</span>
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-br from-white to-[#F4E8D7] flex items-center justify-center text-[#7E5C30] shadow-[0_4px_10px_-4px_rgba(176,138,87,0.5),inset_0_1px_0_#fff] ring-1 ring-[#D8C19A]/50 shrink-0">
          {icon}
        </div>
      </div>
      <div className="mt-3 sm:mt-4 min-w-0">
        <div className={`font-serif-display text-[1.6rem] leading-tight sm:text-3xl font-bold truncate ${highlight}`}>
          <AnimatedValue value={value} />
        </div>
        <p className="mt-1 text-[11px] text-[#7E5C30] font-medium leading-snug">{subtitle}</p>
      </div>
    </div>
  );
}

export function FilterPill({
  label,
  active,
  onClick,
  icon,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 inline-flex items-center gap-1.5 min-h-11 sm:min-h-9 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-300 active:scale-95 ${
        active
          ? "bg-gradient-to-b from-[#7A2E40] to-[#521B27] text-white shadow-[0_6px_14px_-6px_rgba(107,38,56,0.7)] ring-1 ring-[#D8C19A]/50"
          : "bg-white/80 text-[#3A2025] hover:bg-white ring-1 ring-[#D8C19A]/70"
      }`}
    >
      {icon && (
        <span aria-hidden="true" className={`[&>svg]:w-3.5 [&>svg]:h-3.5 ${active ? "text-[#E9D3AC]" : "text-[#8A5A1F]"}`}>
          {icon}
        </span>
      )}
      {label}
    </button>
  );
}
