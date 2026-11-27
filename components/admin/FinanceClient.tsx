"use client";

import { useCallback, useEffect, useState } from "react";
import { Shield } from "lucide-react";
import { formatInr } from "@/lib/security";
import type {
  AuthenticatedExecutive,
  ExpenseRecord,
  PaymentRecord,
} from "@/types";
import AdminShell from "@/components/admin/AdminShell";
import { StatusPill } from "@/components/ui/Primitives";

interface FinanceResponse {
  summary: {
    quotedProjectValue: number;
    confirmedProjectValue: number;
    advancePaymentsReceived: number;
    totalPaymentsReceived: number;
    remainingPayments: number;
    hardwareRecorded: number;
    softwareRecorded: number;
    otherRecorded: number;
    totalRecordedExpenses: number;
    totalEstimatedExpenses: number;
    estimatedProfit: number;
    actualRecordedProfit: number;
  };
  expenses: ExpenseRecord[];
  payments: PaymentRecord[];
  projects: { id: string; title: string; clientName: string }[];
}

export default function FinanceClient({
  executive,
}: {
  executive: AuthenticatedExecutive;
}) {
  const [data, setData] = useState<FinanceResponse | null>(null);
  const [expForm, setExpForm] = useState({
    category: "Hardware" as "Hardware" | "Software" | "Other",
    description: "",
    amountInr: 0,
    recordType: "Recorded" as "Estimated" | "Recorded",
    incurredAt: new Date().toISOString().slice(0, 10),
  });
  const [payForm, setPayForm] = useState({
    clientName: "",
    paymentType: "Advance" as "Advance" | "Milestone" | "Final",
    amountInr: 0,
    status: "Received" as "Expected" | "Received",
  });

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/finance");
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const recordExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/admin/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entryType: "expense", projectId: null, ...expForm }),
    });
    setExpForm({ ...expForm, description: "", amountInr: 0 });
    await load();
  };

  const recordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/admin/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entryType: "payment", projectId: null, ...payForm }),
    });
    setPayForm({ ...payForm, clientName: "", amountInr: 0 });
    await load();
  };

  return (
    <AdminShell
      executive={executive}
      title="Private Financial Overview"
      subtitle="Internal INR accounting strictly separating estimated figures from recorded financial transactions."
    >
      <div className="space-y-6">
        <div className="flex items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          <Shield className="h-4 w-4 shrink-0 text-amber-400" />
          Private Executive Ledger — Never exposed publicly. All totals are computed from actual database entries with zero fabricated figures.
        </div>

        {data ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="ravs-panel rounded-lg p-4">
              <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">Quoted Project Value (Est.)</div>
              <div className="mt-1 font-display text-2xl font-bold text-white">{formatInr(data.summary.quotedProjectValue)}</div>
            </div>
            <div className="ravs-panel rounded-lg p-4">
              <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">Confirmed Project Value</div>
              <div className="mt-1 font-display text-2xl font-bold text-[#00E5FF]">{formatInr(data.summary.confirmedProjectValue)}</div>
            </div>
            <div className="ravs-panel rounded-lg p-4">
              <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">Advance / Total Received</div>
              <div className="mt-1 font-display text-2xl font-bold text-emerald-300">{formatInr(data.summary.totalPaymentsReceived)}</div>
              <div className="font-mono text-[10px] text-[#BFC9D9]">Advance: {formatInr(data.summary.advancePaymentsReceived)}</div>
            </div>
            <div className="ravs-panel rounded-lg p-4">
              <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">Remaining Receivables</div>
              <div className="mt-1 font-display text-2xl font-bold text-amber-300">{formatInr(data.summary.remainingPayments)}</div>
            </div>

            <div className="ravs-panel rounded-lg p-4">
              <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">Recorded Expenses (HW / SW / Other)</div>
              <div className="mt-1 font-display text-xl font-bold text-rose-300">{formatInr(data.summary.totalRecordedExpenses)}</div>
              <div className="mt-1 font-mono text-[10px] text-[#BFC9D9]">
                HW {formatInr(data.summary.hardwareRecorded)} · SW {formatInr(data.summary.softwareRecorded)} · Other {formatInr(data.summary.otherRecorded)}
              </div>
            </div>
            <div className="ravs-panel rounded-lg p-4">
              <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">Estimated Expenses</div>
              <div className="mt-1 font-display text-xl font-bold text-[#93C5FD]">{formatInr(data.summary.totalEstimatedExpenses)}</div>
            </div>
            <div className="ravs-panel rounded-lg p-4">
              <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">Estimated Profit (Projected)</div>
              <div className="mt-1 font-display text-xl font-bold text-[#93C5FD]">{formatInr(data.summary.estimatedProfit)}</div>
            </div>
            <div className="ravs-panel rounded-lg p-4">
              <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">Actual Recorded Profit</div>
              <div className="mt-1 font-display text-xl font-bold text-emerald-300">{formatInr(data.summary.actualRecordedProfit)}</div>
            </div>
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Expense Form */}
          <form onSubmit={recordExpense} className="ravs-panel space-y-3 rounded-xl p-5 text-xs">
            <h2 className="font-display text-base font-semibold text-white">
              Record Expenditure (INR)
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={expForm.category}
                onChange={(e) =>
                  setExpForm({ ...expForm, category: e.target.value as "Hardware" | "Software" | "Other" })
                }
                className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
              >
                <option value="Hardware">Hardware</option>
                <option value="Software">Software</option>
                <option value="Other">Other</option>
              </select>
              <select
                value={expForm.recordType}
                onChange={(e) =>
                  setExpForm({ ...expForm, recordType: e.target.value as "Estimated" | "Recorded" })
                }
                className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
              >
                <option value="Recorded">Recorded (Actual)</option>
                <option value="Estimated">Estimated</option>
              </select>
            </div>
            <input
              required
              placeholder="Expense description (e.g., ESP32 dev boards & sensors)"
              value={expForm.description}
              onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
              className="w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                min={0}
                step="0.01"
                placeholder="Amount (INR)"
                value={expForm.amountInr || ""}
                onChange={(e) =>
                  setExpForm({ ...expForm, amountInr: Number(e.target.value) || 0 })
                }
                className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 font-mono text-white"
              />
              <input
                type="date"
                value={expForm.incurredAt}
                onChange={(e) => setExpForm({ ...expForm, incurredAt: e.target.value })}
                className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
              />
            </div>
            <button type="submit" className="w-full rounded bg-[#2563EB] py-2 font-semibold text-white">
              Add Expense Record
            </button>
          </form>

          {/* Payment Form */}
          <form onSubmit={recordPayment} className="ravs-panel space-y-3 rounded-xl p-5 text-xs">
            <h2 className="font-display text-base font-semibold text-white">
              Record Client Payment (INR)
            </h2>
            <input
              required
              placeholder="Client / Organization Name"
              value={payForm.clientName}
              onChange={(e) => setPayForm({ ...payForm, clientName: e.target.value })}
              className="w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={payForm.paymentType}
                onChange={(e) =>
                  setPayForm({ ...payForm, paymentType: e.target.value as "Advance" | "Milestone" | "Final" })
                }
                className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
              >
                <option value="Advance">Advance</option>
                <option value="Milestone">Milestone</option>
                <option value="Final">Final</option>
              </select>
              <select
                value={payForm.status}
                onChange={(e) =>
                  setPayForm({ ...payForm, status: e.target.value as "Expected" | "Received" })
                }
                className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
              >
                <option value="Received">Received</option>
                <option value="Expected">Expected</option>
              </select>
              <input
                type="number"
                required
                min={0}
                step="0.01"
                placeholder="Amount (INR)"
                value={payForm.amountInr || ""}
                onChange={(e) =>
                  setPayForm({ ...payForm, amountInr: Number(e.target.value) || 0 })
                }
                className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 font-mono text-white"
              />
            </div>
            <button type="submit" className="w-full rounded bg-emerald-600 py-2 font-semibold text-white hover:bg-emerald-500">
              Add Payment Record
            </button>
          </form>
        </div>

        {/* Ledgers */}
        {data ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="ravs-panel rounded-xl p-5">
              <h3 className="font-display text-sm font-semibold text-white">Recent Expenses</h3>
              <div className="mt-3 space-y-2 text-xs">
                {data.expenses.length === 0 ? (
                  <p className="text-[#BFC9D9]">No expenses recorded yet.</p>
                ) : (
                  data.expenses.map((ex) => (
                    <div key={ex.id} className="flex items-center justify-between rounded border border-[#BFC9D9]/12 bg-[#05070D] p-2.5">
                      <div>
                        <div className="text-white">{ex.description}</div>
                        <div className="font-mono text-[10px] text-[#BFC9D9]">{ex.category} · {ex.incurredAt}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-white">{formatInr(ex.amountInr)}</div>
                        <StatusPill label={ex.recordType} tone={ex.recordType === "Recorded" ? "rose" : "slate"} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="ravs-panel rounded-xl p-5">
              <h3 className="font-display text-sm font-semibold text-white">Recent Payments</h3>
              <div className="mt-3 space-y-2 text-xs">
                {data.payments.length === 0 ? (
                  <p className="text-[#BFC9D9]">No payments recorded yet.</p>
                ) : (
                  data.payments.map((pay) => (
                    <div key={pay.id} className="flex items-center justify-between rounded border border-[#BFC9D9]/12 bg-[#05070D] p-2.5">
                      <div>
                        <div className="text-white">{pay.clientName}</div>
                        <div className="font-mono text-[10px] text-[#BFC9D9]">{pay.paymentType}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-emerald-300">{formatInr(pay.amountInr)}</div>
                        <StatusPill label={pay.status} tone={pay.status === "Received" ? "emerald" : "amber"} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </AdminShell>
  );
}
