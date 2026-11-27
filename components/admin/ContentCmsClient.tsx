"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  AuthenticatedExecutive,
  CompanySettingsRecord,
  ProjectStatus,
  PublicProject,
  PublishStatus,
  SolutionCategory,
} from "@/types";
import AdminShell from "@/components/admin/AdminShell";
import { StatusPill } from "@/components/ui/Primitives";

export default function ContentCmsClient({
  executive,
}: {
  executive: AuthenticatedExecutive;
}) {
  const [projects, setProjects] = useState<PublicProject[]>([]);
  const [services, setServices] = useState<SolutionCategory[]>([]);
  const [settings, setSettings] = useState<CompanySettingsRecord | null>(null);
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/content");
    if (res.ok) {
      const data = await res.json();
      setProjects(data.publicProjects);
      setServices(data.services);
      setSettings(data.companySettings);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateProject = async (
    slug: string,
    patch: { status?: ProjectStatus; publishStatus?: PublishStatus }
  ) => {
    await fetch("/api/admin/content", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target: "project", slug, ...patch }),
    });
    await load();
  };

  const updateService = async (slug: string, publishStatus: PublishStatus) => {
    await fetch("/api/admin/content", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target: "service", slug, publishStatus }),
    });
    await load();
  };

  const createAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    await fetch("/api/admin/content", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        target: "announcement",
        title: annTitle.trim(),
        bodyText: annBody.trim(),
        publishStatus: "draft",
      }),
    });
    setAnnTitle("");
    setAnnBody("");
    await load();
  };

  return (
    <AdminShell
      executive={executive}
      title="Website Content Management (CMS)"
      subtitle="Manage public portfolio publication approval (Draft / Published / Archived), services and announcements. Internal client projects remain strictly separated."
    >
      <div className="space-y-6">
        {/* Public Portfolio Entries */}
        <div className="ravs-panel rounded-xl p-5">
          <h2 className="font-display text-base font-semibold text-white">
            Public Project Showcase Entries
          </h2>
          <p className="mt-1 text-xs text-[#BFC9D9]">
            Requires explicit publication approval. Switch visibility to Draft or Archived to hide any entry immediately.
          </p>
          <div className="mt-4 space-y-2.5">
            {projects.map((p) => (
              <div
                key={p.slug}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#BFC9D9]/12 bg-[#05070D] p-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-white">{p.name}</div>
                  <div className="text-[11px] text-[#BFC9D9]">{p.tagline}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={p.status}
                    onChange={(e) =>
                      updateProject(p.slug, { status: e.target.value as ProjectStatus })
                    }
                    className="rounded border border-[#BFC9D9]/20 bg-[#0B1220] px-2 py-1 text-xs text-white"
                  >
                    {(["Concept", "Research", "Under Development", "Prototype", "Testing", "Completed"] as const).map(
                      (st) => (
                        <option key={st} value={st}>{st}</option>
                      )
                    )}
                  </select>
                  <select
                    value={p.publishStatus}
                    onChange={(e) =>
                      updateProject(p.slug, {
                        publishStatus: e.target.value as PublishStatus,
                      })
                    }
                    className="rounded border border-[#00E5FF]/35 bg-[#0B1220] px-2 py-1 font-mono text-xs text-[#00E5FF]"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Service Categories */}
        <div className="ravs-panel rounded-xl p-5">
          <h2 className="font-display text-base font-semibold text-white">
            Public Service Categories
          </h2>
          <div className="mt-4 grid gap-2.5 md:grid-cols-2">
            {services.map((s) => (
              <div
                key={s.slug}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#BFC9D9]/12 bg-[#05070D] p-3 text-xs"
              >
                <span className="font-medium text-white">{s.shortTitle}</span>
                <select
                  value={s.status}
                  onChange={(e) =>
                    updateService(s.slug, e.target.value as PublishStatus)
                  }
                  className="rounded border border-[#BFC9D9]/20 bg-[#0B1220] px-2 py-1 font-mono text-xs text-white"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            ))}
          </div>
        </div>

        {/* Announcements */}
        <div className="ravs-panel rounded-xl p-5">
          <h2 className="font-display text-base font-semibold text-white">
            Company Announcements
          </h2>
          <form onSubmit={createAnnouncement} className="mt-3 grid gap-2 sm:grid-cols-12 text-xs">
            <input
              required
              placeholder="Announcement title"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              className="sm:col-span-4 rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
            />
            <input
              required
              placeholder="Announcement text"
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              className="sm:col-span-6 rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
            />
            <button
              type="submit"
              className="sm:col-span-2 rounded bg-[#2563EB] py-2 font-semibold text-white"
            >
              Add Draft
            </button>
          </form>
          <div className="mt-4 space-y-2 text-xs">
            {settings?.announcements.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded border border-[#BFC9D9]/12 bg-[#05070D] p-3"
              >
                <div>
                  <div className="font-semibold text-white">{a.title}</div>
                  <div className="text-[#BFC9D9]">{a.body}</div>
                </div>
                <StatusPill
                  label={a.status}
                  tone={a.status === "published" ? "emerald" : "amber"}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
