"use client";

import { useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Line, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { OFFICIAL_EXECUTIVES } from "@/config/company";
import {
  usePageVisible,
  useReducedMotion,
  useWebGLSupport,
} from "@/hooks/useEnvironment";
import type { ExecutiveProfile } from "@/types";

const CANONICAL_DESIGNATIONS: Record<string, string> = {
  CEO: "Co-Founder & Chief Executive Officer (CEO)",
  CTO: "Co-Founder & Chief Technology Officer (CTO)",
  CSMO: "Co-Founder & Chief Strategy & Markets Officer (CSMO)",
  CEMO: "Co-Founder & Chief Engineering & Mobility Officer (CEMO)",
  CFOO: "Co-Founder & Chief Finance & Operations Officer (CFOO)",
};

function getDisplayDesignation(exec: ExecutiveProfile): string {
  const code = String(exec.roleCode).toUpperCase();
  return CANONICAL_DESIGNATIONS[code] || exec.designation;
}

/**
 * Guarantees all five official co-founders (including RAMKRISHNAMOORTHY KR — CEO)
 * are positioned at exact 72-degree (2π / 5) angular intervals around the central core.
 */
function ensureSolarExecutives(input?: ExecutiveProfile[]): ExecutiveProfile[] {
  const source = input && input.length > 0 ? input : OFFICIAL_EXECUTIVES;
  const byRole = new Map<string, ExecutiveProfile>();

  for (const exec of source) {
    if (exec.isActive !== false && exec.showInSolarSystem !== false) {
      byRole.set(String(exec.roleCode).toUpperCase(), exec);
    }
  }

  // Ensure all five founding executives are present in canonical order
  const ordered: ExecutiveProfile[] = OFFICIAL_EXECUTIVES.map((official) => {
    const match = byRole.get(String(official.roleCode).toUpperCase());
    return match ? { ...official, ...match } : official;
  });

  // Exact 72-degree (2π / 5) spacing starting from front-right for balanced framing
  const step = (Math.PI * 2) / ordered.length;
  return ordered.map((exec, idx) => ({
    ...exec,
    orbitAngle: idx * step,
  }));
}

function CentralInnovationCore({ active }: { active: boolean }) {
  const coreMeshRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (!active) return;
    if (coreMeshRef.current) {
      coreMeshRef.current.rotation.y += delta * 0.25;
      coreMeshRef.current.rotation.x += delta * 0.08;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z -= delta * 0.18;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {/* Rotating wireframe sphere */}
      <mesh ref={coreMeshRef}>
        <icosahedronGeometry args={[0.92, 1]} />
        <meshStandardMaterial
          color="#0B1220"
          emissive="#00E5FF"
          emissiveIntensity={0.6}
          transparent
          opacity={0.72}
          wireframe
        />
      </mesh>

      {/* Subtle inner halo ring */}
      <mesh ref={innerRingRef} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[1.18, 0.012, 16, 80]} />
        <meshBasicMaterial color="#00E5FF" transparent opacity={0.35} />
      </mesh>

      {/* Stationary, front-facing RAVS TECH wordmark at the exact centre of the sphere */}
      <Html
        position={[0, 0, 0]}
        center
        occlude={false}
        zIndexRange={[50, 45]}
        style={{ pointerEvents: "none" }}
      >
        <div
          className="flex items-center justify-center rounded-full px-3.5 py-1.5 select-none"
          style={{
            background:
              "radial-gradient(circle, rgba(5, 7, 13, 0.94) 52%, rgba(5, 7, 13, 0.55) 82%, transparent 100%)",
          }}
        >
          <span
            className="whitespace-nowrap font-display text-sm font-extrabold tracking-[0.26em] text-[#E6FDFF] sm:text-base"
            style={{
              textShadow:
                "0 0 8px rgba(0, 229, 255, 0.95), 0 0 20px rgba(0, 229, 255, 0.75), 0 0 36px rgba(37, 99, 235, 0.55)",
            }}
          >
            RAVS TECH
          </span>
        </div>
      </Html>
    </group>
  );
}

