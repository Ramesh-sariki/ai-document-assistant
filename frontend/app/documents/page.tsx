"use client";

import { useEffect, useState } from "react";
import { DocumentItem } from "@/types";
import { getDocuments, deleteDocument } from "@/services/api";
import PdfUploadZone from "@/components/documents/PdfUploadZone";
import DocumentTable from "@/components/documents/DocumentTable";

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDocuments().then((data) => {
      setDocuments(data);
      setLoading(false);
    });
  }, []);

  const handleDocumentUpdated = (updatedDoc: DocumentItem) => {
    setDocuments((prev) => {
      const exists = prev.some((d) => d.id === updatedDoc.id);
      return exists
        ? prev.map((d) => (d.id === updatedDoc.id ? updatedDoc : d))
        : [updatedDoc, ...prev];
    });
  };

  const handleDelete = async (id: number) => {
    await deleteDocument(id);
    setDocuments((prev) => prev.filter((doc) => doc.id !== id));
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Documents</h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload PDF files to extract text, generate embeddings, and enable local Q&amp;A.
          </p>
        </div>

        <PdfUploadZone onDocumentUpdated={handleDocumentUpdated} />

        <DocumentTable
          documents={documents}
          isLoading={loading}
          onDelete={handleDelete}
        />
      </div>
    </div>
  );
}