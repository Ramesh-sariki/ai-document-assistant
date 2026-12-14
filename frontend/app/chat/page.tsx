"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Send,
  Plus,
  MessageSquare,
  Trash2,
  Square,
  Sparkles,
  FileSearch,
  BookOpenCheck,
  CalendarDays,
  ShieldQuestion,
  LucideIcon,
} from "lucide-react";
import { DocumentItem, Conversation } from "@/types";
import {
  getDocuments,
  getConversations,
  deleteConversation,
  streamMockQuestion,
} from "@/services/api";
import ChatMessageBubble from "@/components/chat/ChatMessageBubble";

interface StarterPromptItem {
  text: string;
  tag: string;
  icon: LucideIcon;
  accent: string;
}

const STARTER_PROMPTS: StarterPromptItem[] = [
  {
    text: "What is the annual leave entitlement?",
    tag: "Policy Lookup",
    icon: CalendarDays,
    accent: "bg-violet-50 text-violet-600 ring-violet-500/20",
  },
  {
    text: "Summarize the work-from-home policy",
    tag: "Key Summary",
    icon: BookOpenCheck,
    accent: "bg-teal-50 text-teal-600 ring-teal-500/20",
  },
  {
    text: "On which page is maternity leave explained?",
    tag: "Page Citation",
    icon: FileSearch,
    accent: "bg-sky-50 text-sky-600 ring-sky-500/20",
  },
  {
    text: "What is the parking policy?",
    tag: "Fallback Guard",
    icon: ShieldQuestion,
    accent: "bg-amber-50 text-amber-600 ring-amber-500/20",
  },
];

