import { NextRequest, NextResponse } from "next/server";
import { isSupabaseServiceConfigured, readDatabase } from "@/lib/database/store";
import { getPublicProjectsFromDb } from "@/lib/database/supabase-repo";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim().toLowerCase();
  const domain = (searchParams.get("domain") || "").trim().toLowerCase();
  const status = (searchParams.get("status") || "").trim().toLowerCase();

  const allProjects = isSupabaseServiceConfigured()
    ? await getPublicProjectsFromDb()
    : readDatabase().publicProjects;
  const published = allProjects.filter((p) => p.publishStatus === "published");

  const filtered = published.filter((project) => {
    const matchesQuery =
      !query ||
      project.name.toLowerCase().includes(query) ||
      project.description.toLowerCase().includes(query) ||
      project.technologyDomains.some((d) => d.toLowerCase().includes(query)) ||
      project.technologyStack.some((s) => s.toLowerCase().includes(query));

    const matchesDomain =
      !domain ||
      domain === "all" ||
      project.technologyDomains.some((d) => d.toLowerCase().includes(domain));

    const matchesStatus =
      !status || status === "all" || project.status.toLowerCase() === status;

    return matchesQuery && matchesDomain && matchesStatus;
  });

  return NextResponse.json({
    count: filtered.length,
    projects: filtered,
  });
}
