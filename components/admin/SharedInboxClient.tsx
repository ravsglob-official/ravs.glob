"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, Send, StickyNote, UserCheck } from "lucide-react";
import type {
  AuthenticatedExecutive,
  ConversationRecord,
  EnquiryRecord,
  InternalNoteRecord,
  MessageRecord,
} from "@/types";
import AdminShell from "@/components/admin/AdminShell";
import { StatusPill } from "@/components/ui/Primitives";

interface EnrichedEnquiry extends EnquiryRecord {
  conversation: ConversationRecord | null;
  unreadCount: number;
}

export default function SharedInboxClient({
  executive,
}: {
  executive: AuthenticatedExecutive;
}) {
  const [enquiries, setEnquiries] = useState<EnrichedEnquiry[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState<{
    enquiry: EnquiryRecord;
    conversation: ConversationRecord | null;
    messages: MessageRecord[];
    internalNotes: InternalNoteRecord[];
  } | null>(null);
  const [replyText, setReplyText] = useState("");
  const [noteText, setNoteText] = useState("");
  const [sending, setSending] = useState(false);

  const loadList = useCallback(async () => {
    const res = await fetch(`/api/admin/enquiries?q=${encodeURIComponent(search)}`);
    if (res.ok) {
      const data = await res.json();
      setEnquiries(data.enquiries);
      if (!selectedId && data.enquiries.length > 0) {
        setSelectedId(data.enquiries[0].id);
      }
    }
  }, [search, selectedId]);

  const loadDetail = useCallback(async (id: string) => {
    const res = await fetch(`/api/admin/enquiries/${id}`);
    if (res.ok) {
      setDetail(await res.json());
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !replyText.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`/api/admin/enquiries/${selectedId}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: replyText.trim() }),
      });
      if (res.ok) {
        setReplyText("");
        await loadDetail(selectedId);
        await loadList();
      }
    } finally {
      setSending(false);
    }
  };

  const addInternalNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !noteText.trim()) return;
    const res = await fetch(`/api/admin/enquiries/${selectedId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ internalNote: noteText.trim() }),
    });
    if (res.ok) {
      setNoteText("");
      await loadDetail(selectedId);
    }
  };

  const assignToSelf = async () => {
    if (!selectedId) return;
    await fetch(`/api/admin/enquiries/${selectedId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        assignedExecutiveId: executive.id,
        assignedExecutiveName: `${executive.name} (${executive.role})`,
      }),
    });
    await loadDetail(selectedId);
    await loadList();
  };

  return (
    <AdminShell
      executive={executive}
      title="Shared Client Inbox"
      subtitle="Synchronized workspace for CEO and CTO — displays responder identity and prevents duplicate replies."
    >
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Conversation List */}
        <div className="ravs-panel flex flex-col rounded-xl p-4 lg:col-span-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#BFC9D9]/60" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search inbox..."
              className="w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] py-2 pl-9 pr-3 text-xs text-white focus:border-[#00E5FF] focus:outline-none"
            />
          </div>

          <div className="mt-3 max-h-[65vh] space-y-2 overflow-y-auto">
            {enquiries.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#BFC9D9]">
                No client conversations yet.
              </div>
            ) : (
              enquiries.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full rounded-lg border p-3 text-left transition ${
                    selectedId === item.id
                      ? "border-[#00E5FF] bg-[#00E5FF]/10"
                      : "border-[#BFC9D9]/12 bg-[#05070D] hover:border-[#00E5FF]/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-[#00E5FF]">
                      {item.referenceId}
                    </span>
                    {item.unreadCount > 0 ? (
                      <span className="rounded-full bg-[#2563EB] px-2 py-0.5 font-mono text-[10px] text-white">
                        {item.unreadCount} new
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1 text-xs font-semibold text-white">
                    {item.projectTitle}
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#BFC9D9]">
                    <span>{item.clientName}</span>
                    <span>{item.stage}</span>
                  </div>
                  {item.conversation?.lastRespondedBy ? (
                    <div className="mt-1 font-mono text-[10px] text-emerald-300">
                      Last reply: {item.conversation.lastRespondedBy}
                    </div>
                  ) : null}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Thread & Internal Notes */}
        <div className="ravs-panel rounded-xl p-5 lg:col-span-8">
          {detail ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#BFC9D9]/12 pb-4">
                <div>
                  <div className="font-mono text-xs text-[#00E5FF]">
                    {detail.enquiry.referenceId} · {detail.enquiry.category}
                  </div>
                  <h2 className="mt-1 font-display text-xl font-semibold text-white">
                    {detail.enquiry.projectTitle}
                  </h2>
                  <div className="mt-1 text-xs text-[#BFC9D9]">
                    {detail.enquiry.clientName} · {detail.enquiry.clientEmail} ·{" "}
                    {detail.enquiry.clientPhone}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill label={detail.enquiry.stage} tone="cyan" />
                  <button
                    type="button"
                    onClick={assignToSelf}
                    className="inline-flex items-center gap-1 rounded border border-[#BFC9D9]/25 px-3 py-1 font-mono text-[11px] text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    {detail.enquiry.assignedExecutiveName || "Assign to Me"}
                  </button>
                </div>
              </div>

              {detail.conversation?.lastRespondedBy ? (
                <div className="rounded border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                  Duplicate-Reply Guard: Most recent executive response sent by{" "}
                  <strong>{detail.conversation.lastRespondedBy}</strong>.
                </div>
              ) : null}

              {/* Message Thread */}
              <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-lg border border-[#BFC9D9]/12 bg-[#05070D] p-4">
                {detail.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-lg border p-3 text-xs ${
                      m.senderType === "executive"
                        ? "ml-6 border-[#00E5FF]/35 bg-[#00E5FF]/10 text-white"
                        : "mr-6 border-[#BFC9D9]/15 bg-[#0B1220] text-[#E2E8F0]"
                    }`}
                  >
                    <div className="flex justify-between font-mono text-[10px] text-[#00E5FF]">
                      <span>
                        {m.senderName} {m.senderRole ? `(${m.senderRole})` : "(Client)"}
                      </span>
                      <span className="text-[#BFC9D9]/70">
                        {new Date(m.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap leading-relaxed">{m.body}</p>
                  </div>
                ))}
              </div>

              {/* Reply Composer */}
              <form onSubmit={sendReply} className="flex gap-2">
                <input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Reply as ${executive.name} (${executive.role})...`}
                  className="flex-1 rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3.5 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-2 rounded bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  <Send className="h-4 w-4" /> Send Reply
                </button>
              </form>

              {/* Internal Executive Notes */}
              <div className="border-t border-[#BFC9D9]/12 pt-4">
                <div className="inline-flex items-center gap-1.5 font-mono text-xs text-amber-300">
                  <StickyNote className="h-3.5 w-3.5" />
                  Private Internal Notes (Not Visible to Client)
                </div>
                <form onSubmit={addInternalNote} className="mt-2 flex gap-2">
                  <input
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add internal technical or commercial note for CEO/CTO..."
                    className="flex-1 rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded border border-amber-400/40 bg-amber-500/15 px-3 py-2 font-mono text-xs text-amber-200 hover:bg-amber-500/25"
                  >
                    Save Note
                  </button>
                </form>
                <div className="mt-3 space-y-2">
                  {detail.internalNotes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded border border-amber-400/20 bg-amber-500/5 p-2.5 text-xs text-[#E2E8F0]"
                    >
                      <div className="font-mono text-[10px] text-amber-300">
                        {n.authorName} ({n.authorRole}) · {new Date(n.createdAt).toLocaleString()}
                      </div>
                      <p className="mt-1">{n.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-72 items-center justify-center text-xs text-[#BFC9D9]">
              Select a client conversation on the left to inspect requirements and reply.
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
