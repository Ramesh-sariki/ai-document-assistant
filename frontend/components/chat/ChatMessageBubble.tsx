"use client";

import { useState } from "react";
import { Bot, User, Copy, Check } from "lucide-react";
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
      {!isUser && (
        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-2xs">
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div
        className={`max-w-2xl rounded-2xl px-4 py-3 text-sm shadow-xs ${
          isUser
            ? "bg-indigo-600 text-white"
            : "border border-slate-200 bg-white text-slate-800"
        }`}
      >
        <div className="whitespace-pre-wrap leading-relaxed">
          {message.content}
          {!isUser && isStreaming && (
            <span
              aria-hidden="true"
              className="ml-0.5 inline-block animate-pulse font-bold text-indigo-600"
            >
              ▍
            </span>
          )}
        </div>

        {/* Verified Source Citations */}
        {!isUser && !isStreaming && message.sources && message.sources.length > 0 && (
          <SourceCitationList sources={message.sources} />
        )}

        {/* Assistant Footer Actions: Copy Button */}
        {!isUser && !isStreaming && message.content && (
          <div className="mt-2.5 flex items-center justify-end border-t border-slate-100 pt-2">
            <button
              type="button"
              onClick={handleCopy}
              title="Copy response"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-600">Copied</span>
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

      {isUser && (
        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-700 text-white shadow-2xs">
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}