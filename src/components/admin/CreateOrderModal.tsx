"use client";

import { useRef, useState } from "react";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { History, Plus, X } from "lucide-react";
import { notify } from "./premium";
import type { EnquiryRecord } from "./types";
import { findReturningCustomer, mobileKey, type ReturningCustomer } from "./utils";

type OrderDraft = typeof EMPTY_ORDER;
type FillableField = "name" | "city" | "measurements";

/** What was filled from a returning customer's earlier orders, so it can be
 *  undone if the number changes or the admin taps "Clear". */
interface AutoFill {
  match: ReturningCustomer;
  filled: Partial<Record<FillableField, string>>;
}

function shortDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

const EMPTY_ORDER = {
  name: "",
  mobile: "",
  workType: "Bridal Aari Blouse",
  functionDate: "",
  deliveryDate: "",
  orderAmount: 0,
  advanceAmount: 0,
  city: "Gobichettipalayam",
  orderSource: "Walk-in Studio",
  measurements: "",
  message: "",
};

/**
 * Walk-in / phone order form. Stays mounted while closed so a half-filled
 * draft survives Cancel; it is cleared only after a successful save.
 */
export default function CreateOrderModal({
  open,
  enquiries,
  onClose,
  onCreated,
  onSessionExpired,
}: {
  open: boolean;
  /** Existing orders, used to recognise a returning bride by her number. */
  enquiries: EnquiryRecord[];
  onClose: () => void;
  onCreated: () => void;
  onSessionExpired: () => void;
}) {
  const [newOrderData, setNewOrderData] = useState(EMPTY_ORDER);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [autoFill, setAutoFill] = useState<AutoFill | null>(null);
  // Focus moves into the sheet, Tab stays inside, and returns to the opener on
  // close. Escape / Back are handled by the page's overlay history.
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, open);

  /** Puts back the defaults for fields that still hold auto-filled values. */
  function withoutAutoFill(draft: OrderDraft, fill: AutoFill): OrderDraft {
    const next = { ...draft };
    for (const [field, value] of Object.entries(fill.filled) as [FillableField, string][]) {
      if (next[field] === value) next[field] = EMPTY_ORDER[field];
    }
    return next;
  }

  function handleMobileChange(value: string) {
    let next: OrderDraft = { ...newOrderData, mobile: value };
    const key = mobileKey(value);

    // Same customer still typed: keep what was filled.
    if (autoFill && autoFill.match.key === key) {
      setNewOrderData(next);
      return;
    }
    if (autoFill) next = withoutAutoFill(next, autoFill);

    const match = findReturningCustomer(enquiries, value);
    if (!match) {
      setAutoFill(null);
      setNewOrderData(next);
      return;
    }

    // Only fill fields the admin has not typed into.
    const filled: AutoFill["filled"] = {};
    if (!next.name.trim() && match.name) next.name = filled.name = match.name;
    if (next.city === EMPTY_ORDER.city && match.city && match.city !== next.city) next.city = filled.city = match.city;
    if (!next.measurements.trim() && match.measurements) next.measurements = filled.measurements = match.measurements;

    setAutoFill({ match, filled });
    setNewOrderData(next);
  }

  function clearAutoFill() {
    if (!autoFill) return;
    setNewOrderData(withoutAutoFill(newOrderData, autoFill));
    setAutoFill({ ...autoFill, filled: {} });
  }

  async function handleCreateDirectOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!newOrderData.name || !newOrderData.mobile) return;

    setCreatingOrder(true);
    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Order": "1" },
        body: JSON.stringify(newOrderData),
      });

      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        notify(data?.error || "Could not create the order. Please try again.");
        return;
      }

      setNewOrderData(EMPTY_ORDER);
      setAutoFill(null);
      onClose();
      onCreated();
    } catch (err) {
      console.error("Create order error:", err);
      notify("Network error. The order was not created.");
    } finally {
      setCreatingOrder(false);
    }
  }

  if (!open) return null;

  return (
    <div className="lux-backdrop fixed inset-0 z-50 bg-[#2A151A]/55 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
      {/* Phones: bottom sheet; larger screens: centred card */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Create walk-in order"
        className="lux-card lux-modal w-full max-w-xl !rounded-b-none sm:!rounded-3xl max-h-[92dvh] overflow-y-auto overscroll-contain px-5 pt-4 sm:p-8 space-y-5"
      >
        <div aria-hidden="true" className="sm:hidden mx-auto h-1.5 w-10 rounded-full bg-[#D8C19A]/70" />
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#D8C19A]/30">
          <h3 className="font-serif-display text-lg sm:text-xl font-bold text-[#3A2025]">
            New Walk-in Order
          </h3>
          <button
            onClick={onClose}
            aria-label="Close"
            className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl text-lg text-[#7E5C30] hover:text-[#3A2025] hover:bg-[#F8F3EC]"
          >
            <X aria-hidden="true" className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleCreateDirectOrder} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="col-span-2 sm:col-span-1">
              <label htmlFor="new-order-mobile-number" className="block font-bold text-[#3A2025] mb-1">Mobile Number *</label>
              <input id="new-order-mobile-number"
                type="tel"
                inputMode="tel"
                autoComplete="off"
                required
                value={newOrderData.mobile}
                onChange={(e) => handleMobileChange(e.target.value)}
                aria-describedby="new-order-mobile-hint"
                placeholder="+91 98765 43210"
                className="lux-input px-3.5 py-2.5 font-mono"
              />
              {!autoFill && (
                <p id="new-order-mobile-hint" className="mt-1 text-[11px] text-[#7E5C30]">
                  Returning bride? Her name and measurements fill in from her number.
                </p>
              )}
            </div>

            {autoFill && (
              <div
                id="new-order-mobile-hint"
                role="status"
                className="col-span-2 flex items-start gap-3 rounded-2xl bg-emerald-50/80 ring-1 ring-emerald-200 p-3"
              >
                <History aria-hidden="true" className="w-5 h-5 mt-0.5 shrink-0 text-[#0F7A6C]" />
                <div className="min-w-0 flex-1 text-xs text-[#1F4D45] leading-relaxed">
                  <p className="font-bold text-[#0F5C52]">
                    Returning bride: {autoFill.match.name} · {autoFill.match.orderCount} earlier{" "}
                    {autoFill.match.orderCount === 1 ? "order" : "orders"}
                  </p>
                  <p>
                    Last order ORD-#{autoFill.match.lastOrder.id}, {autoFill.match.lastOrder.workType}
                    {shortDate(autoFill.match.lastOrder.createdAt) && `, ${shortDate(autoFill.match.lastOrder.createdAt)}`}.
                  </p>
                  <p className="mt-0.5">
                    {Object.keys(autoFill.filled).length > 0
                      ? `Filled: ${Object.keys(autoFill.filled).join(", ")}${
                          autoFill.filled.measurements && autoFill.match.measurementsFrom
                            ? ` (measurements from ORD-#${autoFill.match.measurementsFrom.id}, please re-check)`
                            : ""
                        }.`
                      : autoFill.match.measurements
                        ? "Her saved details are not filled in."
                        : "No measurements were saved on her earlier orders."}
                  </p>
                </div>
                {Object.keys(autoFill.filled).length > 0 && (
                  <button
                    type="button"
                    onClick={clearAutoFill}
                    className="shrink-0 min-h-11 px-3 rounded-xl text-xs font-semibold text-[#0F5C52] bg-white ring-1 ring-emerald-200 hover:bg-emerald-50"
                  >
                    Clear
                  </button>
                )}
              </div>
            )}

            <div className="col-span-2 sm:col-span-1">
              <label htmlFor="new-order-bride-customer-name" className="block font-bold text-[#3A2025] mb-1">Bride / Customer Name *</label>
              <input id="new-order-bride-customer-name"
                type="text"
                required
                value={newOrderData.name}
                onChange={(e) => setNewOrderData({ ...newOrderData, name: e.target.value })}
                placeholder="e.g. Priyadharshini"
                className="lux-input px-3.5 py-2.5 font-medium"
              />
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label htmlFor="new-order-work-type" className="block font-bold text-[#3A2025] mb-1">Work Type</label>
              <select id="new-order-work-type"
                value={newOrderData.workType}
                onChange={(e) => setNewOrderData({ ...newOrderData, workType: e.target.value })}
                className="lux-input px-3.5 py-2.5"
              >
                <option value="Bridal Aari Blouse">Bridal Aari Blouse</option>
                <option value="Maggam Work Saree">Maggam Work Saree</option>
                <option value="Party Wear Blouse">Party Wear Blouse</option>
                <option value="Zardosi Heavy">Zardosi Heavy</option>
                <option value="Custom Design">Custom Design</option>
              </select>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label htmlFor="new-order-city-location" className="block font-bold text-[#3A2025] mb-1">City / Location</label>
              <input id="new-order-city-location"
                type="text"
                value={newOrderData.city}
                onChange={(e) => setNewOrderData({ ...newOrderData, city: e.target.value })}
                className="lux-input px-3.5 py-2.5"
              />
            </div>

            <div>
              <label htmlFor="new-order-delivery-target-date" className="block font-bold text-red-600 mb-1">Delivery Target Date</label>
              <input id="new-order-delivery-target-date"
                type="date"
                value={newOrderData.deliveryDate}
                onChange={(e) => setNewOrderData({ ...newOrderData, deliveryDate: e.target.value })}
                className="lux-input px-3.5 py-2.5 font-bold !border-red-300 !bg-red-50/40"
              />
            </div>

            <div>
              <label htmlFor="new-order-function-wedding-date" className="block font-bold text-[#3A2025] mb-1">Function / Wedding Date</label>
              <input id="new-order-function-wedding-date"
                type="date"
                value={newOrderData.functionDate}
                onChange={(e) => setNewOrderData({ ...newOrderData, functionDate: e.target.value })}
                className="lux-input px-3.5 py-2.5"
              />
            </div>

            <div>
              <label htmlFor="new-order-total-order-price" className="block font-bold text-[#3A2025] mb-1">Total Order Price (₹)</label>
              <input id="new-order-total-order-price"
                type="number"
                inputMode="numeric"
                min={0}
                value={newOrderData.orderAmount || ""}
                onChange={(e) => setNewOrderData({ ...newOrderData, orderAmount: Number(e.target.value) })}
                placeholder="e.g. 6500"
                className="lux-input px-3.5 py-2.5 font-mono font-bold"
              />
            </div>

            <div>
              <label htmlFor="new-order-advance-received" className="block font-bold text-[#0F7A6C] mb-1">Advance Received (₹)</label>
              <input id="new-order-advance-received"
                type="number"
                inputMode="numeric"
                min={0}
                value={newOrderData.advanceAmount || ""}
                onChange={(e) => setNewOrderData({ ...newOrderData, advanceAmount: Number(e.target.value) })}
                placeholder="e.g. 2000"
                className="lux-input px-3.5 py-2.5 font-mono font-bold !text-[#0F7A6C] !border-emerald-300 !bg-emerald-50/40"
              />
            </div>
          </div>

          <div>
            <label htmlFor="new-order-measurements-specifications" className="block font-bold text-[#3A2025] mb-1">Measurements & Specifications</label>
            <textarea id="new-order-measurements-specifications"
              rows={newOrderData.measurements.length > 80 ? 4 : 2}
              value={newOrderData.measurements}
              onChange={(e) => setNewOrderData({ ...newOrderData, measurements: e.target.value })}
              placeholder="Front neck, back deep neck, sleeve length, chest, waist..."
              className="lux-input px-3.5 py-2.5 text-xs"
            />
          </div>

          {/* Actions stay in reach at the bottom of the sheet on phones */}
          <div
            className="sticky bottom-0 -mx-5 px-5 sm:mx-0 sm:px-0 bg-white/95 backdrop-blur-md sm:bg-transparent sm:backdrop-blur-none flex items-center justify-end gap-2.5 pt-3 border-t border-[#D8C19A]/30"
            style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
          >
            <button
              type="button"
              onClick={onClose}
              className="btn-atelier-subtle min-h-11 flex-1 sm:flex-none"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingOrder}
              className="btn-atelier-primary min-h-11 flex-[2] sm:flex-none disabled:opacity-50"
            >
              <Plus className="w-4 h-4 text-[#D8C19A]" />
              <span>{creatingOrder ? "Creating..." : "Save & Create Order"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
