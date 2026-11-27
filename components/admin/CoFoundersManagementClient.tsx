"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Crown,
  Edit3,
  Eye,
  KeyRound,
  Plus,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserMinus,
  X,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { StatusPill } from "@/components/ui/Primitives";
import type {
  AccountStatus,
  AuthenticatedExecutive,
  ExecutiveProfile,
  PublicAdminUser,
  SystemRole,
  UserPermissions,
} from "@/types";

const EMPTY_PERMISSIONS: UserPermissions = {
  viewDashboard: true,
  manageEnquiries: true,
  manageProjects: true,
  manageCoFounders: false,
  manageUsers: false,
  viewNotifications: true,
  viewActivityLogs: false,
  manageSettings: false,
};

const PERMISSION_LABELS: { key: keyof UserPermissions; label: string }[] = [
  { key: "viewDashboard", label: "View Dashboard Access" },
  { key: "manageEnquiries", label: "Enquiry Management Access" },
  { key: "manageProjects", label: "Project Management Access" },
  { key: "viewNotifications", label: "Notification Access" },
  { key: "manageCoFounders", label: "Manage Co-Founders" },
  { key: "manageUsers", label: "Manage User Accounts" },
  { key: "viewActivityLogs", label: "View Activity Logs" },
  { key: "manageSettings", label: "Manage Settings" },
];

