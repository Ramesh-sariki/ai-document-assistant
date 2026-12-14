import { DocumentStatus } from "@/types";

const BADGE_STYLES: Record<
  DocumentStatus,
  { container: string; dot: string; label: string }
> = {
  completed: {
    container: "bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-600/20",
    dot: "bg-teal-500",
    label: "Completed",
  },
  processing: {
    container: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
    dot: "bg-amber-500 animate-pulse",
    label: "Processing",
  },
  uploaded: {
    container: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20",
    dot: "bg-sky-500",
    label: "Uploaded",
  },
  failed: {
    container: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20",
    dot: "bg-rose-500",
    label: "Failed",
  },
};

export default function StatusBadge({ status }: { status: DocumentStatus }) {
  const style = BADGE_STYLES[status] ?? BADGE_STYLES.uploaded;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${style.container}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}