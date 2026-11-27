import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <section className="ravs-grid-bg flex min-h-screen items-center justify-center px-4 pt-20">
      <div className="ravs-panel max-w-xl rounded-xl p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-[#00E5FF]/35 bg-[#05070D] text-[#00E5FF]">
          <Compass className="h-6 w-6" />
        </div>
        <div className="mt-5 font-mono text-xs uppercase tracking-[0.28em] text-[#00E5FF]">
          Signal 404 · Unmapped Coordinate
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
          Route Not Found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#BFC9D9]">
          The requested RAVS TECH module does not exist or has been relocated.
          Return to the primary platform or explore our technology ecosystem.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
          >
            <ArrowLeft className="h-4 w-4" />
            Return Home
          </Link>
          <Link
            href="/technologies"
            className="rounded border border-[#BFC9D9]/25 px-5 py-2.5 text-sm font-medium text-[#BFC9D9] transition hover:border-[#00E5FF] hover:text-white"
          >
            Explore Technologies
          </Link>
        </div>
      </div>
    </section>
  );
}
