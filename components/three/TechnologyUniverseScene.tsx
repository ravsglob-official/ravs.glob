"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Line, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { ArrowRight, Compass, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { TECHNOLOGY_NODES } from "@/data/technologies";
import {
  usePageVisible,
  useReducedMotion,
  useWebGLSupport,
} from "@/hooks/useEnvironment";
import type { TechnologyNode } from "@/types";

const SATELLITE_TECH_NODES = TECHNOLOGY_NODES.filter(
  (n) => n.slug !== "research-and-development"
);
const RD_NODE = TECHNOLOGY_NODES.find(
  (n) => n.slug === "research-and-development"
);

function CameraRig({
  selected,
  zoomOffset,
}: {
  selected: TechnologyNode | null;
  zoomOffset: number;
}) {
  const { camera } = useThree();
  const targetVec = useRef(new THREE.Vector3(0, 1.1, 14.5));

  useFrame(() => {
    if (selected && selected.slug !== "research-and-development") {
      const [x, y, z] = selected.position;
      const dir = new THREE.Vector3(x, y, z).normalize();
      const dist = Math.max(4.5, 6.2 + zoomOffset);
      targetVec.current.set(
        x * 0.45 + dir.x * dist * 0.4,
        y * 0.45 + 0.9,
        Math.max(8.5, z * 0.45 + dir.z * dist * 0.4 + 6.5)
      );
    } else {
      targetVec.current.set(0, 1.1, Math.max(9.5, 14.5 + zoomOffset));
    }
    camera.position.lerp(targetVec.current, 0.06);
  });

  return null;
}

