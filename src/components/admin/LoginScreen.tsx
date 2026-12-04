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
    <div className="min-h-screen bg-[#F8F3EC] flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      <div className="absolute -top-20 -left-20 w-80 h-80 rounded-full bg-[#B08A57]/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-20 -right-20 w-80 h-80 rounded-full bg-[#6B2638]/10 blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-[#FFFFFF] rounded-3xl p-8 shadow-xl ring-1 ring-[#D8C19A]/80 border border-[#D8C19A]/40 relative z-10">
        <div className="text-center">
          <div className="inline-flex items-center justify-center p-2 rounded-2xl bg-[#F8F3EC] ring-1 ring-[#D8C19A]/60 shadow-xs">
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
            <label className="block text-xs font-semibold text-[#3A2025] mb-2 uppercase tracking-wider">
              Admin Security Token
            </label>
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Enter secret token..."
              required
              autoComplete="current-password"
              className="w-full px-4 py-3 rounded-xl bg-[#F8F3EC]/50 border border-[#D8C19A] text-[#3A2025] placeholder:text-[#3A2025]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#B08A57] focus:bg-white transition-all font-mono"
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
            className="w-full py-3.5 px-4 rounded-xl bg-[#6B2638] text-white text-sm font-semibold hover:bg-[#541D2B] transition-all shadow-md active:scale-[0.99] disabled:opacity-50 flex items-center justify-center gap-2"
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
            className="text-xs font-medium text-[#7E5C30] hover:text-[#6B2638] transition-colors"
          >
            ← Return to Customer Website
          </Link>
        </div>
      </div>
    </div>
  );
}
