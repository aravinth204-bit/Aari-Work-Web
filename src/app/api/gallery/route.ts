import { NextResponse } from "next/server";
import { db, isDbConfigured } from "@/db";
import { galleryImages, galleryPins } from "@/db/schema";
import { gallery, normalizeCategory } from "@/lib/site";
import { desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin-auth";
import {
  getLocalGallery,
  getLocalPins,
  localFallbackEnabled,
  setLocalPin,
  saveLocalGalleryItem,
  updateLocalGalleryItem,
  deleteLocalGalleryItem,
} from "@/lib/local-storage";
import { deleteCloudinaryImage, getCloudinaryConfig } from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

function allowedImageHosts(): Set<string> {
  const fromEnv = (process.env.GALLERY_IMAGE_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
  const cloudinaryHost = process.env.CLOUDINARY_CLOUD_NAME?.trim()
    ? ["res.cloudinary.com"]
    : [];

  return new Set(["images.unsplash.com", ...cloudinaryHost, ...fromEnv]);
}

function normalizeImageUrl(raw: string): string | null {
  const value = raw.trim();

  if (value.length === 0 || value.length > 2048) return null;

  if (value.startsWith("/")) {
    const isLocal =
      (value.startsWith("/images/") || value.startsWith("/uploads/")) &&
      !value.includes("..") &&
      !value.includes("//");
    return isLocal ? value : null;
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol !== "https:") return null;
  if (!allowedImageHosts().has(url.hostname.toLowerCase())) return null;

  return url.toString();
}

/** Postgres "undefined_table": the database is up but migrations never ran. */
function isMissingTable(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } } | null;
  return e?.code === "42P01" || e?.cause?.code === "42P01";
}

function databaseUnavailable(err?: unknown) {
  return NextResponse.json(
    {
      error: isMissingTable(err)
        ? "Database tables are missing, so nothing was saved. Run `npm run db:migrate` against the live database once."
        : "Database is unreachable. Nothing was saved; please try again.",
    },
    { status: 503 },
  );
}

// Ids the gallery API hands out: "db-12", "local-1700000000000" or a built-in id.
const ITEM_ID_PATTERN = /^(db-\d{1,12}|local-\d{1,20}|[a-z0-9_-]{1,40})$/i;

/** Pinned items first (most recently pinned on top), then everything else. */
function applyPins<T extends { id: string; cat: string }>(items: T[], pinnedIds: string[]) {
  const rank = new Map(pinnedIds.map((id, index) => [id, index]));
  const withFlag = items.map((item) => ({
    ...item,
    cat: normalizeCategory(item.cat),
    isPinned: rank.has(item.id),
  }));
  return [
    ...withFlag
      .filter((item) => item.isPinned)
      .sort((a, b) => rank.get(a.id)! - rank.get(b.id)!),
    ...withFlag.filter((item) => !item.isPinned),
  ];
}

export async function GET() {
  if (isDbConfigured) {
    try {
      const [dbRows, pins] = await Promise.all([
        db.select().from(galleryImages).orderBy(desc(galleryImages.createdAt)),
        // Pins are optional: if their table is missing or broken, still show
        // every photo (unpinned) instead of hiding all uploaded work.
        db
          .select()
          .from(galleryPins)
          .orderBy(desc(galleryPins.pinnedAt))
          .catch((err) => {
            console.error("Gallery pins unavailable, showing photos without pins:", err);
            return [];
          }),
      ]);
      const formattedDbItems = dbRows.map((r) => ({
        id: `db-${r.id}`,
        src: r.imageUrl,
        cat: r.category,
        title: r.title,
        desc: r.description || "",
        price: r.price || "",
        tags: r.tags || "",
      }));
      return NextResponse.json({
        items: applyPins([...formattedDbItems, ...gallery], pins.map((p) => p.itemId)),
      });
    } catch (err) {
      console.warn("Gallery GET database offline, falling back to local storage:", err);
      // Fallback to local storage gracefully so the public site never breaks
    }
  }

  const localItems = getLocalGallery();
  const localPins = getLocalPins().map((p) => p.itemId);
  return NextResponse.json({ items: applyPins([...localItems, ...gallery], localPins) });
}

export async function POST(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    const { title, category, imageUrl, description, price, tags } = body;

    if (!title || !imageUrl) {
      return NextResponse.json({ error: "Title and Image are required" }, { status: 400 });
    }

    const safeImageUrl = normalizeImageUrl(String(imageUrl));

    if (!safeImageUrl) {
      return NextResponse.json(
        {
          error:
            "Image must be an uploaded file, a /images/ path, or an allowed https host.",
        },
        { status: 400 },
      );
    }

    // Try saving to Database if configured
    if (isDbConfigured) {
      try {
        const [row] = await db
          .insert(galleryImages)
          .values({
            title: String(title).slice(0, 200),
            category: normalizeCategory(String(category ?? "")),
            imageUrl: safeImageUrl,
            description: description ? String(description).slice(0, 1000) : null,
            price: price ? String(price).slice(0, 60) : null,
            tags: tags ? String(tags).slice(0, 255) : null,
          })
          .returning();

        return NextResponse.json({
          ok: true,
          item: {
            id: `db-${row.id}`,
            title: row.title,
            cat: row.category,
            src: row.imageUrl,
            desc: row.description || "",
            price: row.price || "",
            tags: row.tags || "",
          },
        });
      } catch (dbErr) {
        console.error("Gallery DB insert failed:", dbErr);
        if (!localFallbackEnabled) return databaseUnavailable(dbErr);
      }
    }

    if (!localFallbackEnabled) return databaseUnavailable();

    // Local file fallback (development only)
    const saved = saveLocalGalleryItem({
      src: safeImageUrl,
      cat: normalizeCategory(String(category ?? "")),
      title: String(title).slice(0, 200),
      desc: description ? String(description).slice(0, 1000) : "",
      price: price ? String(price).slice(0, 60) : "",
      tags: tags ? String(tags).slice(0, 255) : "",
    });

    return NextResponse.json({ ok: true, item: saved });
  } catch (err) {
    console.error("Gallery POST error", err);
    return NextResponse.json({ error: "Failed to save image" }, { status: 500 });
  }
}

