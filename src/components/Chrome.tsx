"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { site, faqs } from "@/lib/site";
import { useI18n } from "@/lib/i18n";
import { lockScroll, unlockScroll } from "@/lib/scroll-lock";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { useBackToClose } from "@/lib/use-back-to-close";

const SECTION_IDS = ["gallery", "about", "services", "process", "enquiry", "faq", "contact"];

export function Header() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const [activeSection, setActiveSection] = useState("#home");
  const { t } = useI18n();

  const links = [
    [t("nav.home"), "#home"],
    [t("nav.gallery"), "#gallery"],
    [t("nav.about"), "#about"],
    [t("nav.services"), "#services"],
    [t("nav.process"), "#process"],
    [t("nav.contact"), "#contact"],
  ];

  useEffect(() => {
    const onScroll = () => {
      setSolid(window.scrollY > 30);

      // Active section = the last section (in page order) whose top has passed
      // just under the header. <main id="home"> wraps these sections, so it is
      // only the fallback, not a candidate.
      let current = "#home";
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 140) current = `#${id}`;
      }
      // At the very bottom the footer may never reach the line: count it anyway.
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      setActiveSection(atBottom ? "#contact" : current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // While the mobile menu is open: stop the page scrolling behind it, keep
  // keyboard focus in the header (menu + close button), close on Escape or
  // the phone's Back button, and return focus to the menu button after.
  const headerRef = useRef<HTMLElement>(null);
  const closeMenu = useCallback(() => setOpen(false), []);
  useFocusTrap(headerRef, open, closeMenu);
  useBackToClose(open, closeMenu);
  useEffect(() => {
    if (!open) return;
    lockScroll();
    return unlockScroll;
  }, [open]);

  return (
    <header
      ref={headerRef}
      className={`fixed top-0 inset-x-0 transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:!transition-none ${
        open
          ? // Above the mobile bottom bar; no backdrop-filter, which would trap the fixed menu inside the header box.
            "z-[70] bg-[#F8F3EC] border-b border-[#D8C19A]/30"
          : solid
            ? "z-40 bg-[#F8F3EC]/92 backdrop-blur-md shadow-sm border-b border-[#D8C19A]/30"
            : "z-40 bg-transparent border-b border-transparent"
      }`}
    >
      <div className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between">
        <a href="#home" className="flex min-h-11 items-center gap-2.5 group">
          <Image
            src="/images/Logo-256.png"
            alt={site.name}
            width={36}
            height={36}
            className="h-9 w-9 object-contain rounded-full bg-white/20 p-0.5 shadow-sm transition-transform duration-300 group-hover:scale-105"
          />
          <span className="font-serif-display text-lg text-[#3A2025] group-hover:text-[#6B2638] transition-colors">
            {site.name}
          </span>
        </a>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1.5 text-sm font-medium">
          {links.map(([l, h]) => {
            const isActive = activeSection === h;
            return (
              <a
                key={h}
                href={h}
                onClick={() => setActiveSection(h)}
                className={`relative px-3.5 py-1.5 rounded-full transition-all duration-200 ${
                  isActive
                    ? "text-[#6B2638] font-semibold bg-[#6B2638]/10 shadow-xs"
                    : "text-[#3A2025]/80 hover:text-[#6B2638] hover:bg-[#B08A57]/15"
                }`}
              >
                {l}
                {isActive && (
                  <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full bg-[#6B2638]" />
                )}
              </a>
            );
          })}


          <a
            href="#enquiry"
            onClick={() => setActiveSection("#enquiry")}
            className={`ml-2 cta-shimmer rounded-full px-5 py-2 text-white font-medium transition-all duration-200 shadow-sm ${
              activeSection === "#enquiry"
                ? "bg-[#541D2B] ring-2 ring-[#B08A57]"
                : "bg-[#6B2638] hover:bg-[#541D2B] hover:shadow-md hover:scale-[1.02]"
            }`}
          >
            <span>{t("nav.enquiry")}</span>
          </a>
        </nav>

        {/* Mobile hamburger */}
        <div className="flex items-center gap-2 md:hidden">

          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="relative z-[60] flex h-11 w-11 items-center justify-center rounded-full bg-white/40 ring-1 ring-[#D8C19A]/40 text-[#3A2025] active:scale-95"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            {open ? (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Full-Screen Overlay Menu */}
      {open && (
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col items-center justify-center bg-[#F8F3EC] px-6 pb-16 pt-20 overflow-y-auto md:hidden"
        >
          {/* Subtle Embroidery Background Accent */}
          <div className="absolute inset-0 pointer-events-none opacity-[0.08] overflow-hidden flex items-center justify-center">
            <svg className="w-96 h-96 text-[#B08A57]" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1">
              <circle cx="50" cy="50" r="35" strokeDasharray="3 3" />
              <path d="M 50 15 C 45 35, 35 45, 15 50 C 35 55, 45 65, 50 85 C 55 65, 65 55, 85 50 C 65 45, 55 35, 50 15 Z" />
            </svg>
          </div>

          <nav className="relative z-10 flex w-full max-w-xs flex-col items-center space-y-2.5 text-center">
            <p className="text-xs font-medium tracking-widest text-[#B08A57] uppercase mb-1">
              {site.name} Menu
            </p>

            {links.map(([l, h]) => {
              const isActive = activeSection === h;
              return (
                <a
                  key={h}
                  href={h}
                  data-autofocus={h === links[0][1] ? "" : undefined}
                  onClick={() => {
                    setActiveSection(h);
                    setOpen(false);
                  }}
                  className={`w-full py-3 px-6 rounded-2xl text-base font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
                    isActive
                      ? "bg-[#6B2638] text-white shadow-md font-semibold scale-102"
                      : "text-[#3A2025] hover:bg-[#B08A57]/20 active:scale-98"
                  }`}
                >
                  {isActive && <span className="text-xs text-[#D8C19A]">✦</span>}
                  <span>{l}</span>
                  {isActive && <span className="text-xs text-[#D8C19A]">✦</span>}
                </a>
              );
            })}

            <div className="w-20 h-px bg-[#D8C19A]/40 my-3" />

            <a
              href="#enquiry"
              onClick={() => {
                setActiveSection("#enquiry");
                setOpen(false);
              }}
              className="cta-shimmer w-full py-3.5 rounded-full bg-[#6B2638] text-white text-base font-semibold shadow-lg hover:bg-[#541D2B] active:scale-95 transition-all"
            >
              <span>{t("nav.enquiry")}</span>
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}

export function Faqs() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="space-y-3">
      {faqs.map((f, i) => (
        <div key={f.q} className="rounded-2xl bg-[#FFFFFF] ring-1 ring-[#D8C19A] overflow-hidden shadow-sm">
          <button
            type="button"
            id={`faq-button-${i}`}
            aria-expanded={open === i}
            aria-controls={`faq-panel-${i}`}
            onClick={() => setOpen(open === i ? null : i)}
            className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2638]"
          >
            <span className="font-medium text-sm text-[#3A2025]">{f.q}</span>
            <span className="text-gold-deep text-xl font-semibold" aria-hidden="true">{open === i ? "−" : "+"}</span>
          </button>
          <div
            id={`faq-panel-${i}`}
            role="region"
            aria-labelledby={`faq-button-${i}`}
            hidden={open !== i}
          >
            <p className="px-5 pb-5 text-sm text-[#3A2025]/80 leading-relaxed">{f.a}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function FloatingActions() {
  return (
    <>
      <a
        href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent("Hi, I need aari work details")}`}
        target="_blank"
        rel="noreferrer"
        className="group fixed right-5 bottom-5 z-40 hidden md:flex items-center h-12 md:h-[52px] w-12 md:w-[52px] hover:md:w-[165px] rounded-full bg-whatsapp hover:bg-whatsapp-hover text-white shadow-lg hover:shadow-xl transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] overflow-hidden focus:outline-none focus:ring-2 focus:ring-whatsapp focus:ring-offset-2 motion-reduce:!w-12 motion-reduce:!h-12 motion-reduce:md:!w-[52px] motion-reduce:md:!h-[52px]"
        aria-label="Chat with us on WhatsApp"
      >
        <div className="shrink-0 h-12 w-12 md:h-[52px] md:w-[52px] grid place-items-center text-xl md:text-2xl font-bold">
          <svg className="h-6 w-6 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c-.001 2.096.547 4.142 1.588 6.013L0 24l6.291-1.65a11.862 11.862 0 005.753 1.485h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
          </svg>
        </div>
        <span className="whitespace-nowrap text-xs font-semibold pr-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out hidden md:inline motion-reduce:!hidden">
          Chat with us
        </span>
      </a>
      {/* Mobile: one bar with all three actions (no floating button covering content) */}
      <nav
        aria-label="Quick contact"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-3 bg-[#6B2638] text-white text-sm font-medium shadow-[0_-4px_16px_rgba(58,32,37,0.18)]"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <a href={`tel:${site.phone}`} className="py-3.5 text-center border-r border-white/20 active:bg-[#541D2B] transition">
          Call
        </a>
        <a
          href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent("Hi, I need aari work details")}`}
          target="_blank"
          rel="noreferrer"
          className="py-3.5 text-center bg-whatsapp border-r border-white/20 active:bg-whatsapp-hover transition"
        >
          WhatsApp
        </a>
        <a href="#enquiry" className="py-3.5 text-center active:bg-[#541D2B] transition">
          Enquiry
        </a>
      </nav>
    </>
  );
}