function UniverseNetwork({
  selectedSlug,
  onSelect,
  active,
  labelRefs,
}: {
  selectedSlug: string | null;
  onSelect: (node: TechnologyNode) => void;
  active: boolean;
  labelRefs: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
}) {
  const coreRef = useRef<THREE.Mesh>(null);
  const { camera, size } = useThree();
  const projVec = useRef(new THREE.Vector3());
  const networkScale = size.width < 480 ? 0.72 : size.width < 640 ? 0.85 : 1;

  useFrame((_, delta) => {
    if (active && coreRef.current) {
      coreRef.current.rotation.y += delta * 0.35;
      coreRef.current.rotation.x += delta * 0.12;
    }

    // Project all 9 satellite technology nodes to clamped 2D canvas positions
    for (const node of SATELLITE_TECH_NODES) {
      const el = labelRefs.current[node.slug];
      if (!el) continue;

      projVec.current
        .set(
          node.position[0] * networkScale,
          (node.position[1] + 0.44) * networkScale,
          node.position[2] * networkScale
        )
        .project(camera);

      const rawX = (projVec.current.x * 0.5 + 0.5) * size.width;
      const rawY = (-projVec.current.y * 0.5 + 0.5) * size.height;

      const halfW = (el.offsetWidth || 80) / 2 + 8;
      const halfH = (el.offsetHeight || 24) / 2 + 8;
      const clampedX = Math.max(halfW, Math.min(size.width - halfW, rawX));
      const clampedY = Math.max(halfH, Math.min(size.height - halfH - 36, rawY));

      const depthZ = Math.round((1 - projVec.current.z) * 100);
      el.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, -50%)`;
      el.style.zIndex = String(
        node.slug === selectedSlug ? 80 : Math.max(25, 25 + depthZ)
      );
      el.style.opacity = "1";
    }
  });

  return (
    <group scale={networkScale}>
      {/* Central RAVS TECH — Research & Development Core */}
      <mesh
        ref={coreRef}
        onClick={(e) => {
          e.stopPropagation();
          if (RD_NODE) onSelect(RD_NODE);
        }}
      >
        <octahedronGeometry args={[0.92, 1]} />
        <meshStandardMaterial
          color="#0B1220"
          emissive="#00E5FF"
          emissiveIntensity={0.55}
          transparent
          opacity={0.72}
          wireframe
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.55, 24, 24]} />
        <meshStandardMaterial
          color="#2563EB"
          emissive="#2563EB"
          emissiveIntensity={0.7}
          metalness={0.6}
          roughness={0.2}
        />
      </mesh>

      {/* Nine Technology Nodes & Connections */}
      {SATELLITE_TECH_NODES.map((node) => {
        const isSelected = selectedSlug === node.slug;
        return (
          <group key={node.slug}>
            <Line
              points={[[0, 0, 0], node.position]}
              color={isSelected ? "#00E5FF" : "#2563EB"}
              transparent
              opacity={isSelected ? 0.9 : 0.3}
              lineWidth={isSelected ? 2 : 1}
            />
            <mesh
              position={node.position}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(node);
              }}
            >
              <sphereGeometry args={[isSelected ? 0.3 : 0.2, 18, 18]} />
              <meshStandardMaterial
                color={node.color}
                emissive={node.color}
                emissiveIntensity={isSelected ? 1.1 : 0.45}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export default function TechnologyUniverseScene() {
  const [selected, setSelected] = useState<TechnologyNode>(TECHNOLOGY_NODES[0]);
  const [zoomOffset, setZoomOffset] = useState(0);
  const [focusSelected, setFocusSelected] = useState(false);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const handleSelect = (node: TechnologyNode) => {
    setSelected(node);
    setFocusSelected(true);
  };
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const webglSupported = useWebGLSupport();
  const reducedMotion = useReducedMotion();
  const pageVisible = usePageVisible();

  const use3D = viewMode === "3d" && webglSupported && !reducedMotion;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left 3D / 2D Interactive Stage */}
      <div className="lg:col-span-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-xs text-[#00E5FF]">
            <Compass className="h-4 w-4" />
            <span>Interactive Technology Ecosystem</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode("3d")}
              disabled={!webglSupported || reducedMotion}
              className={`rounded border px-2.5 py-1 font-mono text-[11px] transition ${
                use3D
                  ? "border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]"
                  : "border-[#BFC9D9]/20 text-[#BFC9D9] hover:text-white disabled:opacity-40"
              }`}
            >
              3D Universe
            </button>
            <button
              type="button"
              onClick={() => setViewMode("2d")}
              className={`rounded border px-2.5 py-1 font-mono text-[11px] transition ${
                !use3D
                  ? "border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]"
                  : "border-[#BFC9D9]/20 text-[#BFC9D9] hover:text-white"
              }`}
            >
              2D Accessible Directory
            </button>
          </div>
        </div>

        {use3D ? (
          <div className="relative h-[480px] w-full overflow-hidden rounded-xl border border-[#BFC9D9]/15 bg-[#05070D]">
            <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1.1, 14.5], fov: 46 }}>
              <ambientLight intensity={0.55} />
              <pointLight position={[8, 6, 8]} intensity={1.6} color="#00E5FF" />
              <pointLight position={[-8, -6, -4]} intensity={1.1} color="#2563EB" />
              <CameraRig
                selected={focusSelected ? selected : null}
                zoomOffset={zoomOffset}
              />
              <UniverseNetwork
                selectedSlug={selected.slug}
                onSelect={handleSelect}
                active={pageVisible}
                labelRefs={labelRefs}
              />
              <OrbitControls enablePan={false} minDistance={7} maxDistance={18} />
            </Canvas>

            {/* Stationary central RAVS TECH — Research & Development core label */}
            <button
              type="button"
              data-testid="tech-central-brand"
              onClick={() => RD_NODE && handleSelect(RD_NODE)}
              className="absolute left-1/2 top-1/2 z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-xl px-3 py-1.5 text-center transition hover:scale-105 select-none"
              style={{
                background:
                  "radial-gradient(circle, rgba(5, 7, 13, 0.94) 54%, rgba(5, 7, 13, 0.56) 84%, transparent 100%)",
              }}
            >
              <span
                className="whitespace-nowrap font-display text-xs font-extrabold tracking-[0.24em] text-[#E6FDFF] sm:text-sm"
                style={{
                  textShadow:
                    "0 0 8px rgba(0, 229, 255, 0.95), 0 0 20px rgba(0, 229, 255, 0.78)",
                }}
              >
                RAVS TECH
              </span>
              <span className="mt-0.5 whitespace-nowrap font-mono text-[8.5px] font-semibold tracking-wider text-[#00E5FF]">
                Research &amp; Development
              </span>
            </button>

            {/* Nine projected 2D DOM technology labels */}
            {SATELLITE_TECH_NODES.map((node) => {
              const isSelected = selected.slug === node.slug;
              return (
                <button
                  key={node.slug}
                  ref={(el) => {
                    labelRefs.current[node.slug] = el;
                  }}
                  type="button"
                  data-testid={`tech-node-${node.slug}`}
                  onClick={() => handleSelect(node)}
                  style={{ opacity: 0, willChange: "transform" }}
                  className={`absolute left-0 top-0 whitespace-nowrap rounded border px-2 py-0.5 font-mono text-[10px] tracking-wider backdrop-blur-sm transition-colors ${
                    isSelected
                      ? "border-[#00E5FF] bg-[#05070D]/95 text-[#00E5FF] shadow-[0_0_12px_rgba(0,229,255,0.35)]"
                      : "border-[#BFC9D9]/30 bg-[#05070D]/88 text-white hover:border-[#00E5FF]/70"
                  }`}
                >
                  {node.shortLabel}
                </button>
              );
            })}

            <div className="absolute bottom-3 left-3 right-3 z-30 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => setZoomOffset((z) => Math.max(-2.5, z - 0.8))}
                  className="rounded border border-[#BFC9D9]/20 bg-[#05070D]/85 p-1.5 text-[#BFC9D9] hover:border-[#00E5FF]/50 hover:text-white"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => setZoomOffset((z) => Math.min(3.0, z + 0.8))}
                  className="rounded border border-[#BFC9D9]/20 bg-[#05070D]/85 p-1.5 text-[#BFC9D9] hover:border-[#00E5FF]/50 hover:text-white"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoomOffset(0);
                    setSelected(TECHNOLOGY_NODES[0]);
                    setFocusSelected(false);
                  }}
                  className="inline-flex items-center gap-1 rounded border border-[#BFC9D9]/20 bg-[#05070D]/85 px-2.5 py-1.5 font-mono text-[11px] text-[#BFC9D9] hover:border-[#00E5FF]/50 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#BFC9D9]/80">
                Select any node to inspect
              </span>
            </div>
          </div>
        ) : (
          <div className="grid gap-2.5 rounded-xl border border-[#BFC9D9]/15 bg-[#0B1220] p-4 sm:grid-cols-2">
            {TECHNOLOGY_NODES.map((node) => {
              const activeNode = selected.slug === node.slug;
              return (
                <button
                  key={node.slug}
                  type="button"
                  onClick={() => handleSelect(node)}
                  className={`rounded-lg border p-3.5 text-left transition ${
                    activeNode
                      ? "border-[#00E5FF] bg-[#00E5FF]/10"
                      : "border-[#BFC9D9]/15 bg-[#05070D]/70 hover:border-[#00E5FF]/40"
                  }`}
                >
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#00E5FF]">
                    {node.shortLabel}
                  </div>
                  <div className="mt-1 font-display text-sm font-semibold text-white">
                    {node.name}
                  </div>
                  <p className="mt-1 text-xs text-[#BFC9D9]">{node.tagline}</p>
                </button>
              );
            })}
          </div>
        )}

        {/* Quick node selector strip */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {TECHNOLOGY_NODES.map((node) => (
            <button
              key={node.slug}
              type="button"
              onClick={() => setSelected(node)}
              className={`rounded border px-2.5 py-1 font-mono text-[11px] transition ${
                selected.slug === node.slug
                  ? "border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]"
                  : "border-[#BFC9D9]/15 bg-[#0B1220] text-[#BFC9D9] hover:border-[#00E5FF]/40 hover:text-white"
              }`}
            >
              {node.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Right Selected Domain Details */}
      <div className="ravs-panel flex flex-col justify-between rounded-xl p-6 lg:col-span-5">
        <div>
          <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#00E5FF]">
            Selected Technology Node
          </div>
          <h3 className="mt-2 font-display text-2xl font-semibold text-white">
            {selected.name}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-[#BFC9D9]">
            {selected.description}
          </p>

          <div className="mt-5">
            <h4 className="font-mono text-[11px] uppercase tracking-wider text-[#BFC9D9]/80">
              Real-World Applications
            </h4>
            <ul className="mt-2 space-y-1.5 text-sm text-white/90">
              {selected.applications.map((app) => (
                <li key={app} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00E5FF]" />
                  <span>{app}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5">
            <h4 className="font-mono text-[11px] uppercase tracking-wider text-[#BFC9D9]/80">
              Core Engineering Capabilities
            </h4>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {selected.capabilities.map((cap) => (
                <span
                  key={cap}
                  className="rounded border border-[#2563EB]/35 bg-[#2563EB]/10 px-2.5 py-1 font-mono text-[11px] text-[#93C5FD]"
                >
                  {cap}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3 border-t border-[#BFC9D9]/10 pt-5">
          <Link
            href={`/technologies/${selected.slug}`}
            className="inline-flex items-center gap-2 rounded border border-[#BFC9D9]/25 px-4 py-2 text-xs font-medium text-white transition hover:border-[#00E5FF] hover:text-[#00E5FF]"
          >
            Deep Dive
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href={`/enquiry?category=${encodeURIComponent(selected.name)}`}
            className="inline-flex items-center gap-2 rounded bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
          >
            Start a Project
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
