import type { AdminMetrics, CustomerProfile, EnquiryRecord, GalleryItem } from "./types";
import { notify } from "./premium";
import { formatMeasurementsToText, parseMeasurements } from "@/lib/measurements";

/** YYYY-MM-DD in the phone's own time zone (toISOString would give the UTC
 *  date, which is still "yesterday" in India before 5:30 am). */
export function isoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Last 10 digits of a phone number, used to recognise the same customer. */
export function mobileKey(mobile: string): string {
  const digits = mobile.replace(/[^0-9]/g, "");
  return digits.length >= 10 ? digits.slice(-10) : mobile;
}

/** wa.me wants the country code; Indian numbers are often typed without it. */
function waNumber(mobile: string): string {
  const digits = mobile.replace(/[^0-9]/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
}

export interface ReturningCustomer {
  key: string;
  name: string;
  city: string;
  orderCount: number;
  lastOrder: EnquiryRecord;
  /** Body measurements from her latest order that has them (design notes are
   *  order-specific and are left out). Empty if none were ever saved. */
  measurements: string;
  measurementsFrom: EnquiryRecord | null;
}

/** Finds an earlier customer by a fully typed (10-digit) mobile number. */
export function findReturningCustomer(
  enquiries: EnquiryRecord[],
  mobile: string,
): ReturningCustomer | null {
  const key = mobileKey(mobile);
  if (!/^\d{10}$/.test(key)) return null;
  const orders = enquiries
    .filter((e) => mobileKey(e.mobile) === key)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  if (!orders.length) return null;

  let measurements = "";
  let measurementsFrom: EnquiryRecord | null = null;
  for (const order of orders) {
    const { structured } = parseMeasurements(order.measurements);
    if (Object.values(structured).some((v) => v && String(v).trim())) {
      measurements = formatMeasurementsToText(structured);
      measurementsFrom = order;
      break;
    }
  }

  const last = orders[0];
  return {
    key,
    name: last.name,
    city: orders.find((o) => o.city)?.city || "",
    orderCount: orders.length,
    lastOrder: last,
    measurements,
    measurementsFrom,
  };
}

export function tomorrowIso(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return isoDate(tomorrow);
}

/** Groups orders into customers by their last 10 mobile digits. */
export function buildCustomerProfiles(enquiries: EnquiryRecord[]): CustomerProfile[] {
  const map = new Map<string, CustomerProfile>();

  enquiries.forEach((enq) => {
    const key = mobileKey(enq.mobile);

    const existing = map.get(key);
    const orderVal = enq.orderAmount || 0;
    const advVal = enq.advanceAmount || 0;

    if (!existing) {
      map.set(key, {
        mobile: enq.mobile,
        name: enq.name,
        city: enq.city || "Tamil Nadu",
        orders: [enq],
        totalSpent: orderVal,
        totalAdvance: advVal,
        firstOrderDate: enq.createdAt,
        isRepeat: false,
      });
    } else {
      existing.orders.push(enq);
      existing.totalSpent += orderVal;
      existing.totalAdvance += advVal;
      existing.isRepeat = true;
    }
  });

  return Array.from(map.values());
}

export function computeMetrics(
  enquiries: EnquiryRecord[],
  customerProfiles: CustomerProfile[],
  todayStr: string,
): AdminMetrics {
  let monthlyRevenue = 0;
  let monthlyAdvance = 0;
  let todayDeliveriesCount = 0;
  let tomorrowDeliveriesCount = 0;
  let overdueDeliveriesCount = 0;
  let upcomingDeliveriesCount = 0;
  let inFrameCount = 0;

  const now = new Date();
  const tomorrowStr = tomorrowIso();
  const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  enquiries.forEach((e) => {
    monthlyRevenue += e.orderAmount || 0;
    monthlyAdvance += e.advanceAmount || 0;

    if (e.status === "in_progress") {
      inFrameCount += 1;
    }

    if (e.deliveryDate && e.status !== "completed") {
      if (e.deliveryDate < todayStr) {
        overdueDeliveriesCount += 1;
      } else if (e.deliveryDate === todayStr) {
        todayDeliveriesCount += 1;
      } else if (e.deliveryDate === tomorrowStr) {
        tomorrowDeliveriesCount += 1;
      } else {
        const dDate = new Date(e.deliveryDate);
        if (dDate > now && dDate <= next7Days) {
          upcomingDeliveriesCount += 1;
        }
      }
    }
  });

  const repeatCount = customerProfiles.filter((c) => c.isRepeat).length;
  const repeatRate =
    customerProfiles.length > 0 ? Math.round((repeatCount / customerProfiles.length) * 100) : 0;

  return {
    totalOrders: enquiries.length,
    monthlyRevenue,
    monthlyAdvance,
    pendingBalance: monthlyRevenue - monthlyAdvance,
    todayDeliveriesCount,
    tomorrowDeliveriesCount,
    overdueDeliveriesCount,
    upcomingDeliveriesCount,
    inFrameCount,
    repeatCount,
    repeatRate,
  };
}

/** wa.me link with a pre-written message for the order's stage. */
export function generateWhatsAppMessage(order: EnquiryRecord, stage: string): string {
  const brideName = order.name;
  const work = order.workType;
  let msg = "";

  if (stage === "in_progress") {
    msg = `Vanakkam ${brideName}! 🧵 Your bridal blouse (${work}) is now on our wooden frame and stitching is actively in progress at Tales by Threads Studio. We will share live progress photos soon! ✨`;
  } else if (stage === "fitting_fixed") {
    msg = `Vanakkam ${brideName}! 👗 Your ${work} embroidery is ready for trial fitting. Kindly let us know a convenient time to visit our Gobichettipalayam studio or for courier trial.`;
  } else if (stage === "completed") {
    msg = `Vanakkam ${brideName}! 🎉 Your ${work} is 100% finished, double checked & packed with care. Thank you for choosing Tales by Threads! Wishing you a blessed wedding & function! 🌸`;
  } else {
    msg = `Vanakkam ${brideName}! Greetings from Tales by Threads Aari Studio. Regarding your enquiry for ${work}...`;
  }

  return `https://wa.me/${waNumber(order.mobile)}?text=${encodeURIComponent(msg)}`;
}

/** WhatsApp reminder for an order due today or tomorrow. */
export function deliveryReminderUrl(order: EnquiryRecord, when: "today" | "tomorrow"): string {
  const balance = Math.max(0, (order.orderAmount || 0) - (order.advanceAmount || 0));
  const date = order.deliveryDate
    ? new Date(`${order.deliveryDate}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
    : "";
  const msg =
    `Vanakkam ${order.name}! Your ${order.workType} from Tales by Threads is ready for delivery ` +
    `${when}${date ? ` (${date})` : ""}. ` +
    (balance > 0 ? `Balance amount: ₹${balance.toLocaleString("en-IN")}. ` : "") +
    `Kindly let us know a convenient time to collect it from our Gobichettipalayam studio. Thank you!`;
  return `https://wa.me/${waNumber(order.mobile)}?text=${encodeURIComponent(msg)}`;
}

const LAST_BACKUP_KEY = "aari_last_backup";

/** When this phone last downloaded a full backup (ISO string), if ever. */
export function readLastBackup(): string | null {
  try {
    return localStorage.getItem(LAST_BACKUP_KEY);
  } catch {
    return null;
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Downloads every order (with measurements and notes) and every gallery entry
 * as one JSON file. Photos themselves stay on Cloudinary; the file keeps their
 * links. Returns the time it was taken.
 */
export function downloadFullBackup(orders: EnquiryRecord[], gallery: GalleryItem[]): string {
  const takenAt = new Date().toISOString();
  const payload = {
    app: "tales-by-threads-admin",
    version: 1,
    exportedAt: takenAt,
    counts: { orders: orders.length, gallery: gallery.length },
    orders,
    gallery,
  };
  downloadBlob(
    new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }),
    `tales-by-threads-backup-${isoDate(new Date())}.json`,
  );
  try {
    localStorage.setItem(LAST_BACKUP_KEY, takenAt);
  } catch {
    /* private mode: the backup still downloaded */
  }
  notify(`Backup downloaded: ${orders.length} orders, ${gallery.length} gallery photos.`, "success");
  return takenAt;
}

/** Downloads the given orders as a CSV spreadsheet. */
export function exportOrdersToCSV(records: EnquiryRecord[], filenamePrefix = "atelier-orders") {
  if (!records.length) {
    notify("No orders available to export.");
    return;
  }

  const headers = [
    "Order ID",
    "Created Date",
    "Bride Name",
    "Mobile Number",
    "City / Location",
    "Work Type",
    "Customer Budget",
    "Target Delivery Date",
    "Wedding / Function Date",
    "Order Amount (INR)",
    "Advance Received (INR)",
    "Balance Due (INR)",
    "Status",
    "Order Source",
    "Measurements / Notes",
  ];

  const escapeCSV = (val: unknown) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = records.map((ord) => {
    const total = ord.orderAmount || 0;
    const adv = ord.advanceAmount || 0;
    const bal = Math.max(0, total - adv);
    const dateStr = ord.createdAt ? new Date(ord.createdAt).toLocaleDateString("en-IN") : "";

    return [
      escapeCSV(`ORD-#${ord.id}`),
      escapeCSV(dateStr),
      escapeCSV(ord.name),
      escapeCSV(ord.mobile),
      escapeCSV(ord.city || "Gobichettipalayam"),
      escapeCSV(ord.workType),
      escapeCSV(ord.budget || ""),
      escapeCSV(ord.deliveryDate || "Not Set"),
      escapeCSV(ord.functionDate || "Not Set"),
      escapeCSV(total),
      escapeCSV(adv),
      escapeCSV(bal),
      escapeCSV(ord.status),
      escapeCSV(ord.orderSource || "Direct Studio"),
      escapeCSV(ord.measurements || ""),
    ].join(",");
  });

  const csvContent = "﻿" + [headers.join(","), ...rows].join("\r\n");
  downloadBlob(
    new Blob([csvContent], { type: "text/csv;charset=utf-8;" }),
    `${filenamePrefix}-${isoDate(new Date())}.csv`,
  );
}
