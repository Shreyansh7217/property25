"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  MessageSquare,
  Send,
  ShieldAlert,
  StickyNote,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface InboxConversationItem {
  conversationId: string;
  organizationId: string;
  status: string;
  automationMode: string;
  assignedAgentUserId: string | null;
  lastMessagePreview: string | null;
  unreadCount: number;
  version: number;
  contact: {
    contactId: string;
    displayName: string;
    e164Phone: string;
    isOptedOut: boolean;
    preferredLanguage: string;
  } | null;
  windowStatus: {
    isOpen: boolean;
    state: string;
    remainingMinutes: number;
  };
}

interface ThreadPayload {
  conversation: {
    conversationId: string;
    organizationId: string;
    status: string;
    automationMode: string;
    assignedAgentUserId: string | null;
    handoffReason: string | null;
    version: number;
    internalNotes: Array<{
      noteId: string;
      authorName: string;
      body: string;
      createdAt: string;
    }>;
  };
  contact: {
    displayName: string;
    e164Phone: string;
    isOptedOut: boolean;
    qualificationProfile?: {
      intent?: string | null;
      preferredCity?: string | null;
      budgetMaxInr?: number | null;
      bedrooms?: number | null;
    };
  } | null;
  windowStatus: { isOpen: boolean; state: string; remainingMinutes: number };
  messages: Array<{
    messageId: string;
    direction: "INBOUND" | "OUTBOUND";
    bodyText: string;
    deliveryStatus: string;
    attribution: string;
    isSimulated: boolean;
    createdAt: string;
  }>;
}

