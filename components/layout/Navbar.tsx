"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUp,
  ChevronDown,
  Command,
  Menu,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { COMPANY_INFO, PUBLIC_NAV_ITEMS } from "@/config/company";
import { PUBLIC_PROJECTS } from "@/data/projects";
import { SOLUTION_CATEGORIES } from "@/data/solutions";
import { TECHNOLOGY_NODES } from "@/data/technologies";
import { useRavsConnect } from "@/components/communication/RavsConnectContext";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { openConnect } = useRavsConnect();
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [openDropdown, setOpenDropdown] = useState<"technologies" | "solutions" | null>(
    null
  );

  // Hide public navbar inside /admin and /co-founder private workspaces
  const isAdminRoute =
    pathname?.startsWith("/admin") || pathname?.startsWith("/co-founder");

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? Math.min(100, (y / docHeight) * 100) : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setPaletteOpen(false);
        setOpenDropdown(null);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const searchItems = useMemo(() => {
    const base = [
      ...PUBLIC_NAV_ITEMS.map((item) => ({
        title: item.label,
        category: "Page",
        href: item.href,
      })),
      { title: "Start a Project (Enquiry Wizard)", category: "Action", href: "/enquiry" },
      { title: "Track My Enquiry", category: "Action", href: "/track" },
      ...TECHNOLOGY_NODES.map((t) => ({
        title: t.name,
        category: "Technology",
        href: `/technologies/${t.slug}`,
      })),
      ...SOLUTION_CATEGORIES.map((s) => ({
        title: s.title,
        category: "Solution",
        href: `/solutions/${s.slug}`,
      })),
      ...PUBLIC_PROJECTS.map((p) => ({
        title: p.name,
        category: `Project · ${p.status}`,
        href: `/projects/${p.slug}`,
      })),
    ];

    const q = searchQuery.trim().toLowerCase();
    if (!q) return base.slice(0, 12);
    return base
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [searchQuery]);

  if (isAdminRoute) return null;

  return (
    <>
      {/* Scroll progress hairline */}
      <div className="fixed left-0 right-0 top-0 z-50 h-[2px] bg-transparent">
        <div
          className="h-full bg-gradient-to-r from-[#2563EB] to-[#00E5FF] transition-[width] duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      <header
        className={`fixed left-0 right-0 top-0 z-40 transition-all duration-300 ${
          scrolled
            ? "ravs-glass border-b border-[#BFC9D9]/12 py-3"
            : "bg-gradient-to-b from-[#05070D]/90 to-transparent py-4"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Official Typographic Wordmark */}
          <Link
            href="/"
            className="group flex items-center gap-2.5 focus-visible:outline-none"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded border border-[#00E5FF]/40 bg-[#0B1220] font-display text-xs font-bold tracking-wider text-[#00E5FF] transition group-hover:border-[#00E5FF]">
              RT
            </div>
            <div>
              <span className="block font-display text-sm font-bold tracking-[0.22em] text-white">
                {COMPANY_INFO.name}
              </span>
              <span className="hidden font-mono text-[9px] uppercase tracking-[0.18em] text-[#BFC9D9]/75 sm:block">
                Coimbatore · Engineering Intelligence
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-1 lg:flex"
          >
            {PUBLIC_NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname?.startsWith(item.href);

              if (item.href === "/technologies" || item.href === "/solutions") {
                const key =
                  item.href === "/technologies" ? "technologies" : "solutions";
                const isOpen = openDropdown === key;
                return (
                  <div
                    key={item.href}
                    className="relative"
                    onMouseEnter={() => setOpenDropdown(key)}
                    onMouseLeave={() => setOpenDropdown(null)}
                  >
                    <Link
                      href={item.href}
                      className={`inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium transition ${
                        isActive
                          ? "text-[#00E5FF]"
                          : "text-[#BFC9D9] hover:text-white"
                      }`}
                    >
                      {item.label}
                      <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                    </Link>

                    {isOpen ? (
                      <div className="ravs-glass absolute left-0 top-full mt-1 w-72 rounded-lg p-2 shadow-2xl">
                        {key === "technologies"
                          ? TECHNOLOGY_NODES.slice(0, 6).map((t) => (
                              <Link
                                key={t.slug}
                                href={`/technologies/${t.slug}`}
                                onClick={() => setOpenDropdown(null)}
                                className="block rounded px-3 py-2 text-xs text-[#BFC9D9] transition hover:bg-[#00E5FF]/10 hover:text-white"
                              >
                                <div className="font-medium text-white">
                                  {t.name}
                                </div>
                                <div className="mt-0.5 line-clamp-1 text-[11px] text-[#BFC9D9]/75">
                                  {t.tagline}
                                </div>
                              </Link>
                            ))
                          : SOLUTION_CATEGORIES.slice(0, 6).map((s) => (
                              <Link
                                key={s.slug}
                                href={`/solutions/${s.slug}`}
                                onClick={() => setOpenDropdown(null)}
                                className="block rounded px-3 py-2 text-xs text-[#BFC9D9] transition hover:bg-[#00E5FF]/10 hover:text-white"
                              >
                                <div className="font-medium text-white">
                                  {s.shortTitle}
                                </div>
                                <div className="mt-0.5 line-clamp-1 text-[11px] text-[#BFC9D9]/75">
                                  {s.summary}
                                </div>
                              </Link>
                            ))}
                        <Link
                          href={item.href}
                          onClick={() => setOpenDropdown(null)}
                          className="mt-1 block border-t border-[#BFC9D9]/10 px-3 pt-2 pb-1 font-mono text-[11px] text-[#00E5FF] hover:underline"
                        >
                          View all {item.label.toLowerCase()} →
                        </Link>
                      </div>
                    ) : null}
                  </div>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative rounded px-3 py-2 text-xs font-medium transition ${
                    isActive
                      ? "text-[#00E5FF]"
                      : "text-[#BFC9D9] hover:text-white"
                  }`}
                >
                  {item.label}
                  {isActive ? (
                    <span className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full bg-[#00E5FF]" />
                  ) : null}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Cluster */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command search (Ctrl+K)"
              className="hidden items-center gap-2 rounded border border-[#BFC9D9]/20 bg-[#0B1220]/80 px-2.5 py-1.5 font-mono text-[11px] text-[#BFC9D9] transition hover:border-[#00E5FF]/50 hover:text-white md:inline-flex"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search</span>
              <kbd className="rounded border border-[#BFC9D9]/20 px-1 text-[10px]">
                Ctrl K
              </kbd>
            </button>

            <Link
              href="/enquiry"
              className="hidden rounded bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8] sm:inline-flex"
            >
              Start a Project
            </Link>

            <button
              type="button"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              onClick={() => setMobileOpen((o) => !o)}
              className="inline-flex items-center justify-center rounded border border-[#BFC9D9]/20 p-2 text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen ? (
          <div className="ravs-glass border-t border-[#BFC9D9]/15 px-4 pb-6 pt-4 lg:hidden">
            <div className="flex flex-col gap-1">
              {PUBLIC_NAV_ITEMS.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded px-3 py-2.5 text-sm font-medium ${
                      isActive
                        ? "bg-[#00E5FF]/10 text-[#00E5FF]"
                        : "text-[#BFC9D9] hover:bg-[#111827] hover:text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#BFC9D9]/15 pt-3">
                <Link
                  href="/enquiry"
                  onClick={() => setMobileOpen(false)}
                  className="rounded bg-[#2563EB] px-3 py-2.5 text-center text-xs font-semibold text-white"
                >
                  Start a Project
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openConnect("Start a New Project");
                  }}
                  className="rounded border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-3 py-2.5 text-center text-xs font-semibold text-[#00E5FF]"
                >
                  Talk to RAVS TECH
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </header>

      {/* Ctrl+K Command Palette */}
      {paletteOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="RAVS TECH Command Search"
          className="fixed inset-0 z-[70] flex items-start justify-center bg-[#05070D]/80 px-4 pt-24 backdrop-blur-sm"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="ravs-panel w-full max-w-xl overflow-hidden rounded-xl border border-[#00E5FF]/30"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[#BFC9D9]/15 px-4 py-3">
              <Command className="h-4 w-4 text-[#00E5FF]" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pages, technologies, solutions, projects..."
                className="w-full bg-transparent text-sm text-white placeholder-[#BFC9D9]/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="rounded border border-[#BFC9D9]/20 px-1.5 py-0.5 font-mono text-[10px] text-[#BFC9D9]"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {searchItems.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-[#BFC9D9]">
                  No matching pages or capabilities found.
                </div>
              ) : (
                searchItems.map((item) => (
                  <button
                    key={`${item.href}-${item.title}`}
                    type="button"
                    onClick={() => {
                      setPaletteOpen(false);
                      setSearchQuery("");
                      router.push(item.href);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm text-white transition hover:bg-[#00E5FF]/10"
                  >
                    <span>{item.title}</span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#00E5FF]">
                      {item.category}
                    </span>
                  </button>
                ))
              )}
              <button
                type="button"
                onClick={() => {
                  setPaletteOpen(false);
                  openConnect("Start a New Project");
                }}
                className="mt-1 flex w-full items-center justify-between rounded-lg border border-[#00E5FF]/25 bg-[#00E5FF]/5 px-3 py-2.5 text-left text-sm text-[#00E5FF] transition hover:bg-[#00E5FF]/15"
              >
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  Open RAVS CONNECT — Talk to RAVS TECH
                </span>
                <span className="font-mono text-[10px] uppercase">Portal</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Back to top button */}
      {scrolled ? (
        <button
          type="button"
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-24 right-5 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-[#BFC9D9]/25 bg-[#0B1220]/90 text-[#BFC9D9] shadow-lg backdrop-blur transition hover:border-[#00E5FF] hover:text-[#00E5FF]"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      ) : null}
    </>
  );
}
