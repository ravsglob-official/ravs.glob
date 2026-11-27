"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { ENGINEERING_PROCESS_STEPS } from "@/config/company";

export default function ProcessTimeline() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeStep = ENGINEERING_PROCESS_STEPS[activeIndex];

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Interactive 9-step selector list */}
      <div className="grid gap-2 sm:grid-cols-3 lg:col-span-7 lg:grid-cols-3">
        {ENGINEERING_PROCESS_STEPS.map((step, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              key={step.number}
              type="button"
              onClick={() => setActiveIndex(index)}
              className={`rounded-lg border p-4 text-left transition ${
                isActive
                  ? "border-[#00E5FF] bg-[#00E5FF]/10"
                  : "border-[#BFC9D9]/12 bg-[#0B1220]/80 hover:border-[#00E5FF]/40"
              }`}
            >
              <div className="font-mono text-xs font-semibold text-[#00E5FF]">
                {step.number}
              </div>
              <div className="mt-1.5 font-display text-sm font-semibold text-white">
                {step.title}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active step detail readout */}
      <div className="ravs-panel flex flex-col justify-between rounded-xl p-6 lg:col-span-5">
        <div>
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#00E5FF]">
              Stage {activeStep.number} of 09
            </span>
            <span className="font-mono text-[11px] text-[#BFC9D9]">
              RAVS Engineering Protocol
            </span>
          </div>
          <h3 className="mt-3 font-display text-2xl font-semibold text-white">
            {activeStep.number} — {activeStep.title}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-[#BFC9D9]">
            {activeStep.summary}
          </p>

          <div className="mt-6">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#BFC9D9]/80">
              Engineering Outputs
            </div>
            <ul className="mt-3 space-y-2">
              {activeStep.deliverables.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 text-sm text-white/95"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00E5FF]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-[#BFC9D9]/10 pt-4">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
            className="rounded border border-[#BFC9D9]/20 px-3 py-1.5 font-mono text-xs text-[#BFC9D9] transition hover:border-[#00E5FF] hover:text-white disabled:opacity-35"
          >
            Previous
          </button>
          <div className="h-1.5 flex-1 mx-4 overflow-hidden rounded-full bg-[#111827]">
            <div
              className="h-full bg-gradient-to-r from-[#2563EB] to-[#00E5FF] transition-all duration-300"
              style={{
                width: `${((activeIndex + 1) / ENGINEERING_PROCESS_STEPS.length) * 100}%`,
              }}
            />
          </div>
          <button
            type="button"
            disabled={activeIndex === ENGINEERING_PROCESS_STEPS.length - 1}
            onClick={() =>
              setActiveIndex((i) =>
                Math.min(ENGINEERING_PROCESS_STEPS.length - 1, i + 1)
              )
            }
            className="rounded border border-[#BFC9D9]/20 px-3 py-1.5 font-mono text-xs text-[#BFC9D9] transition hover:border-[#00E5FF] hover:text-white disabled:opacity-35"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
