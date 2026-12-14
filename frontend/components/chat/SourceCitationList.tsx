"use client";

import { useState } from "react";
import Link from "next/link";
import {
  FileText,
  ChevronDown,
  ChevronUp,
  BookOpenCheck,
  Quote,
  ExternalLink,
} from "lucide-react";
import { SourceCitation } from "@/types";

interface SourceCitationListProps {
  sources: SourceCitation[];
}

export default function SourceCitationList({ sources }: SourceCitationListProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  if (!sources || sources.length === 0) return null;

  const activeSource = selectedIndex !== null ? sources[selectedIndex] : null;

  return (
    <div className="mt-3.5 border-t border-zinc-200/80 pt-3">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
        <BookOpenCheck className="h-3.5 w-3.5 text-sky-600" />
        <span>Grounded Sources ({sources.length})</span>
      </div>

      {/* Sky-Tinted Clickable Citation Chips */}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {sources.map((src, idx) => {
          const isSelected = selectedIndex === idx;
          return (
            <button
              key={`${src.document_id}-${src.page_number}-${idx}`}
              type="button"
              onClick={() => setSelectedIndex(isSelected ? null : idx)}
              aria-expanded={isSelected}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-all ${
                isSelected
                  ? "bg-sky-600 text-white shadow-2xs ring-1 ring-inset ring-sky-600"
                  : "bg-sky-50/90 text-sky-800 ring-1 ring-inset ring-sky-500/25 hover:bg-sky-100/90 hover:text-sky-950"
              }`}
            >
              <FileText
                className={`h-3 w-3 shrink-0 ${
                  isSelected ? "text-sky-100" : "text-rose-500"
                }`}
              />
              <span className="max-w-[180px] truncate">{src.filename}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                  isSelected
                    ? "bg-sky-500 text-white"
                    : "bg-white text-sky-700 ring-1 ring-inset ring-sky-200/80"
                }`}
              >
                p. {src.page_number}
              </span>
              {isSelected ? (
                <ChevronUp className="h-3 w-3 shrink-0 opacity-90" />
              ) : (
                <ChevronDown className="h-3 w-3 shrink-0 opacity-75" />
              )}
            </button>
          );
        })}
      </div>

      {/* Inline Passage Preview Card */}
      {activeSource && (
        <div className="mt-2.5 rounded-xl border border-sky-200/80 bg-sky-50/40 p-3 text-xs shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-200/60 pb-2">
            <div className="flex items-center gap-2 font-semibold text-zinc-800">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-500/20">
                <FileText className="h-3 w-3" />
              </span>
              <span>{activeSource.filename}</span>
              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-800 ring-1 ring-inset ring-sky-500/20">
                Page {activeSource.page_number}
              </span>
            </div>

            <Link
              href={`/documents/${activeSource.document_id}`}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 transition-colors hover:text-sky-900 hover:underline"
            >
              <span>Inspect PDF</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>

          <blockquote className="mt-2 flex items-start gap-2 border-l-2 border-sky-400 pl-2.5 italic leading-relaxed text-zinc-600">
            <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-500" />
            <span>{activeSource.excerpt}</span>
          </blockquote>
        </div>
      )}
    </div>
  );
}