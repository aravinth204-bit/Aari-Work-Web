"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Expand, MessageCircle } from "lucide-react";
import { useState, useEffect, useCallback, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { gallery as defaultGallery, galleryCategories, GalleryItem, site } from "@/lib/site";
import Reveal from "@/components/Reveal";
import { useMounted } from "@/lib/use-mounted";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { useBackToClose } from "@/lib/use-back-to-close";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { lockScroll, unlockScroll } from "@/lib/scroll-lock";
import TiltSpotlightCard from "@/components/TiltSpotlightCard";

/**
 * Admin types the starting price freely ("100000", "₹ 4,500", "On request").
 * Plain numbers become "From ₹1,00,000"; anything else is shown as typed.
 */
function formatPrice(raw?: string): string {
  const text = (raw || "").trim();
  if (!text) return "";
  const digits = text.replace(/₹|rs\.?|inr|,|\s/gi, "");
  if (/^\d+$/.test(digits)) return `From ₹${Number(digits).toLocaleString("en-IN")}`;
  return text;
}

export default function Gallery() {
  const [items, setItems] = useState<GalleryItem[]>(defaultGallery);
  const [activeCategory, setActiveCategory] = useState("All");
  const [visibleCount, setVisibleCount] = useState(6);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [zoomScale, setZoomScale] = useState(1);
  const mounted = useMounted();
  const dialogRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);
  const reducedMotion = usePrefersReducedMotion();

  // Fetch dynamic gallery items from database / API
  useEffect(() => {
    async function fetchGallery() {
      try {
        const res = await fetch("/api/gallery");
        if (res.ok) {
          const data = await res.json();
          if (data.items && data.items.length > 0) {
            setItems(data.items);
          }
        }
      } catch {
        // Fall back gracefully to static items
      }
    }
    fetchGallery();
  }, []);

  const usedCategories = new Set(items.map((g) => g.cat));
  const categories = [
    "All",
    ...galleryCategories.filter((c) => usedCategories.has(c)),
    // Anything not in the shared list (should not happen) still gets a pill.
    ...Array.from(usedCategories).filter((c) => !(galleryCategories as readonly string[]).includes(c)),
  ];

  const filteredItems =
    activeCategory === "All" ? items : items.filter((g) => g.cat === activeCategory);

  const displayedItems = filteredItems.slice(0, visibleCount);
  const hasMore = visibleCount < filteredItems.length;

  const handleLoadMore = () => {
    setVisibleCount((prev) => prev + 6);
  };

  const closeLightbox = useCallback(() => {
    setSelectedIndex(null);
    setZoomScale(1);
  }, []);

  const openLightbox = (index: number) => {
    openedAt.current = index;
    setSelectedIndex(index);
    setZoomScale(1);
  };

  useFocusTrap(dialogRef, selectedIndex !== null, closeLightbox);

  // Lock page scroll (including the Lenis smooth scroller) while the lightbox is open
  const lightboxOpen = selectedIndex !== null;
  useBackToClose(lightboxOpen, closeLightbox);
  useEffect(() => {
    if (!lightboxOpen) return;
    lockScroll();
    return unlockScroll;
  }, [lightboxOpen]);

  // The lightbox photos sit side by side in a scroll-snap track, so swiping is the
  // phone's own scrolling. Start on the photo that was tapped.
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (lightboxOpen && track) track.scrollLeft = openedAt.current * track.clientWidth;
  }, [lightboxOpen]);

  // The scroll position decides which photo is current (swipe, buttons and keys alike).
  const syncToScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    if (index === selectedIndex) return;
    setSelectedIndex(index);
    setZoomScale(1);
  };

  const photoCount = filteredItems.length;
  const step = useCallback(
    (direction: 1 | -1) => {
      const track = trackRef.current;
      if (!track) return;
      const from = Math.round(track.scrollLeft / track.clientWidth);
      const to = (from + direction + photoCount) % photoCount;
      // Going round from the last photo to the first jumps instead of flying past them all.
      const smooth = !reducedMotion && Math.abs(to - from) === 1;
      track.scrollTo({ left: to * track.clientWidth, behavior: smooth ? "smooth" : "instant" });
    },
    [photoCount, reducedMotion],
  );

  // Arrow keys in the lightbox (Escape is handled by useFocusTrap)
  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      step(e.key === "ArrowRight" ? 1 : -1);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxOpen, step]);

  const activeItem = selectedIndex !== null ? filteredItems[selectedIndex] : null;

  return (
    <div>
      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-5 sm:mb-10">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            aria-pressed={activeCategory === cat}
            onClick={() => {
              setActiveCategory(cat);
              setVisibleCount(6);
            }}
            className={`min-h-11 px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2638] focus-visible:ring-offset-2 ${
              activeCategory === cat
                ? "filter-pill-active text-white border border-[#D8C19A]/60 scale-105"
                : "bg-[#FFFFFF] text-[#6B2638] border border-[#D8C19A] hover:border-[#B08A57] hover:bg-[#F1E7DC] hover:scale-102"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Phones lose the per-card "view" line, so say it once here */}
      <p className="sm:hidden mb-4 flex items-center justify-center gap-1.5 text-sm text-[#7E5C30]">
        <Expand aria-hidden="true" className="h-4 w-4 shrink-0" />
        Tap a design to see it up close &amp; get a quote
      </p>

      {/* Grid Layout: 3 Columns Desktop */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-7">
        {displayedItems.map((g, index) => (
          <Reveal key={`${activeCategory}-${g.id || g.src}-${index}`} delay={(index % 6) * 220}>
            <TiltSpotlightCard
              onClick={() => openLightbox(index)}
              ariaLabel={`Open ${g.title} in the gallery`}
              className="gallery-card group block w-full rounded-3xl aspect-[3/4] bg-[#FFFFFF] text-left shadow-sm ring-1 ring-[#D8C19A]/60 hover:ring-2 hover:ring-[#B08A57] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2638] focus-visible:ring-offset-2"
            >
              <Image
                src={g.src}
                alt={g.title}
                fill
                sizes="(max-width: 768px) 50vw, 33vw"
                className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-108 motion-reduce:group-hover:scale-100 will-change-transform"
                style={{ transform: "translate3d(0, 0, 0)" }}
              />
              <div className="card-shine" />

              <div className="absolute inset-0 bg-gradient-to-t from-[#3A2025]/90 via-[#3A2025]/30 to-transparent transition-opacity duration-500 opacity-70 group-hover:opacity-85" />
              <div className="absolute inset-0 bg-[#6B2638]/15 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

              {/* Category: the only thing on top, one line, never under another chip */}
              <span className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 max-w-[calc(100%-3.5rem)] sm:max-w-[calc(100%-1.5rem)] truncate rounded-full bg-[#3A2025]/85 backdrop-blur-md px-2.5 sm:px-3 py-1 text-xs font-medium text-[#D8C19A] ring-1 ring-[#D8C19A]/30 group-hover:ring-[#B08A57]/80 group-hover:bg-[#6B2638]/90 group-hover:text-white transition-all duration-300">
                {g.cat}
              </span>

              {/* "Opens larger" cue for phones (desktop shows the text link below) */}
              <span aria-hidden="true" className="sm:hidden absolute top-2.5 right-2.5 grid h-8 w-8 place-items-center rounded-full bg-[#3A2025]/75 backdrop-blur-md text-[#F1E7DC] ring-1 ring-[#D8C19A]/40">
                <Expand className="h-4 w-4" />
              </span>

              {/* Title + price. Phones: just these two; description and the
                  "view" hint appear from sm up, where there is room. */}
              <div className="absolute inset-x-0 bottom-0 p-3 sm:p-5 text-left text-white z-10 transition-transform duration-300 group-hover:-translate-y-1">
                <h3 className="font-serif-display text-[15px] sm:text-base md:text-lg text-white leading-snug line-clamp-2 drop-shadow-sm group-hover:text-[#F1E7DC] transition-colors">
                  {g.title}
                </h3>
                {g.price && (
                  <p className="mt-1.5 inline-block rounded-full bg-[#0F7A6C] px-2.5 py-0.5 text-xs sm:text-sm font-bold text-white shadow-sm">
                    {formatPrice(g.price)}
                  </p>
                )}
                {g.desc && (
                  <p className="hidden sm:block mt-1.5 text-xs text-white/80 line-clamp-2 font-light drop-shadow-xs">
                    {g.desc}
                  </p>
                )}
                <span className="hidden sm:inline-flex mt-2.5 items-center gap-1.5 text-xs text-[#D8C19A] font-medium group-hover:text-white transition-colors duration-300">
                  <span>View craftsmanship & quote</span>
                  <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span>
                </span>
              </div>
            </TiltSpotlightCard>
          </Reveal>
        ))}
      </div>

      {/* Load More Button */}
      {hasMore && (
        <div className="mt-12 text-center">
          <button
            type="button"
            onClick={handleLoadMore}
            className="cta-shimmer group relative inline-flex items-center gap-2 rounded-full bg-[#6B2638] px-8 py-3.5 text-sm font-semibold text-white shadow-md hover:bg-[#541D2B] hover:shadow-lg active:scale-95 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2638] focus-visible:ring-offset-2"
          >
            <span>Explore more designs</span>
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs text-white">
              +{filteredItems.length - visibleCount} More
            </span>
          </button>
        </div>
      )}

      {/* Fullscreen High-Res Lightbox Modal with Zoom & Controls */}
      {mounted && selectedIndex !== null && activeItem && createPortal(
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`Detailed view of ${activeItem.title}`}
          tabIndex={-1}
          data-lenis-prevent
          className="fixed inset-0 z-[9999] bg-[#221013]/95 backdrop-blur-xl flex flex-col justify-between p-4 sm:p-8 animate-fade-in focus:outline-none"
        >
          {/* Top Bar with Title & Close Action */}
          <div className="flex items-center justify-between text-white z-20">
            <div aria-live="polite">
              <span className="text-xs uppercase tracking-widest text-[#D8C19A] font-medium">
                {activeItem.cat} • {selectedIndex + 1} of {photoCount}
              </span>
              <h2 className="font-serif-display text-lg sm:text-2xl font-semibold mt-0.5">
                {activeItem.title}
              </h2>
              {activeItem.price && (
                <p className="sm:hidden mt-1 inline-block rounded-full bg-[#0F7A6C] px-2.5 py-0.5 text-xs font-bold text-white">
                  {formatPrice(activeItem.price)}
                </p>
              )}
            </div>
            <div className="flex items-center gap-3">
              {activeItem.price && (
                <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-[#0F7A6C] text-xs font-bold text-white shadow-xs">
                  {formatPrice(activeItem.price)}
                </span>
              )}
              <button
                type="button"
                onClick={closeLightbox}
                className="grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/25 text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8C19A]"
                aria-label="Close lightbox"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Photos: swipe, arrow buttons or arrow keys; tap to zoom */}
          <div className="relative flex-1 min-h-0 my-4">
            <div
              ref={trackRef}
              onScroll={syncToScroll}
              tabIndex={-1}
              className="flex h-full overflow-x-auto overflow-y-hidden snap-x snap-mandatory overscroll-x-contain lux-scroll-x focus:outline-none"
            >
              {filteredItems.map((g, i) => (
                <div
                  key={`${g.id || g.src}-${i}`}
                  aria-hidden={i !== selectedIndex}
                  className="relative flex h-full w-full shrink-0 snap-center snap-always items-center justify-center overflow-hidden"
                >
                  <div
                    className={`relative h-full max-h-[75vh] w-full max-w-4xl transition-transform duration-300 ease-out ${
                      zoomScale === 1 ? "cursor-zoom-in" : "cursor-zoom-out"
                    }`}
                    onClick={() => setZoomScale((prev) => (prev === 1 ? 1.7 : 1))}
                    style={{ transform: i === selectedIndex ? `scale(${zoomScale})` : undefined }}
                  >
                    <Image
                      src={g.src}
                      alt={g.title}
                      fill
                      sizes="(max-width: 896px) 100vw, 896px"
                      // Neighbours load early so a swipe never lands on an empty slide.
                      loading={Math.abs(i - selectedIndex) <= 1 ? "eager" : "lazy"}
                      className="object-contain drop-shadow-2xl select-none"
                    />
                  </div>
                </div>
              ))}
            </div>
            {photoCount > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous photo"
                  className="absolute left-0 top-1/2 -translate-y-1/2 grid h-11 w-11 place-items-center rounded-full bg-[#221013]/70 text-white ring-1 ring-white/50 transition-colors hover:bg-[#221013] touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8C19A]"
                >
                  <ChevronLeft aria-hidden="true" className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next photo"
                  className="absolute right-0 top-1/2 -translate-y-1/2 grid h-11 w-11 place-items-center rounded-full bg-[#221013]/70 text-white ring-1 ring-white/50 transition-colors hover:bg-[#221013] touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8C19A]"
                >
                  <ChevronRight aria-hidden="true" className="h-6 w-6" />
                </button>
              </>
            )}
          </div>

          {/* Bottom Bar: Caption & Quick Inquiry Call-to-Action */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-white z-20 max-w-4xl mx-auto w-full pt-2 border-t border-white/15">
            <p className="text-xs sm:text-sm text-white/80 max-w-xl text-center sm:text-left font-light leading-relaxed">
              {activeItem.desc || "Handcrafted with premium zari, beads & kundan stones tailored in our atelier."}
            </p>
            <div className="flex items-center gap-2">
              <a
                href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(
                  `Hi ${site.owner}! I saw "${activeItem.title}" (${activeItem.cat}) on your website. I want a similar bridal blouse. Can you share quotation details?`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0F7A6C] text-white text-xs font-semibold hover:bg-[#0B665C] transition-all shadow-md active:scale-95"
              >
                <MessageCircle aria-hidden="true" className="h-4 w-4" />
                <span>WhatsApp Inquiry</span>
              </a>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
