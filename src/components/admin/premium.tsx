"use client";

import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  Package,
  Users,
  Image as ImageIcon,
  TrendingUp,
} from "lucide-react";
import type { AdminTab } from "./types";

const MAX_TILT_DEG = 6;

/**
 * Subtle 3D tilt for every `.lux-tilt` card on the page, with one shared
 * document listener instead of one per card (so cards that mount later, like
 * after login, work too). It only reacts to a real mouse, so phones and
 * tablets keep plain, steady cards. Reduced-motion users get no tilt.
 */
export function useAdminTilt() {
  useEffect(() => {
    const root = document.documentElement;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let active: HTMLElement | null = null;
    let frame = 0;

    const reset = (el: HTMLElement) => {
      el.classList.remove("is-tilting");
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const card = (e.target as HTMLElement | null)?.closest<HTMLElement>(".lux-tilt") ?? null;
      if (card !== active) {
        if (active) reset(active);
        active = card;
      }
      if (!card) return;
      const { clientX, clientY } = e;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = card.getBoundingClientRect();
        const px = (clientX - r.left) / r.width; // 0..1
        const py = (clientY - r.top) / r.height;
        // Big cards tilt less, so wide panels do not swing
        const scale = Math.min(1, 360 / Math.max(r.width, r.height));
        card.classList.add("is-tilting");
        card.style.setProperty("--ry", `${((px - 0.5) * 2 * MAX_TILT_DEG * scale).toFixed(2)}deg`);
        card.style.setProperty("--rx", `${((0.5 - py) * 2 * MAX_TILT_DEG * scale).toFixed(2)}deg`);
        card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      });
    };

    const onLeave = () => {
      cancelAnimationFrame(frame);
      if (active) reset(active);
      active = null;
    };

    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, []);
}

/**
 * Counts the number inside a display string up from its previous value
 * ("₹12,500" → animates 0…12,500 keeping the "₹"). Text without a number is
 * shown as is.
 */
export function AnimatedValue({ value, durationMs = 900 }: { value: string; durationMs?: number }) {
  const match = /^(\D*)([\d,]+)(.*)$/.exec(value);
  const target = match ? Number(match[2].replace(/,/g, "")) : NaN;
  const [shown, setShown] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    if (!Number.isFinite(target)) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = fromRef.current;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = reduced ? 1 : Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      const current = Math.round(from + (target - from) * eased);
      setShown(current);
      if (p < 1) frame = requestAnimationFrame(tick);
      else fromRef.current = target;
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      fromRef.current = target;
    };
  }, [target, durationMs]);

  if (!match || !Number.isFinite(target)) return <>{value}</>;
  const usesGrouping = match[2].includes(",") || target >= 1000;
  const text = usesGrouping ? shown.toLocaleString("en-IN") : String(shown);
  return (
    <span className="tabular-nums" aria-label={value}>
      <span aria-hidden="true">
        {match[1]}
        {text}
        {match[3]}
      </span>
    </span>
  );
}

const MOBILE_TABS: { tab: AdminTab; label: string; Icon: typeof Package }[] = [
  { tab: "dashboard", label: "Home", Icon: LayoutDashboard },
  { tab: "orders", label: "Orders", Icon: Package },
  { tab: "customers", label: "Clients", Icon: Users },
  { tab: "gallery", label: "Gallery", Icon: ImageIcon },
  { tab: "revenue", label: "Money", Icon: TrendingUp },
];

/** Thumb-reach tab bar for phones (the sidebar is the desktop navigation). */
export function MobileTabBar({
  activeTab,
  ordersBadge,
  onSelectTab,
}: {
  activeTab: AdminTab;
  ordersBadge: number;
  onSelectTab: (tab: AdminTab) => void;
}) {
  return (
    <nav
      aria-label="Admin sections"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 px-3 pt-2 bg-white/85 backdrop-blur-xl border-t border-[#D8C19A]/50 shadow-[0_-10px_30px_-12px_rgba(58,32,37,0.25)]"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      <ul className="grid grid-cols-5 gap-1">
        {MOBILE_TABS.map(({ tab, label, Icon }) => {
          const active = tab === activeTab;
          return (
            <li key={tab}>
              <button
                type="button"
                onClick={() => onSelectTab(tab)}
                aria-current={active ? "page" : undefined}
                className={`relative w-full min-h-[52px] flex flex-col items-center justify-center gap-0.5 rounded-2xl text-[10px] font-bold tracking-wide transition-all duration-300 active:scale-95 ${
                  active
                    ? "bg-gradient-to-b from-[#7A2E40] to-[#521B27] text-white shadow-[0_6px_16px_-6px_rgba(107,38,56,0.7)] ring-1 ring-[#D8C19A]/50"
                    : "text-[#7E5C30]"
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? "text-[#E9D3AC]" : ""}`} />
                <span>{label}</span>
                {tab === "orders" && ordersBadge > 0 && (
                  <span className="absolute top-1 right-2 min-w-4 h-4 px-1 rounded-full bg-red-600 text-white text-[9px] leading-4 text-center ring-2 ring-white">
                    {ordersBadge}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
