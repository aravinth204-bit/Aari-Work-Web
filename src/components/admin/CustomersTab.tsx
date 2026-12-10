"use client";

import { Search, Crown, MessageCircle, Phone, Hourglass, Gem } from "lucide-react";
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
    <div className="space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* Filter & Live Search Bar */}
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
        </div>

        {/* Phones: one swipeable row of filters; wraps on bigger screens */}
        <div className="lux-scroll-x -mx-3 px-3 sm:mx-0 sm:px-0 flex flex-nowrap sm:flex-wrap overflow-x-auto sm:overflow-visible items-center gap-2 pb-0.5">
          <FilterPill
            label={`All Brides (${allCustomers.length})`}
            active={typeFilter === "all"}
            onClick={() => onTypeFilterChange("all")}
          />
          <FilterPill
            icon={<Crown />}
            label={`Repeat (${allCustomers.filter((c) => c.isRepeat).length})`}
            active={typeFilter === "repeat"}
            onClick={() => onTypeFilterChange("repeat")}
          />
          <FilterPill
            icon={<Hourglass />}
            label={`Pending Balance (${allCustomers.filter((c) => c.totalSpent - c.totalAdvance > 0).length})`}
            active={typeFilter === "pending"}
            onClick={() => onTypeFilterChange("pending")}
          />
          <FilterPill
            icon={<Gem />}
            label="High Value (₹5k+)"
            active={typeFilter === "high_value"}
            onClick={() => onTypeFilterChange("high_value")}
          />
        </div>
      </div>

      {/* DESKTOP TABLE VIEW */}
      <div className="hidden md:block lux-card lux-rise p-6">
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
      <div className="grid md:hidden grid-cols-1 gap-3 lux-stagger">
        {customers.map((client) => {
          const totalSpent = client.totalSpent || 0;
          const totalAdv = client.orders.reduce((sum, o) => sum + (o.advanceAmount || 0), 0);
          const balanceDue = totalSpent - totalAdv;

          return (
            <div
              key={client.mobile}
              onClick={() => onOpenCustomer(client)}
              className="lux-card lux-press p-4 cursor-pointer"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-11 h-11 shrink-0 rounded-2xl bg-gradient-to-br from-[#7A2E40] to-[#521B27] text-[#F4E8D7] ring-2 ring-white flex items-center justify-center text-sm font-bold shadow-[0_6px_14px_-6px_rgba(107,38,56,0.7)]">
                    {client.name[0]}
                  </span>
                  <div className="min-w-0">
                    <h4 className="font-serif-display text-base font-bold text-[#3A2025] flex items-center gap-1.5 min-w-0">
                      <span className="truncate">{client.name}</span>
                      {client.isRepeat && (
                        <Crown className="w-3.5 h-3.5 text-[#B08A57]" />
                      )}
                    </h4>
                    <p className="text-xs text-[#7E5C30] truncate">{client.city ? `${client.city} • ` : ""}<span className="font-mono">{client.mobile}</span></p>
                  </div>
                </div>
              </div>

              <div className="mt-3.5 p-3 rounded-2xl bg-[#FBF6EE] ring-1 ring-[#D8C19A]/40 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <div className="text-[11px] text-[#7E5C30] uppercase">Orders</div>
                  <div className="font-bold text-[#3A2025]">{client.orders.length} orders</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#7E5C30] uppercase">Lifetime Spent</div>
                  <div className="font-bold text-[#0F7A6C]">₹{totalSpent.toLocaleString("en-IN")}</div>
                </div>
                <div className="col-span-2 pt-1 border-t border-[#D8C19A]/20 flex justify-between items-center">
                  <span className="text-[11px] text-[#7E5C30]">Balance Due:</span>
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
                  className="flex-1 btn-atelier-primary min-h-11 text-xs"
                >
                  View Details →
                </button>
                <a
                  href={`https://wa.me/${client.mobile.replace(/[^0-9]/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs active:scale-95 transition"
                  title="WhatsApp"
                  aria-label={`WhatsApp ${client.name}`}
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
                <a
                  href={`tel:${client.mobile}`}
                  className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl bg-white text-[#3A2025] ring-1 ring-[#D8C19A]/60 shadow-xs active:scale-95 transition"
                  title="Call"
                  aria-label={`Call ${client.name}`}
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
