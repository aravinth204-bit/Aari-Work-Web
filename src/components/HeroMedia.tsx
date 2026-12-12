"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type NetworkInformation = {
  saveData?: boolean;
  effectiveType?: string;
};

/**
 * Poster-first hero media. The optimized image is the LCP element; the video
 * is fetched and played after the page settles, and is skipped entirely for
 * reduced-motion or data-saver visitors. It only runs while it is on screen.
 */
export default function HeroMedia() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;

    if (reduced || connection?.saveData) {
      return;
    }

    // The video has no source in the HTML, so nothing downloads until here,
    // after the reduced-motion and data-saver checks above.
    video.src = window.matchMedia("(max-width: 767px)").matches
      ? "/videos/hero_background_mobile-opt.mp4"
      : "/videos/hero_background-opt.mp4";

    let onScreen = false;

    const play = () => {
      if (!onScreen || document.visibilityState !== "visible") return;
      video.play().catch(() => {
        // Autoplay can be blocked on some low-power settings. Poster stays visible.
      });
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") play();
    };

    document.addEventListener("visibilitychange", onVisibility);

    // Fires once on observe, which starts the video. After that it saves battery:
    // pause once the hero is scrolled away, resume on return.
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) play();
      else video.pause();
    });
    observer.observe(video);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <>
      <Image
        src="/images/hero_aari_artisan.webp"
        alt="Artisan hand-stitching aari work on a wooden frame"
        fill
        priority
        fetchPriority="high"
        sizes="(max-width: 639px) 200px, (max-width: 767px) 340px, 520px"
        className="object-cover"
      />

      <video
        ref={videoRef}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        onPlaying={() => setIsPlaying(true)}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 motion-reduce:hidden ${
          isPlaying ? "opacity-100" : "opacity-0"
        }`}
      />

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#3A2025]/55 via-transparent to-transparent" />

      <p className="absolute inset-x-0 bottom-14 text-center text-xs tracking-[0.04em] sm:bottom-9 sm:tracking-[0.18em] text-[#F8F3EC]/90">
        Gold zari · Kundan · Bead
      </p>
    </>
  );
}
