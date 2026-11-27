import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2 } from "lucide-react";
import { SOLUTION_CATEGORIES } from "@/data/solutions";
import { Breadcrumbs, SectionHeader } from "@/components/ui/Primitives";

export const metadata: Metadata = {
  title: "Solutions",
  description:
    "RAVS TECH engineering solutions across AI & Machine Learning, Robotics & Automation, IoT, Software Engineering, Industrial Technology, Academic Support, Product Prototyping and R&D.",
};

export default function SolutionsPage() {
  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Solutions" }]}
        />
        <SectionHeader
          eyebrow="Technology & Solutions Directory"
          title="Focused Engineering Capabilities"
          description="Eight multidisciplinary solution pillars combining software, hardware, embedded intelligence and structured research."
        />

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {SOLUTION_CATEGORIES.map((sol) => (
            <div
              key={sol.slug}
              className="ravs-panel ravs-panel-hover flex flex-col justify-between rounded-xl p-6"
            >
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#00E5FF]">
                  Solution Category
                </div>
                <h2 className="mt-2 font-display text-2xl font-semibold text-white">
                  {sol.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#BFC9D9]">
                  {sol.summary}
                </p>

                <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                  {sol.offerings.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs text-white/90"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00E5FF]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                {sol.disclaimer ? (
                  <div className="mt-5 flex items-start gap-2 rounded border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>{sol.disclaimer}</span>
                  </div>
                ) : null}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#BFC9D9]/10 pt-4">
                <Link
                  href={`/solutions/${sol.slug}`}
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-[#00E5FF] hover:underline"
                >
                  Detailed Scope & Projects <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href={`/enquiry?category=${encodeURIComponent(sol.shortTitle)}`}
                  className="rounded bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
                >
                  Enquire About This Solution
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
