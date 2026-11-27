"use client";

import dynamic from "next/dynamic";

const TechnologyUniverseScene = dynamic(
  () => import("@/components/three/TechnologyUniverseScene"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[460px] w-full items-center justify-center rounded-xl border border-[#BFC9D9]/15 bg-[#0B1220]">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#00E5FF]">
          Loading 3D Technology Universe...
        </span>
      </div>
    ),
  }
);

export default function TechnologyUniverseClient() {
  return <TechnologyUniverseScene />;
}
