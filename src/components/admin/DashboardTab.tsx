"use client";

import { useState } from "react";
import {
  BellRing,
  CheckCheck,
  DatabaseBackup,
  DollarSign,
  Download,
  FileSpreadsheet,
  MessageCircle,
  Truck,
  Sparkles,
  Crown,
  Users,
  Image as ImageIcon,
} from "lucide-react";
import { MetricCard } from "./ui";
import type { AdminMetrics, AdminTab, EnquiryRecord, GalleryItem } from "./types";
import {
  deliveryReminderUrl,
  downloadFullBackup,
  exportOrdersToCSV,
  readLastBackup,
  tomorrowIso,
} from "./utils";

const REMINDED_KEY = "aari_reminders_sent";
const BACKUP_EVERY_DAYS = 7;

/** Orders whose WhatsApp reminder was opened, keyed by id → delivery date (so
 *  moving the date makes the reminder due again). */
function readReminded(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(REMINDED_KEY) || "{}");
  } catch {
    return {};
  }
}

function daysSince(iso: string | null): number | null {
  if (!iso) return null;
  const ms = Date.now() - new Date(iso).getTime();
  return Number.isNaN(ms) ? null : Math.floor(ms / 86_400_000);
}

export default function DashboardTab({
  enquiries,
  metrics,
  galleryItems,
  todayStr,
  onSelectTab,
  onShowTodayDeliveries,
  onOpenOrder,
}: {
  enquiries: EnquiryRecord[];
  metrics: AdminMetrics;
  galleryItems: GalleryItem[];
  todayStr: string;
  onSelectTab: (tab: AdminTab) => void;
  onShowTodayDeliveries: () => void;
  onOpenOrder: (order: EnquiryRecord) => void;
}) {
  const galleryCount = galleryItems.length;
  const pendingDeliveries = enquiries.filter((e) => e.deliveryDate && e.status !== "completed");

  // Rendered only on the client after data loads, so storage is readable here.
  const [reminded, setReminded] = useState<Record<string, string>>(readReminded);
  const [lastBackup, setLastBackup] = useState<string | null>(readLastBackup);

  const tomorrowStr = tomorrowIso();
  const reminders = pendingDeliveries
    .filter((e) => e.deliveryDate === todayStr || e.deliveryDate === tomorrowStr)
    .sort((a, b) => (a.deliveryDate! > b.deliveryDate! ? 1 : a.deliveryDate! < b.deliveryDate! ? -1 : a.id - b.id));
  const remindersLeft = reminders.filter((o) => reminded[o.id] !== o.deliveryDate).length;

  function markReminded(order: EnquiryRecord) {
    const next: Record<string, string> = { ...reminded, [order.id]: order.deliveryDate! };
    // Forget orders that are no longer pending so the map stays small.
    const pendingIds = new Set(pendingDeliveries.map((o) => String(o.id)));
    for (const id of Object.keys(next)) if (!pendingIds.has(id)) delete next[id];
    setReminded(next);
    try {
      localStorage.setItem(REMINDED_KEY, JSON.stringify(next));
    } catch {
      /* private mode */
    }
  }

  const backupAge = daysSince(lastBackup);
  const backupDue = backupAge === null || backupAge >= BACKUP_EVERY_DAYS;

  return (
    <div className="space-y-5 sm:space-y-8 max-w-7xl mx-auto">
      {/* Delivery reminders: today's and tomorrow's handovers, first thing on screen */}
      {reminders.length > 0 && (
        <section
          aria-labelledby="delivery-reminders-title"
          className="lux-card lux-rise p-4 sm:p-6 ring-1 ring-amber-300/70 !bg-gradient-to-br from-[#FFF8EC] to-white"
        >
          <div className="flex items-start gap-3 pb-3 border-b border-[#D8C19A]/40">
            <span className="w-10 h-10 shrink-0 rounded-2xl bg-amber-100 text-[#8A5A1F] flex items-center justify-center">
              <BellRing aria-hidden="true" className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h3 id="delivery-reminders-title" className="font-serif-display text-lg font-bold text-[#3A2025]">
                Delivery reminders
              </h3>
              <p className="text-xs text-[#7E5C30]">
                {remindersLeft > 0
                  ? `${remindersLeft} of ${reminders.length} ${reminders.length === 1 ? "bride" : "brides"} still to remind on WhatsApp`
                  : "All reminders sent. Nice!"}
              </p>
            </div>
          </div>

          <ul className="mt-3 divide-y divide-[#D8C19A]/30">
            {reminders.map((order) => {
              const isToday = order.deliveryDate === todayStr;
              const sent = reminded[order.id] === order.deliveryDate;
              const balance = Math.max(0, (order.orderAmount || 0) - (order.advanceAmount || 0));
              return (
                <li key={order.id} className="py-3 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          isToday ? "bg-red-600 text-white" : "bg-amber-100 text-[#7A4A12] ring-1 ring-amber-300"
                        }`}
                      >
                        {isToday ? "TODAY" : "TOMORROW"}
                      </span>
                      <span className="truncate text-sm font-bold text-[#3A2025]">{order.name}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#7E5C30] truncate">
                      {order.workType}
                      {balance > 0 ? (
                        <>
                          {" • "}
                          <span className="font-semibold text-red-700">₹{balance.toLocaleString("en-IN")} due</span>
                        </>
                      ) : (
                        " • Fully paid"
                      )}
                    </p>
                  </div>
                  <div className="grid grid-cols-[1fr_auto] sm:flex items-center gap-2 shrink-0">
                    <a
                      href={deliveryReminderUrl(order, isToday ? "today" : "tomorrow")}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => markReminded(order)}
                      className={`min-h-11 px-4 inline-flex items-center justify-center gap-2 rounded-xl text-xs font-semibold transition active:scale-[0.98] ${
                        sent
                          ? "bg-white text-[#0F7A6C] ring-1 ring-emerald-300"
                          : "bg-[#0F7A6C] text-white shadow-[0_6px_14px_-6px_rgba(15,122,108,0.7)] hover:bg-[#0C6A5D]"
                      }`}
                    >
                      {sent ? (
                        <CheckCheck aria-hidden="true" className="w-4 h-4" />
                      ) : (
                        <MessageCircle aria-hidden="true" className="w-4 h-4" />
                      )}
                      <span>{sent ? "Reminder sent · Send again" : "Send WhatsApp reminder"}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onOpenOrder(order)}
                      aria-label={`View order of ${order.name}`}
                      className="btn-atelier-subtle min-h-11"
                    >
                      View
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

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

          {/* Data backup */}
          <div className={`lux-card p-5 sm:p-6 ${backupDue ? "ring-1 ring-amber-300/80" : ""}`}>
            <div className="flex items-center justify-between gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#3A2025]/[0.07] text-[#3A2025] flex items-center justify-center">
                <DatabaseBackup aria-hidden="true" className="w-5 h-5" />
              </div>
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                  backupDue ? "bg-amber-100 text-[#7A4A12] ring-1 ring-amber-300" : "bg-emerald-50 text-[#0F7A6C] ring-1 ring-emerald-200"
                }`}
              >
                {backupAge === null
                  ? "Never backed up"
                  : backupAge === 0
                    ? "Backed up today"
                    : `Last backup ${backupAge} ${backupAge === 1 ? "day" : "days"} ago`}
              </span>
            </div>
            <h3 className="mt-4 font-serif-display text-lg font-bold text-[#3A2025]">Data backup</h3>
            <p className="mt-1 text-xs text-[#7E5C30] leading-relaxed">
              {backupDue
                ? "Time for this week's backup. Save the file to Google Drive or email it to yourself."
                : "Download a full copy of all orders, measurements and gallery details once a week."}
            </p>
            <div className="mt-5 grid gap-2.5">
              <button
                type="button"
                onClick={() => setLastBackup(downloadFullBackup(enquiries, galleryItems))}
                className="w-full btn-atelier-primary min-h-11 justify-center text-xs"
              >
                <Download aria-hidden="true" className="w-4 h-4" />
                <span>Download full backup</span>
              </button>
              <button
                type="button"
                onClick={() => exportOrdersToCSV(enquiries, "tales-by-threads-orders")}
                className="w-full btn-atelier-subtle min-h-11 justify-center text-xs"
              >
                <FileSpreadsheet aria-hidden="true" className="w-4 h-4" />
                <span>Orders as Excel (CSV)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
