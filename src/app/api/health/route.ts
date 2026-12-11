import { db, isDbConfigured } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDbConfigured) {
    return Response.json({ ok: false, reason: "DATABASE_URL is not set" }, { status: 503 });
  }

  try {
    // Reachable is not enough: the tables must exist (npm run db:migrate),
    // otherwise saves fail while the public pages quietly show built-in data.
    const result = await db.execute(
      sql`select to_regclass('public.enquiries') as enquiries, to_regclass('public.gallery_images') as gallery, to_regclass('public.gallery_pins') as pins`,
    );
    const row = (result.rows?.[0] ?? {}) as Record<string, unknown>;
    const missing = ["enquiries", "gallery", "pins"].filter((key) => !row[key]);
    if (missing.length) {
      return Response.json(
        { ok: false, reason: "Database tables missing; run npm run db:migrate", missing },
        { status: 500 },
      );
    }
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false, reason: "Database unreachable" }, { status: 500 });
  }
}
