import type { Metadata } from "next";
import { isSupabaseServiceConfigured, readDatabase } from "@/lib/database/store";
import { getPublicProjectsFromDb } from "@/lib/database/supabase-repo";
import ProjectsBrowser from "@/components/sections/ProjectsBrowser";
import { Breadcrumbs, SectionHeader } from "@/components/ui/Primitives";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Explore RAVS TECH engineering projects across multi-agent AI, industrial IoT, smart cities, embedded cooling, brake monitoring, OCR verification, voice automation, financial analytics and digital twins.",
};

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const allProjects = isSupabaseServiceConfigured()
    ? await getPublicProjectsFromDb()
    : readDatabase().publicProjects;
  const published = allProjects.filter((p) => p.publishStatus === "published");

  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Projects" }]}
        />
        <SectionHeader
          eyebrow="Interactive Project Portfolio"
          title="Engineering Initiatives, Prototypes & Systems"
          description="Only approved public entries are displayed here. Ongoing research and prototype projects are clearly labeled with their current engineering stage."
        />
        <div className="mt-10">
          <ProjectsBrowser projects={published} />
        </div>
      </div>
    </div>
  );
}
