import type { MetadataRoute } from "next";
import { PUBLIC_PROJECTS } from "@/data/projects";
import { SOLUTION_CATEGORIES } from "@/data/solutions";
import { TECHNOLOGY_NODES } from "@/data/technologies";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/$/,
    ""
  );
  const now = new Date();

  const staticRoutes = [
    "",
    "/about",
    "/technologies",
    "/solutions",
    "/projects",
    "/innovation-lab",
    "/leadership",
    "/contact",
    "/enquiry",
    "/track",
    "/privacy",
    "/terms",
  ].map((route) => ({
    url: `${base}${route}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1 : 0.8,
  }));

  const techRoutes = TECHNOLOGY_NODES.map((t) => ({
    url: `${base}/technologies/${t.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const solutionRoutes = SOLUTION_CATEGORIES.map((s) => ({
    url: `${base}/solutions/${s.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.75,
  }));

  const projectRoutes = PUBLIC_PROJECTS.filter(
    (p) => p.publishStatus === "published"
  ).map((p) => ({
    url: `${base}/projects/${p.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.75,
  }));

  return [...staticRoutes, ...techRoutes, ...solutionRoutes, ...projectRoutes];
}
