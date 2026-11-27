import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowRight, CheckCircle2 } from "lucide-react";
import { PUBLIC_PROJECTS } from "@/data/projects";
import { getSolutionBySlug, SOLUTION_CATEGORIES } from "@/data/solutions";
import { Breadcrumbs, StatusPill } from "@/components/ui/Primitives";

export function generateStaticParams() {
  return SOLUTION_CATEGORIES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const sol = getSolutionBySlug(slug);
  if (!sol) return { title: "Solution Not Found" };
  return {
    title: sol.title,
    description: sol.summary,
  };
}

export default async function SolutionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const sol = getSolutionBySlug(slug);
  if (!sol) notFound();

  const relatedProjects = PUBLIC_PROJECTS.filter((p) =>
    sol.relatedProjectSlugs.includes(p.slug)
  );

  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Solutions", href: "/solutions" },
            { label: sol.shortTitle },
          ]}
        />

        <div className="ravs-panel rounded-xl p-8">
          <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#00E5FF]">
            RAVS TECH Solution Domain
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
            {sol.title}
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#BFC9D9]">
            {sol.detailedExplanation}
          </p>

          {sol.disclaimer ? (
            <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-amber-400/35 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>{sol.disclaimer}</span>
            </div>
          ) : null}

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-lg border border-[#BFC9D9]/12 bg-[#05070D]/70 p-5">
              <h2 className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
                Core Offerings
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-white/95">
                {sol.offerings.map((o) => (
                  <li key={o} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00E5FF]" />
                    <span>{o}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-[#BFC9D9]/12 bg-[#05070D]/70 p-5">
              <h2 className="font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
                Application Areas
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-[#BFC9D9]">
                {sol.applications.map((a) => (
                  <li key={a} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
              <h3 className="mt-6 font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
                Relevant Technologies
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {sol.technologies.map((t) => (
                  <span
                    key={t}
                    className="rounded border border-[#BFC9D9]/20 bg-[#0B1220] px-2.5 py-1 font-mono text-[11px] text-[#BFC9D9]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={`/enquiry?category=${encodeURIComponent(sol.shortTitle)}`}
              className="inline-flex items-center gap-2 rounded bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
            >
              Start a Project Enquiry
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/solutions"
              className="rounded border border-[#BFC9D9]/25 px-5 py-2.5 text-sm font-medium text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white"
            >
              All Solutions
            </Link>
          </div>
        </div>

        {relatedProjects.length > 0 ? (
          <div className="mt-12">
            <h2 className="font-display text-xl font-semibold text-white">
              Related Engineering Projects
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {relatedProjects.map((p) => (
                <Link
                  key={p.slug}
                  href={`/projects/${p.slug}`}
                  className="ravs-panel ravs-panel-hover rounded-lg p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-semibold text-white">
                      {p.name}
                    </span>
                    <StatusPill label={p.status} tone="cyan" />
                  </div>
                  <p className="mt-1 text-xs text-[#00E5FF]">{p.tagline}</p>
                  <p className="mt-2 text-xs text-[#BFC9D9]">{p.description}</p>
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
