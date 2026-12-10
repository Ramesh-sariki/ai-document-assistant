"use client";

import { useState, useRef } from "react";
import { UploadCloud, AlertCircle, CheckCircle2, Loader2, FileText } from "lucide-react";
import { DocumentItem } from "@/types";
import { uploadDocumentWithStages, IngestionProgress } from "@/services/api";

interface PdfUploadZoneProps {
  onDocumentUpdated: (doc: DocumentItem) => void;
}

export default function PdfUploadZone({ onDocumentUpdated }: PdfUploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [activeIngestion, setActiveIngestion] = useState<IngestionProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isUploading = activeIngestion !== null;

  const processFile = async (file: File) => {
    setError(null);
    setSuccessMsg(null);

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Invalid file type. Only PDF documents (.pdf) are supported.");
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setError("File exceeds the 50 MB size limit.");
      return;
    }

    try {
      const completedDoc = await uploadDocumentWithStages(file, (progress) => {
        setActiveIngestion(progress);
        onDocumentUpdated(progress.document);
      });

      setActiveIngestion(null);
      setSuccessMsg(
        `"${completedDoc.filename}" indexed (${completedDoc.page_count} pages, ${completedDoc.chunk_count} chunks).`
      );
      if (inputRef.current) inputRef.current.value = "";
    } catch {
      setActiveIngestion(null);
      setError("Failed to upload document. Please try again.");
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await processFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isUploading) return;

    const file = e.dataTransfer.files?.[0];
    if (file) await processFile(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!isUploading) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`rounded-xl border-2 border-dashed p-6 text-center transition-all ${
        isDragging
          ? "border-indigo-500 bg-indigo-50/60"
          : "border-slate-300 bg-white hover:border-indigo-400"
      }`}
    >
      <UploadCloud
        className={`mx-auto h-10 w-10 transition-colors ${
          isDragging ? "text-indigo-600" : "text-indigo-500"
        }`}
      />
      <h3 className="mt-3 text-sm font-semibold text-slate-900">
        {isDragging ? "Drop your PDF to start ingestion" : "Drag & drop or upload a PDF Document"}
      </h3>
      <p className="mt-1 text-xs text-slate-500">
        Text-based PDFs up to 50 MB. Extracted, chunked, and indexed locally.
      </p>

      <div className="mt-4">
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          disabled={isUploading}
          className="hidden"
          id="pdf-upload-input"
        />
        <label
          htmlFor="pdf-upload-input"
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors ${
            isUploading
              ? "cursor-not-allowed bg-indigo-400"
              : "cursor-pointer bg-indigo-600 hover:bg-indigo-700"
          }`}
        >
          {isUploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Ingesting Document...
            </>
          ) : (
            "Select PDF File"
          )}
        </label>
      </div>

      {/* Live Multi-Stage Ingestion Pipeline Progress */}
      {activeIngestion && (
        <div className="mx-auto mt-5 max-w-md rounded-xl border border-indigo-100 bg-indigo-50/70 p-4 text-left">
          <div className="flex items-center justify-between text-xs font-medium text-slate-800">
            <span className="flex items-center gap-1.5 truncate pr-2">
              <FileText className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
              <span className="truncate">{activeIngestion.document.filename}</span>
            </span>
            <span className="shrink-0 font-semibold text-indigo-600">
              {activeIngestion.progressPercent}%
            </span>
          </div>

          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-indigo-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${activeIngestion.progressPercent}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5">
              <Loader2 className="h-3 w-3 animate-spin text-indigo-600" />
              {activeIngestion.stageLabel}
            </span>
            <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] uppercase text-indigo-700">
              {activeIngestion.document.status}
            </span>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
    </div>
  );
}