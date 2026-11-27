import Link from "next/link";
import {
  ArrowRight,
  Cpu,
  FlaskConical,
  Layers,
  ShieldCheck,
  Users,
} from "lucide-react";
import { COMPANY_INFO, OFFICIAL_EXECUTIVES } from "@/config/company";
import { PUBLIC_PROJECTS } from "@/data/projects";
import { SOLUTION_CATEGORIES } from "@/data/solutions";
import { TECHNOLOGY_NODES } from "@/data/technologies";
import CinematicIntro from "@/components/sections/CinematicIntro";
import HomeHero from "@/components/sections/HomeHero";
import ProcessTimeline from "@/components/sections/ProcessTimeline";
import { SectionHeader, StatusPill } from "@/components/ui/Primitives";

export default function HomePage() {
  const featuredProjects = PUBLIC_PROJECTS.slice(0, 6);

  return (
    <>
      <CinematicIntro />
      <HomeHero />

      {/* Technology Domains Bento Preview */}
      <section className="border-t border-[#BFC9D9]/10 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeader
              eyebrow="Technology Ecosystem"
              title="Multidisciplinary Engineering Domains"
              description="Explore our interconnected software, AI, robotics, embedded systems and digital twin capabilities inside the interactive 3D Technology Universe."
            />
            <Link
              href="/technologies"
              className="inline-flex shrink-0 items-center gap-2 rounded border border-[#00E5FF]/35 bg-[#00E5FF]/10 px-4 py-2 text-xs font-semibold text-[#00E5FF] transition hover:bg-[#00E5FF]/20"
            >
              Open 3D Technology Universe
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {TECHNOLOGY_NODES.map((tech) => (
              <Link
                key={tech.slug}
                href={`/technologies/${tech.slug}`}
                className="ravs-panel ravs-panel-hover group flex flex-col justify-between rounded-lg p-5"
              >
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00E5FF]">
                    {tech.shortLabel}
                  </div>
                  <h3 className="mt-2 font-display text-base font-semibold text-white group-hover:text-[#00E5FF]">
                    {tech.name}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#BFC9D9]">
                    {tech.tagline}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 font-mono text-[11px] text-[#60A5FA]">
                  Inspect <ArrowRight className="h-3 w-3" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Solutions Overview */}
      <section className="border-t border-[#BFC9D9]/10 bg-[#0B1220]/45 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeader
              eyebrow="Engineering Solutions"
              title="Practical Systems Built From Concept to Prototype"
              description="Dedicated engineering service lines uniting software architecture, AI workflows, embedded hardware and physical product prototyping."
            />
            <Link
              href="/solutions"
              className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold text-[#00E5FF] hover:underline"
            >
              Explore All 8 Solution Categories <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {SOLUTION_CATEGORIES.map((solution) => (
              <Link
                key={solution.slug}
                href={`/solutions/${solution.slug}`}
                className="ravs-panel ravs-panel-hover flex flex-col justify-between rounded-lg p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Layers className="h-5 w-5 text-[#00E5FF]" />
                    <span className="font-mono text-[10px] text-[#BFC9D9]/70">
                      {solution.offerings.length} Capabilities
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-white">
                    {solution.shortTitle}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#BFC9D9]">
                    {solution.summary}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-[#BFC9D9]/10 pt-3 font-mono text-[11px] text-[#00E5FF]">
                  <span>View Solution</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Engineering Project Showcase */}
      <section className="border-t border-[#BFC9D9]/10 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeader
              eyebrow="Engineering Portfolio"
              title="Active Research, Prototypes & Systems"
              description="Transparent status reporting across our multi-agent AI, industrial IoT, smart city, embedded thermal and digital twin initiatives."
            />
            <Link
              href="/projects"
              className="inline-flex shrink-0 items-center gap-2 rounded border border-[#BFC9D9]/25 px-4 py-2 text-xs font-medium text-white transition hover:border-[#00E5FF] hover:text-[#00E5FF]"
            >
              View Full Portfolio ({PUBLIC_PROJECTS.length})
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featuredProjects.map((project) => (
              <Link
                key={project.slug}
                href={`/projects/${project.slug}`}
                className="ravs-panel ravs-panel-hover flex flex-col justify-between rounded-lg p-6"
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
                    <Cpu className="h-4 w-4 text-[#BFC9D9]/60" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-semibold text-white">
                    {project.name}
                  </h3>
                  <p className="mt-1 font-mono text-[11px] text-[#00E5FF]">
                    {project.tagline}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#BFC9D9]">
                    {project.description}
                  </p>
                </div>
                <div className="mt-5 flex flex-wrap gap-1.5 border-t border-[#BFC9D9]/10 pt-4">
                  {project.technologyDomains.slice(0, 3).map((d) => (
                    <span
                      key={d}
                      className="rounded border border-[#BFC9D9]/15 bg-[#05070D] px-2 py-0.5 font-mono text-[10px] text-[#BFC9D9]"
                    >
                      {d}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Innovation Lab Banner */}
      <section className="border-t border-[#BFC9D9]/10 bg-[#0B1220]/50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="ravs-panel flex flex-col items-start justify-between gap-6 rounded-xl border-[#00E5FF]/25 p-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-[#00E5FF]">
                <FlaskConical className="h-4 w-4" />
                Interactive Engineering Playground
              </div>
              <h2 className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">
                RAVS Innovation Lab — 6 Live Interactive Simulations
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#BFC9D9]">
                Experiment directly with our Neural Network Explorer, Smart City
                Control Centre, Industrial Machine Digital Twin, Multi-Agent AI
                Decision Workflow, Intelligent Cooling System and Brake
                Temperature Monitor. All public demonstrations are clearly
                labeled simulations.
              </p>
            </div>
            <Link
              href="/innovation-lab"
              className="inline-flex shrink-0 items-center gap-2 rounded bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
            >
              Launch Innovation Lab
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 9-Step Engineering Process */}
      <section className="border-t border-[#BFC9D9]/10 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Project Development Process"
            title="Nine Stages of Disciplined Engineering Execution"
            description="Every engagement follows a transparent nine-stage lifecycle from requirement analysis through validation and iterative support."
          />
          <div className="mt-10">
            <ProcessTimeline />
          </div>
        </div>
      </section>

      {/* Five Co-Founders Preview */}
      <section className="border-t border-[#BFC9D9]/10 bg-[#0B1220]/45 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeader
              eyebrow="Executive Leadership"
              title={COMPANY_INFO.secondaryTagline}
              description={COMPANY_INFO.leadershipSupportingText}
            />
            <Link
              href="/leadership"
              className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold text-[#00E5FF] hover:underline"
            >
              Explore Interactive Leadership Network <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {OFFICIAL_EXECUTIVES.map((exec) => (
              <Link
                key={exec.id}
                href="/leadership"
                className="ravs-panel ravs-panel-hover flex flex-col items-start rounded-lg p-5"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-md border border-[#00E5FF]/40 bg-[#05070D] font-display text-sm font-bold text-[#00E5FF]">
                  {exec.initials}
                </div>
                <div className="mt-4 font-mono text-[10px] uppercase tracking-wider text-[#00E5FF]">
                  Co-Founder · {exec.roleCode}
                </div>
                <h3 className="mt-1 font-display text-sm font-semibold text-white">
                  {exec.name}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#BFC9D9]">
                  {exec.department}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t border-[#BFC9D9]/10 py-20">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.22em] text-[#00E5FF]">
            <ShieldCheck className="h-4 w-4" />
            RAVS CONNECT · Unified Client Intake
          </div>
          <h2 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
            Ready to Transform an Idea Into Practical Engineering?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#BFC9D9]">
            Submit your project requirements once through RAVS CONNECT. Our
            leadership reviews every submission collaboratively with a unique
            enquiry reference and secure progress tracking.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/enquiry"
              className="inline-flex items-center gap-2 rounded bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
            >
              Start a Project Enquiry
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded border border-[#BFC9D9]/25 px-6 py-3 text-sm font-medium text-[#BFC9D9] transition hover:border-[#00E5FF] hover:text-white"
            >
              <Users className="h-4 w-4 text-[#00E5FF]" />
              Contact RAVS TECH
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
