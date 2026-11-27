"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
} from "lucide-react";
import { COMPANY_INFO } from "@/config/company";

export default function CoFounderLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [passwordChangeRequired, setPasswordChangeRequired] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
      } else if (data.mustChangePassword) {
        setPasswordChangeRequired(true);
      } else {
        const isSuper =
          data.executive?.systemRole === "SUPER_ADMIN" ||
          data.executive?.role === "SUPER_ADMIN" ||
          data.executive?.role === "CEO" ||
          data.executive?.role === "CTO";
        router.push(isSuper ? "/admin" : "/co-founder");
        router.refresh();
      }
    } catch {
      setError("Network error during sign in.");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }
    if (newPassword === password) {
      setError("New password must be different from your temporary password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: password,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update password.");
      } else {
        router.push("/co-founder");
        router.refresh();
      }
    } catch {
      setError("Network error while updating password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ravs-grid-bg relative flex min-h-screen items-center justify-center overflow-hidden bg-[#05070D] px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 top-1/4 h-96 w-96 animate-pulse rounded-full bg-[#2563EB]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 bottom-1/4 h-96 w-96 animate-pulse rounded-full bg-[#00E5FF]/12 blur-3xl"
      />

      <div className="ravs-glass relative z-10 w-full max-w-md rounded-2xl p-8 shadow-2xl shadow-black/70">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#00E5FF]/45 bg-[#0B1220] font-display text-xs font-bold tracking-wider text-[#00E5FF]">
              RT
            </div>
            <div>
              <span className="block font-display text-sm font-bold tracking-[0.22em] text-white">
                {COMPANY_INFO.name}
              </span>
              <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[#00E5FF]">
                Co-Founder Executive Access
              </span>
            </div>
          </div>
          <Crown className="h-5 w-5 text-[#00E5FF]" />
        </div>

        <div className="ravs-divider my-5" />

        {!passwordChangeRequired ? (
          <>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white">
              RAVS TECH — Co-Founder Portal
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#BFC9D9]">
              Authorized co-founders only. Sign in with your assigned username or
              email to access your permitted modules and enquiries.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="cf-identifier"
                  className="block font-mono text-[11px] uppercase tracking-wider text-[#BFC9D9]"
                >
                  Username or Email
                </label>
                <input
                  id="cf-identifier"
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter your username or email"
                  className="mt-1.5 w-full rounded-lg border border-[#BFC9D9]/20 bg-[#05070D]/90 px-3.5 py-2.5 text-sm text-white placeholder-[#BFC9D9]/40 focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cf-password"
                  className="block font-mono text-[11px] uppercase tracking-wider text-[#BFC9D9]"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="cf-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-lg border border-[#BFC9D9]/20 bg-[#05070D]/90 py-2.5 pl-3.5 pr-10 text-sm text-white placeholder-[#BFC9D9]/40 focus:border-[#00E5FF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#BFC9D9]/70 hover:text-[#00E5FF]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error ? (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-400/40 bg-rose-500/10 p-3 text-xs text-rose-200"
                >
                  {error}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] py-2.5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                {loading ? "Signing In..." : "Sign In to Co-Founder Portal"}
              </button>
            </form>
          </>
        ) : (
          <>
            <div className="inline-flex items-center gap-1.5 rounded border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-amber-300">
              <KeyRound className="h-3.5 w-3.5" />
              First-Login Security Requirement
            </div>
            <h1 className="mt-3 font-display text-xl font-bold text-white">
              Replace Temporary Password
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#BFC9D9]">
              Dashboard access is restricted until you replace your temporary
              password with a strong personal password.
            </p>

            <form onSubmit={handlePasswordChange} className="mt-5 space-y-4">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#BFC9D9]">
                  New Password (min 8 characters)
                </label>
                <div className="relative mt-1.5">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-lg border border-[#BFC9D9]/20 bg-[#05070D]/90 py-2.5 pl-3.5 pr-10 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((p) => !p)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#BFC9D9]"
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#BFC9D9]">
                  Confirm New Password
                </label>
                <input
                  type={showNewPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#BFC9D9]/20 bg-[#05070D]/90 px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              {error ? (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-400/40 bg-rose-500/10 p-3 text-xs text-rose-200"
                >
                  {error}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                {loading ? "Saving..." : "Set Password & Open Dashboard"}
              </button>
            </form>
          </>
        )}

        <div className="mt-6 flex flex-col gap-2.5 border-t border-[#BFC9D9]/12 pt-4 text-center">
          <Link
            href="/admin/login"
            className="font-mono text-[11px] text-[#00E5FF] hover:underline"
          >
            Administration Portal Sign In →
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-1.5 font-mono text-xs text-[#BFC9D9] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Return to Homepage
          </Link>
        </div>
      </div>
    </div>
  );
}
