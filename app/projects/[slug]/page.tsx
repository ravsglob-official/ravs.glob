import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  FlaskConical,
  Layers,
} from "lucide-react";
import { isSupabaseServiceConfigured, readDatabase } from "@/lib/database/store";
import { getPublicProjectsFromDb } from "@/lib/database/supabase-repo";
import { Breadcrumbs, StatusPill, TelemetryBadge } from "@/components/ui/Primitives";

export const dynamic = "force-dynamic";

async function loadPublicProjects() {
  return isSupabaseServiceConfigured()
    ? getPublicProjectsFromDb()
    : readDatabase().publicProjects;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const projects = await loadPublicProjects();
  const project = projects.find(
    (p) => p.slug === slug && p.publishStatus === "published"
  );
  if (!project) return { title: "Project Not Found" };
  return {
    title: project.name,
    description: project.description,
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const projects = await loadPublicProjects();
  const project = projects.find(
    (p) => p.slug === slug && p.publishStatus === "published"
  );
  if (!project) notFound();

  const related = projects.filter(
    (p) =>
      p.publishStatus === "published" &&
      project.relatedProjectSlugs.includes(p.slug)
  );

  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Projects", href: "/projects" },
            { label: project.name },
          ]}
        />

        <div className="ravs-panel rounded-xl p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <StatusPill
              label={`Status: ${project.status}`}
              tone={
                project.status === "Prototype"
                  ? "cyan"
                  : project.status === "Testing"
                    ? "emerald"
                    : "blue"
              }
            />
            <TelemetryBadge text="CONCEPTUAL ARCHITECTURE VIEW" />
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold text-white sm:text-4xl">
            {project.name}
          </h1>
          <p className="mt-2 font-mono text-sm text-[#00E5FF]">{project.tagline}</p>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#BFC9D9]">
            {project.description}
          </p>

          {project.disclaimer ? (
            <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-amber-400/35 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>{project.disclaimer}</span>
            </div>
          ) : null}

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-lg border border-[#BFC9D9]/12 bg-[#05070D]/80 p-5">
              <h2 className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
                Problem Statement
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#E2E8F0]">
                {project.problemStatement}
              </p>
            </div>

            <div className="rounded-lg border border-[#BFC9D9]/12 bg-[#05070D]/80 p-5">
              <h2 className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
                Proposed Engineering Solution
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#E2E8F0]">
                {project.proposedSolution}
              </p>
            </div>
          </div>

          {/* System Architecture Layers */}
          <div className="mt-8 rounded-lg border border-[#00E5FF]/20 bg-[#05070D] p-6">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-[#00E5FF]">
              <Layers className="h-4 w-4" />
              Conceptual System Architecture
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {project.architecture.map((layer, idx) => (
                <div
                  key={layer}
                  className="flex items-start gap-3 rounded border border-[#BFC9D9]/12 bg-[#0B1220] p-3.5"
                >
                  <span className="font-mono text-xs font-bold text-[#00E5FF]">
                    0{idx + 1}
                  </span>
                  <span className="text-xs leading-relaxed text-white/95">
                    {layer}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div>
              <h3 className="font-mono text-xs uppercase tracking-wider text-[#BFC9D9]">
                Technology Domains
              </h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {project.technologyDomains.map((d) => (
                  <span
                    key={d}
                    className="rounded border border-[#00E5FF]/30 bg-[#00E5FF]/10 px-2.5 py-1 font-mono text-[11px] text-[#00E5FF]"
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-mono text-xs uppercase tracking-wider text-[#BFC9D9]">
                Technology Stack
              </h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {project.technologyStack.map((s) => (
                  <span
                    key={s}
                    className="rounded border border-[#2563EB]/40 bg-[#2563EB]/15 px-2.5 py-1 font-mono text-[11px] text-[#93C5FD]"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-mono text-xs uppercase tracking-wider text-[#BFC9D9]">
                Application Areas
              </h3>
              <ul className="mt-3 space-y-1.5 text-xs text-[#E2E8F0]">
                {project.applicationAreas.map((a) => (
                  <li key={a} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00E5FF]" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-8 rounded-lg border border-[#BFC9D9]/12 bg-[#05070D]/60 p-5">
            <h3 className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
              Planned Future Improvements
            </h3>
            <ul className="mt-3 grid gap-2 sm:grid-cols-3">
              {project.futureImprovements.map((imp) => (
                <li key={imp} className="flex items-start gap-2 text-xs text-[#BFC9D9]">
                  <Cpu className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#60A5FA]" />
                  <span>{imp}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 border-t border-[#BFC9D9]/12 pt-6">
            <Link
              href={`/enquiry?project=${encodeURIComponent(project.name)}`}
              className="inline-flex items-center gap-2 rounded bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
            >
              Discuss a Similar Project
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/innovation-lab"
              className="inline-flex items-center gap-2 rounded border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-5 py-2.5 text-sm font-medium text-[#00E5FF] hover:bg-[#00E5FF]/20"
            >
              <FlaskConical className="h-4 w-4" />
              Try Related Simulation in Lab
            </Link>
          </div>
        </div>

        {related.length > 0 ? (
          <div className="mt-12">
            <h2 className="font-display text-xl font-semibold text-white">
              Related Projects
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {related.map((rp) => (
                <Link
                  key={rp.slug}
                  href={`/projects/${rp.slug}`}
                  className="ravs-panel ravs-panel-hover rounded-lg p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-semibold text-white">
                      {rp.name}
                    </span>
                    <StatusPill label={rp.status} tone="cyan" />
                  </div>
                  <p className="mt-1 text-xs text-[#BFC9D9]">{rp.tagline}</p>
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
