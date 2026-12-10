"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Layers, Cpu, Upload, MessageSquare, ArrowRight } from "lucide-react";
import { DocumentItem } from "@/types";
import { getDocuments, checkBackendHealth } from "@/services/api";
import StatCard from "@/components/dashboard/StatCard";
import StatusBadge from "@/components/common/StatusBadge";

export default function DashboardPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [health, setHealth] = useState({ status: "checking...", ollama_status: "checking..." });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      const [docs, healthData] = await Promise.all([getDocuments(), checkBackendHealth()]);
      setDocuments(docs);
      setHealth(healthData);
      setLoading(false);
    }
    loadDashboard();
  }, []);

  const totalPages = documents.reduce((sum, d) => sum + d.page_count, 0);
  const totalChunks = documents.reduce((sum, d) => sum + d.chunk_count, 0);

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Header & Quick Actions */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
            <p className="mt-1 text-sm text-slate-600">
              Overview of your local PDF knowledge base and AI runtime status.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/documents"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4" />
              Upload PDF
            </Link>
            <Link
              href="/chat"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <MessageSquare className="h-4 w-4" />
              Start Chat
            </Link>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Uploaded Documents"
            value={loading ? "..." : documents.length}
            subtitle={`${totalPages} total pages indexed`}
            icon={FileText}
          />
          <StatCard
            title="Vector Chunks"
            value={loading ? "..." : totalChunks}
            subtitle="Stored locally in ChromaDB"
            icon={Layers}
          />
          <StatCard
            title="Local AI Runtime"
            value={health.ollama_status === "connected" ? "Ollama Online" : "Offline"}
            subtitle={`Backend API: ${health.status}`}
            icon={Cpu}
          />
        </div>

        {/* Recent Documents Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 className="font-semibold text-slate-900">Recent Documents</h2>
            <Link
              href="/documents"
              className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading documents...</div>
          ) : documents.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No PDFs uploaded yet. Click <strong>Upload PDF</strong> to get started.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {documents.slice(0, 5).map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col justify-between gap-2 px-6 py-4 hover:bg-slate-50 sm:flex-row sm:items-center"
                >
                  <div>
                    <Link
                      href={`/documents/${doc.id}`}
                      className="font-medium text-slate-900 hover:text-indigo-600"
                    >
                      {doc.filename}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {doc.page_count} pages • {doc.chunk_count} chunks •{" "}
                      {(doc.file_size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={doc.status} />
                    <Link
                      href={`/chat?docId=${doc.id}`}
                      className="text-xs font-medium text-indigo-600 hover:underline"
                    >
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