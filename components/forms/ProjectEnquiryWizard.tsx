"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Edit3,
  ShieldCheck,
} from "lucide-react";
import { ENQUIRY_CATEGORIES } from "@/config/company";
import type { EnquiryCategory } from "@/types";

const STEP_LABELS = [
  "01 · Client Information",
  "02 · Project Category",
  "03 · Project Requirements",
  "04 · Review & Consent",
  "05 · Confirmation",
];

const BUDGET_PRESETS_INR = [
  "Under ₹25,000",
  "₹25,000 – ₹75,000",
  "₹75,000 – ₹2,00,000",
  "₹2,00,000 – ₹5,00,000",
  "Above ₹5,00,000",
  "To be discussed (INR)",
];

export default function ProjectEnquiryWizard() {
  const searchParams = useSearchParams();
  const initialIntent = searchParams.get("intent") || "Start a New Project";
  const initialCategoryParam = searchParams.get("category") || "";
  const initialProjectParam = searchParams.get("project") || "";

  const matchedCategory =
    ENQUIRY_CATEGORIES.find((c) =>
      c.toLowerCase().includes(initialCategoryParam.toLowerCase())
    ) || "Artificial Intelligence";

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const idempotencyKey = useMemo(
    () => `wiz-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    []
  );

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    organization: "",
    intent: initialIntent,
    category: matchedCategory as EnquiryCategory,
    projectTitle: initialProjectParam ? `Similar to ${initialProjectParam}` : "",
    description: "",
    estimatedBudgetInr: "₹25,000 – ₹75,000",
    expectedDeadline: "",
    hardwareRequirements: "",
    softwareRequirements: "",
    additionalInfo: "",
    consentAccepted: false,
    website: "", // Honeypot
  });

  const [confirmation, setConfirmation] = useState<{
    referenceId: string;
    trackingToken: string | null;
    message: string;
    notificationDispatchMode: string;
    notificationJobsQueued: number;
  } | null>(null);

  const validateStep = (current: number): string | null => {
    if (current === 1) {
      if (form.fullName.trim().length < 2) return "Please enter your full name.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
        return "Please enter a valid email address.";
      if (form.phone.trim().length < 7) return "Please enter a valid phone number.";
    }
    if (current === 3) {
      if (form.projectTitle.trim().length < 3)
        return "Please enter a project title (at least 3 characters).";
      if (form.description.trim().length < 15)
        return "Please provide a detailed project description (at least 15 characters).";
    }
    if (current === 4 && !form.consentAccepted) {
      return "Please confirm privacy and communication consent before submitting.";
    }
    return null;
  };

  const goNext = () => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((s) => Math.min(4, s + 1));
  };

  const handleSubmit = async () => {
    const err = validateStep(4);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, idempotencyKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit enquiry. Please review your fields.");
      } else {
        setConfirmation({
          referenceId: data.referenceId,
          trackingToken: data.trackingToken,
          message: data.message,
          notificationDispatchMode: data.notificationDispatchMode,
          notificationJobsQueued: data.notificationJobsQueued,
        });
        setStep(5);
      }
    } catch {
      setError("Network error while submitting enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const copyCredentials = async () => {
    if (!confirmation) return;
    const text = `RAVS TECH Enquiry Reference: ${confirmation.referenceId}\nAccess Token: ${confirmation.trackingToken || "(previously issued)"}`;
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Step Progress Indicator */}
      <div className="grid gap-2 sm:grid-cols-5">
        {STEP_LABELS.map((label, idx) => {
          const stepNum = idx + 1;
          const active = step === stepNum;
          const completed = step > stepNum;
          return (
            <div
              key={label}
              className={`rounded-lg border px-3 py-2.5 font-mono text-[11px] transition ${
                active
                  ? "border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]"
                  : completed
                    ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-300"
                    : "border-[#BFC9D9]/12 bg-[#0B1220] text-[#BFC9D9]/65"
              }`}
            >
              {label}
            </div>
          );
        })}
      </div>

      <div className="ravs-panel rounded-xl p-6 sm:p-8">
        {/* Hidden spam honeypot */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={form.website}
          onChange={(e) => setForm({ ...form, website: e.target.value })}
          className="hidden"
          aria-hidden="true"
        />

        {/* STEP 1: Client Information */}
        {step === 1 ? (
          <div className="space-y-5">
            <h2 className="font-display text-2xl font-semibold text-white">
              Step 1: Client Information
            </h2>
            <p className="text-sm text-[#BFC9D9]">
              Provide your contact details so RAVS TECH leadership can follow up regarding your submission.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="fullName" className="block font-mono text-xs text-[#BFC9D9]">
                  Full Name *
                </label>
                <input
                  id="fullName"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Enter your full name"
                  className="mt-1.5 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="email" className="block font-mono text-xs text-[#BFC9D9]">
                  Email Address *
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@organization.com"
                  className="mt-1.5 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="phone" className="block font-mono text-xs text-[#BFC9D9]">
                  Phone Number *
                </label>
                <input
                  id="phone"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 XXXXX XXXXX"
                  className="mt-1.5 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="organization" className="block font-mono text-xs text-[#BFC9D9]">
                  Institution or Organisation
                </label>
                <input
                  id="organization"
                  value={form.organization}
                  onChange={(e) => setForm({ ...form, organization: e.target.value })}
                  placeholder="Company, startup or university (optional)"
                  className="mt-1.5 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
            </div>
          </div>
        ) : null}

        {/* STEP 2: Project Category */}
        {step === 2 ? (
          <div className="space-y-5">
            <h2 className="font-display text-2xl font-semibold text-white">
              Step 2: Project Category
            </h2>
            <p className="text-sm text-[#BFC9D9]">
              Select the primary engineering discipline that best matches your project.
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ENQUIRY_CATEGORIES.map((category) => {
                const selected = form.category === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setForm({ ...form, category })}
                    className={`rounded-lg border p-4 text-left text-sm font-medium transition ${
                      selected
                        ? "border-[#00E5FF] bg-[#00E5FF]/15 text-white"
                        : "border-[#BFC9D9]/15 bg-[#05070D] text-[#BFC9D9] hover:border-[#00E5FF]/45 hover:text-white"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* STEP 3: Project Requirements */}
        {step === 3 ? (
          <div className="space-y-5">
            <h2 className="font-display text-2xl font-semibold text-white">
              Step 3: Project Requirements
            </h2>
            <div className="space-y-4">
              <div>
                <label htmlFor="projectTitle" className="block font-mono text-xs text-[#BFC9D9]">
                  Project Title *
                </label>
                <input
                  id="projectTitle"
                  required
                  value={form.projectTitle}
                  onChange={(e) => setForm({ ...form, projectTitle: e.target.value })}
                  placeholder="e.g., Smart Factory Vibration Monitoring Prototype"
                  className="mt-1.5 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="description" className="block font-mono text-xs text-[#BFC9D9]">
                  Detailed Description *
                </label>
                <textarea
                  id="description"
                  rows={4}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the problem, objectives, expected outputs and environment..."
                  className="mt-1.5 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="budget" className="block font-mono text-xs text-[#BFC9D9]">
                    Estimated Budget (INR Default)
                  </label>
                  <select
                    id="budget"
                    value={form.estimatedBudgetInr}
                    onChange={(e) =>
                      setForm({ ...form, estimatedBudgetInr: e.target.value })
                    }
                    className="mt-1.5 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                  >
                    {BUDGET_PRESETS_INR.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="deadline" className="block font-mono text-xs text-[#BFC9D9]">
                    Expected Deadline
                  </label>
                  <input
                    id="deadline"
                    type="date"
                    value={form.expectedDeadline}
                    onChange={(e) =>
                      setForm({ ...form, expectedDeadline: e.target.value })
                    }
                    className="mt-1.5 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="hwReq" className="block font-mono text-xs text-[#BFC9D9]">
                    Hardware Requirements (Optional)
                  </label>
                  <textarea
                    id="hwReq"
                    rows={2}
                    value={form.hardwareRequirements}
                    onChange={(e) =>
                      setForm({ ...form, hardwareRequirements: e.target.value })
                    }
                    placeholder="Microcontrollers, sensors, actuators, enclosure..."
                    className="mt-1.5 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="swReq" className="block font-mono text-xs text-[#BFC9D9]">
                    Software Requirements (Optional)
                  </label>
                  <textarea
                    id="swReq"
                    rows={2}
                    value={form.softwareRequirements}
                    onChange={(e) =>
                      setForm({ ...form, softwareRequirements: e.target.value })
                    }
                    placeholder="Web dashboard, APIs, mobile compatibility, AI models..."
                    className="mt-1.5 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="additional" className="block font-mono text-xs text-[#BFC9D9]">
                  Additional Information (Optional)
                </label>
                <textarea
                  id="additional"
                  rows={2}
                  value={form.additionalInfo}
                  onChange={(e) =>
                    setForm({ ...form, additionalInfo: e.target.value })
                  }
                  placeholder="Any constraints, references or preferred communication schedule..."
                  className="mt-1.5 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
            </div>
          </div>
        ) : null}

        {/* STEP 4: Review & Consent */}
        {step === 4 ? (
          <div className="space-y-6">
            <h2 className="font-display text-2xl font-semibold text-white">
              Step 4: Review Your Enquiry
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-[#00E5FF]">Client Information</span>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[#BFC9D9] hover:text-white"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                </div>
                <dl className="mt-3 space-y-1.5 text-xs">
                  <div><dt className="inline text-[#BFC9D9]">Name: </dt><dd className="inline text-white">{form.fullName}</dd></div>
                  <div><dt className="inline text-[#BFC9D9]">Email: </dt><dd className="inline text-white">{form.email}</dd></div>
                  <div><dt className="inline text-[#BFC9D9]">Phone: </dt><dd className="inline text-white">{form.phone}</dd></div>
                  <div><dt className="inline text-[#BFC9D9]">Organization: </dt><dd className="inline text-white">{form.organization || "Not specified"}</dd></div>
                </dl>
              </div>

              <div className="rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-[#00E5FF]">Scope & Budget</span>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[#BFC9D9] hover:text-white"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                </div>
                <dl className="mt-3 space-y-1.5 text-xs">
                  <div><dt className="inline text-[#BFC9D9]">Category: </dt><dd className="inline text-white">{form.category}</dd></div>
                  <div><dt className="inline text-[#BFC9D9]">Title: </dt><dd className="inline text-white">{form.projectTitle}</dd></div>
                  <div><dt className="inline text-[#BFC9D9]">Budget (INR): </dt><dd className="inline text-white">{form.estimatedBudgetInr}</dd></div>
                  <div><dt className="inline text-[#BFC9D9]">Deadline: </dt><dd className="inline text-white">{form.expectedDeadline || "Flexible"}</dd></div>
                </dl>
              </div>
            </div>

            <div className="rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-4 text-xs">
              <div className="font-mono text-[#00E5FF]">Project Description</div>
              <p className="mt-2 whitespace-pre-wrap text-[#E2E8F0]">{form.description}</p>
            </div>

            <label className="flex items-start gap-3 rounded-lg border border-[#00E5FF]/25 bg-[#00E5FF]/5 p-4 text-xs text-[#E2E8F0]">
              <input
                type="checkbox"
                checked={form.consentAccepted}
                onChange={(e) =>
                  setForm({ ...form, consentAccepted: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 accent-[#00E5FF]"
              />
              <span>
                I confirm the submitted information is accurate and consent to RAVS TECH storing this enquiry securely and contacting me regarding my project in accordance with the{" "}
                <Link href="/privacy" className="text-[#00E5FF] underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
          </div>
        ) : null}

        {/* STEP 5: Confirmed */}
        {step === 5 && confirmation ? (
          <div className="space-y-6">
            <div className="flex items-start gap-3 rounded-lg border border-emerald-400/40 bg-emerald-500/10 p-5">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  Enquiry Recorded Successfully
                </h2>
                <p className="mt-1 text-sm text-emerald-100">
                  {confirmation.message}
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-[#00E5FF]/35 bg-[#05070D] p-5">
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#BFC9D9]">
                  Enquiry Reference Number
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-[#00E5FF]">
                  {confirmation.referenceId}
                </div>
                <div className="mt-2 font-mono text-[11px] text-[#BFC9D9]">
                  Notification jobs queued: {confirmation.notificationJobsQueued} (Mode:{" "}
                  {confirmation.notificationDispatchMode})
                </div>
              </div>

              <div className="rounded-lg border border-[#BFC9D9]/20 bg-[#05070D] p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#BFC9D9]">
                    Secure Access Token (Save Privately)
                  </span>
                  <button
                    type="button"
                    onClick={copyCredentials}
                    className="inline-flex items-center gap-1 rounded border border-[#BFC9D9]/25 px-2.5 py-1 font-mono text-[10px] text-[#00E5FF] hover:border-[#00E5FF]"
                  >
                    <Copy className="h-3 w-3" />
                    {copied ? "Copied" : "Copy Both"}
                  </button>
                </div>
                <div className="mt-2 break-all rounded border border-[#BFC9D9]/15 bg-[#0B1220] p-2.5 font-mono text-xs text-white">
                  {confirmation.trackingToken || "Already issued"}
                </div>
                <p className="mt-2 text-[11px] text-[#BFC9D9]/80">
                  For your privacy, both the Reference Number and Access Token are required to track or message on this enquiry.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href={`/track?ref=${encodeURIComponent(confirmation.referenceId)}`}
                className="inline-flex items-center gap-2 rounded bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <ShieldCheck className="h-4 w-4" />
                Open Secure Enquiry Tracker
              </Link>
              <Link
                href="/"
                className="rounded border border-[#BFC9D9]/25 px-5 py-2.5 text-sm font-medium text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white"
              >
                Return to Homepage
              </Link>
            </div>
          </div>
        ) : null}

        {error ? (
          <div className="mt-5 rounded border border-rose-400/45 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        ) : null}

        {/* Wizard Navigation Footer */}
        {step < 5 ? (
          <div className="mt-8 flex items-center justify-between border-t border-[#BFC9D9]/12 pt-5">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep((s) => Math.max(1, s - 1));
              }}
              disabled={step === 1}
              className="inline-flex items-center gap-2 rounded border border-[#BFC9D9]/25 px-4 py-2 text-xs font-medium text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white disabled:opacity-35"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={goNext}
                className="inline-flex items-center gap-2 rounded bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Continue
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded bg-[#2563EB] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                {submitting ? "Submitting Enquiry..." : "Submit Project Enquiry"}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
