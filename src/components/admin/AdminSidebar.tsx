"use client";

import Image from "next/image";
import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  Users,
  Image as ImageIcon,
  TrendingUp,
  LogOut,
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
  const go = (tab: AdminTab) => {
    onSelectTab(tab);
    onClose();
  };

  return (
    <>
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#3A2025] text-white flex flex-col justify-between transition-transform duration-300 ease-in-out md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        } shadow-2xl md:shadow-none`}
      >
        <div>
          {/* Studio Brand Header */}
          <div className="p-6 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative w-10 h-10 rounded-2xl overflow-hidden ring-1 ring-[#D8C19A]/50 bg-white/10 shadow-sm shrink-0 flex items-center justify-center p-0.5">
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
                <span className="text-[10px] text-[#D8C19A] tracking-widest uppercase font-semibold">
                  Atelier Control
                </span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="md:hidden text-white/70 hover:text-white p-2"
              aria-label="Close menu"
            >
              ✕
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
              badgeColor="bg-[#B08A57]"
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
        <div className="p-4 border-t border-white/10 space-y-3">
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-[#D8C19A] transition-colors"
          >
            <span className="flex items-center gap-2">
              <span>🌐</span>
              <span>View Live Website</span>
            </span>
            <span aria-hidden="true">↗</span>
          </Link>

          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 text-xs font-semibold transition-colors"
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
          className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-xs"
        />
      )}
    </>
  );
}
