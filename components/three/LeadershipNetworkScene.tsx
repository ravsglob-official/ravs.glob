"use client";

import { useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, Line, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { OFFICIAL_EXECUTIVES } from "@/config/company";
import {
  usePageVisible,
  useReducedMotion,
  useWebGLSupport,
} from "@/hooks/useEnvironment";
import type { ExecutiveProfile } from "@/types";

function ensureSolarExecutives(input?: ExecutiveProfile[]): ExecutiveProfile[] {
  const base = input && input.length > 0 ? input : OFFICIAL_EXECUTIVES;
  const visible = base.filter(
    (e) => e.isActive !== false && e.showInSolarSystem !== false
  );
  const list = visible.length > 0 ? visible : OFFICIAL_EXECUTIVES;

  // Guarantee RAMKRISHNAMOORTHY KR (CEO) is present unless explicitly hidden by admin
  const explicitlyHiddenCeo = base.some(
    (e) =>
      (e.slug === "ramkrishnamoorthy-kr" || e.roleCode === "CEO") &&
      (e.showInSolarSystem === false || e.isActive === false)
  );
  const hasCeo = list.some(
    (e) =>
      e.slug === "ramkrishnamoorthy-kr" ||
      e.roleCode === "CEO" ||
      e.name.toUpperCase().includes("RAMKRISHNAMOORTHY")
  );
  const ceoDefault = OFFICIAL_EXECUTIVES.find((e) => e.roleCode === "CEO");
  const finalList =
    !hasCeo && !explicitlyHiddenCeo && ceoDefault ? [ceoDefault, ...list] : list;

  // Dynamically space orbital angles evenly so adding/removing nodes never breaks the layout
  return finalList.map((exec, idx, arr) => ({
    ...exec,
    orbitAngle: ((Math.PI * 2) / Math.max(arr.length, 1)) * idx,
  }));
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
  const groupRef = useRef<THREE.Group>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useFrame((_, delta) => {
    if (!active) return;
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.14;
    }
  });

  const radius = executives.length > 6 ? 3.5 : 3.1;

  return (
    <group ref={groupRef}>
      {/* Central RAVS Intelligence Core */}
      <mesh>
        <icosahedronGeometry args={[0.85, 1]} />
        <meshStandardMaterial
          color="#0B1220"
          emissive="#00E5FF"
          emissiveIntensity={0.6}
          wireframe
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.014, 16, 100]} />
        <meshBasicMaterial color="#2563EB" transparent opacity={0.45} />
      </mesh>

      {/* Dynamic Co-Founder Orbital Nodes (including RAMKRISHNAMOORTHY KR — CEO) */}
      {executives.map((exec) => {
        const x = Math.cos(exec.orbitAngle) * radius;
        const z = Math.sin(exec.orbitAngle) * radius;
        const pos: [number, number, number] = [x, 0, z];
        const isSelected = selectedId === exec.id;
        const isHovered = hoveredId === exec.id;

        return (
          <group key={exec.id}>
            <Line
              points={[[0, 0, 0], pos]}
              color={isSelected || isHovered ? "#00E5FF" : "#2563EB"}
              transparent
              opacity={isSelected ? 0.9 : isHovered ? 0.65 : 0.35}
            />
            <mesh
              position={pos}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredId(exec.id);
              }}
              onPointerOut={() => setHoveredId(null)}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(exec);
              }}
            >
              <sphereGeometry
                args={[isSelected ? 0.36 : isHovered ? 0.31 : 0.27, 20, 20]}
              />
              <meshStandardMaterial
                color={exec.accentColor}
                emissive={exec.accentColor}
                emissiveIntensity={isSelected ? 1.0 : isHovered ? 0.75 : 0.4}
              />
              <Html distanceFactor={10} position={[0, 0.56, 0]} center>
                <button
                  type="button"
                  onClick={() => onSelect(exec)}
                  title={`${exec.name} — ${exec.designation}`}
                  className={`whitespace-nowrap rounded border px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider transition ${
                    isSelected
                      ? "border-[#00E5FF] bg-[#05070D]/95 text-[#00E5FF] shadow-md shadow-[#00E5FF]/25"
                      : "border-[#BFC9D9]/30 bg-[#05070D]/85 text-white hover:border-[#00E5FF]"
                  }`}
                >
                  {exec.initials} · {exec.roleCode}
                </button>
              </Html>
            </mesh>
          </group>
        );
      })}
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
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#00E5FF]">
            {solarExecutives.length} Co-Founders · Orbital Leadership Network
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
          <div className="h-[400px] w-full overflow-hidden rounded-xl border border-[#BFC9D9]/15 bg-[#05070D]">
            <Canvas dpr={[1, 1.5]} camera={{ position: [0, 3.2, 6.6], fov: 45 }}>
              <ambientLight intensity={0.55} />
              <pointLight position={[5, 6, 5]} intensity={1.7} color="#00E5FF" />
              <pointLight position={[-5, -4, -5]} intensity={1.2} color="#2563EB" />
              <LeadershipOrbit
                executives={solarExecutives}
                selectedId={selected.id}
                onSelect={onSelect}
                active={pageVisible}
              />
              <OrbitControls enablePan={false} minDistance={4.2} maxDistance={10} />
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
                    {exec.roleCode} · {exec.department}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Quick Executive Node Selector Strip (guarantees instant 1-click access to all nodes including CEO) */}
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
            <p className="text-xs text-[#BFC9D9]">{selected.designation}</p>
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
