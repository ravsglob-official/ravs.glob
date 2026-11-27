"use client";

import { useEffect, useState } from "react";
import { COMPANY_INFO } from "@/config/company";
import { useReducedMotion } from "@/hooks/useEnvironment";

const INTRO_STORAGE_KEY = "ravs_tech_intro_seen_v1";

export default function CinematicIntro() {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [phase, setPhase] = useState<"particles" | "pulse" | "fade">("particles");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (reducedMotion) return;
    const lowCpu =
      typeof navigator !== "undefined" &&
      typeof navigator.hardwareConcurrency === "number" &&
      navigator.hardwareConcurrency <= 2;
    if (lowCpu) return;

    try {
      if (sessionStorage.getItem(INTRO_STORAGE_KEY)) return;
      sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
    } catch {
      return;
    }

    setVisible(true);
    const t1 = window.setTimeout(() => setPhase("pulse"), 650);
    const t2 = window.setTimeout(() => setPhase("fade"), 1450);
    const t3 = window.setTimeout(() => setVisible(false), 1850);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [reducedMotion]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="RAVS TECH Introduction"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#05070D] transition-opacity duration-400 ${
        phase === "fade" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Subtle particle constellation */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 18 }).map((_, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 19 + 7) % 94}%`,
              top: `${(i * 23 + 11) % 88}%`,
              transitionDelay: `${i * 18}ms`,
            }}
            className={`absolute h-1 w-1 rounded-full bg-[#00E5FF] transition-all duration-700 ${
              phase === "particles"
                ? "scale-150 opacity-75"
                : "translate-y-[-8px] scale-75 opacity-25"
            }`}
          />
        ))}
      </div>

      {/* Horizontal cyan energy pulse */}
      <div
        className={`pointer-events-none absolute left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#00E5FF] to-transparent transition-all duration-700 ${
          phase === "pulse" ? "scale-x-100 opacity-90" : "scale-x-0 opacity-0"
        }`}
      />

      {/* Official typographic wordmark */}
      <div className="relative z-10 px-6 text-center">
        <div className="font-mono text-[11px] uppercase tracking-[0.4em] text-[#00E5FF]">
          {COMPANY_INFO.philosophy}
        </div>
        <div className="mt-3 font-display text-4xl font-bold tracking-[0.18em] text-white sm:text-6xl">
          {COMPANY_INFO.name}
        </div>
        <div
          className={`mt-3 font-mono text-xs tracking-[0.22em] text-[#BFC9D9] transition-opacity duration-500 sm:text-sm ${
            phase === "particles" ? "opacity-0" : "opacity-100"
          }`}
        >
          {COMPANY_INFO.primaryTagline.toUpperCase()}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setVisible(false)}
        className="absolute bottom-8 right-8 rounded border border-[#BFC9D9]/25 bg-[#0B1220]/90 px-3.5 py-1.5 font-mono text-xs uppercase tracking-wider text-[#BFC9D9] transition hover:border-[#00E5FF] hover:text-white"
      >
        Skip Intro
      </button>
    </div>
  );
}
