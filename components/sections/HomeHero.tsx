"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, FlaskConical, Sparkles } from "lucide-react";
import { COMPANY_INFO } from "@/config/company";
import { useRavsConnect } from "@/components/communication/RavsConnectContext";

const IntelligenceCoreScene = dynamic(
  () => import("@/components/three/IntelligenceCoreScene"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[360px] w-full items-center justify-center rounded-xl border border-[#BFC9D9]/15 bg-[#0B1220] sm:h-[460px] lg:h-[520px]">
        <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#00E5FF]">
          Initializing RAVS Intelligence Core...
        </div>
      </div>
    ),
  }
);

export default function HomeHero() {
  const { openConnect } = useRavsConnect();

  return (
    <section className="ravs-grid-bg relative overflow-hidden pt-28 pb-16 sm:pt-36 sm:pb-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[#2563EB]/12 blur-[120px]"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded border border-[#00E5FF]/30 bg-[#0B1220]/90 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-[#00E5FF]">
              <Sparkles className="h-3.5 w-3.5" />
              {COMPANY_INFO.philosophy} · {COMPANY_INFO.location}
            </div>

            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              ENGINEERING INTELLIGENCE.
              <span className="mt-1 block bg-gradient-to-r from-[#00E5FF] via-[#60A5FA] to-[#FFFFFF] bg-clip-text text-transparent">
                BUILDING TOMORROW.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#BFC9D9] sm:text-lg">
              {COMPANY_INFO.heroSupportingText}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/projects"
                className="inline-flex items-center gap-2 rounded bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#2563EB]/25 transition hover:bg-[#1D4ED8]"
              >
                Explore Our Innovations
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/enquiry"
                className="inline-flex items-center gap-2 rounded border border-[#00E5FF]/45 bg-[#00E5FF]/10 px-5 py-3 text-sm font-semibold text-[#00E5FF] transition hover:bg-[#00E5FF]/20"
              >
                Start a Project
              </Link>
              <Link
                href="/innovation-lab"
                className="inline-flex items-center gap-2 rounded border border-[#BFC9D9]/25 bg-[#0B1220]/80 px-4 py-3 text-sm font-medium text-[#BFC9D9] transition hover:border-white/50 hover:text-white"
              >
                <FlaskConical className="h-4 w-4 text-[#00E5FF]" />
                Enter Innovation Lab
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-[#BFC9D9]/12 pt-6 font-mono text-xs text-[#BFC9D9]">
              <div>
                <span className="block text-white font-semibold">Five Co-Founders</span>
                <span className="text-[11px] text-[#BFC9D9]/75">Multidisciplinary Leadership</span>
              </div>
              <div className="h-7 w-px bg-[#BFC9D9]/15" />
              <div>
                <span className="block text-white font-semibold">10 Technology Domains</span>
                <span className="text-[11px] text-[#BFC9D9]/75">AI · Robotics · IoT · Software</span>
              </div>
              <div className="h-7 w-px bg-[#BFC9D9]/15" />
              <button
                type="button"
                onClick={() => openConnect("Start a New Project")}
                className="text-left transition hover:text-[#00E5FF]"
              >
                <span className="block text-[#00E5FF] font-semibold">RAVS CONNECT</span>
                <span className="text-[11px] text-[#BFC9D9]/75">Unified Client Portal →</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <IntelligenceCoreScene />
          </div>
        </div>
      </div>
    </section>
  );
}
