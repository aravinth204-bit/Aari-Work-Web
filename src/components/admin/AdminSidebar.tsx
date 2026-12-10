"use client";

import { useRef, useSyncExternalStore } from "react";
import Image from "next/image";
import { useFocusTrap } from "@/lib/use-focus-trap";
import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  Users,
  Image as ImageIcon,
  TrendingUp,
  LogOut,
  Globe,
  ExternalLink,
  X,
} from "lucide-react";
import { site } from "@/lib/site";
import { NavItem } from "./ui";
import type { AdminTab } from "./types";

export default function AdminSidebar({
  activeTab,
  isOpen,
  todayDeliveries,
  customerCount,
  galleryCount,
  onSelectTab,
  onClose,
  onLogout,
}: {
  activeTab: AdminTab;
  isOpen: boolean;
  todayDeliveries: number;
  customerCount: number;
  galleryCount: number;
  onSelectTab: (tab: AdminTab) => void;
  onClose: () => void;
  onLogout: () => void;
}) {
  // On phones the sidebar is an off-canvas drawer: while closed it must not be
  // reachable by Tab / screen readers; while open it behaves as a modal.
  const isDesktop = useSyncExternalStore(subscribeDesktop, readDesktop, () => false);
  const drawerMode = !isDesktop;
  const asideRef = useRef<HTMLElement>(null);
  useFocusTrap(asideRef, drawerMode && isOpen);

  const go = (tab: AdminTab) => {
    onSelectTab(tab);
    onClose();
  };

  return (
    <>
      <aside
        ref={asideRef}
        inert={drawerMode && !isOpen}
        role={drawerMode && isOpen ? "dialog" : undefined}
        aria-modal={drawerMode && isOpen ? true : undefined}
        aria-label="Admin menu"
        className={`fixed inset-y-0 left-0 z-50 w-[min(18rem,85vw)] md:w-72 overflow-hidden text-white flex flex-col justify-between transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] md:translate-x-0 ${
          // Shadow only while open: a hidden drawer's shadow bled onto the phone screen edge
          isOpen ? "translate-x-0 shadow-[24px_0_60px_-20px_rgba(0,0,0,0.55)]" : "-translate-x-full md:translate-x-0"
        }`}
        style={{
          background:
            "radial-gradient(420px 300px at 0% 0%, rgba(176,138,87,0.28), transparent 60%), radial-gradient(360px 320px at 100% 100%, rgba(122,46,64,0.55), transparent 60%), linear-gradient(180deg, #3A2025 0%, #2A151A 100%)",
        }}
      >
        {/* Gold hairline on the inner edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-[#D8C19A]/45 to-transparent"
        />
        <div className="relative min-h-0 overflow-y-auto">
          {/* Studio Brand Header */}
          <div className="p-5 md:p-6 border-b border-white/10 flex items-center justify-between" style={{ paddingTop: "max(1.25rem, env(safe-area-inset-top))" }}>
            <div className="flex items-center gap-3">
              <div className="relative w-11 h-11 rounded-2xl overflow-hidden ring-1 ring-[#D8C19A]/60 bg-white/10 shadow-[0_0_24px_-4px_rgba(216,193,154,0.55)] shrink-0 flex items-center justify-center p-0.5">
                <Image
                  src="/images/Logo-256.png"
                  alt={site.name}
                  width={40}
                  height={40}
                  className="w-full h-full object-contain rounded-xl"
                  priority
                />
              </div>
              <div>
                <h2 className="font-serif-display text-lg font-bold tracking-tight text-white">
                  Tales by Threads
                </h2>
                <span className="text-[11px] text-[#D8C19A] tracking-widest uppercase font-semibold">
                  Atelier Control
                </span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="md:hidden w-11 h-11 flex items-center justify-center rounded-xl text-white/70 hover:text-white hover:bg-white/10"
              aria-label="Close menu"
            >
              <X aria-hidden="true" className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5">
            <NavItem
              icon={<LayoutDashboard className="w-4 h-4" />}
              label="Dashboard"
              active={activeTab === "dashboard"}
              onClick={() => go("dashboard")}
            />
            <NavItem
              icon={<Package className="w-4 h-4" />}
              label="Orders & Deliveries"
              active={activeTab === "orders"}
              badge={todayDeliveries > 0 ? `${todayDeliveries} Today` : undefined}
              badgeColor="bg-red-500"
              onClick={() => go("orders")}
            />
            <NavItem
              icon={<Users className="w-4 h-4" />}
              label="Customer CRM"
              active={activeTab === "customers"}
              badge={`${customerCount}`}
              badgeColor="bg-white/20"
              onClick={() => go("customers")}
            />
            <NavItem
              icon={<ImageIcon className="w-4 h-4" />}
              label="Live Gallery Studio"
              active={activeTab === "gallery"}
              badge={`${galleryCount}`}
              badgeColor="bg-[#8A5A1F]"
              onClick={() => go("gallery")}
            />
            <NavItem
              icon={<TrendingUp className="w-4 h-4" />}
              label="Revenue & Finance"
              active={activeTab === "revenue"}
              onClick={() => go("revenue")}
            />
          </nav>
        </div>

        {/* Bottom Profile & Actions */}
        <div className="relative p-4 border-t border-white/10 space-y-3" style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}>
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between min-h-11 px-3.5 py-3 rounded-xl bg-white/[0.06] hover:bg-white/10 ring-1 ring-white/10 text-xs text-[#E9D3AC] transition-colors"
          >
            <span className="flex items-center gap-2">
              <Globe aria-hidden="true" className="w-4 h-4" />
              <span>View Live Website</span>
            </span>
            <ExternalLink aria-hidden="true" className="w-3.5 h-3.5" />
          </Link>

          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 min-h-11 px-3.5 py-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 ring-1 ring-red-400/20 text-red-200 text-xs font-semibold transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout Atelier</span>
          </button>
        </div>
      </aside>

      {/* Backdrop for mobile drawer */}
      {isOpen && (
        <div
          onClick={onClose}
          className="lux-backdrop fixed inset-0 bg-[#2A151A]/55 z-40 md:hidden backdrop-blur-sm"
        />
      )}
    </>
  );
}

const DESKTOP_QUERY = "(min-width: 768px)";
function subscribeDesktop(onChange: () => void) {
  const mq = window.matchMedia(DESKTOP_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
function readDesktop() {
  return window.matchMedia(DESKTOP_QUERY).matches;
}
