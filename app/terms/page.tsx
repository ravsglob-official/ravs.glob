import type { Metadata } from "next";
import { COMPANY_INFO } from "@/config/company";
import { Breadcrumbs, SectionHeader } from "@/components/ui/Primitives";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "RAVS TECH website terms, simulation disclaimers and engineering engagement principles.",
};

export default function TermsPage() {
  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Terms of Use" }]}
        />
        <SectionHeader
          eyebrow="Platform Governance"
          title="RAVS TECH Terms of Use"
          description="Terms governing use of the RAVS TECH website, Innovation Lab demonstrations and project enquiry submissions."
        />

        <div className="ravs-panel mt-8 space-y-6 rounded-xl p-8 text-sm leading-relaxed text-[#BFC9D9]">
          <section>
            <h2 className="font-display text-lg font-semibold text-white">
              1. Informational & Prototype Nature
            </h2>
            <p className="mt-2">
              All Innovation Lab tools and project visualizations on this
              website are conceptual engineering demonstrations labeled as
              simulations. They are not connected to live industrial machinery
              and do not constitute certified automotive, medical or industrial
              safety systems.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-semibold text-white">
              2. Quotations & Engagements
            </h2>
            <p className="mt-2">
              Submitting an enquiry through RAVS CONNECT does not establish a
              binding commercial contract. Formal scope, pricing in INR,
              milestones and delivery schedules are confirmed only through
              authorized written quotations approved by RAVS TECH leadership.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-semibold text-white">
              3. Academic Integrity
            </h2>
            <p className="mt-2">
              RAVS TECH academic engineering solutions are provided strictly for
              legitimate technical consultation, mentorship, prototype guidance
              and educational skill building. We do not support impersonation or
              dishonest academic submissions.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-semibold text-white">
              4. Contact
            </h2>
            <p className="mt-2">
              Questions regarding these terms may be directed to{" "}
              <a
                href={`mailto:${COMPANY_INFO.publicEmail}`}
                className="text-[#00E5FF] hover:underline"
              >
                {COMPANY_INFO.publicEmail}
              </a>
              . {COMPANY_INFO.name} — {COMPANY_INFO.location}.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
