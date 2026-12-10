"use client";

import { DollarSign, Landmark, Clock, Download } from "lucide-react";
import { MetricCard } from "./ui";
import type { AdminMetrics, EnquiryRecord } from "./types";
import { exportOrdersToCSV } from "./utils";

export default function RevenueTab({
  enquiries,
  metrics,
}: {
  enquiries: EnquiryRecord[];
  metrics: AdminMetrics;
}) {
  return (
    <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto">
      <div className="lux-stagger grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-6">
        <MetricCard
          title="Total Billed Revenue"
          value={`₹${metrics.monthlyRevenue.toLocaleString("en-IN")}`}
          subtitle="Confirmed customer orders"
          icon={<DollarSign className="w-5 h-5 text-[#0F7A6C]" />}
          highlight="text-[#0F7A6C]"
          className="col-span-2 sm:col-span-1"
        />
        <MetricCard
          title="Advance Collected"
          value={`₹${metrics.monthlyAdvance.toLocaleString("en-IN")}`}
          subtitle="Safe advance in studio"
          icon={<Landmark className="w-5 h-5 text-[#6B2638]" />}
          highlight="text-[#6B2638]"
        />
        <MetricCard
          title="Pending Balance"
          value={`₹${metrics.pendingBalance.toLocaleString("en-IN")}`}
          subtitle="Due upon trial / delivery"
          icon={<Clock className="w-5 h-5 text-[#B08A57]" />}
          highlight="text-[#B08A57]"
        />
      </div>

      <div className="lux-card lux-rise p-4 sm:p-6 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-[#D8C19A]/30">
          <h3 className="font-serif-display text-lg font-bold text-[#3A2025]">
            Financial Ledger by Customer
          </h3>
          <button
            type="button"
            onClick={() => exportOrdersToCSV(enquiries, "atelier-financial-ledger")}
            className="btn-atelier-primary min-h-11 !px-3.5 text-xs self-stretch sm:self-auto"
            title="Export Complete Financial Ledger as CSV"
          >
            <Download className="w-3.5 h-3.5 text-[#D8C19A]" />
            <span>Download Ledger CSV</span>
          </button>
        </div>
        {/* Phones: one compact card per order instead of a sideways-scrolling table */}
        <ul className="md:hidden space-y-2.5">
          {enquiries.map((order) => {
            const total = order.orderAmount || 0;
            const adv = order.advanceAmount || 0;
            const bal = Math.max(0, total - adv);
            return (
              <li key={order.id} className="rounded-2xl bg-white/80 ring-1 ring-[#D8C19A]/45 p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[#3A2025] truncate">{order.name}</p>
                    <p className="text-[11px] text-[#7E5C30] truncate">
                      <span className="font-mono font-bold">#{order.id}</span> · {order.workType}
                    </p>
                  </div>
                  <span className="shrink-0 capitalize px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#F8F3EC] ring-1 ring-[#D8C19A]">
                    {order.status.replace(/_/g, " ")}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-[#F8F3EC]/70 py-1.5">
                    <dt className="text-[11px] uppercase tracking-wider text-[#7E5C30]">Total</dt>
                    <dd className="text-xs font-bold text-[#3A2025]">₹{total.toLocaleString("en-IN")}</dd>
                  </div>
                  <div className="rounded-xl bg-emerald-50/80 py-1.5">
                    <dt className="text-[11px] uppercase tracking-wider text-[#0F7A6C]">Advance</dt>
                    <dd className="text-xs font-bold text-[#0F7A6C]">₹{adv.toLocaleString("en-IN")}</dd>
                  </div>
                  <div className={`rounded-xl py-1.5 ${bal > 0 ? "bg-red-50/80" : "bg-emerald-50/80"}`}>
                    <dt className={`text-[11px] uppercase tracking-wider ${bal > 0 ? "text-red-600" : "text-[#0F7A6C]"}`}>Balance</dt>
                    <dd className={`text-xs font-bold ${bal > 0 ? "text-red-600" : "text-[#0F7A6C]"}`}>
                      {bal > 0 ? `₹${bal.toLocaleString("en-IN")}` : "Paid"}
                    </dd>
                  </div>
                </dl>
              </li>
            );
          })}
          {enquiries.length === 0 && (
            <li className="text-center text-xs text-[#7E5C30] py-8">No orders yet.</li>
          )}
        </ul>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#D8C19A]/40 text-[#7E5C30] uppercase tracking-wider font-semibold">
                <th className="py-3 px-3">Order #</th>
                <th className="py-3 px-3">Bride Name</th>
                <th className="py-3 px-3">Work Type</th>
                <th className="py-3 px-3">Total Amount</th>
                <th className="py-3 px-3">Advance Paid</th>
                <th className="py-3 px-3">Balance Due</th>
                <th className="py-3 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8C19A]/20">
              {enquiries.map((order) => {
                const total = order.orderAmount || 0;
                const adv = order.advanceAmount || 0;
                const bal = total - adv;
                return (
                  <tr key={order.id} className="hover:bg-[#F8F3EC]/40">
                    <td className="py-3 px-3 font-mono font-bold text-[#7E5C30]">#{order.id}</td>
                    <td className="py-3 px-3 font-bold text-[#3A2025]">{order.name}</td>
                    <td className="py-3 px-3 text-[#7E5C30]">{order.workType}</td>
                    <td className="py-3 px-3 font-bold text-[#3A2025]">₹{total.toLocaleString("en-IN")}</td>
                    <td className="py-3 px-3 text-[#0F7A6C] font-semibold">₹{adv.toLocaleString("en-IN")}</td>
                    <td className="py-3 px-3 text-red-600 font-bold">₹{bal > 0 ? bal.toLocaleString("en-IN") : "0"}</td>
                    <td className="py-3 px-3">
                      <span className="capitalize px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#F8F3EC] ring-1 ring-[#D8C19A]">
                        {order.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
