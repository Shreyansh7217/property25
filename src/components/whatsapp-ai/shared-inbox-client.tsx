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
import {
  BrokerStatusBadge,
  DashboardPageHeader,
} from "@/components/broker/broker-dashboard-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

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
    <div className="space-y-5" data-testid="shared-whatsapp-inbox">
      <DashboardPageHeader
        eyebrow="Organization-Scoped Multi-Agent Shared Inbox"
        title="WhatsApp CRM Shared Inbox"
        badges={
          <Badge
            variant="outline"
            className="border-warning/35 bg-warning/10 text-[11px] font-semibold text-foreground"
          >
            LIVE DISPATCH LOCKED · SIMULATION MODE
          </Badge>
        }
        description={
          <p>
            Review authorized WhatsApp threads, honor 24-hour customer messaging windows and opt-out
            rules, and collaborate with internal team notes.
          </p>
        }
      />

      {statusMsg && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-success/30 bg-success/10 p-3 text-xs font-medium text-success"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{statusMsg}</p>
        </div>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs font-medium text-destructive"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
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
            className="h-9 w-full rounded-xl border border-border bg-warm/45 px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-surface focus:outline-none"
          />
          <div className="mt-3 space-y-2">
            {filtered.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No conversations in your organization scope.
              </p>
            ) : (
              filtered.map((c) => {
                const isSelected = thread?.conversation.conversationId === c.conversationId;
                return (
                  <button
                    key={c.conversationId}
                    type="button"
                    onClick={() => selectConversation(c.conversationId)}
                    className={cn(
                      "w-full rounded-xl border p-3 text-left text-xs transition-colors",
                      isSelected
                        ? "border-primary/45 bg-primary-subtle/50"
                        : "border-border bg-surface hover:bg-warm/50"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-bold text-foreground">
                        {c.contact?.displayName || "Unknown Contact"}
                      </span>
                      <Badge variant="outline" className="bg-surface text-[10px]">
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
                );
              })
            )}
          </div>
        </aside>

        {/* Center Panel: Timeline & Composer */}
        <section className="flex flex-col rounded-2xl border border-border bg-surface p-4 shadow-subtle lg:col-span-6">
          {!thread ? (
            <div className="flex flex-1 flex-col items-center justify-center py-16 text-center text-xs text-muted-foreground">
              <MessageSquare className="h-8 w-8 text-slate-blue-700/40" aria-hidden="true" />
              <p className="mt-2">Select a conversation to view timeline and reply.</p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-display text-base font-bold text-foreground">
                      {thread.contact?.displayName}
                    </p>
                    <BrokerStatusBadge status={thread.conversation.status} />
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {thread.contact?.e164Phone} · Mode:{" "}
                    <strong className="text-foreground">{thread.conversation.automationMode}</strong> · v
                    {thread.conversation.version}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="compact"
                    variant="outline"
                    onClick={() => runAction("TAKEOVER_HUMAN")}
                    disabled={busy !== null}
                  >
                    <UserCheck className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                    Human Takeover
                  </Button>
                  <Button
                    type="button"
                    size="compact"
                    variant="outline"
                    onClick={() => runAction("RESUME_AUTOMATION")}
                    disabled={busy !== null}
                  >
                    <Bot className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                    Resume Bot
                  </Button>
                </div>
              </div>

              <div className="my-4 max-h-[380px] space-y-2.5 overflow-y-auto pr-1">
                {thread.messages.map((m) => (
                  <div
                    key={m.messageId}
                    className={cn(
                      "rounded-xl p-3 text-xs",
                      m.direction === "INBOUND"
                        ? "mr-6 border border-border bg-warm/50 text-foreground"
                        : "ml-6 bg-primary text-primary-foreground"
                    )}
                  >
                    <p className="whitespace-pre-wrap break-words">{m.bodyText}</p>
                    <p
                      className={cn(
                        "mt-1.5 text-[10px]",
                        m.direction === "INBOUND"
                          ? "text-muted-foreground"
                          : "text-primary-foreground/80"
                      )}
                    >
                      {m.attribution} · {m.deliveryStatus}
                      {m.isSimulated ? " (Simulated)" : ""}
                    </p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendReply} className="mt-auto space-y-2 border-t border-border pt-3">
                <label htmlFor="inbox-reply" className="block text-xs font-semibold text-foreground">
                  Reply Composer ({thread.windowStatus.state})
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    id="inbox-reply"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type simulated agent reply..."
                    className="h-9 min-w-[180px] flex-1 rounded-xl border border-border bg-warm/40 px-3 text-xs text-foreground focus:border-primary focus:bg-surface focus:outline-none"
                  />
                  <Button type="submit" size="compact" disabled={busy !== null || !replyText.trim()}>
                    <Send className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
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
              <div className="space-y-1 rounded-xl border border-border bg-warm/40 p-3">
                <p className="font-semibold text-foreground">Contact &amp; Consent</p>
                <p>Opted Out: {thread.contact?.isOptedOut ? "YES (Suppressed)" : "No"}</p>
                <p>Window: {thread.windowStatus.isOpen ? "Open (24h)" : "Closed"}</p>
                <p>Assigned: {thread.conversation.assignedAgentUserId || "Unassigned"}</p>
              </div>

              <div>
                <div className="flex items-center gap-1.5 font-semibold text-foreground">
                  <StickyNote className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
                  Internal Notes (Never Sent to Customer)
                </div>
                <div className="mt-2 space-y-2">
                  {thread.conversation.internalNotes.map((n) => (
                    <div
                      key={n.noteId}
                      className="rounded-lg border border-warning/30 bg-warning/10 p-2.5 text-[11px] text-foreground"
                    >
                      <p>{n.body}</p>
                      <p className="mt-1 text-muted-foreground">— {n.authorName}</p>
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
                    className="w-full rounded-xl border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground focus:border-primary focus:outline-none"
                  />
                  <Button
                    type="button"
                    size="compact"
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

              <div className="flex items-start gap-2 rounded-xl border border-border bg-warm/45 p-3 text-[11px] text-muted-foreground">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <p>Strictly organization-isolated. No cross-agency access permitted.</p>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