export function SharedWhatsappInboxClient({
  initialConversations,
}: {
  initialConversations: InboxConversationItem[];
}) {
  const [conversations, setConversations] =
    useState<InboxConversationItem[]>(initialConversations);
  const [search, setSearch] = useState("");
  const [thread, setThread] = useState<ThreadPayload | null>(null);
  const [replyText, setReplyText] = useState("");
  const [noteText, setNoteText] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = conversations.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.contact?.displayName || "").toLowerCase().includes(q) ||
      (c.contact?.e164Phone || "").toLowerCase().includes(q) ||
      (c.lastMessagePreview || "").toLowerCase().includes(q)
    );
  });

  async function selectConversation(conversationId: string) {
    setBusy("load");
    setErrorMsg(null);
    try {
      const r = await fetch(`/api/whatsapp/inbox/${conversationId}`, {
        cache: "no-store",
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || "Unable to load conversation.");
      setThread(j);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to load conversation.");
    } finally {
      setBusy(null);
    }
  }

  async function refreshAll(activeId?: string) {
    const rList = await fetch("/api/whatsapp/inbox", { cache: "no-store" });
    if (rList.ok) {
      const jl = await rList.json();
      setConversations(jl.conversations || []);
    }
    const tid = activeId ?? thread?.conversation.conversationId;
    if (tid) await selectConversation(tid);
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!thread || !replyText.trim()) return;
    setBusy("send");
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const r = await fetch(
        `/api/whatsapp/inbox/${thread.conversation.conversationId}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            messageType: "TEXT",
            bodyText: replyText.trim(),
            expectedVersion: thread.conversation.version,
          }),
        }
      );
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || "Unable to send reply.");
      setReplyText("");
      setStatusMsg(
        `Simulated reply recorded (${j.message.deliveryStatus}) — no live WhatsApp message dispatched.`
      );
      await refreshAll(thread.conversation.conversationId);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Reply failed.");
    } finally {
      setBusy(null);
    }
  }

  async function runAction(
    action: "TAKEOVER_HUMAN" | "PAUSE_AUTOMATION" | "RESUME_AUTOMATION" | "ADD_INTERNAL_NOTE",
    extra?: Record<string, unknown>
  ) {
    if (!thread) return;
    setBusy(action);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const r = await fetch(
        `/api/whatsapp/inbox/${thread.conversation.conversationId}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action,
            expectedVersion: thread.conversation.version,
            ...extra,
          }),
        }
      );
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || "Action failed.");
      setStatusMsg(`Updated conversation (${action}).`);
      if (action === "ADD_INTERNAL_NOTE") setNoteText("");
      await refreshAll(thread.conversation.conversationId);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div
      className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8"
      data-testid="shared-whatsapp-inbox"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge variant="secondary">Organization-Scoped Multi-Agent Shared Inbox</Badge>
          <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
            WhatsApp CRM Shared Inbox
          </h1>
        </div>
        <Badge variant="outline">LIVE DISPATCH LOCKED · SIMULATION MODE</Badge>
      </div>

      {statusMsg && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <p>{statusMsg}</p>
        </div>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p>{errorMsg}</p>
        </div>
      )}

      {/* 3-Panel Responsive Layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Panel: Conversation List */}
        <aside className="rounded-2xl border border-border bg-surface p-4 shadow-subtle lg:col-span-3">
          <label htmlFor="inbox-search" className="sr-only">
            Search conversations
          </label>
          <input
            id="inbox-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search contact or message..."
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs"
          />
          <div className="mt-3 space-y-2">
            {filtered.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                No conversations in your organization scope.
              </p>
            ) : (
              filtered.map((c) => (
                <button
                  key={c.conversationId}
                  type="button"
                  onClick={() => selectConversation(c.conversationId)}
                  className={`w-full rounded-xl border p-3 text-left text-xs transition ${
                    thread?.conversation.conversationId === c.conversationId
                      ? "border-slate-900 bg-slate-50"
                      : "border-border hover:bg-surface-muted/40"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-bold text-foreground">
                      {c.contact?.displayName || "Unknown Contact"}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {c.automationMode.replaceAll("_", " ")}
                    </Badge>
                  </div>
                  <p className="mt-1 truncate text-muted-foreground">
                    {c.lastMessagePreview || "No messages yet"}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {c.contact?.e164Phone} · {c.windowStatus.isOpen ? "24h Open" : "Window Closed"}
                  </p>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Center Panel: Timeline & Composer */}
        <section className="flex flex-col rounded-2xl border border-border bg-surface p-4 shadow-subtle lg:col-span-6">
          {!thread ? (
            <div className="flex flex-1 flex-col items-center justify-center py-16 text-center text-xs text-muted-foreground">
              <MessageSquare className="h-8 w-8 text-slate-300" />
              <p className="mt-2">Select a conversation to view timeline and reply.</p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                  <p className="font-display text-base font-bold text-foreground">
                    {thread.contact?.displayName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {thread.contact?.e164Phone} · Mode:{" "}
                    <strong>{thread.conversation.automationMode}</strong> · v
                    {thread.conversation.version}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => runAction("TAKEOVER_HUMAN")}
                    disabled={busy !== null}
                  >
                    <UserCheck className="mr-1 h-3.5 w-3.5" />
                    Human Takeover
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => runAction("RESUME_AUTOMATION")}
                    disabled={busy !== null}
                  >
                    <Bot className="mr-1 h-3.5 w-3.5" />
                    Resume Bot
                  </Button>
                </div>
              </div>

              <div className="my-4 space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {thread.messages.map((m) => (
                  <div
                    key={m.messageId}
                    className={`rounded-xl p-3 text-xs ${
                      m.direction === "INBOUND"
                        ? "mr-6 border border-border bg-slate-50 text-foreground"
                        : "ml-6 bg-slate-900 text-white"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{m.bodyText}</p>
                    <p
                      className={`mt-1.5 text-[10px] ${
                        m.direction === "INBOUND" ? "text-muted-foreground" : "text-slate-300"
                      }`}
                    >
                      {m.attribution} · {m.deliveryStatus}
                      {m.isSimulated ? " (Simulated)" : ""}
                    </p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendReply} className="mt-auto space-y-2 border-t border-border pt-3">
                <label htmlFor="inbox-reply" className="block text-xs font-semibold">
                  Reply Composer ({thread.windowStatus.state})
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    id="inbox-reply"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type simulated agent reply..."
                    className="min-w-[180px] flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs"
                  />
                  <Button type="submit" size="sm" disabled={busy !== null || !replyText.trim()}>
                    <Send className="mr-1 h-3.5 w-3.5" />
                    Send Reply
                  </Button>
                </div>
              </form>
            </>
          )}
        </section>

        {/* Right Panel: CRM Context & Internal Agent Notes */}
        <aside className="space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-subtle lg:col-span-3">
          <h2 className="font-display text-sm font-bold text-foreground">
            CRM Context &amp; Internal Notes
          </h2>
          {!thread ? (
            <p className="text-xs text-muted-foreground">
              Lead qualification, opt-out status, and internal team notes appear here.
            </p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border border-border/70 p-3 space-y-1">
                <p className="font-semibold text-foreground">Contact &amp; Consent</p>
                <p>Opted Out: {thread.contact?.isOptedOut ? "YES (Suppressed)" : "No"}</p>
                <p>Window: {thread.windowStatus.isOpen ? "Open (24h)" : "Closed"}</p>
                <p>Assigned: {thread.conversation.assignedAgentUserId || "Unassigned"}</p>
              </div>

              <div>
                <div className="flex items-center gap-1.5 font-semibold text-foreground">
                  <StickyNote className="h-3.5 w-3.5 text-amber-600" />
                  Internal Notes (Never Sent to Customer)
                </div>
                <div className="mt-2 space-y-2">
                  {thread.conversation.internalNotes.map((n) => (
                    <div
                      key={n.noteId}
                      className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-950"
                    >
                      <p>{n.body}</p>
                      <p className="mt-1 opacity-75">— {n.authorName}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex flex-col gap-2">
                  <textarea
                    id="internal-note-input"
                    rows={2}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add internal team note..."
                    className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      runAction("ADD_INTERNAL_NOTE", { noteBody: noteText.trim() })
                    }
                    disabled={busy !== null || !noteText.trim()}
                  >
                    Save Internal Note
                  </Button>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-border/70 bg-surface-muted/40 p-3 text-[11px] text-muted-foreground">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                <p>Strictly organization-isolated. No cross-agency access permitted.</p>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