// PATCH - Update existing gallery image title, category, description, price, tags
export async function PATCH(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    const { title, category, description, price, tags } = body;
    const id = typeof body.id === "string" ? body.id : "";

    if (!id) {
      return NextResponse.json({ error: "Missing image id" }, { status: 400 });
    }

    // Pin / unpin. Works for every item, including built-in showcase images.
    if (typeof body.pinned === "boolean") {
      if (!ITEM_ID_PATTERN.test(id)) {
        return NextResponse.json({ error: "Invalid image id" }, { status: 400 });
      }
      if (isDbConfigured) {
        try {
          if (body.pinned) {
            await db
              .insert(galleryPins)
              .values({ itemId: id })
              .onConflictDoUpdate({ target: galleryPins.itemId, set: { pinnedAt: new Date() } });
          } else {
            await db.delete(galleryPins).where(eq(galleryPins.itemId, id));
          }
          return NextResponse.json({ ok: true, id, pinned: body.pinned });
        } catch (err) {
          console.error("Gallery pin update failed:", err);
          if (!localFallbackEnabled) return databaseUnavailable(err);
        }
      } else if (!localFallbackEnabled) {
        return databaseUnavailable();
      }
      setLocalPin(id, body.pinned);
      return NextResponse.json({ ok: true, id, pinned: body.pinned });
    }

    if (id.startsWith("db-") && isDbConfigured) {
      try {
        const dbId = Number(id.replace("db-", ""));
        if (Number.isSafeInteger(dbId) && dbId > 0) {
          const updates: Record<string, any> = {};
          if (title !== undefined) updates.title = String(title).slice(0, 200);
          if (category !== undefined) updates.category = normalizeCategory(String(category));
          if (description !== undefined) updates.description = String(description).slice(0, 1000);
          if (price !== undefined) updates.price = String(price).slice(0, 60);
          if (tags !== undefined) updates.tags = String(tags).slice(0, 255);

          const [updatedRow] = await db
            .update(galleryImages)
            .set(updates)
            .where(eq(galleryImages.id, dbId))
            .returning();

          if (updatedRow) {
            return NextResponse.json({
              ok: true,
              item: {
                id: `db-${updatedRow.id}`,
                title: updatedRow.title,
                cat: updatedRow.category,
                src: updatedRow.imageUrl,
                desc: updatedRow.description || "",
                price: updatedRow.price || "",
                tags: updatedRow.tags || "",
              },
            });
          }
        }
      } catch (err) {
        console.error("Gallery DB update failed:", err);
        if (!localFallbackEnabled) return databaseUnavailable(err);
      }
    }

    // Local storage fallback (development only)
    const ok = updateLocalGalleryItem(id, {
      ...(title !== undefined && { title: String(title).slice(0, 200) }),
      ...(category !== undefined && { cat: normalizeCategory(String(category)) }),
      ...(description !== undefined && { desc: String(description).slice(0, 1000) }),
      ...(price !== undefined && { price: String(price).slice(0, 60) }),
      ...(tags !== undefined && { tags: String(tags).slice(0, 255) }),
    });

    if (!ok) {
      return NextResponse.json({ error: "Gallery item not found or could not be updated" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Gallery PATCH error", err);
    return NextResponse.json({ error: "Failed to update image" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing image id" }, { status: 400 });
    }

    if (id.startsWith("db-") && isDbConfigured) {
      try {
        const dbId = Number(id.replace("db-", ""));
        if (Number.isSafeInteger(dbId) && dbId > 0) {
          const [image] = await db
            .select({ imageUrl: galleryImages.imageUrl })
            .from(galleryImages)
            .where(eq(galleryImages.id, dbId))
            .limit(1);

          if (image) {
            await deleteStoredCloudinaryImage(image.imageUrl);
            await db.delete(galleryImages).where(eq(galleryImages.id, dbId));
            await db.delete(galleryPins).where(eq(galleryPins.itemId, id));
            return NextResponse.json({ ok: true });
          }
        }
      } catch (err) {
        console.error("Gallery DB delete failed:", err);
        if (!localFallbackEnabled) return databaseUnavailable(err);
      }
    }

    const localImage = getLocalGallery().find((item) => item.id === id);
    if (localImage) {
      await deleteStoredCloudinaryImage(localImage.src);
      deleteLocalGalleryItem(id);
      setLocalPin(id, false);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json(
      { error: "Image not found. Built-in showcase images cannot be deleted here." },
      { status: 404 },
    );
  } catch (err) {
    console.error("Gallery DELETE error", err);
    return NextResponse.json({ error: "Failed to delete image" }, { status: 500 });
  }
}

async function deleteStoredCloudinaryImage(
  imageUrl: string,
): Promise<NextResponse | null> {
  let url: URL;
  try {
    url = new URL(imageUrl);
  } catch {
    return null;
  }

  if (url.hostname !== "res.cloudinary.com") return null;

  try {
    const config = getCloudinaryConfig();
    if (!config) return null;
    await deleteCloudinaryImage(imageUrl, config);
    return null;
  } catch (error) {
    console.error("Cloudinary image deletion error:", error);
    return null;
  }
}
