import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

export function SectionHeader({
  eyebrow,
  title,
  description,
  align = "left",
}: {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
}) {
  return (
    <div
      className={
        align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-3xl"
      }
    >
      <div
        className={`inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.22em] text-[#00E5FF] ${
          align === "center" ? "justify-center" : ""
        }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#00E5FF]" />
        {eyebrow}
      </div>
      <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-4 text-base leading-relaxed text-[#BFC9D9]">
          {description}
        </p>
      ) : null}
    </div>
  );
}

export function StatusPill({
  label,
  tone = "cyan",
}: {
  label: string;
  tone?: "cyan" | "blue" | "emerald" | "amber" | "rose" | "slate";
}) {
  const tones = {
    cyan: "border-[#00E5FF]/30 bg-[#00E5FF]/10 text-[#00E5FF]",
    blue: "border-[#2563EB]/40 bg-[#2563EB]/15 text-[#93C5FD]",
    emerald: "border-emerald-400/35 bg-emerald-500/10 text-emerald-300",
    amber: "border-amber-400/35 bg-amber-500/10 text-amber-300",
    rose: "border-rose-400/35 bg-rose-500/10 text-rose-300",
    slate: "border-[#BFC9D9]/20 bg-[#111827] text-[#BFC9D9]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider ${tones[tone]}`}
    >
      {label}
    </span>
  );
}

export function Breadcrumbs({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-[#BFC9D9]/80">
        {items.map((item, idx) => (
          <li key={`${item.label}-${idx}`} className="flex items-center gap-1.5">
            {idx > 0 ? <ChevronRight className="h-3.5 w-3.5 text-[#BFC9D9]/40" /> : null}
            {item.href ? (
              <Link
                href={item.href}
                className="transition-colors hover:text-[#00E5FF]"
              >
                {item.label}
              </Link>
            ) : (
              <span className="text-white">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function TelemetryBadge({ text = "SIMULATION — NOT LIVE TELEMETRY" }: { text?: string }) {
  return (
    <div
      role="note"
      className="inline-flex items-center gap-2 rounded border border-amber-400/40 bg-amber-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300"
    >
      <span className="h-2 w-2 rounded-full bg-amber-400" />
      {text}
    </div>
  );
}

export function GlassPanel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`ravs-panel rounded-lg p-6 ${className}`}>{children}</div>
  );
}
