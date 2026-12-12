"use client";

import { useEffect, useRef, useState } from "react";
import ServiceIcon from "@/components/ServiceIcon";
import { services } from "@/lib/site";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

// Initial scattered positions & rotations for Desktop. The top row keeps y near 0
// so the tilted cards never cover the section heading.
const SCATTER_PRESETS = [
  { x: -55, y: 0, rot: -14, scale: 0.92 },   // Card 1 (Top-Left scatter)
  { x: 10, y: -10, rot: 11, scale: 0.94 },   // Card 2 (Top-Center scatter)
  { x: 60, y: 0, rot: -9, scale: 0.91 },     // Card 3 (Top-Right scatter)
  { x: -65, y: 50, rot: 13, scale: 0.93 },   // Card 4 (Bottom-Left scatter)
  { x: -5, y: 70, rot: -12, scale: 0.95 },   // Card 5 (Bottom-Center scatter)
  { x: 58, y: 55, rot: 15, scale: 0.9 },     // Card 6 (Bottom-Right scatter)
];

export default function ScatteredServices() {
  const desktopSectionRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const handleScroll = () => {
      // Only the desktop layout reacts to scroll.
      if (window.innerWidth < 640) return;
      const targetEl = desktopSectionRef.current;
      if (!targetEl) return;

      const rect = targetEl.getBoundingClientRect();
      const windowHeight = window.innerHeight;

      const totalScrollable = rect.height - windowHeight;
      if (totalScrollable <= 0) return;

      const currentScroll = -rect.top;
      // Clamp progress between 0 and 1
      const progress = Math.max(0, Math.min(1, currentScroll / totalScrollable));
      setScrollProgress(progress);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    // Also attach to Lenis if available
    const w = window as any;
    if (w.__lenis) {
      w.__lenis.on("scroll", handleScroll);
    }
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (w.__lenis) {
        w.__lenis.off("scroll", handleScroll);
      }
    };
  }, []);

  // Desktop arrange progress
  const arrangeProgress = Math.min(1, scrollProgress / 0.85);
  const easeProgress = Math.pow(arrangeProgress, 1.8);


  return (
    <>
      {/* Phones: a plain list. Every service is readable at a glance with
          normal scrolling (the old sticky "stack" took ~3 screens and hid
          cards behind one another). */}
      <div className="sm:hidden px-4 py-14">
        <p className="text-xs font-semibold tracking-[0.16em] text-[#7E5C30]">What we make</p>
        <h2 className="mt-1 font-serif-display text-2xl text-[#3A2025]">Aari work, by the piece</h2>
        <ul className="mt-6 grid gap-3.5">
          {services.map((s, i) => (
            <li key={s.title}>
              <CardContent s={s} index={i} />
            </li>
          ))}
        </ul>
      </div>

      {/* ========================================================================= */}
      {/* 2. DESKTOP VIEW (Scattered Assemble): >= sm                               */}
      {/* ========================================================================= */}
      <div
        ref={desktopSectionRef}
        className="hidden sm:block relative w-full"
        style={{
          height: prefersReducedMotion ? "auto" : "220vh",
        }}
      >
        <div
          className={`${
            prefersReducedMotion
              ? "relative py-16"
              : "sticky top-0 min-h-screen flex flex-col justify-center py-12 md:py-16"
          } overflow-hidden`}
        >
          <div className="mx-auto max-w-6xl px-4 w-full">
            {/* Header */}
            <div className="mb-10 md:mb-14 text-left flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div>
                <p className="text-xs font-medium tracking-[0.16em] text-[#7E5C30]">
                  What we make
                </p>
                <h2 className="mt-2 font-serif-display text-3xl md:text-4xl text-[#3A2025]">
                  Aari work, by the piece
                </h2>
              </div>

              {!prefersReducedMotion && (
                <div className="inline-flex items-center gap-2 self-start sm:self-end px-3.5 py-1.5 rounded-full bg-[#FFFFFF]/80 backdrop-blur-md ring-1 ring-[#D8C19A]/50 text-xs text-[#6B2638] shadow-xs">
                  <span
                    className="w-2 h-2 rounded-full transition-colors duration-300"
                    style={{
                      backgroundColor: arrangeProgress >= 0.95 ? "#0F7A6C" : "#B08A57",
                    }}
                  />
                  <span className="font-medium">
                    {arrangeProgress >= 0.95
                      ? "Perfectly stitched & arranged"
                      : "Scroll to arrange the crafts"}
                  </span>
                  <span className="text-[#7A5418] font-bold">
                    {Math.round(arrangeProgress * 100)}%
                  </span>
                </div>
              )}
            </div>

            {/* Desktop Cards Grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {services.map((s, i) => {
                const preset = SCATTER_PRESETS[i % SCATTER_PRESETS.length];

                const currentX = (1 - easeProgress) * preset.x;
                const currentY = (1 - easeProgress) * preset.y;
                const currentRot = (1 - easeProgress) * preset.rot;
                const currentScale = preset.scale + easeProgress * (1 - preset.scale);
                const shadowElevation = (1 - easeProgress) * 20;

                return (
                  <div
                    key={s.title}
                    className="will-change-transform"
                    style={{
                      transform: prefersReducedMotion
                        ? undefined
                        : `translate3d(${currentX}px, ${currentY}px, 0) rotate(${currentRot}deg) scale(${currentScale})`,
                      transition: prefersReducedMotion
                        ? undefined
                        : "transform 120ms cubic-bezier(0.16,1,0.3,1)",
                      zIndex: Math.round((1 - arrangeProgress) * (10 + i)),
                    }}
                  >
                    <a
                      href="#enquiry"
                      className="group h-full rounded-3xl bg-[#FFFFFF] p-6 ring-1 ring-[#D8C19A]/60 hover:ring-[#B08A57]/60 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2638] focus-visible:ring-offset-2"
                      style={{
                        boxShadow: prefersReducedMotion
                          ? undefined
                          : `0 ${10 + shadowElevation}px ${25 + shadowElevation}px -10px rgba(58, 32, 37, ${
                              0.08 + (1 - easeProgress) * 0.12
                            })`,
                      }}
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <div className="overflow-hidden rounded-2xl inline-block transition-transform duration-300 group-hover:scale-105">
                            <ServiceIcon title={s.title} className="h-9 w-9 text-[#6B2638]" />
                          </div>
                          <span aria-hidden="true" className="text-xs font-mono text-[#7A5418] font-semibold bg-[#F8F3EC] px-2.5 py-0.5 rounded-full ring-1 ring-[#D8C19A]/40">
                            0{i + 1}
                          </span>
                        </div>
                        <h3 className="mt-4 font-serif-display text-xl text-[#3A2025]">{s.title}</h3>
                        <p className="mt-2 text-sm text-[#3A2025]/75 leading-relaxed">{s.desc}</p>
                      </div>

                      <div className="mt-5 flex items-center justify-between pt-4 border-t border-[#D8C19A]/20">
                        {hasPrice(s.price) && (
                          <p className="text-sm font-medium text-[#7E5C30]">{s.price}</p>
                        )}
                        <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[#6B2638] transition-transform duration-300 group-hover:translate-x-1">
                          <span>Get a quote</span>
                          <span aria-hidden="true">→</span>
                        </span>
                      </div>
                    </a>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/** "Custom quote" says nothing the "Get a quote" button does not, so only real prices are shown. */
function hasPrice(price: string | undefined): boolean {
  return Boolean(price) && price !== "Custom quote";
}

// Phone card: icon + title row, short description, price and quote button.
function CardContent({ s, index }: { s: (typeof services)[number]; index: number }) {
  return (
    <a
      href="#enquiry"
      className="group flex flex-col rounded-3xl bg-[#FFFFFF] p-5 ring-1 ring-[#D8C19A]/70 shadow-[0_12px_28px_-16px_rgba(58,32,37,0.3)] active:scale-[0.99] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2638] focus-visible:ring-offset-2"
    >
      <div className="flex items-center gap-3.5">
        <div className="shrink-0 rounded-2xl bg-[#F8F3EC] p-2.5 ring-1 ring-[#D8C19A]/40">
          <ServiceIcon title={s.title} className="h-7 w-7 text-[#6B2638]" />
        </div>
        <h3 className="min-w-0 flex-1 font-serif-display text-lg leading-snug text-[#3A2025]">{s.title}</h3>
        <span aria-hidden="true" className="shrink-0 text-xs font-mono font-semibold text-[#7A5418]">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>
      <p className="mt-3 text-sm text-[#3A2025]/85 leading-relaxed">{s.desc}</p>
      <div className="mt-4 flex items-center justify-between gap-3 pt-3.5 border-t border-[#D8C19A]/40">
        {hasPrice(s.price) && (
          <div>
            <span className="block text-xs font-semibold text-[#7E5C30]">Starting price</span>
            <p className="text-base font-bold text-[#7E5C30]">{s.price}</p>
          </div>
        )}
        <span className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#6B2638] px-5 text-sm font-bold text-[#FFFFFF] shadow-sm">
          <span>Get a quote</span>
          <span aria-hidden="true">→</span>
        </span>
      </div>
    </a>
  );
}
