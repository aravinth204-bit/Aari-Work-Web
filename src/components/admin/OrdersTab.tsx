"use client";

import { Search, MessageCircle, Printer, Download } from "lucide-react";
import { FilterPill } from "./ui";
import { statusOptions, type AdminMetrics, type EnquiryRecord } from "./types";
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
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Filter & Search Bar */}
      <div className="bg-[#FFFFFF] rounded-3xl p-4 sm:p-5 ring-1 ring-[#D8C19A]/60 shadow-xs flex flex-col xl:flex-row gap-3 sm:gap-4 justify-between items-stretch xl:items-center">
        <div className="w-full xl:w-72 relative shrink-0">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search bride name, mobile, city..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#F8F3EC]/50 border border-[#D8C19A] text-xs text-[#3A2025] placeholder:text-[#3A2025]/50 focus:outline-none focus:ring-2 focus:ring-[#B08A57]"
          />
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-[#7E5C30]/70" />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <FilterPill
            label="All Orders"
            active={statusFilter === "all"}
            onClick={() => onStatusFilterChange("all")}
          />
          {metrics.overdueDeliveriesCount > 0 && (
            <FilterPill
              label={`⚠️ Overdue (${metrics.overdueDeliveriesCount})`}
              active={statusFilter === "overdue_delivery"}
              onClick={() => onStatusFilterChange("overdue_delivery")}
            />
          )}
          <FilterPill
            label={`🚨 Today (${metrics.todayDeliveriesCount})`}
            active={statusFilter === "today_delivery"}
            onClick={() => onStatusFilterChange("today_delivery")}
          />
          {metrics.tomorrowDeliveriesCount > 0 && (
            <FilterPill
              label={`⏰ Tomorrow (${metrics.tomorrowDeliveriesCount})`}
              active={statusFilter === "tomorrow_delivery"}
              onClick={() => onStatusFilterChange("tomorrow_delivery")}
            />
          )}
          <FilterPill
            label="🧵 In Frame"
            active={statusFilter === "in_progress"}
            onClick={() => onStatusFilterChange("in_progress")}
          />
          <FilterPill
            label="👗 Trial Fixed"
            active={statusFilter === "fitting_fixed"}
            onClick={() => onStatusFilterChange("fitting_fixed")}
          />
          <FilterPill
            label="✅ Completed"
            active={statusFilter === "completed"}
            onClick={() => onStatusFilterChange("completed")}
          />

          {/* Export Orders CSV Button */}
          <button
            type="button"
            onClick={() => exportOrdersToCSV(orders, "tales-by-threads-orders")}
            className="btn-atelier-subtle !py-1 !px-2.5 ml-auto text-xs flex items-center gap-1.5 shrink-0"
            title="Export Filtered Orders as CSV Spreadsheet"
          >
            <Download className="w-3.5 h-3.5 text-[#B08A57]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* DESKTOP HIGH-DENSITY LEDGER TABLE (Hidden on mobile) */}
      <div className="hidden md:block bg-white rounded-3xl ring-1 ring-[#D8C19A]/60 shadow-xs overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-[#F8F3EC] text-[#7E5C30] uppercase font-bold text-[10px] tracking-wider border-b border-[#D8C19A]/40">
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
              const currentStatus = statusOptions.find((s) => s.key === order.status) || statusOptions[0];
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
                  className={`hover:bg-[#F8F3EC]/70 cursor-pointer transition-colors group ${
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
                      <span className="text-[10px] text-[#7E5C30]">
                        {order.city}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono">
                    {isOverdue ? (
                      <span className="inline-flex items-center gap-1 font-bold text-red-700 bg-red-100 px-2.5 py-0.5 rounded-full text-xs">
                        ⚠️ Overdue ({order.deliveryDate})
                      </span>
                    ) : isToday ? (
                      <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full text-xs animate-pulse">
                        🚨 Today ({order.deliveryDate})
                      </span>
                    ) : isTomorrow ? (
                      <span className="inline-flex items-center gap-1 font-bold text-orange-800 bg-orange-100 px-2.5 py-0.5 rounded-full text-xs">
                        ⏰ Tomorrow ({order.deliveryDate})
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
                    <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold border ${currentStatus.color}`}>
                      {currentStatus.label}
                    </span>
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
      <div className="md:hidden space-y-4">
        {orders.map((order) => {
          const currentStatus = statusOptions.find((s) => s.key === order.status) || statusOptions[0];
          const isToday = order.deliveryDate === todayStr;
          const totalAmt = order.orderAmount || 0;
          const advAmt = order.advanceAmount || 0;
          const balAmt = Math.max(0, totalAmt - advAmt);

          return (
            <div
              key={order.id}
              onClick={() => onOpenOrder(order)}
              className={`bg-white rounded-2xl p-4 ring-1 shadow-sm space-y-3 cursor-pointer active:scale-98 transition-all ${
                isToday ? "ring-2 ring-red-400 bg-red-50/20" : "ring-[#D8C19A]/60"
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono text-[#7E5C30] font-bold">
                    ORD-#{order.id}
                  </span>
                  <h4 className="font-serif-display text-base font-bold text-[#3A2025]">
                    {order.name}
                  </h4>
                  <span className="text-xs text-[#7E5C30] font-mono block">{order.mobile}</span>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${currentStatus.color}`}>
                  {currentStatus.label}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#F8F3EC]/60 border border-[#D8C19A]/40 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#7E5C30]">Work Type:</span>
                  <span className="font-bold text-[#3A2025]">{order.workType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7E5C30]">Delivery:</span>
                  <span className={`font-mono font-bold ${isToday ? "text-red-600" : "text-[#3A2025]"}`}>
                    {order.deliveryDate || "Not Set"}
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-[#D8C19A]/20">
                  <span className="text-[#7E5C30]">Payment:</span>
                  <span className="font-bold text-[#0F7A6C]">
                    ₹{totalAmt.toLocaleString("en-IN")}{" "}
                    {balAmt > 0 && <span className="text-amber-700 font-normal">({balAmt} due)</span>}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPrintOrder(order)}
                    className="p-2 rounded-xl bg-[#F8F3EC] text-[#6B2638] ring-1 ring-[#D8C19A] text-xs font-semibold flex items-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#B08A57]" />
                    <span>Print</span>
                  </button>
                  <a
                    href={generateWhatsAppMessage(order, order.status)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 text-xs font-semibold flex items-center gap-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>
                <button
                  onClick={() => onOpenOrder(order)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#6B2638] text-white text-xs font-bold"
                >
                  View Order →
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {orders.length === 0 && (
        <div className="text-center py-16 bg-white rounded-3xl border border-[#D8C19A]/40">
          <p className="text-base font-serif-display font-bold text-[#3A2025]">No orders found</p>
          <p className="text-xs text-[#7E5C30] mt-1">Try another search keyword or filter.</p>
        </div>
      )}
    </div>
  );
}
