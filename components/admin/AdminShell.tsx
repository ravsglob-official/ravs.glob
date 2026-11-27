"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  Briefcase,
  CheckSquare,
  Crown,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Globe,
  Inbox,
  IndianRupee,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
  X,
} from "lucide-react";
import type { AuthenticatedExecutive, UserPermissions } from "@/types";

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  permission?: keyof UserPermissions;
  superAdminOnly?: boolean;
}

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard, permission: "viewDashboard" },
  { label: "Manage Enquiries", href: "/admin/enquiries", icon: Users, permission: "manageEnquiries" },
  { label: "Manage Co-Founders", href: "/admin/co-founders", icon: Crown, permission: "manageCoFounders", superAdminOnly: true },
  { label: "User Accounts", href: "/admin/users", icon: UserCog, permission: "manageUsers", superAdminOnly: true },
  { label: "Client Inbox", href: "/admin/inbox", icon: Inbox, permission: "manageEnquiries" },
  { label: "Quotations", href: "/admin/quotations", icon: FileSpreadsheet, permission: "manageEnquiries" },
  { label: "Projects", href: "/admin/projects", icon: Briefcase, permission: "manageProjects" },
  { label: "Task Board", href: "/admin/tasks", icon: CheckSquare, permission: "manageProjects" },
  { label: "Financial Overview", href: "/admin/finance", icon: IndianRupee, superAdminOnly: true },
  { label: "Analytics", href: "/admin/analytics", icon: BarChart3, permission: "viewDashboard" },
  { label: "Notification Centre", href: "/admin/notifications", icon: Bell, permission: "viewNotifications" },
  { label: "Activity Logs", href: "/admin/activity-logs", icon: Activity, permission: "viewActivityLogs", superAdminOnly: true },
  { label: "Website CMS", href: "/admin/content", icon: FileText, superAdminOnly: true },
  { label: "Settings", href: "/admin/settings", icon: Settings, permission: "manageSettings" },
];

function isExecutiveSuperAdmin(executive: AuthenticatedExecutive): boolean {
  return (
    executive.systemRole === "SUPER_ADMIN" ||
    executive.role === "SUPER_ADMIN" ||
    executive.role === "CEO" ||
    executive.role === "CTO"
  );
}

function canSeeNavItem(executive: AuthenticatedExecutive, item: NavItem): boolean {
  if (isExecutiveSuperAdmin(executive)) return true;
  if (item.superAdminOnly) return false;
  if (item.permission) return Boolean(executive.permissions?.[item.permission]);
  return true;
}

