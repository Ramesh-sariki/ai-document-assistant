"use client";

import { useState } from "react";
import { Sparkles, User, Copy, Check } from "lucide-react";
import { ChatMessage } from "@/types";
import SourceCitationList from "./SourceCitationList";

interface ChatMessageBubbleProps {
  message: ChatMessage;
  isStreaming?: boolean;
}

export default function ChatMessageBubble({
  message,
  isStreaming = false,
}: ChatMessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  const handleCopy = async () => {
    if (!message.content) return;
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission is unavailable
    }
  };

  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {/* Assistant Sparkles Gradient Avatar */}
      {!isUser && (
        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-indigo-600 to-teal-500 text-white shadow-xs ring-1 ring-inset ring-white/20">
          <Sparkles className="h-4 w-4" />
        </div>
      )}

      {/* Message Bubble */}
      <div
        className={`max-w-2xl rounded-2xl px-4 py-3 text-sm shadow-2xs ${
          isUser
            ? "bg-zinc-900 text-white ring-1 ring-inset ring-zinc-800"
            : "border border-zinc-200/80 bg-white text-zinc-800"
        }`}
      >
        <div className="whitespace-pre-wrap leading-relaxed">
          {message.content}
          {!isUser && isStreaming && (
            <span
              aria-hidden="true"
              className="ml-0.5 inline-block animate-pulse font-bold text-violet-600"
            >
              ▍
            </span>
          )}
        </div>

        {/* Grounded Source Citations */}
        {!isUser &&
          !isStreaming &&
          message.sources &&
          message.sources.length > 0 && (
            <SourceCitationList sources={message.sources} />
          )}

        {/* Assistant Footer Actions: Copy Button */}
        {!isUser && !isStreaming && message.content && (
          <div className="mt-2.5 flex items-center justify-end border-t border-zinc-100 pt-2">
            <button
              type="button"
              onClick={handleCopy}
              title="Copy response"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-teal-600" />
                  <span className="font-semibold text-teal-600">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* User Avatar */}
      {isUser && (
        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white shadow-2xs ring-1 ring-inset ring-violet-500/30">
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}