"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MessageSquare, FileText } from "lucide-react";
import { DocumentItem } from "@/types";
import { getDocumentById } from "@/services/api";
import StatusBadge from "@/components/common/StatusBadge";

export default function DocumentDetailsPage() {
  const params = useParams();
  const docId = Number(params.id);
  const [doc, setDoc] = useState<DocumentItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!Number.isNaN(docId)) {
      getDocumentById(docId).then((data) => {
        setDoc(data);
        setLoading(false);
      });
    }
  }, [docId]);

  if (loading) {
    return <div className="p-8 text-sm text-slate-500">Loading document details...</div>;
  }

  if (!doc) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <p className="text-slate-700 font-medium">Document not found.</p>
        <Link href="/documents" className="text-sm text-indigo-600 hover:underline">
          ← Back to Documents
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        href="/documents"
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Documents
      </Link>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">{doc.filename}</h1>
              <p className="text-xs text-slate-500">Document ID: #{doc.id}</p>
            </div>
          </div>
          <StatusBadge status={doc.status} />
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="bg-slate-50 p-4 rounded-lg">
            <dt className="text-xs text-slate-500 uppercase font-semibold">Page Count</dt>
            <dd className="mt-1 text-lg font-bold text-slate-900">{doc.page_count} pages</dd>
          </div>
          <div className="bg-slate-50 p-4 rounded-lg">
            <dt className="text-xs text-slate-500 uppercase font-semibold">Extracted Chunks</dt>
            <dd className="mt-1 text-lg font-bold text-slate-900">{doc.chunk_count} chunks</dd>
          </div>
          <div className="bg-slate-50 p-4 rounded-lg">
            <dt className="text-xs text-slate-500 uppercase font-semibold">File Size</dt>
            <dd className="mt-1 font-medium text-slate-900">
              {(doc.file_size / (1024 * 1024)).toFixed(2)} MB
            </dd>
          </div>
          <div className="bg-slate-50 p-4 rounded-lg">
            <dt className="text-xs text-slate-500 uppercase font-semibold">Uploaded On</dt>
            <dd className="mt-1 font-medium text-slate-900">
              {new Date(doc.created_at).toLocaleString()}
            </dd>
          </div>
        </dl>

        <div className="pt-2">
          <Link
            href={`/chat?docId=${doc.id}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
          >
            <MessageSquare className="w-4 h-4" />
            Ask Questions About This Document
          </Link>
        </div>
      </div>
    </div>
  );
}