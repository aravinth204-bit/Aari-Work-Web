"use client";

import { useEffect, useRef } from "react";

const OVERLAY_KEY = "__overlay";
// history.back() calls we made ourselves; their popstate must not close
// whatever overlay is open at that moment (React StrictMode runs effects twice).
let ownBacks = 0;

// Registered once, before any overlay listener, so our own history.back()
// is swallowed even when no overlay is listening any more.
if (typeof window !== "undefined") {
  window.addEventListener("popstate", (event) => {
    if (ownBacks > 0) {
      ownBacks -= 1;
      event.stopImmediatePropagation();
    }
  });
}

/**
 * Lets the phone's Back button (or swipe-back) close an overlay such as the
 * menu or a photo lightbox, instead of leaving the site. Opening adds one
 * history entry; closing any other way removes it again.
 */
export function useBackToClose(open: boolean, close: () => void) {
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });

  useEffect(() => {
    if (!open) return;
    window.history.pushState({ ...window.history.state, [OVERLAY_KEY]: true }, "");
    let closedByBack = false;

    const onPop = () => {
      closedByBack = true;
      closeRef.current();
    };
    window.addEventListener("popstate", onPop);

    return () => {
      window.removeEventListener("popstate", onPop);
      // Closed with X / Escape / a link: drop our entry, unless a link already
      // navigated (then the current entry is no longer ours; leave history alone).
      if (!closedByBack && window.history.state?.[OVERLAY_KEY]) {
        ownBacks += 1;
        window.history.back();
      }
    };
  }, [open]);
}
