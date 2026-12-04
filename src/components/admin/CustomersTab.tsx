"use client";

import { Search, Crown, MessageCircle, Phone } from "lucide-react";
import { FilterPill } from "./ui";
import type { CustomerProfile, CustomerTypeFilter } from "./types";

export default function CustomersTab({
  allCustomers,
  customers,
  searchQuery,
  typeFilter,
  onSearchChange,
  onTypeFilterChange,
  onOpenCustomer,
}: {
  /** Every customer, for the filter counts. */
  allCustomers: CustomerProfile[];
  /** Customers matching the current search and filter. */
  customers: CustomerProfile[];
  searchQuery: string;
  typeFilter: CustomerTypeFilter;
  onSearchChange: (query: string) => void;
  onTypeFilterChange: (filter: CustomerTypeFilter) => void;
  onOpenCustomer: (customer: CustomerProfile) => void;
}) {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Filter & Live Search Bar */}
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
            label={`All Brides (${allCustomers.length})`}
            active={typeFilter === "all"}
            onClick={() => onTypeFilterChange("all")}
          />
          <FilterPill
            label={`👑 Repeat (${allCustomers.filter((c) => c.isRepeat).length})`}
            active={typeFilter === "repeat"}
            onClick={() => onTypeFilterChange("repeat")}
          />
          <FilterPill
            label={`⏳ Pending Balance (${allCustomers.filter((c) => c.totalSpent - c.totalAdvance > 0).length})`}
            active={typeFilter === "pending"}
            onClick={() => onTypeFilterChange("pending")}
          />
          <FilterPill
            label="💎 High Value (₹5k+)"
            active={typeFilter === "high_value"}
            onClick={() => onTypeFilterChange("high_value")}
          />
        </div>
      </div>

      {/* DESKTOP TABLE VIEW */}
      <div className="hidden md:block bg-[#FFFFFF] rounded-3xl p-6 ring-1 ring-[#D8C19A]/60 shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#D8C19A]/40 text-[#7E5C30] uppercase tracking-wider font-semibold">
                <th className="py-3 px-3">Client Name</th>
                <th className="py-3 px-3">Contact</th>
                <th className="py-3 px-3">City</th>
                <th className="py-3 px-3 text-center">Orders Placed</th>
                <th className="py-3 px-3">Lifetime Value</th>
                <th className="py-3 px-3">Balance Due</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8C19A]/20">
              {customers.map((client) => {
                const totalSpent = client.totalSpent || 0;
                const totalAdv = client.orders.reduce((sum, o) => sum + (o.advanceAmount || 0), 0);
                const balanceDue = totalSpent - totalAdv;

                return (
                  <tr
                    key={client.mobile}
                    onClick={() => onOpenCustomer(client)}
                    className="hover:bg-[#F8F3EC]/50 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-xl bg-[#6B2638] text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-2xs">
                          {client.name[0]}
                        </span>
                        <div>
                          <div className="font-bold text-[#3A2025] hover:text-[#6B2638] transition-colors">
                            {client.name}
                          </div>
                          <div className="text-[11px] text-[#7E5C30]">
                            Last: {client.orders[0]?.workType || "Bridal Wear"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-[#3A2025]">{client.mobile}</td>
                    <td className="py-3.5 px-3 text-[#7E5C30]">{client.city || "Tamil Nadu"}</td>
                    <td className="py-3.5 px-3 text-center">
                      <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-[#F8F3EC] text-[#3A2025] font-bold text-xs ring-1 ring-[#D8C19A]/60">
                        {client.orders.length} orders
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-mono font-bold text-[#0F7A6C]">
                      ₹{totalSpent.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3.5 px-3 font-mono font-bold">
                      {balanceDue > 0 ? (
                        <span className="text-red-600 bg-red-50 px-2 py-0.5 rounded-lg">₹{balanceDue.toLocaleString("en-IN")}</span>
                      ) : (
                        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg">Settled</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      {client.isRepeat ? (
                        <span className="inline-flex items-center gap-1 text-[11px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full border border-amber-300">
                          <Crown className="w-3 h-3 text-[#B08A57]" /> Repeat Bride
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#7E5C30] bg-[#F8F3EC] px-2 py-0.5 rounded-full border border-[#D8C19A]/50 font-medium">
                          Royal Bride
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => onOpenCustomer(client)}
                          className="btn-atelier-gold !py-1 !px-2.5 text-xs"
                          title="View Profile"
                        >
                          View
                        </button>
                        <a
                          href={`https://wa.me/${client.mobile.replace(/[^0-9]/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 ring-1 ring-emerald-300 transition-all shadow-2xs hover:scale-105"
                          title="WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MOBILE CARDS VIEW */}
      <div className="grid md:hidden grid-cols-1 gap-4">
        {customers.map((client) => {
          const totalSpent = client.totalSpent || 0;
          const totalAdv = client.orders.reduce((sum, o) => sum + (o.advanceAmount || 0), 0);
          const balanceDue = totalSpent - totalAdv;

          return (
            <div
              key={client.mobile}
              onClick={() => onOpenCustomer(client)}
              className="bg-[#FFFFFF] rounded-2xl p-5 ring-1 ring-[#D8C19A]/60 shadow-xs cursor-pointer active:scale-[0.99] transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#6B2638] text-white flex items-center justify-center text-sm font-bold shadow-2xs">
                    {client.name[0]}
                  </span>
                  <div>
                    <h4 className="font-serif-display text-base font-bold text-[#3A2025] flex items-center gap-1.5">
                      <span>{client.name}</span>
                      {client.isRepeat && (
                        <Crown className="w-3.5 h-3.5 text-[#B08A57]" />
                      )}
                    </h4>
                    <p className="text-xs text-[#7E5C30]">{client.city} • <span className="font-mono">{client.mobile}</span></p>
                  </div>
                </div>
              </div>

              <div className="mt-3.5 p-3 rounded-xl bg-[#F8F3EC]/50 border border-[#D8C19A]/30 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <div className="text-[10px] text-[#7E5C30] uppercase">Orders</div>
                  <div className="font-bold text-[#3A2025]">{client.orders.length} orders</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#7E5C30] uppercase">Lifetime Spent</div>
                  <div className="font-bold text-[#0F7A6C]">₹{totalSpent.toLocaleString("en-IN")}</div>
                </div>
                <div className="col-span-2 pt-1 border-t border-[#D8C19A]/20 flex justify-between items-center">
                  <span className="text-[10px] text-[#7E5C30]">Balance Due:</span>
                  <span className="font-bold">
                    {balanceDue > 0 ? (
                      <span className="text-red-600">₹{balanceDue.toLocaleString("en-IN")}</span>
                    ) : (
                      <span className="text-emerald-700">Settled</span>
                    )}
                  </span>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-[#D8C19A]/30 flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => onOpenCustomer(client)}
                  className="flex-1 btn-atelier-primary !py-2 text-xs"
                >
                  View Details →
                </button>
                <a
                  href={`https://wa.me/${client.mobile.replace(/[^0-9]/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-xl bg-emerald-600 text-white shadow-xs"
                  title="WhatsApp"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
                <a
                  href={`tel:${client.mobile}`}
                  className="p-2 rounded-xl bg-[#F8F3EC] text-[#3A2025] ring-1 ring-[#D8C19A]/60 shadow-xs"
                  title="Call"
                >
                  <Phone className="w-4 h-4" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
