"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, FileText, MessageSquare, Trash2 } from "lucide-react";
import { DocumentItem } from "@/types";
import { getDocumentById, deleteDocument } from "@/services/api";
import StatusBadge from "@/components/common/StatusBadge";

export default function DocumentDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [doc, setDoc] = useState<DocumentItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    getDocumentById(Number(params.id)).then((item) => {
      setDoc(item);
      setLoading(false);
    });
  }, [params?.id]);

  const handleDelete = async () => {
    if (!doc) return;
    await deleteDocument(doc.id);
    router.push("/documents");
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/documents"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Documents
        </Link>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading document details...
          </div>
        ) : !doc ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Document not found.
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-6 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-slate-900">{doc.filename}</h1>
                  <p className="text-xs text-slate-500">
                    Uploaded on {new Date(doc.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
              <StatusBadge status={doc.status} />
            </div>

            <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">File Size</p>
                <p className="mt-1 text-lg font-semibold text-slate-900">
                  {(doc.file_size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">Extracted Pages</p>
                <p className="mt-1 text-lg font-semibold text-slate-900">{doc.page_count}</p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">Indexed Chunks</p>
                <p className="mt-1 text-lg font-semibold text-slate-900">{doc.chunk_count}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
              <Link
                href={`/chat?docId=${doc.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                <MessageSquare className="h-4 w-4" />
                Ask Questions
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}