"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
      } else {
        router.push("/admin");
        router.refresh();
      }
    } catch {
      setError("Network error during authentication.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ravs-grid-bg flex min-h-screen items-center justify-center px-4 py-12">
      <div className="ravs-panel w-full max-w-md rounded-xl p-8">
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.22em] text-[#00E5FF]">
          <ShieldCheck className="h-4 w-4" />
          RAVS TECH · Private Executive Access
        </div>
        <h1 className="mt-3 font-display text-2xl font-bold text-white">
          RAVS COMMAND Sign In
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#BFC9D9]">
          Restricted to authorized RAVS TECH executive leadership (CEO and CTO
          individual accounts). Unauthorized access is prohibited.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="block font-mono text-xs text-[#BFC9D9]">
              Executive Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="executive@domain"
              className="mt-1.5 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="admin-password" className="block font-mono text-xs text-[#BFC9D9]">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="mt-1.5 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
            />
          </div>

          {error ? (
            <div className="rounded border border-rose-400/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded bg-[#2563EB] py-2.5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {loading ? "Verifying Credentials..." : "Sign In to RAVS COMMAND"}
          </button>
        </form>

        <div className="mt-6 border-t border-[#BFC9D9]/12 pt-4 text-center">
          <Link
            href="/"
            className="font-mono text-xs text-[#BFC9D9] hover:text-[#00E5FF]"
          >
            ← Return to RAVS TECH Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
