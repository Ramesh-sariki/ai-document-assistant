"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Send, Plus, MessageSquare, Loader2 } from "lucide-react";
import { DocumentItem, Conversation } from "@/types";
import { getDocuments, getConversations, askMockQuestion } from "@/services/api";
import ChatMessageBubble from "@/components/chat/ChatMessageBubble";

function ChatWorkspace() {
  const searchParams = useSearchParams();
  const initialDocId = searchParams.get("docId");

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string>(initialDocId || "all");
  const [question, setQuestion] = useState("");
  const [isSending, setIsSending] = useState(false);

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

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || isSending) return;

    const currentQuestion = question.trim();
    setQuestion("");
    setIsSending(true);

    try {
      const docFilter = selectedDocId === "all" ? null : Number(selectedDocId);
      const { conversation } = await askMockQuestion(
        currentQuestion,
        docFilter,
        activeConv?.id ?? null
      );
      setActiveConv(conversation);
      setConversations((prev) => {
        const exists = prev.some((c) => c.id === conversation.id);
        return exists
          ? prev.map((c) => (c.id === conversation.id ? conversation : c))
          : [conversation, ...prev];
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto h-[calc(100vh-6rem)] flex flex-col lg:flex-row gap-4">
      {/* Conversation History Panel */}
      <div className="lg:w-64 bg-white rounded-xl border border-slate-200 p-3 flex flex-col shrink-0">
        <button
          onClick={() => setActiveConv(null)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" /> New Chat
        </button>

        <p className="mt-4 mb-2 px-2 text-xs font-semibold text-slate-400 uppercase">
          Recent Chats
        </p>
        <div className="flex-1 overflow-y-auto space-y-1">
          {conversations.map((conv) => (
            <button
              key={conv.id}
              onClick={() => setActiveConv(conv)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2 truncate ${
                activeConv?.id === conv.id
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{conv.title}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 bg-white rounded-xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Top Document Filter Bar */}
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-sm font-semibold text-slate-800">
            {activeConv ? activeConv.title : "New Document Q&A"}
          </span>
          <div className="flex items-center gap-2">
            <label htmlFor="doc-select" className="text-xs text-slate-500">
              Scope:
            </label>
            <select
              id="doc-select"
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Completed Documents</option>
              {documents.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.filename}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
          {!activeConv || activeConv.messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6">
              <MessageSquare className="w-10 h-10 text-indigo-300 mb-3" />
              <h3 className="text-sm font-semibold text-slate-800">
                Ask anything about your uploaded PDFs
              </h3>
              <p className="text-xs text-slate-500 max-w-md mt-1">
                Try asking: &ldquo;What is the company&apos;s leave policy?&rdquo; or &ldquo;On
                which page is maternity leave explained?&rdquo;
              </p>
            </div>
          ) : (
            activeConv.messages.map((msg) => <ChatMessageBubble key={msg.id} message={msg} />)
          )}

          {isSending && (
            <div className="flex items-center gap-2 text-xs text-slate-500 pl-11">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
              <span>Searching document chunks and generating answer...</span>
            </div>
          )}
        </div>

        {/* Question Input Form */}
        <form onSubmit={handleSend} className="p-3 border-t border-slate-200 bg-white flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question about your documents..."
            disabled={isSending}
            className="flex-1 text-sm border border-slate-300 rounded-lg px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={!question.trim() || isSending}
            className="px-4 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:bg-indigo-300 inline-flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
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