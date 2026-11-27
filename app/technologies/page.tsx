import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TECHNOLOGY_NODES } from "@/data/technologies";
import TechnologyUniverseClient from "@/components/three/TechnologyUniverseClient";
import { Breadcrumbs, SectionHeader } from "@/components/ui/Primitives";

export const metadata: Metadata = {
  title: "Technologies",
  description:
    "Explore the interactive 3D RAVS TECH Technology Universe spanning AI, Machine Learning, Robotics, Industrial Automation, IoT, Embedded Systems, Software Engineering, Digital Twins, Computer Vision and R&D.",
};

export default function TechnologiesPage() {
  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Technologies" }]}
        />
        <SectionHeader
          eyebrow="Interactive 3D Technology Universe"
          title="Ten Interconnected Engineering Domains"
          description="Select any node orbiting the RAVS TECH Intelligence Core to inspect capabilities, applications, related solutions and engineering projects — or switch to the accessible 2D directory."
        />

        <div className="mt-10">
          <TechnologyUniverseClient />
        </div>

        <div className="ravs-divider my-16" />

        <SectionHeader
          eyebrow="Complete Technology Directory"
          title="Explore Every Domain in Detail"
        />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TECHNOLOGY_NODES.map((tech) => (
            <Link
              key={tech.slug}
              href={`/technologies/${tech.slug}`}
              className="ravs-panel ravs-panel-hover flex flex-col justify-between rounded-lg p-6"
            >
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#00E5FF]">
                  {tech.shortLabel}
                </div>
                <h3 className="mt-2 font-display text-lg font-semibold text-white">
                  {tech.name}
                </h3>
                <p className="mt-2 text-sm text-[#BFC9D9]">{tech.description}</p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs text-[#00E5FF]">
                Inspect Domain <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
