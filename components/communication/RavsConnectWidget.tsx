"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  MessageSquare,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { COMPANY_INFO, ENQUIRY_CATEGORIES, RAVS_CONNECT_OPTIONS } from "@/config/company";
import { generateAssistantReply, type AssistantReply } from "@/lib/assistant/engine";
import { useRavsConnect } from "@/components/communication/RavsConnectContext";

interface ChatMsg {
  id: string;
  role: "assistant" | "user";
  text: string;
  links?: AssistantReply["links"];
}

export default function RavsConnectWidget() {
  const pathname = usePathname();
  const router = useRouter();
  const { isOpen, activeTab, openConnect, openAssistant, closeConnect } =
    useRavsConnect();

  // Quick inline enquiry form state
  const [quickMode, setQuickMode] = useState<string | null>(null);
  const [quickSubmitting, setQuickSubmitting] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);
  const [quickResult, setQuickResult] = useState<{
    referenceId: string;
    trackingToken: string | null;
    message: string;
  } | null>(null);
  const [quickForm, setQuickForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    organization: "",
    category: ENQUIRY_CATEGORIES[0],
    projectTitle: "",
    description: "",
    consentAccepted: false,
  });

  // Rule-based RAVS INTELLIGENCE assistant chat state
  const [assistantInput, setAssistantInput] = useState("");
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "init-1",
      role: "assistant",
      text: "Hello! I am RAVS INTELLIGENCE (automated rule-based guide). Ask about our services, technologies, projects, Innovation Lab, leadership or how to start a project.",
      links: [
        { label: "View Solutions", href: "/solutions" },
        { label: "Start a Project", href: "/enquiry" },
      ],
    },
  ]);

  if (pathname?.startsWith("/admin")) return null;

  const handleAssistantSend = (promptText?: string) => {
    const query = (promptText ?? assistantInput).trim();
    if (!query) return;
    const reply = generateAssistantReply(query);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: query },
      {
        id: `a-${Date.now() + 1}`,
        role: "assistant",
        text: reply.text,
        links: reply.links,
      },
    ]);
    setAssistantInput("");
  };

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuickError(null);
    setQuickSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...quickForm,
          intent: quickMode || "General Enquiry",
          estimatedBudgetInr: "To be discussed (INR)",
          expectedDeadline: "Flexible",
          idempotencyKey: `quick-${quickForm.email}-${quickForm.projectTitle}-${Math.floor(Date.now() / 60000)}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuickError(data.error || "Please check all required fields.");
      } else {
        setQuickResult({
          referenceId: data.referenceId,
          trackingToken: data.trackingToken,
          message: data.message,
        });
      }
    } catch {
      setQuickError("Network error while submitting enquiry.");
    } finally {
      setQuickSubmitting(false);
    }
  };

  return (
    <>
      {/* Single Unified Floating Button */}
      {!isOpen ? (
        <button
          type="button"
          onClick={() => openConnect()}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full border border-[#00E5FF]/50 bg-[#0B1220]/95 px-5 py-3 text-sm font-semibold text-white shadow-2xl shadow-[#00E5FF]/20 backdrop-blur transition hover:border-[#00E5FF] hover:bg-[#111827]"
        >
          <span className="flex h-2.5 w-2.5 rounded-full bg-[#00E5FF]" />
          <MessageSquare className="h-4 w-4 text-[#00E5FF]" />
          <span>Talk to RAVS TECH</span>
        </button>
      ) : null}

      {/* Unified RAVS CONNECT & RAVS INTELLIGENCE Portal */}
      {isOpen ? (
        <aside
          role="dialog"
          aria-label="RAVS CONNECT Unified Communication Portal"
          className="fixed bottom-4 right-4 z-50 flex max-h-[85vh] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-xl border border-[#00E5FF]/35 bg-[#0B1220] shadow-2xl shadow-black/80"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#BFC9D9]/15 bg-[#05070D] px-4 py-3">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#00E5FF]">
                {activeTab === "connect" ? "RAVS CONNECT" : "RAVS INTELLIGENCE"}
              </div>
              <div className="font-display text-sm font-semibold text-white">
                {activeTab === "connect"
                  ? "Unified Client Communication"
                  : "Automated Rule-Based Guide"}
              </div>
            </div>
            <button
              type="button"
              aria-label="Close RAVS CONNECT"
              onClick={closeConnect}
              className="rounded p-1.5 text-[#BFC9D9] hover:bg-[#111827] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 border-b border-[#BFC9D9]/12 bg-[#05070D]/60 p-1.5">
            <button
              type="button"
              onClick={() => openConnect()}
              className={`inline-flex items-center justify-center gap-1.5 rounded py-1.5 font-mono text-[11px] font-medium transition ${
                activeTab === "connect"
                  ? "bg-[#2563EB] text-white"
                  : "text-[#BFC9D9] hover:text-white"
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              RAVS CONNECT
            </button>
            <button
              type="button"
              onClick={() => openAssistant()}
              className={`inline-flex items-center justify-center gap-1.5 rounded py-1.5 font-mono text-[11px] font-medium transition ${
                activeTab === "assistant"
                  ? "bg-[#00E5FF]/20 text-[#00E5FF]"
                  : "text-[#BFC9D9] hover:text-white"
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              RAVS INTELLIGENCE
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-4">
            {activeTab === "connect" ? (
              quickResult ? (
                <div className="space-y-4">
                  <div className="rounded-lg border border-emerald-400/35 bg-emerald-500/10 p-4 text-xs text-emerald-100">
                    <div className="flex items-center gap-2 font-mono font-semibold text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      ENQUIRY RECORDED
                    </div>
                    <p className="mt-2 leading-relaxed">{quickResult.message}</p>
                  </div>
                  <div className="rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-4 font-mono text-xs">
                    <div className="text-[#BFC9D9]">Enquiry Reference ID</div>
                    <div className="mt-1 text-base font-bold text-[#00E5FF]">
                      {quickResult.referenceId}
                    </div>
                    {quickResult.trackingToken ? (
                      <div className="mt-3">
                        <div className="text-[#BFC9D9]">Secure Access Token (Save Privately)</div>
                        <div className="mt-1 break-all rounded bg-[#0B1220] p-2 text-[11px] text-white">
                          {quickResult.trackingToken}
                        </div>
                      </div>
                    ) : null}
                  </div>
                  <div className="flex gap-2">
                    <Link
                      href={`/track?ref=${encodeURIComponent(quickResult.referenceId)}`}
                      onClick={closeConnect}
                      className="flex-1 rounded bg-[#2563EB] py-2 text-center text-xs font-semibold text-white"
                    >
                      Track Enquiry
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickResult(null);
                        setQuickMode(null);
                      }}
                      className="rounded border border-[#BFC9D9]/25 px-3 py-2 text-xs text-[#BFC9D9]"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : quickMode ? (
                <form onSubmit={handleQuickSubmit} className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase text-[#00E5FF]">
                      {quickMode}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuickMode(null)}
                      className="text-[#BFC9D9] hover:text-white"
                    >
                      ← Back to options
                    </button>
                  </div>
                  <input
                    required
                    placeholder="Full Name *"
                    value={quickForm.fullName}
                    onChange={(e) =>
                      setQuickForm({ ...quickForm, fullName: e.target.value })
                    }
                    className="w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      type="email"
                      placeholder="Email *"
                      value={quickForm.email}
                      onChange={(e) =>
                        setQuickForm({ ...quickForm, email: e.target.value })
                      }
                      className="w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                    />
                    <input
                      required
                      placeholder="Phone *"
                      value={quickForm.phone}
                      onChange={(e) =>
                        setQuickForm({ ...quickForm, phone: e.target.value })
                      }
                      className="w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                    />
                  </div>
                  <input
                    required
                    placeholder="Project / Enquiry Subject *"
                    value={quickForm.projectTitle}
                    onChange={(e) =>
                      setQuickForm({ ...quickForm, projectTitle: e.target.value })
                    }
                    className="w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                  <textarea
                    required
                    rows={3}
                    placeholder="Briefly describe what you would like to build or discuss (min 15 characters) *"
                    value={quickForm.description}
                    onChange={(e) =>
                      setQuickForm({ ...quickForm, description: e.target.value })
                    }
                    className="w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                  <label className="flex items-start gap-2 text-[11px] text-[#BFC9D9]">
                    <input
                      type="checkbox"
                      required
                      checked={quickForm.consentAccepted}
                      onChange={(e) =>
                        setQuickForm({
                          ...quickForm,
                          consentAccepted: e.target.checked,
                        })
                      }
                      className="mt-0.5 accent-[#00E5FF]"
                    />
                    <span>
                      I consent to RAVS TECH recording and reviewing my enquiry per the Privacy Policy.
                    </span>
                  </label>
                  {quickError ? (
                    <div className="rounded border border-rose-400/40 bg-rose-500/10 p-2 text-rose-200">
                      {quickError}
                    </div>
                  ) : null}
                  <button
                    type="submit"
                    disabled={quickSubmitting}
                    className="w-full rounded bg-[#2563EB] py-2.5 font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                  >
                    {quickSubmitting ? "Submitting Enquiry..." : "Submit to RAVS TECH"}
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-lg border border-[#00E5FF]/20 bg-[#05070D] p-3.5 text-xs leading-relaxed text-[#E2E8F0]">
                    Welcome to RAVS TECH. Tell us what you would like to build, and our team will review your requirements.
                  </div>

                  <div className="space-y-2">
                    {RAVS_CONNECT_OPTIONS.map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => {
                          if (opt.action === "wizard") {
                            closeConnect();
                            router.push(
                              `/enquiry?intent=${encodeURIComponent(opt.intent)}`
                            );
                          } else if (opt.action === "track") {
                            closeConnect();
                            router.push("/track");
                          } else {
                            setQuickMode(opt.intent);
                          }
                        }}
                        className="flex w-full items-center justify-between rounded-lg border border-[#BFC9D9]/15 bg-[#05070D]/80 px-3.5 py-2.5 text-left text-xs font-medium text-white transition hover:border-[#00E5FF]/60 hover:bg-[#00E5FF]/10"
                      >
                        <span>{opt.label}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#00E5FF]" />
                      </button>
                    ))}
                  </div>

                  <div className="border-t border-[#BFC9D9]/10 pt-3 text-[11px] text-[#BFC9D9]/80">
                    Alternative direct email:{" "}
                    <a
                      href={`mailto:${COMPANY_INFO.publicEmail}`}
                      className="font-mono text-[#00E5FF] hover:underline"
                    >
                      {COMPANY_INFO.publicEmail}
                    </a>{" "}
                    (separate from automated website submissions).
                  </div>
                </div>
              )
            ) : (
              /* RAVS INTELLIGENCE Rule-Based Assistant */
              <div className="space-y-3">
                <div className="rounded border border-[#BFC9D9]/15 bg-[#05070D]/70 px-3 py-2 font-mono text-[10px] text-[#BFC9D9]">
                  Rule-based assistant · Verified public RAVS TECH info only
                </div>

                <div className="space-y-2.5">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-lg p-3 text-xs leading-relaxed ${
                        m.role === "user"
                          ? "ml-8 bg-[#2563EB] text-white"
                          : "mr-4 border border-[#BFC9D9]/15 bg-[#05070D] text-[#E2E8F0]"
                      }`}
                    >
                      <div>{m.text}</div>
                      {m.links && m.links.length > 0 ? (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {m.links.map((lnk) => (
                            <Link
                              key={lnk.href}
                              href={lnk.href}
                              onClick={closeConnect}
                              className="rounded border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-2 py-1 font-mono text-[10px] text-[#00E5FF] hover:bg-[#00E5FF]/20"
                            >
                              {lnk.label} →
                            </Link>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {["Our Services", "Leadership", "Innovation Lab", "Request Quotation"].map(
                    (chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleAssistantSend(chip)}
                        className="inline-flex items-center gap-1 rounded border border-[#BFC9D9]/20 bg-[#05070D] px-2.5 py-1 font-mono text-[10px] text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white"
                      >
                        <Sparkles className="h-2.5 w-2.5 text-[#00E5FF]" />
                        {chip}
                      </button>
                    )
                  )}
                </div>
              </div>
            )}
          </div>

          {activeTab === "assistant" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAssistantSend();
              }}
              className="flex items-center gap-2 border-t border-[#BFC9D9]/15 bg-[#05070D] p-3"
            >
              <input
                type="text"
                value={assistantInput}
                onChange={(e) => setAssistantInput(e.target.value)}
                placeholder="Ask RAVS INTELLIGENCE..."
                className="flex-1 rounded border border-[#BFC9D9]/20 bg-[#0B1220] px-3 py-2 text-xs text-white placeholder-[#BFC9D9]/55 focus:border-[#00E5FF] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="rounded bg-[#2563EB] p-2 text-white hover:bg-[#1D4ED8]"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          ) : null}
        </aside>
      ) : null}
    </>
  );
}
