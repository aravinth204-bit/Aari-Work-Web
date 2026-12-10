"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";

export default function LoginScreen({
  error,
  loading,
  onLogin,
}: {
  error: string;
  loading: boolean;
  onLogin: (token: string) => Promise<void>;
}) {
  const [token, setToken] = useState("");


  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token.trim()) return;
    await onLogin(token.trim());
    setToken("");
  }

  return (
    <div className="lux-admin min-h-[100dvh] flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      {/* Slow drifting gold and maroon light */}
      <div aria-hidden="true" className="lux-orb absolute -top-24 -left-24 w-[22rem] h-[22rem] rounded-full bg-[#B08A57]/25 blur-3xl pointer-events-none" />
      <div aria-hidden="true" className="lux-orb lux-orb-slow absolute -bottom-24 -right-24 w-[22rem] h-[22rem] rounded-full bg-[#6B2638]/15 blur-3xl pointer-events-none" />

      <div className="lux-card lux-tilt lux-modal w-full max-w-md p-7 sm:p-9 relative z-10">
        <div className="text-center">
          <div className="inline-flex items-center justify-center p-2.5 rounded-[1.25rem] bg-gradient-to-br from-white to-[#F4E8D7] ring-1 ring-[#D8C19A]/70 shadow-[0_0_0_6px_rgba(216,193,154,0.15),0_12px_30px_-10px_rgba(176,138,87,0.6)]">
            <Image
              src="/images/Logo-256.png"
              alt={site.name}
              width={56}
              height={56}
              className="w-14 h-14 object-contain rounded-xl"
              priority
            />
          </div>
          <h1 className="mt-4 font-serif-display text-2xl font-bold text-[#3A2025]">
            {site.name} Atelier
          </h1>
          <p className="mt-1 text-xs text-[#7E5C30] font-medium tracking-wider uppercase">
            Management & Order Studio
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="login-admin-security-token" className="block text-xs font-semibold text-[#3A2025] mb-2 uppercase tracking-wider">
              Admin Security Token
            </label>
            <input id="login-admin-security-token"
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Enter secret token..."
              required
              autoComplete="current-password"
              className="lux-input px-4 py-3.5 text-sm font-mono"
            />
          </div>

          {error && (
            <p className="text-xs text-red-600 bg-red-50 p-3 rounded-xl border border-red-200 font-medium">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-atelier-primary w-full !py-3.5 !text-sm !rounded-2xl disabled:opacity-50"
          >
            {loading ? (
              <span>Verifying Access...</span>
            ) : (
              <>
                <span>Open Atelier Suite</span>
                <span aria-hidden="true">→</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center min-h-11 px-3 text-xs font-medium text-[#7E5C30] hover:text-[#6B2638] transition-colors"
          >
            ← Return to Customer Website
          </Link>
        </div>
      </div>
    </div>
  );
}
