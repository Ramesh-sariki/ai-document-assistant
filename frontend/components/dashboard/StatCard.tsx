import { LucideIcon } from "lucide-react";

export type StatAccent = "violet" | "teal" | "sky" | "amber";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: StatAccent;
  badgeText?: string;
}

const ACCENT_STYLES: Record<
  StatAccent,
  {
    iconBox: string;
    iconColor: string;
    badge: string;
    glow: string;
  }
> = {
  violet: {
    iconBox:
      "bg-gradient-to-br from-violet-50 to-indigo-100/70 ring-1 ring-inset ring-violet-500/20",
    iconColor: "text-violet-600",
    badge: "bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-500/20",
    glow: "hover:border-violet-200",
  },
  teal: {
    iconBox:
      "bg-gradient-to-br from-teal-50 to-emerald-100/70 ring-1 ring-inset ring-teal-500/20",
    iconColor: "text-teal-600",
    badge: "bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-500/20",
    glow: "hover:border-teal-200",
  },
  sky: {
    iconBox:
      "bg-gradient-to-br from-sky-50 to-blue-100/70 ring-1 ring-inset ring-sky-500/20",
    iconColor: "text-sky-600",
    badge: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-500/20",
    glow: "hover:border-sky-200",
  },
  amber: {
    iconBox:
      "bg-gradient-to-br from-amber-50 to-orange-100/70 ring-1 ring-inset ring-amber-500/20",
    iconColor: "text-amber-600",
    badge: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-500/20",
    glow: "hover:border-amber-200",
  },
};

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = "violet",
  badgeText,
}: StatCardProps) {
  const styles = ACCENT_STYLES[accent];

  return (
    <div
      className={`group rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-2xs transition-all duration-200 hover:shadow-xs ${styles.glow}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${styles.iconBox}`}
        >
          <Icon className={`h-5 w-5 ${styles.iconColor}`} />
        </div>

        {badgeText && (
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${styles.badge}`}
          >
            {badgeText}
          </span>
        )}
      </div>

      <div className="mt-4">
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          {title}
        </p>
        <p className="mt-1 text-2xl font-bold tracking-tight text-zinc-900">
          {value}
        </p>
        {subtitle && (
          <p className="mt-1.5 text-xs text-zinc-500">{subtitle}</p>
        )}
      </div>
    </div>
  );
}