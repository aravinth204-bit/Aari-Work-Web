import { NextResponse } from "next/server";
import { db } from "@/db";
import { enquiries } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { isAdminRequest, requireAdmin } from "@/lib/admin-auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  getLocalEnquiries,
  localFallbackEnabled,
  saveLocalEnquiry,
  updateLocalEnquiry,
} from "@/lib/local-storage";

export const dynamic = "force-dynamic";

const ORDER_STATUSES = new Set([
  "new",
  "contacted",
  "advance_paid",
  "in_progress",
  "fitting_fixed",
  "completed",
]);

// Admins see every order (revenue stats are computed from this list); the cap
// only guards against a runaway table.
const MAX_ENQUIRIES = 5000;

function storageUnavailable() {
  return NextResponse.json(
    {
      error:
        "We could not save your details right now. Please contact us directly on WhatsApp.",
    },
    { status: 503 },
  );
}

function toAmount(value: unknown): number {
  const amount = Math.round(Number(value));
  return Number.isFinite(amount) && amount > 0 ? Math.min(amount, 10_000_000) : 0;
}

export async function POST(request: Request) {
  // Admins create walk-in / phone orders through this route, so they are not
  // rate limited and may set the order fields. Public visitors may not.
  const isAdmin = isAdminRequest(request);

  // The admin walk-in form marks its requests, so an expired session gets a
  // 401 instead of silently creating a public enquiry without order details.
  if (request.headers.get("x-admin-order") && !isAdmin) {
    return NextResponse.json({ error: "Your admin session has expired. Please log in again." }, { status: 401 });
  }

  const clientIp = getClientIp(request);

  if (!isAdmin) {
    const rateCheck = await checkRateLimit(`enquiry:${clientIp}`, 5, 10 * 60 * 1000);
    if (!rateCheck.success) {
      return NextResponse.json(
        {
          error: `Too many enquiries. Please wait ${Math.ceil(
            rateCheck.resetInSec / 60
          )} minutes or contact us directly on WhatsApp.`,
        },
        { status: 429 }
      );
    }
  }

  try {
    const body = await request.json();

    if (!isAdmin && body.website_url_check) {
      console.warn("Spam bot trapped via honeypot field:", clientIp);
      return NextResponse.json({ ok: true, id: 0 });
    }

    const name = String(body.name ?? "").trim().slice(0, 120);
    const mobile = String(body.mobile ?? "").trim().slice(0, 24);
    const workType = String(body.workType ?? "").trim().slice(0, 80);

    if (name.length < 2) {
      return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
    }
    // Accept the ways people type numbers: spaces, dashes, dots, brackets, +91.
    if (!/^\+?\d{10,13}$/.test(mobile.replace(/[\s().-]/g, ""))) {
      return NextResponse.json({ error: "Please enter a valid mobile number." }, { status: 400 });
    }
    if (!workType) {
      return NextResponse.json({ error: "Please select a work type." }, { status: 400 });
    }

    const payload = {
      name,
      mobile,
      workType,
      functionDate: body.functionDate ? String(body.functionDate).slice(0, 40) : null,
      budget: body.budget ? String(body.budget).slice(0, 60) : null,
      city: body.city ? String(body.city).slice(0, 120) : null,
      message: body.message ? String(body.message).slice(0, 2000) : null,
      ...(isAdmin
        ? {
            orderAmount: toAmount(body.orderAmount),
            advanceAmount: toAmount(body.advanceAmount),
            deliveryDate: body.deliveryDate ? String(body.deliveryDate).slice(0, 40) : null,
            orderSource: body.orderSource ? String(body.orderSource).slice(0, 50) : "Website Form",
            measurements: body.measurements ? String(body.measurements).slice(0, 2000) : null,
          }
        : {
            orderAmount: 0,
            advanceAmount: 0,
            deliveryDate: null,
            orderSource: "Website Form",
            measurements: null,
          }),
    };

    try {
      const [row] = await db.insert(enquiries).values(payload).returning();
      return NextResponse.json({ ok: true, id: row.id });
    } catch (dbError) {
      console.error("enquiry insert failed", dbError);
      if (!localFallbackEnabled) return storageUnavailable();
      try {
        const saved = saveLocalEnquiry(payload);
        return NextResponse.json({ ok: true, id: saved.id });
      } catch (fileError) {
        console.error("local enquiry fallback failed", fileError);
        return storageUnavailable();
      }
    }
  } catch (error) {
    console.error("enquiry submission error", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try contacting via WhatsApp." },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;

  try {
    const rows = await db
      .select()
      .from(enquiries)
      .orderBy(desc(enquiries.createdAt))
      .limit(MAX_ENQUIRIES);
    return NextResponse.json({ count: rows.length, enquiries: rows });
  } catch (dbError) {
    console.error("enquiry list failed", dbError);
    if (!localFallbackEnabled) {
      return NextResponse.json({ error: "Database is unreachable." }, { status: 503 });
    }
    const localRows = getLocalEnquiries();
    return NextResponse.json({
      count: localRows.length,
      enquiries: localRows,
    });
  }
}

// Update status, notes, order amounts, delivery dates, or measurements
export async function PATCH(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    const id = Number(body.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Missing or invalid record id." }, { status: 400 });
    }

    const updates: Partial<typeof enquiries.$inferInsert> = {};
    if (body.status !== undefined) {
      const status = String(body.status).trim();
      if (!ORDER_STATUSES.has(status)) {
        return NextResponse.json({ error: "Unknown order status." }, { status: 400 });
      }
      updates.status = status;
    }
    if (body.adminNotes !== undefined) updates.adminNotes = String(body.adminNotes ?? "").trim().slice(0, 5000);
    if (body.orderAmount !== undefined) updates.orderAmount = toAmount(body.orderAmount);
    if (body.advanceAmount !== undefined) updates.advanceAmount = toAmount(body.advanceAmount);
    if (body.deliveryDate !== undefined) updates.deliveryDate = body.deliveryDate ? String(body.deliveryDate).slice(0, 40) : null;
    if (body.orderSource !== undefined) updates.orderSource = String(body.orderSource).slice(0, 50);
    if (body.measurements !== undefined) updates.measurements = body.measurements ? String(body.measurements).slice(0, 2000) : null;

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
    }

    try {
      const [updated] = await db
        .update(enquiries)
        .set(updates)
        .where(eq(enquiries.id, id))
        .returning();
      if (!updated) {
        return NextResponse.json({ error: "Order not found." }, { status: 404 });
      }
      return NextResponse.json({ ok: true, enquiry: updated });
    } catch (dbError) {
      console.error("enquiry update failed", dbError);
      if (!localFallbackEnabled) {
        return NextResponse.json({ error: "Database is unreachable." }, { status: 503 });
      }
      const ok = updateLocalEnquiry(id, updates as Parameters<typeof updateLocalEnquiry>[1]);
      if (!ok) {
        return NextResponse.json({ error: "Order not found." }, { status: 404 });
      }
      return NextResponse.json({ ok: true, id, ...updates });
    }
  } catch (error) {
    console.error("enquiry update error", error);
    return NextResponse.json({ error: "Could not update order record." }, { status: 500 });
  }
}
