"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Briefcase,
  CheckCircle2,
  KeyRound,
  MessageSquare,
  ShieldCheck,
  Users,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { StatusPill } from "@/components/ui/Primitives";
import type {
  AuthenticatedExecutive,
  EnquiryRecord,
  InternalProjectRecord,
  NotificationJobRecord,
} from "@/types";

export default function CoFounderPortalClient({
  executive,
}: {
  executive: AuthenticatedExecutive;
}) {
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [projects, setProjects] = useState<InternalProjectRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationJobRecord[]>([]);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwdMessage, setPwdMessage] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const perms = executive.permissions;

  useEffect(() => {
    const loadPermitted = async () => {
      if (perms?.manageEnquiries) {
        const res = await fetch("/api/admin/enquiries");
        if (res.ok) {
          const data = await res.json();
          setEnquiries(data.enquiries || []);
        }
      }
      if (perms?.manageProjects) {
        const res = await fetch("/api/admin/projects");
        if (res.ok) {
          const data = await res.json();
          setProjects(data.projects || []);
        }
      }
      if (perms?.viewNotifications) {
        const res = await fetch("/api/admin/notifications");
        if (res.ok) {
          const data = await res.json();
          setNotifications(data.jobs || []);
        }
      }
    };
    loadPermitted();
  }, [perms?.manageEnquiries, perms?.manageProjects, perms?.viewNotifications]);

  const assignedEnquiries = enquiries.filter(
    (e) =>
      e.assignedExecutiveId === executive.executiveProfileId ||
      (e.assignedExecutiveName &&
        e.assignedExecutiveName.toLowerCase() === executive.name.toLowerCase())
  );

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMessage(null);
    if (newPassword.length < 8) {
      setPwdMessage({ tone: "err", text: "New password must be at least 8 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdMessage({ tone: "err", text: "Passwords do not match." });
      return;
    }
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setPwdMessage({ tone: "err", text: data.error || "Password update failed." });
    } else {
      setPwdMessage({ tone: "ok", text: "Password updated successfully." });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  return (
    <AdminShell
      executive={executive}
      title={`Welcome, ${executive.name}`}
      subtitle={`${executive.designation} · Personalized Co-Founder Workspace`}
    >
      <div className="space-y-6">
        {/* Authorized Modules Summary */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="ravs-panel rounded-xl p-4">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#BFC9D9]">
              Assigned Enquiries
            </div>
            <div className="mt-2 font-display text-2xl font-bold text-[#00E5FF]">
              {assignedEnquiries.length}
            </div>
          </div>
          {perms?.manageEnquiries ? (
            <div className="ravs-panel rounded-xl p-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#BFC9D9]">
                Total Accessible Enquiries
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-white">
                {enquiries.length}
              </div>
            </div>
          ) : null}
          {perms?.manageProjects ? (
            <div className="ravs-panel rounded-xl p-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#BFC9D9]">
                Permitted Projects
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-emerald-300">
                {projects.length}
              </div>
            </div>
          ) : null}
          {perms?.viewNotifications ? (
            <div className="ravs-panel rounded-xl p-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#BFC9D9]">
                Notification Records
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-[#93C5FD]">
                {notifications.length}
              </div>
            </div>
          ) : null}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Assigned Enquiries */}
          {perms?.manageEnquiries ? (
            <div className="ravs-panel rounded-xl p-5 lg:col-span-7">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#00E5FF]" />
                  <h2 className="font-display text-base font-semibold text-white">
                    Your Assigned Enquiries
                  </h2>
                </div>
                <Link
                  href="/admin/enquiries"
                  className="font-mono text-xs text-[#00E5FF] hover:underline"
                >
                  Open All Enquiries →
                </Link>
              </div>

              <div className="mt-4 space-y-2.5">
                {assignedEnquiries.length === 0 ? (
                  <p className="text-xs text-[#BFC9D9]">
                    No enquiries are directly assigned to you yet.
                  </p>
                ) : (
                  assignedEnquiries.slice(0, 8).map((enq) => (
                    <Link
                      key={enq.id}
                      href={`/admin/enquiries/${enq.id}`}
                      className="flex items-center justify-between rounded-lg border border-[#BFC9D9]/12 bg-[#05070D] p-3 transition hover:border-[#00E5FF]/40"
                    >
                      <div>
                        <div className="font-mono text-[10px] text-[#00E5FF]">
                          {enq.referenceId}
                        </div>
                        <div className="text-xs font-semibold text-white">
                          {enq.projectTitle}
                        </div>
                        <div className="text-[11px] text-[#BFC9D9]">
                          {enq.clientName} · {enq.category}
                        </div>
                      </div>
                      <StatusPill label={enq.stage} tone="cyan" />
                    </Link>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="ravs-panel rounded-xl p-5 lg:col-span-7">
              <div className="flex items-center gap-2 text-[#00E5FF]">
                <ShieldCheck className="h-4 w-4" />
                <h2 className="font-display text-base font-semibold text-white">
                  Permitted Access Overview
                </h2>
              </div>
              <p className="mt-2 text-xs text-[#BFC9D9]">
                Your account currently has view-only dashboard access. Contact a
                SUPER_ADMIN to enable Enquiry or Project modules.
              </p>
            </div>
          )}

          {/* Profile Settings & Password Management */}
          <div className="ravs-panel rounded-xl p-5 lg:col-span-5">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#00E5FF]" />
              <h2 className="font-display text-base font-semibold text-white">
                Account Security & Password
              </h2>
            </div>
            <div className="mt-3 rounded-lg border border-[#BFC9D9]/12 bg-[#05070D] p-3 text-xs">
              <div className="text-white font-medium">{executive.name}</div>
              <div className="text-[#BFC9D9]">{executive.email}</div>
              <div className="mt-1 font-mono text-[10px] text-[#00E5FF]">
                Role: {executive.systemRole || executive.role}
              </div>
            </div>

            <form onSubmit={handlePasswordUpdate} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                />
              </div>

              {pwdMessage ? (
                <div
                  className={`rounded border p-2.5 text-xs ${
                    pwdMessage.tone === "ok"
                      ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-200"
                      : "border-rose-400/35 bg-rose-500/10 text-rose-200"
                  }`}
                >
                  {pwdMessage.text}
                </div>
              ) : null}

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded bg-[#2563EB] py-2 font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Update Password
              </button>
            </form>
          </div>
        </div>

        {/* Permitted Quick Links */}
        <div className="grid gap-4 sm:grid-cols-3">
          {perms?.manageEnquiries ? (
            <Link
              href="/admin/inbox"
              className="ravs-panel ravs-panel-hover flex items-center gap-3 rounded-xl p-4"
            >
              <MessageSquare className="h-5 w-5 text-[#00E5FF]" />
              <div>
                <div className="text-xs font-semibold text-white">Client Inbox</div>
                <div className="text-[11px] text-[#BFC9D9]">Respond to authorized enquiries</div>
              </div>
            </Link>
          ) : null}
          {perms?.manageProjects ? (
            <Link
              href="/admin/projects"
              className="ravs-panel ravs-panel-hover flex items-center gap-3 rounded-xl p-4"
            >
              <Briefcase className="h-5 w-5 text-[#00E5FF]" />
              <div>
                <div className="text-xs font-semibold text-white">Permitted Projects</div>
                <div className="text-[11px] text-[#BFC9D9]">Review milestones & tasks</div>
              </div>
            </Link>
          ) : null}
          {perms?.viewNotifications ? (
            <Link
              href="/admin/notifications"
              className="ravs-panel ravs-panel-hover flex items-center gap-3 rounded-xl p-4"
            >
              <Bell className="h-5 w-5 text-[#00E5FF]" />
              <div>
                <div className="text-xs font-semibold text-white">Notifications</div>
                <div className="text-[11px] text-[#BFC9D9]">Track delivery statuses</div>
              </div>
            </Link>
          ) : null}
        </div>
      </div>
    </AdminShell>
  );
}
