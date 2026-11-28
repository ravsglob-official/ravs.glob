import type { Metadata } from "next";
import { Suspense } from "react";
import EnquiryTrackerClient from "@/components/communication/EnquiryTrackerClient";
import { Breadcrumbs, SectionHeader } from "@/components/ui/Primitives";

export const metadata: Metadata = {
  title: "Track My Enquiry",
  description:
    "Securely verify your RAVS TECH Enquiry Reference ID and Access Token to view progress and exchange messages with RAVS TECH.",
  robots: {
    index: false,
    follow: true,
    googleBot: {
      index: false,
      follow: true,
    },
  },
};

export default function TrackEnquiryPage() {
  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Track My Enquiry" },
          ]}
        />
        <SectionHeader
          eyebrow="Secure Client Portal"
          title="Track Your RAVS TECH Enquiry"
          description="View your project stage and communicate directly with RAVS TECH leadership using your unique reference number and revocable access token."
        />
        <div className="mt-8">
          <Suspense
            fallback={
              <div className="ravs-panel rounded-xl p-8 font-mono text-xs text-[#00E5FF]">
                Loading Enquiry Tracker...
              </div>
            }
          >
            <EnquiryTrackerClient />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