export default function CoFoundersManagementClient({
  executive,
  initialTab = "cofounders",
}: {
  executive: AuthenticatedExecutive;
  initialTab?: "cofounders" | "users";
}) {
  const [activeTab, setActiveTab] = useState<"cofounders" | "users">(initialTab);
  const [executives, setExecutives] = useState<ExecutiveProfile[]>([]);
  const [users, setUsers] = useState<PublicAdminUser[]>([]);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
    tempPassword?: string;
  } | null>(null);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<PublicAdminUser | null>(null);
  const [viewingProfile, setViewingProfile] = useState<ExecutiveProfile | null>(null);
  const [editingProfile, setEditingProfile] = useState<ExecutiveProfile | null>(null);
  const [deletingUser, setDeletingUser] = useState<PublicAdminUser | null>(null);
  const [deletePermanent, setDeletePermanent] = useState(false);
  const [deleteHidePublic, setDeleteHidePublic] = useState(true);
  const [deleteConfirmName, setDeleteConfirmName] = useState("");

  // Create form state
  const [form, setForm] = useState({
    fullName: "",
    username: "",
    email: "",
    phone: "",
    executiveDesignation: "",
    department: "",
    role: "CO_FOUNDER" as SystemRole,
    status: "ACTIVE" as AccountStatus,
    biography: "",
    responsibilitiesText: "",
    technicalSkillsText: "",
    linkedinUrl: "",
    profilePhotoUrl: "",
    displayOrder: 6,
    showOnPublicLeadership: true,
    showInSolarSystem: true,
    useGeneratedTempPassword: false,
    permissions: { ...EMPTY_PERMISSIONS },
  });

  // Edit user form state
  const [editForm, setEditForm] = useState({
    fullName: "",
    username: "",
    email: "",
    phone: "",
    executiveDesignation: "",
    department: "",
    role: "CO_FOUNDER" as SystemRole,
    status: "ACTIVE" as AccountStatus,
    biography: "",
    responsibilitiesText: "",
    profilePhotoUrl: "",
    displayOrder: 1,
    showOnPublicLeadership: true,
    showInSolarSystem: true,
    permissions: { ...EMPTY_PERMISSIONS },
  });

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (roleFilter !== "ALL") params.set("role", roleFilter);
    if (statusFilter !== "ALL") params.set("status", statusFilter);

    const res = await fetch(`/api/admin/users?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users || []);
      setExecutives(data.executives || []);
    }
  }, [q, roleFilter, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: form.fullName,
        username: form.username,
        email: form.email,
        phone: form.phone,
        executiveDesignation: form.executiveDesignation,
        department: form.department,
        role: form.role,
        status: form.status === "DELETED" ? "INACTIVE" : form.status,
        biography: form.biography,
        responsibilities: form.responsibilitiesText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        technicalSkills: form.technicalSkillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        linkedinUrl: form.linkedinUrl,
        profilePhotoUrl: form.profilePhotoUrl,
        displayOrder: Number(form.displayOrder) || 6,
        showOnPublicLeadership: form.showOnPublicLeadership,
        showInSolarSystem: form.showInSolarSystem,
        useGeneratedTempPassword: form.useGeneratedTempPassword,
        permissions: form.permissions,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ tone: "error", text: data.error || "Failed to create user." });
      return;
    }
    setShowCreateModal(false);
    setFeedback({
      tone: "success",
      text: data.message || "Co-founder user account created successfully.",
      tempPassword: data.generatedTempPassword,
    });
    setForm({
      fullName: "",
      username: "",
      email: "",
      phone: "",
      executiveDesignation: "",
      department: "",
      role: "CO_FOUNDER",
      status: "ACTIVE",
      biography: "",
      responsibilitiesText: "",
      technicalSkillsText: "",
      linkedinUrl: "",
      profilePhotoUrl: "",
      displayOrder: executives.length + 2,
      showOnPublicLeadership: true,
      showInSolarSystem: true,
      useGeneratedTempPassword: false,
      permissions: { ...EMPTY_PERMISSIONS },
    });
    await load();
  };

  const openEditUser = (user: PublicAdminUser) => {
    const linkedExec = executives.find((e) => e.id === user.executiveProfileId);
    setEditForm({
      fullName: user.fullName,
      username: user.username,
      email: user.email,
      phone: user.phone || "",
      executiveDesignation: user.executiveDesignation,
      department: user.department,
      role: user.role,
      status: user.status,
      biography: linkedExec?.biography || "",
      responsibilitiesText: (linkedExec?.responsibilities || []).join("\n"),
      profilePhotoUrl: linkedExec?.profilePhotoUrl || "",
      displayOrder: linkedExec?.displayOrder ?? 1,
      showOnPublicLeadership: linkedExec?.showOnPublicLeadership ?? true,
      showInSolarSystem: linkedExec?.showInSolarSystem ?? true,
      permissions: { ...user.permissions },
    });
    setEditingUser(user);
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setFeedback(null);
    const res = await fetch(`/api/admin/users/${editingUser.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: editForm.fullName,
        username: editForm.username,
        email: editForm.email,
        phone: editForm.phone,
        executiveDesignation: editForm.executiveDesignation,
        department: editForm.department,
        role: editForm.role,
        status: editForm.status === "DELETED" ? "INACTIVE" : editForm.status,
        biography: editForm.biography,
        responsibilities: editForm.responsibilitiesText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        profilePhotoUrl: editForm.profilePhotoUrl,
        displayOrder: Number(editForm.displayOrder) || 1,
        showOnPublicLeadership: editForm.showOnPublicLeadership,
        showInSolarSystem: editForm.showInSolarSystem,
        permissions: editForm.permissions,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ tone: "error", text: data.error || "Failed to update user." });
      return;
    }
    setEditingUser(null);
    setFeedback({ tone: "success", text: `Updated account '${editForm.username}'.` });
    await load();
  };

  const handleToggleUserStatus = async (user: PublicAdminUser) => {
    const nextStatus = user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ tone: "error", text: data.error || "Status update failed." });
    } else {
      setFeedback({
        tone: "success",
        text: `Account '${user.username}' is now ${nextStatus}.`,
      });
      await load();
    }
  };

  const handleResetPassword = async (user: PublicAdminUser, unique: boolean) => {
    const res = await fetch(`/api/admin/users/${user.id}/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ useGeneratedTempPassword: unique }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ tone: "error", text: data.error || "Password reset failed." });
    } else {
      setFeedback({
        tone: "success",
        text: data.message,
        tempPassword: data.generatedTempPassword,
      });
      await load();
    }
  };

  const handleDeleteConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletingUser) return;
    const res = await fetch(`/api/admin/users/${deletingUser.id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        permanent: deletePermanent,
        hidePublicProfile: deleteHidePublic,
        confirmName: deleteConfirmName,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ tone: "error", text: data.error || "Removal failed." });
      return;
    }
    setDeletingUser(null);
    setDeleteConfirmName("");
    setDeletePermanent(false);
    setFeedback({
      tone: "success",
      text: data.deletedPermanently
        ? `Permanently removed account '${deletingUser.username}'. Historical records were preserved.`
        : `Deactivated account '${deletingUser.username}' and revoked active sessions. Historical records were preserved.`,
    });
    await load();
  };

  const handleSaveLeadershipProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProfile) return;
    const res = await fetch("/api/admin/co-founders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingProfile),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ tone: "error", text: data.error || "Failed to update leadership profile." });
      return;
    }
    setEditingProfile(null);
    setFeedback({
      tone: "success",
      text: `Leadership profile '${editingProfile.name}' updated and synchronized with the public leadership page & solar system.`,
    });
    await load();
  };

  return (
    <AdminShell
      executive={executive}
      title={activeTab === "cofounders" ? "Co-Founder Management" : "User Accounts & RBAC"}
      subtitle="Manage RAVS TECH co-founder profiles, user accounts, role permissions, password resets and dynamic leadership visibility."
    >
      <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="ravs-panel flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("cofounders")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-mono text-xs transition ${
                activeTab === "cofounders"
                  ? "border border-[#00E5FF]/40 bg-[#00E5FF]/15 text-[#00E5FF]"
                  : "border border-[#BFC9D9]/20 text-[#BFC9D9] hover:text-white"
              }`}
            >
              <Crown className="h-3.5 w-3.5" /> Co-Founder Profiles ({executives.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-mono text-xs transition ${
                activeTab === "users"
                  ? "border border-[#00E5FF]/40 bg-[#00E5FF]/15 text-[#00E5FF]"
                  : "border border-[#BFC9D9]/20 text-[#BFC9D9] hover:text-white"
              }`}
            >
              <Shield className="h-3.5 w-3.5" /> User Accounts ({users.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-[#2563EB]/25 transition hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" /> Create New User
          </button>
        </div>

        {/* Feedback Banner */}
        {feedback ? (
          <div
            className={`rounded-xl border p-4 text-xs ${
              feedback.tone === "success"
                ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
                : "border-rose-400/40 bg-rose-500/10 text-rose-200"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium">{feedback.text}</p>
                {feedback.tempPassword ? (
                  <p className="mt-2 font-mono text-[11px] text-amber-200">
                    One-time generated temporary password (copy now — shown once):{" "}
                    <code className="rounded bg-[#05070D] px-2 py-0.5 text-[#00E5FF]">
                      {feedback.tempPassword}
                    </code>
                  </p>
                ) : null}
              </div>
              <button type="button" onClick={() => setFeedback(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : null}

        {/* Co-Founder Profile Cards */}
        {activeTab === "cofounders" ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {executives.map((exec) => (
              <div
                key={exec.id}
                className="ravs-panel flex flex-col justify-between rounded-xl p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#00E5FF]/40 bg-[#05070D] font-display text-sm font-bold text-[#00E5FF]">
                        {exec.initials}
                      </div>
                      <div>
                        <div className="font-mono text-[10px] uppercase tracking-wider text-[#00E5FF]">
                          {exec.roleCode} · Order #{exec.displayOrder ?? "—"}
                        </div>
                        <h3 className="font-display text-base font-bold text-white">
                          {exec.name}
                        </h3>
                        <p className="text-xs text-[#BFC9D9]">{exec.designation}</p>
                      </div>
                    </div>
                    <StatusPill
                      label={exec.isActive === false ? "Inactive" : "Active"}
                      tone={exec.isActive === false ? "rose" : "emerald"}
                    />
                  </div>

                  <p className="mt-3 text-xs text-[#BFC9D9]">{exec.department}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <StatusPill
                      label={
                        exec.showOnPublicLeadership === false
                          ? "Public Hidden"
                          : "Public Visible"
                      }
                      tone={exec.showOnPublicLeadership === false ? "slate" : "cyan"}
                    />
                    <StatusPill
                      label={
                        exec.showInSolarSystem === false
                          ? "Solar Hidden"
                          : "Solar System"
                      }
                      tone={exec.showInSolarSystem === false ? "slate" : "blue"}
                    />
                  </div>
                </div>

                <div className="mt-4 flex gap-2 border-t border-[#BFC9D9]/12 pt-3">
                  <button
                    type="button"
                    onClick={() => setViewingProfile(exec)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-[#BFC9D9]/20 py-1.5 font-mono text-[11px] text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white"
                  >
                    <Eye className="h-3.5 w-3.5" /> View Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProfile({ ...exec })}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-[#00E5FF]/35 bg-[#00E5FF]/10 py-1.5 font-mono text-[11px] text-[#00E5FF] hover:bg-[#00E5FF]/20"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit Profile
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {/* Search & Filter Controls for User Accounts Table */}
        <div className="ravs-panel flex flex-wrap items-center gap-3 rounded-xl p-4">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#BFC9D9]/60" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search users by name, username, email, designation..."
              className="w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] py-2 pl-9 pr-3 text-xs text-white focus:border-[#00E5FF] focus:outline-none"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-xs text-white"
          >
            <option value="ALL">All Roles</option>
            <option value="SUPER_ADMIN">SUPER_ADMIN</option>
            <option value="CO_FOUNDER">CO_FOUNDER</option>
            <option value="VIEWER">VIEWER</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-xs text-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
            <option value="SUSPENDED">SUSPENDED</option>
          </select>
        </div>

        {/* User Accounts Management Table */}
        <div className="ravs-panel overflow-x-auto rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#BFC9D9]/12 bg-[#05070D] font-mono text-[10px] uppercase tracking-wider text-[#BFC9D9]">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Designation & Dept</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Password State</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#BFC9D9]/10">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#BFC9D9]">
                    No matching user accounts found. Click &quot;Create New User&quot; to add a co-founder account.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#0B1220]/70">
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{u.fullName}</div>
                      <div className="font-mono text-[10px] text-[#00E5FF]">@{u.username}</div>
                      <div className="text-[11px] text-[#BFC9D9]">{u.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-white">{u.executiveDesignation}</div>
                      <div className="text-[11px] text-[#BFC9D9]">{u.department}</div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill
                        label={u.role}
                        tone={
                          u.role === "SUPER_ADMIN"
                            ? "cyan"
                            : u.role === "CO_FOUNDER"
                              ? "blue"
                              : "slate"
                        }
                      />
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill
                        label={u.status}
                        tone={u.status === "ACTIVE" ? "emerald" : "rose"}
                      />
                    </td>
                    <td className="px-4 py-3">
                      {u.mustChangePassword ? (
                        <StatusPill label="Change Required" tone="amber" />
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Active
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditUser(u)}
                          title="Edit User & Permissions"
                          className="inline-flex items-center gap-1 rounded border border-[#00E5FF]/35 bg-[#00E5FF]/10 px-2 py-1 font-mono text-[10px] text-[#00E5FF] hover:bg-[#00E5FF]/20"
                        >
                          <Edit3 className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResetPassword(u, false)}
                          title="Reset Password"
                          className="inline-flex items-center gap-1 rounded border border-amber-400/35 bg-amber-500/10 px-2 py-1 font-mono text-[10px] text-amber-300 hover:bg-amber-500/20"
                        >
                          <KeyRound className="h-3 w-3" /> Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleUserStatus(u)}
                          title={u.status === "ACTIVE" ? "Deactivate User" : "Activate User"}
                          className="inline-flex items-center gap-1 rounded border border-[#BFC9D9]/25 px-2 py-1 font-mono text-[10px] text-[#BFC9D9] hover:text-white"
                        >
                          {u.status === "ACTIVE" ? (
                            <>
                              <UserMinus className="h-3 w-3" /> Deactivate
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3 w-3" /> Activate
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeletingUser(u);
                            setDeletePermanent(false);
                            setDeleteConfirmName("");
                          }}
                          title="Delete User"
                          className="inline-flex items-center gap-1 rounded border border-rose-400/35 bg-rose-500/10 px-2 py-1 font-mono text-[10px] text-rose-300 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create New User Modal */}
      {showCreateModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
          <div className="ravs-panel my-8 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-[#BFC9D9]/12 pb-3">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Create New Co-Founder / User Account
                </h2>
                <p className="text-xs text-[#BFC9D9]">
                  New accounts receive a secure server-configured temporary password and must update it on first login.
                </p>
              </div>
              <button type="button" onClick={() => setShowCreateModal(false)}>
                <X className="h-5 w-5 text-[#BFC9D9]" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="mt-5 space-y-4 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Full Name *</label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Username *</label>
                  <input
                    required
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="e.g. rithik.ar"
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Phone Number</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Executive Designation *</label>
                  <input
                    required
                    value={form.executiveDesignation}
                    onChange={(e) => setForm({ ...form, executiveDesignation: e.target.value })}
                    placeholder="Co-Founder & Chief ..."
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Department *</label>
                  <input
                    required
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Role *</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value as SystemRole })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  >
                    <option value="CO_FOUNDER">CO_FOUNDER</option>
                    <option value="VIEWER">VIEWER</option>
                    <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Account Status *</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as AccountStatus })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">LinkedIn Profile</label>
                  <input
                    value={form.linkedinUrl}
                    onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                    placeholder="https://linkedin.com/in/..."
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Leadership Display Order</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={form.displayOrder}
                    onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Professional Biography</label>
                <textarea
                  rows={2}
                  value={form.biography}
                  onChange={(e) => setForm({ ...form, biography: e.target.value })}
                  className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Responsibilities (one per line)</label>
                  <textarea
                    rows={3}
                    value={form.responsibilitiesText}
                    onChange={(e) => setForm({ ...form, responsibilitiesText: e.target.value })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Technical Skills (comma-separated)</label>
                  <textarea
                    rows={3}
                    value={form.technicalSkillsText}
                    onChange={(e) => setForm({ ...form, technicalSkillsText: e.target.value })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
              </div>

              {/* Visibility & Password Options */}
              <div className="rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-3.5 space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#00E5FF]">
                  Leadership Visibility & Credential Provisioning
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="flex items-center gap-2 text-[#E2E8F0]">
                    <input
                      type="checkbox"
                      checked={form.showOnPublicLeadership}
                      onChange={(e) => setForm({ ...form, showOnPublicLeadership: e.target.checked })}
                    />
                    Show on Public Leadership Page
                  </label>
                  <label className="flex items-center gap-2 text-[#E2E8F0]">
                    <input
                      type="checkbox"
                      checked={form.showInSolarSystem}
                      onChange={(e) => setForm({ ...form, showInSolarSystem: e.target.checked })}
                    />
                    Show in Leadership Solar System
                  </label>
                  <label className="flex items-center gap-2 text-amber-200 sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={form.useGeneratedTempPassword}
                      onChange={(e) => setForm({ ...form, useGeneratedTempPassword: e.target.checked })}
                    />
                    Generate unique one-time temporary password (instead of server default)
                  </label>
                </div>
              </div>

              {/* Granular Permissions */}
              <div className="rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-3.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#00E5FF]">
                  Module Permissions
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {PERMISSION_LABELS.map((perm) => (
                    <label key={perm.key} className="flex items-center gap-2 text-[#E2E8F0]">
                      <input
                        type="checkbox"
                        checked={form.permissions[perm.key]}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            permissions: {
                              ...form.permissions,
                              [perm.key]: e.target.checked,
                            },
                          })
                        }
                      />
                      {perm.label}
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded border border-[#BFC9D9]/25 px-4 py-2 text-[#BFC9D9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-[#2563EB] px-5 py-2 font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Create User Account
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Edit User Modal */}
      {editingUser ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
          <div className="ravs-panel my-8 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-[#BFC9D9]/12 pb-3">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Edit User & Permissions — {editingUser.fullName}
                </h2>
                <p className="text-xs text-[#BFC9D9]">
                  Editing profile details never alters the user&apos;s current password. Use the separate Reset Password action if needed.
                </p>
              </div>
              <button type="button" onClick={() => setEditingUser(null)}>
                <X className="h-5 w-5 text-[#BFC9D9]" />
              </button>
            </div>

            <form onSubmit={handleUpdateUser} className="mt-5 space-y-4 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Full Name</label>
                  <input
                    required
                    value={editForm.fullName}
                    onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Username</label>
                  <input
                    required
                    value={editForm.username}
                    onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Email</label>
                  <input
                    type="email"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Phone</label>
                  <input
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Executive Designation</label>
                  <input
                    value={editForm.executiveDesignation}
                    onChange={(e) => setEditForm({ ...editForm, executiveDesignation: e.target.value })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Department</label>
                  <input
                    value={editForm.department}
                    onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Role</label>
                  <select
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value as SystemRole })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  >
                    <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                    <option value="CO_FOUNDER">CO_FOUNDER</option>
                    <option value="VIEWER">VIEWER</option>
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Account Status</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as AccountStatus })}
                    className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                  </select>
                </div>
              </div>

              <div className="rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-3.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#00E5FF]">
                  Permissions
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {PERMISSION_LABELS.map((perm) => (
                    <label key={perm.key} className="flex items-center gap-2 text-[#E2E8F0]">
                      <input
                        type="checkbox"
                        checked={editForm.permissions[perm.key]}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            permissions: {
                              ...editForm.permissions,
                              [perm.key]: e.target.checked,
                            },
                          })
                        }
                      />
                      {perm.label}
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="rounded border border-[#BFC9D9]/25 px-4 py-2 text-[#BFC9D9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-[#2563EB] px-5 py-2 font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Edit Leadership Profile Modal */}
      {editingProfile ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
          <div className="ravs-panel my-8 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-[#BFC9D9]/12 pb-3">
              <h2 className="font-display text-lg font-bold text-white">
                Edit Leadership Profile — {editingProfile.name}
              </h2>
              <button type="button" onClick={() => setEditingProfile(null)}>
                <X className="h-5 w-5 text-[#BFC9D9]" />
              </button>
            </div>
            <form onSubmit={handleSaveLeadershipProfile} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Designation</label>
                <input
                  value={editingProfile.designation}
                  onChange={(e) =>
                    setEditingProfile({ ...editingProfile, designation: e.target.value })
                  }
                  className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Department</label>
                <input
                  value={editingProfile.department}
                  onChange={(e) =>
                    setEditingProfile({ ...editingProfile, department: e.target.value })
                  }
                  className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-[#BFC9D9]">Display Order</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={editingProfile.displayOrder ?? 1}
                  onChange={(e) =>
                    setEditingProfile({
                      ...editingProfile,
                      displayOrder: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                />
              </div>
              <div className="flex flex-wrap gap-4 pt-2">
                <label className="flex items-center gap-2 text-[#E2E8F0]">
                  <input
                    type="checkbox"
                    checked={editingProfile.showOnPublicLeadership !== false}
                    onChange={(e) =>
                      setEditingProfile({
                        ...editingProfile,
                        showOnPublicLeadership: e.target.checked,
                      })
                    }
                  />
                  Show on Public Leadership Page
                </label>
                <label className="flex items-center gap-2 text-[#E2E8F0]">
                  <input
                    type="checkbox"
                    checked={editingProfile.showInSolarSystem !== false}
                    onChange={(e) =>
                      setEditingProfile({
                        ...editingProfile,
                        showInSolarSystem: e.target.checked,
                      })
                    }
                  />
                  Show in Leadership Solar System
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingProfile(null)}
                  className="rounded border border-[#BFC9D9]/25 px-4 py-2 text-[#BFC9D9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-[#2563EB] px-4 py-2 font-semibold text-white"
                >
                  Save & Sync Leadership
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* View Profile Modal */}
      {viewingProfile ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="ravs-panel w-full max-w-lg rounded-2xl p-6 text-xs">
            <div className="flex items-center justify-between border-b border-[#BFC9D9]/12 pb-3">
              <div>
                <div className="font-mono text-[10px] uppercase text-[#00E5FF]">
                  Co-Founder · {viewingProfile.roleCode}
                </div>
                <h2 className="font-display text-lg font-bold text-white">
                  {viewingProfile.name}
                </h2>
              </div>
              <button type="button" onClick={() => setViewingProfile(null)}>
                <X className="h-5 w-5 text-[#BFC9D9]" />
              </button>
            </div>
            <p className="mt-3 text-[#BFC9D9]">{viewingProfile.designation}</p>
            <p className="mt-1 text-white">{viewingProfile.department}</p>
            <div className="mt-4">
              <div className="font-mono text-[10px] uppercase text-[#00E5FF]">
                Responsibilities
              </div>
              <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {viewingProfile.responsibilities.map((r) => (
                  <li key={r} className="text-[#E2E8F0]">• {r}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : null}

      {/* Safe Delete / Deactivate Confirmation Modal */}
      {deletingUser ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="ravs-panel w-full max-w-md rounded-2xl border-rose-400/35 p-6 text-xs">
            <h2 className="font-display text-lg font-bold text-white">
              Remove or Deactivate User
            </h2>
            <p className="mt-2 text-[#BFC9D9]">
              Selected account:{" "}
              <strong className="text-white">{deletingUser.fullName}</strong> (@
              {deletingUser.username})
            </p>
            <div className="mt-3 rounded-lg border border-amber-400/30 bg-amber-500/10 p-3 text-amber-200">
              Deactivating revokes active sessions and blocks future login while
              preserving all client conversations, enquiry records, and audit
              history.
            </div>

            <form onSubmit={handleDeleteConfirm} className="mt-4 space-y-3">
              <label className="flex items-center gap-2 text-[#E2E8F0]">
                <input
                  type="checkbox"
                  checked={deleteHidePublic}
                  onChange={(e) => setDeleteHidePublic(e.target.checked)}
                />
                Hide linked public leadership profile
              </label>

              <label className="flex items-center gap-2 text-rose-300">
                <input
                  type="checkbox"
                  checked={deletePermanent}
                  onChange={(e) => setDeletePermanent(e.target.checked)}
                />
                Permanently delete user record (requires full name confirmation)
              </label>

              {deletePermanent ? (
                <div>
                  <label className="block font-mono text-[10px] text-rose-300">
                    Type &quot;{deletingUser.fullName}&quot; to confirm permanent deletion
                  </label>
                  <input
                    required
                    value={deleteConfirmName}
                    onChange={(e) => setDeleteConfirmName(e.target.value)}
                    className="mt-1 w-full rounded border border-rose-400/40 bg-[#05070D] px-3 py-2 text-white"
                  />
                </div>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeletingUser(null)}
                  className="rounded border border-[#BFC9D9]/25 px-4 py-2 text-[#BFC9D9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-rose-600 px-4 py-2 font-semibold text-white hover:bg-rose-700"
                >
                  {deletePermanent ? "Permanently Delete" : "Deactivate Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
