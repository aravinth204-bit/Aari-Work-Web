"use client";

import { useEffect, useRef, useState } from "react";

type SmartVideoProps = {
  src: string;
  poster?: string;
  className?: string;
  controls?: boolean;
  muted?: boolean;
  /** Loop forever (default). Turn off to get onEnded once per play-through. */
  loop?: boolean;
  onEnded?: (video: HTMLVideoElement) => void;
  /** How much of the video must be on screen before it plays. */
  threshold?: number;
  /**
   * Shrinks the "on screen" area. "-49% 0px -49% 0px" means: play only while
   * the video crosses the middle of the screen, so stacked videos take turns.
   */
  rootMargin?: string;
};

/**
 * Plays a video only while it is in the viewport. This stops the four process
 * videos (and the about video) from all downloading and decoding at once.
 * Reduced-motion visitors see the poster instead of an autoplaying loop.
 */
export default function SmartVideo({
  src,
  poster,
  className = "",
  controls = false,
  muted = true,
  loop = true,
  onEnded,
  threshold = 0.25,
  rootMargin = "0px",
}: SmartVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [inView, setInView] = useState(false);
  const [hasBeenInView, setHasBeenInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setHasBeenInView(true);
      },
      { threshold, rootMargin },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (inView && !reduced) {
      el.play().catch(() => {
        // Autoplay can be blocked (for example low-power mode). The poster
        // stays visible and the visitor can still use the controls.
      });
    } else {
      el.pause();
    }
  }, [inView, src]);

  return (
    <video
      ref={ref}
      muted={muted}
      loop={loop}
      onEnded={onEnded ? (e) => onEnded(e.currentTarget) : undefined}
      playsInline
      preload="none"
      poster={hasBeenInView ? poster : undefined}
      controls={controls}
      className={className}
    >
      <source src={src} type="video/mp4" />
    </video>
  );
}
