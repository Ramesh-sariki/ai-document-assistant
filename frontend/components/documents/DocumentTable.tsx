"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Trash2,
  MessageSquarePlus,
  Eye,
  Search,
  X,
  FileText,
  FileCheck2,
  Check,
  Loader2,
} from "lucide-react";
import { DocumentItem, DocumentStatus } from "@/types";
import StatusBadge from "@/components/common/StatusBadge";

interface DocumentTableProps {
  documents: DocumentItem[];
  isLoading?: boolean;
  onDelete: (id: number) => Promise<void>;
}

type FilterStatus = "all" | "completed" | "processing" | "failed";

export default function DocumentTable({
  documents,
  isLoading = false,
  onDelete,
}: DocumentTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const counts = useMemo(() => {
    return {
      all: documents.length,
      completed: documents.filter((d) => d.status === "completed").length,
      processing: documents.filter(
        (d) => d.status === "processing" || d.status === "uploaded"
      ).length,
      failed: documents.filter((d) => d.status === "failed").length,
    };
  }, [documents]);

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const matchesSearch = doc.filename
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase());

      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "processing"
          ? doc.status === "processing" || doc.status === "uploaded"
          : doc.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [documents, searchQuery, statusFilter]);

  const handleConfirmDelete = async (id: number) => {
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  const filterPills: { key: FilterStatus; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "completed", label: "Completed", count: counts.completed },
    { key: "processing", label: "Processing", count: counts.processing },
    ...(counts.failed > 0
      ? [{ key: "failed" as FilterStatus, label: "Failed", count: counts.failed }]
      : []),
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-2xs">
      {/* Toolbar: Search Input & Status Filter Pills */}
      <div className="flex flex-col justify-between gap-3 border-b border-zinc-200/80 bg-zinc-50/70 p-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterPills.map((pill) => {
            const active = statusFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "bg-violet-600 text-white shadow-2xs"
                    : "bg-white text-zinc-600 ring-1 ring-inset ring-zinc-200 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    active
                      ? "bg-violet-500 text-white"
                      : "bg-zinc-100 text-zinc-600"
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Real-Time Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search PDFs..."
            aria-label="Search documents by filename"
            className="w-full rounded-xl border border-zinc-200 bg-white py-1.5 pl-8 pr-8 text-xs text-zinc-800 placeholder:text-zinc-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Table Body / Skeleton / Empty States */}
      {isLoading ? (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-zinc-200/80 bg-zinc-50/50 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                <th className="px-4 py-3">Document</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Pages</th>
                <th className="px-4 py-3">Chunks</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Uploaded</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {[1, 2, 3].map((row) => (
                <tr key={row} className="animate-pulse">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-zinc-200" />
                      <div className="h-4 w-44 rounded bg-zinc-200" />
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="h-4 w-16 rounded bg-zinc-200" />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="h-4 w-10 rounded bg-zinc-200" />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="h-4 w-12 rounded bg-zinc-200" />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="h-5 w-20 rounded-full bg-zinc-200" />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="h-4 w-20 rounded bg-zinc-200" />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="ml-auto h-7 w-28 rounded-lg bg-zinc-200" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : documents.length === 0 ? (
        <div className="p-10 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 ring-1 ring-inset ring-rose-500/20">
            <FileText className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-semibold text-zinc-800">
            No documents uploaded yet
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Upload your first PDF above to extract text and build local
            embeddings.
          </p>
        </div>
      ) : filteredDocuments.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm font-semibold text-zinc-800">
            No matching documents found
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Try clearing your search query or switching status filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
            }}
            className="mt-3 rounded-xl border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-zinc-200/80 bg-zinc-50/50 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                <th className="px-4 py-3">Document</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Pages</th>
                <th className="px-4 py-3">Chunks</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Uploaded</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-sm">
              {filteredDocuments.map((doc) => {
                const isConfirming = confirmDeleteId === doc.id;
                const isDeleting = deletingId === doc.id;
                const isCompleted = doc.status === "completed";

                return (
                  <tr
                    key={doc.id}
                    className="group transition-colors hover:bg-zinc-50/80"
                  >
                    <td className="px-4 py-3.5 font-medium text-zinc-900">
                      <Link
                        href={`/documents/${doc.id}`}
                        className="inline-flex items-center gap-3 transition-colors hover:text-violet-600"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-500/20">
                          {isCompleted ? (
                            <FileCheck2 className="h-4 w-4" />
                          ) : (
                            <FileText className="h-4 w-4" />
                          )}
                        </span>
                        <span className="font-semibold">{doc.filename}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-zinc-600">
                      {(doc.file_size / (1024 * 1024)).toFixed(2)} MB
                    </td>
                    <td className="px-4 py-3.5 text-zinc-600">
                      {doc.page_count}
                    </td>
                    <td className="px-4 py-3.5 text-zinc-600">
                      {doc.chunk_count}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={doc.status as DocumentStatus} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-zinc-500">
                      {new Date(doc.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-2 py-1 ring-1 ring-inset ring-rose-500/25">
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => handleConfirmDelete(doc.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                            >
                              {isDeleting ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Check className="h-3 w-3" />
                              )}
                              Confirm?
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg px-1.5 py-0.5 text-xs font-medium text-zinc-600 hover:bg-white"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <Link
                              href={`/documents/${doc.id}`}
                              title="View Details"
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span className="hidden xl:inline">Inspect</span>
                            </Link>
                            <Link
                              href={`/chat?docId=${doc.id}`}
                              title="Chat with Document"
                              className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-violet-700 ring-1 ring-inset ring-violet-500/20 transition-colors hover:bg-violet-100"
                            >
                              <MessageSquarePlus className="h-3.5 w-3.5" />
                              <span>Chat</span>
                            </Link>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(doc.id)}
                              title="Delete Document"
                              className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}