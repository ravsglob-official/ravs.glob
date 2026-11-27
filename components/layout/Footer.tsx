"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, MapPin, ShieldCheck } from "lucide-react";
import { COMPANY_INFO, PUBLIC_NAV_ITEMS } from "@/config/company";
import { useRavsConnect } from "@/components/communication/RavsConnectContext";

export default function Footer() {
  const pathname = usePathname();
  const { openConnect } = useRavsConnect();

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/co-founder")) return null;

  return (
    <footer className="border-t border-[#BFC9D9]/12 bg-[#05070D]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded border border-[#00E5FF]/40 bg-[#0B1220] font-display text-xs font-bold text-[#00E5FF]">
                RT
              </div>
              <span className="font-display text-base font-bold tracking-[0.22em] text-white">
                {COMPANY_INFO.name}
              </span>
            </div>
            <p className="mt-3 font-mono text-xs uppercase tracking-[0.18em] text-[#00E5FF]">
              {COMPANY_INFO.primaryTagline}
            </p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#BFC9D9]">
              {COMPANY_INFO.description}
            </p>
            <div className="mt-5 space-y-2 text-xs text-[#BFC9D9]">
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#00E5FF]" />
                <span>{COMPANY_INFO.location}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#00E5FF]" />
                <a
                  href={`mailto:${COMPANY_INFO.publicEmail}`}
                  className="transition hover:text-white"
                >
                  {COMPANY_INFO.publicEmail}
                </a>
                <span className="text-[#BFC9D9]/60">(Direct email)</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-white">
              Platform
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-[#BFC9D9]">
              {PUBLIC_NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="transition hover:text-[#00E5FF]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-white">
              Client Communication
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-[#BFC9D9]">
              Use <strong className="text-white">RAVS CONNECT</strong> for automated enquiry recording, reference tracking and unified executive review. Direct emails to{" "}
              <span className="font-mono text-xs text-white">
                {COMPANY_INFO.publicEmail}
              </span>{" "}
              are handled separately unless inbox synchronization is configured.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openConnect("Start a New Project")}
                className="rounded bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
              >
                Talk to RAVS TECH
              </button>
              <Link
                href="/track"
                className="rounded border border-[#BFC9D9]/25 px-4 py-2 text-xs font-medium text-[#BFC9D9] transition hover:border-[#00E5FF] hover:text-white"
              >
                Track My Enquiry
              </Link>
            </div>
          </div>
        </div>

        <div className="ravs-divider my-8" />

        <div className="flex flex-col items-start justify-between gap-4 text-xs text-[#BFC9D9]/75 sm:flex-row sm:items-center">
          <div>
            © {new Date().getFullYear()} {COMPANY_INFO.name} ·{" "}
            {COMPANY_INFO.secondaryTagline} · {COMPANY_INFO.philosophy}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/privacy" className="hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white">
              Terms of Use
            </Link>
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1 text-[#BFC9D9]/70 hover:text-[#00E5FF]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              RAVS Command
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
