"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import { Sparkles, Pencil, Trash2, UploadCloud, Pin } from "lucide-react";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { GALLERY_CATEGORIES, type GalleryItem } from "./types";

const EMPTY_IMAGE = {
  title: "",
  category: "Bridal Aari",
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
            title: prev.title || file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "),
          }));
          setGalleryMsg("📸 Photo uploaded successfully! Now click 'Publish'.");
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

      const data = await res.json();
      if (!res.ok) {
        setGalleryMsg(data.error || "Failed to publish photo.");
      } else {
        setGalleryMsg("✨ Masterpiece published to live website!");
        setNewImage(EMPTY_IMAGE);
        await onChanged();
      }
    } catch {
      setGalleryMsg("Network error publishing image.");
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
        alert(data?.error || "Could not save the photo details.");
      }
    } catch (err) {
      console.error("Gallery edit error:", err);
      alert("Network error. The photo details were not saved.");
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
        alert(data?.error || "Could not update the featured photo.");
      }
    } catch {
      alert("Network error. The featured photo was not changed.");
    } finally {
      setPinningId(null);
    }
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Image Upload & Create Form */}
      <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 ring-1 ring-[#D8C19A]/60 shadow-sm border border-[#D8C19A]/30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-6 border-b border-[#D8C19A]/30">
          <div>
            <h3 className="font-serif-display text-xl font-bold text-[#3A2025]">
              Upload Masterpiece to Website
            </h3>
            <p className="text-xs text-[#7E5C30]">
              Photos published here immediately appear in the homepage gallery with price tags
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-[#B08A57] bg-[#F8F3EC] px-3 py-1 rounded-full ring-1 ring-[#D8C19A]/40 self-start">
            {items.length} Live Items
          </span>
        </div>

        <form onSubmit={handleAddImage} className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="sm:col-span-2 lg:col-span-1">
            <label className="block text-xs font-bold text-[#3A2025] mb-2 uppercase tracking-wider">
              1. Upload Photo
            </label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-[#D8C19A] hover:border-[#B08A57] rounded-2xl p-6 text-center cursor-pointer bg-[#F8F3EC]/30 hover:bg-[#F8F3EC]/70 transition-all flex flex-col items-center justify-center min-h-[140px]"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileUpload}
                className="hidden"
              />
              {uploadingFile ? (
                <p className="text-xs font-bold text-[#6B2638] animate-pulse">
                  ⏳ Uploading to Cloudinary...
                </p>
              ) : newImage.imageUrl ? (
                <div className="relative w-20 h-20 rounded-xl overflow-hidden ring-1 ring-[#B08A57]">
                  <Image src={newImage.imageUrl} alt="preview" fill className="object-cover" />
                </div>
              ) : (
                <>
                  <UploadCloud className="w-8 h-8 text-[#B08A57] mb-2" />
                  <span className="text-xs font-bold text-[#6B2638]">Click to Choose Photo</span>
                  <span className="text-[10px] text-[#7E5C30] mt-0.5">JPEG, PNG, WebP up to 10MB</span>
                </>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#3A2025] mb-1">Title</label>
              <input
                type="text"
                value={newImage.title}
                onChange={(e) => setNewImage({ ...newImage, title: e.target.value })}
                placeholder="e.g. Royal Peacock Bridal Blouse"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8C19A] text-xs bg-white focus:outline-none focus:ring-1 focus:ring-[#B08A57]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#3A2025] mb-1">Category</label>
              <select
                value={newImage.category}
                onChange={(e) => setNewImage({ ...newImage, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8C19A] text-xs bg-white focus:outline-none focus:ring-1 focus:ring-[#B08A57]"
              >
                {GALLERY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#3A2025] mb-1">Starting Price (Reflects on Website)</label>
              <input
                type="text"
                value={newImage.price}
                onChange={(e) => setNewImage({ ...newImage, price: e.target.value })}
                placeholder="e.g. ₹4,500"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8C19A] text-xs bg-white font-bold text-[#0F7A6C] focus:outline-none focus:ring-1 focus:ring-[#B08A57]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#3A2025] mb-1">Description / Tags</label>
              <input
                type="text"
                value={newImage.description}
                onChange={(e) => setNewImage({ ...newImage, description: e.target.value })}
                placeholder="e.g. Antique zari, emerald stones on velvet"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8C19A] text-xs bg-white focus:outline-none focus:ring-1 focus:ring-[#B08A57]"
              />
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-between pt-2">
            {galleryMsg && (
              <p className="text-xs font-semibold text-[#6B2638]">{galleryMsg}</p>
            )}
            <button
              type="submit"
              disabled={addingImage || !newImage.imageUrl}
              className="ml-auto btn-atelier-primary disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-[#D8C19A]" />
              <span>{addingImage ? "Publishing..." : "Publish to Live Gallery"}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Gallery List & Edit Cards */}
      <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {items.map((item) => {
          const isPinned = Boolean(item.isPinned);

          return (
            <div
              key={item.id}
              className={`bg-[#FFFFFF] rounded-3xl overflow-hidden ring-1 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group ${
                isPinned ? "ring-2 ring-[#B08A57] bg-amber-50/10" : "ring-[#D8C19A]/60"
              }`}
            >
              <div className="relative aspect-square w-full bg-[#F8F3EC]">
                <Image
                  src={item.src}
                  alt={item.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 bg-[#3A2025]/80 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
                  {item.cat}
                </span>

                {/* Pin Button */}
                <button
                  type="button"
                  onClick={() => handleTogglePin(item)}
                  disabled={pinningId === item.id}
                  className={`absolute top-3 right-3 p-2 rounded-xl backdrop-blur-xs shadow-xs transition-all cursor-pointer disabled:opacity-60 ${
                    isPinned
                      ? "bg-[#B08A57] text-white ring-1 ring-white/50"
                      : "bg-[#3A2025]/70 text-white/80 hover:bg-[#3A2025] hover:text-white"
                  }`}
                  title={isPinned ? "Unpin from Top" : "Pin Masterpiece to Top of Showcase"}
                >
                  <Pin className={`w-3.5 h-3.5 ${isPinned ? "fill-white rotate-45" : ""}`} />
                </button>

                {item.price && (
                  <span className="absolute bottom-3 left-3 bg-[#0F7A6C] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                    {item.price}
                  </span>
                )}
                {isPinned && (
                  <span className="absolute bottom-3 right-3 bg-[#B08A57] text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1">
                    ⭐ Featured
                  </span>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between">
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

                <div className="mt-4 pt-3 border-t border-[#D8C19A]/30 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setEditingGalleryItem(item)}
                    className="flex-1 btn-atelier-subtle !py-1 text-xs"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => {
                      setDeleteError("");
                      setDeletingGalleryItem(item);
                    }}
                    className="p-1.5 rounded-xl text-red-600 hover:bg-red-50 text-xs font-semibold transition-colors cursor-pointer"
                    title="Delete photo"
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
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-3xl w-full max-w-lg p-6 sm:p-8 shadow-2xl ring-1 ring-[#D8C19A] space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#D8C19A]/30">
              <h3 className="font-serif-display text-lg font-bold text-[#3A2025]">
                Edit Masterpiece Details
              </h3>
              <button
                onClick={() => setEditingGalleryItem(null)}
                className="text-lg text-[#7E5C30] hover:text-[#3A2025]"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#3A2025] mb-1">Title</label>
                <input
                  type="text"
                  value={editingGalleryItem.title}
                  onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#D8C19A] bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-[#3A2025] mb-1">Category</label>
                <select
                  value={editingGalleryItem.cat}
                  onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, cat: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#D8C19A] bg-white"
                >
                  {GALLERY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#3A2025] mb-1">Price Tag (Reflects on Website)</label>
                <input
                  type="text"
                  value={editingGalleryItem.price || ""}
                  onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, price: e.target.value })}
                  placeholder="e.g. ₹4,500"
                  className="w-full px-3 py-2 rounded-xl border border-[#D8C19A] bg-white font-bold text-[#0F7A6C]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#3A2025] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editingGalleryItem.desc || ""}
                  onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, desc: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#D8C19A] bg-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#D8C19A]/30">
              <button
                type="button"
                onClick={() => setEditingGalleryItem(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#7E5C30]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingGalleryItem}
                onClick={handleSaveGalleryEdit}
                className="px-5 py-2 rounded-xl bg-[#6B2638] text-white text-xs font-semibold hover:bg-[#541D2B] transition-colors"
              >
                {savingGalleryItem ? "Saving..." : "Save & Update Website"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GALLERY DELETE SAFETY DIALOG */}
      {deletingGalleryItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div ref={deleteDialogRef} className="bg-white rounded-3xl p-6 max-w-sm w-full ring-1 ring-red-200 shadow-xl space-y-4">
            <h4 className="font-serif-display text-lg font-bold text-red-700">Delete Gallery Photo?</h4>
            <p className="text-xs text-[#3A2025]/80">
              Are you sure you want to remove <strong>&ldquo;{deletingGalleryItem.title}&rdquo;</strong>? This will remove it from the live website.
            </p>
            {deleteError && <p className="text-xs text-red-600 bg-red-50 p-2 rounded-lg">{deleteError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setDeletingGalleryItem(null)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[#7E5C30]"
              >
                Keep
              </button>
              <button
                onClick={() => handleDeleteImage(deletingGalleryItem)}
                disabled={deletingImage}
                className="px-4 py-1.5 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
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
