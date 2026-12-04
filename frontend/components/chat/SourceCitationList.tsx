import { FileText } from "lucide-react";
import { SourceCitation } from "@/types";

export default function SourceCitationList({ sources }: { sources: SourceCitation[] }) {
  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-slate-200/80 space-y-2">
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
        Verified Sources
      </p>
      <div className="grid grid-cols-1 gap-2">
        {sources.map((src, idx) => (
          <div
            key={`${src.document_id}-${src.page_number}-${idx}`}
            className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs"
          >
            <div className="flex items-center justify-between font-medium text-slate-800">
              <span className="inline-flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-indigo-600" />
                {src.filename}
              </span>
              <span className="bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded font-semibold">
                Page {src.page_number}
              </span>
            </div>
            <p className="mt-1 text-slate-600 italic line-clamp-2">&ldquo;{src.excerpt}&rdquo;</p>
          </div>
        ))}
      </div>
    </div>
  );
}