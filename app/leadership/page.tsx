import type { Metadata } from "next";
import LeadershipClient from "@/components/sections/LeadershipClient";

export const metadata: Metadata = {
  title: "Leadership — Five Minds. One Vision.",
  description:
    "Meet the five co-founders of RAVS TECH across executive leadership, technology architecture, strategy & markets, engineering & mobility, and finance & operations.",
};

export default function LeadershipPage() {
  return <LeadershipClient />;
}
