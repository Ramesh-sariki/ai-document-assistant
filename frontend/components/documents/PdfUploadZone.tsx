"use client";

import { useState, useRef } from "react";
import { UploadCloud, AlertCircle, CheckCircle2 } from "lucide-react";

interface PdfUploadZoneProps {
  onUpload: (file: File) => Promise<void>;
}

export default function PdfUploadZone({ onUpload }: PdfUploadZoneProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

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
      setIsUploading(true);
      await onUpload(file);
      setSuccessMsg(`"${file.name}" uploaded and indexed successfully.`);
      if (inputRef.current) inputRef.current.value = "";
    } catch {
      setError("Failed to upload document. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border-2 border-dashed border-slate-300 p-6 text-center hover:border-indigo-400 transition-colors">
      <UploadCloud className="w-10 h-10 text-indigo-500 mx-auto" />
      <h3 className="mt-3 text-sm font-semibold text-slate-900">Upload a PDF Document</h3>
      <p className="mt-1 text-xs text-slate-500">
        Text-based PDFs up to 50 MB. Processed locally on your machine.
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
          className={`inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer ${
            isUploading ? "bg-indigo-400 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700"
          }`}
        >
          {isUploading ? "Processing PDF..." : "Select PDF File"}
        </label>
      </div>

      {error && (
        <div className="mt-4 inline-flex items-center gap-2 text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-lg border border-rose-200">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="mt-4 inline-flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
    </div>
  );
}