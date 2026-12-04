import { DocumentStatus } from "@/types";

export default function StatusBadge({ status }: { status: DocumentStatus }) {
  const styles: Record<DocumentStatus, string> = {
    completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
    processing: "bg-amber-100 text-amber-800 border-amber-200",
    uploaded: "bg-blue-100 text-blue-800 border-blue-200",
    failed: "bg-rose-100 text-rose-800 border-rose-200",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${styles[status]}`}
    >
      {status}
    </span>
  );
}