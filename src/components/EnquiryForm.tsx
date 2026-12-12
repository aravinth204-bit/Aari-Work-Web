"use client";

import { useState } from "react";
import { site, workTypes } from "@/lib/site";
import { trackEvent } from "@/lib/analytics";
import { isoDate } from "@/lib/date";
import { useMounted } from "@/lib/use-mounted";

/** 10-digit Indian mobile, optionally with +91 / 91 / 0 and any spacing. */
function isValidMobile(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return (
    digits.length === 10 ||
    (digits.length === 12 && digits.startsWith("91")) ||
    (digits.length === 11 && digits.startsWith("0"))
  );
}

const MOBILE_ERROR = "Please enter a 10-digit mobile number, for example 98765 43210.";

const budgets = ["Below ₹1,500", "₹1,500 – ₹3,000", "₹3,000 – ₹6,000", "₹6,000+", "Not decided"];

export default function EnquiryForm() {
  const [form, setForm] = useState({
    name: "",
    mobile: "",
    workType: "",
    functionDate: "",
    budget: "",
    city: "",
    message: "",
    website_url_check: "", // Honeypot trap for bots
  });
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [error, setError] = useState("");
  // Shown under the mobile field itself, not only above the button.
  const [mobileError, setMobileError] = useState("");

  // Only after mount: the page is prerendered, so a date worked out on the
  // server would be the build date.
  const mounted = useMounted();

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidMobile(form.mobile)) {
      setMobileError(MOBILE_ERROR);
      document.getElementById("enquiry-mobile")?.focus();
      return;
    }
    setStatus("loading");
    setError("");
    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        if (/mobile/i.test(data.error ?? "")) {
          setMobileError(MOBILE_ERROR);
          setStatus("idle");
          document.getElementById("enquiry-mobile")?.focus();
          return;
        }
        setError(data.error ?? "Could not send your enquiry. Please try again or message us on WhatsApp.");
        setStatus("error");
        return;
      }
      setStatus("done");
      trackEvent("enquiry_submitted", {
        work_type: form.workType,
        budget: form.budget || "not_set",
      });
    } catch {
      setError("Network problem. Please try WhatsApp.");
      setStatus("error");
    }
  }

  if (status === "done") {
    const text = encodeURIComponent(
      `Hi ${site.name}, I just submitted an enquiry.\nName: ${form.name}\nWork: ${form.workType}\nHere is my reference photo:`,
    );
    return (
      <div className="rounded-3xl bg-[#FFFFFF] p-8 text-center ring-1 ring-[#D8C19A] shadow-lg" role="status">
        <svg className="mx-auto mb-3 h-12 w-12 text-[#0F7A6C]" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="24" cy="24" r="19" strokeDasharray="2.5 4" />
          <path d="m15 24 6 6 12-12" />
        </svg>
        <h3 className="font-serif-display text-2xl text-[#3A2025] mb-2">Thank you, {form.name}!</h3>
        <p className="text-sm text-[#3A2025]/80 mb-6">
          We have received your enquiry. We will call or WhatsApp you within 24 hours.
        </p>
        <a
          href={`https://wa.me/${site.whatsapp}?text=${text}`}
          target="_blank"
          rel="noreferrer"
          className="inline-block rounded-full bg-whatsapp px-6 py-3 text-white text-sm font-medium hover:bg-whatsapp-hover transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-whatsapp focus-visible:ring-offset-2"
        >
          Send photo &amp; details on WhatsApp
        </a>
        <p className="mt-3 text-xs text-[#3A2025]/70">
          Have a reference photo? Send it with this button.
        </p>
      </div>
    );
  }

  const input =
    "w-full rounded-xl border border-[#A08050] bg-[#FFFFFF] text-[#3A2025] placeholder:text-[#3A2025]/70 px-4 py-3 text-base outline-none focus:border-[#6B2638] focus:ring-2 focus:ring-[#B08A57]/25 transition";

  return (
    <form onSubmit={submit} className="rounded-3xl bg-[#FFFFFF] p-6 md:p-8 ring-1 ring-[#D8C19A] shadow-lg space-y-4">
      {/* Hidden honeypot field to trap spam bots silently */}
      <div className="hidden" aria-hidden="true" style={{ display: "none" }}>
        <label htmlFor="website_url_check">Do not fill this</label>
        <input
          id="website_url_check"
          type="text"
          name="website_url_check"
          tabIndex={-1}
          autoComplete="off"
          value={form.website_url_check}
          onChange={(e) => set("website_url_check", e.target.value)}
        />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="enquiry-name" className="text-xs font-medium text-[#3A2025]/80">Your Name *</label>
          <input id="enquiry-name" name="name" autoComplete="name" className={input} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Your name" required />
        </div>
        <div>
          <label htmlFor="enquiry-mobile" className="text-xs font-medium text-[#3A2025]/80">Mobile / WhatsApp *</label>
          <input id="enquiry-mobile" name="mobile" type="tel" inputMode="tel" autoComplete="tel" className={`${input} ${mobileError ? "!border-red-600" : ""}`}
            value={form.mobile}
            onChange={(e) => {
              set("mobile", e.target.value);
              // Once an error is shown, clear it as soon as the number is fixed.
              if (mobileError && isValidMobile(e.target.value)) setMobileError("");
            }}
            onBlur={() => {
              if (form.mobile.trim() && !isValidMobile(form.mobile)) setMobileError(MOBILE_ERROR);
            }}
            aria-invalid={mobileError ? true : undefined}
            aria-describedby={mobileError ? "enquiry-mobile-error" : undefined}
            placeholder="98765 43210"
            required
          />
          {mobileError && (
            <p id="enquiry-mobile-error" role="alert" className="mt-1.5 text-sm text-red-700">
              {mobileError}
            </p>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="enquiry-work" className="text-xs font-medium text-[#3A2025]/80">Work Type *</label>
          <select id="enquiry-work" name="workType" className={input} value={form.workType} onChange={(e) => set("workType", e.target.value)} required>
            <option value="">Select work</option>
            {workTypes.map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="enquiry-date" className="text-xs font-medium text-[#3A2025]/80">Function Date</label>
          <input id="enquiry-date" name="functionDate" type="date" min={mounted ? isoDate(new Date()) : undefined} className={input} value={form.functionDate} onChange={(e) => set("functionDate", e.target.value)} />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="enquiry-budget" className="text-xs font-medium text-[#3A2025]/80">Budget</label>
          <select id="enquiry-budget" name="budget" className={input} value={form.budget} onChange={(e) => set("budget", e.target.value)}>
            <option value="">Select budget</option>
            {budgets.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="enquiry-city" className="text-xs font-medium text-[#3A2025]/80">City / Area</label>
          <input id="enquiry-city" name="city" autoComplete="address-level2" className={input} value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="Coimbatore" />
        </div>
      </div>

      <div className="rounded-xl border border-dashed border-[#D8C19A] bg-[#F8F3EC] p-4 text-center">
        <p className="text-xs font-medium text-[#3A2025]">Have a reference design photo?</p>
        <p className="mt-1 text-xs text-[#3A2025]/70">
          After you send this form, you will get a WhatsApp button to share your reference
          photo with us.
        </p>
      </div>

      <div>
        <label htmlFor="enquiry-message" className="text-xs font-medium text-[#3A2025]/80">Design details / Reference</label>
        <textarea
          id="enquiry-message"
          name="message"
          rows={3}
          className={input}
          value={form.message}
          onChange={(e) => set("message", e.target.value)}
          placeholder="Instagram link, colours, stone work you want..."
        />
      </div>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      <button
        type="submit"
        disabled={status === "loading"}
        aria-busy={status === "loading"}
        className="cta-shimmer w-full rounded-full bg-[#6B2638] px-6 py-3.5 text-white font-medium hover:bg-[#541D2B] disabled:opacity-60 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2638] focus-visible:ring-offset-2"
      >
        <span>{status === "loading" ? "Sending..." : "Send my enquiry"}</span>
      </button>
    </form>
  );
}
