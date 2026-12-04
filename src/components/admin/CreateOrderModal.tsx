"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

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
  onClose,
  onCreated,
  onSessionExpired,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  onSessionExpired: () => void;
}) {
  const [newOrderData, setNewOrderData] = useState(EMPTY_ORDER);
  const [creatingOrder, setCreatingOrder] = useState(false);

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
        alert(data?.error || "Could not create the order. Please try again.");
        return;
      }

      setNewOrderData(EMPTY_ORDER);
      onClose();
      onCreated();
    } catch (err) {
      console.error("Create order error:", err);
      alert("Network error. The order was not created.");
    } finally {
      setCreatingOrder(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FFFFFF] rounded-3xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl ring-1 ring-[#D8C19A] space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-[#D8C19A]/30">
          <h3 className="font-serif-display text-xl font-bold text-[#3A2025]">
            Create Walk-in / Direct Order
          </h3>
          <button
            onClick={onClose}
            className="text-lg text-[#7E5C30] hover:text-[#3A2025]"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleCreateDirectOrder} className="space-y-4 text-xs">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-[#3A2025] mb-1">Bride / Customer Name *</label>
              <input
                type="text"
                required
                value={newOrderData.name}
                onChange={(e) => setNewOrderData({ ...newOrderData, name: e.target.value })}
                placeholder="e.g. Priyadharshini"
                className="w-full px-3 py-2 rounded-xl border border-[#D8C19A] bg-white font-medium"
              />
            </div>

            <div>
              <label className="block font-bold text-[#3A2025] mb-1">Mobile Number *</label>
              <input
                type="text"
                required
                value={newOrderData.mobile}
                onChange={(e) => setNewOrderData({ ...newOrderData, mobile: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full px-3 py-2 rounded-xl border border-[#D8C19A] bg-white font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-[#3A2025] mb-1">Work Type</label>
              <select
                value={newOrderData.workType}
                onChange={(e) => setNewOrderData({ ...newOrderData, workType: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#D8C19A] bg-white"
              >
                <option value="Bridal Aari Blouse">Bridal Aari Blouse</option>
                <option value="Maggam Work Saree">Maggam Work Saree</option>
                <option value="Party Wear Blouse">Party Wear Blouse</option>
                <option value="Zardosi Heavy">Zardosi Heavy</option>
                <option value="Custom Design">Custom Design</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-[#3A2025] mb-1">City / Location</label>
              <input
                type="text"
                value={newOrderData.city}
                onChange={(e) => setNewOrderData({ ...newOrderData, city: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#D8C19A] bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-red-600 mb-1">Delivery Target Date</label>
              <input
                type="date"
                value={newOrderData.deliveryDate}
                onChange={(e) => setNewOrderData({ ...newOrderData, deliveryDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-red-300 bg-red-50/20 font-bold"
              />
            </div>

            <div>
              <label className="block font-bold text-[#3A2025] mb-1">Function / Wedding Date</label>
              <input
                type="date"
                value={newOrderData.functionDate}
                onChange={(e) => setNewOrderData({ ...newOrderData, functionDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#D8C19A] bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-[#3A2025] mb-1">Total Order Price (₹)</label>
              <input
                type="number"
                value={newOrderData.orderAmount || ""}
                onChange={(e) => setNewOrderData({ ...newOrderData, orderAmount: Number(e.target.value) })}
                placeholder="e.g. 6500"
                className="w-full px-3 py-2 rounded-xl border border-[#D8C19A] bg-white font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-bold text-[#0F7A6C] mb-1">Advance Received (₹)</label>
              <input
                type="number"
                value={newOrderData.advanceAmount || ""}
                onChange={(e) => setNewOrderData({ ...newOrderData, advanceAmount: Number(e.target.value) })}
                placeholder="e.g. 2000"
                className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50/30 font-mono font-bold text-[#0F7A6C]"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-[#3A2025] mb-1">Measurements & Specifications</label>
            <textarea
              rows={2}
              value={newOrderData.measurements}
              onChange={(e) => setNewOrderData({ ...newOrderData, measurements: e.target.value })}
              placeholder="Front neck, back deep neck, sleeve length, chest, waist..."
              className="w-full px-3 py-2 rounded-xl border border-[#D8C19A] bg-white text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#D8C19A]/30">
            <button
              type="button"
              onClick={onClose}
              className="btn-atelier-subtle"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingOrder}
              className="btn-atelier-primary disabled:opacity-50"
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
