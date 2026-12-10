"use client";

import { useState } from "react";
import Link from "next/link";
import { FileText, ChevronDown, ChevronUp, BookOpen, ExternalLink } from "lucide-react";
import { SourceCitation } from "@/types";

interface SourceCitationListProps {
  sources: SourceCitation[];
}

export default function SourceCitationList({ sources }: SourceCitationListProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  if (!sources || sources.length === 0) return null;

  const activeSource = selectedIndex !== null ? sources[selectedIndex] : null;

  return (
    <div className="mt-3 border-t border-slate-200/80 pt-3">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
        <span>Sources ({sources.length})</span>
      </div>

      {/* Clickable Citation Chips */}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {sources.map((src, idx) => {
          const isSelected = selectedIndex === idx;
          return (
            <button
              key={`${src.document_id}-${src.page_number}-${idx}`}
              type="button"
              onClick={() => setSelectedIndex(isSelected ? null : idx)}
              aria-expanded={isSelected}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                isSelected
                  ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                  : "border-indigo-200 bg-indigo-50/70 text-indigo-800 hover:border-indigo-300 hover:bg-indigo-100/80"
              }`}
            >
              <FileText
                className={`h-3 w-3 shrink-0 ${
                  isSelected ? "text-indigo-200" : "text-indigo-600"
                }`}
              />
              <span className="max-w-[180px] truncate">{src.filename}</span>
              <span
                className={`rounded px-1.5 py-0.2 text-[10px] font-semibold ${
                  isSelected
                    ? "bg-indigo-500 text-white"
                    : "bg-white text-indigo-700"
                }`}
              >
                p. {src.page_number}
              </span>
              {isSelected ? (
                <ChevronUp className="h-3 w-3 shrink-0 opacity-85" />
              ) : (
                <ChevronDown className="h-3 w-3 shrink-0 opacity-70" />
              )}
            </button>
          );
        })}
      </div>

      {/* Inline Passage Preview Card */}
      {activeSource && (
        <div className="mt-2.5 rounded-xl border border-indigo-200/80 bg-slate-50 p-3 text-xs shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2">
            <div className="flex items-center gap-2 font-semibold text-slate-800">
              <FileText className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
              <span>{activeSource.filename}</span>
              <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
                Page {activeSource.page_number}
              </span>
            </div>

            <Link
              href={`/documents/${activeSource.document_id}`}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              <span>View doc</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>

          <blockquote className="mt-2 border-l-2 border-indigo-400 pl-2.5 italic leading-relaxed text-slate-600">
            &ldquo;{activeSource.excerpt}&rdquo;
          </blockquote>
        </div>
      )}
    </div>
  );
}