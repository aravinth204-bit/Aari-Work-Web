import type { AdminMetrics, CustomerProfile, EnquiryRecord } from "./types";
import { notify } from "./premium";

export function isoDate(date: Date): string {
  return date.toISOString().split("T")[0];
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
    const cleanedMobile = enq.mobile.replace(/[^0-9]/g, "");
    const key = cleanedMobile.length >= 10 ? cleanedMobile.slice(-10) : enq.mobile;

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

  const cleanNum = order.mobile.replace(/[^0-9]/g, "");
  return `https://wa.me/${cleanNum}?text=${encodeURIComponent(msg)}`;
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
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `${filenamePrefix}-${isoDate(new Date())}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
