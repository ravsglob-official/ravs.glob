"use client";

import { useCallback, useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import { CheckCircle2, Download, Plus, Trash2 } from "lucide-react";
import { COMPANY_INFO } from "@/config/company";
import { formatInr } from "@/lib/security";
import {
  calculateQuotationTotals,
  SERVICE_TIER_TEMPLATES,
} from "@/services/business";
import type {
  AuthenticatedExecutive,
  EnquiryRecord,
  QuotationItem,
  QuotationRecord,
  ServiceTier,
} from "@/types";
import AdminShell from "@/components/admin/AdminShell";
import { StatusPill } from "@/components/ui/Primitives";

export default function QuotationsClient({
  executive,
}: {
  executive: AuthenticatedExecutive;
}) {
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [enquiryId, setEnquiryId] = useState("");
  const [tier, setTier] = useState<ServiceTier>("Advanced");
  const [projectDescription, setProjectDescription] = useState(
    SERVICE_TIER_TEMPLATES.Advanced.description
  );
  const [items, setItems] = useState<QuotationItem[]>(
    SERVICE_TIER_TEMPLATES.Advanced.defaultItems.map((it, i) => ({
      ...it,
      id: `item-${i + 1}`,
    }))
  );
  const [discountInr, setDiscountInr] = useState(0);
  const [advancePct, setAdvancePct] = useState(40);
  const [validUntil, setValidUntil] = useState("2026-12-31");
  const [estimatedDeliveryDate, setEstimatedDeliveryDate] = useState("2026-12-31");
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [qRes, eRes] = await Promise.all([
      fetch("/api/admin/quotations"),
      fetch("/api/admin/enquiries"),
    ]);
    if (qRes.ok) {
      const qData = await qRes.json();
      setQuotations(qData.quotations);
    }
    if (eRes.ok) {
      const eData = await eRes.json();
      setEnquiries(eData.enquiries);
      if (!enquiryId && eData.enquiries.length > 0) {
        setEnquiryId(eData.enquiries[0].id);
      }
    }
  }, [enquiryId]);

  useEffect(() => {
    load();
  }, [load]);

  const applyTier = (nextTier: ServiceTier) => {
    setTier(nextTier);
    setProjectDescription(SERVICE_TIER_TEMPLATES[nextTier].description);
    setItems(
      SERVICE_TIER_TEMPLATES[nextTier].defaultItems.map((it, i) => ({
        ...it,
        id: `item-${Date.now()}-${i}`,
      }))
    );
  };

  const liveTotals = calculateQuotationTotals(items, discountInr, advancePct);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiryId) {
      setMessage("Please select an enquiry first (or submit one via RAVS CONNECT).");
      return;
    }
    setMessage(null);
    const res = await fetch("/api/admin/quotations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        enquiryId,
        tier,
        projectDescription,
        items,
        discountInr,
        advancePercentage: advancePct,
        validUntil,
        estimatedDeliveryDate,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setMessage(`Quotation ${data.quotation.quotationNumber} created as Draft.`);
      await load();
    } else {
      setMessage(data.error || "Unable to create quotation.");
    }
  };

  const updateApproval = async (
    id: string,
    approvalStatus: QuotationRecord["approvalStatus"]
  ) => {
    const res = await fetch("/api/admin/quotations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, approvalStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error || "Unable to update status.");
    } else {
      setMessage(null);
      await load();
    }
  };

  const downloadPdf = (q: QuotationRecord) => {
    const doc = new jsPDF();
    doc.setFillColor(5, 7, 13);
    doc.rect(0, 0, 210, 34, "F");
    doc.setTextColor(0, 229, 255);
    doc.setFontSize(11);
    doc.text("RAVS TECH — COMMERCIAL QUOTATION (NON-GST ESTIMATE)", 14, 14);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text(`${q.quotationNumber} · ${q.tier} Package`, 14, 24);
    doc.setFontSize(9);
    doc.text(`${COMPANY_INFO.location} | ${COMPANY_INFO.publicEmail}`, 14, 30);

    doc.setTextColor(20, 24, 35);
    doc.setFontSize(10);
    let y = 44;
    doc.text(`Client: ${q.clientName} (${q.clientEmail})`, 14, y);
    y += 6;
    doc.text(`Enquiry Ref: ${q.referenceId} | Project: ${q.projectTitle}`, 14, y);
    y += 6;
    doc.text(`Valid Until: ${q.validUntil} | Est. Delivery: ${q.estimatedDeliveryDate}`, 14, y);
    y += 10;

    doc.setFontSize(11);
    doc.text("Itemized Cost Breakdown (INR)", 14, y);
    y += 7;
    doc.setFontSize(9);
    q.items.forEach((it) => {
      const lineTotal = it.quantity * it.unitPriceInr;
      doc.text(
        `[${it.category}] ${it.label}  (Qty ${it.quantity} x INR ${it.unitPriceInr.toFixed(2)})`,
        14,
        y
      );
      doc.text(`INR ${lineTotal.toFixed(2)}`, 196, y, { align: "right" });
      y += 6;
    });

    y += 4;
    doc.line(14, y, 196, y);
    y += 7;
    doc.text(`Subtotal: INR ${q.subtotalInr.toFixed(2)}`, 196, y, { align: "right" });
    y += 6;
    doc.text(`Discount: - INR ${q.discountInr.toFixed(2)}`, 196, y, { align: "right" });
    y += 7;
    doc.setFontSize(11);
    doc.text(`TOTAL QUOTED VALUE: INR ${q.totalInr.toFixed(2)}`, 196, y, { align: "right" });
    y += 7;
    doc.setFontSize(9);
    doc.text(
      `Advance Payment: INR ${q.advanceInr.toFixed(2)} | Remaining Balance: INR ${q.remainingInr.toFixed(2)}`,
      14,
      y
    );

    y += 12;
    doc.setFontSize(8);
    doc.setTextColor(90, 95, 110);
    doc.text(
      "Notice: This document is a commercial quotation/estimate prepared by RAVS TECH and is NOT a GST tax invoice.",
      14,
      y
    );
    y += 5;
    doc.text(
      `Approval Status: ${q.approvalStatus}${q.approvedBy ? ` (Authorized by ${q.approvedBy})` : " (Requires executive approval before issuance)"}`,
      14,
      y
    );

    doc.save(`${q.quotationNumber}.pdf`);
  };

  return (
    <AdminShell
      executive={executive}
      title="Quotation Management System"
      subtitle="Create itemized INR quotations, manage Basic/Advanced/Premium packages, approve and export PDFs."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Builder */}
        <form
          onSubmit={handleCreate}
          className="ravs-panel space-y-4 rounded-xl p-5 lg:col-span-6"
        >
          <h2 className="font-display text-lg font-semibold text-white">
            Create Quotation From Enquiry
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[11px] text-[#BFC9D9]">
                Linked Enquiry *
              </label>
              <select
                value={enquiryId}
                onChange={(e) => setEnquiryId(e.target.value)}
                className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-xs text-white"
              >
                {enquiries.length === 0 ? (
                  <option value="">No enquiries available yet</option>
                ) : (
                  enquiries.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.referenceId} — {e.projectTitle}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block font-mono text-[11px] text-[#BFC9D9]">
                Service Package Tier
              </label>
              <div className="mt-1 grid grid-cols-3 gap-1">
                {(["Basic", "Advanced", "Premium"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => applyTier(t)}
                    className={`rounded border py-2 font-mono text-[11px] ${
                      tier === t
                        ? "border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]"
                        : "border-[#BFC9D9]/15 bg-[#05070D] text-[#BFC9D9]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block font-mono text-[11px] text-[#BFC9D9]">
              Scope Summary
            </label>
            <textarea
              rows={2}
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-xs text-white"
            />
          </div>

          {/* Line items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase text-[#00E5FF]">
                Line Items (INR)
              </span>
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => [
                    ...prev,
                    {
                      id: `it-${Date.now()}`,
                      label: "Additional Engineering Item",
                      category: "Other",
                      quantity: 1,
                      unitPriceInr: 2500,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[#00E5FF]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Item
              </button>
            </div>

            {items.map((it, idx) => (
              <div
                key={it.id}
                className="grid grid-cols-12 gap-1.5 rounded border border-[#BFC9D9]/12 bg-[#05070D] p-2 text-xs"
              >
                <input
                  value={it.label}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x))
                    )
                  }
                  className="col-span-5 rounded bg-[#0B1220] px-2 py-1 text-white"
                />
                <select
                  value={it.category}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((x, i) =>
                        i === idx
                          ? { ...x, category: e.target.value as QuotationItem["category"] }
                          : x
                      )
                    )
                  }
                  className="col-span-3 rounded bg-[#0B1220] px-1.5 py-1 text-white"
                >
                  {(["Component", "Software", "Hardware", "Labour", "Other"] as const).map(
                    (c) => (
                      <option key={c} value={c}>{c}</option>
                    )
                  )}
                </select>
                <input
                  type="number"
                  min={0}
                  value={it.unitPriceInr}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, unitPriceInr: Number(e.target.value) || 0 } : x
                      )
                    )
                  }
                  className="col-span-3 rounded bg-[#0B1220] px-2 py-1 font-mono text-white"
                />
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 flex items-center justify-center text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-4 text-xs">
            <div>
              <label className="block font-mono text-[10px] text-[#BFC9D9]">Discount (INR)</label>
              <input
                type="number"
                min={0}
                value={discountInr}
                onChange={(e) => setDiscountInr(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-2.5 py-1.5 font-mono text-white"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] text-[#BFC9D9]">Advance %</label>
              <input
                type="number"
                min={0}
                max={100}
                value={advancePct}
                onChange={(e) => setAdvancePct(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-2.5 py-1.5 font-mono text-white"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] text-[#BFC9D9]">Valid Until</label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-2 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] text-[#BFC9D9]">Est. Delivery</label>
              <input
                type="date"
                value={estimatedDeliveryDate}
                onChange={(e) => setEstimatedDeliveryDate(e.target.value)}
                className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-2 py-1.5 text-white"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#00E5FF]/25 bg-[#05070D] p-4 font-mono text-xs space-y-1">
            <div className="flex justify-between text-[#BFC9D9]">
              <span>Subtotal</span><span>{formatInr(liveTotals.subtotalInr)}</span>
            </div>
            <div className="flex justify-between text-[#BFC9D9]">
              <span>Discount</span><span>- {formatInr(liveTotals.discountInr)}</span>
            </div>
            <div className="flex justify-between border-t border-[#BFC9D9]/15 pt-1 text-sm font-bold text-[#00E5FF]">
              <span>Total Quotation Value</span><span>{formatInr(liveTotals.totalInr)}</span>
            </div>
            <div className="flex justify-between text-[11px] text-emerald-300">
              <span>Advance ({advancePct}%)</span><span>{formatInr(liveTotals.advanceInr)}</span>
            </div>
            <div className="flex justify-between text-[11px] text-[#BFC9D9]">
              <span>Remaining Balance</span><span>{formatInr(liveTotals.remainingInr)}</span>
            </div>
          </div>

          {message ? (
            <div className="rounded border border-[#00E5FF]/35 bg-[#00E5FF]/10 p-2.5 text-xs text-[#00E5FF]">
              {message}
            </div>
          ) : null}

          <button
            type="submit"
            className="w-full rounded bg-[#2563EB] py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Save Draft Quotation
          </button>
        </form>

        {/* Saved Quotations */}
        <div className="ravs-panel rounded-xl p-5 lg:col-span-6">
          <h2 className="font-display text-lg font-semibold text-white">
            Issued & Draft Quotations
          </h2>
          <p className="mt-1 text-xs text-[#BFC9D9]">
            Requires executive approval before sending. Exported PDFs clearly note they are commercial estimates (not GST tax invoices).
          </p>

          <div className="mt-4 space-y-3">
            {quotations.length === 0 ? (
              <div className="rounded border border-[#BFC9D9]/12 bg-[#05070D] p-6 text-center text-xs text-[#BFC9D9]">
                No quotations created yet.
              </div>
            ) : (
              quotations.map((q) => (
                <div
                  key={q.id}
                  className="rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-4 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#00E5FF]">
                      {q.quotationNumber} · {q.tier}
                    </span>
                    <StatusPill
                      label={q.approvalStatus}
                      tone={
                        q.approvalStatus === "Approved" || q.approvalStatus === "Accepted"
                          ? "emerald"
                          : q.approvalStatus === "Sent"
                            ? "cyan"
                            : "amber"
                      }
                    />
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-white">
                    {q.projectTitle}
                  </div>
                  <div className="text-[#BFC9D9]">
                    {q.clientName} · Ref {q.referenceId} · Total{" "}
                    <strong className="text-white">{formatInr(q.totalInr)}</strong>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {q.approvalStatus !== "Approved" && q.approvalStatus !== "Sent" ? (
                      <button
                        type="button"
                        onClick={() => updateApproval(q.id, "Approved")}
                        className="inline-flex items-center gap-1 rounded border border-emerald-400/40 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] text-emerald-300"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                    ) : null}
                    {q.approvalStatus === "Approved" ? (
                      <button
                        type="button"
                        onClick={() => updateApproval(q.id, "Sent")}
                        className="rounded bg-[#2563EB] px-2.5 py-1 font-mono text-[11px] text-white"
                      >
                        Mark Sent
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => downloadPdf(q)}
                      className="inline-flex items-center gap-1 rounded border border-[#BFC9D9]/25 px-2.5 py-1 font-mono text-[11px] text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white"
                    >
                      <Download className="h-3.5 w-3.5" /> Download PDF
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