export default function AdminShell({
  executive,
  title,
  subtitle,
  children,
}: {
  executive: AuthenticatedExecutive;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Blocking password-change gate if mustChangePassword is still true
  const [mustChange, setMustChange] = useState(Boolean(executive.mustChangePassword));
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdLoading, setPwdLoading] = useState(false);

  const visibleNav = ADMIN_NAV.filter((item) => canSeeNavItem(executive, item));
  const displayRole = executive.systemRole || executive.role;

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push(
      executive.systemRole === "CO_FOUNDER" ? "/co-founder/login" : "/admin/login"
    );
    router.refresh();
  };

  const handleForcedPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError(null);
    if (newPassword.length < 8) {
      setPwdError("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError("New password and confirmation do not match.");
      return;
    }
    setPwdLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwdError(data.error || "Unable to update password.");
      } else {
        setMustChange(false);
        router.refresh();
      }
    } catch {
      setPwdError("Network error while changing password.");
    } finally {
      setPwdLoading(false);
    }
  };

  if (mustChange) {
    return (
      <div className="ravs-grid-bg flex min-h-screen items-center justify-center bg-[#05070D] px-4 py-12 text-white">
        <div className="ravs-glass w-full max-w-md rounded-2xl p-8">
          <div className="inline-flex items-center gap-1.5 rounded border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-amber-300">
            <KeyRound className="h-3.5 w-3.5" />
            Mandatory Password Update
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold text-white">
            Change Temporary Password
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#BFC9D9]">
            Dashboard access is restricted until you replace your initial
            password with a personal password.
          </p>

          <form onSubmit={handleForcedPasswordChange} className="mt-6 space-y-4">
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[#BFC9D9]">
                Current / Temporary Password
              </label>
              <input
                type={showPwd ? "text" : "password"}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[#BFC9D9]">
                New Password (min 8 characters)
              </label>
              <div className="relative mt-1.5">
                <input
                  type={showPwd ? "text" : "password"}
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#BFC9D9]/20 bg-[#05070D] py-2.5 pl-3.5 pr-10 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#BFC9D9]"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[#BFC9D9]">
                Confirm New Password
              </label>
              <input
                type={showPwd ? "text" : "password"}
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
              />
            </div>

            {pwdError ? (
              <div className="rounded-lg border border-rose-400/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                {pwdError}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={pwdLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {pwdLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              {pwdLoading ? "Updating..." : "Save Password & Continue"}
            </button>
          </form>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-4 w-full text-center font-mono text-xs text-[#BFC9D9] hover:text-white"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#05070D] text-white">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#BFC9D9]/12 bg-[#0B1220] lg:flex">
        <div className="border-b border-[#BFC9D9]/12 px-5 py-4">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[#00E5FF]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Administration Portal
          </div>
          <div className="mt-1 font-display text-lg font-bold tracking-wider text-white">
            RAVS COMMAND
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Administration navigation">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                  active
                    ? "border border-[#00E5FF]/35 bg-[#00E5FF]/12 text-[#00E5FF]"
                    : "text-[#BFC9D9] hover:bg-[#111827] hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#BFC9D9]/12 p-4">
          <div className="rounded-lg border border-[#BFC9D9]/12 bg-[#05070D] p-3">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#00E5FF]">
              Signed In · {displayRole}
            </div>
            <div className="mt-0.5 text-xs font-semibold text-white">
              {executive.name}
            </div>
            <div className="mt-0.5 truncate font-mono text-[10px] text-[#BFC9D9]/75">
              {executive.username ? `@${executive.username} · ` : ""}
              {executive.email}
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <Link
              href="/"
              className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-[#BFC9D9]/20 py-1.5 font-mono text-[11px] text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white"
            >
              <Globe className="h-3.5 w-3.5" /> Public Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1 rounded border border-rose-400/35 bg-rose-500/10 px-3 py-1.5 font-mono text-[11px] text-rose-200 hover:bg-rose-500/20"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#BFC9D9]/12 bg-[#05070D]/95 px-4 py-3.5 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Toggle dashboard menu"
              onClick={() => setMobileOpen((o) => !o)}
              className="rounded border border-[#BFC9D9]/20 p-1.5 text-[#BFC9D9] lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div>
              <h1 className="font-display text-lg font-semibold text-white sm:text-xl">
                {title}
              </h1>
              {subtitle ? (
                <p className="text-xs text-[#BFC9D9]">{subtitle}</p>
              ) : null}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden rounded border border-[#00E5FF]/35 bg-[#00E5FF]/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#00E5FF] sm:inline-block">
              {displayRole} · {executive.name}
            </span>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileOpen ? (
          <div className="border-b border-[#BFC9D9]/15 bg-[#0B1220] p-3 lg:hidden">
            <div className="grid grid-cols-2 gap-1.5">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded border border-[#BFC9D9]/12 bg-[#05070D] px-3 py-2 text-xs text-[#E2E8F0]"
                  >
                    <Icon className="h-3.5 w-3.5 text-[#00E5FF]" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
            <div className="mt-3 flex gap-2">
              <Link
                href="/"
                className="flex-1 rounded border border-[#BFC9D9]/20 py-2 text-center font-mono text-xs text-[#BFC9D9]"
              >
                Public Website
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 rounded border border-rose-400/35 bg-rose-500/10 py-2 font-mono text-xs text-rose-200"
              >
                Logout
              </button>
            </div>
          </div>
        ) : null}

        <div className="flex-1 p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}
