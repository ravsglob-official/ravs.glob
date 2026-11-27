"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { CheckCircle2, MessageSquare } from "lucide-react";
import { COMPANY_INFO, OFFICIAL_EXECUTIVES } from "@/config/company";
import { useRavsConnect } from "@/components/communication/RavsConnectContext";
import { Breadcrumbs, SectionHeader } from "@/components/ui/Primitives";
import type { ExecutiveProfile } from "@/types";

const LeadershipNetworkScene = dynamic(
  () => import("@/components/three/LeadershipNetworkScene"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[400px] items-center justify-center rounded-xl border border-[#BFC9D9]/15 bg-[#0B1220]">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#00E5FF]">
          Initializing Executive Network...
        </span>
      </div>
    ),
  }
);

export default function LeadershipClient() {
  const [executives, setExecutives] = useState<ExecutiveProfile[]>(OFFICIAL_EXECUTIVES);
  const [selectedId, setSelectedId] = useState(OFFICIAL_EXECUTIVES[0].id);
  const { openConnect } = useRavsConnect();

  useEffect(() => {
    let active = true;
    fetch("/api/public/leadership")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.executives) && data.executives.length > 0) {
          setExecutives(data.executives);
          setSelectedId((prev) =>
            data.executives.some((e: ExecutiveProfile) => e.id === prev)
              ? prev
              : data.executives[0].id
          );
        }
      })
      .catch(() => {
        // Gracefully retain OFFICIAL_EXECUTIVES fallback
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Leadership" }]}
        />

        <SectionHeader
          eyebrow="Executive Leadership"
          title="FIVE MINDS. ONE VISION."
          description={COMPANY_INFO.leadershipSupportingText}
        />

        {/* Interactive 3D / 2D Executive Network */}
        <div className="mt-10">
          <LeadershipNetworkScene
            executives={executives}
            selectedId={selectedId}
            onSelect={(exec) => setSelectedId(exec.id)}
          />
        </div>

        <div className="ravs-divider my-16" />

        {/* Equal-Prominence Co-Founder Profiles Grid */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <SectionHeader
            eyebrow="Co-Founders"
            title="Unified Founding Leadership"
            description="All five co-founders share equal representation across technology, strategy, engineering, mobility, finance and operations. Client enquiries are routed centrally through RAVS CONNECT."
          />
          <button
            type="button"
            onClick={() => openConnect("Start a New Project")}
            className="inline-flex shrink-0 items-center gap-2 rounded bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
          >
            <MessageSquare className="h-4 w-4" />
            Talk to RAVS TECH
          </button>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {executives.map((exec) => {
            const isSelected = selectedId === exec.id;
            return (
              <article
                key={exec.id}
                onClick={() => setSelectedId(exec.id)}
                className={`ravs-panel cursor-pointer rounded-xl p-6 transition ${
                  isSelected
                    ? "border-[#00E5FF] shadow-lg shadow-[#00E5FF]/10"
                    : "hover:border-[#00E5FF]/40"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-[#00E5FF]/45 bg-[#05070D] font-display text-lg font-bold text-[#00E5FF]">
                    {exec.initials}
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00E5FF]">
                      Co-Founder · {exec.roleCode}
                    </div>
                    <h3 className="mt-1 font-display text-lg font-bold text-white">
                      {exec.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#BFC9D9]">
                      {exec.designation}
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-[#BFC9D9]/10 pt-4">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#BFC9D9]/75">
                    Key Responsibilities
                  </div>
                  <ul className="mt-2.5 space-y-1.5">
                    {exec.responsibilities.map((r) => (
                      <li
                        key={r}
                        className="flex items-start gap-2 text-xs text-[#E2E8F0]"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00E5FF]" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* All client interactions route strictly to unified RAVS CONNECT */}
                <div className="mt-6 border-t border-[#BFC9D9]/10 pt-4">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openConnect("Start a New Project");
                    }}
                    className="w-full rounded border border-[#00E5FF]/35 bg-[#00E5FF]/10 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#00E5FF] transition hover:bg-[#00E5FF]/20"
                  >
                    Connect via RAVS CONNECT
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
