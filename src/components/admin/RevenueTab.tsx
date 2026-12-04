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
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="grid sm:grid-cols-3 gap-6">
        <MetricCard
          title="Total Billed Revenue"
          value={`₹${metrics.monthlyRevenue.toLocaleString("en-IN")}`}
          subtitle="Confirmed customer orders"
          icon={<DollarSign className="w-5 h-5 text-[#0F7A6C]" />}
          highlight="text-[#0F7A6C]"
        />
        <MetricCard
          title="Advance Collected"
          value={`₹${metrics.monthlyAdvance.toLocaleString("en-IN")}`}
          subtitle="Safe advance in studio"
          icon={<Landmark className="w-5 h-5 text-[#6B2638]" />}
          highlight="text-[#6B2638]"
        />
        <MetricCard
          title="Pending Balance on Handover"
          value={`₹${metrics.pendingBalance.toLocaleString("en-IN")}`}
          subtitle="Due upon trial / delivery"
          icon={<Clock className="w-5 h-5 text-[#B08A57]" />}
          highlight="text-[#B08A57]"
        />
      </div>

      <div className="bg-[#FFFFFF] rounded-3xl p-6 ring-1 ring-[#D8C19A]/60 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-[#D8C19A]/30">
          <h3 className="font-serif-display text-lg font-bold text-[#3A2025]">
            Financial Ledger by Customer
          </h3>
          <button
            type="button"
            onClick={() => exportOrdersToCSV(enquiries, "atelier-financial-ledger")}
            className="btn-atelier-primary !py-1.5 !px-3.5 text-xs self-start sm:self-auto"
            title="Export Complete Financial Ledger as CSV"
          >
            <Download className="w-3.5 h-3.5 text-[#D8C19A]" />
            <span>Download Ledger CSV</span>
          </button>
        </div>
        <div className="overflow-x-auto">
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
                      <span className="capitalize px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F8F3EC] ring-1 ring-[#D8C19A]">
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
