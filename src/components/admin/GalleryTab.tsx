"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Sparkles, Pencil, Trash2, UploadCloud, Pin, Star, Loader2, X, TriangleAlert } from "lucide-react";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { GALLERY_CATEGORIES, type GalleryItem } from "./types";
import { notify, useOverlayHistory } from "./premium";

const EMPTY_IMAGE = {
  title: "",
  category: "Aari Work",
  imageUrl: "",
  description: "",
  price: "",
  tags: "",
};

export default function GalleryTab({
  items,
  onChanged,
  onSessionExpired,
}: {
  items: GalleryItem[];
  /** Reload the gallery list from the server. */
  onChanged: () => Promise<void>;
  onSessionExpired: () => void;
}) {
  const [newImage, setNewImage] = useState(EMPTY_IMAGE);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [addingImage, setAddingImage] = useState(false);
  const [galleryMsg, setGalleryMsg] = useState("");
  const titleInputRef = useRef<HTMLInputElement>(null);
  const publishButtonRef = useRef<HTMLButtonElement>(null);
  // Uploaded to Cloudinary but not yet saved to the gallery: easy to mistake
  // for "done", so it is flagged loudly and leaving the page asks first.
  const unpublished = Boolean(newImage.imageUrl);

  useEffect(() => {
    if (!unpublished) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unpublished]);
  const [pinningId, setPinningId] = useState<string | null>(null);

  const [editingGalleryItem, setEditingGalleryItem] = useState<GalleryItem | null>(null);
  const [savingGalleryItem, setSavingGalleryItem] = useState(false);

  const [deletingGalleryItem, setDeletingGalleryItem] = useState<GalleryItem | null>(null);
  const [deletingImage, setDeletingImage] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const deleteDialogRef = useRef<HTMLDivElement>(null);
  const closeDeleteDialog = useCallback(() => setDeletingGalleryItem(null), []);
  useFocusTrap(deleteDialogRef, deletingGalleryItem !== null, closeDeleteDialog);
  // Phone Back closes the edit sheet / delete dialog instead of leaving the page.
  useOverlayHistory((editingGalleryItem ? 1 : 0) + (deletingGalleryItem ? 1 : 0), () => {
    if (deletingGalleryItem) setDeletingGalleryItem(null);
    else setEditingGalleryItem(null);
  });

  /** True when the session is gone; the caller should stop. */
  function expired(res: Response): boolean {
    if (res.status !== 401) return false;
    onSessionExpired();
    return true;
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const supportedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!supportedTypes.includes(file.type)) {
      setGalleryMsg("Only JPEG, PNG, and WebP images are supported.");
      e.target.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setGalleryMsg("Image size exceeds the 10MB limit.");
      e.target.value = "";
      return;
    }

    setUploadingFile(true);
    setGalleryMsg("");

    try {
      const res = await fetch("/api/upload", { method: "POST" });
      if (expired(res)) return;
      const data = await res.json();

      if (!res.ok) {
        setGalleryMsg(data.error || "Could not prepare image upload.");
      } else {
        const uploadFormData = new FormData();
        uploadFormData.append("file", file);
        uploadFormData.append("api_key", data.apiKey);
        uploadFormData.append("timestamp", data.timestamp);
        uploadFormData.append("folder", data.folder);
        uploadFormData.append("signature", data.signature);

        const uploadResponse = await fetch(
          `https://api.cloudinary.com/v1_1/${encodeURIComponent(data.cloudName)}/image/upload`,
          { method: "POST", body: uploadFormData },
        );
        const uploadData = await uploadResponse.json();

        if (!uploadResponse.ok) {
          setGalleryMsg(uploadData.error?.message || "Cloud image upload failed.");
        } else if (typeof uploadData.secure_url !== "string" || !uploadData.secure_url) {
          setGalleryMsg("Upload succeeded but did not return an image URL.");
        } else {
          setNewImage((prev) => ({
            ...prev,
            imageUrl: uploadData.secure_url,
            title: prev.title || readableTitleFromFile(file.name),
          }));
          setGalleryMsg("");
          // Next step is the title; then Publish.
          requestAnimationFrame(() => titleInputRef.current?.focus());
        }
      }
    } catch {
      setGalleryMsg("Upload failed due to network or server error.");
    } finally {
      setUploadingFile(false);
      e.target.value = "";
    }
  }

  async function handleAddImage(e: React.FormEvent) {
    e.preventDefault();
    if (!newImage.title || !newImage.imageUrl) {
      setGalleryMsg("Title and Image URL are required.");
      return;
    }

    setAddingImage(true);
    setGalleryMsg("");

    try {
      const res = await fetch("/api/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newImage),
      });
      if (expired(res)) return;

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = data.error || "Failed to publish photo.";
        setGalleryMsg(message);
        notify(`Not published: ${message}`);
      } else {
        setGalleryMsg("");
        notify("Photo published to the live website.", "success");
        setNewImage(EMPTY_IMAGE);
        await onChanged();
      }
    } catch {
      setGalleryMsg("Network error publishing image.");
      notify("Not published: network error. Please try again.");
    } finally {
      setAddingImage(false);
    }
  }

  async function handleSaveGalleryEdit() {
    if (!editingGalleryItem) return;
    setSavingGalleryItem(true);
    try {
      const res = await fetch("/api/gallery", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingGalleryItem.id,
          title: editingGalleryItem.title,
          category: editingGalleryItem.cat,
          description: editingGalleryItem.desc,
          price: editingGalleryItem.price,
          tags: editingGalleryItem.tags,
        }),
      });
      if (expired(res)) return;

      if (res.ok) {
        setEditingGalleryItem(null);
        await onChanged();
      } else {
        const data = await res.json().catch(() => null);
        notify(data?.error || "Could not save the photo details.");
      }
    } catch (err) {
      console.error("Gallery edit error:", err);
      notify("Network error. The photo details were not saved.");
    } finally {
      setSavingGalleryItem(false);
    }
  }

  async function handleDeleteImage(item: GalleryItem) {
    setDeletingImage(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/gallery?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      if (expired(res)) return;

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setDeletingGalleryItem(null);
        await onChanged();
      } else {
        setDeleteError(data.error || "Failed to delete image.");
      }
    } catch {
      setDeleteError("Failed to delete image due to network error.");
    } finally {
      setDeletingImage(false);
    }
  }

  // Pin / feature an item at the top of the public showcase (stored on the server).
  async function handleTogglePin(item: GalleryItem) {
    setPinningId(item.id);
    try {
      const res = await fetch("/api/gallery", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, pinned: !item.isPinned }),
      });
      if (expired(res)) return;

      if (res.ok) {
        await onChanged();
      } else {
        const data = await res.json().catch(() => null);
        notify(data?.error || "Could not update the featured photo.");
      }
    } catch {
      notify("Network error. The featured photo was not changed.");
    } finally {
      setPinningId(null);
    }
  }

  return (
    <div className="space-y-5 sm:space-y-8 max-w-7xl mx-auto">
      {/* Image Upload & Create Form */}
      <div className="lux-card p-4 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 sm:pb-6 border-b border-[#D8C19A]/30">
          <div>
            <h3 className="font-serif-display text-xl font-bold text-[#3A2025]">
              Upload Masterpiece to Website
            </h3>
            <p className="text-xs text-[#7E5C30]">
              Photos published here immediately appear in the homepage gallery with price tags
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-[#7A5418] bg-[#F8F3EC] px-3 py-1 rounded-full ring-1 ring-[#D8C19A]/40 self-start">
            {items.length} Live Items
          </span>
        </div>

        <form onSubmit={handleAddImage} className="mt-5 sm:mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          <div className="sm:col-span-2 lg:col-span-1">
            <label htmlFor="gallery-photo-file" className="block text-xs font-bold text-[#3A2025] mb-2 uppercase tracking-wider">
              1. Upload Photo
            </label>
            <div
              role="button"
              tabIndex={0}
              aria-label="Choose a photo to upload"
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className="lux-press border-2 border-dashed border-[#D8C19A] hover:border-[#B08A57] rounded-2xl p-6 text-center cursor-pointer bg-gradient-to-br from-white/80 to-[#F4E8D7]/50 hover:from-white hover:to-[#F4E8D7] transition-all flex flex-col items-center justify-center min-h-[140px]"
            >
              <input
                id="gallery-photo-file"
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileUpload}
                className="hidden"
              />
              {uploadingFile ? (
                <p className="text-xs font-bold text-[#6B2638] animate-pulse">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" /> Uploading photo...
                  </span>
                </p>
              ) : newImage.imageUrl ? (
                <div className="relative w-24 h-24 rounded-2xl overflow-hidden ring-2 ring-[#B08A57] shadow-[0_10px_24px_-10px_rgba(176,138,87,0.7)]">
                  <Image src={newImage.imageUrl} alt="preview" fill className="object-cover" />
                </div>
              ) : (
                <>
                  <span className="mb-2 w-12 h-12 rounded-2xl bg-white ring-1 ring-[#D8C19A] shadow-[0_8px_18px_-8px_rgba(176,138,87,0.6)] flex items-center justify-center">
                    <UploadCloud className="w-6 h-6 text-[#B08A57]" />
                  </span>
                  <span className="text-xs font-bold text-[#6B2638]">Tap to choose photo</span>
                  <span className="text-xs text-[#7E5C30] mt-0.5">JPEG, PNG, WebP up to 10MB</span>
                </>
              )}
            </div>
            {unpublished && !uploadingFile && (
              <div role="status" className="mt-3 flex items-start gap-2.5 rounded-2xl bg-amber-50 ring-1 ring-amber-300 p-3 text-xs text-[#6B4410]">
                <TriangleAlert aria-hidden="true" className="w-4 h-4 mt-0.5 shrink-0 text-amber-700" />
                <div className="min-w-0">
                  <p className="font-bold">Uploaded, but NOT on the website yet.</p>
                  <p className="mt-0.5">Add a title, then tap <b>Publish to Live Gallery</b>.</p>
                  <button
                    type="button"
                    onClick={() => {
                      publishButtonRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                      if (!newImage.title.trim()) titleInputRef.current?.focus();
                    }}
                    className="mt-2 min-h-11 px-3 rounded-xl bg-white ring-1 ring-amber-300 font-semibold text-[#6B4410]"
                  >
                    Go to Publish
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="gallery-title" className="block text-xs font-bold text-[#3A2025] mb-1">Title</label>
              <input id="gallery-title"
                ref={titleInputRef}
                type="text"
                value={newImage.title}
                onChange={(e) => setNewImage({ ...newImage, title: e.target.value })}
                placeholder="e.g. Royal Peacock Bridal Blouse"
                required
                className="lux-input px-3.5 py-2.5 text-xs"
              />
            </div>
            <div>
              <label htmlFor="gallery-category" className="block text-xs font-bold text-[#3A2025] mb-1">Category</label>
              <select id="gallery-category"
                value={newImage.category}
                onChange={(e) => setNewImage({ ...newImage, category: e.target.value })}
                className="lux-input px-3.5 py-2.5 text-xs"
              >
                {GALLERY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="gallery-starting-price-reflects-on-web" className="block text-xs font-bold text-[#3A2025] mb-1">Starting Price (Reflects on Website)</label>
              <input id="gallery-starting-price-reflects-on-web"
                type="text"
                value={newImage.price}
                onChange={(e) => setNewImage({ ...newImage, price: e.target.value })}
                placeholder="e.g. ₹4,500"
                className="lux-input px-3.5 py-2.5 text-xs font-bold !text-[#0F7A6C]"
              />
            </div>
            <div>
              <label htmlFor="gallery-description-tags" className="block text-xs font-bold text-[#3A2025] mb-1">Description / Tags</label>
              <input id="gallery-description-tags"
                type="text"
                value={newImage.description}
                onChange={(e) => setNewImage({ ...newImage, description: e.target.value })}
                placeholder="e.g. Antique zari, emerald stones on velvet"
                className="lux-input px-3.5 py-2.5 text-xs"
              />
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            {galleryMsg && (
              <p role="alert" className="text-sm font-semibold text-red-700">{galleryMsg}</p>
            )}
            <button
              ref={publishButtonRef}
              type="submit"
              disabled={addingImage || !newImage.imageUrl}
              className="sm:ml-auto btn-atelier-primary min-h-11 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-[#D8C19A]" />
              <span>{addingImage ? "Publishing..." : "Publish to Live Gallery"}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Gallery List & Edit Cards */}
      {/* Two columns on phones so more work fits on one screen */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
        {items.map((item) => {
          const isPinned = Boolean(item.isPinned);

          return (
            <div
              key={item.id}
              className={`lux-card lux-tilt overflow-hidden flex flex-col justify-between group min-w-0 ${
                isPinned ? "lux-card-featured" : ""
              }`}
            >
              <div className="relative aspect-square w-full bg-[#F8F3EC] overflow-hidden rounded-t-[1.45rem]">
                <Image
                  src={item.src}
                  alt={item.title}
                  fill
                  sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-cover group-hover:scale-[1.06] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                />
                {/* Soft shade so the badges stay readable on bright photos */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/30" />
                <span className="absolute top-2 left-2 sm:top-3 sm:left-3 max-w-[calc(100%-4.25rem)] sm:max-w-[calc(100%-4.5rem)] line-clamp-2 leading-tight bg-[#3A2025]/80 backdrop-blur-xs text-white text-xs font-bold px-2 sm:px-2.5 py-1 rounded-lg">
                  {item.cat}
                </span>

                {/* Pin Button */}
                <button
                  type="button"
                  onClick={() => handleTogglePin(item)}
                  disabled={pinningId === item.id}
                  className={`absolute top-1.5 right-1.5 sm:top-3 sm:right-3 w-11 h-11 flex items-center justify-center rounded-xl backdrop-blur-xs shadow-xs transition-all cursor-pointer active:scale-90 disabled:opacity-60 ${
                    isPinned
                      ? "bg-[#B08A57] text-white ring-1 ring-white/50"
                      : "bg-[#3A2025]/70 text-white/80 hover:bg-[#3A2025] hover:text-white"
                  }`}
                  title={isPinned ? "Unpin from Top" : "Pin Masterpiece to Top of Showcase"}
                  aria-label={isPinned ? `Unpin ${item.title}` : `Pin ${item.title} to the top`}
                  aria-pressed={isPinned}
                >
                  <Pin className={`w-3.5 h-3.5 ${isPinned ? "fill-white rotate-45" : ""}`} />
                </button>

                {item.price && (
                  <span className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3 bg-[#0F7A6C] text-white text-xs font-bold px-2 sm:px-2.5 py-0.5 rounded-full shadow-xs">
                    {item.price}
                  </span>
                )}
                {isPinned && (
                  <span className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3 bg-gradient-to-r from-[#C9A46A] to-[#B08A57] text-white text-xs font-bold px-2 py-0.5 rounded-full shadow-[0_0_14px_rgba(216,193,154,0.8)] flex items-center gap-1">
                    <Star aria-hidden="true" className="w-3 h-3 fill-white" /> Featured
                  </span>
                )}
              </div>

              <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between min-w-0">
                <div>
                  <h4 className="font-serif-display text-sm font-bold text-[#3A2025] line-clamp-1">
                    {item.title}
                  </h4>
                  {item.desc && (
                    <p className="text-xs text-[#7E5C30] mt-1 line-clamp-2">
                      {item.desc}
                    </p>
                  )}
                </div>

                <div className="mt-3 sm:mt-4 pt-3 border-t border-[#D8C19A]/30 flex items-center justify-between gap-1.5 sm:gap-2">
                  <button
                    onClick={() => setEditingGalleryItem(item)}
                    className="flex-1 btn-atelier-subtle min-h-11 !px-2 text-xs"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => {
                      setDeleteError("");
                      setDeletingGalleryItem(item);
                    }}
                    className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl text-red-600 bg-red-50/60 hover:bg-red-50 ring-1 ring-red-100 transition-colors cursor-pointer active:scale-90"
                    title="Delete photo"
                    aria-label={`Delete ${item.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* GALLERY ITEM EDIT MODAL */}
      {editingGalleryItem && (
        <div className="lux-backdrop fixed inset-0 z-50 bg-[#2A151A]/55 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Edit gallery photo"
            className="lux-card lux-modal w-full max-w-lg !rounded-b-none sm:!rounded-3xl max-h-[92dvh] overflow-y-auto overscroll-contain p-5 sm:p-8 space-y-5"
            style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
          >
            <div aria-hidden="true" className="sm:hidden mx-auto -mt-1 mb-1 h-1.5 w-10 rounded-full bg-[#D8C19A]/70" />
            <div className="flex items-center justify-between pb-3 border-b border-[#D8C19A]/30">
              <h3 className="font-serif-display text-lg font-bold text-[#3A2025]">
                Edit Masterpiece Details
              </h3>
              <button
                onClick={() => setEditingGalleryItem(null)}
                aria-label="Close"
                className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl text-[#7E5C30] hover:text-[#3A2025] hover:bg-[#F8F3EC]"
              >
                <X aria-hidden="true" className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label htmlFor="gallery-title-2" className="block font-bold text-[#3A2025] mb-1">Title</label>
                <input id="gallery-title-2"
                  type="text"
                  value={editingGalleryItem.title}
                  onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, title: e.target.value })}
                  className="lux-input px-3.5 py-2.5"
                />
              </div>

              <div>
                <label htmlFor="gallery-category-2" className="block font-bold text-[#3A2025] mb-1">Category</label>
                <select id="gallery-category-2"
                  value={editingGalleryItem.cat}
                  onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, cat: e.target.value })}
                  className="lux-input px-3.5 py-2.5"
                >
                  {GALLERY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="gallery-price-tag-reflects-on-website" className="block font-bold text-[#3A2025] mb-1">Price Tag (Reflects on Website)</label>
                <input id="gallery-price-tag-reflects-on-website"
                  type="text"
                  value={editingGalleryItem.price || ""}
                  onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, price: e.target.value })}
                  placeholder="e.g. ₹4,500"
                  className="lux-input px-3.5 py-2.5 font-bold !text-[#0F7A6C]"
                />
              </div>

              <div>
                <label htmlFor="gallery-description" className="block font-bold text-[#3A2025] mb-1">Description</label>
                <textarea id="gallery-description"
                  rows={2}
                  value={editingGalleryItem.desc || ""}
                  onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, desc: e.target.value })}
                  className="lux-input px-3.5 py-2.5"
                />
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-3 border-t border-[#D8C19A]/30">
              <button
                type="button"
                onClick={() => setEditingGalleryItem(null)}
                className="btn-atelier-subtle min-h-11"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingGalleryItem}
                onClick={handleSaveGalleryEdit}
                className="btn-atelier-primary min-h-11 disabled:opacity-60"
              >
                {savingGalleryItem ? "Saving..." : "Save & Update Website"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GALLERY DELETE SAFETY DIALOG */}
      {deletingGalleryItem && (
        <div className="lux-backdrop fixed inset-0 z-50 bg-[#2A151A]/55 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
          <div
            ref={deleteDialogRef}
            className="lux-card lux-card-alert lux-modal w-full sm:max-w-sm !rounded-b-none sm:!rounded-3xl p-5 sm:p-6 space-y-4"
            style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
          >
            <h4 className="font-serif-display text-lg font-bold text-red-700">Delete Gallery Photo?</h4>
            <p className="text-xs text-[#3A2025]/80">
              Are you sure you want to remove <strong>&ldquo;{deletingGalleryItem.title}&rdquo;</strong>? This will remove it from the live website.
            </p>
            {deleteError && <p className="text-xs text-red-600 bg-red-50 p-2 rounded-lg">{deleteError}</p>}
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <button
                onClick={() => setDeletingGalleryItem(null)}
                className="btn-atelier-subtle min-h-11"
              >
                Keep
              </button>
              <button
                onClick={() => handleDeleteImage(deletingGalleryItem)}
                disabled={deletingImage}
                className="min-h-11 px-4 rounded-[0.875rem] bg-gradient-to-b from-red-600 to-red-700 text-white text-xs font-bold shadow-[0_8px_18px_-8px_rgba(220,38,38,0.7)] hover:from-red-500 active:scale-[0.98] transition disabled:opacity-60"
              >
                {deletingImage ? "Deleting..." : "Delete Permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Uses the file name as a starting title only when it reads like words;
 *  camera names such as "IMG_2041" or "1000374908" become an empty title. */
function readableTitleFromFile(fileName: string): string {
  const base = fileName.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ").trim();
  const letters = (base.match(/[a-z]/gi) || []).length;
  const looksLikeCamera = /^(img|dsc|pxl|photo|image|screenshot|whatsapp image|wa)\b/i.test(base);
  return letters >= 4 && !looksLikeCamera && letters >= base.replace(/\s/g, "").length / 2 ? base : "";
}
