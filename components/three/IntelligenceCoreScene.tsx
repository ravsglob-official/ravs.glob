"use client";

import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Line } from "@react-three/drei";
import * as THREE from "three";
import { RotateCcw, Sparkles } from "lucide-react";
import {
  usePageVisible,
  useReducedMotion,
  useWebGLSupport,
} from "@/hooks/useEnvironment";

function CoreGeometry({
  active,
  energyLevel,
}: {
  active: boolean;
  energyLevel: number;
}) {
  const coreGroupRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const pulseRef = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const { nodes, edges, particlePositions } = useMemo(() => {
    const nodeCoords: [number, number, number][] = [];
    const nodeCount = 26;
    for (let i = 0; i < nodeCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.95;
      nodeCoords.push([
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta),
      ]);
    }

    const edgePairs: [[number, number, number], [number, number, number]][] = [];
    for (let i = 0; i < nodeCoords.length; i++) {
      for (let j = i + 1; j < nodeCoords.length; j++) {
        const dx = nodeCoords[i][0] - nodeCoords[j][0];
        const dy = nodeCoords[i][1] - nodeCoords[j][1];
        const dz = nodeCoords[i][2] - nodeCoords[j][2];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < 1.75) {
          edgePairs.push([nodeCoords[i], nodeCoords[j]]);
        }
      }
    }

    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const radius = 2.7 + (i % 7) * 0.34;
      const theta = (i * 1.6180339) * Math.PI * 2;
      const phi = Math.acos(2 * ((i * 0.381966) % 1) - 1);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi);
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }

    return { nodes: nodeCoords, edges: edgePairs, particlePositions: positions };
  }, []);

  useFrame((state, delta) => {
    if (!active) return;
    const speed = 0.25 + energyLevel * 0.35;
    if (coreGroupRef.current) {
      coreGroupRef.current.rotation.y += delta * speed;
      coreGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        coreGroupRef.current.rotation.x,
        state.pointer.y * 0.25,
        0.05
      );
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.35 * speed;
      ring1Ref.current.rotation.x += delta * 0.12;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y -= delta * 0.4 * speed;
      ring2Ref.current.rotation.z -= delta * 0.15;
    }
    if (pulseRef.current) {
      const t = (state.clock.elapsedTime * 0.7) % 1;
      const scale = 1.0 + t * 1.4;
      pulseRef.current.scale.setScalar(scale);
      const mat = pulseRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - t) * 0.32;
    }
    if (particlesRef.current) {
      particlesRef.current.rotation.y -= delta * 0.06;
    }
  });

  return (
    <group>
      <group ref={coreGroupRef}>
        {/* Inner glowing icosahedron */}
        <mesh>
          <icosahedronGeometry args={[1.05, 1]} />
          <meshStandardMaterial
            color="#0B1220"
            emissive="#2563EB"
            emissiveIntensity={0.65}
            metalness={0.85}
            roughness={0.2}
          />
        </mesh>

        {/* Outer holographic wireframe sphere */}
        <mesh>
          <icosahedronGeometry args={[1.42, 2]} />
          <meshBasicMaterial
            color="#00E5FF"
            wireframe
            transparent
            opacity={0.28}
          />
        </mesh>

        {/* Energy pulse shell */}
        <mesh ref={pulseRef}>
          <sphereGeometry args={[1.15, 24, 24]} />
          <meshBasicMaterial
            color="#00E5FF"
            wireframe
            transparent
            opacity={0.2}
          />
        </mesh>

        {/* Neural nodes */}
        {nodes.map((pos, idx) => (
          <mesh key={idx} position={pos}>
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshBasicMaterial color={idx % 3 === 0 ? "#00E5FF" : "#60A5FA"} />
          </mesh>
        ))}

        {/* Interconnected pathways */}
        {edges.map(([start, end], idx) => (
          <Line
            key={idx}
            points={[start, end]}
            color={idx % 2 === 0 ? "#00E5FF" : "#2563EB"}
            transparent
            opacity={0.22}
            lineWidth={1}
          />
        ))}
      </group>

      {/* Orbital rings */}
      <mesh ref={ring1Ref} rotation={[Math.PI / 2.6, 0.3, 0]}>
        <torusGeometry args={[2.55, 0.014, 16, 96]} />
        <meshBasicMaterial color="#00E5FF" transparent opacity={0.5} />
      </mesh>
      <mesh ref={ring2Ref} rotation={[-Math.PI / 3, 0.6, 0.4]}>
        <torusGeometry args={[2.95, 0.012, 16, 96]} />
        <meshBasicMaterial color="#2563EB" transparent opacity={0.48} />
      </mesh>

      {/* Floating digital particles */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particlePositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#BFC9D9"
          size={0.032}
          transparent
          opacity={0.65}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

function StaticCoreFallback() {
  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-xl border border-[#BFC9D9]/15 bg-[#0B1220]"
      role="img"
      aria-label="RAVS TECH Intelligence Core visualization"
    >
      <svg
        viewBox="0 0 400 400"
        className="h-72 w-72 sm:h-96 sm:w-96"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="ravsCoreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#2563EB" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#05070D" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="200" cy="200" r="170" fill="url(#ravsCoreGlow)" />
        <ellipse
          cx="200"
          cy="200"
          rx="145"
          ry="56"
          fill="none"
          stroke="#00E5FF"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          transform="rotate(-22 200 200)"
        />
        <ellipse
          cx="200"
          cy="200"
          rx="155"
          ry="62"
          fill="none"
          stroke="#2563EB"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          transform="rotate(34 200 200)"
        />
        <circle
          cx="200"
          cy="200"
          r="76"
          fill="#0B1220"
          stroke="#00E5FF"
          strokeWidth="1.5"
        />
        <polygon
          points="200,136 255,168 255,232 200,264 145,232 145,168"
          fill="none"
          stroke="#60A5FA"
          strokeWidth="1.2"
        />
        <text
          x="200"
          y="205"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="14"
          fontFamily="monospace"
          letterSpacing="4"
        >
          RAVS CORE
        </text>
      </svg>
    </div>
  );
}

export default function IntelligenceCoreScene() {
  const webglSupported = useWebGLSupport();
  const reducedMotion = useReducedMotion();
  const pageVisible = usePageVisible();
  const [energyLevel, setEnergyLevel] = useState(0.5);
  const [resetSeed, setResetSeed] = useState(0);

  if (!webglSupported || reducedMotion) {
    return (
      <div className="relative h-[360px] w-full sm:h-[460px] lg:h-[520px]">
        <StaticCoreFallback />
        <div className="absolute bottom-3 left-3 rounded border border-[#BFC9D9]/15 bg-[#05070D]/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#BFC9D9]">
          {reducedMotion ? "Reduced-Motion Mode" : "Lightweight Static Fallback"}
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl border border-[#BFC9D9]/15 bg-[#05070D]/60 sm:h-[460px] lg:h-[520px]">
      <Canvas
        key={resetSeed}
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.3, 6.2], fov: 44 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <ambientLight intensity={0.45} />
        <pointLight position={[6, 5, 6]} intensity={1.8} color="#00E5FF" />
        <pointLight position={[-6, -4, -4]} intensity={1.2} color="#2563EB" />
        <CoreGeometry active={pageVisible} energyLevel={energyLevel} />
        <OrbitControls
          enablePan={false}
          enableZoom={true}
          minDistance={3.8}
          maxDistance={9.2}
          autoRotate={false}
        />
      </Canvas>

      {/* Interactive HUD controls */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between">
        <span className="rounded border border-[#00E5FF]/25 bg-[#05070D]/75 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#00E5FF]">
          RAVS Intelligence Core · Drag to Inspect
        </span>
      </div>

      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 rounded border border-[#BFC9D9]/15 bg-[#05070D]/80 px-3 py-1.5 backdrop-blur">
          <Sparkles className="h-3.5 w-3.5 text-[#00E5FF]" />
          <label
            htmlFor="core-energy"
            className="font-mono text-[10px] uppercase tracking-wider text-[#BFC9D9]"
          >
            Core Pulse
          </label>
          <input
            id="core-energy"
            type="range"
            min={0.1}
            max={1}
            step={0.1}
            value={energyLevel}
            onChange={(e) => setEnergyLevel(parseFloat(e.target.value))}
            className="h-1 w-20 accent-[#00E5FF]"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setEnergyLevel(0.5);
            setResetSeed((s) => s + 1);
          }}
          className="inline-flex items-center gap-1.5 rounded border border-[#BFC9D9]/20 bg-[#05070D]/80 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#BFC9D9] transition hover:border-[#00E5FF]/50 hover:text-white"
        >
          <RotateCcw className="h-3 w-3" />
          Reset View
        </button>
      </div>
    </div>
  );
}
