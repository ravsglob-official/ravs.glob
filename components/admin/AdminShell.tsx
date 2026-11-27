"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  Briefcase,
  CheckSquare,
  FileSpreadsheet,
  FileText,
  Globe,
  Inbox,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import type { AuthenticatedExecutive } from "@/types";

const ADMIN_NAV = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Client Inbox", href: "/admin/inbox", icon: Inbox },
  { label: "Enquiries CRM", href: "/admin/enquiries", icon: Users },
  { label: "Quotations", href: "/admin/quotations", icon: FileSpreadsheet },
  { label: "Projects", href: "/admin/projects", icon: Briefcase },
  { label: "Task Board", href: "/admin/tasks", icon: CheckSquare },
  { label: "Financial Overview", href: "/admin/finance", icon: IndianRupee },
  { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
  { label: "Notification Centre", href: "/admin/notifications", icon: Bell },
  { label: "Website CMS", href: "/admin/content", icon: FileText },
  { label: "Settings", href: "/admin/settings", icon: Settings },
] as const;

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

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen bg-[#05070D] text-white">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#BFC9D9]/12 bg-[#0B1220] lg:flex">
        <div className="border-b border-[#BFC9D9]/12 px-5 py-4">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[#00E5FF]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Private Executive Portal
          </div>
          <div className="mt-1 font-display text-lg font-bold tracking-wider text-white">
            RAVS COMMAND
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Executive dashboard navigation">
          {ADMIN_NAV.map((item) => {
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
              Signed In · {executive.role}
            </div>
            <div className="mt-0.5 text-xs font-semibold text-white">
              {executive.name}
            </div>
            <div className="mt-0.5 truncate font-mono text-[10px] text-[#BFC9D9]/75">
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
              <LogOut className="h-3.5 w-3.5" /> Exit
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
              {executive.role} · {executive.name}
            </span>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileOpen ? (
          <div className="border-b border-[#BFC9D9]/15 bg-[#0B1220] p-3 lg:hidden">
            <div className="grid grid-cols-2 gap-1.5">
              {ADMIN_NAV.map((item) => {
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
                Sign Out
              </button>
            </div>
          </div>
        ) : null}

        <div className="flex-1 p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}