function LeadershipOrbit({
  executives,
  selectedId,
  onSelect,
  active,
}: {
  executives: ExecutiveProfile[];
  selectedId: string;
  onSelect: (exec: ExecutiveProfile) => void;
  active: boolean;
}) {
  const orbitGroupRef = useRef<THREE.Group>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const { size } = useThree();

  useFrame((_, delta) => {
    if (!active) return;
    if (orbitGroupRef.current) {
      orbitGroupRef.current.rotation.y += delta * 0.2;
    }
  });

  // Responsive orbit radius so full-name labels stay unclipped on mobile, tablet & desktop
  const radius = size.width < 480 ? 2.1 : size.width < 640 ? 2.45 : 2.85;

  return (
    <group>
      {/* Stationary central brand core with rotating wireframe */}
      <CentralInnovationCore active={active} />

      {/* Orbital track ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.015, 16, 120]} />
        <meshBasicMaterial color="#2563EB" transparent opacity={0.5} />
      </mesh>

      {/* Revolving Five-Planet Leadership Orbit (72° angular spacing) */}
      <group ref={orbitGroupRef}>
        {executives.map((exec) => {
          const x = Math.cos(exec.orbitAngle) * radius;
          const z = Math.sin(exec.orbitAngle) * radius;
          const pos: [number, number, number] = [x, 0, z];
          const isSelected = selectedId === exec.id;
          const isHovered = hoveredId === exec.id;
          const fullDesignation = getDisplayDesignation(exec);

          return (
            <group key={exec.id}>
              {/* Radial energy connector */}
              <Line
                points={[[0, 0, 0], pos]}
                color={isSelected || isHovered ? "#00E5FF" : "#2563EB"}
                transparent
                opacity={isSelected ? 0.9 : isHovered ? 0.7 : 0.35}
              />

              {/* Co-Founder Planet Node */}
              <group position={pos}>
                <mesh
                  onPointerOver={(e) => {
                    e.stopPropagation();
                    setHoveredId(exec.id);
                    document.body.style.cursor = "pointer";
                  }}
                  onPointerOut={() => {
                    setHoveredId(null);
                    document.body.style.cursor = "auto";
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(exec);
                  }}
                >
                  <sphereGeometry
                    args={[isSelected ? 0.34 : isHovered ? 0.3 : 0.26, 24, 24]}
                  />
                  <meshStandardMaterial
                    color={exec.accentColor}
                    emissive={exec.accentColor}
                    emissiveIntensity={isSelected ? 1.05 : isHovered ? 0.75 : 0.45}
                  />
                </mesh>

                {/* Non-clipping, full name & designation planet label */}
                <Html
                  position={[0, 0.52, 0]}
                  center
                  occlude={false}
                  zIndexRange={[40, 20]}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(exec)}
                    aria-label={`Select ${exec.name}, ${fullDesignation}`}
                    className={`group flex w-[136px] flex-col items-center rounded-lg border px-2 py-1 text-center backdrop-blur-md transition sm:w-[162px] sm:px-2.5 sm:py-1.5 ${
                      isSelected
                        ? "border-[#00E5FF] bg-[#05070D]/95 shadow-[0_0_16px_rgba(0,229,255,0.35)]"
                        : "border-[#BFC9D9]/30 bg-[#05070D]/88 hover:border-[#00E5FF]/80"
                    }`}
                  >
                    <span
                      className={`block w-full font-display text-[9.5px] font-bold leading-tight tracking-wide sm:text-[10.5px] ${
                        isSelected ? "text-[#00E5FF]" : "text-white"
                      }`}
                    >
                      {exec.name}
                    </span>
                    <span className="mt-0.5 block w-full font-mono text-[8px] leading-snug text-[#BFC9D9] sm:text-[8.5px]">
                      {fullDesignation}
                    </span>
                  </button>
                </Html>
              </group>
            </group>
          );
        })}
      </group>
    </group>
  );
}

