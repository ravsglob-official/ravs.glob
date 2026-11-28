"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Line, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { Pause, Play } from "lucide-react";
import { OFFICIAL_EXECUTIVES } from "@/config/company";
import {
  usePageVisible,
  useReducedMotion,
  useWebGLSupport,
} from "@/hooks/useEnvironment";
import type { ExecutiveProfile } from "@/types";

const DISPLAY_DESIGNATIONS: Record<string, string> = {
  CEO: "Co-Founder & CEO (Chief Executive Officer)",
  CTO: "Co-Founder & CTO (Chief Technology Officer)",
  CSMO: "Co-Founder & CSMO (Chief Strategy & Markets Officer)",
  CEMO: "Co-Founder & CEMO (Chief Engineering & Mobility Officer)",
  CFOO: "Co-Founder & CFOO (Chief Finance & Operations Officer)",
};

function getFounderDesignation(exec: ExecutiveProfile): string {
  return (
    DISPLAY_DESIGNATIONS[String(exec.roleCode).toUpperCase()] ||
    exec.designation
  );
}

/**
 * Uses the existing OFFICIAL_EXECUTIVES data source and assigns exact 72-degree
 * (2π / 5) orbital angles so all five founders revolve independently around the core.
 */
function getFiveOrbitalExecutives(
  input?: ExecutiveProfile[]
): ExecutiveProfile[] {
  const source = input && input.length > 0 ? input : OFFICIAL_EXECUTIVES;
  const byRole = new Map<string, ExecutiveProfile>();
  for (const exec of source) {
    byRole.set(String(exec.roleCode).toUpperCase(), exec);
  }

  const fiveFounders = OFFICIAL_EXECUTIVES.map((official) => {
    const match = byRole.get(String(official.roleCode).toUpperCase());
    return match ? { ...official, ...match } : official;
  });

  const angleStep = (Math.PI * 2) / fiveFounders.length; // Exactly 72 degrees (2π / 5)
  return fiveFounders.map((exec, index) => ({
    ...exec,
    orbitAngle: index * angleStep,
  }));
}

function ResponsiveCamera() {
  const { camera, size } = useThree();

  useEffect(() => {
    if (size.width < 480) {
      camera.position.set(0, 7.6, 13.4);
    } else if (size.width < 768) {
      camera.position.set(0, 6.6, 11.6);
    } else {
      camera.position.set(0, 5.8, 10.2);
    }
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width]);

  return null;
}

function CentralRavsSphere({ active }: { active: boolean }) {
  const sphereRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (!active) return;
    if (sphereRef.current) {
      sphereRef.current.rotation.y += delta * 0.25;
      sphereRef.current.rotation.x += delta * 0.08;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.16;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      <mesh ref={sphereRef}>
        <icosahedronGeometry args={[0.92, 1]} />
        <meshStandardMaterial
          color="#0B1220"
          emissive="#00E5FF"
          emissiveIntensity={0.6}
          transparent
          opacity={0.7}
          wireframe
        />
      </mesh>
      <mesh ref={ringRef} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[1.18, 0.012, 16, 80]} />
        <meshBasicMaterial color="#00E5FF" transparent opacity={0.35} />
      </mesh>
    </group>
  );
}

