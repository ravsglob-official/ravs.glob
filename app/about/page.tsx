import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass, Cpu, MapPin, Shield } from "lucide-react";
import { COMPANY_INFO, OFFICIAL_EXECUTIVES } from "@/config/company";
import ProcessTimeline from "@/components/sections/ProcessTimeline";
import { Breadcrumbs, SectionHeader } from "@/components/ui/Primitives";

export const metadata: Metadata = {
  title: "About Us",
  description: COMPANY_INFO.description,
};

export default function AboutPage() {
  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About Us" }]} />

        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionHeader
              eyebrow="Company Identity"
              title={`${COMPANY_INFO.name} — ${COMPANY_INFO.primaryTagline}`}
              description={COMPANY_INFO.description}
            />
            <div className="mt-6 flex flex-wrap gap-3 font-mono text-xs text-[#00E5FF]">
              <span className="rounded border border-[#00E5FF]/30 bg-[#00E5FF]/10 px-3 py-1">
                {COMPANY_INFO.secondaryTagline}
              </span>
              <span className="rounded border border-[#2563EB]/40 bg-[#2563EB]/15 px-3 py-1 text-[#93C5FD]">
                {COMPANY_INFO.philosophy}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded border border-[#BFC9D9]/20 bg-[#0B1220] px-3 py-1 text-[#BFC9D9]">
                <MapPin className="h-3.5 w-3.5 text-[#00E5FF]" />
                {COMPANY_INFO.location}
              </span>
            </div>
          </div>

          <div className="ravs-panel rounded-xl p-6 lg:col-span-5">
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#00E5FF]">
              Engineering Principles
            </div>
            <ul className="mt-4 space-y-4 text-sm text-[#BFC9D9]">
              <li className="flex gap-3">
                <Cpu className="mt-0.5 h-5 w-5 shrink-0 text-[#00E5FF]" />
                <div>
                  <strong className="text-white">Cross-Disciplinary Depth</strong> — Uniting AI, full-stack software, embedded electronics, robotics and mechanical prototyping.
                </div>
              </li>
              <li className="flex gap-3">
                <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#00E5FF]" />
                <div>
                  <strong className="text-white">Engineering Honesty</strong> — Clear distinction between concepts, functional prototypes, simulations and verified production deployments.
                </div>
              </li>
              <li className="flex gap-3">
                <Compass className="mt-0.5 h-5 w-5 shrink-0 text-[#00E5FF]" />
                <div>
                  <strong className="text-white">Unified Accountability</strong> — One cohesive leadership team of five co-founders reviewing technical architecture and execution collaboratively.
                </div>
              </li>
            </ul>
          </div>
        </div>

        <div className="ravs-divider my-16" />

        <SectionHeader
          eyebrow="Execution Methodology"
          title="Our 9-Stage Project Development Process"
          description="Structured engineering milestones designed to reduce ambiguity and validate every layer before handover."
        />
        <div className="mt-8">
          <ProcessTimeline />
        </div>

        <div className="ravs-divider my-16" />

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <SectionHeader
            eyebrow="Founding Team"
            title="Five Co-Founders. Complementary Expertise."
          />
          <Link
            href="/leadership"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#00E5FF] hover:underline"
          >
            View Full Leadership Profiles <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {OFFICIAL_EXECUTIVES.map((e) => (
            <div key={e.id} className="ravs-panel rounded-lg p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded border border-[#00E5FF]/40 bg-[#05070D] font-display text-xs font-bold text-[#00E5FF]">
                {e.initials}
              </div>
              <div className="mt-3 font-display text-sm font-semibold text-white">
                {e.name}
              </div>
              <div className="mt-1 font-mono text-[11px] text-[#00E5FF]">
                {e.roleCode}
              </div>
              <div className="mt-1 text-xs text-[#BFC9D9]">{e.department}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