function DepartmentVisualizer({ exec }: { exec: ExecutiveProfile }) {
  const labels: Record<string, { title: string; metrics: string[] }> = {
    ceo: {
      title: "Strategic AI & Commercialization Architecture",
      metrics: ["Vision Alignment", "AI R&D Pipeline", "Client Partnerships", "Product Execution"],
    },
    cto: {
      title: "Full-Stack Infrastructure & Security Topology",
      metrics: ["Distributed APIs", "PostgreSQL RLS", "System Scalability", "Security Hardening"],
    },
    csmo: {
      title: "Market Intelligence & Strategic Growth Framework",
      metrics: ["Capital Markets Study", "Opportunity Modeling", "Financial Analysis", "Growth Planning"],
    },
    cemo: {
      title: "Mechanical, Mobility & Physical Systems Engineering",
      metrics: ["Mechanical CAD", "Mobility Prototypes", "Hardware Integration", "Thermal / Motion Testing"],
    },
    cfoo: {
      title: "Financial Planning, Procurement & Operations Matrix",
      metrics: ["Budget Allocation", "Component Procurement", "Logistics Control", "Cost Optimization"],
    },
  };

  const viz = labels[exec.visualizationKey] || {
    title: exec.department,
    metrics: exec.responsibilities.slice(0, 4),
  };

  return (
    <div className="mt-5 rounded-lg border border-[#00E5FF]/20 bg-[#05070D]/80 p-4">
      <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#00E5FF]">
        Department Focus Matrix — {exec.roleCode}
      </div>
      <div className="mt-1 text-sm font-medium text-white">{viz.title}</div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {viz.metrics.map((m, idx) => (
          <div
            key={m}
            className="rounded border border-[#BFC9D9]/12 bg-[#0B1220] px-3 py-2"
          >
            <div className="font-mono text-[10px] text-[#00E5FF]">
              0{idx + 1}
            </div>
            <div className="mt-0.5 text-xs text-[#BFC9D9]">{m}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function LeadershipNetworkScene({
  executives,
  selectedId,
  onSelect,
}: {
  executives?: ExecutiveProfile[];
  selectedId: string;
  onSelect: (exec: ExecutiveProfile) => void;
}) {
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const webglSupported = useWebGLSupport();
  const reducedMotion = useReducedMotion();
  const pageVisible = usePageVisible();

  const solarExecutives = ensureSolarExecutives(executives);
  const selected =
    solarExecutives.find((e) => e.id === selectedId) || solarExecutives[0];
  const use3D = viewMode === "3d" && webglSupported && !reducedMotion;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#00E5FF]">
            Five Minds · RAVS TECH Orbital Leadership Network
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setViewMode("3d")}
              disabled={!webglSupported || reducedMotion}
              className={`rounded border px-2.5 py-1 font-mono text-[11px] ${
                use3D
                  ? "border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]"
                  : "border-[#BFC9D9]/20 text-[#BFC9D9] disabled:opacity-40"
              }`}
            >
              3D Network
            </button>
            <button
              type="button"
              onClick={() => setViewMode("2d")}
              className={`rounded border px-2.5 py-1 font-mono text-[11px] ${
                !use3D
                  ? "border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]"
                  : "border-[#BFC9D9]/20 text-[#BFC9D9]"
              }`}
            >
              2D Network View
            </button>
          </div>
        </div>

        {use3D ? (
          <div className="relative h-[440px] w-full overflow-hidden rounded-xl border border-[#BFC9D9]/15 bg-[#05070D] sm:h-[500px]">
            <Canvas
              dpr={[1, 1.5]}
              camera={{ position: [0, 5.2, 9.8], fov: 42 }}
            >
              <ambientLight intensity={0.6} />
              <pointLight position={[6, 7, 6]} intensity={1.8} color="#00E5FF" />
              <pointLight position={[-6, -4, -6]} intensity={1.3} color="#2563EB" />
              <LeadershipOrbit
                executives={solarExecutives}
                selectedId={selected.id}
                onSelect={onSelect}
                active={pageVisible}
              />
              <OrbitControls
                enablePan={false}
                minDistance={7.2}
                maxDistance={13.5}
                minPolarAngle={Math.PI / 6}
                maxPolarAngle={Math.PI / 2.25}
              />
            </Canvas>
          </div>
        ) : (
          <div className="grid gap-3 rounded-xl border border-[#BFC9D9]/15 bg-[#0B1220] p-5 sm:grid-cols-2">
            {solarExecutives.map((exec) => (
              <button
                key={exec.id}
                type="button"
                onClick={() => onSelect(exec)}
                className={`flex items-center gap-3 rounded-lg border p-3.5 text-left transition ${
                  selected.id === exec.id
                    ? "border-[#00E5FF] bg-[#00E5FF]/10"
                    : "border-[#BFC9D9]/15 bg-[#05070D]/70 hover:border-[#00E5FF]/40"
                }`}
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[#00E5FF]/40 bg-[#0B1220] font-display text-sm font-bold text-[#00E5FF]">
                  {exec.initials}
                </div>
                <div>
                  <div className="font-display text-sm font-semibold text-white">
                    {exec.name}
                  </div>
                  <div className="font-mono text-[11px] text-[#BFC9D9]">
                    {getDisplayDesignation(exec)}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Quick Executive Node Selector Strip */}
        <div className="mt-3 flex flex-wrap gap-2">
          {solarExecutives.map((exec) => (
            <button
              key={exec.id}
              type="button"
              onClick={() => onSelect(exec)}
              className={`rounded-md border px-2.5 py-1 font-mono text-[10px] transition ${
                selected.id === exec.id
                  ? "border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]"
                  : "border-[#BFC9D9]/15 bg-[#0B1220] text-[#BFC9D9] hover:border-[#00E5FF]/40 hover:text-white"
              }`}
            >
              {exec.name} ({exec.roleCode})
            </button>
          ))}
        </div>
      </div>

      <div className="ravs-panel rounded-xl p-6 lg:col-span-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-[#00E5FF]/40 bg-[#05070D] font-display text-lg font-bold text-[#00E5FF]">
            {selected.initials}
          </div>
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#00E5FF]">
              Co-Founder · {selected.roleCode}
            </div>
            <h3 className="font-display text-xl font-semibold text-white">
              {selected.name}
            </h3>
            <p className="text-xs text-[#BFC9D9]">
              {getDisplayDesignation(selected)}
            </p>
          </div>
        </div>

        <DepartmentVisualizer exec={selected} />

        <div className="mt-5">
          <h4 className="font-mono text-[11px] uppercase tracking-wider text-[#BFC9D9]/80">
            Executive Responsibilities
          </h4>
          <ul className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
            {selected.responsibilities.map((resp) => (
              <li
                key={resp}
                className="flex items-start gap-2 text-xs text-[#E2E8F0]"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00E5FF]" />
                <span>{resp}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
