"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Line, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { ArrowRight, Compass, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { TECHNOLOGY_NODES } from "@/data/technologies";
import {
  usePageVisible,
  useReducedMotion,
  useWebGLSupport,
} from "@/hooks/useEnvironment";
import type { TechnologyNode } from "@/types";

function CameraRig({
  selected,
  zoomOffset,
}: {
  selected: TechnologyNode | null;
  zoomOffset: number;
}) {
  const { camera } = useThree();
  const targetVec = useRef(new THREE.Vector3(0, 0.9, 12.5));

  useFrame(() => {
    if (selected) {
      const [x, y, z] = selected.position;
      const dir = new THREE.Vector3(x, y, z).normalize();
      const dist = Math.max(2.6, 4.4 + zoomOffset);
      targetVec.current.set(
        x + dir.x * dist * 0.55,
        y + 0.6,
        z + dir.z * dist * 0.55 + 2.2
      );
    } else {
      targetVec.current.set(0, 0.9, Math.max(7, 12.5 + zoomOffset));
    }
    camera.position.lerp(targetVec.current, 0.06);
  });

  return null;
}

function UniverseNetwork({
  selectedSlug,
  onSelect,
  active,
}: {
  selectedSlug: string | null;
  onSelect: (node: TechnologyNode) => void;
  active: boolean;
}) {
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (!active) return;
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.35;
      coreRef.current.rotation.x += delta * 0.12;
    }
  });

  return (
    <group>
      {/* Central RAVS TECH Core */}
      <mesh ref={coreRef}>
        <octahedronGeometry args={[0.92, 1]} />
        <meshStandardMaterial
          color="#0B1220"
          emissive="#00E5FF"
          emissiveIntensity={0.55}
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

      {/* Technology Nodes & Connections */}
      {TECHNOLOGY_NODES.map((node) => {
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
              <Html
                distanceFactor={11}
                position={[0, 0.38, 0]}
                center
                style={{ pointerEvents: "auto" }}
              >
                <button
                  type="button"
                  onClick={() => onSelect(node)}
                  className={`whitespace-nowrap rounded border px-2 py-0.5 font-mono text-[10px] tracking-wider transition ${isSelected
                    ? "border-[#00E5FF] bg-[#05070D]/95 text-[#00E5FF]"
                    : "border-[#BFC9D9]/25 bg-[#05070D]/80 text-white hover:border-[#00E5FF]/60"
                    }`}
                >
                  {node.shortLabel}
                </button>
              </Html>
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
              className={`rounded border px-2.5 py-1 font-mono text-[11px] transition ${use3D
                ? "border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]"
                : "border-[#BFC9D9]/20 text-[#BFC9D9] hover:text-white disabled:opacity-40"
                }`}
            >
              3D Universe
            </button>
            <button
              type="button"
              onClick={() => setViewMode("2d")}
              className={`rounded border px-2.5 py-1 font-mono text-[11px] transition ${!use3D
                ? "border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]"
                : "border-[#BFC9D9]/20 text-[#BFC9D9] hover:text-white"
                }`}
            >
              2D Accessible Directory
            </button>
          </div>
        </div>

        {use3D ? (
          <div className="relative h-[460px] w-full overflow-hidden rounded-xl border border-[#BFC9D9]/15 bg-[#05070D]">
            <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.9, 12.5], fov: 50 }}>
              <ambientLight intensity={0.5} />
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
              />
              <OrbitControls enablePan={false} minDistance={4} maxDistance={14} />
            </Canvas>

            <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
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
                  className={`rounded-lg border p-3.5 text-left transition ${activeNode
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
              className={`rounded border px-2.5 py-1 font-mono text-[11px] transition ${selected.slug === node.slug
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
