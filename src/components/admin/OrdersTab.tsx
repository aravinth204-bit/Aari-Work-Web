"use client";

import {
  Search,
  MessageCircle,
  Printer,
  Download,
  AlertTriangle,
  Siren,
  AlarmClock,
  Scissors,
  Shirt,
  PackageCheck,
} from "lucide-react";
import { FilterPill, StatusBadge } from "./ui";
import type { AdminMetrics, EnquiryRecord } from "./types";
import { exportOrdersToCSV, generateWhatsAppMessage, tomorrowIso } from "./utils";

export default function OrdersTab({
  orders,
  metrics,
  todayStr,
  searchQuery,
  statusFilter,
  onSearchChange,
  onStatusFilterChange,
  onOpenOrder,
  onPrintOrder,
}: {
  orders: EnquiryRecord[];
  metrics: AdminMetrics;
  todayStr: string;
  searchQuery: string;
  statusFilter: string;
  onSearchChange: (query: string) => void;
  onStatusFilterChange: (filter: string) => void;
  onOpenOrder: (order: EnquiryRecord) => void;
  onPrintOrder: (order: EnquiryRecord) => void;
}) {
  const tomorrowStr = tomorrowIso();

  return (
    <div className="space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* Filter & Search Bar */}
      <div className="lux-card lux-rise relative z-10 p-3 sm:p-5 flex flex-col xl:flex-row gap-3 sm:gap-4 justify-between items-stretch xl:items-center">
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex-1 xl:w-72 xl:flex-none">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search name, mobile, city..."
              aria-label="Search"
              className="lux-input pl-10 pr-4 py-2.5 text-xs"
            />
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7E5C30]/70" />
          </div>
          <button
            type="button"
            onClick={() => exportOrdersToCSV(orders, "tales-by-threads-orders")}
            className="btn-atelier-subtle min-h-11 min-w-11 !px-3 shrink-0"
            title="Export Filtered Orders as CSV Spreadsheet"
            aria-label="Export orders as CSV"
          >
            <Download className="w-4 h-4 text-[#B08A57]" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
        </div>

        {/* Phones: one swipeable row of filters; wraps on bigger screens */}
        <div className="lux-scroll-x -mx-3 px-3 sm:mx-0 sm:px-0 flex flex-nowrap sm:flex-wrap overflow-x-auto sm:overflow-visible items-center gap-2 pb-0.5">
          <FilterPill
            label="All Orders"
            active={statusFilter === "all"}
            onClick={() => onStatusFilterChange("all")}
          />
          {metrics.overdueDeliveriesCount > 0 && (
            <FilterPill
              icon={<AlertTriangle />}
              label={`Overdue (${metrics.overdueDeliveriesCount})`}
              active={statusFilter === "overdue_delivery"}
              onClick={() => onStatusFilterChange("overdue_delivery")}
            />
          )}
          <FilterPill
            icon={<Siren />}
            label={`Today (${metrics.todayDeliveriesCount})`}
            active={statusFilter === "today_delivery"}
            onClick={() => onStatusFilterChange("today_delivery")}
          />
          {metrics.tomorrowDeliveriesCount > 0 && (
            <FilterPill
              icon={<AlarmClock />}
              label={`Tomorrow (${metrics.tomorrowDeliveriesCount})`}
              active={statusFilter === "tomorrow_delivery"}
              onClick={() => onStatusFilterChange("tomorrow_delivery")}
            />
          )}
          <FilterPill
            icon={<Scissors />}
            label="In Frame"
            active={statusFilter === "in_progress"}
            onClick={() => onStatusFilterChange("in_progress")}
          />
          <FilterPill
            icon={<Shirt />}
            label="Trial Fixed"
            active={statusFilter === "fitting_fixed"}
            onClick={() => onStatusFilterChange("fitting_fixed")}
          />
          <FilterPill
            icon={<PackageCheck />}
            label="Completed"
            active={statusFilter === "completed"}
            onClick={() => onStatusFilterChange("completed")}
          />

        </div>
      </div>

      {/* DESKTOP HIGH-DENSITY LEDGER TABLE (Hidden on mobile) */}
      <div className="hidden md:block lux-card lux-rise overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-gradient-to-b from-[#FBF6EE] to-[#F4E8D7]/70 text-[#7E5C30] uppercase font-bold text-[11px] tracking-wider border-b border-[#D8C19A]/50">
              <th className="py-3.5 px-4 font-semibold">Order Ref</th>
              <th className="py-3.5 px-4 font-semibold">Bride / Customer</th>
              <th className="py-3.5 px-4 font-semibold">Blouse Work</th>
              <th className="py-3.5 px-4 font-semibold">Delivery Target</th>
              <th className="py-3.5 px-4 font-semibold">Muhurtham</th>
              <th className="py-3.5 px-4 font-semibold text-right">Bill / Balance</th>
              <th className="py-3.5 px-4 font-semibold text-center">Status</th>
              <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D8C19A]/20">
            {orders.map((order) => {
              const isToday = order.deliveryDate === todayStr;
              const isOverdue = Boolean(order.deliveryDate && order.deliveryDate < todayStr && order.status !== "completed");
              const isTomorrow = order.deliveryDate === tomorrowStr;

              const totalAmt = order.orderAmount || 0;
              const advAmt = order.advanceAmount || 0;
              const balAmt = Math.max(0, totalAmt - advAmt);

              return (
                <tr
                  key={order.id}
                  onClick={() => onOpenOrder(order)}
                  className={`hover:bg-[#FBF3E6] cursor-pointer transition-colors group ${
                    isOverdue
                      ? "bg-red-100/40"
                      : isToday
                      ? "bg-amber-50/50"
                      : ""
                  }`}
                >
                  <td className="py-3.5 px-4 font-mono font-bold text-[#6B2638]">
                    ORD-#{order.id}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-bold text-[#3A2025] block group-hover:text-[#6B2638] transition-colors text-sm">
                      {order.name}
                    </span>
                    <span className="text-[11px] text-[#7E5C30] font-mono">
                      {order.mobile}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-medium text-[#3A2025] block">
                      {order.workType}
                    </span>
                    {order.city && (
                      <span className="text-[11px] text-[#7E5C30] block">
                        {order.city}
                      </span>
                    )}
                    {order.budget && (
                      <span className="text-[11px] font-semibold text-[#7A5418] block">
                        Budget: {order.budget}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono">
                    {isOverdue ? (
                      <span className="inline-flex items-center gap-1 font-bold text-red-700 bg-red-100 px-2.5 py-0.5 rounded-full text-xs">
                        <AlertTriangle aria-hidden="true" className="w-3.5 h-3.5" /> Overdue ({order.deliveryDate})
                      </span>
                    ) : isToday ? (
                      <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full text-xs animate-pulse">
                        <Siren aria-hidden="true" className="w-3.5 h-3.5" /> Today ({order.deliveryDate})
                      </span>
                    ) : isTomorrow ? (
                      <span className="inline-flex items-center gap-1 font-bold text-orange-800 bg-orange-100 px-2.5 py-0.5 rounded-full text-xs">
                        <AlarmClock aria-hidden="true" className="w-3.5 h-3.5" /> Tomorrow ({order.deliveryDate})
                      </span>
                    ) : (
                      <span className="text-[#3A2025] font-medium">
                        {order.deliveryDate || "Not Set"}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[#6B2638] font-semibold">
                    {order.functionDate || "—"}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="font-bold text-[#3A2025] text-sm">
                      ₹{totalAmt.toLocaleString("en-IN")}
                    </div>
                    <div className="text-[11px] font-medium text-[#7E5C30]">
                      {balAmt > 0 ? (
                        <span className="text-amber-700">₹{balAmt.toLocaleString("en-IN")} due</span>
                      ) : (
                        <span className="text-[#0F7A6C]">Paid</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onPrintOrder(order)}
                        className="p-2 rounded-xl bg-white hover:bg-[#F8F3EC] text-[#6B2638] ring-1 ring-[#D8C19A]/80 transition-all shadow-2xs hover:scale-105 cursor-pointer"
                        title="Print Bill / Job Slip"
                      >
                        <Printer className="w-4 h-4 text-[#B08A57]" />
                      </button>
                      <a
                        href={generateWhatsAppMessage(order, order.status)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 ring-1 ring-emerald-300 transition-all shadow-2xs hover:scale-105"
                        title="Send WhatsApp Update"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => onOpenOrder(order)}
                        className="btn-atelier-primary text-xs !py-1 !px-2.5"
                      >
                        View Order
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* MOBILE CARDS VIEW (Visible only on mobile screens < md) */}
      <div className="md:hidden space-y-3 lux-stagger">
        {orders.map((order) => {
          const isToday = order.deliveryDate === todayStr;
          const totalAmt = order.orderAmount || 0;
          const advAmt = order.advanceAmount || 0;
          const balAmt = Math.max(0, totalAmt - advAmt);

          return (
            <div
              key={order.id}
              onClick={() => onOpenOrder(order)}
              className={`lux-card lux-press p-4 space-y-3 cursor-pointer ${isToday ? "lux-card-alert" : ""}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] font-mono text-[#7E5C30] font-bold">
                    ORD-#{order.id}
                  </span>
                  <h4 className="font-serif-display text-base font-bold text-[#3A2025] truncate">
                    {order.name}
                  </h4>
                  <span className="text-xs text-[#7E5C30] font-mono block">{order.mobile}</span>
                </div>
                <span className="shrink-0"><StatusBadge status={order.status} /></span>
              </div>

              <div className="p-3 rounded-2xl bg-[#FBF6EE] ring-1 ring-[#D8C19A]/40 text-xs space-y-1.5">
                <div className="flex justify-between gap-3">
                  <span className="text-[#7E5C30] shrink-0">Work Type:</span>
                  <span className="font-bold text-[#3A2025] text-right truncate">{order.workType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7E5C30]">Delivery:</span>
                  <span className={`font-mono font-bold ${isToday ? "text-red-600" : "text-[#3A2025]"}`}>
                    {order.deliveryDate || "Not Set"}
                  </span>
                </div>
                {order.budget && (
                  <div className="flex justify-between gap-3">
                    <span className="text-[#7E5C30] shrink-0">Customer budget:</span>
                    <span className="font-bold text-[#7A5418] text-right">{order.budget}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 border-t border-[#D8C19A]/20">
                  <span className="text-[#7E5C30]">Payment:</span>
                  <span className="font-bold text-[#0F7A6C]">
                    ₹{totalAmt.toLocaleString("en-IN")}{" "}
                    {balAmt > 0 && <span className="text-amber-700 font-normal">(₹{balAmt.toLocaleString("en-IN")} due)</span>}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPrintOrder(order)}
                    className="min-h-11 px-3 rounded-xl bg-white text-[#6B2638] ring-1 ring-[#D8C19A] text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#B08A57]" />
                    <span>Print</span>
                  </button>
                  <a
                    href={generateWhatsAppMessage(order, order.status)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-11 px-3 rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>
                <button
                  onClick={() => onOpenOrder(order)}
                  className="btn-atelier-primary min-h-11 !px-3.5"
                >
                  View →
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {orders.length === 0 && (
        <div className="lux-card lux-rise text-center py-16">
          <p className="text-base font-serif-display font-bold text-[#3A2025]">No orders found</p>
          <p className="text-xs text-[#7E5C30] mt-1">Try another search keyword or filter.</p>
        </div>
      )}
    </div>
  );
}
