"use client";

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
      className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-semibold transition-all ${
        active
          ? "bg-[#6B2638] text-white shadow-md ring-1 ring-white/20"
          : "text-white/70 hover:bg-white/5 hover:text-white"
      }`}
    >
      <span className="flex items-center gap-3">
        <span className="shrink-0 flex items-center justify-center">{icon}</span>
        <span>{label}</span>
      </span>
      {badge && (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold text-white ${badgeColor}`}>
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
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  highlight?: string;
  alert?: boolean;
}) {
  return (
    <div
      className={`bg-[#FFFFFF] rounded-3xl p-5 ring-1 shadow-sm flex flex-col justify-between ${
        alert ? "ring-2 ring-red-400 bg-red-50/30" : "ring-[#D8C19A]/60"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#7E5C30]">{title}</span>
        <div className="w-10 h-10 rounded-2xl bg-[#F8F3EC] flex items-center justify-center text-[#7E5C30] shadow-2xs ring-1 ring-[#D8C19A]/40 shrink-0">{icon}</div>
      </div>
      <div className="mt-4">
        <div className={`font-serif-display text-2xl sm:text-3xl font-bold ${highlight}`}>
          {value}
        </div>
        <p className="mt-1 text-[11px] text-[#7E5C30] font-medium">{subtitle}</p>
      </div>
    </div>
  );
}

export function FilterPill({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
        active
          ? "bg-[#6B2638] text-white shadow-xs"
          : "bg-[#F8F3EC] text-[#3A2025] hover:bg-[#F1E7DC] ring-1 ring-[#D8C19A]/60"
      }`}
    >
      {label}
    </button>
  );
}
