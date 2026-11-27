"use client";

import Link from "next/link";
import { ArrowRight, MessageSquare } from "lucide-react";
import { useRavsConnect } from "@/components/communication/RavsConnectContext";

export default function ContactActions() {
  const { openConnect, openAssistant } = useRavsConnect();

  return (
    <div className="mt-6 flex flex-wrap gap-3">
      <Link
        href="/enquiry"
        className="inline-flex items-center gap-2 rounded bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
      >
        Open 5-Step Enquiry Wizard
        <ArrowRight className="h-4 w-4" />
      </Link>
      <button
        type="button"
        onClick={() => openConnect("Start a New Project")}
        className="inline-flex items-center gap-2 rounded border border-[#00E5FF]/45 bg-[#00E5FF]/10 px-5 py-3 text-sm font-semibold text-[#00E5FF] transition hover:bg-[#00E5FF]/20"
      >
        <MessageSquare className="h-4 w-4" />
        Launch RAVS CONNECT
      </button>
      <button
        type="button"
        onClick={() => openAssistant()}
        className="rounded border border-[#BFC9D9]/25 px-4 py-3 text-sm font-medium text-[#BFC9D9] transition hover:border-white/50 hover:text-white"
      >
        Ask RAVS INTELLIGENCE
      </button>
    </div>
  );
}
