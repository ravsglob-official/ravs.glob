import type { Metadata } from "next";
import InnovationLabSuite from "@/components/simulations/InnovationLabSuite";
import { Breadcrumbs, SectionHeader } from "@/components/ui/Primitives";

export const metadata: Metadata = {
  title: "RAVS Innovation Lab",
  description:
    "Interactive engineering playground with six functional simulations: Neural Network Explorer, Smart City Control Centre, Industrial Machine Digital Twin, AI Decision Intelligence, Intelligent Cooling and Brake Temperature Monitoring.",
};

export default function InnovationLabPage() {
  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Innovation Lab" }]}
        />
        <SectionHeader
          eyebrow="Interactive Engineering Playground"
          title="RAVS Innovation Lab"
          description="Explore functioning conceptual models across neural computation, urban IoT infrastructure, industrial digital twins, multi-agent reasoning, closed-loop cooling and thermal monitoring."
        />
        <div className="mt-10">
          <InnovationLabSuite />
        </div>
      </div>
    </div>
  );
}
