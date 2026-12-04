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
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Quick Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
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
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Urgent Delivery Tracker */}
        <div className="lg:col-span-2 bg-[#FFFFFF] rounded-3xl p-6 ring-1 ring-[#D8C19A]/60 shadow-sm border border-[#D8C19A]/30">
          <div className="flex items-center justify-between pb-4 border-b border-[#D8C19A]/30">
            <div>
              <h3 className="font-serif-display text-lg font-bold text-[#3A2025]">
                Critical Delivery Pipeline
              </h3>
              <p className="text-xs text-[#7E5C30]">
                Track deadlines before wedding & reception events
              </p>
            </div>
            <button
              onClick={onShowTodayDeliveries}
              className="text-xs font-semibold text-[#6B2638] hover:underline"
            >
              View All Orders →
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
                    className={`p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                      isToday
                        ? "bg-red-50 ring-1 ring-red-200 border-l-4 border-l-red-500"
                        : "bg-[#F8F3EC]/60 ring-1 ring-[#D8C19A]/40"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-full bg-white ring-1 ring-[#D8C19A] flex items-center justify-center text-sm font-bold shadow-xs">
                        {order.name[0]}
                      </span>
                      <div>
                        <h4 className="text-sm font-bold text-[#3A2025] flex items-center gap-2">
                          <span>{order.name}</span>
                          {isToday && (
                            <span className="text-[10px] bg-red-600 text-white px-2 py-0.5 rounded-full font-bold animate-pulse">
                              DUE TODAY
                            </span>
                          )}
                        </h4>
                        <p className="text-xs text-[#7E5C30]">
                          {order.workType} • Function: {order.functionDate || "Not set"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#D8C19A]/20">
                      <div className="text-left sm:text-right">
                        <span className="text-[10px] uppercase font-bold text-[#7E5C30] block">
                          Delivery Date
                        </span>
                        <span className="text-xs font-mono font-bold text-[#3A2025]">
                          {order.deliveryDate}
                        </span>
                      </div>
                      <button
                        onClick={() => onOpenOrder(order)}
                        className="px-3 py-1.5 rounded-xl bg-white text-[#6B2638] text-xs font-semibold ring-1 ring-[#D8C19A] hover:bg-[#6B2638] hover:text-white transition-all shadow-xs"
                      >
                        View Order
                      </button>
                    </div>
                  </div>
                );
              })}

            {pendingDeliveries.length === 0 && (
              <p className="text-sm text-center py-8 text-[#7E5C30]">
                No urgent delivery pending. Good job! 🌟
              </p>
            )}
          </div>
        </div>

        {/* Right Col: Quick Atelier Actions & Summary */}
        <div className="space-y-6">
          {/* Gallery Quick Card */}
          <div className="bg-[#FFFFFF] rounded-3xl p-6 ring-1 ring-[#D8C19A]/60 shadow-sm border border-[#D8C19A]/30 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-[#6B2638]/10 text-[#6B2638] flex items-center justify-center"><ImageIcon className="w-5 h-5" /></div>
                <span className="text-xs font-mono text-[#B08A57] font-bold bg-[#F8F3EC] px-2.5 py-1 rounded-full">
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
              className="mt-6 w-full btn-atelier-primary justify-center text-xs"
            >
              Manage Live Photos & Pricing →
            </button>
          </div>

          {/* Customer CRM Quick Card */}
          <div className="bg-[#FFFFFF] rounded-3xl p-6 ring-1 ring-[#D8C19A]/60 shadow-sm border border-[#D8C19A]/30">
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
              className="mt-5 w-full btn-atelier-gold justify-center text-xs"
            >
              Open Customer CRM →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
