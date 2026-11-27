"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Lock, Send, ShieldCheck } from "lucide-react";
import { StatusPill } from "@/components/ui/Primitives";

interface TrackedEnquiry {
  referenceId: string;
  projectTitle: string;
  category: string;
  stage: string;
  createdAt: string;
  updatedAt: string;
  conversationStatus: string;
  messages: {
    id: string;
    senderType: string;
    senderName: string;
    body: string;
    createdAt: string;
  }[];
}

export default function EnquiryTrackerClient() {
  const searchParams = useSearchParams();
  const [referenceId, setReferenceId] = useState(searchParams.get("ref") || "");
  const [trackingToken, setTrackingToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tracked, setTracked] = useState<TrackedEnquiry | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [sending, setSending] = useState(false);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/enquiries?referenceId=${encodeURIComponent(referenceId.trim())}&token=${encodeURIComponent(trackingToken.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        setTracked(null);
        setError(data.error || "Unable to verify enquiry credentials.");
      } else {
        setTracked(data.enquiry);
      }
    } catch {
      setError("Network error while looking up enquiry.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyBody.trim() || !tracked) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/conversations/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referenceId: tracked.referenceId,
          trackingToken: trackingToken.trim(),
          body: replyBody.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send message.");
      } else {
        setTracked((prev) =>
          prev
            ? {
                ...prev,
                conversationStatus: "Awaiting RAVS",
                messages: [
                  ...prev.messages,
                  {
                    id: data.message.id,
                    senderType: "client",
                    senderName: data.message.senderName,
                    body: data.message.body,
                    createdAt: data.message.createdAt,
                  },
                ],
              }
            : null
        );
        setReplyBody("");
      }
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleLookup} className="ravs-panel rounded-xl p-6">
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#00E5FF]">
          <Lock className="h-4 w-4" />
          Dual-Factor Enquiry Verification
        </div>
        <p className="mt-2 text-xs text-[#BFC9D9]">
          An enquiry reference ID alone never grants access to private project
          details. Enter both your Reference ID and the private Access Token
          issued at submission.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ref-id" className="block font-mono text-xs text-[#BFC9D9]">
              Enquiry Reference ID *
            </label>
            <input
              id="ref-id"
              required
              value={referenceId}
              onChange={(e) => setReferenceId(e.target.value)}
              placeholder="RAVS-2026-0001"
              className="mt-1.5 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#00E5FF] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="access-token" className="block font-mono text-xs text-[#BFC9D9]">
              Secure Access Token *
            </label>
            <input
              id="access-token"
              required
              type="password"
              value={trackingToken}
              onChange={(e) => setTrackingToken(e.target.value)}
              placeholder="Paste your private tracking token"
              className="mt-1.5 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#00E5FF] focus:outline-none"
            />
          </div>
        </div>

        {error ? (
          <div className="mt-4 rounded border border-rose-400/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="mt-4 inline-flex items-center gap-2 rounded bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
        >
          <ShieldCheck className="h-4 w-4" />
          {loading ? "Verifying..." : "Verify & View Enquiry"}
        </button>
      </form>

      {tracked ? (
        <div className="ravs-panel rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#BFC9D9]/12 pb-4">
            <div>
              <div className="font-mono text-xs text-[#00E5FF]">
                {tracked.referenceId} · {tracked.category}
              </div>
              <h2 className="mt-1 font-display text-xl font-semibold text-white">
                {tracked.projectTitle}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <StatusPill label={`Stage: ${tracked.stage}`} tone="cyan" />
              <StatusPill label={tracked.conversationStatus} tone="blue" />
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {tracked.messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-lg border p-4 text-xs leading-relaxed ${
                  m.senderType === "executive"
                    ? "border-[#00E5FF]/35 bg-[#00E5FF]/10 text-white"
                    : "border-[#BFC9D9]/15 bg-[#05070D] text-[#E2E8F0]"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] text-[#00E5FF]">
                  <span>{m.senderName}</span>
                  <span className="text-[#BFC9D9]/70">
                    {new Date(m.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-wrap">{m.body}</p>
              </div>
            ))}
          </div>

          <form onSubmit={handleSendMessage} className="mt-5 flex gap-2">
            <input
              type="text"
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
              placeholder="Send a follow-up message to RAVS TECH..."
              className="flex-1 rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 rounded bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
