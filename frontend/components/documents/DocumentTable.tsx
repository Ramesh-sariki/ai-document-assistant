"use client";

import Link from "next/link";
import { Trash2, MessageSquare, Eye } from "lucide-react";
import { DocumentItem } from "@/types";
import StatusBadge from "@/components/common/StatusBadge";

interface DocumentTableProps {
  documents: DocumentItem[];
  onDelete: (id: number) => Promise<void>;
}

export default function DocumentTable({ documents, onDelete }: DocumentTableProps) {
  if (documents.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        No documents found. Upload your first PDF above.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
            <th className="py-3 px-4">File Name</th>
            <th className="py-3 px-4">Size</th>
            <th className="py-3 px-4">Pages</th>
            <th className="py-3 px-4">Status</th>
            <th className="py-3 px-4">Uploaded</th>
            <th className="py-3 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-sm">
          {documents.map((doc) => (
            <tr key={doc.id} className="hover:bg-slate-50">
              <td className="py-3.5 px-4 font-medium text-slate-900">{doc.filename}</td>
              <td className="py-3.5 px-4 text-slate-600">
                {(doc.file_size / (1024 * 1024)).toFixed(2)} MB
              </td>
              <td className="py-3.5 px-4 text-slate-600">{doc.page_count}</td>
              <td className="py-3.5 px-4">
                <StatusBadge status={doc.status} />
              </td>
              <td className="py-3.5 px-4 text-slate-500 text-xs">
                {new Date(doc.created_at).toLocaleDateString()}
              </td>
              <td className="py-3.5 px-4">
                <div className="flex items-center justify-end gap-2">
                  <Link
                    href={`/documents/${doc.id}`}
                    title="View Details"
                    className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-slate-100"
                  >
                    <Eye className="w-4 h-4" />
                  </Link>
                  <Link
                    href={`/chat?docId=${doc.id}`}
                    title="Chat with Document"
                    className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-slate-100"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </Link>
                  <button
                    onClick={() => onDelete(doc.id)}
                    title="Delete Document"
                    className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}