function ChatWorkspace() {
  const searchParams = useSearchParams();
  const initialDocId = searchParams.get("docId");

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string>(
    initialDocId || "all"
  );
  const [question, setQuestion] = useState("");
  const [streamingMessageId, setStreamingMessageId] = useState<number | null>(
    null
  );

  const abortControllerRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const isStreaming = streamingMessageId !== null;

  useEffect(() => {
    async function initChat() {
      const [docs, convs] = await Promise.all([
        getDocuments(),
        getConversations(),
      ]);
      setDocuments(docs.filter((d) => d.status === "completed"));
      setConversations(convs);
      if (convs.length > 0 && !initialDocId) {
        setActiveConv(convs[0]);
      }
    }
    initChat();
  }, [initialDocId]);

  // Smooth auto-scroll whenever messages update or new tokens stream in
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConv?.messages]);

  // Auto-resize textarea height based on content
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [question]);

  const submitQuestion = async (rawPrompt: string) => {
    const trimmed = rawPrompt.trim();
    if (!trimmed || isStreaming) return;

    setQuestion("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const docFilter = selectedDocId === "all" ? null : Number(selectedDocId);

    try {
      for await (const event of streamMockQuestion({
        question: trimmed,
        documentId: docFilter,
        conversationId: activeConv?.id ?? null,
        signal: controller.signal,
      })) {
        if (event.type === "session") {
          setStreamingMessageId(event.assistantMessageId);
          setActiveConv(event.conversation);
          setConversations((prev) => {
            const exists = prev.some((c) => c.id === event.conversation.id);
            return exists
              ? prev.map((c) =>
                  c.id === event.conversation.id ? event.conversation : c
                )
              : [event.conversation, ...prev];
          });
        } else if (event.type === "token") {
          setActiveConv((prev) => {
            if (!prev) return prev;
            const updated: Conversation = {
              ...prev,
              messages: prev.messages.map((m) =>
                m.id === streamingMessageId ||
                m.id === prev.messages[prev.messages.length - 1]?.id
                  ? { ...m, content: event.fullText }
                  : m
              ),
            };
            return updated;
          });
        } else if (event.type === "done") {
          setActiveConv(event.conversation);
          setConversations((prev) =>
            prev.map((c) =>
              c.id === event.conversation.id ? event.conversation : c
            )
          );
          setStreamingMessageId(null);
        }
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        console.error("Chat streaming error:", err);
      }
      setStreamingMessageId(null);
    } finally {
      abortControllerRef.current = null;
      setStreamingMessageId(null);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuestion(question);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitQuestion(question);
    }
  };

  const handleStopStreaming = () => {
    abortControllerRef.current?.abort();
  };

  const handleNewChat = () => {
    if (isStreaming) handleStopStreaming();
    setActiveConv(null);
    textareaRef.current?.focus();
  };

  const handleDeleteConversation = async (
    e: React.MouseEvent,
    convId: number
  ) => {
    e.stopPropagation();
    if (activeConv?.id === convId && isStreaming) {
      handleStopStreaming();
    }
    await deleteConversation(convId);
    setConversations((prev) => prev.filter((c) => c.id !== convId));
    if (activeConv?.id === convId) {
      setActiveConv(null);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-4 sm:p-6">
      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-4 lg:flex-row">
        {/* Left Conversation History Drawer */}
        <div className="flex max-h-48 shrink-0 flex-col rounded-2xl border border-zinc-200/80 bg-white p-3 shadow-2xs lg:max-h-none lg:w-64">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-3 py-2.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-violet-700"
          >
            <Plus className="h-4 w-4" /> New Chat
          </button>

          <p className="mb-2 mt-4 shrink-0 px-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Recent Chats ({conversations.length})
          </p>

          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
            {conversations.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-zinc-400">
                No conversations yet.
              </p>
            ) : (
              conversations.map((conv) => {
                const isActive = activeConv?.id === conv.id;
                return (
                  <div
                    key={conv.id}
                    onClick={() => {
                      if (!isStreaming) setActiveConv(conv);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !isStreaming) setActiveConv(conv);
                    }}
                    className={`group flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-all ${
                      isActive
                        ? "bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-500/20"
                        : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <MessageSquare
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isActive ? "text-violet-600" : "text-zinc-400"
                        }`}
                      />
                      <span className="truncate">{conv.title}</span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleDeleteConversation(e, conv.id)}
                      title="Delete conversation"
                      aria-label={`Delete ${conv.title}`}
                      className="shrink-0 rounded-lg p-1 text-zinc-400 opacity-70 transition-opacity hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100 sm:opacity-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-2xs">
          {/* Top Document Scope Filter Bar */}
          <div className="flex shrink-0 flex-col justify-between gap-2 border-b border-zinc-200/80 bg-zinc-50/70 px-4 py-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 truncate">
              <span className="h-2 w-2 shrink-0 rounded-full bg-violet-500" />
              <span className="truncate text-sm font-semibold text-zinc-900">
                {activeConv ? activeConv.title : "New Document Q&A"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="doc-select"
                className="text-xs font-medium text-zinc-500"
              >
                Scope:
              </label>
              <select
                id="doc-select"
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                disabled={isStreaming}
                className="rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 disabled:opacity-60"
              >
                <option value="all">
                  All Completed Documents ({documents.length})
                </option>
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.filename}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dedicated Scrollable Messages Feed */}
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-zinc-50/50 p-4 sm:p-6">
            {!activeConv || activeConv.messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-indigo-600 to-teal-500 text-white shadow-md shadow-violet-950/20 ring-1 ring-inset ring-white/20">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold tracking-tight text-zinc-900">
                  Ask anything about your uploaded PDFs
                </h3>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-zinc-500">
                  Answers are grounded in your local ChromaDB vector index with
                  clickable page citations. Pick a starter prompt below or type
                  your own question:
                </p>

                {/* Suggested Starter Prompts with Semantic Icons */}
                <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((item) => {
                    const PromptIcon = item.icon;
                    return (
                      <button
                        key={item.text}
                        type="button"
                        onClick={() => submitQuestion(item.text)}
                        className="group flex items-start gap-3 rounded-2xl border border-zinc-200/80 bg-white p-3.5 text-left shadow-2xs transition-all hover:border-violet-300 hover:bg-violet-50/40"
                      >
                        <span
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset transition-transform group-hover:scale-105 ${item.accent}`}
                        >
                          <PromptIcon className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                            {item.tag}
                          </span>
                          <span className="mt-0.5 block text-xs font-semibold text-zinc-800 group-hover:text-violet-700">
                            {item.text}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              activeConv.messages.map((msg) => (
                <ChatMessageBubble
                  key={msg.id}
                  message={msg}
                  isStreaming={msg.id === streamingMessageId}
                />
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Auto-Resizing Command Input Bar */}
          <form
            onSubmit={handleFormSubmit}
            className="shrink-0 border-t border-zinc-200/80 bg-white p-3 sm:p-4"
          >
            <div className="flex items-end gap-2 rounded-2xl border border-zinc-300/90 bg-zinc-50/60 p-2 transition-all focus-within:border-violet-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-violet-500/20">
              <textarea
                ref={textareaRef}
                rows={1}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question about your documents... (Shift + Enter for new line)"
                disabled={isStreaming}
                className="max-h-40 min-h-[24px] flex-1 resize-none bg-transparent px-2 py-1 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none disabled:opacity-60"
              />

              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStopStreaming}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-rose-700"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!question.trim()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:bg-violet-300"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send</span>
                </button>
              )}
            </div>
            <p className="mt-1.5 px-1 text-[11px] text-zinc-400">
              Press <kbd className="font-sans font-medium text-zinc-500">Enter</kbd> to send •{" "}
              <kbd className="font-sans font-medium text-zinc-500">Shift + Enter</kbd> for a new
              line
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={<div className="p-8 text-sm text-zinc-500">Loading chat...</div>}
    >
      <ChatWorkspace />
    </Suspense>
  );
}