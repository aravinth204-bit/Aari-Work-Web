"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useMounted } from "@/lib/use-mounted";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { lockScroll, unlockScroll } from "@/lib/scroll-lock";

// The intro plays once per browser tab session, not on every visit or reload.
const SEEN_KEY = "aari_intro_seen";
let introSeen: boolean | null = null;

function readIntroSeen(): boolean {
  if (introSeen === null) {
    try {
      introSeen = sessionStorage.getItem(SEEN_KEY) === "1";
    } catch {
      introSeen = false;
    }
  }
  return introSeen;
}

const noSubscribe = () => () => {};

const ATELIER_WORDS = [
  "Handcrafted Silk",
  "Pure Zari Artistry",
  "Intricate Needlework",
  "Bridal Couture",
];

export default function LuxuryPreloader() {
  const pathname = usePathname();
  const mounted = useMounted();
  const prefersReduced = usePrefersReducedMotion();
  const alreadySeen = useSyncExternalStore(noSubscribe, readIntroSeen, () => false);
  const [count, setCount] = useState(0);
  const [wordIndex, setWordIndex] = useState(0);
  const [isDone, setIsDone] = useState(false);
  const [isHidden, setIsHidden] = useState(false);

  // If user is accessing the admin portal, bypass preloader completely
  const isAdmin = pathname?.startsWith("/admin");

  // Admin portal and reduced-motion visitors skip the intro entirely.
  const skipIntro = Boolean(isAdmin) || prefersReduced || alreadySeen;

  useEffect(() => {
    if (skipIntro) {
      document.documentElement.classList.add("hero-go");
      return;
    }

    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Private mode etc.: the intro just plays again next time.
    }

    // Lock page scroll (including Lenis) while the intro is playing
    lockScroll();
    let locked = true;
    const release = () => {
      if (locked) {
        locked = false;
        unlockScroll();
      }
    };
    const timers: ReturnType<typeof setTimeout>[] = [];

    // Cycle atelier philosophy words
    const wordInterval = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % ATELIER_WORDS.length);
    }, 400);

    // Count up from 0 to 100; kept short so customers reach the content fast
    const duration = 1400;
    let rafId = 0;
    const startTime = performance.now();

    const updateCounter = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(1, elapsed / duration);

      // Ease out cubic for a rich, royal deceleration towards 100
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      const currentCount = Math.round(easedProgress * 100);

      setCount(currentCount);

      if (progress < 1) {
        rafId = requestAnimationFrame(updateCounter);
      } else {
        clearInterval(wordInterval);
        // Short hold at 100%, then the curtain raises
        timers.push(
          setTimeout(() => {
            setIsDone(true);
            document.documentElement.classList.add("hero-go");
            release();

            // Remove entirely from DOM after curtain slide
            timers.push(
              setTimeout(() => {
                introSeen = true;
                setIsHidden(true);
              }, 750),
            );
          }, 200),
        );
      }
    };

    rafId = requestAnimationFrame(updateCounter);

    return () => {
      clearInterval(wordInterval);
      cancelAnimationFrame(rafId);
      timers.forEach(clearTimeout);
      release();
    };
  }, [skipIntro]);

  if (!mounted || isHidden || skipIntro) return null;

  return (
    <div
      role="status"
      aria-label="Loading atelier craftsmanship"
      className={`fixed inset-0 z-[10000] flex flex-col justify-between p-6 sm:p-12 bg-[#2A151A] text-white transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isDone ? "-translate-y-full opacity-95 pointer-events-none" : "translate-y-0 opacity-100"
      }`}
    >
      {/* Subtle Atelier Monogram Background Watermark */}
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none select-none">
        <span className="font-serif-display text-[25vw] text-[#D8C19A] tracking-widest font-bold">
          AARI
        </span>
      </div>

      {/* Top Header: Atelier Brand Eyebrow */}
      <div className="relative z-10 flex items-center justify-between text-xs tracking-[0.25em] uppercase text-[#D8C19A]/80 font-medium">
        <span>Tales by Threads</span>
        <span className="hidden sm:inline">Mithanya Atelier · Gobichettipalayam</span>
      </div>

      {/* Center: Rotating Craftsmanship Philosophy Words */}
      <div className="relative z-10 text-center my-auto">
        <p className="text-[11px] tracking-[0.2em] uppercase text-[#D8C19A]/60 mb-3">
          Preparing Couture Experience
        </p>
        <div className="h-14 sm:h-20 overflow-hidden flex items-center justify-center">
          <h2
            key={wordIndex}
            className="font-serif-display text-2xl sm:text-4xl md:text-5xl italic text-white tracking-wide transition-all duration-500 transform animate-fadeIn drop-shadow-md"
          >
            &ldquo;{ATELIER_WORDS[wordIndex]}&rdquo;
          </h2>
        </div>
      </div>

      {/* Bottom Footer: Golden Thread Hairline Progress Bar & 000-100 Counter */}
      <div className="relative z-10">
        <div className="flex items-end justify-between mb-3 font-mono">
          <span className="text-[11px] text-[#D8C19A]/70 uppercase tracking-widest">
            {count < 100 ? "Weaving in progress..." : "Masterpiece Ready"}
          </span>
          <span className="font-serif-display text-3xl sm:text-5xl text-[#D8C19A] font-light tracking-tight">
            {String(count).padStart(3, "0")}
            <span className="text-sm sm:text-lg text-white/50 ml-1 font-sans">%</span>
          </span>
        </div>

        {/* Hairline Gold Glow Progress Track */}
        <div className="relative w-full h-[2px] bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#B08A57] via-[#D8C19A] to-[#F1E7DC] transition-all duration-150 ease-out shadow-[0_0_12px_rgba(216,193,154,0.8)]"
            style={{ width: `${count}%` }}
          />
        </div>
      </div>
    </div>
  );
}

