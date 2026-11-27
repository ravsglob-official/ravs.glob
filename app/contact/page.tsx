import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Info, Mail, MapPin, ShieldCheck } from "lucide-react";
import { COMPANY_INFO } from "@/config/company";
import ContactActions from "@/components/communication/ContactActions";
import { Breadcrumbs, SectionHeader } from "@/components/ui/Primitives";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Connect with RAVS TECH via RAVS CONNECT unified client portal or direct company email ravs.glob@gmail.com in Coimbatore, Tamil Nadu, India.",
};

export default function ContactPage() {
  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Contact" }]}
        />
        <SectionHeader
          eyebrow="Unified Client Communication"
          title="Connect With RAVS TECH"
          description="Clients never have to choose between individual executives. Every submission through RAVS CONNECT creates one shared enquiry record reviewed collaboratively by RAVS TECH leadership."
        />

        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <div className="ravs-panel rounded-xl p-8 lg:col-span-7">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-[#00E5FF]">
              <ShieldCheck className="h-4 w-4" />
              Recommended Channel · Automated Workflow
            </div>
            <h2 className="mt-3 font-display text-2xl font-semibold text-white">
              RAVS CONNECT & Project Enquiry Wizard
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#BFC9D9]">
              Submit project requirements, request quotations, schedule technical
              consultations or propose business collaborations. You receive a
              unique Enquiry Reference ID (e.g., <code className="text-[#00E5FF]">RAVS-2026-0001</code>) and a secure revocable tracking token.
            </p>
            <ContactActions />
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div className="ravs-panel rounded-xl p-6">
              <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
                <Mail className="h-4 w-4" />
                Official Company Email
              </div>
              <a
                href={`mailto:${COMPANY_INFO.publicEmail}`}
                className="mt-3 block font-display text-xl font-semibold text-white hover:text-[#00E5FF]"
              >
                {COMPANY_INFO.publicEmail}
              </a>
              <div className="mt-4 flex items-start gap-2 rounded border border-[#BFC9D9]/15 bg-[#05070D] p-3 text-xs leading-relaxed text-[#BFC9D9]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#00E5FF]" />
                <span>
                  <strong className="text-white">Channel Distinction:</strong>{" "}
                  Direct emails sent to {COMPANY_INFO.publicEmail} are handled as
                  standard email correspondence and do not automatically trigger
                  the website enquiry wizard workflow unless Gmail inbox
                  synchronization is separately authorized and configured.
                </span>
              </div>
            </div>

            <div className="ravs-panel rounded-xl p-6">
              <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
                <MapPin className="h-4 w-4" />
                Location
              </div>
              <p className="mt-2 font-display text-lg font-semibold text-white">
                {COMPANY_INFO.location}
              </p>
              <p className="mt-2 text-xs text-[#BFC9D9]">
                Already submitted an enquiry? Use your reference ID and secure
                access token to view status updates or send follow-up messages.
              </p>
              <Link
                href="/track"
                className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs text-[#00E5FF] hover:underline"
              >
                Open Enquiry Tracker <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
