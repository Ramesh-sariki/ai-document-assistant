"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  FileCheck2,
  MessageSquarePlus,
  Trash2,
  HardDrive,
  BookOpen,
  Layers,
  Check,
  Loader2,
} from "lucide-react";
import { DocumentItem } from "@/types";
import { getDocumentById, deleteDocument } from "@/services/api";
import StatusBadge from "@/components/common/StatusBadge";

export default function DocumentDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [doc, setDoc] = useState<DocumentItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!params?.id) return;
    getDocumentById(Number(params.id)).then((item) => {
      setDoc(item);
      setLoading(false);
    });
  }, [params?.id]);

  const handleDelete = async () => {
    if (!doc) return;
    setDeleting(true);
    await deleteDocument(doc.id);
    router.push("/documents");
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/documents"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Documents
        </Link>

        {loading ? (
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-8 text-center text-sm text-zinc-500">
            Loading document details...
          </div>
        ) : !doc ? (
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-8 text-center text-sm text-zinc-500">
            Document not found.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-2xs">
            {/* Document Header with Rose PDF Badge */}
            <div className="flex flex-col justify-between gap-4 border-b border-zinc-200/80 p-6 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-500/20">
                  {doc.status === "completed" ? (
                    <FileCheck2 className="h-6 w-6" />
                  ) : (
                    <FileText className="h-6 w-6" />
                  )}
                </div>
                <div className="min-w-0">
                  <h1 className="truncate text-lg font-bold tracking-tight text-zinc-900">
                    {doc.filename}
                  </h1>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Uploaded on {new Date(doc.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
              <StatusBadge status={doc.status} />
            </div>

            {/* Metadata Metric Cards */}
            <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-3">
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
                  <HardDrive className="h-3.5 w-3.5 text-zinc-400" />
                  <span>File Size</span>
                </div>
                <p className="mt-2 text-lg font-bold text-zinc-900">
                  {(doc.file_size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
                  <BookOpen className="h-3.5 w-3.5 text-sky-500" />
                  <span>Extracted Pages</span>
                </div>
                <p className="mt-2 text-lg font-bold text-zinc-900">
                  {doc.page_count}
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
                  <Layers className="h-3.5 w-3.5 text-teal-500" />
                  <span>Indexed Chunks</span>
                </div>
                <p className="mt-2 text-lg font-bold text-zinc-900">
                  {doc.chunk_count}
                </p>
              </div>
            </div>

            {/* Icon-Led Action Footer */}
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-zinc-200/80 bg-zinc-50/70 px-6 py-4">
              {confirmDelete ? (
                <div className="inline-flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-1.5 ring-1 ring-inset ring-rose-500/25">
                  <span className="text-xs font-medium text-rose-700">
                    Remove PDF?
                  </span>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                  >
                    {deleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    Confirm
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-white"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              )}

              <Link
                href={`/chat?docId=${doc.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-violet-700"
              >
                <MessageSquarePlus className="h-4 w-4" />
                Ask Questions
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}