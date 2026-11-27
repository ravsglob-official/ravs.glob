"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bot,
  Building2,
  CheckCircle2,
  Cpu,
  Disc,
  Fan,
  Network,
  Play,
  RotateCcw,
  Siren,
  Zap,
} from "lucide-react";
import { TelemetryBadge } from "@/components/ui/Primitives";

type LabTab =
  | "neural"
  | "smart-city"
  | "industrial-twin"
  | "ai-decision"
  | "cooling"
  | "brake";

// ============================================================================
// 1. Neural Network Explorer
// ============================================================================
function NeuralNetworkSim() {
  const [hiddenLayers, setHiddenLayers] = useState(2);
  const [nodesPerLayer, setNodesPerLayer] = useState(4);
  const [activationIntensity, setActivationIntensity] = useState(0.72);
  const [inputs, setInputs] = useState([1, 0.6, 0.85]);

  const layers = useMemo(() => {
    const result: number[][] = [inputs];
    for (let l = 0; l < hiddenLayers; l++) {
      const prev = result[result.length - 1];
      const next: number[] = [];
      for (let n = 0; n < nodesPerLayer; n++) {
        const weighted =
          prev.reduce((acc, v, idx) => acc + v * (((idx + n + l + 1) % 5) * 0.18 + 0.15), 0) /
          prev.length;
        const activated = Math.min(1, Math.max(0.05, Math.tanh(weighted * activationIntensity * 1.9)));
        next.push(Number(activated.toFixed(2)));
      }
      result.push(next);
    }
    const last = result[result.length - 1];
    const avg = last.reduce((a, b) => a + b, 0) / last.length;
    result.push([
      Number(Math.min(0.99, avg * 1.05).toFixed(2)),
      Number(Math.max(0.04, 1 - avg * 0.72).toFixed(2)),
    ]);
    return result;
  }, [hiddenLayers, nodesPerLayer, activationIntensity, inputs]);

  const reset = () => {
    setHiddenLayers(2);
    setNodesPerLayer(4);
    setActivationIntensity(0.72);
    setInputs([1, 0.6, 0.85]);
  };

  const width = 620;
  const height = 270;
  const xStep = width / (layers.length + 1);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-semibold text-white">
            Simulation 1: Neural Network Explorer
          </h3>
          <p className="text-xs text-[#BFC9D9]">
            Adjust layer depth, neuron count, input signals and activation gain to observe simulated forward propagation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <TelemetryBadge />
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded border border-[#BFC9D9]/25 px-3 py-1.5 font-mono text-xs text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-4 rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-4 lg:col-span-4">
          <div>
            <div className="flex justify-between font-mono text-xs text-[#BFC9D9]">
              <label htmlFor="nn-layers">Hidden Layers</label>
              <span className="text-[#00E5FF]">{hiddenLayers}</span>
            </div>
            <input
              id="nn-layers"
              type="range"
              min={1}
              max={3}
              value={hiddenLayers}
              onChange={(e) => setHiddenLayers(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#00E5FF]"
            />
          </div>

          <div>
            <div className="flex justify-between font-mono text-xs text-[#BFC9D9]">
              <label htmlFor="nn-nodes">Nodes per Hidden Layer</label>
              <span className="text-[#00E5FF]">{nodesPerLayer}</span>
            </div>
            <input
              id="nn-nodes"
              type="range"
              min={3}
              max={6}
              value={nodesPerLayer}
              onChange={(e) => setNodesPerLayer(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#00E5FF]"
            />
          </div>

          <div>
            <div className="flex justify-between font-mono text-xs text-[#BFC9D9]">
              <label htmlFor="nn-intensity">Activation Intensity</label>
              <span className="text-[#00E5FF]">{Math.round(activationIntensity * 100)}%</span>
            </div>
            <input
              id="nn-intensity"
              type="range"
              min={0.2}
              max={1.2}
              step={0.05}
              value={activationIntensity}
              onChange={(e) => setActivationIntensity(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#00E5FF]"
            />
          </div>

          <div className="border-t border-[#BFC9D9]/12 pt-3">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#BFC9D9]">
              Input Node Signals (Click to Toggle)
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {inputs.map((val, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    setInputs((prev) =>
                      prev.map((v, i) => (i === idx ? (v > 0.5 ? 0.2 : 1) : v))
                    )
                  }
                  className={`rounded border px-2 py-2 font-mono text-xs transition ${
                    val > 0.5
                      ? "border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]"
                      : "border-[#BFC9D9]/20 bg-[#0B1220] text-[#BFC9D9]"
                  }`}
                >
                  IN-{idx + 1}: {val.toFixed(2)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-4 lg:col-span-8">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-64 w-full"
            role="img"
            aria-label="Simulated neural network topology"
          >
            {/* Connections */}
            {layers.slice(0, -1).map((layer, lIdx) => {
              const nextLayer = layers[lIdx + 1];
              const x1 = xStep * (lIdx + 1);
              const x2 = xStep * (lIdx + 2);
              return layer.map((val, i) => {
                const y1 = (height / (layer.length + 1)) * (i + 1);
                return nextLayer.map((nextVal, j) => {
                  const y2 = (height / (nextLayer.length + 1)) * (j + 1);
                  const opacity = Math.min(0.85, (val + nextVal) * 0.4);
                  return (
                    <line
                      key={`${lIdx}-${i}-${j}`}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={opacity > 0.5 ? "#00E5FF" : "#2563EB"}
                      strokeOpacity={opacity}
                      strokeWidth={opacity > 0.55 ? 1.8 : 1}
                    />
                  );
                });
              });
            })}

            {/* Nodes */}
            {layers.map((layer, lIdx) => {
              const x = xStep * (lIdx + 1);
              return layer.map((val, nIdx) => {
                const y = (height / (layer.length + 1)) * (nIdx + 1);
                return (
                  <g key={`n-${lIdx}-${nIdx}`}>
                    <circle
                      cx={x}
                      cy={y}
                      r={14}
                      fill="#0B1220"
                      stroke={val > 0.65 ? "#00E5FF" : "#2563EB"}
                      strokeWidth={2}
                    />
                    <text
                      x={x}
                      y={y + 4}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="9"
                      fontFamily="monospace"
                    >
                      {val.toFixed(2)}
                    </text>
                  </g>
                );
              });
            })}
          </svg>
          <div className="mt-2 flex flex-wrap justify-between gap-2 border-t border-[#BFC9D9]/10 pt-3 font-mono text-xs text-[#BFC9D9]">
            <span>Input Nodes: {inputs.length}</span>
            <span>
              Output A (Confidence):{" "}
              <strong className="text-[#00E5FF]">
                {Math.round(layers[layers.length - 1][0] * 100)}%
              </strong>
            </span>
            <span>
              Output B (Residual):{" "}
              <strong className="text-[#93C5FD]">
                {Math.round(layers[layers.length - 1][1] * 100)}%
              </strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. Smart City Control Centre
// ============================================================================
function SmartCitySim() {
  const [streetlights, setStreetlights] = useState(true);
  const [trafficSignal, setTrafficSignal] = useState<"Green" | "Caution" | "Red">("Green");
  const [parkingOccupied, setParkingOccupied] = useState(14);
  const [commercialLights, setCommercialLights] = useState(true);
  const [emergencyActive, setEmergencyActive] = useState(false);

  const totalParking = 24;
  const availableParking = totalParking - parkingOccupied;
  const simulatedEnergyKw = Number(
    (
      (streetlights ? 18.4 : 2.1) +
      (commercialLights ? 46.2 : 9.5) +
      (emergencyActive ? 6.8 : 0) +
      parkingOccupied * 0.35
    ).toFixed(1)
  );

  const reset = () => {
    setStreetlights(true);
    setTrafficSignal("Green");
    setParkingOccupied(14);
    setCommercialLights(true);
    setEmergencyActive(false);
  };

  const effectiveSignal = emergencyActive ? "Green" : trafficSignal;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-semibold text-white">
            Simulation 2: Smart City Control Centre
          </h3>
          <p className="text-xs text-[#BFC9D9]">
            Control simulated urban lighting, traffic states, parking bays, commercial buildings and emergency priority corridors.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <TelemetryBadge />
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded border border-[#BFC9D9]/25 px-3 py-1.5 font-mono text-xs text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-3 rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-4 lg:col-span-4">
          <button
            type="button"
            onClick={() => setStreetlights((v) => !v)}
            className={`flex w-full items-center justify-between rounded border px-3 py-2.5 text-xs font-medium transition ${
              streetlights
                ? "border-[#00E5FF] bg-[#00E5FF]/10 text-white"
                : "border-[#BFC9D9]/20 bg-[#0B1220] text-[#BFC9D9]"
            }`}
          >
            <span>Streetlight Grid</span>
            <span className="font-mono text-[#00E5FF]">
              {streetlights ? "ACTIVE" : "STANDBY"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCommercialLights((v) => !v)}
            className={`flex w-full items-center justify-between rounded border px-3 py-2.5 text-xs font-medium transition ${
              commercialLights
                ? "border-[#2563EB] bg-[#2563EB]/15 text-white"
                : "border-[#BFC9D9]/20 bg-[#0B1220] text-[#BFC9D9]"
            }`}
          >
            <span>Commercial Towers</span>
            <span className="font-mono text-[#93C5FD]">
              {commercialLights ? "ILLUMINATED" : "ECO DIM"}
            </span>
          </button>

          <div className="rounded border border-[#BFC9D9]/15 bg-[#0B1220] p-3">
            <div className="font-mono text-[11px] uppercase text-[#BFC9D9]">
              Traffic Signal State
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {(["Green", "Caution", "Red"] as const).map((state) => (
                <button
                  key={state}
                  type="button"
                  onClick={() => setTrafficSignal(state)}
                  className={`rounded border py-1.5 font-mono text-[11px] ${
                    effectiveSignal === state
                      ? "border-[#00E5FF] bg-[#00E5FF]/15 text-white"
                      : "border-[#BFC9D9]/15 text-[#BFC9D9]"
                  }`}
                >
                  {state}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded border border-[#BFC9D9]/15 bg-[#0B1220] p-3">
            <div className="flex justify-between font-mono text-xs text-[#BFC9D9]">
              <label htmlFor="parking-slider">Smart Parking Occupied</label>
              <span className="text-[#00E5FF]">
                {parkingOccupied}/{totalParking}
              </span>
            </div>
            <input
              id="parking-slider"
              type="range"
              min={0}
              max={totalParking}
              value={parkingOccupied}
              onChange={(e) => setParkingOccupied(Number(e.target.value))}
              className="mt-2 w-full accent-[#00E5FF]"
            />
          </div>

          <button
            type="button"
            onClick={() => setEmergencyActive((v) => !v)}
            className={`flex w-full items-center justify-between rounded border px-3 py-2.5 text-xs font-semibold transition ${
              emergencyActive
                ? "border-rose-400 bg-rose-500/20 text-rose-200"
                : "border-[#BFC9D9]/20 bg-[#0B1220] text-[#BFC9D9]"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Siren className="h-4 w-4" />
              Emergency Corridor
            </span>
            <span className="font-mono">
              {emergencyActive ? "PRIORITY ON" : "OFF"}
            </span>
          </button>
        </div>

        {/* Interactive Miniature City Canvas */}
        <div className="rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-5 lg:col-span-8">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded border border-[#BFC9D9]/15 bg-[#0B1220] p-3">
              <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">
                Simulated Urban Load
              </div>
              <div className="mt-1 font-display text-2xl font-bold text-[#00E5FF]">
                {simulatedEnergyKw} kW
              </div>
            </div>
            <div className="rounded border border-[#BFC9D9]/15 bg-[#0B1220] p-3">
              <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">
                Smart Parking Free
              </div>
              <div className="mt-1 font-display text-2xl font-bold text-emerald-300">
                {availableParking} Bays
              </div>
            </div>
            <div className="rounded border border-[#BFC9D9]/15 bg-[#0B1220] p-3">
              <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">
                Intersection Mode
              </div>
              <div className="mt-1 font-display text-2xl font-bold text-white">
                {emergencyActive ? "Emergency Clear" : effectiveSignal}
              </div>
            </div>
          </div>

          <svg
            viewBox="0 0 600 220"
            className="mt-4 h-52 w-full rounded border border-[#BFC9D9]/10 bg-[#070B14]"
            role="img"
            aria-label="Interactive miniature smart city diagram"
          >
            {/* Roadway */}
            <rect x="0" y="135" width="600" height="44" fill="#111827" />
            <line
              x1="0"
              y1="157"
              x2="600"
              y2="157"
              stroke={emergencyActive ? "#FB7185" : "#475569"}
              strokeDasharray="14 10"
              strokeWidth={emergencyActive ? 3 : 2}
            />

            {/* Commercial Towers */}
            {[45, 115, 200, 390, 470].map((x, idx) => {
              const h = 60 + (idx % 3) * 22;
              return (
                <g key={x}>
                  <rect
                    x={x}
                    y={130 - h}
                    width={52}
                    height={h}
                    fill="#0B1220"
                    stroke={commercialLights ? "#00E5FF" : "#334155"}
                    strokeWidth="1.5"
                  />
                  {Array.from({ length: 6 }).map((_, wIdx) => (
                    <rect
                      key={wIdx}
                      x={x + 8 + (wIdx % 2) * 20}
                      y={138 - h + Math.floor(wIdx / 2) * 16}
                      width={12}
                      height={8}
                      fill={commercialLights ? "#38BDF8" : "#1E293B"}
                      fillOpacity={commercialLights ? 0.85 : 0.4}
                    />
                  ))}
                </g>
              );
            })}

            {/* Streetlights */}
            {[30, 175, 320, 455, 560].map((x) => (
              <g key={`sl-${x}`}>
                <line x1={x} y1="135" x2={x} y2="105" stroke="#94A3B8" strokeWidth="2" />
                <circle
                  cx={x}
                  cy="103"
                  r={streetlights ? 6 : 3}
                  fill={streetlights ? "#00E5FF" : "#334155"}
                />
                {streetlights ? (
                  <polygon
                    points={`${x - 16},135 ${x + 16},135 ${x},105`}
                    fill="#00E5FF"
                    fillOpacity="0.14"
                  />
                ) : null}
              </g>
            ))}

            {/* Traffic Signal Tower */}
            <rect x="292" y="88" width="16" height="46" rx="3" fill="#0F172A" stroke="#64748B" />
            <circle
              cx="300"
              cy="98"
              r="4"
              fill={effectiveSignal === "Red" ? "#F43F5E" : "#334155"}
            />
            <circle
              cx="300"
              cy="110"
              r="4"
              fill={effectiveSignal === "Caution" ? "#FBBF24" : "#334155"}
            />
            <circle
              cx="300"
              cy="122"
              r="4"
              fill={effectiveSignal === "Green" ? "#34D399" : "#334155"}
            />

            {/* Emergency Vehicle */}
            {emergencyActive ? (
              <g>
                <rect x="120" y="144" width="66" height="22" rx="4" fill="#E11D48" />
                <text x="153" y="159" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontFamily="monospace">
                  EMS-01
                </text>
              </g>
            ) : null}

            {/* Parking Zone Grid */}
            <g transform="translate(20, 188)">
              {Array.from({ length: totalParking }).map((_, i) => (
                <rect
                  key={i}
                  x={i * 23}
                  y={0}
                  width={18}
                  height={16}
                  rx={2}
                  fill={i < parkingOccupied ? "#2563EB" : "#10B981"}
                  fillOpacity={i < parkingOccupied ? 0.75 : 0.45}
                />
              ))}
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. Industrial Machine Digital Twin
// ============================================================================
function IndustrialTwinSim() {
  const [loadPct, setLoadPct] = useState(64);
  const [ambientC, setAmbientC] = useState(29);
  const [wearFactor, setWearFactor] = useState(18);

  const temperature = Number((ambientC + loadPct * 0.56 + wearFactor * 0.42).toFixed(1));
  const vibration = Number((0.9 + (loadPct / 100) * 3.1 + (wearFactor / 100) * 5.8).toFixed(2));
  const currentA = Number((4.5 + (loadPct / 100) * 18.2 + (wearFactor / 100) * 3.6).toFixed(1));
  const utilization = Math.min(100, Math.round(loadPct * 0.94 + 6));

  const status =
    temperature > 88 || vibration > 6.5
      ? { label: "SAFETY INTERLOCK ALERT", tone: "text-rose-300 border-rose-400/50 bg-rose-500/15" }
      : temperature > 72 || vibration > 4.2
        ? { label: "ELEVATED WATCH", tone: "text-amber-300 border-amber-400/50 bg-amber-500/15" }
        : { label: "NOMINAL OPERATION", tone: "text-emerald-300 border-emerald-400/50 bg-emerald-500/15" };

  const reset = () => {
    setLoadPct(64);
    setAmbientC(29);
    setWearFactor(18);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-semibold text-white">
            Simulation 3: Industrial Machine Digital Twin
          </h3>
          <p className="text-xs text-[#BFC9D9]">
            Adjust simulated machine load, ambient heat and mechanical wear to observe sensor telemetry and safety threshold response.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <TelemetryBadge />
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded border border-[#BFC9D9]/25 px-3 py-1.5 font-mono text-xs text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-4 rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-4 lg:col-span-4">
          <div>
            <div className="flex justify-between font-mono text-xs text-[#BFC9D9]">
              <label htmlFor="twin-load">Spindle Load</label>
              <span className="text-[#00E5FF]">{loadPct}%</span>
            </div>
            <input
              id="twin-load"
              type="range"
              min={10}
              max={100}
              value={loadPct}
              onChange={(e) => setLoadPct(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#00E5FF]"
            />
          </div>
          <div>
            <div className="flex justify-between font-mono text-xs text-[#BFC9D9]">
              <label htmlFor="twin-ambient">Ambient Floor Temp</label>
              <span className="text-[#00E5FF]">{ambientC} °C</span>
            </div>
            <input
              id="twin-ambient"
              type="range"
              min={18}
              max={48}
              value={ambientC}
              onChange={(e) => setAmbientC(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#00E5FF]"
            />
          </div>
          <div>
            <div className="flex justify-between font-mono text-xs text-[#BFC9D9]">
              <label htmlFor="twin-wear">Simulated Bearing Wear</label>
              <span className="text-[#00E5FF]">{wearFactor}%</span>
            </div>
            <input
              id="twin-wear"
              type="range"
              min={0}
              max={100}
              value={wearFactor}
              onChange={(e) => setWearFactor(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#00E5FF]"
            />
          </div>

          <div className={`rounded border p-3 text-center font-mono text-xs font-semibold ${status.tone}`}>
            {status.label}
          </div>
        </div>

        <div className="rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-5 lg:col-span-8">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded border border-[#BFC9D9]/12 bg-[#0B1220] p-3">
              <div className="font-mono text-[10px] text-[#BFC9D9]">Temperature</div>
              <div className="mt-1 font-display text-xl font-bold text-white">{temperature} °C</div>
            </div>
            <div className="rounded border border-[#BFC9D9]/12 bg-[#0B1220] p-3">
              <div className="font-mono text-[10px] text-[#BFC9D9]">Vibration</div>
              <div className="mt-1 font-display text-xl font-bold text-[#00E5FF]">{vibration} mm/s</div>
            </div>
            <div className="rounded border border-[#BFC9D9]/12 bg-[#0B1220] p-3">
              <div className="font-mono text-[10px] text-[#BFC9D9]">Current Draw</div>
              <div className="mt-1 font-display text-xl font-bold text-[#93C5FD]">{currentA} A</div>
            </div>
            <div className="rounded border border-[#BFC9D9]/12 bg-[#0B1220] p-3">
              <div className="font-mono text-[10px] text-[#BFC9D9]">Utilization</div>
              <div className="mt-1 font-display text-xl font-bold text-emerald-300">{utilization}%</div>
            </div>
          </div>

          {/* Conceptual Industrial Machine Schematic */}
          <svg viewBox="0 0 600 185" className="mt-4 h-44 w-full" role="img" aria-label="Conceptual industrial machine twin">
            <rect x="60" y="32" width="320" height="115" rx="6" fill="#0B1220" stroke="#334155" strokeWidth="2" />
            <rect x="380" y="56" width="150" height="72" rx="4" fill="#111827" stroke="#2563EB" strokeWidth="2" />
            <circle
              cx="160"
              cy="90"
              r="36"
              fill="#05070D"
              stroke={temperature > 88 ? "#F43F5E" : "#00E5FF"}
              strokeWidth="3"
            />
            <circle cx="160" cy="90" r="10" fill={temperature > 88 ? "#F43F5E" : "#00E5FF"} />
            {/* Sensor pins */}
            <circle cx="160" cy="44" r="6" fill="#00E5FF" />
            <text x="172" y="48" fill="#BFC9D9" fontSize="10" fontFamily="monospace">S1 Thermal ({temperature}°C)</text>
            <circle cx="310" cy="112" r="6" fill="#38BDF8" />
            <text x="200" y="136" fill="#BFC9D9" fontSize="10" fontFamily="monospace">S2 Vibration ({vibration} mm/s)</text>
            <circle cx="455" cy="92" r="6" fill="#60A5FA" />
            <text x="396" y="146" fill="#BFC9D9" fontSize="10" fontFamily="monospace">S3 Motor CT ({currentA}A)</text>
          </svg>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. AI Decision Intelligence (Multi-Agent Workflow)
// ============================================================================
const AGENT_SCENARIOS = [
  {
    id: "iot-fleet",
    label: "Industrial Sensor Retrofit Feasibility",
    stages: [
      {
        agent: "Research Agent",
        output:
          "Collected ESP32 telemetry benchmarks, non-invasive CT clamp specs and MQTT broker overhead profiles.",
      },
      {
        agent: "Analysis Agent",
        output:
          "Estimated per-node BOM efficiency and evaluated sampling intervals (1 Hz thermal, 50 Hz vibration burst).",
      },
      {
        agent: "Critic Agent",
        output:
          "Flagged Wi-Fi dead-zones near heavy enclosures; recommended buffered local fallback & prototype-only safety labeling.",
      },
      {
        agent: "Decision Agent",
        output:
          "Recommended 2-node pilot prototype with buffered telemetry and executive review gate before broader rollout.",
      },
    ],
  },
  {
    id: "urban-grid",
    label: "Smart Campus Lighting & Traffic Pilot",
    stages: [
      {
        agent: "Research Agent",
        output:
          "Compiled adaptive LED dimming curves, pedestrian occupancy sensor ranges and intersection cycle constraints.",
      },
      {
        agent: "Analysis Agent",
        output:
          "Modeled simulated off-peak dimming schedules showing reduced overnight power draw in test zones.",
      },
      {
        agent: "Critic Agent",
        output:
          "Challenged sensor occlusion during rain; proposed manual override switch and clear simulation disclaimer.",
      },
      {
        agent: "Decision Agent",
        output:
          "Proposed staged miniature smart-city validation twin followed by controlled campus zone demonstration.",
      },
    ],
  },
];

function AiDecisionSim() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [step, setStep] = useState(1);
  const [humanApproved, setHumanApproved] = useState(false);

  const scenario = AGENT_SCENARIOS[scenarioIdx];

  const reset = () => {
    setStep(1);
    setHumanApproved(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-semibold text-white">
            Simulation 4: AI Decision Intelligence (AURA DX Concept)
          </h3>
          <p className="text-xs text-[#BFC9D9]">
            Step through collaborative Research, Analysis, Critic and Decision agents concluding at a mandatory Human Approval gate.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <TelemetryBadge />
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded border border-[#BFC9D9]/25 px-3 py-1.5 font-mono text-xs text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {AGENT_SCENARIOS.map((sc, idx) => (
          <button
            key={sc.id}
            type="button"
            onClick={() => {
              setScenarioIdx(idx);
              setStep(1);
              setHumanApproved(false);
            }}
            className={`rounded border px-3 py-1.5 text-xs font-medium ${
              scenarioIdx === idx
                ? "border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]"
                : "border-[#BFC9D9]/20 bg-[#05070D] text-[#BFC9D9]"
            }`}
          >
            Scenario: {sc.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setStep((s) => Math.min(4, s + 1))}
          disabled={step >= 4}
          className="ml-auto inline-flex items-center gap-1.5 rounded bg-[#2563EB] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-40"
        >
          <Play className="h-3.5 w-3.5" /> Advance Next Agent
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {scenario.stages.map((st, idx) => {
          const unlocked = idx < step;
          return (
            <div
              key={st.agent}
              className={`rounded-lg border p-4 transition ${
                unlocked
                  ? "border-[#00E5FF]/45 bg-[#05070D]"
                  : "border-[#BFC9D9]/10 bg-[#05070D]/40 opacity-45"
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[11px] text-[#00E5FF]">
                <span>0{idx + 1} · {st.agent}</span>
                {unlocked ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#E2E8F0]">
                {unlocked ? st.output : "Awaiting upstream agent handoff..."}
              </p>
            </div>
          );
        })}
      </div>

      {step >= 4 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#00E5FF]/35 bg-[#00E5FF]/10 p-4">
          <div className="text-xs text-white">
            <strong className="font-mono uppercase text-[#00E5FF]">
              Human Approval Gate:
            </strong>{" "}
            {humanApproved
              ? "Decision brief approved by human reviewer (simulation state)."
              : "All 4 agents completed. Review critic findings before approving."}
          </div>
          <button
            type="button"
            onClick={() => setHumanApproved(true)}
            disabled={humanApproved}
            className="rounded bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
          >
            {humanApproved ? "Approved" : "Approve Decision Brief"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

// ============================================================================
// 5. Intelligent Cooling System
// ============================================================================
function CoolingSim() {
  const [heatLoad, setHeatLoad] = useState(62);
  const [autoMode, setAutoMode] = useState(true);
  const [manualFan, setManualFan] = useState(55);

  const fanSpeedPct = autoMode
    ? Math.min(100, Math.max(20, Math.round(heatLoad * 1.15 - 8)))
    : manualFan;
  const fanRpm = Math.round(fanSpeedPct * 34);
  const tempC = Number(
    Math.max(26, 28 + heatLoad * 0.72 - fanSpeedPct * 0.34).toFixed(1)
  );
  const coolingStatus =
    tempC > 68 ? "THERMAL WARNING" : tempC > 52 ? "ACTIVE COOLING" : "OPTIMAL THERMAL STATE";

  const reset = () => {
    setHeatLoad(62);
    setAutoMode(true);
    setManualFan(55);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-semibold text-white">
            Simulation 5: Intelligent Cooling System
          </h3>
          <p className="text-xs text-[#BFC9D9]">
            Compare automatic closed-loop PWM cooling logic against manual fan control under varying thermal loads.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <TelemetryBadge />
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded border border-[#BFC9D9]/25 px-3 py-1.5 font-mono text-xs text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-4 rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-4 lg:col-span-5">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAutoMode(true)}
              className={`flex-1 rounded border py-2 font-mono text-xs ${
                autoMode
                  ? "border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]"
                  : "border-[#BFC9D9]/20 text-[#BFC9D9]"
              }`}
            >
              Auto Cooling Logic
            </button>
            <button
              type="button"
              onClick={() => setAutoMode(false)}
              className={`flex-1 rounded border py-2 font-mono text-xs ${
                !autoMode
                  ? "border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]"
                  : "border-[#BFC9D9]/20 text-[#BFC9D9]"
              }`}
            >
              Manual Control
            </button>
          </div>

          <div>
            <div className="flex justify-between font-mono text-xs text-[#BFC9D9]">
              <label htmlFor="cool-heat">Simulated Lamp / Core Heat Load</label>
              <span className="text-[#00E5FF]">{heatLoad}%</span>
            </div>
            <input
              id="cool-heat"
              type="range"
              min={15}
              max={100}
              value={heatLoad}
              onChange={(e) => setHeatLoad(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#00E5FF]"
            />
          </div>

          <div>
            <div className="flex justify-between font-mono text-xs text-[#BFC9D9]">
              <label htmlFor="cool-fan">
                Fan PWM Duty ({autoMode ? "Auto-Controlled" : "Manual"})
              </label>
              <span className="text-[#00E5FF]">{fanSpeedPct}%</span>
            </div>
            <input
              id="cool-fan"
              type="range"
              min={0}
              max={100}
              disabled={autoMode}
              value={fanSpeedPct}
              onChange={(e) => setManualFan(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#00E5FF] disabled:opacity-50"
            />
          </div>
        </div>

        <div className="grid gap-4 rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-5 sm:grid-cols-3 lg:col-span-7">
          <div className="rounded border border-[#BFC9D9]/12 bg-[#0B1220] p-4">
            <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">
              Simulated Temperature
            </div>
            <div
              className={`mt-2 font-display text-3xl font-bold ${
                tempC > 68 ? "text-rose-400" : tempC > 52 ? "text-amber-300" : "text-[#00E5FF]"
              }`}
            >
              {tempC} °C
            </div>
          </div>
          <div className="rounded border border-[#BFC9D9]/12 bg-[#0B1220] p-4">
            <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">
              Fan Speed
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-white">
              {fanRpm} <span className="text-xs text-[#BFC9D9]">RPM</span>
            </div>
            <div className="mt-1 font-mono text-[11px] text-[#00E5FF]">
              PWM {fanSpeedPct}%
            </div>
          </div>
          <div className="rounded border border-[#BFC9D9]/12 bg-[#0B1220] p-4">
            <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">
              Cooling Status
            </div>
            <div className="mt-2 font-mono text-xs font-semibold text-white">
              {coolingStatus}
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#05070D]">
              <div
                className="h-full bg-gradient-to-r from-[#2563EB] to-[#00E5FF] transition-all"
                style={{ width: `${fanSpeedPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 6. Brake Temperature Monitoring
// ============================================================================
function BrakeMonitorSim() {
  const [brakingIntensity, setBrakingIntensity] = useState(45);
  const [durationSec, setDurationSec] = useState(14);

  const rotorTempC = Math.round(48 + brakingIntensity * 3.8 + durationSec * 6.5);
  const fadeRisk =
    rotorTempC >= 420
      ? { label: "BRAKE FADE WARNING", color: "#F43F5E", note: "Simulated rotor temperature exceeds nominal friction threshold." }
      : rotorTempC >= 260
        ? { label: "ELEVATED THERMAL LOAD", color: "#F59E0B", note: "Increased rotor heat — monitor braking intervals." }
        : { label: "NOMINAL ROTOR TEMP", color: "#00E5FF", note: "Simulated rotor operating within standard range." };

  const reset = () => {
    setBrakingIntensity(45);
    setDurationSec(14);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-semibold text-white">
            Simulation 6: Brake Temperature Monitoring
          </h3>
          <p className="text-xs text-[#BFC9D9]">
            Visualize the relationship between simulated braking intensity, braking duration and rotor thermal distribution.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <TelemetryBadge />
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded border border-[#BFC9D9]/25 px-3 py-1.5 font-mono text-xs text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-4 rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-4 lg:col-span-5">
          <div>
            <div className="flex justify-between font-mono text-xs text-[#BFC9D9]">
              <label htmlFor="brake-intensity">Simulated Braking Intensity</label>
              <span className="text-[#00E5FF]">{brakingIntensity}%</span>
            </div>
            <input
              id="brake-intensity"
              type="range"
              min={0}
              max={100}
              value={brakingIntensity}
              onChange={(e) => setBrakingIntensity(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#00E5FF]"
            />
          </div>

          <div>
            <div className="flex justify-between font-mono text-xs text-[#BFC9D9]">
              <label htmlFor="brake-duration">Sustained Braking Duration</label>
              <span className="text-[#00E5FF]">{durationSec} s</span>
            </div>
            <input
              id="brake-duration"
              type="range"
              min={0}
              max={40}
              value={durationSec}
              onChange={(e) => setDurationSec(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#00E5FF]"
            />
          </div>

          <div
            className="rounded border p-3 text-xs"
            style={{
              borderColor: `${fadeRisk.color}70`,
              backgroundColor: `${fadeRisk.color}18`,
            }}
          >
            <div className="font-mono font-semibold" style={{ color: fadeRisk.color }}>
              {fadeRisk.label} · {rotorTempC} °C
            </div>
            <p className="mt-1 text-[#E2E8F0]">{fadeRisk.note}</p>
          </div>

          <div className="flex items-start gap-2 rounded border border-amber-400/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>
              Conceptual engineering visualization only — not a validated or certified automotive safety system.
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-5 lg:col-span-7">
          <svg viewBox="0 0 240 240" className="h-52 w-52" role="img" aria-label="Simulated brake rotor thermal map">
            <defs>
              <radialGradient id="rotorHeat" cx="50%" cy="50%" r="50%">
                <stop offset="32%" stopColor="#1E293B" />
                <stop offset="68%" stopColor={fadeRisk.color} stopOpacity="0.85" />
                <stop offset="100%" stopColor="#0B1220" />
              </radialGradient>
            </defs>
            <circle cx="120" cy="120" r="96" fill="url(#rotorHeat)" stroke={fadeRisk.color} strokeWidth="2.5" />
            <circle cx="120" cy="120" r="38" fill="#05070D" stroke="#64748B" strokeWidth="2" />
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (i * 30 * Math.PI) / 180;
              return (
                <circle
                  key={i}
                  cx={120 + Math.cos(angle) * 68}
                  cy={120 + Math.sin(angle) * 68}
                  r="4"
                  fill="#05070D"
                />
              );
            })}
            {/* Caliper block */}
            <path d="M 188 76 A 98 98 0 0 1 188 164 L 212 152 L 212 88 Z" fill="#2563EB" stroke="#93C5FD" />
            <text x="120" y="124" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontFamily="monospace" fontWeight="bold">
              {rotorTempC}°C
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}

const LAB_TABS: { id: LabTab; label: string; icon: typeof Network }[] = [
  { id: "neural", label: "Neural Network Explorer", icon: Network },
  { id: "smart-city", label: "Smart City Control Centre", icon: Building2 },
  { id: "industrial-twin", label: "Industrial Machine Twin", icon: Cpu },
  { id: "ai-decision", label: "AI Decision Intelligence", icon: Bot },
  { id: "cooling", label: "Intelligent Cooling", icon: Fan },
  { id: "brake", label: "Brake Temp Monitor", icon: Disc },
];

export default function InnovationLabSuite() {
  const [activeTab, setActiveTab] = useState<LabTab>("neural");

  return (
    <div className="space-y-6">
      {/* Global Mandatory Simulation Policy Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-amber-400" />
          <span>
            <strong>Mandatory Simulation Policy:</strong> All Innovation Lab modules run deterministic client-side engineering simulations. They are not connected to live industrial machinery and do not represent certified safety systems.
          </span>
        </div>
        <TelemetryBadge />
      </div>

      {/* Tab Selector */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6" role="tablist">
        {LAB_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-3 text-left text-xs font-medium transition ${
                active
                  ? "border-[#00E5FF] bg-[#00E5FF]/15 text-white"
                  : "border-[#BFC9D9]/15 bg-[#0B1220] text-[#BFC9D9] hover:border-[#00E5FF]/40 hover:text-white"
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? "text-[#00E5FF]" : "text-[#60A5FA]"}`} />
              <span className="line-clamp-2">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Simulation Surface */}
      <div className="ravs-panel rounded-xl p-6">
        {activeTab === "neural" ? <NeuralNetworkSim /> : null}
        {activeTab === "smart-city" ? <SmartCitySim /> : null}
        {activeTab === "industrial-twin" ? <IndustrialTwinSim /> : null}
        {activeTab === "ai-decision" ? <AiDecisionSim /> : null}
        {activeTab === "cooling" ? <CoolingSim /> : null}
        {activeTab === "brake" ? <BrakeMonitorSim /> : null}
      </div>

      {/* Quick jump footer */}
      <div className="flex items-center justify-between rounded-lg border border-[#BFC9D9]/12 bg-[#0B1220]/70 px-4 py-3 text-xs text-[#BFC9D9]">
        <span className="inline-flex items-center gap-2">
          <Zap className="h-4 w-4 text-[#00E5FF]" />
          Want a custom prototype or digital twin engineered for your concept?
        </span>
        <a
          href="/enquiry"
          className="font-mono text-[#00E5FF] hover:underline"
        >
          Start a Project →
        </a>
      </div>
    </div>
  );
}
