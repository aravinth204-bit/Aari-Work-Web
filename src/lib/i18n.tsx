"use client";

import React, { createContext, useContext } from "react";

export type Locale = "en";

interface I18nContextType {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string) => string;
}

const translations: Record<Locale, Record<string, string>> = {
  en: {
    // Navigation
    "nav.home": "Home",
    "nav.gallery": "Recent Works",
    "nav.about": "About Us",
    "nav.services": "Services",
    "nav.process": "Process",
    "nav.reviews": "Reviews",
    "nav.contact": "Contact",
    "nav.enquiry": "Enquiry",

    // Hero
    "hero.badge": "Bridal Aari & Maggam Work Specialist",
    "hero.headline": "Exquisite Bridal Aari Blouse & Designer Embroidery",
    "hero.subheadline": "Crafted with love, precision, and timeless elegance by Mithanya. Designed for the unforgettable day of every Tamil bride.",
    "hero.cta_enquiry": "Book Your Bridal Blouse",
    "hero.cta_gallery": "View Recent Creations",
    "hero.badge_delivery": "On-Time Bridal Delivery",
    "hero.badge_custom": "100% Custom Tailored",

    // Section Titles
    "services.tag": "Our Expertise",
    "services.title": "Handcrafted Embroidery for Every Occasion",
    "gallery.tag": "Bridal Portfolio",
    "gallery.title": "Our Handcrafted Works",
    "process.tag": "The Journey",
    "process.title": "How We Craft Your Dream Blouse",

    // Form
    "form.title": "Enquire For Your Special Day",
    "form.subtitle": "Tell us your event date and design thoughts. We will guide you with sketches and pricing.",
    "form.name": "Your Name *",
    "form.mobile": "Mobile / WhatsApp *",
    "form.work": "Work Type *",
    "form.date": "Function Date",
    "form.budget": "Budget",
    "form.city": "City / Area",
    "form.message": "Design details / Reference",
    "form.submit": "Send my enquiry",
    "form.sending": "Sending...",
    "form.safe": "Your details are safe. We will contact you directly.",
  },
};

const I18nContext = createContext<I18nContextType>({
  locale: "en",
  setLocale: () => {},
  t: (k: string) => k,
});

/**
 * The site is English only. The provider keeps the `t()` lookup so copy stays in
 * one place; `setLocale` is kept as a no-op for any old caller.
 */
export function I18nProvider({ children }: { children: React.ReactNode }) {
  const t = (key: string): string => translations.en[key] ?? key;

  return (
    <I18nContext.Provider value={{ locale: "en", setLocale: () => {}, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}

