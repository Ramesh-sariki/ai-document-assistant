"use client";

import { useState, useRef } from "react";
import {
  UploadCloud,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileText,
  FileCheck2,
} from "lucide-react";
import { DocumentItem } from "@/types";
import { uploadDocumentWithStages, IngestionProgress } from "@/services/api";

interface PdfUploadZoneProps {
  onDocumentUpdated: (doc: DocumentItem) => void;
}

export default function PdfUploadZone({ onDocumentUpdated }: PdfUploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [activeIngestion, setActiveIngestion] =
    useState<IngestionProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isUploading = activeIngestion !== null;

  const processFile = async (file: File) => {
    setError(null);
    setSuccessMsg(null);

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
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
      className={`group rounded-2xl border-2 border-dashed p-6 text-center transition-all duration-200 ${
        isDragging
          ? "border-violet-500 bg-violet-50/60 shadow-sm"
          : "border-zinc-300/90 bg-white hover:border-violet-400 hover:bg-zinc-50/40"
      }`}
    >
      {/* Animated Upload Icon Ring */}
      <div className="relative mx-auto flex h-14 w-14 items-center justify-center">
        <span
          className={`absolute inset-0 rounded-2xl transition-all duration-300 ${
            isDragging
              ? "scale-110 bg-violet-500/15 ring-4 ring-violet-500/20 animate-pulse"
              : isUploading
              ? "bg-violet-500/10 ring-4 ring-violet-500/15 animate-pulse"
              : "bg-gradient-to-br from-violet-50 to-indigo-100/70 ring-1 ring-inset ring-violet-500/20 group-hover:scale-105 group-hover:ring-4 group-hover:ring-violet-500/10"
          }`}
        />
        <UploadCloud
          className={`relative h-6 w-6 transition-transform duration-200 ${
            isDragging
              ? "-translate-y-0.5 text-violet-600"
              : "text-violet-600 group-hover:-translate-y-0.5"
          }`}
        />
      </div>

      <h3 className="mt-3.5 text-sm font-semibold text-zinc-900">
        {isDragging
          ? "Drop your PDF to start local ingestion"
          : "Drag & drop or upload a PDF Document"}
      </h3>
      <p className="mt-1 text-xs text-zinc-500">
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
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-2xs transition-all ${
            isUploading
              ? "cursor-not-allowed bg-violet-400"
              : "cursor-pointer bg-violet-600 hover:bg-violet-700"
          }`}
        >
          {isUploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Ingesting Document...
            </>
          ) : (
            <>
              <FileText className="h-4 w-4" />
              Select PDF File
            </>
          )}
        </label>
      </div>

      {/* Live Multi-Stage Ingestion Pipeline Progress */}
      {activeIngestion && (
        <div className="mx-auto mt-5 max-w-md rounded-xl border border-violet-200/80 bg-violet-50/60 p-4 text-left shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-800">
            <span className="flex items-center gap-2 truncate pr-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-500/20">
                <FileText className="h-3.5 w-3.5" />
              </span>
              <span className="truncate font-semibold">
                {activeIngestion.document.filename}
              </span>
            </span>
            <span className="shrink-0 font-semibold text-violet-700">
              {activeIngestion.progressPercent}%
            </span>
          </div>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-violet-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-600 to-teal-500 transition-all duration-300"
              style={{ width: `${activeIngestion.progressPercent}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-600">
            <span className="flex items-center gap-1.5">
              <Loader2 className="h-3 w-3 animate-spin text-violet-600" />
              {activeIngestion.stageLabel}
            </span>
            <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-violet-700 ring-1 ring-inset ring-violet-200">
              {activeIngestion.document.status}
            </span>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-teal-50 px-3.5 py-2 text-xs font-medium text-teal-800 ring-1 ring-inset ring-teal-600/20">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
          <span>{successMsg}</span>
        </div>
      )}
    </div>
  );
}