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
  FileText,
} from "lucide-react";
import { DocumentItem, Conversation } from "@/types";
import {
  getDocuments,
  getConversations,
  deleteConversation,
  streamMockQuestion,
} from "@/services/api";
import ChatMessageBubble from "@/components/chat/ChatMessageBubble";

const STARTER_PROMPTS = [
  "What is the annual leave entitlement?",
  "Summarize the work-from-home policy",
  "On which page is maternity leave explained?",
  "What is the parking policy?",
];

function ChatWorkspace() {
  const searchParams = useSearchParams();
  const initialDocId = searchParams.get("docId");

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string>(initialDocId || "all");
  const [question, setQuestion] = useState("");
  const [streamingMessageId, setStreamingMessageId] = useState<number | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const isStreaming = streamingMessageId !== null;

  useEffect(() => {
    async function initChat() {
      const [docs, convs] = await Promise.all([getDocuments(), getConversations()]);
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
              ? prev.map((c) => (c.id === event.conversation.id ? event.conversation : c))
              : [event.conversation, ...prev];
          });
        } else if (event.type === "token") {
          setActiveConv((prev) => {
            if (!prev) return prev;
            const updated: Conversation = {
              ...prev,
              messages: prev.messages.map((m) =>
                m.id === streamingMessageId || m.id === prev.messages[prev.messages.length - 1]?.id
                  ? { ...m, content: event.fullText }
                  : m
              ),
            };
            return updated;
          });
        } else if (event.type === "done") {
          setActiveConv(event.conversation);
          setConversations((prev) =>
            prev.map((c) => (c.id === event.conversation.id ? event.conversation : c))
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

  const handleDeleteConversation = async (e: React.MouseEvent, convId: number) => {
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
        <div className="flex max-h-48 shrink-0 flex-col rounded-xl border border-slate-200 bg-white p-3 shadow-2xs lg:max-h-none lg:w-64">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> New Chat
          </button>

          <p className="mb-2 mt-4 shrink-0 px-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Recent Chats ({conversations.length})
          </p>

          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
            {conversations.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-slate-400">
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
                    className={`group flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                      isActive
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{conv.title}</span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleDeleteConversation(e, conv.id)}
                      title="Delete conversation"
                      aria-label={`Delete ${conv.title}`}
                      className="shrink-0 rounded p-1 text-slate-400 opacity-70 transition-opacity hover:bg-rose-100 hover:text-rose-600 group-hover:opacity-100 sm:opacity-0"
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
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {/* Top Document Scope Filter Bar */}
          <div className="flex shrink-0 flex-col justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 truncate">
              <span className="truncate text-sm font-semibold text-slate-800">
                {activeConv ? activeConv.title : "New Document Q&A"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="doc-select" className="text-xs font-medium text-slate-500">
                Scope:
              </label>
              <select
                id="doc-select"
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                disabled={isStreaming}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60"
              >
                <option value="all">All Completed Documents ({documents.length})</option>
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.filename}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dedicated Scrollable Messages Feed */}
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-slate-50/50 p-4 sm:p-6">
            {!activeConv || activeConv.messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  Ask anything about your uploaded PDFs
                </h3>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
                  Answers are grounded in your local ChromaDB vector index with clickable page
                  citations. Pick a starter prompt below or type your own question:
                </p>

                {/* Suggested Starter Prompts */}
                <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => submitQuestion(prompt)}
                      className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-3 text-left text-xs font-medium text-slate-700 shadow-2xs transition-all hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700"
                    >
                      <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" />
                      <span>{prompt}</span>
                    </button>
                  ))}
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
            className="shrink-0 border-t border-slate-200 bg-white p-3 sm:p-4"
          >
            <div className="flex items-end gap-2 rounded-xl border border-slate-300 bg-slate-50/50 p-2 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/20">
              <textarea
                ref={textareaRef}
                rows={1}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question about your documents... (Shift + Enter for new line)"
                disabled={isStreaming}
                className="max-h-40 min-h-[24px] flex-1 resize-none bg-transparent px-2 py-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
              />

              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStopStreaming}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!question.trim()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send</span>
                </button>
              )}
            </div>
            <p className="mt-1.5 px-1 text-[11px] text-slate-400">
              Press <kbd className="font-sans font-medium text-slate-500">Enter</kbd> to send •{" "}
              <kbd className="font-sans font-medium text-slate-500">Shift + Enter</kbd> for a new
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
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading chat...</div>}>
      <ChatWorkspace />
    </Suspense>
  );
}