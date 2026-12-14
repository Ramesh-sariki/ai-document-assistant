"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Layers,
  Cpu,
  Upload,
  MessageSquarePlus,
  ArrowRight,
  BookOpen,
} from "lucide-react";
import { DocumentItem } from "@/types";
import { getDocuments, checkBackendHealth } from "@/services/api";
import StatCard from "@/components/dashboard/StatCard";
import StatusBadge from "@/components/common/StatusBadge";

export default function DashboardPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [health, setHealth] = useState({
    status: "checking...",
    ollama_status: "checking...",
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      const [docs, healthData] = await Promise.all([
        getDocuments(),
        checkBackendHealth(),
      ]);
      setDocuments(docs);
      setHealth(healthData);
      setLoading(false);
    }
    loadDashboard();
  }, []);

  const totalPages = documents.reduce((sum, d) => sum + d.page_count, 0);
  const totalChunks = documents.reduce((sum, d) => sum + d.chunk_count, 0);
  const completedCount = documents.filter(
    (d) => d.status === "completed"
  ).length;
  const isRuntimeOnline = health.ollama_status === "connected";

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Header & Crisp Quick Actions (Local RAG Workspace pill removed) */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Dashboard
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Overview of your local PDF knowledge base and AI runtime health.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/documents"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 shadow-2xs transition-all hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900"
            >
              <Upload className="h-4 w-4 text-zinc-500" />
              Upload PDF
            </Link>
            <Link
              href="/chat"
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
            >
              <MessageSquarePlus className="h-4 w-4" />
              New Chat
            </Link>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Uploaded PDFs"
            value={loading ? "..." : documents.length}
            subtitle={`${completedCount} ready for Q&A`}
            icon={FileText}
            accent="violet"
            badgeText={loading ? "Syncing" : `${completedCount} Ready`}
          />
          <StatCard
            title="Indexed Pages"
            value={loading ? "..." : totalPages}
            subtitle="Extracted across all PDFs"
            icon={BookOpen}
            accent="sky"
            badgeText="PyMuPDF"
          />
          <StatCard
            title="Vector Chunks"
            value={loading ? "..." : totalChunks}
            subtitle="Stored locally in ChromaDB"
            icon={Layers}
            accent="teal"
            badgeText="384-d MiniLM"
          />
          <StatCard
            title="Local AI Runtime"
            value={isRuntimeOnline ? "Ollama Online" : "Offline"}
            subtitle={`FastAPI: ${health.status}`}
            icon={Cpu}
            accent={isRuntimeOnline ? "teal" : "amber"}
            badgeText={isRuntimeOnline ? "Qwen2.5 3B" : "Check Service"}
          />
        </div>

        {/* Recent Documents Panel */}
        <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-zinc-200/80 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-900">
                Recent Documents
              </h2>
              <p className="text-xs text-zinc-500">
                Latest PDFs ingested into your local vector index
              </p>
            </div>
            <Link
              href="/documents"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-violet-600 transition-colors hover:bg-violet-50 hover:text-violet-700"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-zinc-500">
              Loading documents...
            </div>
          ) : documents.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-500">
              No PDFs uploaded yet. Click <strong>Upload PDF</strong> to get
              started.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {documents.slice(0, 5).map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col justify-between gap-3 px-6 py-4 transition-colors hover:bg-zinc-50/80 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-500/20">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/documents/${doc.id}`}
                        className="block truncate font-semibold text-zinc-900 transition-colors hover:text-violet-600"
                      >
                        {doc.filename}
                      </Link>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {doc.page_count} pages • {doc.chunk_count} chunks •{" "}
                        {(doc.file_size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <StatusBadge status={doc.status} />
                    <Link
                      href={`/chat?docId=${doc.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 ring-1 ring-inset ring-violet-500/20 transition-colors hover:bg-violet-100"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                      Chat
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}