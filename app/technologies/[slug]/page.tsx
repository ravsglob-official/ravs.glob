import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { PUBLIC_PROJECTS } from "@/data/projects";
import { SOLUTION_CATEGORIES } from "@/data/solutions";
import { getTechnologyBySlug, TECHNOLOGY_NODES } from "@/data/technologies";
import { Breadcrumbs, StatusPill } from "@/components/ui/Primitives";

export function generateStaticParams() {
  return TECHNOLOGY_NODES.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tech = getTechnologyBySlug(slug);
  if (!tech) return { title: "Technology Not Found" };
  return {
    title: tech.name,
    description: tech.description,
  };
}

export default async function TechnologyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tech = getTechnologyBySlug(slug);
  if (!tech) notFound();

  const relatedProjects = PUBLIC_PROJECTS.filter((p) =>
    tech.relatedProjectSlugs.includes(p.slug)
  );
  const relatedSolutions = SOLUTION_CATEGORIES.filter((s) =>
    tech.relatedSolutionSlugs.includes(s.slug)
  );

  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Technologies", href: "/technologies" },
            { label: tech.name },
          ]}
        />

        <div className="ravs-panel rounded-xl p-8">
          <StatusPill label={tech.shortLabel} tone="cyan" />
          <h1 className="mt-4 font-display text-3xl font-bold text-white sm:text-4xl">
            {tech.name}
          </h1>
          <p className="mt-3 text-base text-[#00E5FF]">{tech.tagline}</p>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#BFC9D9]">
            {tech.description}
          </p>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-lg border border-[#BFC9D9]/12 bg-[#05070D]/70 p-5">
              <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-[#00E5FF]">
                Application Areas
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-white/90">
                {tech.applications.map((a) => (
                  <li key={a} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00E5FF]" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-[#BFC9D9]/12 bg-[#05070D]/70 p-5">
              <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-[#00E5FF]">
                Core Capabilities
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {tech.capabilities.map((cap) => (
                  <span
                    key={cap}
                    className="rounded border border-[#2563EB]/40 bg-[#2563EB]/15 px-3 py-1 font-mono text-xs text-[#93C5FD]"
                  >
                    {cap}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={`/enquiry?category=${encodeURIComponent(tech.name)}`}
              className="inline-flex items-center gap-2 rounded bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
            >
              Start a {tech.shortLabel} Project
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/technologies"
              className="rounded border border-[#BFC9D9]/25 px-5 py-2.5 text-sm font-medium text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white"
            >
              Back to 3D Universe
            </Link>
          </div>
        </div>

        {/* Related Solutions & Projects */}
        <div className="mt-12 grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Relevant Services
            </h2>
            <div className="mt-4 space-y-3">
              {relatedSolutions.map((sol) => (
                <Link
                  key={sol.slug}
                  href={`/solutions/${sol.slug}`}
                  className="ravs-panel ravs-panel-hover block rounded-lg p-5"
                >
                  <div className="font-display text-base font-semibold text-white">
                    {sol.title}
                  </div>
                  <p className="mt-1 text-xs text-[#BFC9D9]">{sol.summary}</p>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Related Engineering Projects
            </h2>
            <div className="mt-4 space-y-3">
              {relatedProjects.map((proj) => (
                <Link
                  key={proj.slug}
                  href={`/projects/${proj.slug}`}
                  className="ravs-panel ravs-panel-hover block rounded-lg p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-base font-semibold text-white">
                      {proj.name}
                    </span>
                    <StatusPill label={proj.status} tone="cyan" />
                  </div>
                  <p className="mt-1 text-xs text-[#BFC9D9]">{proj.tagline}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
