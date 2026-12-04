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
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-600 mt-1">
            Overview of your local PDF knowledge base and AI runtime status.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/documents"
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Upload className="w-4 h-4" />
            Upload PDF
          </Link>
          <Link
            href="/chat"
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
          >
            <MessageSquare className="w-4 h-4" />
            Start Chat
          </Link>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Recent Documents</h2>
          <Link
            href="/documents"
            className="text-sm text-indigo-600 hover:text-indigo-700 font-medium inline-flex items-center gap-1"
          >
            View all <ArrowRight className="w-4 h-4" />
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
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50"
              >
                <div>
                  <Link
                    href={`/documents/${doc.id}`}
                    className="font-medium text-slate-900 hover:text-indigo-600"
                  >
                    {doc.filename}
                  </Link>
                  <p className="text-xs text-slate-500 mt-0.5">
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
  );
}