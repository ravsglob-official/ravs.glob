import type { Metadata } from "next";
import { COMPANY_INFO } from "@/config/company";
import { Breadcrumbs, SectionHeader } from "@/components/ui/Primitives";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "RAVS TECH data collection, enquiry privacy and communication consent notice.",
};

export default function PrivacyPage() {
  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Privacy Policy" }]}
        />
        <SectionHeader
          eyebrow="Data Protection"
          title="RAVS TECH Privacy Notice"
          description="We collect only the information necessary to review your engineering enquiry, communicate with you and deliver requested technical services."
        />

        <div className="ravs-panel mt-8 space-y-6 rounded-xl p-8 text-sm leading-relaxed text-[#BFC9D9]">
          <section>
            <h2 className="font-display text-lg font-semibold text-white">
              1. Information We Collect
            </h2>
            <p className="mt-2">
              When you submit an enquiry through RAVS CONNECT or the Project
              Enquiry Wizard, we collect your name, email address, phone number,
              optional organization/institution name, and the technical project
              details you voluntarily provide.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-semibold text-white">
              2. How Your Enquiry Is Routed
            </h2>
            <p className="mt-2">
              Submitted enquiries are stored securely in our private database
              and routed to authorized RAVS TECH executive leadership (CEO and
              CTO) for review. Minimal summary alerts may be sent via configured
              server-side notification channels, while full details remain
              protected behind authenticated executive access controls.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-semibold text-white">
              3. Enquiry Access Security & Confidentiality
            </h2>
            <p className="mt-2">
              An enquiry reference number alone does not grant access to your
              private conversation. Viewing or replying to an enquiry requires
              both the reference number and the unique, revocable tracking token
              issued at submission. Client names, quotations and private
              requirements are never published publicly.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-semibold text-white">
              4. Data Retention & Contact
            </h2>
            <p className="mt-2">
              To request correction or deletion of your enquiry records, email{" "}
              <a
                href={`mailto:${COMPANY_INFO.publicEmail}`}
                className="text-[#00E5FF] hover:underline"
              >
                {COMPANY_INFO.publicEmail}
              </a>{" "}
              referencing your Enquiry ID.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
