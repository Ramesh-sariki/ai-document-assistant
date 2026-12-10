import { DocumentStatus } from "@/types";

const BADGE_STYLES: Record<
  DocumentStatus,
  { container: string; dot: string; label: string }
> = {
  completed: {
    container: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
    label: "Completed",
  },
  processing: {
    container: "bg-amber-50 text-amber-700 border-amber-200",
    dot: "bg-amber-500 animate-pulse",
    label: "Processing",
  },
  uploaded: {
    container: "bg-blue-50 text-blue-700 border-blue-200",
    dot: "bg-blue-500",
    label: "Uploaded",
  },
  failed: {
    container: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-500",
    label: "Failed",
  },
};

export default function StatusBadge({ status }: { status: DocumentStatus }) {
  const style = BADGE_STYLES[status] ?? BADGE_STYLES.uploaded;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.container}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}