"use client";

/**
 * Locks page scrolling while a modal, menu or the preloader is open.
 *
 * `overflow: hidden` on <body> is not enough on its own: the Lenis smooth
 * scroller (SmoothScrollProvider) drives the page from wheel events and keeps
 * scrolling the content behind an overlay. So this also stops and restarts
 * Lenis. Locks are counted, so nested overlays release correctly.
 */

type LenisLike = {
  stop: () => void;
  start: () => void;
  scrollTo: (target: number, options?: { immediate?: boolean; force?: boolean }) => void;
};

let lockCount = 0;

function lenis(): LenisLike | undefined {
  return (window as unknown as { __lenis?: LenisLike }).__lenis;
}

export function lockScroll(): void {
  lockCount += 1;
  if (lockCount === 1) {
    document.body.style.overflow = "hidden";
    lenis()?.stop();
  }
}

export function unlockScroll(): void {
  if (lockCount === 0) return;
  lockCount -= 1;
  if (lockCount === 0) {
    document.body.style.overflow = "";
    const l = lenis();
    if (l) {
      // While stopped, Lenis does not track the page position, so resync it
      // to where the page really is before resuming (avoids a jump).
      l.start();
      l.scrollTo(window.scrollY, { immediate: true, force: true });
    }
  }
}
