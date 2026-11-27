"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import type { ProjectStatus, PublicProject } from "@/types";
import { StatusPill } from "@/components/ui/Primitives";

const STATUS_OPTIONS: ("All" | ProjectStatus)[] = [
  "All",
  "Concept",
  "Research",
  "Under Development",
  "Prototype",
  "Testing",
  "Completed",
];

export default function ProjectsBrowser({
  projects,
}: {
  projects: PublicProject[];
}) {
  const [query, setQuery] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState<"All" | ProjectStatus>("All");

  const domains = useMemo(() => {
    const set = new Set<string>();
    projects.forEach((p) => p.technologyDomains.forEach((d) => set.add(d)));
    return ["All", ...Array.from(set).slice(0, 12)];
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.technologyDomains.some((d) => d.toLowerCase().includes(q)) ||
        p.technologyStack.some((s) => s.toLowerCase().includes(q));
      const matchesDomain =
        selectedDomain === "All" || p.technologyDomains.includes(selectedDomain);
      const matchesStatus =
        selectedStatus === "All" || p.status === selectedStatus;
      return matchesQ && matchesDomain && matchesStatus;
    });
  }, [projects, query, selectedDomain, selectedStatus]);

  return (
    <div className="space-y-6">
      <div className="ravs-panel rounded-xl p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#BFC9D9]/60" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects by name, domain or stack (e.g., ESP32, LLM, Python)..."
              className="w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] py-2 pl-9 pr-3 text-sm text-white placeholder-[#BFC9D9]/55 focus:border-[#00E5FF] focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <select
              aria-label="Filter by technology domain"
              value={selectedDomain}
              onChange={(e) => setSelectedDomain(e.target.value)}
              className="w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
            >
              {domains.map((d) => (
                <option key={d} value={d}>
                  Domain: {d}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              aria-label="Filter by project status"
              value={selectedStatus}
              onChange={(e) =>
                setSelectedStatus(e.target.value as "All" | ProjectStatus)
              }
              className="w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  Status: {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="ravs-panel rounded-xl p-10 text-center text-sm text-[#BFC9D9]">
          No published projects match your filter criteria.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => (
            <Link
              key={project.slug}
              href={`/projects/${project.slug}`}
              className="ravs-panel ravs-panel-hover flex flex-col justify-between rounded-xl p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <StatusPill
                    label={project.status}
                    tone={
                      project.status === "Prototype"
                        ? "cyan"
                        : project.status === "Testing"
                          ? "emerald"
                          : "blue"
                    }
                  />
                  <span className="font-mono text-[10px] uppercase text-[#BFC9D9]/65">
                    {project.technologyStack[0]}
                  </span>
                </div>
                <h2 className="mt-4 font-display text-xl font-semibold text-white">
                  {project.name}
                </h2>
                <p className="mt-1 font-mono text-[11px] text-[#00E5FF]">
                  {project.tagline}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#BFC9D9]">
                  {project.description}
                </p>
              </div>
              <div className="mt-5 border-t border-[#BFC9D9]/10 pt-4">
                <div className="flex flex-wrap gap-1.5">
                  {project.technologyDomains.slice(0, 3).map((d) => (
                    <span
                      key={d}
                      className="rounded border border-[#BFC9D9]/15 bg-[#05070D] px-2 py-0.5 font-mono text-[10px] text-[#BFC9D9]"
                    >
                      {d}
                    </span>
                  ))}
                </div>
                <div className="mt-3 inline-flex items-center gap-1.5 font-mono text-xs text-[#00E5FF]">
                  Inspect Architecture <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
