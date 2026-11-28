import type { Metadata } from "next";
import { Suspense } from "react";
import ProjectEnquiryWizard from "@/components/forms/ProjectEnquiryWizard";
import { Breadcrumbs, SectionHeader } from "@/components/ui/Primitives";

export const metadata: Metadata = {
  title: "Start a Project — Enquiry Wizard",
  description:
    "Submit your AI, robotics, IoT, software, embedded systems or prototyping project enquiry to RAVS TECH through RAVS CONNECT.",
  robots: {
    index: false,
    follow: true,
    googleBot: {
      index: false,
      follow: true,
    },
  },
};

export default function EnquiryPage() {
  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Start a Project" },
          ]}
        />
        <SectionHeader
          eyebrow="RAVS CONNECT · Project Intake"
          title="Start a Project With RAVS TECH"
          description="Complete this structured five-step enquiry wizard. Your submission creates one shared enquiry record reviewed jointly by our leadership with a unique reference number."
        />
        <div className="mt-8">
          <Suspense
            fallback={
              <div className="ravs-panel rounded-xl p-8 font-mono text-xs text-[#00E5FF]">
                Loading Enquiry Wizard...
              </div>
            }
          >
            <ProjectEnquiryWizard />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