function LeadershipOrbit({
  executives,
  selectedId,
  hoveredId,
  onSelect,
  onHoverChange,
  active,
  paused,
  labelRefs,
}: {
  executives: ExecutiveProfile[];
  selectedId: string;
  hoveredId: string | null;
  onSelect: (exec: ExecutiveProfile) => void;
  onHoverChange: (id: string | null) => void;
  active: boolean;
  paused: boolean;
  labelRefs: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
}) {
  const orbitGroupRef = useRef<THREE.Group>(null);
  const { camera, size } = useThree();
  const projVec = useRef(new THREE.Vector3());

  const radius = size.width < 480 ? 2.75 : size.width < 768 ? 3.3 : 3.85;

  useFrame((_, delta) => {
    if (active && !paused && orbitGroupRef.current) {
      orbitGroupRef.current.rotation.y += delta * 0.24;
    }

    // Project each planet's live 3D world position to 2D canvas coordinates for zero-flicker DOM labels
    const rotY = orbitGroupRef.current ? orbitGroupRef.current.rotation.y : 0;
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);

    for (const exec of executives) {
      const el = labelRefs.current[exec.id];
      if (!el) continue;

      const lx = Math.cos(exec.orbitAngle) * radius;
      const lz = Math.sin(exec.orbitAngle) * radius;
      // Rotate around Y axis matching orbitGroupRef.rotation.y
      const wx = lx * cosR + lz * sinR;
      const wz = -lx * sinR + lz * cosR;
      const wy = 0.54;

      projVec.current.set(wx, wy, wz).project(camera);

      const rawX = (projVec.current.x * 0.5 + 0.5) * size.width;
      const rawY = (-projVec.current.y * 0.5 + 0.5) * size.height;

      const halfW = (el.offsetWidth || 150) / 2 + 8;
      const halfH = (el.offsetHeight || 44) / 2 + 8;
      const clampedX = Math.max(halfW, Math.min(size.width - halfW, rawX));
      const clampedY = Math.max(halfH, Math.min(size.height - halfH, rawY));

      // Closer nodes (higher z in NDC / smaller projVec.z) layer cleanly above farther nodes
      const depthZ = Math.round((1 - projVec.current.z) * 100);
      el.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, -50%)`;
      el.style.zIndex = String(exec.id === selectedId ? 80 : Math.max(30, 30 + depthZ));
      el.style.opacity = "1";
    }
  });

  return (
    <group>
      <ResponsiveCamera />
      <CentralRavsSphere active={active} />

      {/* Orbital ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.015, 16, 120]} />
        <meshBasicMaterial color="#2563EB" transparent opacity={0.5} />
      </mesh>

      {/* Exactly five independent co-founder nodes at 72° intervals */}
      <group ref={orbitGroupRef}>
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
                opacity={isSelected ? 0.92 : isHovered ? 0.72 : 0.35}
              />

              <mesh
                position={pos}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  onHoverChange(exec.id);
                  document.body.style.cursor = "pointer";
                }}
                onPointerOut={() => {
                  onHoverChange(null);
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
                  emissiveIntensity={isSelected ? 1.05 : isHovered ? 0.78 : 0.45}
                />
              </mesh>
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
      metrics: [
        "Vision Alignment",
        "AI R&D Pipeline",
        "Client Partnerships",
        "Product Execution",
      ],
    },
    cto: {
      title: "Full-Stack Infrastructure & Security Topology",
      metrics: [
        "Distributed APIs",
        "PostgreSQL RLS",
        "System Scalability",
        "Security Hardening",
      ],
    },
    csmo: {
      title: "Market Intelligence & Strategic Growth Framework",
      metrics: [
        "Capital Markets Study",
        "Opportunity Modeling",
        "Financial Analysis",
        "Growth Planning",
      ],
    },
    cemo: {
      title: "Mechanical, Mobility & Physical Systems Engineering",
      metrics: [
        "Mechanical CAD",
        "Mobility Prototypes",
        "Hardware Integration",
        "Thermal / Motion Testing",
      ],
    },
    cfoo: {
      title: "Financial Planning, Procurement & Operations Matrix",
      metrics: [
        "Budget Allocation",
        "Component Procurement",
        "Logistics Control",
        "Cost Optimization",
      ],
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
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [pausedBySelection, setPausedBySelection] = useState(false);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const webglSupported = useWebGLSupport();
  const reducedMotion = useReducedMotion();
  const pageVisible = usePageVisible();

  const solarExecutives = getFiveOrbitalExecutives(executives);
  const selected =
    solarExecutives.find((e) => e.id === selectedId) || solarExecutives[0];
  const use3D = viewMode === "3d" && webglSupported && !reducedMotion;
  const isRotationPaused = Boolean(hoveredNodeId) || pausedBySelection;

  const handleSelectFounder = (exec: ExecutiveProfile) => {
    onSelect(exec);
    setPausedBySelection(true);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#00E5FF]">
            Five Minds · RAVS TECH Orbital Leadership Network
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {use3D ? (
              <button
                type="button"
                onClick={() => setPausedBySelection((p) => !p)}
                className="inline-flex items-center gap-1 rounded border border-[#BFC9D9]/25 bg-[#0B1220] px-2.5 py-1 font-mono text-[11px] text-[#BFC9D9] transition hover:border-[#00E5FF] hover:text-[#00E5FF]"
              >
                {pausedBySelection ? (
                  <>
                    <Play className="h-3 w-3" /> Resume Orbit
                  </>
                ) : (
                  <>
                    <Pause className="h-3 w-3" /> Pause Orbit
                  </>
                )}
              </button>
            ) : null}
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
          <div
            data-testid="leadership-solar-canvas"
            className="relative h-[460px] w-full overflow-hidden rounded-xl border border-[#BFC9D9]/15 bg-[#05070D] sm:h-[520px]"
          >
            <Canvas
              dpr={[1, 1.5]}
              camera={{ position: [0, 5.8, 10.2], fov: 42 }}
              onPointerMissed={() => setPausedBySelection(false)}
            >
              <ambientLight intensity={0.6} />
              <pointLight position={[6, 7, 6]} intensity={1.8} color="#00E5FF" />
              <pointLight position={[-6, -4, -6]} intensity={1.3} color="#2563EB" />
              <LeadershipOrbit
                executives={solarExecutives}
                selectedId={selected.id}
                hoveredId={hoveredNodeId}
                onSelect={handleSelectFounder}
                onHoverChange={setHoveredNodeId}
                active={pageVisible}
                paused={isRotationPaused}
                labelRefs={labelRefs}
              />
              <OrbitControls
                enablePan={false}
                minDistance={7.5}
                maxDistance={16}
                minPolarAngle={Math.PI / 6}
                maxPolarAngle={Math.PI / 2.25}
              />
            </Canvas>

            {/* Stationary, front-facing RAVS TECH brand centered permanently inside the rotating sphere */}
            <div
              data-testid="leadership-central-brand"
              className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-full px-3.5 py-1.5 select-none"
              style={{
                background:
                  "radial-gradient(circle, rgba(5, 7, 13, 0.92) 50%, rgba(5, 7, 13, 0.5) 82%, transparent 100%)",
              }}
            >
              <span
                className="whitespace-nowrap font-display text-xs font-extrabold tracking-[0.26em] text-[#E6FDFF] sm:text-sm"
                style={{
                  textShadow:
                    "0 0 8px rgba(0, 229, 255, 0.95), 0 0 20px rgba(0, 229, 255, 0.78), 0 0 34px rgba(37, 99, 235, 0.6)",
                }}
              >
                RAVS TECH
              </span>
            </div>

            {/* Five projected 2D DOM planet labels — immune to React 19 / drei Html portal drop */}
            {solarExecutives.map((exec) => {
              const isSelected = selected.id === exec.id;
              const fullDesignation = getFounderDesignation(exec);
              return (
                <button
                  key={exec.id}
                  ref={(el) => {
                    labelRefs.current[exec.id] = el;
                  }}
                  type="button"
                  data-testid={`founder-node-${exec.roleCode.toLowerCase()}`}
                  onMouseEnter={() => setHoveredNodeId(exec.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  onClick={() => handleSelectFounder(exec)}
                  aria-label={`${exec.name} — ${fullDesignation}`}
                  style={{ opacity: 0, willChange: "transform" }}
                  className={`absolute left-0 top-0 flex w-[124px] flex-col items-center rounded-lg border px-1.5 py-1 text-center backdrop-blur-md transition-colors sm:w-[154px] sm:px-2 sm:py-1 ${
                    isSelected
                      ? "border-[#00E5FF] bg-[#05070D]/95 shadow-[0_0_16px_rgba(0,229,255,0.35)]"
                      : "border-[#BFC9D9]/35 bg-[#05070D]/90 hover:border-[#00E5FF]/85"
                  }`}
                >
                  <span
                    className={`block w-full font-display text-[9px] font-bold leading-tight tracking-wide sm:text-[10px] ${
                      isSelected ? "text-[#00E5FF]" : "text-white"
                    }`}
                  >
                    {exec.name}
                  </span>
                  <span className="mt-0.5 block w-full font-mono text-[7.5px] leading-snug text-[#BFC9D9] sm:text-[8px]">
                    {fullDesignation}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid gap-3 rounded-xl border border-[#BFC9D9]/15 bg-[#0B1220] p-5 sm:grid-cols-2">
            {solarExecutives.map((exec) => (
              <button
                key={exec.id}
                type="button"
                onClick={() => handleSelectFounder(exec)}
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
                    {getFounderDesignation(exec)}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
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
              {getFounderDesignation(selected)}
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
