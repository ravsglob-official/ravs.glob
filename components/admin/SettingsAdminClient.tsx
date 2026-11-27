"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Save } from "lucide-react";
import type { AuthenticatedExecutive, CompanySettingsRecord } from "@/types";
import AdminShell from "@/components/admin/AdminShell";
import { StatusPill } from "@/components/ui/Primitives";

export default function SettingsAdminClient({
  executive,
}: {
  executive: AuthenticatedExecutive;
}) {
  const [settings, setSettings] = useState<CompanySettingsRecord | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.settings) setSettings(d.settings);
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSavedMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      setSavedMsg("Company and executive configuration updated successfully.");
    }
  };

  return (
    <AdminShell
      executive={executive}
      title="Platform & Leadership Settings"
      subtitle="Centralized company configuration, editable executive designations/responsibilities and founder approval flags."
    >
      {settings ? (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="ravs-panel space-y-4 rounded-xl p-6 text-xs">
            <h2 className="font-display text-base font-semibold text-white">
              Company Identity Configuration
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-mono text-[11px] text-[#BFC9D9]">
                  Primary Tagline
                </label>
                <input
                  value={settings.primaryTagline}
                  onChange={(e) =>
                    setSettings({ ...settings, primaryTagline: e.target.value })
                  }
                  className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] text-[#BFC9D9]">
                  Secondary Tagline
                </label>
                <input
                  value={settings.secondaryTagline}
                  onChange={(e) =>
                    setSettings({ ...settings, secondaryTagline: e.target.value })
                  }
                  className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                />
              </div>
            </div>
            <div>
              <label className="block font-mono text-[11px] text-[#BFC9D9]">
                Official Company Description
              </label>
              <textarea
                rows={3}
                value={settings.description}
                onChange={(e) =>
                  setSettings({ ...settings, description: e.target.value })
                }
                className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
              />
            </div>
          </div>

          <div className="ravs-panel space-y-4 rounded-xl p-6 text-xs">
            <h2 className="font-display text-base font-semibold text-white">
              Executive Leadership Designations (5 Co-Founders)
            </h2>
            <p className="text-[#BFC9D9]">
              CSMO, CEMO and CFOO titles are flagged as pending final founder confirmation before public deployment.
            </p>
            <div className="space-y-3">
              {settings.executives.map((exec, idx) => (
                <div
                  key={exec.id}
                  className="rounded-lg border border-[#BFC9D9]/12 bg-[#05070D] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-white">
                      {exec.name} ({exec.roleCode})
                    </span>
                    <StatusPill
                      label={
                        exec.titleApprovalPending
                          ? "Title Pending Founder Approval"
                          : "Approved"
                      }
                      tone={exec.titleApprovalPending ? "amber" : "emerald"}
                    />
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block font-mono text-[10px] text-[#BFC9D9]">
                        Editable Designation
                      </label>
                      <input
                        value={exec.designation}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            executives: settings.executives.map((item, i) =>
                              i === idx ? { ...item, designation: e.target.value } : item
                            ),
                          })
                        }
                        className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#0B1220] px-3 py-1.5 text-white"
                      />
                    </div>
                    <div className="flex items-end">
                      <label className="inline-flex items-center gap-2 text-xs text-[#BFC9D9]">
                        <input
                          type="checkbox"
                          checked={!exec.titleApprovalPending}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              executives: settings.executives.map((item, i) =>
                                i === idx
                                  ? { ...item, titleApprovalPending: !e.target.checked }
                                  : item
                              ),
                            })
                          }
                          className="accent-[#00E5FF]"
                        />
                        Mark executive title approved by founders
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {savedMsg ? (
            <div className="flex items-center gap-2 rounded border border-emerald-400/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              {savedMsg}
            </div>
          ) : null}

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            <Save className="h-4 w-4" /> Save Configuration
          </button>
        </form>
      ) : (
        <div className="ravs-panel rounded-xl p-8 font-mono text-xs text-[#00E5FF]">
          Loading settings...
        </div>
      )}
    </AdminShell>
  );
}
