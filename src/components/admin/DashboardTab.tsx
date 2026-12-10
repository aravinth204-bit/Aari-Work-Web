"use client";

import {
  DollarSign,
  Truck,
  Sparkles,
  Crown,
  Users,
  Image as ImageIcon,
} from "lucide-react";
import { MetricCard } from "./ui";
import type { AdminMetrics, AdminTab, EnquiryRecord } from "./types";

export default function DashboardTab({
  enquiries,
  metrics,
  galleryCount,
  todayStr,
  onSelectTab,
  onShowTodayDeliveries,
  onOpenOrder,
}: {
  enquiries: EnquiryRecord[];
  metrics: AdminMetrics;
  galleryCount: number;
  todayStr: string;
  onSelectTab: (tab: AdminTab) => void;
  onShowTodayDeliveries: () => void;
  onOpenOrder: (order: EnquiryRecord) => void;
}) {
  const pendingDeliveries = enquiries.filter((e) => e.deliveryDate && e.status !== "completed");

  return (
    <div className="space-y-5 sm:space-y-8 max-w-7xl mx-auto">
      {/* Quick Stat Cards */}
      <div className="lux-stagger grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        <MetricCard
          title="Total Revenue"
          value={`₹${metrics.monthlyRevenue.toLocaleString("en-IN")}`}
          subtitle={`Advance: ₹${metrics.monthlyAdvance.toLocaleString("en-IN")}`}
          icon={<DollarSign className="w-5 h-5 text-[#0F7A6C]" />}
          highlight="text-[#0F7A6C]"
        />
        <MetricCard
          title="Today's Deliveries"
          value={`${metrics.todayDeliveriesCount}`}
          subtitle="Blouses scheduled today"
          icon={<Truck className="w-5 h-5 text-red-600" />}
          highlight={metrics.todayDeliveriesCount > 0 ? "text-red-600" : "text-[#3A2025]"}
          alert={metrics.todayDeliveriesCount > 0}
        />
        <MetricCard
          title="In Frame (Active Work)"
          value={`${metrics.inFrameCount}`}
          subtitle="Artisans stitching now"
          icon={<Sparkles className="w-5 h-5 text-[#6B2638]" />}
          highlight="text-[#6B2638]"
        />
        <MetricCard
          title="Repeat Bride Rate"
          value={`${metrics.repeatRate}%`}
          subtitle={`${metrics.repeatCount} loyal customers`}
          icon={<Crown className="w-5 h-5 text-[#B08A57]" />}
          highlight="text-[#B08A57]"
        />
      </div>

      {/* Delivery Timeline & Urgent Action Card */}
      <div className="lux-stagger grid lg:grid-cols-3 gap-5 sm:gap-6">
        {/* Left 2 Cols: Urgent Delivery Tracker */}
        <div className="lg:col-span-2 lg:self-start lux-card p-4 sm:p-6 min-w-0">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#D8C19A]/30">
            <div className="min-w-0">
              <h3 className="font-serif-display text-lg font-bold text-[#3A2025]">
                Critical Delivery Pipeline
              </h3>
              <p className="text-xs text-[#7E5C30]">
                Track deadlines before wedding & reception events
              </p>
            </div>
            <button
              onClick={onShowTodayDeliveries}
              className="shrink-0 whitespace-nowrap rounded-full min-h-11 px-3.5 py-2 text-xs font-semibold text-[#6B2638] bg-[#6B2638]/[0.06] ring-1 ring-[#6B2638]/15 hover:bg-[#6B2638]/10 transition"
            >
              All orders →
            </button>
          </div>

          <div className="mt-5 space-y-3.5">
            {[...pendingDeliveries]
              .sort((a, b) => (a.deliveryDate! > b.deliveryDate! ? 1 : -1))
              .slice(0, 5)
              .map((order) => {
                const isToday = order.deliveryDate === todayStr;
                return (
                  <div
                    key={order.id}
                    className={`lux-press p-3.5 sm:p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-l-4 ${
                      isToday
                        ? "bg-red-50/90 ring-1 ring-red-200 border-l-red-500"
                        : "bg-white/70 ring-1 ring-[#D8C19A]/45 border-l-[#B08A57] shadow-[0_6px_16px_-12px_rgba(58,32,37,0.35)]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-br from-[#7A2E40] to-[#521B27] text-[#F4E8D7] ring-2 ring-white flex items-center justify-center text-sm font-bold shadow-[0_4px_10px_-4px_rgba(107,38,56,0.6)]">
                        {order.name[0]}
                      </span>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-[#3A2025] flex items-center gap-2 min-w-0">
                          <span className="truncate">{order.name}</span>
                          {isToday && (
                            <span className="shrink-0 text-[11px] bg-red-600 text-white px-2 py-0.5 rounded-full font-bold animate-pulse">
                              DUE TODAY
                            </span>
                          )}
                        </h4>
                        <p className="text-xs text-[#7E5C30] truncate">
                          {order.workType} • Function: {order.functionDate || "Not set"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#D8C19A]/20">
                      <div className="text-left sm:text-right">
                        <span className="text-[11px] uppercase font-bold text-[#7E5C30] block">
                          Delivery Date
                        </span>
                        <span className="text-xs font-mono font-bold text-[#3A2025]">
                          {order.deliveryDate}
                        </span>
                      </div>
                      <button
                        onClick={() => onOpenOrder(order)}
                        className="btn-atelier-gold min-h-11"
                      >
                        View Order
                      </button>
                    </div>
                  </div>
                );
              })}

            {pendingDeliveries.length === 0 && (
              <p className="text-sm text-center py-8 text-[#7E5C30]">
                No urgent delivery pending. Good job!
              </p>
            )}
          </div>
        </div>

        {/* Right Col: Quick Atelier Actions & Summary */}
        <div className="space-y-5 sm:space-y-6">
          {/* Gallery Quick Card */}
          <div className="lux-card lux-tilt p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-[#6B2638]/10 text-[#6B2638] flex items-center justify-center"><ImageIcon className="w-5 h-5" /></div>
                <span className="text-xs font-mono text-[#7A5418] font-bold bg-[#F8F3EC] px-2.5 py-1 rounded-full">
                  {galleryCount} Masterpieces
                </span>
              </div>
              <h3 className="mt-4 font-serif-display text-lg font-bold text-[#3A2025]">
                Live Website Gallery
              </h3>
              <p className="mt-1 text-xs text-[#7E5C30] leading-relaxed">
                Uploaded bridal photos instantly reflect on the public customer showcase with price tags.
              </p>
            </div>

            <button
              onClick={() => onSelectTab("gallery")}
              className="mt-6 w-full btn-atelier-primary min-h-11 justify-center text-xs"
            >
              Manage Live Photos & Pricing →
            </button>
          </div>

          {/* Customer CRM Quick Card */}
          <div className="lux-card lux-tilt p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-[#0F7A6C]/10 text-[#0F7A6C] flex items-center justify-center"><Users className="w-5 h-5" /></div>
              <span className="text-xs font-bold text-[#0F7A6C] bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                {metrics.repeatCount} Repeat Brides
              </span>
            </div>
            <h3 className="mt-4 font-serif-display text-lg font-bold text-[#3A2025]">
              Client Relationships
            </h3>
            <p className="mt-1 text-xs text-[#7E5C30]">
              Track order history, measurements and contact info.
            </p>

            <button
              onClick={() => onSelectTab("customers")}
              className="mt-5 w-full btn-atelier-gold min-h-11 justify-center text-xs"
            >
              Open Customer CRM →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
