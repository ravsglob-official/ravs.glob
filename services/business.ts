import type {
  InternalProjectRecord,
  ProjectTask,
  QuotationItem,
  QuotationMilestone,
  ServiceTier,
} from "@/types";

export interface QuotationCalculationResult {
  subtotalInr: number;
  discountInr: number;
  totalInr: number;
  advanceInr: number;
  remainingInr: number;
  milestones: QuotationMilestone[];
}

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Deterministic INR quotation math (no floating-point drift, clamped discounts).
 */
export function calculateQuotationTotals(
  items: QuotationItem[],
  discountInr: number,
  advancePercentage = 40
): QuotationCalculationResult {
  const subtotalInr = roundCurrency(
    items.reduce((sum, item) => sum + item.quantity * item.unitPriceInr, 0)
  );
  const clampedDiscount = roundCurrency(
    Math.min(Math.max(discountInr, 0), subtotalInr)
  );
  const totalInr = roundCurrency(subtotalInr - clampedDiscount);
  const clampedAdvPct = Math.min(Math.max(advancePercentage, 0), 100);
  const advanceInr = roundCurrency((totalInr * clampedAdvPct) / 100);
  const remainingInr = roundCurrency(totalInr - advanceInr);

  const midPct = Math.round((100 - clampedAdvPct) / 2);
  const finalPct = 100 - clampedAdvPct - midPct;

  const milestones: QuotationMilestone[] = [
    {
      label: "Project Kickoff & Component Procurement Advance",
      percentage: clampedAdvPct,
      amountInr: advanceInr,
    },
    ...(midPct > 0
      ? [
          {
            label: "Prototype / Integration Milestone",
            percentage: midPct,
            amountInr: roundCurrency((totalInr * midPct) / 100),
          },
        ]
      : []),
    ...(finalPct > 0
      ? [
          {
            label: "Testing Sign-Off & Final Delivery",
            percentage: finalPct,
            amountInr: roundCurrency(
              totalInr -
                advanceInr -
                (midPct > 0 ? roundCurrency((totalInr * midPct) / 100) : 0)
            ),
          },
        ]
      : []),
  ];

  return {
    subtotalInr,
    discountInr: clampedDiscount,
    totalInr,
    advanceInr,
    remainingInr,
    milestones,
  };
}

export const SERVICE_TIER_TEMPLATES: Record<
  ServiceTier,
  { description: string; defaultItems: Omit<QuotationItem, "id">[] }
> = {
  Basic: {
    description:
      "Core functional prototype or foundational software deliverable with essential technical documentation.",
    defaultItems: [
      { label: "Core Software / Firmware Engineering", category: "Software", quantity: 1, unitPriceInr: 15000 },
      { label: "Essential Hardware Components & Sensors", category: "Component", quantity: 1, unitPriceInr: 5000 },
      { label: "Integration & Bench Validation", category: "Labour", quantity: 1, unitPriceInr: 4000 },
    ],
  },
  Advanced: {
    description:
      "Full hardware-software integrated system with interactive dashboard, extended testing and technical handover.",
    defaultItems: [
      { label: "Full-Stack Application & Telemetry Dashboard", category: "Software", quantity: 1, unitPriceInr: 35000 },
      { label: "Embedded Hardware & Sensor Integration", category: "Hardware", quantity: 1, unitPriceInr: 18000 },
      { label: "Component Procurement & Enclosure", category: "Component", quantity: 1, unitPriceInr: 12000 },
      { label: "Testing, Validation & Technical Manual", category: "Labour", quantity: 1, unitPriceInr: 10000 },
    ],
  },
  Premium: {
    description:
      "End-to-end custom architecture including AI/3D digital twin modules, custom prototyping and post-delivery support.",
    defaultItems: [
      { label: "Custom AI / Multi-Agent / Digital Twin Architecture", category: "Software", quantity: 1, unitPriceInr: 75000 },
      { label: "Custom Hardware & Mechanical Prototyping", category: "Hardware", quantity: 1, unitPriceInr: 40000 },
      { label: "Precision Components & Test Rig", category: "Component", quantity: 1, unitPriceInr: 25000 },
      { label: "End-to-End Engineering, QA & Post-Delivery Support", category: "Labour", quantity: 1, unitPriceInr: 20000 },
    ],
  },
};

/**
 * Calculates honest project progress strictly from completed milestone weights
 * or actual completed tasks — NEVER invented percentages.
 */
export function calculateProjectProgress(
  project: InternalProjectRecord,
  tasks: ProjectTask[]
): { percentage: number; basis: "milestones" | "tasks" | "none" } {
  const totalWeight = project.milestones.reduce((s, m) => s + m.weight, 0);
  if (totalWeight > 0) {
    const completedWeight = project.milestones
      .filter((m) => m.completed)
      .reduce((s, m) => s + m.weight, 0);
    return {
      percentage: Math.round((completedWeight / totalWeight) * 100),
      basis: "milestones",
    };
  }

  const projectTasks = tasks.filter((t) => t.projectId === project.id);
  if (projectTasks.length > 0) {
    const done = projectTasks.filter((t) => t.status === "Done").length;
    return {
      percentage: Math.round((done / projectTasks.length) * 100),
      basis: "tasks",
    };
  }

  return { percentage: 0, basis: "none" };
}
