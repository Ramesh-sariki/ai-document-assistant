"use client";

import { useEffect, useState } from "react";
import { DocumentItem } from "@/types";
import { getDocuments, uploadMockDocument, deleteDocument } from "@/services/api";
import PdfUploadZone from "@/components/documents/PdfUploadZone";
import DocumentTable from "@/components/documents/DocumentTable";

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDocuments().then((docs) => {
      setDocuments(docs);
      setLoading(false);
    });
  }, []);

  const handleUpload = async (file: File) => {
    const created = await uploadMockDocument(file);
    setDocuments((prev) => [created, ...prev]);
  };

  const handleDelete = async (id: number) => {
    await deleteDocument(id);
    setDocuments((prev) => prev.filter((doc) => doc.id !== id));
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Documents</h1>
        <p className="text-sm text-slate-600 mt-1">
          Upload, inspect, and manage your local PDF knowledge base.
        </p>
      </div>

      <PdfUploadZone onUpload={handleUpload} />

      {loading ? (
        <div className="text-center py-8 text-sm text-slate-500">Loading documents...</div>
      ) : (
        <DocumentTable documents={documents} onDelete={handleDelete} />
      )}
    </div>
  );
}